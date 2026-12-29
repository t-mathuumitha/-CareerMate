/**
 * Authenticated Express routes for CareerMate's AI Mock Interview (`/api/v1/interviews`).
 *
 * Security & reliability guarantees:
 * - Every route requires a valid Bearer access token (`requireAuth`).
 * - Strict `userId` ownership isolation on all reads, writes, evaluations, and deletes.
 * - Optional read-only integration with Career Assessment, AI Resume Analyzer, and
 *   Personalized Career Roadmap (never modifies existing scores, XP, or roadmap progress).
 * - Persists student answers before invoking Gemini so responses survive transient API failures.
 * - Idempotency key prevents duplicate session creation; evaluated-status guard prevents
 *   duplicate answer submissions (`409`).
 * - Never logs raw student answers or personal resume text.
 */
import express, { type Response } from 'express';
import { type AssessmentStatus, round2 } from '../domain.ts';
import {
  evaluateInterviewAnswerWithGemini,
  GeminiQuizError,
  generateInterviewQuestionsWithGemini,
  synthesizeInterviewReportWithGemini,
} from '../gemini.ts';
import {
  aggregateInterviewSkills,
  buildInterviewRoadmapAlignment,
  computeInterviewFinalScores,
  computeQuestionScore,
  type EvaluatedQuestionForAggregation,
  getMaxFollowUps,
  type InterviewQuestionKind,
  normalizeCriterionScores,
  type RoadmapReferenceForInterview,
  shouldTriggerAdaptiveFollowUp,
  validateInterviewAnswer,
  validateInterviewConfig,
} from '../interviewDomain.ts';
import {
  completeInterviewSession,
  createInterviewSession,
  deleteInterviewForUser,
  finalizeQuestionEvaluationAndOptionalFollowUp,
  findInterviewByIdempotencyKey,
  getInProgressInterviewForUser,
  getInterviewWithQuestionsForUser,
  getLatestCompletedInterviewForUserRole,
  listInterviewsForUser,
  type MockInterviewQuestionRow,
  type MockInterviewRow,
  saveStudentAnswerPendingEval,
} from '../interviewPersistence.ts';
import { type AuthRequest, requireAuth } from '../middleware.ts';
import { getLatestResumeAnalysisForUserRole } from '../resumePersistence.ts';
import { store } from '../store.ts';

export const interviewRouter = express.Router();

function parsePositiveId(raw: string | string[] | undefined): number | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val || !/^\d+$/.test(val)) return null;
  const parsed = Number(val);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function getStudentTargetRole(userId: number, overrideRoleId?: number | null) {
  if (overrideRoleId) {
    const chosen = store.careerRoles.find((r) => r.id === overrideRoleId);
    if (chosen) return chosen;
  }
  const profile = store.profiles.find((p) => p.user_id === userId);
  if (profile?.selected_career_role_id) {
    const matched = store.careerRoles.find((r) => r.id === profile.selected_career_role_id);
    if (matched) return matched;
  }
  return store.getActiveQaRole();
}

function buildRoleSkillRefs(userId: number, roleId: number): RoadmapReferenceForInterview[] {
  const gap = store.buildSkillGapSummary(userId, roleId);
  const activeRoadmap = store.roadmaps.find(
    (rm) => rm.user_id === userId && rm.career_role_id === roleId && rm.is_active,
  );
  const roadmapActs = activeRoadmap
    ? store.roadmapActivities.filter((a) => a.roadmap_id === activeRoadmap.id)
    : [];
  const progressByActId = new Map(
    store.activityProgress
      .filter((p) => p.user_id === userId)
      .map((p) => [p.activity_id, p.progress_status]),
  );

  return store.skills
    .filter((s) => s.career_role_id === roleId && s.is_active)
    .map((skill) => {
      const gapItem = gap.skill_comparisons.find((sc) => sc.skill_id === skill.id);
      const act = roadmapActs.find((a) => a.skill_id === skill.id) ?? null;
      const resource =
        act?.primary_resource_id != null
          ? store.resources.find((r) => r.id === act.primary_resource_id) ?? null
          : store.resources.find(
              (r) => r.skill_id === skill.id && r.availability_status === 'available',
            ) ?? null;
      return {
        skill_id: skill.id,
        skill_name: skill.name,
        assessment_status: (gapItem?.assessment_status ?? 'not_yet_assessed') as AssessmentStatus,
        industry_weight: gapItem?.industry_weight ?? 5,
        roadmap_activity_id: act?.id ?? null,
        roadmap_stage_order: act?.stage_order ?? null,
        roadmap_progress_status: act ? (progressByActId.get(act.id) ?? 'not_started') : null,
        primary_resource_title: resource?.title ?? null,
      };
    });
}

function serializeQuestion(row: MockInterviewQuestionRow) {
  return {
    id: row.id,
    interview_id: row.interviewId,
    question_order: row.questionOrder,
    parent_question_id: row.parentQuestionId,
    is_follow_up: row.isFollowUp,
    question_type: row.questionType,
    target_skill_id: row.targetSkillId,
    target_skill_name: row.targetSkillName,
    competency_focus: row.competencyFocus,
    question_text: row.questionText,
    follow_up_reason: row.followUpReason,
    student_answer: row.studentAnswer,
    answer_status: row.answerStatus,
    question_score: row.questionScore !== null ? round2(row.questionScore) : null,
    criterion_scores: row.criterionScoresJson ?? null,
    feedback: row.feedbackJson ?? null,
    answered_at: row.answeredAt,
    evaluated_at: row.evaluatedAt,
    created_at: row.createdAt,
  };
}

function serializeInterviewSummary(row: MockInterviewRow) {
  return {
    id: row.id,
    career_role_id: row.careerRoleId,
    career_role_title: row.careerRoleTitle,
    interview_type: row.interviewType,
    difficulty: row.difficulty,
    question_count: row.questionCount,
    status: row.status,
    current_question_index: row.currentQuestionIndex,
    follow_ups_used: row.followUpsUsed,
    max_follow_ups: row.maxFollowUps,
    overall_score: row.overallScore !== null ? round2(row.overallScore) : null,
    technical_score: row.technicalScore !== null ? round2(row.technicalScore) : null,
    communication_score:
      row.communicationScore !== null ? round2(row.communicationScore) : null,
    problem_solving_score:
      row.problemSolvingScore !== null ? round2(row.problemSolvingScore) : null,
    context_summary: row.contextSummaryJson ?? {},
    model_used: row.modelUsed,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
    completed_at: row.completedAt,
  };
}

function serializeInterviewFull(
  interview: MockInterviewRow,
  questions: MockInterviewQuestionRow[],
) {
  return {
    ...serializeInterviewSummary(interview),
    based_on_attempt_id: interview.basedOnAttemptId,
    based_on_resume_analysis_id: interview.basedOnResumeAnalysisId,
    report: interview.reportJson ?? null,
    roadmap_alignment: interview.roadmapAlignmentJson ?? null,
    questions: questions.map(serializeQuestion),
  };
}

function sanitizeStringArray(raw: unknown, maxItems = 6): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim().slice(0, 400))
    .slice(0, maxItems);
}

interviewRouter.use(requireAuth);

// GET /api/v1/interviews/overview
interviewRouter.get('/overview', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const defaultRole = getStudentTargetRole(userId);
    const gap = store.buildSkillGapSummary(userId, defaultRole.id);
    const availableRoles = store.careerRoles
      .filter((r) => r.is_active)
      .map((r) => ({ id: r.id, title: r.title }));

    const [latestResume, inProgress, history] = await Promise.all([
      getLatestResumeAnalysisForUserRole(userId, defaultRole.id),
      getInProgressInterviewForUser(userId),
      listInterviewsForUser(userId),
    ]);

    const activeRoadmap = store.roadmaps.find(
      (rm) => rm.user_id === userId && rm.career_role_id === defaultRole.id && rm.is_active,
    );

    res.json({
      default_career_role_id: defaultRole.id,
      default_career_role_title: defaultRole.title,
      available_roles: availableRoles.length > 0 ? availableRoles : [{ id: defaultRole.id, title: defaultRole.title }],
      personalization_signals: {
        has_assessment_evidence: gap.has_assessment_evidence,
        priority_gap_count: gap.priority_gaps.length,
        priority_gap_skills: gap.priority_gaps.slice(0, 5).map((s) => s.skill_name),
        has_resume_analysis: Boolean(latestResume),
        resume_filename: latestResume?.originalFilename ?? null,
        has_roadmap: Boolean(activeRoadmap),
      },
      comparison_metrics: {
        career_role_title: defaultRole.title,
        career_readiness_score: gap.career_readiness_score,
        industry_skill_match_pct: gap.industry_skill_match_pct,
        resume_skills_match_pct: latestResume ? round2(latestResume.skillsMatchPct) : null,
      },
      in_progress_session: inProgress ? serializeInterviewSummary(inProgress) : null,
      history: history.map(serializeInterviewSummary),
    });
  } catch (err) {
    console.error('[InterviewRouter] Overview error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to load AI Mock Interview overview.' });
  }
});

// GET /api/v1/interviews/roadmap-insights (read-only complementary badges for /roadmap)
interviewRouter.get('/roadmap-insights', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const role = getStudentTargetRole(userId);
    const latest = await getLatestCompletedInterviewForUserRole(userId, role.id);
    if (!latest || !latest.roadmapAlignmentJson) {
      res.json({
        has_interview_insights: false,
        career_role_id: role.id,
        career_role_title: role.title,
        interview_id: null,
        overall_score: null,
        completed_at: null,
        skill_flags: {},
      });
      return;
    }

    const alignment = latest.roadmapAlignmentJson as {
      items?: Array<{
        skill_id?: number;
        interview_status?: string;
        interview_score_pct?: number;
        guidance?: string;
      }>;
    };
    const skillFlags: Record<
      string,
      { interview_status: string; interview_score_pct: number; guidance: string }
    > = {};
    for (const item of alignment.items ?? []) {
      if (typeof item.skill_id === 'number' && typeof item.interview_status === 'string') {
        skillFlags[String(item.skill_id)] = {
          interview_status: item.interview_status,
          interview_score_pct: round2(Number(item.interview_score_pct ?? 0)),
          guidance: String(item.guidance ?? ''),
        };
      }
    }

    res.json({
      has_interview_insights: true,
      career_role_id: role.id,
      career_role_title: role.title,
      interview_id: latest.id,
      overall_score: latest.overallScore !== null ? round2(latest.overallScore) : null,
      completed_at: latest.completedAt,
      skill_flags: skillFlags,
    });
  } catch (err) {
    console.error('[InterviewRouter] Roadmap insights error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to load interview insights.' });
  }
});

// GET /api/v1/interviews/sessions
interviewRouter.get('/sessions', async (req: AuthRequest, res: Response) => {
  try {
    const rows = await listInterviewsForUser(req.user!.id);
    res.json(rows.map(serializeInterviewSummary));
  } catch (err) {
    console.error('[InterviewRouter] List sessions error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to load interview history.' });
  }
});

// POST /api/v1/interviews/sessions
interviewRouter.post('/sessions', async (req: AuthRequest, res: Response) => {
  const validated = validateInterviewConfig(req.body);
  if (!validated.ok) {
    res.status(400).json({ detail: validated.error });
    return;
  }

  try {
    const userId = req.user!.id;
    const { config } = validated;

    // Idempotency guard against accidental double-clicks / retries
    if (config.idempotencyKey) {
      const existing = await findInterviewByIdempotencyKey(userId, config.idempotencyKey);
      if (existing) {
        const full = await getInterviewWithQuestionsForUser(userId, existing.id);
        if (full) {
          res.status(200).json(serializeInterviewFull(full.interview, full.questions));
          return;
        }
      }
    }

    const role = getStudentTargetRole(userId, config.careerRoleId);
    const gap = store.buildSkillGapSummary(userId, role.id);
    const roleSkills = store.skills.filter((s) => s.career_role_id === role.id && s.is_active);
    const latestResume = await getLatestResumeAnalysisForUserRole(userId, role.id);

    // Optional trimmed resume context (NEVER includes email/phone/contact details)
    let resumeContext: {
      technicalSkills: string[];
      needsEvidenceSkills: string[];
      projectTitlesOrHighlights: string[];
    } | null = null;

    if (latestResume) {
      const extracted = latestResume.extractedSkillsJson as {
        technical?: Array<{ skill_name?: string; evidence_excerpt?: string }>;
      };
      const matching = latestResume.skillMatchingJson as {
        needs_evidence?: Array<{ skill_name?: string }>;
        missing?: Array<{ skill_name?: string }>;
      };
      resumeContext = {
        technicalSkills: (extracted.technical ?? [])
          .map((s) => String(s.skill_name ?? '').trim())
          .filter(Boolean),
        needsEvidenceSkills: [
          ...(matching.needs_evidence ?? []),
          ...(matching.missing ?? []),
        ]
          .map((s) => String(s.skill_name ?? '').trim())
          .filter(Boolean),
        projectTitlesOrHighlights: (extracted.technical ?? [])
          .map((s) => String(s.evidence_excerpt ?? '').trim())
          .filter((e) => e.length >= 15)
          .slice(0, 4),
      };
    }

    const aiPlan = await generateInterviewQuestionsWithGemini({
      careerRoleTitle: role.title,
      interviewType: config.interviewType,
      difficulty: config.difficulty,
      questionCount: config.questionCount,
      roleSkillNames: roleSkills.map((s) => s.name),
      gapSkills: gap.priority_gaps.slice(0, 6).map((s) => s.skill_name),
      strongSkills: gap.strengths.slice(0, 4).map((s) => s.skill_name),
      resumeContext,
    });

    // Map AI target skill names cleanly to CareerMate DB skill IDs
    const skillLookup = new Map(
      roleSkills.map((s) => [s.name.trim().toLowerCase(), s]),
    );
    const questionsToInsert = aiPlan.questions.map((q) => {
      const rawType: InterviewQuestionKind =
        config.interviewType === 'technical'
          ? 'technical'
          : config.interviewType === 'behavioral'
            ? 'behavioral'
            : q.question_type === 'behavioral'
              ? 'behavioral'
              : 'technical';
      const rawSkill = (q.target_skill_name ?? '').trim();
      const matchedSkill =
        rawSkill.length > 0
          ? (skillLookup.get(rawSkill.toLowerCase()) ??
            roleSkills.find((s) =>
              s.name.toLowerCase().includes(rawSkill.toLowerCase()) ||
              rawSkill.toLowerCase().includes(s.name.toLowerCase()),
            ) ??
            null)
          : null;

      return {
        questionType: rawType,
        targetSkillId: matchedSkill?.id ?? null,
        targetSkillName: matchedSkill?.name ?? (rawSkill || null),
        competencyFocus: String(q.competency_focus ?? role.title).trim().slice(0, 100),
        questionText: String(q.question_text ?? '').trim().slice(0, 1000),
      };
    });

    const contextSummaryJson = {
      used_career_goal: true,
      used_assessment_gaps: gap.has_assessment_evidence,
      used_resume_analysis: Boolean(latestResume),
      resume_filename: latestResume?.originalFilename ?? null,
      gap_skills_referenced: gap.priority_gaps.slice(0, 5).map((s) => s.skill_name),
    };

    const created = await createInterviewSession({
      userId,
      careerRoleId: role.id,
      careerRoleTitle: role.title,
      interviewType: config.interviewType,
      difficulty: config.difficulty,
      questionCount: questionsToInsert.length,
      basedOnAttemptId: gap.latest_attempt_id,
      basedOnResumeAnalysisId: latestResume?.id ?? null,
      contextSummaryJson,
      idempotencyKey: config.idempotencyKey,
      maxFollowUps: getMaxFollowUps(config.questionCount),
      modelUsed: aiPlan.modelUsed,
      questions: questionsToInsert,
    });

    res.status(201).json(serializeInterviewFull(created.interview, created.questions));
  } catch (err) {
    if (err instanceof GeminiQuizError) {
      res.status(err.status).json({ detail: err.message });
      return;
    }
    console.error('[InterviewRouter] Create session error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to create mock interview session right now.' });
  }
});

// GET /api/v1/interviews/sessions/:sessionId
interviewRouter.get('/sessions/:sessionId', async (req: AuthRequest, res: Response) => {
  const sessionId = parsePositiveId(req.params.sessionId);
  if (!sessionId) {
    res.status(400).json({ detail: 'Invalid interview session identifier.' });
    return;
  }
  try {
    const found = await getInterviewWithQuestionsForUser(req.user!.id, sessionId);
    if (!found) {
      res.status(404).json({ detail: 'Interview session not found.' });
      return;
    }
    res.json(serializeInterviewFull(found.interview, found.questions));
  } catch (err) {
    console.error('[InterviewRouter] Get session error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to load interview session.' });
  }
});

// POST /api/v1/interviews/sessions/:sessionId/questions/:questionId/answer
interviewRouter.post(
  '/sessions/:sessionId/questions/:questionId/answer',
  async (req: AuthRequest, res: Response) => {
    const sessionId = parsePositiveId(req.params.sessionId);
    const questionId = parsePositiveId(req.params.questionId);
    if (!sessionId || !questionId) {
      res.status(400).json({ detail: 'Invalid interview or question identifier.' });
      return;
    }

    const answerValidation = validateInterviewAnswer(req.body?.answer);
    if (!answerValidation.ok) {
      res.status(400).json({ detail: answerValidation.error });
      return;
    }

    try {
      const userId = req.user!.id;
      const found = await getInterviewWithQuestionsForUser(userId, sessionId);
      if (!found) {
        res.status(404).json({ detail: 'Interview session not found.' });
        return;
      }
      if (found.interview.status === 'completed') {
        res.status(409).json({ detail: 'This interview has already been completed.' });
        return;
      }

      const targetQ = found.questions.find((q) => q.id === questionId);
      if (!targetQ) {
        res.status(404).json({ detail: 'Question not found in this interview session.' });
        return;
      }
      if (targetQ.answerStatus === 'evaluated') {
        res.status(409).json({
          detail: 'This question has already been submitted and evaluated.',
        });
        return;
      }

      // 1. Persist answer FIRST so it is never lost if AI evaluation fails or times out
      await saveStudentAnswerPendingEval({
        userId,
        interviewId: sessionId,
        questionId,
        studentAnswer: answerValidation.answer,
      });

      const canAskFollowUp =
        !targetQ.isFollowUp && found.interview.followUpsUsed < found.interview.maxFollowUps;

      const priorContextSummary = found.questions
        .filter((q) => q.answerStatus === 'evaluated' && q.id !== questionId)
        .map(
          (q) =>
            `[${q.competencyFocus} - ${q.questionScore ?? 0}/10] Q: ${q.questionText.slice(0, 120)}`,
        );

      // 2. Call server-side Gemini evaluator
      const aiEval = await evaluateInterviewAnswerWithGemini({
        careerRoleTitle: found.interview.careerRoleTitle,
        difficulty: found.interview.difficulty,
        questionType: targetQ.questionType,
        competencyFocus: targetQ.competencyFocus,
        questionText: targetQ.questionText,
        studentAnswer: answerValidation.answer,
        isFollowUp: targetQ.isFollowUp,
        canAskFollowUp,
        priorContextSummary,
      });

      const criterionScores = normalizeCriterionScores(
        targetQ.questionType,
        aiEval.criterion_scores as unknown as Record<string, unknown>,
      );
      const questionScore = computeQuestionScore(targetQ.questionType, criterionScores);

      const triggerFollowUp =
        canAskFollowUp &&
        shouldTriggerAdaptiveFollowUp({
          isFollowUp: targetQ.isFollowUp,
          followUpsUsed: found.interview.followUpsUsed,
          maxFollowUps: found.interview.maxFollowUps,
          aiRecommendsFollowUp: Boolean(aiEval.should_ask_follow_up),
          followUpQuestionText: aiEval.follow_up_question,
          questionScore,
          criterionScores,
        });

      const feedbackJson = {
        what_went_well: sanitizeStringArray(aiEval.what_went_well, 5),
        missing_or_incorrect: sanitizeStringArray(aiEval.missing_or_incorrect, 5),
        improvement_suggestions: sanitizeStringArray(aiEval.improvement_suggestions, 5),
        example_stronger_answer: String(aiEval.example_stronger_answer ?? '').trim().slice(0, 1800),
        technical_vs_communication_note: String(
          aiEval.technical_vs_communication_note ?? '',
        )
          .trim()
          .slice(0, 500),
      };

      const currentIdx = found.questions.findIndex((q) => q.id === targetQ.id);
      const nextCurrentIndex = Math.max(0, currentIdx + 1);

      const finalized = await finalizeQuestionEvaluationAndOptionalFollowUp({
        userId,
        interviewId: sessionId,
        questionId,
        parentQuestionOrder: targetQ.questionOrder,
        questionScore,
        criterionScoresJson: criterionScores as unknown as Record<string, unknown>,
        feedbackJson,
        nextCurrentIndex,
        followUp: triggerFollowUp
          ? {
              questionType: targetQ.questionType,
              targetSkillId: targetQ.targetSkillId,
              targetSkillName: targetQ.targetSkillName,
              competencyFocus: `${targetQ.competencyFocus} (Follow-Up)`,
              questionText: String(aiEval.follow_up_question ?? '').trim().slice(0, 800),
              followUpReason:
                String(aiEval.follow_up_reason ?? '').trim().slice(0, 350) ||
                'Probing deeper based on your previous response.',
            }
          : null,
      });

      const refreshed = await getInterviewWithQuestionsForUser(userId, sessionId);
      res.json({
        evaluated_question: serializeQuestion(finalized.evaluatedQuestion),
        follow_up_question: finalized.followUpQuestion
          ? serializeQuestion(finalized.followUpQuestion)
          : null,
        session: refreshed ? serializeInterviewFull(refreshed.interview, refreshed.questions) : null,
      });
    } catch (err) {
      if (err instanceof GeminiQuizError) {
        res.status(err.status).json({
          detail: err.message,
          answer_saved: true,
        });
        return;
      }
      console.error('[InterviewRouter] Evaluate error:', err instanceof Error ? err.message : 'unknown');
      res.status(500).json({
        detail: 'Your answer was saved safely, but AI evaluation failed. Please retry.',
        answer_saved: true,
      });
    }
  },
);

// POST /api/v1/interviews/sessions/:sessionId/complete
interviewRouter.post('/sessions/:sessionId/complete', async (req: AuthRequest, res: Response) => {
  const sessionId = parsePositiveId(req.params.sessionId);
  if (!sessionId) {
    res.status(400).json({ detail: 'Invalid interview session identifier.' });
    return;
  }

  try {
    const userId = req.user!.id;
    const found = await getInterviewWithQuestionsForUser(userId, sessionId);
    if (!found) {
      res.status(404).json({ detail: 'Interview session not found.' });
      return;
    }

    if (found.interview.status === 'completed' && found.interview.reportJson) {
      res.json(serializeInterviewFull(found.interview, found.questions));
      return;
    }

    const evaluatedRows = found.questions.filter((q) => q.answerStatus === 'evaluated');
    if (evaluatedRows.length === 0) {
      res.status(400).json({
        detail: 'Please submit and evaluate at least one answer before completing the interview.',
      });
      return;
    }

    const evalForAgg: EvaluatedQuestionForAggregation[] = evaluatedRows.map((q) => ({
      is_follow_up: q.isFollowUp,
      question_type: q.questionType,
      target_skill_id: q.targetSkillId,
      target_skill_name: q.targetSkillName,
      question_score: q.questionScore ?? 0,
      criterion_scores: normalizeCriterionScores(
        q.questionType,
        q.criterionScoresJson as Record<string, unknown> | undefined,
      ),
    }));

    const scoreSummary = computeInterviewFinalScores(evalForAgg);
    const skillPerformance = aggregateInterviewSkills(evalForAgg);
    const roleSkillRefs = buildRoleSkillRefs(userId, found.interview.careerRoleId);
    const activeRoadmap = store.roadmaps.find(
      (rm) =>
        rm.user_id === userId &&
        rm.career_role_id === found.interview.careerRoleId &&
        rm.is_active,
    );
    const roadmapAlignment = buildInterviewRoadmapAlignment({
      skillPerformance,
      roleSkillRefs,
      hasRoadmap: Boolean(activeRoadmap),
    });

    const synthesis = await synthesizeInterviewReportWithGemini({
      careerRoleTitle: found.interview.careerRoleTitle,
      interviewType: found.interview.interviewType,
      difficulty: found.interview.difficulty,
      overallScore: scoreSummary.overall_score,
      technicalScore: scoreSummary.technical_score,
      communicationScore: scoreSummary.communication_score,
      problemSolvingScore: scoreSummary.problem_solving_score,
      questionSummaries: evaluatedRows.map((q) => {
        const fb = (q.feedbackJson ?? {}) as {
          what_went_well?: string[];
          missing_or_incorrect?: string[];
        };
        return {
          competency: q.competencyFocus,
          type: q.questionType,
          score10: round2(q.questionScore ?? 0),
          well: fb.what_went_well ?? [],
          missing: fb.missing_or_incorrect ?? [],
        };
      }),
    });

    const reportJson = {
      executive_summary: String(synthesis.executive_summary ?? '').trim().slice(0, 1000),
      key_strengths: sanitizeStringArray(synthesis.key_strengths, 6),
      areas_requiring_improvement: sanitizeStringArray(synthesis.areas_requiring_improvement, 6),
      skills_demonstrated: skillPerformance
        .filter((s) => s.status === 'demonstrated')
        .map((s) => ({
          skill_id: s.skill_id,
          skill_name: s.skill_name,
          average_score_pct: s.average_score_pct,
        })),
      skills_needing_development: skillPerformance
        .filter((s) => s.status !== 'demonstrated')
        .map((s) => ({
          skill_id: s.skill_id,
          skill_name: s.skill_name,
          average_score_pct: s.average_score_pct,
          status: s.status,
        })),
      recommended_practice_topics: sanitizeStringArray(synthesis.recommended_practice_topics, 6),
      actionable_next_steps: sanitizeStringArray(synthesis.actionable_next_steps, 6),
      core_average_pct: scoreSummary.core_average_pct,
      follow_up_average_pct: scoreSummary.follow_up_average_pct,
      scoring_methodology: scoreSummary.scoring_methodology,
      distinction_note: scoreSummary.distinction_note,
      evaluated_count: evaluatedRows.length,
      total_questions_in_session: found.questions.length,
    };

    const completed = await completeInterviewSession({
      userId,
      interviewId: sessionId,
      overallScore: scoreSummary.overall_score,
      technicalScore: scoreSummary.technical_score,
      communicationScore: scoreSummary.communication_score,
      problemSolvingScore: scoreSummary.problem_solving_score,
      reportJson,
      roadmapAlignmentJson: roadmapAlignment as unknown as Record<string, unknown>,
    });

    if (!completed) {
      res.status(404).json({ detail: 'Interview session not found.' });
      return;
    }

    res.json(serializeInterviewFull(completed, found.questions));
  } catch (err) {
    if (err instanceof GeminiQuizError) {
      res.status(err.status).json({ detail: err.message });
      return;
    }
    console.error('[InterviewRouter] Complete session error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to generate final interview report right now.' });
  }
});

// DELETE /api/v1/interviews/sessions/:sessionId
interviewRouter.delete('/sessions/:sessionId', async (req: AuthRequest, res: Response) => {
  const sessionId = parsePositiveId(req.params.sessionId);
  if (!sessionId) {
    res.status(400).json({ detail: 'Invalid interview session identifier.' });
    return;
  }
  try {
    const ok = await deleteInterviewForUser(req.user!.id, sessionId);
    if (!ok) {
      res.status(404).json({ detail: 'Interview session not found.' });
      return;
    }
    res.status(204).send();
  } catch (err) {
    console.error('[InterviewRouter] Delete session error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ detail: 'Unable to delete interview session.' });
  }
});
