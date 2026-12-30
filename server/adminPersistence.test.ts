import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getTableName, type SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import {
  AdminDbError,
  createAdminPersistence,
  extractPgErrorCode,
  wrapAdminDbError,
} from './adminPersistence.ts';
import { parsePositiveIntId } from './routes/admin.ts';

interface RecordedOp {
  op: 'select' | 'insert' | 'update' | 'delete';
  table: string;
  inTransaction: boolean;
  values?: unknown;
  set?: unknown;
  whereSql?: string;
  whereParams?: unknown[];
  conflictAction?: 'nothing' | 'update';
  conflictTarget?: unknown;
}

const dialect = new PgDialect();

function compileWhere(whereArg: SQL | undefined): { sql: string; params: unknown[] } {
  if (!whereArg) return { sql: '', params: [] };
  const built = dialect.sqlToQuery(whereArg);
  return { sql: built.sql, params: built.params };
}

function createMockDb(options?: {
  nextIdStart?: number;
  selectOverride?: (op: RecordedOp) => unknown[];
  returningOverride?: (op: RecordedOp) => unknown[] | undefined;
  failOnOp?: (op: RecordedOp) => Error | null;
}) {
  const ops: RecordedOp[] = [];
  let nextId = options?.nextIdStart ?? 100;
  let txCount = 0;

  const resolveRows = (record: RecordedOp): unknown[] => {
    const err = options?.failOnOp?.(record);
    if (err) throw err;

    if (record.op === 'select') {
      return options?.selectOverride ? options.selectOverride(record) : [];
    }

    if (options?.returningOverride) {
      const overridden = options.returningOverride(record);
      if (overridden !== undefined) return overridden;
    }

    if (record.op === 'insert') {
      const vals = Array.isArray(record.values) ? record.values : [record.values];
      return vals.map((v) => {
        const id = nextId++;
        const row = (v ?? {}) as Record<string, unknown>;
        return {
          id,
          ...row,
        };
      });
    }
    if (record.op === 'update' || record.op === 'delete') {
      const id =
        typeof record.whereParams?.[0] === 'number' ? record.whereParams[0] : nextId++;
      const setObj = (record.set ?? {}) as Record<string, unknown>;
      return [{ id, ...setObj }];
    }
    return [];
  };

  const makeExecutor = (inTransaction: boolean) => ({
    select() {
      const record: RecordedOp = {
        op: 'select',
        table: '',
        inTransaction,
      };
      const chain = {
        from(table: unknown) {
          record.table = getTableName(table as never);
          return chain;
        },
        where(whereArg: SQL) {
          const compiled = compileWhere(whereArg);
          record.whereSql = compiled.sql;
          record.whereParams = compiled.params;
          return chain;
        },
        orderBy() {
          return chain;
        },
        then(onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) {
          ops.push(record);
          return Promise.resolve(resolveRows(record)).then(onFulfilled, onRejected);
        },
      };
      return chain;
    },
    insert(table: unknown) {
      const record: RecordedOp = {
        op: 'insert',
        table: getTableName(table as never),
        inTransaction,
      };
      const chain = {
        values(vals: unknown) {
          record.values = vals;
          return chain;
        },
        onConflictDoNothing(cfg?: { target?: unknown }) {
          record.conflictAction = 'nothing';
          record.conflictTarget = cfg?.target;
          return chain;
        },
        onConflictDoUpdate(cfg: { target?: unknown; set?: unknown }) {
          record.conflictAction = 'update';
          record.conflictTarget = cfg.target;
          record.set = cfg.set;
          return chain;
        },
        returning() {
          ops.push(record);
          return Promise.resolve(resolveRows(record));
        },
        then(onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) {
          ops.push(record);
          return Promise.resolve(resolveRows(record)).then(onFulfilled, onRejected);
        },
      };
      return chain;
    },
    update(table: unknown) {
      const record: RecordedOp = {
        op: 'update',
        table: getTableName(table as never),
        inTransaction,
      };
      const chain = {
        set(setVals: unknown) {
          record.set = setVals;
          return chain;
        },
        where(whereArg: SQL) {
          const compiled = compileWhere(whereArg);
          record.whereSql = compiled.sql;
          record.whereParams = compiled.params;
          return chain;
        },
        returning() {
          ops.push(record);
          return Promise.resolve(resolveRows(record));
        },
        then(onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) {
          ops.push(record);
          return Promise.resolve(resolveRows(record)).then(onFulfilled, onRejected);
        },
      };
      return chain;
    },
    delete(table: unknown) {
      const record: RecordedOp = {
        op: 'delete',
        table: getTableName(table as never),
        inTransaction,
      };
      const chain = {
        where(whereArg: SQL) {
          const compiled = compileWhere(whereArg);
          record.whereSql = compiled.sql;
          record.whereParams = compiled.params;
          return chain;
        },
        returning() {
          ops.push(record);
          return Promise.resolve(resolveRows(record));
        },
        then(onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) {
          ops.push(record);
          return Promise.resolve(resolveRows(record)).then(onFulfilled, onRejected);
        },
      };
      return chain;
    },
    async transaction<T>(fn: (tx: unknown) => Promise<T>): Promise<T> {
      txCount++;
      const txExec = makeExecutor(true);
      return fn(txExec);
    },
  });

  return {
    client: makeExecutor(false) as unknown as Parameters<typeof createAdminPersistence>[0],
    ops,
    get txCount() {
      return txCount;
    },
  };
}

test('creates omit id so Postgres serial sequences assign unique IDs and return full option rows', async () => {
  const mock = createMockDb({ nextIdStart: 501 });
  const repo = createAdminPersistence(mock.client);

  const roleId = await repo.persistAdminCareerRoleCreate({
    slug: 'data-engineer',
    title: 'Data Engineer',
    description: null,
    status: 'planned',
    is_active: false,
    display_order: 4,
  });
  const catId = await repo.persistAdminCategoryCreate({
    career_role_id: roleId,
    name: 'Pipelines',
    slug: 'pipelines',
    category_type: 'technical',
    description: null,
    display_order: 1,
  });
  const skillId = await repo.persistAdminSkillCreate({
    career_role_id: roleId,
    category_id: catId,
    name: 'ETL Design',
    normalized_name: 'etl design',
    skill_type: 'technical',
    description: null,
    target_competency_level: 'intermediate',
    target_score_pct: 70,
    is_active: true,
  });
  const synId = await repo.persistAdminSynonymCreate({
    skill_id: skillId,
    career_role_id: roleId,
    synonym: 'Extract Transform Load',
    normalized_synonym: 'extract transform load',
    source: 'admin',
  });
  const jdId = await repo.persistAdminJobDescriptionCreate({
    career_role_id: roleId,
    uploaded_by: 1,
    job_title: 'Junior Data Engineer',
    company: 'Acme',
    location: null,
    published_or_collected_date: '2026-12-01',
    source_platform: 'manual',
    source_url: null,
    original_text: 'Build ETL pipelines.',
    cleaned_text: null,
    file_name: null,
    file_type: null,
    content_hash: 'hash-1',
    is_sample_data: false,
    processing_status: 'uploaded',
    created_at: '2026-12-01T00:00:00.000Z',
  });
  const qRes = await repo.persistAdminQuestionCreate(
    {
      career_role_id: roleId,
      category_id: catId,
      skill_id: skillId,
      question_type: 'objective',
      competency_level: 'basic',
      scenario_text: null,
      question_text: 'What is ETL?',
      explanation: null,
      points: 1,
      display_order: 1,
      is_active: true,
      created_by: 1,
      updated_at: '2026-12-01T00:00:00.000Z',
    },
    [
      { option_label: 'A', option_text: 'Extract Transform Load', is_correct: true, display_order: 1 },
      { option_label: 'B', option_text: 'Edit Test Launch', is_correct: false, display_order: 2 },
    ],
  );
  const resId = await repo.persistAdminResourceCreate({
    skill_id: skillId,
    category_id: catId,
    title: 'ETL Basics',
    provider: 'Docs',
    resource_type: 'article',
    external_url: 'https://example.com/etl',
    difficulty_level: 'beginner',
    estimated_duration: '30 mins',
    description: null,
    availability_status: 'available',
    created_by: 1,
  });

  assert.equal(roleId, 501);
  assert.equal(catId, 502);
  assert.equal(skillId, 503);
  assert.equal(synId, 504);
  assert.equal(jdId, 505);
  assert.equal(qRes.questionId, 506);
  assert.equal(qRes.options.length, 2);
  assert.deepEqual(
    qRes.options.map((o) => ({ id: o.id, label: o.option_label, text: o.option_text, correct: o.is_correct })),
    [
      { id: 507, label: 'A', text: 'Extract Transform Load', correct: true },
      { id: 508, label: 'B', text: 'Edit Test Launch', correct: false },
    ],
  );
  assert.equal(resId, 509);

  assert.equal(mock.ops.filter((o) => o.op === 'delete').length, 0);
  for (const op of mock.ops.filter((o) => o.op === 'insert')) {
    const entries = Array.isArray(op.values) ? op.values : [op.values];
    for (const entry of entries) {
      assert.equal(Object.prototype.hasOwnProperty.call(entry, 'id'), false, `insert on ${op.table} must omit id`);
    }
  }
  assert.equal(mock.txCount, 1);
});

test('updates target only the single entity row and never emit deletes or touch other users', async () => {
  const mock = createMockDb();
  const repo = createAdminPersistence(mock.client);

  assert.equal(await repo.persistAdminUserStatus(42, false), true);
  assert.equal(
    await repo.persistAdminCareerRoleUpdate({
      id: 7,
      title: 'Updated Role',
      description: 'desc',
      status: 'active',
      is_active: true,
    }),
    true,
  );
  assert.equal(
    await repo.persistAdminWeightUpdate({
      id: 19,
      frequency_norm: 0.5,
      recency_norm: 0.5,
      emphasis_norm: 0.5,
      calculated_weight: 0.5,
      normalized_weight: 0.25,
      review_status: 'overridden',
      approved_by: 1,
      approved_at: '2026-12-01T00:00:00.000Z',
    }),
    true,
  );
  assert.deepEqual(await repo.persistAdminRoleWeightsApproval(7, 1, '2026-12-01T00:00:00.000Z'), [7]);
  assert.equal(await repo.persistAdminQuestionActiveStatus(88, false, '2026-12-01T00:00:00.000Z'), true);
  assert.equal(
    await repo.persistAdminResourceUpdate({
      id: 33,
      skill_id: 5,
      category_id: 2,
      title: 'Updated Guide',
      provider: 'Docs',
      resource_type: 'article',
      external_url: 'https://example.com/updated',
      difficulty_level: 'intermediate',
      estimated_duration: '1 hour',
      description: null,
      availability_status: 'available',
    }),
    true,
  );

  assert.equal(mock.ops.filter((o) => o.op === 'delete').length, 0);
  const userOp = mock.ops.find((o) => o.table === 'users');
  assert.ok(userOp);
  assert.deepEqual(userOp.whereParams, [42]);
  assert.deepEqual(userOp.set, { isActive: false });
  assert.equal(mock.ops.filter((o) => o.table === 'users').length, 1);
});

test('persistAdminQuestionUpdate skips all option writes when options are unchanged', async () => {
  const existingOptions = [
    { id: 101, questionId: 12, optionLabel: 'A', optionText: 'Opt 1', isCorrect: true, displayOrder: 1 },
    { id: 102, questionId: 12, optionLabel: 'B', optionText: 'Opt 2', isCorrect: false, displayOrder: 2 },
  ];
  const mock = createMockDb({
    selectOverride: (op) => (op.table === 'question_options' ? existingOptions : []),
  });
  const repo = createAdminPersistence(mock.client);

  const res = await repo.persistAdminQuestionUpdate(
    {
      id: 12,
      category_id: 2,
      skill_id: 3,
      question_type: 'objective',
      competency_level: 'intermediate',
      scenario_text: null,
      question_text: 'Typo fixed only',
      explanation: 'Why',
      is_active: true,
      updated_at: '2026-12-01T00:00:00.000Z',
    },
    [
      { option_label: 'A', option_text: 'Opt 1', is_correct: true, display_order: 1 },
      { option_label: 'B', option_text: 'Opt 2', is_correct: false, display_order: 2 },
    ],
  );

  assert.equal(res.updated, true);
  assert.equal(res.optionsChanged, false);
  assert.deepEqual(
    res.options?.map((o) => o.id),
    [101, 102],
  );
  assert.equal(mock.ops.filter((o) => o.table === 'question_options' && o.op !== 'select').length, 0);
});

test('persistAdminQuestionUpdate updates changed options in place, preserving IDs, and deletes only removed options', async () => {
  const existingOptions = [
    { id: 101, questionId: 12, optionLabel: 'A', optionText: 'Opt 1', isCorrect: true, displayOrder: 1 },
    { id: 102, questionId: 12, optionLabel: 'B', optionText: 'Old Opt 2', isCorrect: false, displayOrder: 2 },
    { id: 103, questionId: 12, optionLabel: 'C', optionText: 'Removed Opt', isCorrect: false, displayOrder: 3 },
  ];
  const mock = createMockDb({
    nextIdStart: 900,
    selectOverride: (op) => (op.table === 'question_options' ? existingOptions : []),
    returningOverride: (op) => {
      if (op.table === 'question_options' && op.op === 'update') {
        return [
          {
            id: 102,
            questionId: 12,
            optionLabel: 'B',
            optionText: 'New Opt 2',
            isCorrect: false,
            displayOrder: 2,
          },
        ];
      }
      return undefined;
    },
  });
  const repo = createAdminPersistence(mock.client);

  const res = await repo.persistAdminQuestionUpdate(
    {
      id: 12,
      category_id: 2,
      skill_id: 3,
      question_type: 'objective',
      competency_level: 'intermediate',
      scenario_text: null,
      question_text: 'Updated text',
      explanation: 'Why',
      is_active: true,
      updated_at: '2026-12-01T00:00:00.000Z',
    },
    [
      { option_label: 'A', option_text: 'Opt 1', is_correct: true, display_order: 1 },
      { option_label: 'B', option_text: 'New Opt 2', is_correct: false, display_order: 2 },
    ],
  );

  assert.equal(res.updated, true);
  assert.equal(res.optionsChanged, true);
  assert.deepEqual(
    res.options?.map((o) => ({ id: o.id, text: o.option_text })),
    [
      { id: 101, text: 'Opt 1' },
      { id: 102, text: 'New Opt 2' },
    ],
  );

  const optDeletes = mock.ops.filter((o) => o.table === 'question_options' && o.op === 'delete');
  assert.equal(optDeletes.length, 1);
  assert.deepEqual(optDeletes[0].whereParams, [12, 103]);
  assert.equal(mock.ops.filter((o) => o.table === 'question_options' && o.op === 'insert').length, 0);
});

test('persistAdminQuestionUpdate aborts before touching options when question ID does not exist', async () => {
  const mock = createMockDb({
    returningOverride: () => [],
  });
  const repo = createAdminPersistence(mock.client);

  const res = await repo.persistAdminQuestionUpdate(
    {
      id: 999,
      category_id: 2,
      skill_id: 3,
      question_type: 'objective',
      competency_level: 'basic',
      scenario_text: null,
      question_text: 'Missing',
      explanation: null,
      is_active: true,
      updated_at: '2026-12-01T00:00:00.000Z',
    },
    [{ option_label: 'A', option_text: 'Should not insert', is_correct: true, display_order: 1 }],
  );

  assert.deepEqual(res, { updated: false, optionsChanged: false, options: null });
  assert.equal(mock.ops.filter((o) => o.table === 'question_options').length, 0);
});

test('replaceAdminJdExtractedSkills returns early with zero child deletes/inserts when parent JD is missing', async () => {
  const mock = createMockDb({
    returningOverride: (op) => (op.table === 'job_descriptions' ? [] : undefined),
  });
  const repo = createAdminPersistence(mock.client);

  const res = await repo.replaceAdminJdExtractedSkills(999, 'processed', 'cleaned', [
    {
      job_description_id: 999,
      skill_id: 3,
      raw_term: 'selenium',
      matched_method: 'exact',
      confidence_score: 0.95,
      emphasis_label: 'required',
      emphasis_score: 1,
      source_excerpt: 'Experience with Selenium',
      review_status: 'pending_review',
      review_notes: null,
      reviewed_by: null,
      reviewed_at: null,
      updated_at: '2026-12-01T00:00:00.000Z',
    },
  ]);

  assert.deepEqual(res, { updated: false, inserted: [] });
  assert.equal(mock.ops.filter((o) => o.table === 'extracted_skills').length, 0);
});

test('replaceAdminJdExtractedSkills replaces strictly target jdId and returns full DB-persisted rows', async () => {
  const mock = createMockDb({ nextIdStart: 300 });
  const repo = createAdminPersistence(mock.client);

  const res = await repo.replaceAdminJdExtractedSkills(55, 'processed', 'cleaned text', [
    {
      job_description_id: 55,
      skill_id: 3,
      raw_term: 'selenium',
      matched_method: 'exact',
      confidence_score: 0.95,
      emphasis_label: 'required',
      emphasis_score: 1,
      source_excerpt: 'Experience with Selenium',
      review_status: 'pending_review',
      review_notes: null,
      reviewed_by: null,
      reviewed_at: null,
      updated_at: '2026-12-01T00:00:00.000Z',
    },
  ]);

  assert.equal(res.updated, true);
  assert.equal(res.inserted.length, 1);
  assert.equal(res.inserted[0].id, 300);
  assert.equal(res.inserted[0].raw_term, 'selenium');
  assert.equal(res.inserted[0].job_description_id, 55);

  const [updateJd, deleteEs, insertEs] = mock.ops;
  assert.equal(updateJd.op, 'update');
  assert.deepEqual(updateJd.whereParams, [55]);
  assert.equal(deleteEs.op, 'delete');
  assert.deepEqual(deleteEs.whereParams, [55]);
  assert.equal(insertEs.op, 'insert');
});

test('persistAdminExtractedSkillReview skips synonym insert when target extracted skill update affects 0 rows', async () => {
  const mock = createMockDb({
    returningOverride: (op) => (op.table === 'extracted_skills' ? [] : undefined),
  });
  const repo = createAdminPersistence(mock.client);

  const reviewRes = await repo.persistAdminExtractedSkillReview(
    {
      id: 404,
      skill_id: 8,
      emphasis_label: 'required',
      emphasis_score: 1,
      review_status: 'corrected',
      review_notes: 'Missing row',
      reviewed_by: 1,
      reviewed_at: '2026-12-01T00:00:00.000Z',
      updated_at: '2026-12-01T00:00:00.000Z',
    },
    {
      skill_id: 8,
      career_role_id: 1,
      synonym: 'Ghost Term',
      normalized_synonym: 'ghost term',
      source: 'admin_correction',
    },
  );

  assert.deepEqual(reviewRes, { updated: false, synonymId: null });
  assert.equal(mock.ops.filter((o) => o.table === 'skill_synonyms').length, 0);
});

test('recalculateAndPersistAdminRoleWeights reads fresh DB rows and preserves DB overridden status', async () => {
  const mock = createMockDb({
    nextIdStart: 800,
    selectOverride: (op) => {
      if (op.table === 'skills') {
        return [
          { id: 1, name: 'API Testing' },
          { id: 2, name: 'SQL' },
        ];
      }
      if (op.table === 'job_descriptions') {
        return [{ id: 10, publishedOrCollectedDate: '2026-11-15' }];
      }
      if (op.table === 'extracted_skills') {
        return [
          { jobDescriptionId: 10, skillId: 1, reviewStatus: 'approved', emphasisScore: 1 },
          { jobDescriptionId: 10, skillId: 2, reviewStatus: 'approved', emphasisScore: 0.6 },
        ];
      }
      if (op.table === 'industry_skill_weights') {
        return [
          {
            id: 50,
            careerRoleId: 1,
            skillId: 2,
            normalizedWeight: 77.5,
            methodologyNote: 'custom-note',
            reviewStatus: 'overridden',
            approvedBy: 9,
            approvedAt: '2026-11-20T00:00:00.000Z',
          },
        ];
      }
      return [];
    },
  });
  const repo = createAdminPersistence(mock.client);

  const rows = await repo.recalculateAndPersistAdminRoleWeights({
    careerRoleId: 1,
    autoApprove: true,
    approverId: 1,
    referenceDateIso: '2026-12-01',
    methodologyNote: 'default-note',
    nowIso: '2026-12-01T00:00:00.000Z',
  });

  assert.equal(rows.length, 2);
  assert.equal(mock.txCount, 1);
  assert.equal(mock.ops.filter((o) => o.op === 'delete').length, 0);
  const skill1 = rows.find((r) => r.skill_id === 1)!;
  const skill2 = rows.find((r) => r.skill_id === 2)!;
  assert.equal(skill1.review_status, 'approved');
  assert.equal(skill1.approved_by, 1);
  assert.equal(skill2.review_status, 'overridden');
  assert.equal(skill2.normalized_weight, 77.5);
  assert.equal(skill2.approved_by, 9);
  assert.equal(skill2.methodology_note, 'custom-note');
});

test('persistAdminWeightUpdateAndRenormalize updates ONLY normalizedWeight on sibling rows', async () => {
  const dbRows = [
    {
      id: 11,
      careerRoleId: 1,
      skillId: 1,
      jdOccurrenceCount: 4,
      frequencyNorm: 0.5,
      recencyNorm: 0.5,
      emphasisNorm: 0.5,
      calculatedWeight: 0.5,
      normalizedWeight: 50,
      methodologyNote: 'm',
      reviewStatus: 'pending_review' as const,
      approvedBy: null,
      approvedAt: null,
    },
    {
      id: 12,
      careerRoleId: 1,
      skillId: 2,
      jdOccurrenceCount: 5,
      frequencyNorm: 0.9,
      recencyNorm: 0.8,
      emphasisNorm: 0.7,
      calculatedWeight: 0.83,
      normalizedWeight: 50,
      methodologyNote: 'm',
      reviewStatus: 'overridden' as const,
      approvedBy: 99,
      approvedAt: '2026-11-30T00:00:00.000Z',
    },
  ];

  const mock = createMockDb({
    selectOverride: (op) => {
      if (op.table === 'industry_skill_weights' && op.whereParams?.[0] === 11) {
        return [dbRows[0]];
      }
      if (op.table === 'industry_skill_weights' && op.whereParams?.[0] === 1) {
        return dbRows;
      }
      return [];
    },
    returningOverride: (op) => {
      if (op.table === 'industry_skill_weights' && op.op === 'update') {
        const id = op.whereParams?.[0];
        const base = dbRows.find((r) => r.id === id)!;
        return [{ ...base, ...(op.set as Record<string, unknown>) }];
      }
      return undefined;
    },
  });
  const repo = createAdminPersistence(mock.client);

  const res = await repo.persistAdminWeightUpdateAndRenormalize({
    id: 11,
    frequency_norm: 1.0,
    recency_norm: 1.0,
    emphasis_norm: 1.0,
    review_status: 'approved',
    approver_id: 2,
    approved_at: '2026-12-01T00:00:00.000Z',
  });

  assert.equal(res.updated, true);
  assert.equal(res.updatedWeight?.review_status, 'approved');
  const siblingUpdate = mock.ops.find(
    (o) => o.table === 'industry_skill_weights' && o.op === 'update' && o.whereParams?.[0] === 12,
  );
  assert.ok(siblingUpdate);
  assert.deepEqual(Object.keys(siblingUpdate.set as Record<string, unknown>), ['normalizedWeight']);
});

test('persistAdminWeightUpdateAndRenormalize returns updated: false when target ID is missing', async () => {
  const mock = createMockDb({ selectOverride: () => [] });
  const repo = createAdminPersistence(mock.client);

  const res = await repo.persistAdminWeightUpdateAndRenormalize({
    id: 9999,
    review_status: 'approved',
    approver_id: 1,
    approved_at: '2026-12-01T00:00:00.000Z',
  });

  assert.deepEqual(res, { updated: false, updatedWeight: null, roleWeights: [] });
  assert.equal(mock.ops.filter((o) => o.op === 'update').length, 0);
});

test('intentional admin deletions delete strictly the requested ID(s)', async () => {
  const mock = createMockDb();
  const repo = createAdminPersistence(mock.client);

  assert.equal(await repo.deleteAdminSynonym(14), true);
  assert.equal(await repo.deleteAdminJobDescription(27), true);
  assert.equal(await repo.deleteAdminResource(61), true);

  assert.equal(mock.ops.length, 4);
  const [delSyn, delJdSkills, delJd, delRes] = mock.ops;
  assert.deepEqual(delSyn.whereParams, [14]);
  assert.equal(delJdSkills.table, 'extracted_skills');
  assert.deepEqual(delJdSkills.whereParams, [27]);
  assert.equal(delJd.table, 'job_descriptions');
  assert.deepEqual(delJd.whereParams, [27]);
  assert.deepEqual(delRes.whereParams, [61]);
});

test('PostgreSQL error codes 23505, 23503, 22P02, and 23502 map to sanitized HTTP status codes', () => {
  const wrappedUnique = wrapAdminDbError('test', new Error('outer', { cause: { code: '23505' } }));
  assert.ok(wrappedUnique instanceof AdminDbError);
  assert.equal(wrappedUnique.statusCode, 409);
  assert.equal(extractPgErrorCode(wrappedUnique), '23505');

  const wrappedFk = wrapAdminDbError('test', { cause: { code: '23503' } });
  assert.equal(wrappedFk.statusCode, 422);

  const wrappedSyntax = wrapAdminDbError('test', { code: '22P02' });
  assert.equal(wrappedSyntax.statusCode, 400);

  const wrappedNotNull = wrapAdminDbError('test', { code: '23502' });
  assert.equal(wrappedNotNull.statusCode, 400);

  const wrappedUnknown = wrapAdminDbError('test', new Error('socket hang up'));
  assert.equal(wrappedUnknown.statusCode, 500);
  assert.equal(wrappedUnknown.publicMessage, 'Database operation failed. Please try again later.');
});

test('parsePositiveIntId strictly accepts positive safe integers only', () => {
  assert.equal(parsePositiveIntId(1), 1);
  assert.equal(parsePositiveIntId('42'), 42);
  assert.equal(parsePositiveIntId(' 7 '), 7);

  assert.equal(parsePositiveIntId(0), null);
  assert.equal(parsePositiveIntId('0'), null);
  assert.equal(parsePositiveIntId('-5'), null);
  assert.equal(parsePositiveIntId(-5), null);
  assert.equal(parsePositiveIntId(1.5), null);
  assert.equal(parsePositiveIntId('1.5'), null);
  assert.equal(parsePositiveIntId('abc'), null);
  assert.equal(parsePositiveIntId('12abc'), null);
  assert.equal(parsePositiveIntId(''), null);
  assert.equal(parsePositiveIntId(Number.NaN), null);
  assert.equal(parsePositiveIntId(Number.POSITIVE_INFINITY), null);
  assert.equal(parsePositiveIntId(null), null);
  assert.equal(parsePositiveIntId({}), null);
});

test('static safety check: persistAdminSnapshot is non-deleting and admin routes use scoped helpers + JD lock', () => {
  const dbPersistenceSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/dbPersistence.ts'), 'utf8');
  const snapshotStart = dbPersistenceSrc.indexOf('export async function persistAdminSnapshot()');
  const snapshotEnd = dbPersistenceSrc.indexOf('export async function findOrDeleteResource', snapshotStart);
  assert.ok(snapshotStart !== -1 && snapshotEnd !== -1);
  const snapshotBody = dbPersistenceSrc.slice(snapshotStart, snapshotEnd);

  assert.equal(/notInArray/.test(snapshotBody), false);
  assert.equal(/\.delete\(/.test(snapshotBody), false);
  assert.equal(/schema\.users/.test(snapshotBody), false);

  const adminRouteSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/routes/admin.ts'), 'utf8');
  assert.equal(/persistAdminSnapshot/.test(adminRouteSrc), false);
  assert.ok(/withJdLock/.test(adminRouteSrc));
  assert.ok(/parsePositiveIntId/.test(adminRouteSrc));
  assert.ok(/recalculateAndPersistAdminRoleWeights/.test(adminRouteSrc));
  assert.ok(/persistAdminWeightUpdateAndRenormalize/.test(adminRouteSrc));
});
