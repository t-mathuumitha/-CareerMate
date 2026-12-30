/**
 * Scoped, transaction-safe PostgreSQL persistence helpers for Admin operations.
 *
 * Design guarantees (Phase 1 – Database Safety & Admin Persistence):
 * - Every mutation is strictly scoped to the entity ID(s) explicitly created, updated,
 *   or deleted by the admin action.
 * - Never executes table-wide `notInArray(...)` snapshot deletions, so a stale
 *   in-memory store on one serverless instance cannot delete records created by another.
 * - Never overwrites unrelated `users.is_active` flags.
 * - New entities omit `id` on INSERT so PostgreSQL serial sequences assign unique IDs
 *   without cross-instance collisions, returning the DB-assigned IDs via `.returning()`.
 * - Uses `createAdminPersistence(dbClient)` so unit tests can inject a mock/recording
 *   executor without touching any live database.
 */
import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import * as schema from '../src/db/schema.ts';
import { calculateFrameworkWeights, round2 } from './domain.ts';

type DefaultDb = typeof db;
type DbLike = Pick<DefaultDb, 'select' | 'insert' | 'update' | 'delete' | 'transaction'>;

export class AdminDbError extends Error {
  readonly statusCode: number;
  readonly pgCode: string | null;
  readonly publicMessage: string;

  constructor(
    context: string,
    statusCode: number,
    publicMessage: string,
    pgCode: string | null,
    cause: unknown,
  ) {
    super(publicMessage, { cause });
    this.name = 'AdminDbError';
    this.statusCode = statusCode;
    this.pgCode = pgCode;
    this.publicMessage = publicMessage;
    console.error(`[CareerMate Admin DB Error] ${context} (status=${statusCode}, pgCode=${pgCode ?? 'none'}):`, cause);
  }
}

export function extractPgErrorCode(error: unknown): string | null {
  let cursor: unknown = error;
  for (let depth = 0; depth < 6 && cursor && typeof cursor === 'object'; depth++) {
    const rec = cursor as { code?: unknown; cause?: unknown };
    if (typeof rec.code === 'string' && rec.code.length > 0) {
      return rec.code;
    }
    cursor = rec.cause;
  }
  return null;
}

export function wrapAdminDbError(context: string, error: unknown): AdminDbError {
  if (error instanceof AdminDbError) return error;
  const pgCode = extractPgErrorCode(error);
  if (pgCode === '23505') {
    return new AdminDbError(
      context,
      409,
      'A record with the same unique value already exists.',
      pgCode,
      error,
    );
  }
  if (pgCode === '23503') {
    return new AdminDbError(
      context,
      422,
      'Referenced record does not exist or cannot be modified due to related data.',
      pgCode,
      error,
    );
  }
  if (pgCode === '22P02') {
    return new AdminDbError(
      context,
      400,
      'Invalid identifier or input format.',
      pgCode,
      error,
    );
  }
  if (pgCode === '23502') {
    return new AdminDbError(
      context,
      400,
      'A required field is missing.',
      pgCode,
      error,
    );
  }
  return new AdminDbError(
    context,
    500,
    'Database operation failed. Please try again later.',
    pgCode,
    error,
  );
}

export interface NewCareerRoleInput {
  slug: string;
  title: string;
  description: string | null;
  status: 'active' | 'planned' | 'archived';
  is_active: boolean;
  display_order: number;
}

export interface UpdateCareerRoleInput {
  id: number;
  title: string;
  description: string | null;
  status: 'active' | 'planned' | 'archived';
  is_active: boolean;
}

export interface NewCategoryInput {
  career_role_id: number;
  name: string;
  slug: string;
  category_type: 'technical' | 'professional';
  description: string | null;
  display_order: number;
}

export interface NewSkillInput {
  career_role_id: number;
  category_id: number;
  name: string;
  normalized_name: string;
  skill_type: 'technical' | 'professional';
  description: string | null;
  target_competency_level: string;
  target_score_pct: number;
  is_active: boolean;
}

export interface NewSynonymInput {
  skill_id: number;
  career_role_id: number;
  synonym: string;
  normalized_synonym: string;
  source: string;
}

export interface NewJobDescriptionInput {
  career_role_id: number;
  uploaded_by: number;
  job_title: string;
  company: string;
  location: string | null;
  published_or_collected_date: string;
  source_platform: string;
  source_url: string | null;
  original_text: string;
  cleaned_text: string | null;
  file_name: string | null;
  file_type: string | null;
  content_hash: string;
  is_sample_data: boolean;
  processing_status: string;
  created_at: string;
}

export interface NewExtractedSkillInput {
  job_description_id: number;
  skill_id: number | null;
  raw_term: string;
  matched_method: string;
  confidence_score: number;
  emphasis_label: string;
  emphasis_score: number;
  source_excerpt: string;
  review_status: 'pending_review' | 'approved' | 'corrected' | 'rejected';
  review_notes: string | null;
  reviewed_by: number | null;
  reviewed_at: string | null;
  updated_at: string;
}

export interface UpdateExtractedSkillReviewInput {
  id: number;
  skill_id: number | null;
  emphasis_label: string;
  emphasis_score: number;
  review_status: 'pending_review' | 'approved' | 'corrected' | 'rejected';
  review_notes: string | null;
  reviewed_by: number;
  reviewed_at: string;
  updated_at: string;
}

export interface RoleWeightUpsertInput {
  career_role_id: number;
  skill_id: number;
  jd_occurrence_count: number;
  frequency_norm: number;
  recency_norm: number;
  emphasis_norm: number;
  calculated_weight: number;
  normalized_weight: number;
  methodology_note: string;
  review_status: 'pending_review' | 'approved' | 'overridden';
  approved_by: number | null;
  approved_at: string | null;
}

export interface WeightUpdateInput {
  id: number;
  frequency_norm: number;
  recency_norm: number;
  emphasis_norm: number;
  calculated_weight: number;
  normalized_weight: number;
  review_status: 'pending_review' | 'approved' | 'overridden';
  approved_by: number | null;
  approved_at: string | null;
}

export interface NewQuestionInput {
  career_role_id: number;
  category_id: number;
  skill_id: number;
  question_type: 'objective' | 'scenario_based';
  competency_level: 'basic' | 'intermediate' | 'advanced';
  scenario_text: string | null;
  question_text: string;
  explanation: string | null;
  points: number;
  display_order: number;
  is_active: boolean;
  created_by: number | null;
  updated_at: string;
}

export interface NewQuestionOptionInput {
  id?: number;
  option_label: string;
  option_text: string;
  is_correct: boolean;
  display_order: number;
}

export interface PersistedExtractedSkillRow {
  id: number;
  job_description_id: number;
  skill_id: number | null;
  raw_term: string;
  matched_method: string;
  confidence_score: number;
  emphasis_label: string;
  emphasis_score: number;
  source_excerpt: string;
  review_status: 'pending_review' | 'approved' | 'corrected' | 'rejected';
  review_notes: string | null;
  reviewed_by: number | null;
  reviewed_at: string | null;
  updated_at: string;
}

export interface PersistedQuestionOptionRow {
  id: number;
  question_id: number;
  option_label: string;
  option_text: string;
  is_correct: boolean;
  display_order: number;
}

export interface PersistedRoleWeightRow {
  id: number;
  career_role_id: number;
  skill_id: number;
  jd_occurrence_count: number;
  frequency_norm: number;
  recency_norm: number;
  emphasis_norm: number;
  calculated_weight: number;
  normalized_weight: number;
  methodology_note: string;
  review_status: 'pending_review' | 'approved' | 'overridden';
  approved_by: number | null;
  approved_at: string | null;
}

export interface RecalculateRoleWeightsParams {
  careerRoleId: number;
  autoApprove: boolean;
  approverId: number | null;
  referenceDateIso: string;
  methodologyNote: string;
  nowIso: string;
}

export interface UpdateQuestionInput {
  id: number;
  category_id: number;
  skill_id: number;
  question_type: 'objective' | 'scenario_based';
  competency_level: 'basic' | 'intermediate' | 'advanced';
  scenario_text: string | null;
  question_text: string;
  explanation: string | null;
  is_active: boolean;
  updated_at: string;
}

export interface NewResourceInput {
  skill_id: number;
  category_id: number | null;
  title: string;
  provider: string;
  resource_type: string;
  external_url: string;
  difficulty_level: string;
  estimated_duration: string | null;
  description: string | null;
  availability_status: string;
  created_by: number | null;
}

export interface UpdateResourceInput {
  id: number;
  skill_id: number;
  category_id: number | null;
  title: string;
  provider: string;
  resource_type: string;
  external_url: string;
  difficulty_level: string;
  estimated_duration: string | null;
  description: string | null;
  availability_status: string;
}

export function createAdminPersistence(client: DbLike) {
  return {
    async persistAdminUserStatus(userId: number, isActive: boolean): Promise<boolean> {
      try {
        const rows = await client
          .update(schema.users)
          .set({ isActive })
          .where(eq(schema.users.id, userId))
          .returning({ id: schema.users.id });
        return rows.length > 0;
      } catch (error) {
        throw wrapAdminDbError('persistAdminUserStatus', error);
      }
    },

    async persistAdminCareerRoleCreate(input: NewCareerRoleInput): Promise<number> {
      try {
        const [inserted] = await client
          .insert(schema.careerRoles)
          .values({
            slug: input.slug,
            title: input.title,
            description: input.description,
            status: input.status,
            isActive: input.is_active,
            displayOrder: input.display_order,
          })
          .returning({ id: schema.careerRoles.id });
        return inserted.id;
      } catch (error) {
        throw wrapAdminDbError('persistAdminCareerRoleCreate', error);
      }
    },

    async persistAdminCareerRoleUpdate(input: UpdateCareerRoleInput): Promise<boolean> {
      try {
        const rows = await client
          .update(schema.careerRoles)
          .set({
            title: input.title,
            description: input.description,
            status: input.status,
            isActive: input.is_active,
          })
          .where(eq(schema.careerRoles.id, input.id))
          .returning({ id: schema.careerRoles.id });
        return rows.length > 0;
      } catch (error) {
        throw wrapAdminDbError('persistAdminCareerRoleUpdate', error);
      }
    },

    async persistAdminCategoryCreate(input: NewCategoryInput): Promise<number> {
      try {
        const [inserted] = await client
          .insert(schema.competencyCategories)
          .values({
            careerRoleId: input.career_role_id,
            name: input.name,
            slug: input.slug,
            categoryType: input.category_type,
            description: input.description,
            displayOrder: input.display_order,
          })
          .returning({ id: schema.competencyCategories.id });
        return inserted.id;
      } catch (error) {
        throw wrapAdminDbError('persistAdminCategoryCreate', error);
      }
    },

    async persistAdminSkillCreate(input: NewSkillInput): Promise<number> {
      try {
        const [inserted] = await client
          .insert(schema.skills)
          .values({
            careerRoleId: input.career_role_id,
            categoryId: input.category_id,
            name: input.name,
            normalizedName: input.normalized_name,
            skillType: input.skill_type,
            description: input.description,
            targetCompetencyLevel: input.target_competency_level,
            targetScorePct: input.target_score_pct,
            isActive: input.is_active,
          })
          .returning({ id: schema.skills.id });
        return inserted.id;
      } catch (error) {
        throw wrapAdminDbError('persistAdminSkillCreate', error);
      }
    },

    async persistAdminSynonymCreate(input: NewSynonymInput): Promise<number> {
      try {
        const [inserted] = await client
          .insert(schema.skillSynonyms)
          .values({
            skillId: input.skill_id,
            careerRoleId: input.career_role_id,
            synonym: input.synonym,
            normalizedSynonym: input.normalized_synonym,
            source: input.source,
          })
          .returning({ id: schema.skillSynonyms.id });
        return inserted.id;
      } catch (error) {
        throw wrapAdminDbError('persistAdminSynonymCreate', error);
      }
    },

    async deleteAdminSynonym(synId: number): Promise<boolean> {
      try {
        const rows = await client
          .delete(schema.skillSynonyms)
          .where(eq(schema.skillSynonyms.id, synId))
          .returning({ id: schema.skillSynonyms.id });
        return rows.length > 0;
      } catch (error) {
        throw wrapAdminDbError('deleteAdminSynonym', error);
      }
    },

    async persistAdminJobDescriptionCreate(input: NewJobDescriptionInput): Promise<number> {
      try {
        const [inserted] = await client
          .insert(schema.jobDescriptions)
          .values({
            careerRoleId: input.career_role_id,
            uploadedBy: input.uploaded_by,
            jobTitle: input.job_title,
            company: input.company,
            location: input.location,
            publishedOrCollectedDate: input.published_or_collected_date,
            sourcePlatform: input.source_platform,
            sourceUrl: input.source_url,
            originalText: input.original_text,
            cleanedText: input.cleaned_text,
            fileName: input.file_name,
            fileType: input.file_type,
            contentHash: input.content_hash,
            isSampleData: input.is_sample_data,
            processingStatus: input.processing_status,
            createdAt: input.created_at,
          })
          .returning({ id: schema.jobDescriptions.id });
        return inserted.id;
      } catch (error) {
        throw wrapAdminDbError('persistAdminJobDescriptionCreate', error);
      }
    },

    /**
     * Atomically replaces extracted skills strictly for the single target JD.
     * Verifies the parent JD exists before deleting or inserting any extracted skills,
     * and returns full DB-persisted rows (avoiding array-index ID mapping assumptions).
     */
    async replaceAdminJdExtractedSkills(
      jdId: number,
      processingStatus: string,
      cleanedText: string,
      extractedItems: NewExtractedSkillInput[],
    ): Promise<{ updated: boolean; inserted: PersistedExtractedSkillRow[] }> {
      try {
        return await client.transaction(async (tx) => {
          const updatedJd = await tx
            .update(schema.jobDescriptions)
            .set({
              processingStatus,
              cleanedText,
            })
            .where(eq(schema.jobDescriptions.id, jdId))
            .returning({ id: schema.jobDescriptions.id });

          if (updatedJd.length === 0) {
            return { updated: false, inserted: [] };
          }

          await tx
            .delete(schema.extractedSkills)
            .where(eq(schema.extractedSkills.jobDescriptionId, jdId));

          if (extractedItems.length === 0) {
            return { updated: true, inserted: [] };
          }

          const inserted = await tx
            .insert(schema.extractedSkills)
            .values(
              extractedItems.map((es) => ({
                jobDescriptionId: jdId,
                skillId: es.skill_id,
                rawTerm: es.raw_term,
                matchedMethod: es.matched_method,
                confidenceScore: es.confidence_score,
                emphasisLabel: es.emphasis_label,
                emphasisScore: es.emphasis_score,
                sourceExcerpt: es.source_excerpt,
                reviewStatus: es.review_status,
                reviewNotes: es.review_notes,
                reviewedBy: es.reviewed_by,
                reviewedAt: es.reviewed_at,
                updatedAt: es.updated_at,
              })),
            )
            .returning({
              id: schema.extractedSkills.id,
              jobDescriptionId: schema.extractedSkills.jobDescriptionId,
              skillId: schema.extractedSkills.skillId,
              rawTerm: schema.extractedSkills.rawTerm,
              matchedMethod: schema.extractedSkills.matchedMethod,
              confidenceScore: schema.extractedSkills.confidenceScore,
              emphasisLabel: schema.extractedSkills.emphasisLabel,
              emphasisScore: schema.extractedSkills.emphasisScore,
              sourceExcerpt: schema.extractedSkills.sourceExcerpt,
              reviewStatus: schema.extractedSkills.reviewStatus,
              reviewNotes: schema.extractedSkills.reviewNotes,
              reviewedBy: schema.extractedSkills.reviewedBy,
              reviewedAt: schema.extractedSkills.reviewedAt,
              updatedAt: schema.extractedSkills.updatedAt,
            });

          return {
            updated: true,
            inserted: inserted.map((row) => ({
              id: row.id,
              job_description_id: row.jobDescriptionId,
              skill_id: row.skillId,
              raw_term: row.rawTerm,
              matched_method: row.matchedMethod,
              confidence_score: row.confidenceScore,
              emphasis_label: row.emphasisLabel,
              emphasis_score: row.emphasisScore,
              source_excerpt: row.sourceExcerpt,
              review_status: row.reviewStatus,
              review_notes: row.reviewNotes,
              reviewed_by: row.reviewedBy,
              reviewed_at: row.reviewedAt,
              updated_at: row.updatedAt,
            })),
          };
        });
      } catch (error) {
        throw wrapAdminDbError('replaceAdminJdExtractedSkills', error);
      }
    },

    /**
     * Atomically deletes a single JD and its own extracted_skills rows.
     */
    async deleteAdminJobDescription(jdId: number): Promise<boolean> {
      try {
        return await client.transaction(async (tx) => {
          await tx
            .delete(schema.extractedSkills)
            .where(eq(schema.extractedSkills.jobDescriptionId, jdId));

          const rows = await tx
            .delete(schema.jobDescriptions)
            .where(eq(schema.jobDescriptions.id, jdId))
            .returning({ id: schema.jobDescriptions.id });

          return rows.length > 0;
        });
      } catch (error) {
        throw wrapAdminDbError('deleteAdminJobDescription', error);
      }
    },

    /**
     * Updates a single extracted skill review and optionally inserts a synonym
     * (idempotently respecting `uq_synonyms_role_norm`). Returns early without
     * inserting a synonym if the target extracted skill does not exist.
     */
    async persistAdminExtractedSkillReview(
      review: UpdateExtractedSkillReviewInput,
      newSynonym?: NewSynonymInput | null,
    ): Promise<{ updated: boolean; synonymId: number | null }> {
      try {
        return await client.transaction(async (tx) => {
          const rows = await tx
            .update(schema.extractedSkills)
            .set({
              skillId: review.skill_id,
              emphasisLabel: review.emphasis_label,
              emphasisScore: review.emphasis_score,
              reviewStatus: review.review_status,
              reviewNotes: review.review_notes,
              reviewedBy: review.reviewed_by,
              reviewedAt: review.reviewed_at,
              updatedAt: review.updated_at,
            })
            .where(eq(schema.extractedSkills.id, review.id))
            .returning({ id: schema.extractedSkills.id });

          if (rows.length === 0) {
            return { updated: false, synonymId: null };
          }

          let synonymId: number | null = null;
          if (newSynonym) {
            const insertedSyn = await tx
              .insert(schema.skillSynonyms)
              .values({
                skillId: newSynonym.skill_id,
                careerRoleId: newSynonym.career_role_id,
                synonym: newSynonym.synonym,
                normalizedSynonym: newSynonym.normalized_synonym,
                source: newSynonym.source,
              })
              .onConflictDoNothing({
                target: [schema.skillSynonyms.careerRoleId, schema.skillSynonyms.normalizedSynonym],
              })
              .returning({ id: schema.skillSynonyms.id });
            synonymId = insertedSyn[0]?.id ?? null;
          }

          return { updated: true, synonymId };
        });
      } catch (error) {
        throw wrapAdminDbError('persistAdminExtractedSkillReview', error);
      }
    },

    async persistAdminExtractedSkillsBulkApprove(
      ids: number[],
      reviewerId: number,
      reviewedAt: string,
    ): Promise<number[]> {
      if (ids.length === 0) return [];
      try {
        const rows = await client
          .update(schema.extractedSkills)
          .set({
            reviewStatus: 'approved',
            reviewedBy: reviewerId,
            reviewedAt,
            updatedAt: reviewedAt,
          })
          .where(
            and(
              inArray(schema.extractedSkills.id, ids),
              ne(schema.extractedSkills.reviewStatus, 'approved'),
            ),
          )
          .returning({ id: schema.extractedSkills.id });
        return rows.map((r) => r.id);
      } catch (error) {
        throw wrapAdminDbError('persistAdminExtractedSkillsBulkApprove', error);
      }
    },

    /**
     * Recalculates and upserts industry skill weights for a career role using
     * authoritative PostgreSQL rows inside a single transaction (never stale
     * in-memory store arrays). Preserves `overridden` weights and review statuses
     * directly from the current DB rows.
     */
    async recalculateAndPersistAdminRoleWeights(
      params: RecalculateRoleWeightsParams,
    ): Promise<PersistedRoleWeightRow[]> {
      try {
        return await client.transaction(async (tx) => {
          const roleSkills = await tx
            .select({
              id: schema.skills.id,
              name: schema.skills.name,
            })
            .from(schema.skills)
            .where(
              and(
                eq(schema.skills.careerRoleId, params.careerRoleId),
                eq(schema.skills.isActive, true),
              ),
            );

          if (roleSkills.length === 0) {
            return [];
          }

          const roleJds = await tx
            .select({
              id: schema.jobDescriptions.id,
              publishedOrCollectedDate: schema.jobDescriptions.publishedOrCollectedDate,
            })
            .from(schema.jobDescriptions)
            .where(eq(schema.jobDescriptions.careerRoleId, params.careerRoleId));

          const jdDateById = new Map(roleJds.map((j) => [j.id, j.publishedOrCollectedDate]));
          const jdIds = roleJds.map((j) => j.id);

          const extractedRows =
            jdIds.length > 0
              ? await tx
                  .select({
                    jobDescriptionId: schema.extractedSkills.jobDescriptionId,
                    skillId: schema.extractedSkills.skillId,
                    reviewStatus: schema.extractedSkills.reviewStatus,
                    emphasisScore: schema.extractedSkills.emphasisScore,
                  })
                  .from(schema.extractedSkills)
                  .where(inArray(schema.extractedSkills.jobDescriptionId, jdIds))
              : [];

          const existingRows = await tx
            .select({
              id: schema.industrySkillWeights.id,
              careerRoleId: schema.industrySkillWeights.careerRoleId,
              skillId: schema.industrySkillWeights.skillId,
              normalizedWeight: schema.industrySkillWeights.normalizedWeight,
              methodologyNote: schema.industrySkillWeights.methodologyNote,
              reviewStatus: schema.industrySkillWeights.reviewStatus,
              approvedBy: schema.industrySkillWeights.approvedBy,
              approvedAt: schema.industrySkillWeights.approvedAt,
            })
            .from(schema.industrySkillWeights)
            .where(eq(schema.industrySkillWeights.careerRoleId, params.careerRoleId));

          const existingBySkill = new Map(existingRows.map((row) => [row.skillId, row]));

          const calculated = calculateFrameworkWeights(
            roleSkills,
            extractedRows.map((e) => ({
              skill_id: e.skillId,
              review_status: e.reviewStatus,
              emphasis_score: e.emphasisScore,
              published_or_collected_date:
                jdDateById.get(e.jobDescriptionId) ?? params.referenceDateIso,
              job_description_id: e.jobDescriptionId,
            })),
            params.referenceDateIso,
          );

          const persisted: PersistedRoleWeightRow[] = [];
          for (const calc of calculated) {
            const existing = existingBySkill.get(calc.skill_id);
            const isOverridden = existing?.reviewStatus === 'overridden';
            const nextNormalizedWeight = isOverridden
              ? existing.normalizedWeight
              : calc.normalized_weight;
            const nextMethodologyNote = existing ? existing.methodologyNote : params.methodologyNote;
            const nextReviewStatus = isOverridden
              ? existing.reviewStatus
              : params.autoApprove
                ? 'approved'
                : 'pending_review';
            const nextApprovedBy = isOverridden
              ? existing.approvedBy
              : params.autoApprove
                ? params.approverId
                : null;
            const nextApprovedAt = isOverridden
              ? existing.approvedAt
              : params.autoApprove
                ? params.nowIso
                : null;

            const [row] = await tx
              .insert(schema.industrySkillWeights)
              .values({
                careerRoleId: params.careerRoleId,
                skillId: calc.skill_id,
                jdOccurrenceCount: calc.jd_occurrence_count,
                frequencyNorm: calc.frequency_norm,
                recencyNorm: calc.recency_norm,
                emphasisNorm: calc.emphasis_norm,
                calculatedWeight: calc.calculated_weight,
                normalizedWeight: nextNormalizedWeight,
                methodologyNote: nextMethodologyNote,
                reviewStatus: nextReviewStatus,
                approvedBy: nextApprovedBy,
                approvedAt: nextApprovedAt,
              })
              .onConflictDoUpdate({
                target: [
                  schema.industrySkillWeights.careerRoleId,
                  schema.industrySkillWeights.skillId,
                ],
                set: {
                  jdOccurrenceCount: calc.jd_occurrence_count,
                  frequencyNorm: calc.frequency_norm,
                  recencyNorm: calc.recency_norm,
                  emphasisNorm: calc.emphasis_norm,
                  calculatedWeight: calc.calculated_weight,
                  normalizedWeight: nextNormalizedWeight,
                  methodologyNote: nextMethodologyNote,
                  reviewStatus: nextReviewStatus,
                  approvedBy: nextApprovedBy,
                  approvedAt: nextApprovedAt,
                },
              })
              .returning({
                id: schema.industrySkillWeights.id,
                careerRoleId: schema.industrySkillWeights.careerRoleId,
                skillId: schema.industrySkillWeights.skillId,
                jdOccurrenceCount: schema.industrySkillWeights.jdOccurrenceCount,
                frequencyNorm: schema.industrySkillWeights.frequencyNorm,
                recencyNorm: schema.industrySkillWeights.recencyNorm,
                emphasisNorm: schema.industrySkillWeights.emphasisNorm,
                calculatedWeight: schema.industrySkillWeights.calculatedWeight,
                normalizedWeight: schema.industrySkillWeights.normalizedWeight,
                methodologyNote: schema.industrySkillWeights.methodologyNote,
                reviewStatus: schema.industrySkillWeights.reviewStatus,
                approvedBy: schema.industrySkillWeights.approvedBy,
                approvedAt: schema.industrySkillWeights.approvedAt,
              });

            persisted.push({
              id: row.id,
              career_role_id: row.careerRoleId,
              skill_id: row.skillId,
              jd_occurrence_count: row.jdOccurrenceCount,
              frequency_norm: row.frequencyNorm,
              recency_norm: row.recencyNorm,
              emphasis_norm: row.emphasisNorm,
              calculated_weight: row.calculatedWeight,
              normalized_weight: row.normalizedWeight,
              methodology_note: row.methodologyNote,
              review_status: row.reviewStatus,
              approved_by: row.approvedBy,
              approved_at: row.approvedAt,
            });
          }

          return persisted;
        });
      } catch (error) {
        throw wrapAdminDbError('recalculateAndPersistAdminRoleWeights', error);
      }
    },

    /**
     * Upserts a single target weight inside a transaction and re-normalizes sibling
     * rows strictly from fresh PostgreSQL rows — updating ONLY `normalizedWeight`
     * on siblings so concurrent factor/status/approval edits are never overwritten.
     */
    async persistAdminWeightUpdateAndRenormalize(input: {
      id: number;
      frequency_norm?: number;
      recency_norm?: number;
      emphasis_norm?: number;
      review_status?: 'pending_review' | 'approved' | 'overridden';
      approver_id: number;
      approved_at: string;
    }): Promise<{
      updated: boolean;
      updatedWeight: PersistedRoleWeightRow | null;
      roleWeights: PersistedRoleWeightRow[];
    }> {
      try {
        return await client.transaction(async (tx) => {
          const existingTargets = await tx
            .select({
              id: schema.industrySkillWeights.id,
              careerRoleId: schema.industrySkillWeights.careerRoleId,
              skillId: schema.industrySkillWeights.skillId,
              jdOccurrenceCount: schema.industrySkillWeights.jdOccurrenceCount,
              frequencyNorm: schema.industrySkillWeights.frequencyNorm,
              recencyNorm: schema.industrySkillWeights.recencyNorm,
              emphasisNorm: schema.industrySkillWeights.emphasisNorm,
              calculatedWeight: schema.industrySkillWeights.calculatedWeight,
              normalizedWeight: schema.industrySkillWeights.normalizedWeight,
              methodologyNote: schema.industrySkillWeights.methodologyNote,
              reviewStatus: schema.industrySkillWeights.reviewStatus,
              approvedBy: schema.industrySkillWeights.approvedBy,
              approvedAt: schema.industrySkillWeights.approvedAt,
            })
            .from(schema.industrySkillWeights)
            .where(eq(schema.industrySkillWeights.id, input.id));

          if (existingTargets.length === 0) {
            return { updated: false, updatedWeight: null, roleWeights: [] };
          }

          const target = existingTargets[0];
          const nextFreq =
            input.frequency_norm !== undefined ? input.frequency_norm : target.frequencyNorm;
          const nextRecency =
            input.recency_norm !== undefined ? input.recency_norm : target.recencyNorm;
          const nextEmphasis =
            input.emphasis_norm !== undefined ? input.emphasis_norm : target.emphasisNorm;
          const nextCalculated = round2(0.5 * nextFreq + 0.3 * nextRecency + 0.2 * nextEmphasis);
          const nextStatus = input.review_status ?? target.reviewStatus;
          const approving = input.review_status === 'approved' || input.review_status === 'overridden';
          const nextApprovedBy = approving ? input.approver_id : target.approvedBy;
          const nextApprovedAt = approving ? input.approved_at : target.approvedAt;

          const roleRows = await tx
            .select({
              id: schema.industrySkillWeights.id,
              careerRoleId: schema.industrySkillWeights.careerRoleId,
              skillId: schema.industrySkillWeights.skillId,
              jdOccurrenceCount: schema.industrySkillWeights.jdOccurrenceCount,
              frequencyNorm: schema.industrySkillWeights.frequencyNorm,
              recencyNorm: schema.industrySkillWeights.recencyNorm,
              emphasisNorm: schema.industrySkillWeights.emphasisNorm,
              calculatedWeight: schema.industrySkillWeights.calculatedWeight,
              normalizedWeight: schema.industrySkillWeights.normalizedWeight,
              methodologyNote: schema.industrySkillWeights.methodologyNote,
              reviewStatus: schema.industrySkillWeights.reviewStatus,
              approvedBy: schema.industrySkillWeights.approvedBy,
              approvedAt: schema.industrySkillWeights.approvedAt,
            })
            .from(schema.industrySkillWeights)
            .where(eq(schema.industrySkillWeights.careerRoleId, target.careerRoleId));

          const totalCalc = roleRows.reduce(
            (sum, rw) => sum + (rw.id === target.id ? nextCalculated : rw.calculatedWeight),
            0,
          );

          const persistedRoleWeights: PersistedRoleWeightRow[] = [];
          let updatedWeight: PersistedRoleWeightRow | null = null;

          for (const rw of roleRows) {
            const isTarget = rw.id === target.id;
            const calc = isTarget ? nextCalculated : rw.calculatedWeight;
            const nextNorm = totalCalc > 0 ? round2((calc / totalCalc) * 100) : rw.normalizedWeight;

            if (isTarget) {
              const [saved] = await tx
                .update(schema.industrySkillWeights)
                .set({
                  frequencyNorm: nextFreq,
                  recencyNorm: nextRecency,
                  emphasisNorm: nextEmphasis,
                  calculatedWeight: nextCalculated,
                  normalizedWeight: nextNorm,
                  reviewStatus: nextStatus,
                  approvedBy: nextApprovedBy,
                  approvedAt: nextApprovedAt,
                })
                .where(eq(schema.industrySkillWeights.id, target.id))
                .returning({
                  id: schema.industrySkillWeights.id,
                  careerRoleId: schema.industrySkillWeights.careerRoleId,
                  skillId: schema.industrySkillWeights.skillId,
                  jdOccurrenceCount: schema.industrySkillWeights.jdOccurrenceCount,
                  frequencyNorm: schema.industrySkillWeights.frequencyNorm,
                  recencyNorm: schema.industrySkillWeights.recencyNorm,
                  emphasisNorm: schema.industrySkillWeights.emphasisNorm,
                  calculatedWeight: schema.industrySkillWeights.calculatedWeight,
                  normalizedWeight: schema.industrySkillWeights.normalizedWeight,
                  methodologyNote: schema.industrySkillWeights.methodologyNote,
                  reviewStatus: schema.industrySkillWeights.reviewStatus,
                  approvedBy: schema.industrySkillWeights.approvedBy,
                  approvedAt: schema.industrySkillWeights.approvedAt,
                });

              if (saved) {
                const dto: PersistedRoleWeightRow = {
                  id: saved.id,
                  career_role_id: saved.careerRoleId,
                  skill_id: saved.skillId,
                  jd_occurrence_count: saved.jdOccurrenceCount,
                  frequency_norm: saved.frequencyNorm,
                  recency_norm: saved.recencyNorm,
                  emphasis_norm: saved.emphasisNorm,
                  calculated_weight: saved.calculatedWeight,
                  normalized_weight: saved.normalizedWeight,
                  methodology_note: saved.methodologyNote,
                  review_status: saved.reviewStatus,
                  approved_by: saved.approvedBy,
                  approved_at: saved.approvedAt,
                };
                updatedWeight = dto;
                persistedRoleWeights.push(dto);
              }
            } else {
              // Update strictly normalizedWeight on sibling rows so concurrent edits to
              // factor values, review_status, or approvals on other skills are never clobbered.
              const [savedSibling] = await tx
                .update(schema.industrySkillWeights)
                .set({
                  normalizedWeight: nextNorm,
                })
                .where(eq(schema.industrySkillWeights.id, rw.id))
                .returning({
                  id: schema.industrySkillWeights.id,
                  careerRoleId: schema.industrySkillWeights.careerRoleId,
                  skillId: schema.industrySkillWeights.skillId,
                  jdOccurrenceCount: schema.industrySkillWeights.jdOccurrenceCount,
                  frequencyNorm: schema.industrySkillWeights.frequencyNorm,
                  recencyNorm: schema.industrySkillWeights.recencyNorm,
                  emphasisNorm: schema.industrySkillWeights.emphasisNorm,
                  calculatedWeight: schema.industrySkillWeights.calculatedWeight,
                  normalizedWeight: schema.industrySkillWeights.normalizedWeight,
                  methodologyNote: schema.industrySkillWeights.methodologyNote,
                  reviewStatus: schema.industrySkillWeights.reviewStatus,
                  approvedBy: schema.industrySkillWeights.approvedBy,
                  approvedAt: schema.industrySkillWeights.approvedAt,
                });

              if (savedSibling) {
                persistedRoleWeights.push({
                  id: savedSibling.id,
                  career_role_id: savedSibling.careerRoleId,
                  skill_id: savedSibling.skillId,
                  jd_occurrence_count: savedSibling.jdOccurrenceCount,
                  frequency_norm: savedSibling.frequencyNorm,
                  recency_norm: savedSibling.recencyNorm,
                  emphasis_norm: savedSibling.emphasisNorm,
                  calculated_weight: savedSibling.calculatedWeight,
                  normalized_weight: savedSibling.normalizedWeight,
                  methodology_note: savedSibling.methodologyNote,
                  review_status: savedSibling.reviewStatus,
                  approved_by: savedSibling.approvedBy,
                  approved_at: savedSibling.approvedAt,
                });
              }
            }
          }

          return {
            updated: updatedWeight !== null,
            updatedWeight,
            roleWeights: persistedRoleWeights,
          };
        });
      } catch (error) {
        throw wrapAdminDbError('persistAdminWeightUpdateAndRenormalize', error);
      }
    },

    /**
     * Upserts industry skill weights strictly using the natural unique key
     * `(career_role_id, skill_id)` so concurrent recalculations never duplicate
     * rows or delete weights for other skills/roles.
     */
    async persistAdminRoleWeights(
      weights: RoleWeightUpsertInput[],
    ): Promise<PersistedRoleWeightRow[]> {
      if (weights.length === 0) return [];
      try {
        return await client.transaction(async (tx) => {
          const results: PersistedRoleWeightRow[] = [];
          for (const w of weights) {
            const [row] = await tx
              .insert(schema.industrySkillWeights)
              .values({
                careerRoleId: w.career_role_id,
                skillId: w.skill_id,
                jdOccurrenceCount: w.jd_occurrence_count,
                frequencyNorm: w.frequency_norm,
                recencyNorm: w.recency_norm,
                emphasisNorm: w.emphasis_norm,
                calculatedWeight: w.calculated_weight,
                normalizedWeight: w.normalized_weight,
                methodologyNote: w.methodology_note,
                reviewStatus: w.review_status,
                approvedBy: w.approved_by,
                approvedAt: w.approved_at,
              })
              .onConflictDoUpdate({
                target: [
                  schema.industrySkillWeights.careerRoleId,
                  schema.industrySkillWeights.skillId,
                ],
                set: {
                  jdOccurrenceCount: w.jd_occurrence_count,
                  frequencyNorm: w.frequency_norm,
                  recencyNorm: w.recency_norm,
                  emphasisNorm: w.emphasis_norm,
                  calculatedWeight: w.calculated_weight,
                  normalizedWeight: w.normalized_weight,
                  methodologyNote: w.methodology_note,
                  reviewStatus: w.review_status,
                  approvedBy: w.approved_by,
                  approvedAt: w.approved_at,
                },
              })
              .returning({
                id: schema.industrySkillWeights.id,
                careerRoleId: schema.industrySkillWeights.careerRoleId,
                skillId: schema.industrySkillWeights.skillId,
                jdOccurrenceCount: schema.industrySkillWeights.jdOccurrenceCount,
                frequencyNorm: schema.industrySkillWeights.frequencyNorm,
                recencyNorm: schema.industrySkillWeights.recencyNorm,
                emphasisNorm: schema.industrySkillWeights.emphasisNorm,
                calculatedWeight: schema.industrySkillWeights.calculatedWeight,
                normalizedWeight: schema.industrySkillWeights.normalizedWeight,
                methodologyNote: schema.industrySkillWeights.methodologyNote,
                reviewStatus: schema.industrySkillWeights.reviewStatus,
                approvedBy: schema.industrySkillWeights.approvedBy,
                approvedAt: schema.industrySkillWeights.approvedAt,
              });
            results.push({
              id: row.id,
              career_role_id: row.careerRoleId,
              skill_id: row.skillId,
              jd_occurrence_count: row.jdOccurrenceCount,
              frequency_norm: row.frequencyNorm,
              recency_norm: row.recencyNorm,
              emphasis_norm: row.emphasisNorm,
              calculated_weight: row.calculatedWeight,
              normalized_weight: row.normalizedWeight,
              methodology_note: row.methodologyNote,
              review_status: row.reviewStatus,
              approved_by: row.approvedBy,
              approved_at: row.approvedAt,
            });
          }
          return results;
        });
      } catch (error) {
        throw wrapAdminDbError('persistAdminRoleWeights', error);
      }
    },

    async persistAdminRoleWeightsApproval(
      careerRoleId: number,
      approverId: number,
      approvedAt: string,
    ): Promise<number[]> {
      try {
        const rows = await client
          .update(schema.industrySkillWeights)
          .set({
            reviewStatus: 'approved',
            approvedBy: approverId,
            approvedAt,
          })
          .where(eq(schema.industrySkillWeights.careerRoleId, careerRoleId))
          .returning({ id: schema.industrySkillWeights.id });
        return rows.map((r) => r.id);
      } catch (error) {
        throw wrapAdminDbError('persistAdminRoleWeightsApproval', error);
      }
    },

    async persistAdminWeightUpdate(input: WeightUpdateInput): Promise<boolean> {
      try {
        const rows = await client
          .update(schema.industrySkillWeights)
          .set({
            frequencyNorm: input.frequency_norm,
            recencyNorm: input.recency_norm,
            emphasisNorm: input.emphasis_norm,
            calculatedWeight: input.calculated_weight,
            normalizedWeight: input.normalized_weight,
            reviewStatus: input.review_status,
            approvedBy: input.approved_by,
            approvedAt: input.approved_at,
          })
          .where(eq(schema.industrySkillWeights.id, input.id))
          .returning({ id: schema.industrySkillWeights.id });
        return rows.length > 0;
      } catch (error) {
        throw wrapAdminDbError('persistAdminWeightUpdate', error);
      }
    },

    async persistAdminQuestionCreate(
      question: NewQuestionInput,
      options: NewQuestionOptionInput[],
    ): Promise<{ questionId: number; options: PersistedQuestionOptionRow[] }> {
      try {
        return await client.transaction(async (tx) => {
          const [insertedQ] = await tx
            .insert(schema.questions)
            .values({
              careerRoleId: question.career_role_id,
              categoryId: question.category_id,
              skillId: question.skill_id,
              questionType: question.question_type,
              competencyLevel: question.competency_level,
              scenarioText: question.scenario_text,
              questionText: question.question_text,
              explanation: question.explanation,
              points: question.points,
              displayOrder: question.display_order,
              isActive: question.is_active,
              createdBy: question.created_by,
              updatedAt: question.updated_at,
            })
            .returning({ id: schema.questions.id });

          if (options.length === 0) {
            return { questionId: insertedQ.id, options: [] };
          }

          const insertedOpts = await tx
            .insert(schema.questionOptions)
            .values(
              options.map((o) => ({
                questionId: insertedQ.id,
                optionLabel: o.option_label,
                optionText: o.option_text,
                isCorrect: o.is_correct,
                displayOrder: o.display_order,
              })),
            )
            .returning({
              id: schema.questionOptions.id,
              questionId: schema.questionOptions.questionId,
              optionLabel: schema.questionOptions.optionLabel,
              optionText: schema.questionOptions.optionText,
              isCorrect: schema.questionOptions.isCorrect,
              displayOrder: schema.questionOptions.displayOrder,
            });

          return {
            questionId: insertedQ.id,
            options: insertedOpts
              .map((o) => ({
                id: o.id,
                question_id: o.questionId,
                option_label: o.optionLabel,
                option_text: o.optionText,
                is_correct: o.isCorrect,
                display_order: o.displayOrder,
              }))
              .sort((a, b) => a.display_order - b.display_order),
          };
        });
      } catch (error) {
        throw wrapAdminDbError('persistAdminQuestionCreate', error);
      }
    },

    /**
     * Updates a single question. When `newOptions` is provided, diffs against
     * current PostgreSQL rows to avoid destructive delete+reinsert churn:
     * - Identical options perform zero DELETE/INSERT/UPDATE writes.
     * - Matching options (by ID when valid, otherwise by display_order) are updated
     *   in place ONLY when a field actually changed, preserving option IDs and
     *   historical `student_answers.selected_option_id` references.
     * - Only truly removed options are deleted, and only newly added options inserted.
     */
    async persistAdminQuestionUpdate(
      question: UpdateQuestionInput,
      newOptions?: NewQuestionOptionInput[],
    ): Promise<{
      updated: boolean;
      optionsChanged: boolean;
      options: PersistedQuestionOptionRow[] | null;
    }> {
      try {
        return await client.transaction(async (tx) => {
          const rows = await tx
            .update(schema.questions)
            .set({
              categoryId: question.category_id,
              skillId: question.skill_id,
              questionType: question.question_type,
              competencyLevel: question.competency_level,
              scenarioText: question.scenario_text,
              questionText: question.question_text,
              explanation: question.explanation,
              isActive: question.is_active,
              updatedAt: question.updated_at,
            })
            .where(eq(schema.questions.id, question.id))
            .returning({ id: schema.questions.id });

          if (rows.length === 0) {
            return { updated: false, optionsChanged: false, options: null };
          }

          if (newOptions === undefined) {
            return { updated: true, optionsChanged: false, options: null };
          }

          const existingRows = await tx
            .select({
              id: schema.questionOptions.id,
              questionId: schema.questionOptions.questionId,
              optionLabel: schema.questionOptions.optionLabel,
              optionText: schema.questionOptions.optionText,
              isCorrect: schema.questionOptions.isCorrect,
              displayOrder: schema.questionOptions.displayOrder,
            })
            .from(schema.questionOptions)
            .where(eq(schema.questionOptions.questionId, question.id))
            .orderBy(asc(schema.questionOptions.displayOrder), asc(schema.questionOptions.id));

          const existingById = new Map(existingRows.map((o) => [o.id, o]));
          const unmatchedExisting = new Set(existingRows.map((o) => o.id));
          const pairedExistingIds = new Map<number, number>(); // index in newOptions -> existing id

          // Pass 1: explicit ID match (only if the ID belongs to this question)
          newOptions.forEach((opt, idx) => {
            if (opt.id !== undefined && existingById.has(opt.id) && unmatchedExisting.has(opt.id)) {
              pairedExistingIds.set(idx, opt.id);
              unmatchedExisting.delete(opt.id);
            }
          });

          // Pass 2: match remaining by display_order so clients that omit option IDs
          // preserve existing option IDs and student_answers references
          const remainingByOrder = new Map<number, number>();
          for (const ex of existingRows) {
            if (unmatchedExisting.has(ex.id) && !remainingByOrder.has(ex.displayOrder)) {
              remainingByOrder.set(ex.displayOrder, ex.id);
            }
          }
          newOptions.forEach((opt, idx) => {
            if (pairedExistingIds.has(idx)) return;
            const byOrderId = remainingByOrder.get(opt.display_order);
            if (byOrderId !== undefined && unmatchedExisting.has(byOrderId)) {
              pairedExistingIds.set(idx, byOrderId);
              unmatchedExisting.delete(byOrderId);
              remainingByOrder.delete(opt.display_order);
            }
          });

          let optionsChanged = false;
          const finalOptions: PersistedQuestionOptionRow[] = [];
          const toInsert: NewQuestionOptionInput[] = [];

          for (let idx = 0; idx < newOptions.length; idx++) {
            const opt = newOptions[idx];
            const matchedId = pairedExistingIds.get(idx);
            if (matchedId === undefined) {
              toInsert.push(opt);
              continue;
            }
            const ex = existingById.get(matchedId)!;
            const same =
              ex.optionLabel === opt.option_label &&
              ex.optionText === opt.option_text &&
              ex.isCorrect === opt.is_correct &&
              ex.displayOrder === opt.display_order;

            if (same) {
              finalOptions.push({
                id: ex.id,
                question_id: ex.questionId,
                option_label: ex.optionLabel,
                option_text: ex.optionText,
                is_correct: ex.isCorrect,
                display_order: ex.displayOrder,
              });
            } else {
              optionsChanged = true;
              const [updatedOpt] = await tx
                .update(schema.questionOptions)
                .set({
                  optionLabel: opt.option_label,
                  optionText: opt.option_text,
                  isCorrect: opt.is_correct,
                  displayOrder: opt.display_order,
                })
                .where(
                  and(
                    eq(schema.questionOptions.id, ex.id),
                    eq(schema.questionOptions.questionId, question.id),
                  ),
                )
                .returning({
                  id: schema.questionOptions.id,
                  questionId: schema.questionOptions.questionId,
                  optionLabel: schema.questionOptions.optionLabel,
                  optionText: schema.questionOptions.optionText,
                  isCorrect: schema.questionOptions.isCorrect,
                  displayOrder: schema.questionOptions.displayOrder,
                });
              if (updatedOpt) {
                finalOptions.push({
                  id: updatedOpt.id,
                  question_id: updatedOpt.questionId,
                  option_label: updatedOpt.optionLabel,
                  option_text: updatedOpt.optionText,
                  is_correct: updatedOpt.isCorrect,
                  display_order: updatedOpt.displayOrder,
                });
              }
            }
          }

          if (unmatchedExisting.size > 0) {
            optionsChanged = true;
            await tx
              .delete(schema.questionOptions)
              .where(
                and(
                  eq(schema.questionOptions.questionId, question.id),
                  inArray(schema.questionOptions.id, Array.from(unmatchedExisting)),
                ),
              );
          }

          if (toInsert.length > 0) {
            optionsChanged = true;
            const insertedOpts = await tx
              .insert(schema.questionOptions)
              .values(
                toInsert.map((o) => ({
                  questionId: question.id,
                  optionLabel: o.option_label,
                  optionText: o.option_text,
                  isCorrect: o.is_correct,
                  displayOrder: o.display_order,
                })),
              )
              .returning({
                id: schema.questionOptions.id,
                questionId: schema.questionOptions.questionId,
                optionLabel: schema.questionOptions.optionLabel,
                optionText: schema.questionOptions.optionText,
                isCorrect: schema.questionOptions.isCorrect,
                displayOrder: schema.questionOptions.displayOrder,
              });
            for (const o of insertedOpts) {
              finalOptions.push({
                id: o.id,
                question_id: o.questionId,
                option_label: o.optionLabel,
                option_text: o.optionText,
                is_correct: o.isCorrect,
                display_order: o.displayOrder,
              });
            }
          }

          finalOptions.sort((a, b) => a.display_order - b.display_order || a.id - b.id);

          return {
            updated: true,
            optionsChanged,
            options: finalOptions,
          };
        });
      } catch (error) {
        throw wrapAdminDbError('persistAdminQuestionUpdate', error);
      }
    },

    async persistAdminQuestionActiveStatus(
      questionId: number,
      isActive: boolean,
      updatedAt: string,
    ): Promise<boolean> {
      try {
        const rows = await client
          .update(schema.questions)
          .set({ isActive, updatedAt })
          .where(eq(schema.questions.id, questionId))
          .returning({ id: schema.questions.id });
        return rows.length > 0;
      } catch (error) {
        throw wrapAdminDbError('persistAdminQuestionActiveStatus', error);
      }
    },

    async persistAdminResourceCreate(input: NewResourceInput): Promise<number> {
      try {
        const [inserted] = await client
          .insert(schema.learningResources)
          .values({
            skillId: input.skill_id,
            categoryId: input.category_id,
            title: input.title,
            provider: input.provider,
            resourceType: input.resource_type,
            externalUrl: input.external_url,
            difficultyLevel: input.difficulty_level,
            estimatedDuration: input.estimated_duration,
            description: input.description,
            availabilityStatus: input.availability_status,
            createdBy: input.created_by,
          })
          .returning({ id: schema.learningResources.id });
        return inserted.id;
      } catch (error) {
        throw wrapAdminDbError('persistAdminResourceCreate', error);
      }
    },

    async persistAdminResourceUpdate(input: UpdateResourceInput): Promise<boolean> {
      try {
        const rows = await client
          .update(schema.learningResources)
          .set({
            skillId: input.skill_id,
            categoryId: input.category_id,
            title: input.title,
            provider: input.provider,
            resourceType: input.resource_type,
            externalUrl: input.external_url,
            difficultyLevel: input.difficulty_level,
            estimatedDuration: input.estimated_duration,
            description: input.description,
            availabilityStatus: input.availability_status,
          })
          .where(eq(schema.learningResources.id, input.id))
          .returning({ id: schema.learningResources.id });
        return rows.length > 0;
      } catch (error) {
        throw wrapAdminDbError('persistAdminResourceUpdate', error);
      }
    },

    /**
     * Deletes strictly the single target learning resource.
     * Database foreign keys handle `SET NULL` on roadmap_activities/study_notes and
     * `CASCADE` on resource-owned progress/visit/quiz tables.
     */
    async deleteAdminResource(resourceId: number): Promise<boolean> {
      try {
        const rows = await client
          .delete(schema.learningResources)
          .where(eq(schema.learningResources.id, resourceId))
          .returning({ id: schema.learningResources.id });
        return rows.length > 0;
      } catch (error) {
        throw wrapAdminDbError('deleteAdminResource', error);
      }
    },
  };
}

export const {
  persistAdminUserStatus,
  persistAdminCareerRoleCreate,
  persistAdminCareerRoleUpdate,
  persistAdminCategoryCreate,
  persistAdminSkillCreate,
  persistAdminSynonymCreate,
  deleteAdminSynonym,
  persistAdminJobDescriptionCreate,
  replaceAdminJdExtractedSkills,
  deleteAdminJobDescription,
  persistAdminExtractedSkillReview,
  persistAdminExtractedSkillsBulkApprove,
  recalculateAndPersistAdminRoleWeights,
  persistAdminWeightUpdateAndRenormalize,
  persistAdminRoleWeights,
  persistAdminRoleWeightsApproval,
  persistAdminWeightUpdate,
  persistAdminQuestionCreate,
  persistAdminQuestionUpdate,
  persistAdminQuestionActiveStatus,
  persistAdminResourceCreate,
  persistAdminResourceUpdate,
  deleteAdminResource,
} = createAdminPersistence(db);
