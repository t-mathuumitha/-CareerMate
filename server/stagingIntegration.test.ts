/**
 * CareerMate – Phase 1 Isolated Staging PostgreSQL Integration Test Suite
 *
 * SAFETY GUARD: This file REFUSES to run unless ALL of the following are explicitly set:
 *   STAGING_DATABASE_URL   - Connection string to an isolated NON-production PostgreSQL DB
 *   EXPECTED_STAGING_HOST  - Exact hostname expected in STAGING_DATABASE_URL
 *   CONFIRM_STAGING_DB     - Must equal "true"
 *
 * It also aborts if STAGING_DATABASE_URL equals DATABASE_URL.
 * Every record created uses a unique test run prefix and is cleaned up in `finally`.
 *
 * Run explicitly against staging with:
 *   STAGING_DATABASE_URL="postgresql://..." \
 *   EXPECTED_STAGING_HOST="staging-host.example.com" \
 *   CONFIRM_STAGING_DB="true" \
 *   npx tsx --test server/stagingIntegration.test.ts
 */
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, inArray, sql } from 'drizzle-orm';
import * as schema from '../src/db/schema.ts';
import {
  AdminDbError,
  createAdminPersistence,
  extractPgErrorCode,
} from './adminPersistence.ts';

const stagingUrl = process.env.STAGING_DATABASE_URL?.trim() ?? '';
const expectedHost = process.env.EXPECTED_STAGING_HOST?.trim() ?? '';
const confirmed = process.env.CONFIRM_STAGING_DB === 'true';
const prodUrl = process.env.DATABASE_URL?.trim() ?? '';

function assertStagingTargetSafe(): URL {
  if (!confirmed) {
    throw new Error('SAFETY ABORT: CONFIRM_STAGING_DB=true must be explicitly set.');
  }
  if (!stagingUrl) {
    throw new Error(
      'SAFETY ABORT: STAGING_DATABASE_URL must be explicitly set (DATABASE_URL is intentionally ignored).',
    );
  }
  if (prodUrl && stagingUrl === prodUrl) {
    throw new Error('SAFETY ABORT: STAGING_DATABASE_URL must not match DATABASE_URL.');
  }
  let parsed: URL;
  try {
    parsed = new URL(stagingUrl);
  } catch {
    throw new Error('SAFETY ABORT: STAGING_DATABASE_URL is not a valid URL.');
  }
  if (!expectedHost) {
    throw new Error(
      'SAFETY ABORT: EXPECTED_STAGING_HOST must be set to confirm the target database host.',
    );
  }
  if (parsed.hostname.toLowerCase() !== expectedHost.toLowerCase()) {
    throw new Error(
      `SAFETY ABORT: Target host "${parsed.hostname}" does not match EXPECTED_STAGING_HOST "${expectedHost}".`,
    );
  }
  return parsed;
}

const RUN_PREFIX = `p1stg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

let poolA!: pg.Pool;
let poolB!: pg.Pool;
let dbA!: ReturnType<typeof drizzle<typeof schema>>;
let dbB!: ReturnType<typeof drizzle<typeof schema>>;
let repoA!: ReturnType<typeof createAdminPersistence>;
let repoB!: ReturnType<typeof createAdminPersistence>;

const createdRoleIds: number[] = [];
const createdUserIds: number[] = [];

before(async () => {
  const parsed = assertStagingTargetSafe();
  poolA = new pg.Pool({ connectionString: stagingUrl, max: 4 });
  poolB = new pg.Pool({ connectionString: stagingUrl, max: 4 });
  dbA = drizzle(poolA, { schema });
  dbB = drizzle(poolB, { schema });
  repoA = createAdminPersistence(dbA);
  repoB = createAdminPersistence(dbB);

  const identity = await poolA.query(
    'SELECT current_database() AS db, current_user AS usr, inet_server_addr()::text AS addr',
  );
  console.log(
    `[Staging DB Confirmed] host=${parsed.hostname} db=${identity.rows[0]?.db} user=${identity.rows[0]?.usr} addr=${identity.rows[0]?.addr ?? 'local'} prefix=${RUN_PREFIX}`,
  );
});

after(async () => {
  try {
    // Delete created test career roles (cascades categories, skills, synonyms, JDs,
    // extracted skills, weights, questions, options, attempts, answers, resources)
    if (createdRoleIds.length > 0) {
      await dbA.delete(schema.careerRoles).where(inArray(schema.careerRoles.id, createdRoleIds));
    }
    if (createdUserIds.length > 0) {
      await dbA.delete(schema.users).where(inArray(schema.users.id, createdUserIds));
    }
  } finally {
    await poolA?.end();
    await poolB?.end();
  }
});

async function createFixtures() {
  const [user] = await dbA
    .insert(schema.users)
    .values({
      fullName: `Staging Test Admin ${RUN_PREFIX}`,
      email: `${RUN_PREFIX}_${Math.random().toString(36).slice(2)}@example.invalid`,
      passwordHash: 'staging-non-login-hash',
      role: 'admin',
      isActive: true,
      isSampleData: true,
      createdAt: new Date().toISOString(),
    })
    .returning({ id: schema.users.id });
  createdUserIds.push(user.id);

  const roleId = await repoA.persistAdminCareerRoleCreate({
    slug: `${RUN_PREFIX}-role-${Math.random().toString(36).slice(2, 8)}`,
    title: `Staging Role ${RUN_PREFIX}`,
    description: 'Isolated staging test role',
    status: 'active',
    is_active: true,
    display_order: 999,
  });
  createdRoleIds.push(roleId);

  const categoryId = await repoA.persistAdminCategoryCreate({
    career_role_id: roleId,
    name: `Category ${RUN_PREFIX}`,
    slug: `${RUN_PREFIX}-cat`,
    category_type: 'technical',
    description: null,
    display_order: 1,
  });

  const skill1Id = await repoA.persistAdminSkillCreate({
    career_role_id: roleId,
    category_id: categoryId,
    name: `Skill One ${RUN_PREFIX}`,
    normalized_name: `skill one ${RUN_PREFIX}`,
    skill_type: 'technical',
    description: null,
    target_competency_level: 'intermediate',
    target_score_pct: 75,
    is_active: true,
  });

  const skill2Id = await repoA.persistAdminSkillCreate({
    career_role_id: roleId,
    category_id: categoryId,
    name: `Skill Two ${RUN_PREFIX}`,
    normalized_name: `skill two ${RUN_PREFIX}`,
    skill_type: 'technical',
    description: null,
    target_competency_level: 'intermediate',
    target_score_pct: 75,
    is_active: true,
  });

  return { userId: user.id, roleId, categoryId, skill1Id, skill2Id };
}

test('Test 1: Admin CRUD persistence matches actual PostgreSQL rows', async () => {
  const { userId, roleId, categoryId, skill1Id } = await createFixtures();

  // Role update
  assert.equal(
    await repoA.persistAdminCareerRoleUpdate({
      id: roleId,
      title: `Updated Role ${RUN_PREFIX}`,
      description: 'Updated description',
      status: 'planned',
      is_active: false,
    }),
    true,
  );
  const [roleRow] = await dbA.select().from(schema.careerRoles).where(eq(schema.careerRoles.id, roleId));
  assert.equal(roleRow.title, `Updated Role ${RUN_PREFIX}`);
  assert.equal(roleRow.status, 'planned');

  // Synonym create + delete
  const synId = await repoA.persistAdminSynonymCreate({
    skill_id: skill1Id,
    career_role_id: roleId,
    synonym: `Alias ${RUN_PREFIX}`,
    normalized_synonym: `alias ${RUN_PREFIX}`,
    source: 'manual',
  });
  assert.ok(synId > 0);
  assert.equal(await repoA.deleteAdminSynonym(synId), true);
  assert.equal(await repoA.deleteAdminSynonym(synId), false);

  // JD create + extract replace
  const nowIso = new Date().toISOString();
  const jdId = await repoA.persistAdminJobDescriptionCreate({
    career_role_id: roleId,
    uploaded_by: userId,
    job_title: 'QA Staging Engineer',
    company: 'Staging Co',
    location: 'Remote',
    published_or_collected_date: '2026-11-20',
    source_platform: 'manual',
    source_url: null,
    original_text: 'Experience with API testing and SQL required.',
    cleaned_text: 'Experience with API testing and SQL required.',
    file_name: null,
    file_type: 'pasted_text',
    content_hash: `${RUN_PREFIX}-hash`,
    is_sample_data: true,
    processing_status: 'pending',
    created_at: nowIso,
  });
  const extRes = await repoA.replaceAdminJdExtractedSkills(jdId, 'processed', 'cleaned', [
    {
      job_description_id: jdId,
      skill_id: skill1Id,
      raw_term: 'API testing',
      matched_method: 'exact',
      confidence_score: 0.98,
      emphasis_label: 'required',
      emphasis_score: 1,
      source_excerpt: 'Experience with API testing',
      review_status: 'pending_review',
      review_notes: null,
      reviewed_by: null,
      reviewed_at: null,
      updated_at: nowIso,
    },
  ]);
  assert.equal(extRes.updated, true);
  assert.equal(extRes.inserted.length, 1);

  const dbExts = await dbA
    .select()
    .from(schema.extractedSkills)
    .where(eq(schema.extractedSkills.jobDescriptionId, jdId));
  assert.equal(dbExts.length, 1);
  assert.equal(dbExts[0].id, extRes.inserted[0].id);

  // Resource create + update + delete
  const resId = await repoA.persistAdminResourceCreate({
    skill_id: skill1Id,
    category_id: categoryId,
    title: 'Staging Guide',
    provider: 'Docs',
    resource_type: 'article',
    external_url: 'https://example.com/guide',
    difficulty_level: 'beginner',
    estimated_duration: '30 mins',
    description: 'Initial',
    availability_status: 'available',
    created_by: userId,
  });
  assert.equal(
    await repoA.persistAdminResourceUpdate({
      id: resId,
      skill_id: skill1Id,
      category_id: categoryId,
      title: 'Staging Guide v2',
      provider: 'Docs',
      resource_type: 'article',
      external_url: 'https://example.com/guide-v2',
      difficulty_level: 'intermediate',
      estimated_duration: '45 mins',
      description: 'Updated',
      availability_status: 'available',
    }),
    true,
  );
  const [resRow] = await dbA
    .select()
    .from(schema.learningResources)
    .where(eq(schema.learningResources.id, resId));
  assert.equal(resRow.title, 'Staging Guide v2');
  assert.equal(await repoA.deleteAdminResource(resId), true);
  assert.equal(await repoA.deleteAdminResource(resId), false);
});

test('Test 2: Constraints, FK cascade/SET NULL, transaction rollback, missing rows & error mapping', async () => {
  const { userId, roleId, categoryId, skill1Id } = await createFixtures();
  const nowIso = new Date().toISOString();

  // Unique violation -> 23505 / 409
  await assert.rejects(
    () =>
      repoA.persistAdminSkillCreate({
        career_role_id: roleId,
        category_id: categoryId,
        name: `Skill One ${RUN_PREFIX}`,
        normalized_name: `skill one ${RUN_PREFIX}`,
        skill_type: 'technical',
        description: null,
        target_competency_level: 'intermediate',
        target_score_pct: 75,
        is_active: true,
      }),
    (err: unknown) => {
      assert.ok(err instanceof AdminDbError);
      assert.equal(err.statusCode, 409);
      assert.equal(extractPgErrorCode(err), '23505');
      return true;
    },
  );

  // FK violation -> 23503 / 422
  await assert.rejects(
    () =>
      repoA.persistAdminResourceCreate({
        skill_id: 999999999,
        category_id: null,
        title: 'Bad FK',
        provider: 'Docs',
        resource_type: 'article',
        external_url: 'https://example.com',
        difficulty_level: 'beginner',
        estimated_duration: null,
        description: null,
        availability_status: 'available',
        created_by: userId,
      }),
    (err: unknown) => {
      assert.ok(err instanceof AdminDbError);
      assert.equal(err.statusCode, 422);
      assert.equal(extractPgErrorCode(err), '23503');
      return true;
    },
  );

  // Invalid integer representation -> 22P02 / 400
  await assert.rejects(
    () => dbA.execute(sql`SELECT ${'not-an-int'}::int`),
    (err: unknown) => extractPgErrorCode(err) === '22P02',
  );

  // Real transaction rollback in replaceAdminJdExtractedSkills
  const jdId = await repoA.persistAdminJobDescriptionCreate({
    career_role_id: roleId,
    uploaded_by: userId,
    job_title: 'Rollback JD',
    company: 'Staging Co',
    location: null,
    published_or_collected_date: '2026-11-20',
    source_platform: 'manual',
    source_url: null,
    original_text: 'Original JD text for rollback verification.',
    cleaned_text: 'Original JD text',
    file_name: null,
    file_type: 'pasted_text',
    content_hash: `${RUN_PREFIX}-rb`,
    is_sample_data: true,
    processing_status: 'pending',
    created_at: nowIso,
  });
  await repoA.replaceAdminJdExtractedSkills(jdId, 'initial', 'initial-cleaned', [
    {
      job_description_id: jdId,
      skill_id: skill1Id,
      raw_term: 'keep-me',
      matched_method: 'exact',
      confidence_score: 0.9,
      emphasis_label: 'required',
      emphasis_score: 1,
      source_excerpt: 'keep-me',
      review_status: 'approved',
      review_notes: null,
      reviewed_by: userId,
      reviewed_at: nowIso,
      updated_at: nowIso,
    },
  ]);

  await assert.rejects(
    () =>
      repoA.replaceAdminJdExtractedSkills(jdId, 'broken', 'broken-cleaned', [
        {
          job_description_id: jdId,
          skill_id: 999999999, // triggers FK error AFTER delete inside tx
          raw_term: 'should-rollback',
          matched_method: 'exact',
          confidence_score: 0.9,
          emphasis_label: 'required',
          emphasis_score: 1,
          source_excerpt: 'should-rollback',
          review_status: 'pending_review',
          review_notes: null,
          reviewed_by: null,
          reviewed_at: null,
          updated_at: nowIso,
        },
      ]),
    (err: unknown) => err instanceof AdminDbError && err.statusCode === 422,
  );

  const [jdAfterRb] = await dbA
    .select()
    .from(schema.jobDescriptions)
    .where(eq(schema.jobDescriptions.id, jdId));
  const extsAfterRb = await dbA
    .select()
    .from(schema.extractedSkills)
    .where(eq(schema.extractedSkills.jobDescriptionId, jdId));
  assert.equal(jdAfterRb.processingStatus, 'initial');
  assert.equal(extsAfterRb.length, 1);
  assert.equal(extsAfterRb[0].rawTerm, 'keep-me');

  // Missing review row must not insert orphan synonym
  const missingReview = await repoA.persistAdminExtractedSkillReview(
    {
      id: 999999999,
      skill_id: skill1Id,
      emphasis_label: 'required',
      emphasis_score: 1,
      review_status: 'corrected',
      review_notes: null,
      reviewed_by: userId,
      reviewed_at: nowIso,
      updated_at: nowIso,
    },
    {
      skill_id: skill1Id,
      career_role_id: roleId,
      synonym: `Orphan ${RUN_PREFIX}`,
      normalized_synonym: `orphan ${RUN_PREFIX}`,
      source: 'admin_correction',
    },
  );
  assert.deepEqual(missingReview, { updated: false, synonymId: null });

  // FK CASCADE + SET NULL on resource deletion
  const resId = await repoA.persistAdminResourceCreate({
    skill_id: skill1Id,
    category_id: categoryId,
    title: 'FK Test Resource',
    provider: 'Docs',
    resource_type: 'article',
    external_url: 'https://example.com/fk',
    difficulty_level: 'beginner',
    estimated_duration: null,
    description: null,
    availability_status: 'available',
    created_by: userId,
  });
  await dbA.insert(schema.resourceProgress).values({
    userId,
    resourceId: resId,
    progressStatus: 'in_progress',
    progressPct: 50,
    updatedAt: nowIso,
  });
  const [note] = await dbA
    .insert(schema.studyNotes)
    .values({
      userId,
      title: 'Staging Note',
      content: 'Testing SET NULL',
      resourceId: resId,
      skillId: skill1Id,
      progressTag: 'studying',
      tags: [],
      isPinned: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    .returning({ id: schema.studyNotes.id });

  assert.equal(await repoA.deleteAdminResource(resId), true);
  const progressAfter = await dbA
    .select()
    .from(schema.resourceProgress)
    .where(eq(schema.resourceProgress.resourceId, resId));
  const [noteAfter] = await dbA
    .select()
    .from(schema.studyNotes)
    .where(eq(schema.studyNotes.id, note.id));
  assert.equal(progressAfter.length, 0);
  assert.equal(noteAfter.resourceId, null);
});

test('Test 3: Question option ID preservation & student_answers FK handling', async () => {
  const { userId, roleId, categoryId, skill1Id } = await createFixtures();
  const nowIso = new Date().toISOString();

  const created = await repoA.persistAdminQuestionCreate(
    {
      career_role_id: roleId,
      category_id: categoryId,
      skill_id: skill1Id,
      question_type: 'objective',
      competency_level: 'basic',
      scenario_text: null,
      question_text: 'Staging Option Test Q',
      explanation: 'Initial explanation',
      points: 1,
      display_order: 1,
      is_active: true,
      created_by: userId,
      updated_at: nowIso,
    },
    [
      { option_label: 'A', option_text: 'Alpha', is_correct: true, display_order: 1 },
      { option_label: 'B', option_text: 'Beta', is_correct: false, display_order: 2 },
      { option_label: 'C', option_text: 'Gamma', is_correct: false, display_order: 3 },
    ],
  );
  const [optA, optB, optC] = created.options;

  const [attempt] = await dbA
    .insert(schema.assessmentAttempts)
    .values({
      userId,
      careerRoleId: roleId,
      categoryId,
      status: 'submitted',
      startedAt: nowIso,
      submittedAt: nowIso,
      durationSeconds: 10,
      totalQuestions: 1,
      answeredCount: 1,
      questionIds: [created.questionId],
    })
    .returning({ id: schema.assessmentAttempts.id });

  await dbA.insert(schema.studentAnswers).values({
    attemptId: attempt.id,
    questionId: created.questionId,
    selectedOptionId: optB.id,
    timeSpentSeconds: 5,
  });

  // 1) Save unchanged options
  const step1 = await repoA.persistAdminQuestionUpdate(
    {
      id: created.questionId,
      category_id: categoryId,
      skill_id: skill1Id,
      question_type: 'objective',
      competency_level: 'basic',
      scenario_text: null,
      question_text: 'Staging Option Test Q (typo fix)',
      explanation: 'Initial explanation',
      is_active: true,
      updated_at: nowIso,
    },
    [
      { option_label: 'A', option_text: 'Alpha', is_correct: true, display_order: 1 },
      { option_label: 'B', option_text: 'Beta', is_correct: false, display_order: 2 },
      { option_label: 'C', option_text: 'Gamma', is_correct: false, display_order: 3 },
    ],
  );
  assert.equal(step1.optionsChanged, false);
  assert.deepEqual(
    step1.options?.map((o) => o.id),
    [optA.id, optB.id, optC.id],
  );

  // 2) Update text of existing Option B
  const step2 = await repoA.persistAdminQuestionUpdate(
    {
      id: created.questionId,
      category_id: categoryId,
      skill_id: skill1Id,
      question_type: 'objective',
      competency_level: 'basic',
      scenario_text: null,
      question_text: 'Staging Option Test Q (typo fix)',
      explanation: 'Initial explanation',
      is_active: true,
      updated_at: nowIso,
    },
    [
      { option_label: 'A', option_text: 'Alpha', is_correct: true, display_order: 1 },
      { option_label: 'B', option_text: 'Beta Revised', is_correct: false, display_order: 2 },
      { option_label: 'C', option_text: 'Gamma', is_correct: false, display_order: 3 },
    ],
  );
  assert.equal(step2.optionsChanged, true);
  assert.deepEqual(
    step2.options?.map((o) => o.id),
    [optA.id, optB.id, optC.id],
  );
  const [ansAfterEdit] = await dbA
    .select()
    .from(schema.studentAnswers)
    .where(eq(schema.studentAnswers.attemptId, attempt.id));
  assert.equal(ansAfterEdit.selectedOptionId, optB.id);

  // 3) Add Option D
  const step3 = await repoA.persistAdminQuestionUpdate(
    {
      id: created.questionId,
      category_id: categoryId,
      skill_id: skill1Id,
      question_type: 'objective',
      competency_level: 'basic',
      scenario_text: null,
      question_text: 'Staging Option Test Q (typo fix)',
      explanation: 'Initial explanation',
      is_active: true,
      updated_at: nowIso,
    },
    [
      { option_label: 'A', option_text: 'Alpha', is_correct: true, display_order: 1 },
      { option_label: 'B', option_text: 'Beta Revised', is_correct: false, display_order: 2 },
      { option_label: 'C', option_text: 'Gamma', is_correct: false, display_order: 3 },
      { option_label: 'D', option_text: 'Delta', is_correct: false, display_order: 4 },
    ],
  );
  assert.equal(step3.options?.length, 4);
  assert.equal(step3.options?.[0].id, optA.id);
  assert.equal(step3.options?.[1].id, optB.id);
  assert.equal(step3.options?.[2].id, optC.id);

  // 4) Remove Option C (unreferenced) while keeping B referenced
  const step4 = await repoA.persistAdminQuestionUpdate(
    {
      id: created.questionId,
      category_id: categoryId,
      skill_id: skill1Id,
      question_type: 'objective',
      competency_level: 'basic',
      scenario_text: null,
      question_text: 'Staging Option Test Q (typo fix)',
      explanation: 'Initial explanation',
      is_active: true,
      updated_at: nowIso,
    },
    [
      { id: optA.id, option_label: 'A', option_text: 'Alpha', is_correct: true, display_order: 1 },
      { id: optB.id, option_label: 'B', option_text: 'Beta Revised', is_correct: false, display_order: 2 },
      {
        id: step3.options?.[3].id,
        option_label: 'D',
        option_text: 'Delta',
        is_correct: false,
        display_order: 3,
      },
    ],
  );
  assert.equal(step4.options?.length, 3);
  const [ansAfterRemove] = await dbA
    .select()
    .from(schema.studentAnswers)
    .where(eq(schema.studentAnswers.attemptId, attempt.id));
  assert.equal(ansAfterRemove.selectedOptionId, optB.id);
});

test('Test 4: Concurrent operations across two separate DB connections', async () => {
  const { userId, roleId, skill1Id, skill2Id } = await createFixtures();
  const nowIso = new Date().toISOString();

  // Seed JD + approved extractions for weight calculation
  const jdId = await repoA.persistAdminJobDescriptionCreate({
    career_role_id: roleId,
    uploaded_by: userId,
    job_title: 'Concurrency JD',
    company: 'Staging Co',
    location: null,
    published_or_collected_date: '2026-11-25',
    source_platform: 'manual',
    source_url: null,
    original_text: 'Skill One and Skill Two',
    cleaned_text: 'Skill One and Skill Two',
    file_name: null,
    file_type: 'pasted_text',
    content_hash: `${RUN_PREFIX}-conc`,
    is_sample_data: true,
    processing_status: 'processed',
    created_at: nowIso,
  });
  await repoA.replaceAdminJdExtractedSkills(jdId, 'processed', 'Skill One and Skill Two', [
    {
      job_description_id: jdId,
      skill_id: skill1Id,
      raw_term: 'Skill One',
      matched_method: 'exact',
      confidence_score: 1,
      emphasis_label: 'required',
      emphasis_score: 1,
      source_excerpt: 'Skill One',
      review_status: 'approved',
      review_notes: null,
      reviewed_by: userId,
      reviewed_at: nowIso,
      updated_at: nowIso,
    },
    {
      job_description_id: jdId,
      skill_id: skill2Id,
      raw_term: 'Skill Two',
      matched_method: 'exact',
      confidence_score: 1,
      emphasis_label: 'preferred',
      emphasis_score: 0.6,
      source_excerpt: 'Skill Two',
      review_status: 'approved',
      review_notes: null,
      reviewed_by: userId,
      reviewed_at: nowIso,
      updated_at: nowIso,
    },
  ]);

  // 4a. Concurrent weight recalculation on poolA and poolB
  const [recalcA, recalcB] = await Promise.allSettled([
    repoA.recalculateAndPersistAdminRoleWeights({
      careerRoleId: roleId,
      autoApprove: false,
      approverId: null,
      referenceDateIso: '2026-12-01',
      methodologyNote: 'concurrent-A',
      nowIso,
    }),
    repoB.recalculateAndPersistAdminRoleWeights({
      careerRoleId: roleId,
      autoApprove: false,
      approverId: null,
      referenceDateIso: '2026-12-01',
      methodologyNote: 'concurrent-B',
      nowIso,
    }),
  ]);
  console.log('[Test 4a] concurrent recalc:', { a: recalcA.status, b: recalcB.status });

  const weightsAfterRecalc = await dbA
    .select()
    .from(schema.industrySkillWeights)
    .where(eq(schema.industrySkillWeights.careerRoleId, roleId));
  assert.equal(weightsAfterRecalc.length, 2, 'No duplicate weight rows allowed');

  const w1 = weightsAfterRecalc.find((w) => w.skillId === skill1Id)!;
  const w2 = weightsAfterRecalc.find((w) => w.skillId === skill2Id)!;

  // 4b. Concurrent updates to DIFFERENT weights belonging to the same role
  const [upd1, upd2] = await Promise.allSettled([
    repoA.persistAdminWeightUpdateAndRenormalize({
      id: w1.id,
      frequency_norm: 0.9,
      review_status: 'approved',
      approver_id: userId,
      approved_at: nowIso,
    }),
    repoB.persistAdminWeightUpdateAndRenormalize({
      id: w2.id,
      frequency_norm: 0.3,
      review_status: 'overridden',
      approver_id: userId,
      approved_at: nowIso,
    }),
  ]);
  console.log('[Test 4b] concurrent weight updates:', { w1: upd1.status, w2: upd2.status });

  const weightsAfterUpd = await dbA
    .select()
    .from(schema.industrySkillWeights)
    .where(eq(schema.industrySkillWeights.careerRoleId, roleId));
  const finalW1 = weightsAfterUpd.find((w) => w.id === w1.id)!;
  const finalW2 = weightsAfterUpd.find((w) => w.id === w2.id)!;
  assert.equal(finalW1.reviewStatus, 'approved', 'Skill 1 approval must not be clobbered');
  assert.equal(finalW2.reviewStatus, 'overridden', 'Skill 2 override must not be clobbered');
  assert.equal(finalW1.frequencyNorm, 0.9);
  assert.equal(finalW2.frequencyNorm, 0.3);

  const normSum = Number((finalW1.normalizedWeight + finalW2.normalizedWeight).toFixed(2));
  console.log('[Test 4b] normalized weight sum after concurrent renormalize:', normSum);

  // 4c. Concurrent JD extraction (poolA) vs JD deletion (poolB)
  const [extractRes, deleteRes] = await Promise.allSettled([
    repoA.replaceAdminJdExtractedSkills(jdId, 'processed', 're-extracted', [
      {
        job_description_id: jdId,
        skill_id: skill1Id,
        raw_term: 'race-term',
        matched_method: 'exact',
        confidence_score: 0.8,
        emphasis_label: 'required',
        emphasis_score: 1,
        source_excerpt: 'race-term',
        review_status: 'pending_review',
        review_notes: null,
        reviewed_by: null,
        reviewed_at: null,
        updated_at: nowIso,
      },
    ]),
    repoB.deleteAdminJobDescription(jdId),
  ]);
  console.log('[Test 4c] concurrent JD extract vs delete:', {
    extract: extractRes.status,
    del: deleteRes.status,
  });

  const orphanExts = await dbA
    .select()
    .from(schema.extractedSkills)
    .where(eq(schema.extractedSkills.jobDescriptionId, jdId));
  assert.equal(orphanExts.length, 0, 'No orphaned extracted_skills allowed after JD delete');

  // 4d. Concurrent creates from simulated separate instances A and B
  const [synA, synB] = await Promise.all([
    repoA.persistAdminSynonymCreate({
      skill_id: skill1Id,
      career_role_id: roleId,
      synonym: `InstanceA ${RUN_PREFIX}`,
      normalized_synonym: `instancea ${RUN_PREFIX}`,
      source: 'manual',
    }),
    repoB.persistAdminSynonymCreate({
      skill_id: skill2Id,
      career_role_id: roleId,
      synonym: `InstanceB ${RUN_PREFIX}`,
      normalized_synonym: `instanceb ${RUN_PREFIX}`,
      source: 'manual',
    }),
  ]);
  const bothSyns = await dbA
    .select()
    .from(schema.skillSynonyms)
    .where(inArray(schema.skillSynonyms.id, [synA, synB]));
  assert.equal(bothSyns.length, 2, 'Both instances’ created records must survive');
});
