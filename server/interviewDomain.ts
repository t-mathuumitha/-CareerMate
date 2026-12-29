/**
 * Pure domain logic for CareerMate's AI Mock Interview:
 * - Configuration & answer validation
 * - Adaptive follow-up budget & trigger guard
 * - Transparent technical vs behavioral criterion scoring (0-10)
 * - Deterministic final session report aggregation (0-100) kept strictly separate
 *   from Career Readiness Score, Industry Skill Match, and Resume Analyzer scores
 * - Non-destructive mapping to the student's existing Personalized Career Roadmap
 */
import { type AssessmentStatus, round2 } from './domain.ts';

export type InterviewType = 'technical' | 'behavioral' | 'mixed';
export type InterviewDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type InterviewQuestionKind = 'technical' | 'behavioral';

export const ALLOWED_INTERVIEW_TYPES = new Set<InterviewType>([
  'technical',
  'behavioral',
  'mixed',
]);
export const ALLOWED_DIFFICULTIES = new Set<InterviewDifficulty>([
  'beginner',
  'intermediate',
  'advanced',
]);
export const ALLOWED_QUESTION_COUNTS = new Set<number>([5, 10, 15]);
export const MAX_INTERVIEW_ANSWER_CHARS = 5000;
export const MIN_INTERVIEW_ANSWER_CHARS = 10;

export function getMaxFollowUps(questionCount: number): number {
  if (questionCount <= 5) return 1;
  if (questionCount <= 10) return 2;
  return 3;
}

export function validateInterviewConfig(raw: unknown):
  | {
      ok: true;
      config: {
        careerRoleId: number | null;
        interviewType: InterviewType;
        difficulty: InterviewDifficulty;
        questionCount: 5 | 10 | 15;
        idempotencyKey: string | null;
      };
    }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid interview configuration payload.' };
  }
  const obj = raw as Record<string, unknown>;

  let careerRoleId: number | null = null;
  if (obj.career_role_id !== undefined && obj.career_role_id !== null) {
    const num = Number(obj.career_role_id);
    if (!Number.isSafeInteger(num) || num <= 0) {
      return { ok: false, error: 'Please select a valid career role.' };
    }
    careerRoleId = num;
  }

  const interviewType = String(obj.interview_type ?? '').trim() as InterviewType;
  if (!ALLOWED_INTERVIEW_TYPES.has(interviewType)) {
    return {
      ok: false,
      error: 'Interview type must be Technical, Behavioral, or Mixed.',
    };
  }

  const difficulty = String(obj.difficulty ?? '').trim() as InterviewDifficulty;
  if (!ALLOWED_DIFFICULTIES.has(difficulty)) {
    return {
      ok: false,
      error: 'Difficulty must be Beginner, Intermediate, or Advanced.',
    };
  }

  const questionCount = Number(obj.question_count);
  if (!ALLOWED_QUESTION_COUNTS.has(questionCount)) {
    return {
      ok: false,
      error: 'Number of questions must be 5, 10, or 15.',
    };
  }

  let idempotencyKey: string | null = null;
  if (typeof obj.idempotency_key === 'string' && obj.idempotency_key.trim().length > 0) {
    const cleaned = obj.idempotency_key.trim().slice(0, 80);
    if (/^[a-zA-Z0-9_-]+$/.test(cleaned)) {
      idempotencyKey = cleaned;
    }
  }

  return {
    ok: true,
    config: {
      careerRoleId,
      interviewType,
      difficulty,
      questionCount: questionCount as 5 | 10 | 15,
      idempotencyKey,
    },
  };
}

export function validateInterviewAnswer(raw: unknown):
  | { ok: true; answer: string }
  | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Please type your answer before submitting.' };
  }
  const trimmed = raw.replace(/\u0000/g, '').trim();
  if (trimmed.length < MIN_INTERVIEW_ANSWER_CHARS) {
    return {
      ok: false,
      error: `Please provide a fuller response (at least ${MIN_INTERVIEW_ANSWER_CHARS} characters) so the AI can evaluate it fairly.`,
    };
  }
  if (trimmed.length > MAX_INTERVIEW_ANSWER_CHARS) {
    return {
      ok: false,
      error: `Your answer exceeds the maximum length of ${MAX_INTERVIEW_ANSWER_CHARS.toLocaleString()} characters.`,
    };
  }
  return { ok: true, answer: trimmed };
}

export interface CriterionScores {
  relevance: number; // 0-10
  technical_accuracy: number | null; // 0-10 for technical, null for behavioral
  depth: number; // 0-10
  clarity_communication: number; // 0-10
  structure: number; // 0-10
  practical_examples: number | null; // 0-10
}

export function clampTen(n: unknown, fallback = 5): number {
  const num = typeof n === 'number' ? n : Number(n);
  if (!Number.isFinite(num)) return fallback;
  return round2(Math.max(0, Math.min(10, num)));
}

export function normalizeCriterionScores(
  questionType: InterviewQuestionKind,
  raw: Record<string, unknown> | undefined | null,
): CriterionScores {
  const src = raw ?? {};
  return {
    relevance: clampTen(src.relevance, 5),
    technical_accuracy:
      questionType === 'technical'
        ? clampTen(src.technical_accuracy, 5)
        : null,
    depth: clampTen(src.depth, 5),
    clarity_communication: clampTen(src.clarity_communication, 5),
    structure: clampTen(src.structure, 5),
    practical_examples:
      src.practical_examples === null || src.practical_examples === undefined
        ? questionType === 'behavioral'
          ? 5
          : null
        : clampTen(src.practical_examples, 5),
  };
}

export function computeQuestionScore(
  questionType: InterviewQuestionKind,
  scores: CriterionScores,
): number {
  if (questionType === 'technical') {
    const tech = scores.technical_accuracy ?? 5;
    const prac = scores.practical_examples ?? scores.depth;
    return round2(
      scores.relevance * 0.15 +
        tech * 0.3 +
        scores.depth * 0.2 +
        scores.clarity_communication * 0.15 +
        scores.structure * 0.1 +
        prac * 0.1,
    );
  }
  const prac = scores.practical_examples ?? 5;
  return round2(
    scores.relevance * 0.2 +
      scores.depth * 0.15 +
      scores.clarity_communication * 0.25 +
      scores.structure * 0.2 +
      prac * 0.2,
  );
}

export function shouldTriggerAdaptiveFollowUp(params: {
  isFollowUp: boolean;
  followUpsUsed: number;
  maxFollowUps: number;
  aiRecommendsFollowUp: boolean;
  followUpQuestionText: string | null | undefined;
  questionScore: number;
  criterionScores: CriterionScores;
}): boolean {
  if (params.isFollowUp) return false;
  if (params.followUpsUsed >= params.maxFollowUps) return false;
  if (!params.aiRecommendsFollowUp) return false;
  const text = (params.followUpQuestionText ?? '').trim();
  if (text.length < 15) return false;

  const weakOverall = params.questionScore < 7.2;
  const weakDepth = params.criterionScores.depth < 6.5;
  const weakTech =
    params.criterionScores.technical_accuracy !== null &&
    params.criterionScores.technical_accuracy < 6.5;

  return weakOverall || weakDepth || weakTech;
}

export interface EvaluatedQuestionForAggregation {
  is_follow_up: boolean;
  question_type: InterviewQuestionKind;
  target_skill_id: number | null;
  target_skill_name: string | null;
  question_score: number;
  criterion_scores: CriterionScores;
}

export interface InterviewScoreSummary {
  overall_score: number; // 0-100
  technical_score: number | null; // 0-100 or null
  communication_score: number; // 0-100
  problem_solving_score: number | null; // 0-100 or null
  core_average_pct: number;
  follow_up_average_pct: number | null;
  scoring_methodology: {
    overall_formula: string;
    technical_formula: string;
    communication_formula: string;
    problem_solving_formula: string;
    question_rubric_technical: string;
    question_rubric_behavioral: string;
  };
  distinction_note: string;
}

export function computeInterviewFinalScores(
  evaluated: EvaluatedQuestionForAggregation[],
): InterviewScoreSummary {
  const methodology = {
    overall_formula:
      'Average of evaluated question scores scaled to 100 (Core questions 85% + Adaptive follow-ups 15% when follow-ups occurred; otherwise 100% core questions).',
    technical_formula:
      'Average of Technical Accuracy criterion scores across technical questions scaled to 100 (not applicable for behavioral-only interviews).',
    communication_formula:
      '60% Clarity & Communication + 40% Structure & Organization across all evaluated answers, scaled to 100.',
    problem_solving_formula:
      '55% Practical Examples & Problem-Solving + 45% Depth of Understanding across questions assessing problem-solving, scaled to 100.',
    question_rubric_technical:
      'Relevance (15%), Technical Accuracy (30%), Depth (20%), Clarity & Communication (15%), Structure (10%), Practical Examples & Problem-Solving (10%).',
    question_rubric_behavioral:
      'Relevance (20%), Depth & Reflection (15%), Clarity & Communication (25%), Structure / STAR (20%), Practical Examples & Impact (20%).',
  };

  const distinctionNote =
    'Mock Interview scores measure how clearly and accurately you respond in interview settings. They remain completely separate from your Career Readiness Score (/100), Assessment Industry Skill Match (%), and AI Resume Analyzer scores.';

  if (evaluated.length === 0) {
    return {
      overall_score: 0,
      technical_score: null,
      communication_score: 0,
      problem_solving_score: null,
      core_average_pct: 0,
      follow_up_average_pct: null,
      scoring_methodology: methodology,
      distinction_note: distinctionNote,
    };
  }

  const avg = (nums: number[]) =>
    nums.length > 0 ? nums.reduce((acc, v) => acc + v, 0) / nums.length : 0;

  const coreScores = evaluated.filter((q) => !q.is_follow_up).map((q) => q.question_score);
  const followUpScores = evaluated.filter((q) => q.is_follow_up).map((q) => q.question_score);

  const coreAvg10 = coreScores.length > 0 ? avg(coreScores) : avg(evaluated.map((q) => q.question_score));
  const followUpAvg10 = followUpScores.length > 0 ? avg(followUpScores) : null;

  const overall10 =
    followUpAvg10 !== null ? coreAvg10 * 0.85 + followUpAvg10 * 0.15 : coreAvg10;

  const techValues = evaluated
    .filter((q) => q.question_type === 'technical' && q.criterion_scores.technical_accuracy !== null)
    .map((q) => q.criterion_scores.technical_accuracy as number);

  const commValues = evaluated.map(
    (q) =>
      q.criterion_scores.clarity_communication * 0.6 + q.criterion_scores.structure * 0.4,
  );

  const problemValues = evaluated
    .filter((q) => q.criterion_scores.practical_examples !== null)
    .map(
      (q) =>
        (q.criterion_scores.practical_examples as number) * 0.55 +
        q.criterion_scores.depth * 0.45,
    );

  return {
    overall_score: round2(Math.max(0, Math.min(100, overall10 * 10))),
    technical_score:
      techValues.length > 0 ? round2(Math.max(0, Math.min(100, avg(techValues) * 10))) : null,
    communication_score: round2(Math.max(0, Math.min(100, avg(commValues) * 10))),
    problem_solving_score:
      problemValues.length > 0
        ? round2(Math.max(0, Math.min(100, avg(problemValues) * 10)))
        : null,
    core_average_pct: round2(Math.max(0, Math.min(100, coreAvg10 * 10))),
    follow_up_average_pct:
      followUpAvg10 !== null ? round2(Math.max(0, Math.min(100, followUpAvg10 * 10))) : null,
    scoring_methodology: methodology,
    distinction_note: distinctionNote,
  };
}

export interface InterviewSkillPerformance {
  skill_id: number;
  skill_name: string;
  question_count: number;
  average_score_pct: number; // 0-100
  status: 'demonstrated' | 'developing' | 'needs_practice';
}

export function aggregateInterviewSkills(
  evaluated: EvaluatedQuestionForAggregation[],
): InterviewSkillPerformance[] {
  const bySkill = new Map<number, { name: string; scores: number[] }>();
  for (const item of evaluated) {
    if (item.target_skill_id === null || !item.target_skill_name) continue;
    const existing = bySkill.get(item.target_skill_id);
    if (existing) {
      existing.scores.push(item.question_score);
    } else {
      bySkill.set(item.target_skill_id, {
        name: item.target_skill_name,
        scores: [item.question_score],
      });
    }
  }

  const results: InterviewSkillPerformance[] = [];
  for (const [skillId, entry] of bySkill.entries()) {
    const avgPct = round2(
      (entry.scores.reduce((a, b) => a + b, 0) / entry.scores.length) * 10,
    );
    const status: InterviewSkillPerformance['status'] =
      avgPct >= 75 ? 'demonstrated' : avgPct >= 55 ? 'developing' : 'needs_practice';
    results.push({
      skill_id: skillId,
      skill_name: entry.name,
      question_count: entry.scores.length,
      average_score_pct: avgPct,
      status,
    });
  }

  return results.sort((a, b) => a.average_score_pct - b.average_score_pct || a.skill_name.localeCompare(b.skill_name));
}

export interface RoadmapReferenceForInterview {
  skill_id: number;
  skill_name: string;
  assessment_status: AssessmentStatus;
  industry_weight: number;
  roadmap_activity_id: number | null;
  roadmap_stage_order: number | null;
  roadmap_progress_status: 'not_started' | 'in_progress' | 'completed' | null;
  primary_resource_title: string | null;
}

export interface InterviewRoadmapAlignmentItem {
  skill_id: number;
  skill_name: string;
  interview_status: 'demonstrated' | 'developing' | 'needs_practice';
  interview_score_pct: number;
  assessment_status: AssessmentStatus;
  roadmap_activity_id: number | null;
  roadmap_stage_order: number | null;
  roadmap_progress_status: 'not_started' | 'in_progress' | 'completed' | null;
  recommended_resource_title: string | null;
  guidance: string;
}

export function buildInterviewRoadmapAlignment(params: {
  skillPerformance: InterviewSkillPerformance[];
  roleSkillRefs: RoadmapReferenceForInterview[];
  hasRoadmap: boolean;
}): {
  has_roadmap: boolean;
  non_destructive_note: string;
  needs_practice_count: number;
  demonstrated_count: number;
  items: InterviewRoadmapAlignmentItem[];
} {
  const refBySkill = new Map(params.roleSkillRefs.map((r) => [r.skill_id, r]));
  const seenSkills = new Set<number>();
  const items: InterviewRoadmapAlignmentItem[] = [];

  for (const perf of params.skillPerformance) {
    if (seenSkills.has(perf.skill_id)) continue;
    seenSkills.add(perf.skill_id);

    const ref = refBySkill.get(perf.skill_id);
    const assessmentStatus: AssessmentStatus = ref?.assessment_status ?? 'not_yet_assessed';
    const stageOrder = ref?.roadmap_stage_order ?? null;
    const actId = ref?.roadmap_activity_id ?? null;

    let guidance: string;
    if (perf.status === 'needs_practice') {
      guidance = actId
        ? `Interview answers on ${perf.skill_name} averaged ${perf.average_score_pct}%. Revisit Stage ${stageOrder} in your existing roadmap to strengthen explanations and examples.`
        : `Interview answers on ${perf.skill_name} averaged ${perf.average_score_pct}%. Practice concise definitions and one concrete academic example.`;
    } else if (perf.status === 'developing') {
      guidance = actId
        ? `Solid start on ${perf.skill_name} (${perf.average_score_pct}%). Review Stage ${stageOrder} to sharpen depth and technical specificity.`
        : `Solid start on ${perf.skill_name} (${perf.average_score_pct}%). Deepen your practical examples before your next mock interview.`;
    } else {
      guidance = `Well articulated during this interview (${perf.average_score_pct}%). Keep practicing under time pressure to maintain confidence.`;
    }

    items.push({
      skill_id: perf.skill_id,
      skill_name: perf.skill_name,
      interview_status: perf.status,
      interview_score_pct: perf.average_score_pct,
      assessment_status: assessmentStatus,
      roadmap_activity_id: actId,
      roadmap_stage_order: stageOrder,
      roadmap_progress_status: ref?.roadmap_progress_status ?? null,
      recommended_resource_title: ref?.primary_resource_title ?? null,
      guidance,
    });
  }

  return {
    has_roadmap: params.hasRoadmap,
    non_destructive_note:
      'Mock Interview insights link to your existing Personalized Career Roadmap without creating duplicate roadmaps, auto-completing skills, or modifying assessment scores.',
    needs_practice_count: items.filter((i) => i.interview_status === 'needs_practice').length,
    demonstrated_count: items.filter((i) => i.interview_status === 'demonstrated').length,
    items,
  };
}
