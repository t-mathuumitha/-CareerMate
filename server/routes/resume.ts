/**
 * Authenticated Express routes for CareerMate's AI Resume Analyzer (`/api/v1/resume`).
 *
 * Security & privacy guarantees:
 * - Every route requires a valid student/user Bearer token (`requireAuth`).
 * - Strict `userId` ownership isolation on metadata, analysis, download, and delete.
 * - Files are stored inside Cloud SQL PostgreSQL (never in `/public` or `/dist`),
 *   validated by extension, MIME type, magic bytes, and 5 MB limit.
 * - Personal resume text is never logged.
 * - Resume scores remain strictly separate from Career Readiness Score and assessment-based
 *   Industry Skill Match.
 * - Personalized Career Roadmap integration is strictly read-only/non-destructive.
 */
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { type AssessmentStatus, round2 } from '../domain.ts';
import { analyzeResumeWithGemini, GeminiQuizError } from '../gemini.ts';
import { type AuthRequest, requireAuth } from '../middleware.ts';
import {
  type AiResumeSkillEvidenceInput,
  type CareerSkillReference,
  computeCareerResumeSkillMatch,
  computeResumeEvaluationScores,
  computeRoadmapAlignment,
  MAX_RESUME_FILE_BYTES,
  type ResumeSectionEvaluation,
  type ResumeSkillMatchingResult,
  sanitizeResumeFilename,
  validateResumeFile,
} from '../resumeDomain.ts';
import { extractResumeText } from '../resumeExtractor.ts';
import {
  createResumeAnalysis,
  createResumeRecord,
  deleteResumeAnalysisForUser,
  deleteResumeForUser,
  getActiveResumeForUser,
  getLatestResumeAnalysisForUserRole,
  getResumeAnalysisByIdForUser,
  getResumeByIdForUser,
  getResumeFileForUser,
  listResumeAnalysesForUser,
  listResumesForUser,
  type ResumeAnalysisFullRow,
  type ResumeAnalysisSummaryRow,
  type ResumeMetadataRow,
} from '../resumePersistence.ts';
import { store } from '../store.ts';

export const resumeRouter = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_RESUME_FILE_BYTES,
    files: 1,
  },
});

const REQUIRED_SECTIONS: Array<{
  key: ResumeSectionEvaluation['section_key'];
  title: string;
}> = [
  { key: 'contact_summary', title: 'Contact & Professional Summary' },
  { key: 'education', title: 'Educational Qualifications' },
  { key: 'skills', title: 'Technical & Soft Skills' },
  { key: 'experience', title: 'Work Experience & Internships' },
  { key: 'projects', title: 'Academic & Personal Projects' },
  { key: 'certifications', title: 'Certifications' },
  { key: 'achievements', title: 'Relevant Achievements' },
  { key: 'structure_formatting', title: 'Structure & Formatting' },
];

function clampScore(n: unknown, fallback = 50): number {
  const num = typeof n === 'number' ? n : Number(n);
  if (!Number.isFinite(num)) return fallback;
  return round2(Math.max(0, Math.min(100, num)));
}

function parsePositiveId(raw: string | string[] | undefined): number | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val || !/^\d+$/.test(val)) return null;
  const parsed = Number(val);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function getStudentTargetRole(userId: number) {
  const profile = store.profiles.find((p) => p.user_id === userId);
  if (profile?.selected_career_role_id) {
    const matched = store.careerRoles.find((r) => r.id === profile.selected_career_role_id);
    if (matched) return matched;
  }
  return store.getActiveQaRole();
}

function serializeResumeMetadata(row: ResumeMetadataRow) {
  return {
    id: row.id,
    original_filename: row.originalFilename,
    mime_type: row.mimeType,
    file_ext: row.fileExt,
    file_size_bytes: row.fileSizeBytes,
    word_count: row.wordCount,
    page_count: row.pageCount,
    extraction_status: row.extractionStatus,
    extraction_warning: row.extractionWarning,
    is_active: row.isActive,
    uploaded_at: row.uploadedAt,
    updated_at: row.updatedAt,
  };
}

function serializeAnalysisSummary(row: ResumeAnalysisSummaryRow) {
  return {
    id: row.id,
    resume_id: row.resumeId,
    resume_filename: row.originalFilename,
    career_role_id: row.careerRoleId,
    career_role_title: row.careerRoleTitle,
    overall_quality_score: round2(row.overallQualityScore),
    career_relevance_score: round2(row.careerRelevanceScore),
    skills_match_pct: round2(row.skillsMatchPct),
    model_used: row.modelUsed,
    analysis_summary: row.analysisSummary,
    created_at: row.createdAt,
  };
}

function serializeAnalysisFull(row: ResumeAnalysisFullRow) {
  return {
    id: row.id,
    resume_id: row.resumeId,
    resume_filename: row.originalFilename,
    career_role_id: row.careerRoleId,
    career_role_title: row.careerRoleTitle,
    based_on_attempt_id: row.basedOnAttemptId,
    overall_quality_score: round2(row.overallQualityScore),
    career_relevance_score: round2(row.careerRelevanceScore),
    skills_match_pct: round2(row.skillsMatchPct),
    score_breakdown: row.scoreBreakdownJson,
    sections: row.sectionAnalysisJson,
    extracted_skills: row.extractedSkillsJson,
    skill_matching: row.skillMatchingJson,
    strengths: row.strengthsJson,
    improvement_areas: row.improvementAreasJson,
    recommendations: row.recommendationsJson,
    rewrite_suggestions: row.rewriteSuggestionsJson,
    missing_keywords: row.missingKeywordsJson,
    grammar_clarity: row.grammarClarityJson,
    roadmap_alignment: row.roadmapAlignmentJson,
    model_used: row.modelUsed,
    analysis_summary: row.analysisSummary,
    created_at: row.createdAt,
  };
}

function normalizeSections(rawSections: unknown): ResumeSectionEvaluation[] {
  const inputList = Array.isArray(rawSections) ? rawSections : [];
  const byKey = new Map<string, Record<string, unknown>>();
  for (const item of inputList) {
    if (item && typeof item === 'object' && 'section_key' in item) {
      const k = String((item as Record<string, unknown>).section_key);
      byKey.set(k, item as Record<string, unknown>);
    }
  }

  return REQUIRED_SECTIONS.map(({ key, title }) => {
    const raw = byKey.get(key);
    const present = Boolean(raw?.present);
    const score = clampScore(raw?.score, present ? 60 : 20);
    const allowedStatuses = new Set(['strong', 'adequate', 'needs_improvement', 'missing']);
    const rawStatus = typeof raw?.status === 'string' ? raw.status : '';
    const status = allowedStatuses.has(rawStatus)
      ? (rawStatus as ResumeSectionEvaluation['status'])
      : !present
        ? 'missing'
        : score >= 80
          ? 'strong'
          : score >= 60
            ? 'adequate'
            : 'needs_improvement';
    const issues = Array.isArray(raw?.issues)
      ? raw.issues.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 8)
      : [];
    const summary =
      typeof raw?.summary === 'string' && raw.summary.trim().length > 0
        ? raw.summary.trim().slice(0, 500)
        : present
          ? `Reviewed your ${title.toLowerCase()} section.`
          : `No dedicated ${title.toLowerCase()} section was found in your uploaded resume.`;
    return {
      section_key: key,
      section_title:
        typeof raw?.section_title === 'string' && raw.section_title.trim().length > 0
          ? raw.section_title.trim().slice(0, 80)
          : title,
      status,
      score,
      present,
      summary,
      issues,
    };
  });
}

function handleUploadMiddleware(req: Request, res: Response, next: NextFunction): void {
  upload.single('file')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          detail: `Resume file exceeds the maximum allowed size of ${MAX_RESUME_FILE_BYTES / (1024 * 1024)} MB.`,
          code: 'file_too_large',
        });
        return;
      }
      res.status(400).json({
        detail: 'Unable to process the uploaded file. Please upload a single PDF or DOCX file.',
        code: 'upload_error',
      });
      return;
    }
    if (err) {
      res.status(400).json({
        detail: 'Invalid file upload request.',
        code: 'upload_error',
      });
      return;
    }
    next();
  });
}

resumeRouter.use(requireAuth);

// GET /api/v1/resume/current
resumeRouter.get('/current', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const role = getStudentTargetRole(userId);
    const gap = store.buildSkillGapSummary(userId, role.id);
    const activeRoadmap = store.roadmaps.find(
      (rm) => rm.user_id === userId && rm.career_role_id === role.id && rm.is_active,
    );

    const [activeResume, resumesList, latestAnalysis, history] = await Promise.all([
      getActiveResumeForUser(userId),
      listResumesForUser(userId),
      getLatestResumeAnalysisForUserRole(userId, role.id),
      listResumeAnalysesForUser(userId),
    ]);

    res.json({
      active_resume: activeResume ? serializeResumeMetadata(activeResume) : null,
      resumes: resumesList.map(serializeResumeMetadata),
      latest_analysis: latestAnalysis ? serializeAnalysisFull(latestAnalysis) : null,
      analyses_history: history.map(serializeAnalysisSummary),
      comparison_metrics: {
        career_role_id: role.id,
        career_role_title: role.title,
        career_readiness_score: gap.career_readiness_score,
        industry_skill_match_pct: gap.industry_skill_match_pct,
        has_assessment_evidence: gap.has_assessment_evidence,
        has_roadmap: Boolean(activeRoadmap),
      },
    });
  } catch (err) {
    console.error('[ResumeRouter] Failed to load current resume state:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to load resume analyzer data right now.' });
  }
});

// GET /api/v1/resume/roadmap-insights (read-only complementary badges for /roadmap)
resumeRouter.get('/roadmap-insights', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const role = getStudentTargetRole(userId);
    const latest = await getLatestResumeAnalysisForUserRole(userId, role.id);
    if (!latest) {
      res.json({
        has_resume_analysis: false,
        career_role_id: role.id,
        career_role_title: role.title,
        resume_filename: null,
        analyzed_at: null,
        skills_match_pct: null,
        overall_quality_score: null,
        skill_flags: {},
      });
      return;
    }

    const matchingData = latest.skillMatchingJson as Partial<ResumeSkillMatchingResult>;
    const alignmentData = latest.roadmapAlignmentJson as {
      items?: Array<{ skill_id?: number; guidance?: string }>;
    };
    const guidanceBySkill = new Map<number, string>();
    for (const item of alignmentData.items ?? []) {
      if (typeof item.skill_id === 'number' && typeof item.guidance === 'string') {
        guidanceBySkill.set(item.skill_id, item.guidance);
      }
    }

    const skillFlags: Record<
      string,
      { match_status: string; guidance: string; why_it_matters: string }
    > = {};
    const groups = [
      ...(matchingData.missing ?? []),
      ...(matchingData.needs_evidence ?? []),
      ...(matchingData.partial ?? []),
      ...(matchingData.matching ?? []),
    ];
    for (const item of groups) {
      skillFlags[String(item.skill_id)] = {
        match_status: item.match_status,
        guidance: guidanceBySkill.get(item.skill_id) ?? item.recommended_action,
        why_it_matters: item.why_it_matters,
      };
    }

    res.json({
      has_resume_analysis: true,
      career_role_id: role.id,
      career_role_title: role.title,
      resume_filename: latest.originalFilename,
      analyzed_at: latest.createdAt,
      skills_match_pct: round2(latest.skillsMatchPct),
      overall_quality_score: round2(latest.overallQualityScore),
      skill_flags: skillFlags,
    });
  } catch (err) {
    console.error('[ResumeRouter] Failed to load roadmap insights:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to load resume insights.' });
  }
});

// POST /api/v1/resume/upload
resumeRouter.post('/upload', handleUploadMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({
        detail: 'Please select a PDF (.pdf) or Word (.docx) resume file to upload.',
        code: 'missing_file',
      });
      return;
    }

    const validation = validateResumeFile({
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      buffer: file.buffer,
    });

    if (!validation.ok) {
      res.status(validation.code === 'file_too_large' ? 413 : 400).json({
        detail: validation.error,
        code: validation.code,
      });
      return;
    }

    const extracted = await extractResumeText(file.buffer, validation.ext);
    if (extracted.status === 'failed') {
      res.status(422).json({
        detail: extracted.errorMessage || 'Could not extract readable text from this document.',
        code: 'extraction_failed',
      });
      return;
    }
    if (extracted.status === 'no_text_scanned') {
      res.status(422).json({
        detail:
          extracted.warning ||
          'No selectable text could be extracted from this PDF. It appears to be scanned or image-only.',
        code: 'no_text_scanned',
      });
      return;
    }

    const saved = await createResumeRecord({
      userId: req.user!.id,
      originalFilename: validation.sanitizedFilename,
      mimeType: validation.mimeType,
      fileExt: validation.ext,
      fileSizeBytes: file.buffer.length,
      contentHash: validation.contentHash,
      fileDataBase64: file.buffer.toString('base64'),
      extractedText: extracted.text,
      wordCount: extracted.wordCount,
      pageCount: extracted.pageCount,
      extractionStatus: extracted.status,
      extractionWarning: extracted.warning,
    });

    res.status(201).json({
      resume: serializeResumeMetadata(saved),
      message: 'Resume uploaded and text extracted securely. Ready for AI analysis.',
    });
  } catch (err) {
    console.error('[ResumeRouter] Upload error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to save the uploaded resume right now.' });
  }
});

// POST /api/v1/resume/:resumeId/analyze
resumeRouter.post('/:resumeId/analyze', async (req: AuthRequest, res: Response) => {
  const resumeId = parsePositiveId(req.params.resumeId);
  if (!resumeId) {
    res.status(400).json({ detail: 'Invalid resume identifier.' });
    return;
  }

  try {
    const userId = req.user!.id;
    const resumeRow = await getResumeByIdForUser(userId, resumeId);
    if (!resumeRow) {
      res.status(404).json({ detail: 'Resume not found.' });
      return;
    }
    if (resumeRow.extractionStatus !== 'extracted' || !resumeRow.extractedText.trim()) {
      res.status(422).json({
        detail: 'Readable text is required before analyzing this resume. Please upload a text-based PDF or DOCX file.',
      });
      return;
    }

    const role = getStudentTargetRole(userId);
    const gap = store.buildSkillGapSummary(userId, role.id);
    const activeRoadmap = store.roadmaps.find(
      (rm) => rm.user_id === userId && rm.career_role_id === role.id && rm.is_active,
    );
    const roadmapActs = activeRoadmap
      ? store.roadmapActivities.filter((a) => a.roadmap_id === activeRoadmap.id)
      : [];
    const progressByActId = new Map(
      store.activityProgress
        .filter((p) => p.user_id === userId)
        .map((p) => [p.activity_id, p.progress_status]),
    );

    const roleSkillsData = store.skills
      .filter((s) => s.career_role_id === role.id && s.is_active)
      .sort((a, b) => a.category_id - b.category_id || a.id - b.id);

    const roleSkillRefs: CareerSkillReference[] = roleSkillsData.map((skill) => {
      const gapItem = gap.skill_comparisons.find((sc) => sc.skill_id === skill.id);
      const synonyms = store.synonyms
        .filter((syn) => syn.skill_id === skill.id)
        .map((syn) => syn.synonym);
      const roadmapAct = roadmapActs.find((act) => act.skill_id === skill.id) ?? null;
      const primaryResource =
        roadmapAct?.primary_resource_id != null
          ? store.resources.find((r) => r.id === roadmapAct.primary_resource_id) ?? null
          : store.resources.find(
              (r) => r.skill_id === skill.id && r.availability_status === 'available',
            ) ?? null;

      return {
        skill_id: skill.id,
        skill_name: skill.name,
        normalized_name: skill.normalized_name,
        category_name: gapItem?.category_name ?? 'General',
        skill_type: skill.skill_type === 'professional' ? 'professional' : 'technical',
        industry_weight: gapItem?.industry_weight ?? 5,
        target_score_pct: skill.target_score_pct,
        synonyms,
        assessment_status: (gapItem?.assessment_status ?? 'not_yet_assessed') as AssessmentStatus,
        assessment_score_pct: gapItem?.student_score_pct ?? null,
        roadmap_activity_id: roadmapAct?.id ?? null,
        roadmap_stage_order: roadmapAct?.stage_order ?? null,
        roadmap_status: roadmapAct ? (progressByActId.get(roadmapAct.id) ?? 'not_started') : null,
        primary_resource_id: primaryResource?.id ?? null,
        primary_resource_title: primaryResource?.title ?? null,
      };
    });

    const industryHighlights = [...roleSkillRefs]
      .sort((a, b) => b.industry_weight - a.industry_weight)
      .slice(0, 6)
      .map((s) => `${s.skill_name} (${round2(s.industry_weight)}%)`);

    const aiResponse = await analyzeResumeWithGemini({
      resumeText: resumeRow.extractedText,
      careerRoleTitle: role.title,
      roleSkillNames: roleSkillRefs.map((s) => s.skill_name),
      industryHighlights,
    });

    const ai = aiResponse.output;
    const sections = normalizeSections(ai.sections);

    const technicalSkills = Array.isArray(ai.extracted_skills?.technical)
      ? ai.extracted_skills.technical
          .filter((s) => s && typeof s.skill_name === 'string' && s.skill_name.trim().length > 0)
          .slice(0, 40)
          .map((s) => {
            const strength: 'strong' | 'moderate' | 'listed_only' =
              s.evidence_strength === 'strong' || s.evidence_strength === 'moderate'
                ? s.evidence_strength
                : 'listed_only';
            return {
              skill_name: s.skill_name.trim().slice(0, 80),
              evidence_strength: strength,
              evidence_excerpt: String(s.evidence_excerpt ?? '').trim().slice(0, 220),
            };
          })
      : [];

    const softSkills = Array.isArray(ai.extracted_skills?.soft)
      ? ai.extracted_skills.soft
          .filter((s) => s && typeof s.skill_name === 'string' && s.skill_name.trim().length > 0)
          .slice(0, 25)
          .map((s) => {
            const strength: 'strong' | 'moderate' | 'listed_only' =
              s.evidence_strength === 'strong' || s.evidence_strength === 'moderate'
                ? s.evidence_strength
                : 'listed_only';
            return {
              skill_name: s.skill_name.trim().slice(0, 80),
              evidence_strength: strength,
              evidence_excerpt: String(s.evidence_excerpt ?? '').trim().slice(0, 220),
            };
          })
      : [];

    const aiSkillInputs: AiResumeSkillEvidenceInput[] = [
      ...technicalSkills.map((s) => ({ ...s, category: 'technical' as const })),
      ...softSkills.map((s) => ({ ...s, category: 'soft' as const })),
    ];

    const skillMatching = computeCareerResumeSkillMatch({
      careerRoleTitle: role.title,
      resumeText: resumeRow.extractedText,
      roleSkills: roleSkillRefs,
      aiSkills: aiSkillInputs,
    });

    const grammarClarityScore = clampScore(ai.grammar_clarity?.score, 68);
    const aiCareerRelevanceSignal = clampScore(ai.career_relevance_signal, skillMatching.skills_match_pct);

    const scoreBreakdown = computeResumeEvaluationScores({
      sections,
      grammarClarityScore,
      skillsMatchPct: skillMatching.skills_match_pct,
      aiCareerRelevanceSignal,
      wordCount: resumeRow.wordCount,
    });

    const roadmapAlignment = computeRoadmapAlignment({
      skillMatching,
      hasRoadmap: Boolean(activeRoadmap),
    });

    const grammarClarity = {
      score: grammarClarityScore,
      tone_assessment: String(ai.grammar_clarity?.tone_assessment ?? '').trim().slice(0, 500),
      issues: Array.isArray(ai.grammar_clarity?.issues)
        ? ai.grammar_clarity.issues.filter((i): i is string => typeof i === 'string').slice(0, 10)
        : [],
      clarity_tips: Array.isArray(ai.grammar_clarity?.clarity_tips)
        ? ai.grammar_clarity.clarity_tips.filter((i): i is string => typeof i === 'string').slice(0, 10)
        : [],
    };

    const strengths = Array.isArray(ai.strengths)
      ? ai.strengths.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 8)
      : [];
    const improvementAreas = Array.isArray(ai.improvement_areas)
      ? ai.improvement_areas
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .slice(0, 10)
      : [];

    const recommendations = Array.isArray(ai.recommendations)
      ? ai.recommendations
          .filter((r) => r && typeof r.title === 'string' && typeof r.detail === 'string')
          .slice(0, 12)
          .map((r) => ({
            category: String(r.category ?? 'General').trim().slice(0, 50),
            priority: r.priority === 'high' || r.priority === 'low' ? r.priority : 'medium',
            title: r.title.trim().slice(0, 140),
            detail: r.detail.trim().slice(0, 600),
          }))
      : [];

    const rewriteSuggestions = Array.isArray(ai.rewrite_suggestions)
      ? ai.rewrite_suggestions
          .filter(
            (r) =>
              r &&
              typeof r.original_excerpt === 'string' &&
              typeof r.suggested_rewrite === 'string',
          )
          .slice(0, 8)
          .map((r) => ({
            section: String(r.section ?? 'Experience / Projects').trim().slice(0, 60),
            original_excerpt: r.original_excerpt.trim().slice(0, 500),
            suggested_rewrite: r.suggested_rewrite.trim().slice(0, 600),
            reason: String(r.reason ?? '').trim().slice(0, 400),
          }))
      : [];

    const missingKeywords = Array.isArray(ai.missing_keywords)
      ? ai.missing_keywords
          .filter((k) => k && typeof k.keyword === 'string' && k.keyword.trim().length > 0)
          .slice(0, 16)
          .map((k) => ({
            keyword: k.keyword.trim().slice(0, 80),
            importance: k.importance === 'high' || k.importance === 'low' ? k.importance : 'medium',
            why_it_matters: String(k.why_it_matters ?? '').trim().slice(0, 350),
          }))
      : [];

    const summaryText =
      typeof ai.analysis_summary === 'string' && ai.analysis_summary.trim().length > 0
        ? ai.analysis_summary.trim().slice(0, 900)
        : `Completed AI resume evaluation for ${role.title}.`;

    const savedAnalysis = await createResumeAnalysis({
      resumeId: resumeRow.id,
      userId,
      careerRoleId: role.id,
      careerRoleTitle: role.title,
      basedOnAttemptId: gap.latest_attempt_id,
      overallQualityScore: scoreBreakdown.overall_quality_score,
      careerRelevanceScore: scoreBreakdown.career_relevance_score,
      skillsMatchPct: scoreBreakdown.skills_match_pct,
      scoreBreakdownJson: scoreBreakdown as unknown as Record<string, unknown>,
      sectionAnalysisJson: sections as unknown as Array<Record<string, unknown>>,
      extractedSkillsJson: { technical: technicalSkills, soft: softSkills },
      skillMatchingJson: skillMatching as unknown as Record<string, unknown>,
      strengthsJson: strengths,
      improvementAreasJson: improvementAreas,
      recommendationsJson: recommendations,
      rewriteSuggestionsJson: rewriteSuggestions,
      missingKeywordsJson: missingKeywords,
      grammarClarityJson: grammarClarity,
      roadmapAlignmentJson: roadmapAlignment as unknown as Record<string, unknown>,
      modelUsed: aiResponse.modelUsed,
      analysisSummary: summaryText,
    });

    res.status(201).json(serializeAnalysisFull(savedAnalysis));
  } catch (err) {
    if (err instanceof GeminiQuizError) {
      res.status(err.status).json({ detail: err.message });
      return;
    }
    console.error('[ResumeRouter] Analysis error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to complete resume analysis right now.' });
  }
});

// GET /api/v1/resume/analyses
resumeRouter.get('/analyses', async (req: AuthRequest, res: Response) => {
  try {
    const roleIdParam = typeof req.query.career_role_id === 'string' ? parsePositiveId(req.query.career_role_id) : undefined;
    const rows = await listResumeAnalysesForUser(req.user!.id, roleIdParam ?? undefined);
    res.json(rows.map(serializeAnalysisSummary));
  } catch (err) {
    console.error('[ResumeRouter] List analyses error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to load analysis history.' });
  }
});

// GET /api/v1/resume/analyses/:analysisId
resumeRouter.get('/analyses/:analysisId', async (req: AuthRequest, res: Response) => {
  const analysisId = parsePositiveId(req.params.analysisId);
  if (!analysisId) {
    res.status(400).json({ detail: 'Invalid analysis identifier.' });
    return;
  }
  try {
    const row = await getResumeAnalysisByIdForUser(req.user!.id, analysisId);
    if (!row) {
      res.status(404).json({ detail: 'Resume analysis not found.' });
      return;
    }
    res.json(serializeAnalysisFull(row));
  } catch (err) {
    console.error('[ResumeRouter] Get analysis error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to load resume analysis.' });
  }
});

// DELETE /api/v1/resume/analyses/:analysisId
resumeRouter.delete('/analyses/:analysisId', async (req: AuthRequest, res: Response) => {
  const analysisId = parsePositiveId(req.params.analysisId);
  if (!analysisId) {
    res.status(400).json({ detail: 'Invalid analysis identifier.' });
    return;
  }
  try {
    const ok = await deleteResumeAnalysisForUser(req.user!.id, analysisId);
    if (!ok) {
      res.status(404).json({ detail: 'Resume analysis not found.' });
      return;
    }
    res.status(204).send();
  } catch (err) {
    console.error('[ResumeRouter] Delete analysis error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to delete resume analysis.' });
  }
});

// GET /api/v1/resume/:resumeId/download
resumeRouter.get('/:resumeId/download', async (req: AuthRequest, res: Response) => {
  const resumeId = parsePositiveId(req.params.resumeId);
  if (!resumeId) {
    res.status(400).json({ detail: 'Invalid resume identifier.' });
    return;
  }
  try {
    const row = await getResumeFileForUser(req.user!.id, resumeId);
    if (!row || !row.fileDataBase64) {
      res.status(404).json({ detail: 'Resume file not found.' });
      return;
    }
    const safeName = sanitizeResumeFilename(row.originalFilename).replace(/"/g, '');
    const buffer = Buffer.from(row.fileDataBase64, 'base64');
    res.setHeader('Content-Type', row.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    console.error('[ResumeRouter] Download error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to download resume file.' });
  }
});

// DELETE /api/v1/resume/:resumeId
resumeRouter.delete('/:resumeId', async (req: AuthRequest, res: Response) => {
  const resumeId = parsePositiveId(req.params.resumeId);
  if (!resumeId) {
    res.status(400).json({ detail: 'Invalid resume identifier.' });
    return;
  }
  try {
    const ok = await deleteResumeForUser(req.user!.id, resumeId);
    if (!ok) {
      res.status(404).json({ detail: 'Resume not found.' });
      return;
    }
    res.status(204).send();
  } catch (err) {
    console.error('[ResumeRouter] Delete resume error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to delete resume.' });
  }
});
