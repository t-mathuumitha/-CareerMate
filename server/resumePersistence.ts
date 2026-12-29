/**
 * Direct Cloud SQL (PostgreSQL via Drizzle) persistence layer for AI Resume Analyzer.
 *
 * Design decisions:
 * - Resumes and analysis history are NOT kept in CareerMateStore memory, keeping RAM lean
 *   and guaranteeing native survival across logout, login, restarts, and redeployments.
 * - `fileDataBase64` is intentionally omitted from all metadata/list projections and is only
 *   selected inside `getResumeFileForUser` for the authenticated download endpoint.
 * - Every query strictly enforces `userId` ownership isolation.
 */
import { and, desc, eq } from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import { resumeAnalyses, resumes } from '../src/db/schema.ts';

export interface ResumeMetadataRow {
  id: number;
  userId: number;
  originalFilename: string;
  mimeType: string;
  fileExt: 'pdf' | 'docx';
  fileSizeBytes: number;
  contentHash: string;
  wordCount: number;
  pageCount: number;
  extractionStatus: 'extracted' | 'no_text_scanned' | 'failed';
  extractionWarning: string | null;
  isActive: boolean;
  uploadedAt: string;
  updatedAt: string;
}

export interface ResumeForAnalysisRow extends ResumeMetadataRow {
  extractedText: string;
}

export interface ResumeFileDownloadRow {
  id: number;
  userId: number;
  originalFilename: string;
  mimeType: string;
  fileExt: 'pdf' | 'docx';
  fileSizeBytes: number;
  fileDataBase64: string | null;
}

export interface ResumeAnalysisSummaryRow {
  id: number;
  resumeId: number;
  originalFilename: string | null;
  careerRoleId: number;
  careerRoleTitle: string;
  overallQualityScore: number;
  careerRelevanceScore: number;
  skillsMatchPct: number;
  modelUsed: string;
  analysisSummary: string;
  createdAt: string;
}

export interface ResumeAnalysisFullRow {
  id: number;
  resumeId: number;
  userId: number;
  originalFilename: string | null;
  careerRoleId: number;
  careerRoleTitle: string;
  basedOnAttemptId: number | null;
  overallQualityScore: number;
  careerRelevanceScore: number;
  skillsMatchPct: number;
  scoreBreakdownJson: Record<string, unknown>;
  sectionAnalysisJson: Array<Record<string, unknown>>;
  extractedSkillsJson: Record<string, unknown>;
  skillMatchingJson: Record<string, unknown>;
  strengthsJson: string[];
  improvementAreasJson: string[];
  recommendationsJson: Array<Record<string, unknown>>;
  rewriteSuggestionsJson: Array<Record<string, unknown>>;
  missingKeywordsJson: Array<Record<string, unknown>>;
  grammarClarityJson: Record<string, unknown>;
  roadmapAlignmentJson: Record<string, unknown>;
  modelUsed: string;
  analysisSummary: string;
  createdAt: string;
}

const resumeMetadataColumns = {
  id: resumes.id,
  userId: resumes.userId,
  originalFilename: resumes.originalFilename,
  mimeType: resumes.mimeType,
  fileExt: resumes.fileExt,
  fileSizeBytes: resumes.fileSizeBytes,
  contentHash: resumes.contentHash,
  wordCount: resumes.wordCount,
  pageCount: resumes.pageCount,
  extractionStatus: resumes.extractionStatus,
  extractionWarning: resumes.extractionWarning,
  isActive: resumes.isActive,
  uploadedAt: resumes.uploadedAt,
  updatedAt: resumes.updatedAt,
};

export async function getActiveResumeForUser(userId: number): Promise<ResumeMetadataRow | null> {
  const rows = await db
    .select(resumeMetadataColumns)
    .from(resumes)
    .where(and(eq(resumes.userId, userId), eq(resumes.isActive, true)))
    .orderBy(desc(resumes.uploadedAt), desc(resumes.id))
    .limit(1);
  return rows[0] ?? null;
}

export async function listResumesForUser(userId: number): Promise<ResumeMetadataRow[]> {
  return db
    .select(resumeMetadataColumns)
    .from(resumes)
    .where(eq(resumes.userId, userId))
    .orderBy(desc(resumes.uploadedAt), desc(resumes.id))
    .limit(30);
}

export async function getResumeByIdForUser(
  userId: number,
  resumeId: number,
): Promise<ResumeForAnalysisRow | null> {
  const rows = await db
    .select({
      ...resumeMetadataColumns,
      extractedText: resumes.extractedText,
    })
    .from(resumes)
    .where(and(eq(resumes.id, resumeId), eq(resumes.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getResumeFileForUser(
  userId: number,
  resumeId: number,
): Promise<ResumeFileDownloadRow | null> {
  const rows = await db
    .select({
      id: resumes.id,
      userId: resumes.userId,
      originalFilename: resumes.originalFilename,
      mimeType: resumes.mimeType,
      fileExt: resumes.fileExt,
      fileSizeBytes: resumes.fileSizeBytes,
      fileDataBase64: resumes.fileDataBase64,
    })
    .from(resumes)
    .where(and(eq(resumes.id, resumeId), eq(resumes.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function createResumeRecord(params: {
  userId: number;
  originalFilename: string;
  mimeType: string;
  fileExt: 'pdf' | 'docx';
  fileSizeBytes: number;
  contentHash: string;
  fileDataBase64: string;
  extractedText: string;
  wordCount: number;
  pageCount: number;
  extractionStatus: 'extracted' | 'no_text_scanned' | 'failed';
  extractionWarning: string | null;
}): Promise<ResumeMetadataRow> {
  const nowIso = new Date().toISOString();
  return db.transaction(async (tx) => {
    await tx
      .update(resumes)
      .set({ isActive: false, updatedAt: nowIso })
      .where(and(eq(resumes.userId, params.userId), eq(resumes.isActive, true)));

    const inserted = await tx
      .insert(resumes)
      .values({
        userId: params.userId,
        originalFilename: params.originalFilename,
        mimeType: params.mimeType,
        fileExt: params.fileExt,
        fileSizeBytes: params.fileSizeBytes,
        contentHash: params.contentHash,
        fileDataBase64: params.fileDataBase64,
        extractedText: params.extractedText,
        wordCount: params.wordCount,
        pageCount: params.pageCount,
        extractionStatus: params.extractionStatus,
        extractionWarning: params.extractionWarning,
        isActive: true,
        uploadedAt: nowIso,
        updatedAt: nowIso,
      })
      .returning(resumeMetadataColumns);

    return inserted[0];
  });
}

export async function deleteResumeForUser(userId: number, resumeId: number): Promise<boolean> {
  return db.transaction(async (tx) => {
    const deleted = await tx
      .delete(resumes)
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, userId)))
      .returning({ id: resumes.id, wasActive: resumes.isActive });

    if (deleted.length === 0) {
      return false;
    }

    if (deleted[0].wasActive) {
      const nextLatest = await tx
        .select({ id: resumes.id })
        .from(resumes)
        .where(eq(resumes.userId, userId))
        .orderBy(desc(resumes.uploadedAt), desc(resumes.id))
        .limit(1);
      if (nextLatest.length > 0) {
        await tx
          .update(resumes)
          .set({ isActive: true, updatedAt: new Date().toISOString() })
          .where(and(eq(resumes.id, nextLatest[0].id), eq(resumes.userId, userId)));
      }
    }

    return true;
  });
}

export async function createResumeAnalysis(params: {
  resumeId: number;
  userId: number;
  careerRoleId: number;
  careerRoleTitle: string;
  basedOnAttemptId: number | null;
  overallQualityScore: number;
  careerRelevanceScore: number;
  skillsMatchPct: number;
  scoreBreakdownJson: Record<string, unknown>;
  sectionAnalysisJson: Array<Record<string, unknown>>;
  extractedSkillsJson: Record<string, unknown>;
  skillMatchingJson: Record<string, unknown>;
  strengthsJson: string[];
  improvementAreasJson: string[];
  recommendationsJson: Array<Record<string, unknown>>;
  rewriteSuggestionsJson: Array<Record<string, unknown>>;
  missingKeywordsJson: Array<Record<string, unknown>>;
  grammarClarityJson: Record<string, unknown>;
  roadmapAlignmentJson: Record<string, unknown>;
  modelUsed: string;
  analysisSummary: string;
}): Promise<ResumeAnalysisFullRow> {
  const nowIso = new Date().toISOString();
  const inserted = await db
    .insert(resumeAnalyses)
    .values({
      ...params,
      createdAt: nowIso,
    })
    .returning();

  const row = inserted[0];
  const fileRow = await db
    .select({ originalFilename: resumes.originalFilename })
    .from(resumes)
    .where(and(eq(resumes.id, params.resumeId), eq(resumes.userId, params.userId)))
    .limit(1);

  return {
    ...row,
    originalFilename: fileRow[0]?.originalFilename ?? null,
  };
}

export async function listResumeAnalysesForUser(
  userId: number,
  careerRoleId?: number,
): Promise<ResumeAnalysisSummaryRow[]> {
  const whereClause =
    careerRoleId !== undefined
      ? and(eq(resumeAnalyses.userId, userId), eq(resumeAnalyses.careerRoleId, careerRoleId))
      : eq(resumeAnalyses.userId, userId);

  const rows = await db
    .select({
      id: resumeAnalyses.id,
      resumeId: resumeAnalyses.resumeId,
      originalFilename: resumes.originalFilename,
      careerRoleId: resumeAnalyses.careerRoleId,
      careerRoleTitle: resumeAnalyses.careerRoleTitle,
      overallQualityScore: resumeAnalyses.overallQualityScore,
      careerRelevanceScore: resumeAnalyses.careerRelevanceScore,
      skillsMatchPct: resumeAnalyses.skillsMatchPct,
      modelUsed: resumeAnalyses.modelUsed,
      analysisSummary: resumeAnalyses.analysisSummary,
      createdAt: resumeAnalyses.createdAt,
    })
    .from(resumeAnalyses)
    .leftJoin(resumes, eq(resumeAnalyses.resumeId, resumes.id))
    .where(whereClause)
    .orderBy(desc(resumeAnalyses.createdAt), desc(resumeAnalyses.id))
    .limit(40);

  return rows;
}

export async function getResumeAnalysisByIdForUser(
  userId: number,
  analysisId: number,
): Promise<ResumeAnalysisFullRow | null> {
  const rows = await db
    .select({
      id: resumeAnalyses.id,
      resumeId: resumeAnalyses.resumeId,
      userId: resumeAnalyses.userId,
      originalFilename: resumes.originalFilename,
      careerRoleId: resumeAnalyses.careerRoleId,
      careerRoleTitle: resumeAnalyses.careerRoleTitle,
      basedOnAttemptId: resumeAnalyses.basedOnAttemptId,
      overallQualityScore: resumeAnalyses.overallQualityScore,
      careerRelevanceScore: resumeAnalyses.careerRelevanceScore,
      skillsMatchPct: resumeAnalyses.skillsMatchPct,
      scoreBreakdownJson: resumeAnalyses.scoreBreakdownJson,
      sectionAnalysisJson: resumeAnalyses.sectionAnalysisJson,
      extractedSkillsJson: resumeAnalyses.extractedSkillsJson,
      skillMatchingJson: resumeAnalyses.skillMatchingJson,
      strengthsJson: resumeAnalyses.strengthsJson,
      improvementAreasJson: resumeAnalyses.improvementAreasJson,
      recommendationsJson: resumeAnalyses.recommendationsJson,
      rewriteSuggestionsJson: resumeAnalyses.rewriteSuggestionsJson,
      missingKeywordsJson: resumeAnalyses.missingKeywordsJson,
      grammarClarityJson: resumeAnalyses.grammarClarityJson,
      roadmapAlignmentJson: resumeAnalyses.roadmapAlignmentJson,
      modelUsed: resumeAnalyses.modelUsed,
      analysisSummary: resumeAnalyses.analysisSummary,
      createdAt: resumeAnalyses.createdAt,
    })
    .from(resumeAnalyses)
    .leftJoin(resumes, eq(resumeAnalyses.resumeId, resumes.id))
    .where(and(eq(resumeAnalyses.id, analysisId), eq(resumeAnalyses.userId, userId)))
    .limit(1);

  return rows[0] ?? null;
}

export async function getLatestResumeAnalysisForUserRole(
  userId: number,
  careerRoleId: number,
): Promise<ResumeAnalysisFullRow | null> {
  const rows = await db
    .select({
      id: resumeAnalyses.id,
      resumeId: resumeAnalyses.resumeId,
      userId: resumeAnalyses.userId,
      originalFilename: resumes.originalFilename,
      careerRoleId: resumeAnalyses.careerRoleId,
      careerRoleTitle: resumeAnalyses.careerRoleTitle,
      basedOnAttemptId: resumeAnalyses.basedOnAttemptId,
      overallQualityScore: resumeAnalyses.overallQualityScore,
      careerRelevanceScore: resumeAnalyses.careerRelevanceScore,
      skillsMatchPct: resumeAnalyses.skillsMatchPct,
      scoreBreakdownJson: resumeAnalyses.scoreBreakdownJson,
      sectionAnalysisJson: resumeAnalyses.sectionAnalysisJson,
      extractedSkillsJson: resumeAnalyses.extractedSkillsJson,
      skillMatchingJson: resumeAnalyses.skillMatchingJson,
      strengthsJson: resumeAnalyses.strengthsJson,
      improvementAreasJson: resumeAnalyses.improvementAreasJson,
      recommendationsJson: resumeAnalyses.recommendationsJson,
      rewriteSuggestionsJson: resumeAnalyses.rewriteSuggestionsJson,
      missingKeywordsJson: resumeAnalyses.missingKeywordsJson,
      grammarClarityJson: resumeAnalyses.grammarClarityJson,
      roadmapAlignmentJson: resumeAnalyses.roadmapAlignmentJson,
      modelUsed: resumeAnalyses.modelUsed,
      analysisSummary: resumeAnalyses.analysisSummary,
      createdAt: resumeAnalyses.createdAt,
    })
    .from(resumeAnalyses)
    .leftJoin(resumes, eq(resumeAnalyses.resumeId, resumes.id))
    .where(and(eq(resumeAnalyses.userId, userId), eq(resumeAnalyses.careerRoleId, careerRoleId)))
    .orderBy(desc(resumeAnalyses.createdAt), desc(resumeAnalyses.id))
    .limit(1);

  return rows[0] ?? null;
}

export async function deleteResumeAnalysisForUser(
  userId: number,
  analysisId: number,
): Promise<boolean> {
  const deleted = await db
    .delete(resumeAnalyses)
    .where(and(eq(resumeAnalyses.id, analysisId), eq(resumeAnalyses.userId, userId)))
    .returning({ id: resumeAnalyses.id });
  return deleted.length > 0;
}
