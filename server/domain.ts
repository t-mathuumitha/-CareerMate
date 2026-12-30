/**
 * Pure domain calculation engines for CareerMate:
 * - Industry skill weight calculation (0.50 freq + 0.30 recency + 0.20 emphasis)
 * - NLP keyword / synonym / fuzzy extraction from Job Descriptions
 * - Skill status classification, Industry Skill Match %, and separate Career Readiness Score (/100)
 * - Earned badge calculation & content hashing
 */
import crypto from 'node:crypto';

export type AssessmentStatus =
  | 'strong'
  | 'good'
  | 'needs_improvement'
  | 'missing_skill'
  | 'not_yet_assessed';

export const METHODOLOGY_NOTE =
  'Weight = 0.50 * FrequencyNorm + 0.30 * RecencyNorm + 0.20 * EmphasisNorm. Normalized across active role skills to sum to 100%.';

export const CAREER_READINESS_METHODOLOGY_DOC =
  'Career Readiness Score (/100) is computed separately from Industry Skill Match (%): ' +
  '60% assessed industry-weighted skill proficiency + ' +
  '25% competency category assessment coverage + ' +
  '15% scenario application & completed roadmap progress (70/30 split; when scenario questions are unassessed, the scenario sub-component is excluded and remaining weights re-normalized). ' +
  "Fixed proficiency tiers: 80–100% Strong, 65–79% Good, 0–64% Needs Improvement. A separate meets_target indicator compares each score against the skill's industry target. " +
  "Unassessed skills and unanswered questions remain 'Not Yet Assessed' (NULL) and are never treated as zero.";

export const SCORING_METHODOLOGY_VERSION = 'v1.1-evidence-aggregated-2026';

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function round4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

export function computeContentHash(text: string): string {
  const normalized = text.trim().toLowerCase().replace(/\s+/g, ' ');
  return crypto.createHash('sha256').update(normalized, 'utf-8').digest('hex');
}

export function classifySkillStatus(scorePct: number | null): AssessmentStatus {
  if (scorePct === null || Number.isNaN(scorePct)) return 'not_yet_assessed';
  if (scorePct >= 80.0) return 'strong';
  if (scorePct >= 65.0) return 'good';
  return 'needs_improvement';
}

export function computeMeetsTarget(
  scorePct: number | null,
  targetScorePct: number,
): boolean | null {
  if (scorePct === null || Number.isNaN(scorePct)) return null;
  return scorePct >= targetScorePct;
}

export function computeNextStreakDays(
  lastActivityDate: string | null,
  currentStreak: number,
  todayIsoDate: string,
): number {
  if (lastActivityDate === todayIsoDate) {
    return currentStreak;
  }
  if (!lastActivityDate) {
    return 1;
  }
  const todayMs = Date.parse(`${todayIsoDate}T00:00:00.000Z`);
  const lastMs = Date.parse(`${lastActivityDate}T00:00:00.000Z`);
  if (Number.isNaN(todayMs) || Number.isNaN(lastMs)) {
    return 1;
  }
  const diffDays = Math.round((todayMs - lastMs) / 86_400_000);
  if (diffDays === 1) {
    return Math.max(1, currentStreak) + 1;
  }
  return 1;
}

export function computeIndustrySkillMatch(
  assessedPairs: Array<[number | null, number]>,
): number | null {
  if (assessedPairs.length === 0) return null;
  const positive = assessedPairs.filter(
    (pair): pair is [number, number] => pair[0] !== null && pair[0] > 0,
  );
  if (positive.length === 0) return null;
  const totalW = positive.reduce((sum, [w]) => sum + w, 0);
  const weightedSum = positive.reduce((sum, [w, s]) => sum + w * s, 0);
  return round2((weightedSum / totalW) * 100.0);
}

export interface AggregatableSkillResultItem {
  skill_id: number;
  questions_total: number;
  questions_correct: number;
  score_pct: number | null;
}

export interface AggregatableAssessmentResult {
  id: number;
  attempt_id: number;
  evaluated_at: string;
  attempt_scope?: 'full' | 'category';
  objective_score_pct: number | null;
  scenario_score_pct: number | null;
  skill_results: AggregatableSkillResultItem[];
}

export interface AggregatedSkillEvidenceEntry {
  skill_id: number;
  score_pct: number;
  questions_total: number;
  questions_correct: number;
  source_attempt_id: number;
  assessed_at: string;
  attempt_scope: 'full' | 'category';
}

export interface AggregatedSkillEvidenceResult {
  bySkillId: Map<number, AggregatedSkillEvidenceEntry>;
  evidenceAttemptIds: number[];
  latestObjectiveScorePct: number | null;
  latestScenarioScorePct: number | null;
  latestScenarioAttemptId: number | null;
}

export function aggregateSkillEvidence(
  results: AggregatableAssessmentResult[],
): AggregatedSkillEvidenceResult {
  const sortedNewestFirst = [...results].sort(
    (a, b) => b.evaluated_at.localeCompare(a.evaluated_at) || b.id - a.id,
  );

  const bySkillId = new Map<number, AggregatedSkillEvidenceEntry>();
  const evidenceAttemptIdSet = new Set<number>();
  let latestObjectiveScorePct: number | null = null;
  let latestScenarioScorePct: number | null = null;
  let latestScenarioAttemptId: number | null = null;

  for (const res of sortedNewestFirst) {
    if (
      latestObjectiveScorePct === null &&
      res.objective_score_pct !== null &&
      !Number.isNaN(res.objective_score_pct)
    ) {
      latestObjectiveScorePct = round2(res.objective_score_pct);
    }
    if (
      latestScenarioScorePct === null &&
      res.scenario_score_pct !== null &&
      !Number.isNaN(res.scenario_score_pct)
    ) {
      latestScenarioScorePct = round2(res.scenario_score_pct);
      latestScenarioAttemptId = res.attempt_id;
    }

    for (const sr of res.skill_results) {
      if (bySkillId.has(sr.skill_id)) continue;
      if (sr.score_pct === null || Number.isNaN(sr.score_pct)) continue;
      if (sr.questions_total <= 0) continue;

      bySkillId.set(sr.skill_id, {
        skill_id: sr.skill_id,
        score_pct: round2(sr.score_pct),
        questions_total: sr.questions_total,
        questions_correct: sr.questions_correct,
        source_attempt_id: res.attempt_id,
        assessed_at: res.evaluated_at,
        attempt_scope: res.attempt_scope ?? 'full',
      });
      evidenceAttemptIdSet.add(res.attempt_id);
    }
  }

  return {
    bySkillId,
    evidenceAttemptIds: Array.from(evidenceAttemptIdSet),
    latestObjectiveScorePct,
    latestScenarioScorePct,
    latestScenarioAttemptId,
  };
}

export function computeCareerReadinessScore(params: {
  industrySkillMatchPct: number | null;
  assessedCategories: number;
  totalCategories: number;
  scenarioScorePct: number | null;
  roadmapCompletionPct: number;
}): { score: number | null; breakdown: Record<string, number | string> } {
  const {
    industrySkillMatchPct,
    assessedCategories,
    totalCategories,
    scenarioScorePct,
    roadmapCompletionPct,
  } = params;

  const hasScenario = scenarioScorePct !== null && !Number.isNaN(scenarioScorePct);
  const formula = hasScenario
    ? '0.60 * IndustryMatch + 0.25 * CategoryCoverage + 0.15 * (0.70 * Scenario + 0.30 * Roadmap)'
    : '(0.60 * IndustryMatch + 0.25 * CategoryCoverage + 0.045 * Roadmap) / 0.895 (scenario excluded: not yet assessed)';

  if (industrySkillMatchPct === null) {
    return {
      score: null,
      breakdown: {
        weighted_proficiency_component: 0,
        category_coverage_component: 0,
        scenario_roadmap_component: 0,
        assessed_categories: 0,
        total_categories: totalCategories,
        scenario_score_pct: hasScenario ? round2(scenarioScorePct) : 'not_yet_assessed',
        scenario_component_status: hasScenario ? 'assessed' : 'excluded_no_evidence',
        roadmap_completion_pct: round2(roadmapCompletionPct),
        formula,
      },
    };
  }

  const coveragePct = totalCategories > 0 ? (assessedCategories / totalCategories) * 100.0 : 0.0;
  let profComp: number;
  let covComp: number;
  let appComp: number;
  let totalScore: number;

  if (hasScenario) {
    profComp = 0.6 * industrySkillMatchPct;
    covComp = 0.25 * coveragePct;
    const appliedPct = 0.7 * scenarioScorePct + 0.3 * roadmapCompletionPct;
    appComp = 0.15 * appliedPct;
    totalScore = Math.min(100.0, Math.max(0.0, profComp + covComp + appComp));
  } else {
    // Re-normalize without fabricating a scenario score or penalizing unassessed scenarios as zero
    const activeWeightSum = 0.6 + 0.25 + 0.15 * 0.3; // 0.895
    profComp = (0.6 / activeWeightSum) * industrySkillMatchPct;
    covComp = (0.25 / activeWeightSum) * coveragePct;
    appComp = ((0.15 * 0.3) / activeWeightSum) * roadmapCompletionPct;
    totalScore = Math.min(100.0, Math.max(0.0, profComp + covComp + appComp));
  }

  return {
    score: round2(totalScore),
    breakdown: {
      weighted_proficiency_component: round2(profComp),
      category_coverage_component: round2(covComp),
      scenario_roadmap_component: round2(appComp),
      assessed_categories: assessedCategories,
      total_categories: totalCategories,
      coverage_pct: round2(coveragePct),
      scenario_score_pct: hasScenario ? round2(scenarioScorePct) : 'not_yet_assessed',
      scenario_component_status: hasScenario ? 'assessed' : 'excluded_no_evidence',
      roadmap_completion_pct: round2(roadmapCompletionPct),
      formula,
    },
  };
}

export function computeEarnedBadges(params: {
  xpTotal: number;
  completedAssessments: number;
  completedActivities: number;
  streakDays: number;
}): string[] {
  const badges: string[] = [];
  if (params.completedAssessments >= 1) badges.push('First Assessment');
  if (params.completedActivities >= 1) badges.push('Roadmap Starter');
  if (params.completedActivities >= 3) badges.push('Consistent Learner');
  if (params.streakDays >= 3) badges.push('3-Day Streak');
  if (params.xpTotal >= 150) badges.push('QA Explorer');
  if (params.xpTotal >= 350) badges.push('Readiness Builder');
  return badges;
}

export interface WeightCalculationInputSkill {
  id: number;
  name: string;
}

export interface WeightCalculationInputExtraction {
  skill_id: number | null;
  review_status: string;
  emphasis_score: number;
  published_or_collected_date: string; // YYYY-MM-DD
  job_description_id: number;
}

export interface CalculatedSkillWeight {
  skill_id: number;
  jd_occurrence_count: number;
  frequency_norm: number;
  recency_norm: number;
  emphasis_norm: number;
  calculated_weight: number;
  normalized_weight: number;
}

export function calculateFrameworkWeights(
  skills: WeightCalculationInputSkill[],
  extractions: WeightCalculationInputExtraction[],
  referenceDateIso = '2026-12-01',
): CalculatedSkillWeight[] {
  const refTime = new Date(referenceDateIso).getTime();
  const msPerDay = 86_400_000;

  const approved = extractions.filter(
    (e) =>
      e.skill_id !== null &&
      (e.review_status === 'approved' || e.review_status === 'corrected'),
  );

  const bySkill = new Map<number, WeightCalculationInputExtraction[]>();
  for (const e of approved) {
    if (e.skill_id === null) continue;
    const list = bySkill.get(e.skill_id) ?? [];
    list.push(e);
    bySkill.set(e.skill_id, list);
  }

  // Unique JD occurrence count per skill
  const freqMap = new Map<number, number>();
  let maxFreq = 1;
  for (const skill of skills) {
    const rows = bySkill.get(skill.id) ?? [];
    const uniqueJds = new Set(rows.map((r) => r.job_description_id)).size;
    freqMap.set(skill.id, uniqueJds);
    if (uniqueJds > maxFreq) maxFreq = uniqueJds;
  }

  const rawRows = skills.map((skill) => {
    const rows = bySkill.get(skill.id) ?? [];
    const occCount = freqMap.get(skill.id) ?? 0;
    const frequencyNorm = maxFreq > 0 ? occCount / maxFreq : 0;

    let recencySum = 0;
    let emphasisSum = 0;
    for (const r of rows) {
      const jdTime = new Date(r.published_or_collected_date).getTime();
      const ageDays = Math.max(0, (refTime - jdTime) / msPerDay);
      // 180-day half-life exponential decay
      const rec = Math.exp(-ageDays / 180);
      recencySum += rec;
      emphasisSum += Math.min(1, Math.max(0, r.emphasis_score));
    }

    const recencyNorm = rows.length > 0 ? recencySum / rows.length : 0;
    const emphasisNorm = rows.length > 0 ? emphasisSum / rows.length : 0;

    const calculated = 0.5 * frequencyNorm + 0.3 * recencyNorm + 0.2 * emphasisNorm;
    return {
      skill_id: skill.id,
      jd_occurrence_count: occCount,
      frequency_norm: round4(frequencyNorm),
      recency_norm: round4(recencyNorm),
      emphasis_norm: round4(emphasisNorm),
      calculated_weight: round4(calculated),
    };
  });

  const totalCalc = rawRows.reduce((s, r) => s + r.calculated_weight, 0);
  return rawRows.map((r) => ({
    ...r,
    normalized_weight:
      totalCalc > 0 ? round2((r.calculated_weight / totalCalc) * 100.0) : round2(100 / Math.max(1, rawRows.length)),
  }));
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }
  return dp[m][n];
}

export function detectEmphasis(excerpt: string): { label: string; score: number } {
  const lower = excerpt.toLowerCase();
  if (
    lower.includes('required') ||
    lower.includes('must have') ||
    lower.includes('essential') ||
    lower.includes('strong hands-on') ||
    lower.includes('proficient')
  ) {
    return { label: 'required', score: 1.0 };
  }
  if (
    lower.includes('preferred') ||
    lower.includes('nice to have') ||
    lower.includes('plus') ||
    lower.includes('bonus')
  ) {
    return { label: 'preferred', score: 0.6 };
  }
  return { label: 'mentioned', score: 0.75 };
}

export interface ExtractableSkill {
  id: number;
  name: string;
  normalized_name: string;
  synonyms: Array<{ synonym: string; normalized_synonym: string }>;
}

export interface RawExtractedMatch {
  skill_id: number | null;
  raw_term: string;
  matched_method: 'exact' | 'synonym' | 'fuzzy';
  confidence_score: number;
  emphasis_label: string;
  emphasis_score: number;
  source_excerpt: string;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getSentenceExcerpt(text: string, matchIndex: number, matchLen: number): string {
  const start = Math.max(0, text.lastIndexOf('.', matchIndex) + 1);
  const nextDot = text.indexOf('.', matchIndex + matchLen);
  const end = nextDot === -1 ? text.length : Math.min(text.length, nextDot + 1);
  const snippet = text.slice(start, end).trim();
  if (snippet.length > 220) {
    return snippet.slice(0, 217) + '...';
  }
  return snippet;
}

export function extractSkillsFromText(
  text: string,
  skills: ExtractableSkill[],
): RawExtractedMatch[] {
  const results: RawExtractedMatch[] = [];
  const matchedSkillIds = new Set<number>();
  const lowerText = text.toLowerCase();

  for (const skill of skills) {
    // 1. Exact name match
    const exactRegex = new RegExp(`\\b${escapeRegExp(skill.normalized_name)}\\b`, 'i');
    const exactMatch = exactRegex.exec(text);
    if (exactMatch) {
      const excerpt = getSentenceExcerpt(text, exactMatch.index, exactMatch[0].length);
      const emph = detectEmphasis(excerpt);
      matchedSkillIds.add(skill.id);
      results.push({
        skill_id: skill.id,
        raw_term: exactMatch[0],
        matched_method: 'exact',
        confidence_score: 0.96,
        emphasis_label: emph.label,
        emphasis_score: emph.score,
        source_excerpt: excerpt,
      });
      continue;
    }

    // 2. Synonym match
    let synFound = false;
    for (const syn of skill.synonyms) {
      const synNorm = syn.normalized_synonym;
      if (synNorm.length < 2) continue;
      const synRegex = new RegExp(`\\b${escapeRegExp(synNorm)}\\b`, 'i');
      const m = synRegex.exec(text);
      if (m) {
        const excerpt = getSentenceExcerpt(text, m.index, m[0].length);
        const emph = detectEmphasis(excerpt);
        matchedSkillIds.add(skill.id);
        results.push({
          skill_id: skill.id,
          raw_term: m[0],
          matched_method: 'synonym',
          confidence_score: 0.88,
          emphasis_label: emph.label,
          emphasis_score: emph.score,
          source_excerpt: excerpt,
        });
        synFound = true;
        break;
      }
    }
    if (synFound) continue;

    // 3. Fuzzy token match for common typos like "Cypres" -> "Cypress"
    if (skill.normalized_name.length >= 6 && !skill.normalized_name.includes(' ')) {
      const tokens = lowerText.match(/[a-z]{5,}/g) ?? [];
      for (const tok of tokens) {
        if (tok === skill.normalized_name) continue;
        const dist = levenshteinDistance(tok, skill.normalized_name);
        if (dist === 1 && tok.length >= 5) {
          const idx = lowerText.indexOf(tok);
          const originalToken = text.slice(idx, idx + tok.length);
          const excerpt = getSentenceExcerpt(text, idx, tok.length);
          const emph = detectEmphasis(excerpt);
          matchedSkillIds.add(skill.id);
          results.push({
            skill_id: skill.id,
            raw_term: originalToken,
            matched_method: 'fuzzy',
            confidence_score: 0.72,
            emphasis_label: emph.label,
            emphasis_score: emph.score,
            source_excerpt: excerpt,
          });
          break;
        }
      }
    }
  }

  return results;
}

export function buildExplanationForSkill(params: {
  skillName: string;
  studentScorePct: number | null;
  industryTargetPct: number;
  status: AssessmentStatus;
}): string {
  const { skillName, studentScorePct, industryTargetPct, status } = params;
  if (studentScorePct === null || status === 'not_yet_assessed') {
    return `${skillName} has not yet been assessed in your completed attempts. It is excluded from your match denominator rather than scored as zero.`;
  }
  const gap = round2(industryTargetPct - studentScorePct);
  const targetNote =
    gap > 0
      ? `${gap}% below the ${round2(industryTargetPct)}% industry target`
      : `meets the ${round2(industryTargetPct)}% industry target`;
  if (status === 'strong') {
    return `Strong demonstrated proficiency (${round2(studentScorePct)}%) in ${skillName} — ${targetNote}.`;
  }
  if (status === 'good') {
    return `Good foundation (${round2(studentScorePct)}%) in ${skillName} — ${targetNote}.`;
  }
  if (status === 'missing_skill' || studentScorePct < 40) {
    return `High-priority improvement area (Needs Improvement): ${round2(studentScorePct)}% demonstrated — ${targetNote}. Start with fundamentals for ${skillName}.`;
  }
  return `Needs Improvement: ${round2(studentScorePct)}% demonstrated — ${targetNote}. Focus on guided practice for ${skillName}.`;
}

export interface ResourceQuizAnswerInput {
  question_id: number;
  selected_option_label: string;
}

export interface ResourceQuizQuestionForGrading {
  id: number;
  question_text: string;
  explanation: string;
  options: Array<{ option_label: string; option_text: string; is_correct: boolean }>;
}

export interface ResourceQuizGradedResult {
  score_pct: number;
  correct_count: number;
  total_questions: number;
  passed: boolean;
  mastery_level: 'mastered' | 'passed' | 'needs_review';
  xp_awarded: number;
  question_reviews: Array<{
    question_id: number;
    question_text: string;
    selected_option_label: string | null;
    correct_option_label: string;
    is_correct: boolean;
    explanation: string;
  }>;
}

export function gradeResourceQuiz(params: {
  questions: ResourceQuizQuestionForGrading[];
  answers: ResourceQuizAnswerInput[];
  previousBestPct: number | null;
  alreadyPassed: boolean;
}): ResourceQuizGradedResult {
  const { questions, answers, previousBestPct, alreadyPassed } = params;
  const answerByQ = new Map<number, string>();
  for (const a of answers) {
    answerByQ.set(a.question_id, a.selected_option_label);
  }

  let correctCount = 0;
  const reviews = questions.map((q) => {
    const selected = answerByQ.get(q.id) ?? null;
    const correctOpt = q.options.find((o) => o.is_correct) ?? q.options[0];
    const isCorrect = selected !== null && selected === correctOpt.option_label;
    if (isCorrect) correctCount += 1;
    return {
      question_id: q.id,
      question_text: q.question_text,
      selected_option_label: selected,
      correct_option_label: correctOpt.option_label,
      is_correct: isCorrect,
      explanation: q.explanation,
    };
  });

  const total = questions.length;
  const scorePct = total > 0 ? round2((correctCount / total) * 100) : 0;
  const passed = scorePct >= 60;
  const masteryLevel: 'mastered' | 'passed' | 'needs_review' =
    scorePct >= 80 ? 'mastered' : passed ? 'passed' : 'needs_review';

  let xpAwarded = 0;
  if (passed && !alreadyPassed) {
    xpAwarded = scorePct >= 80 ? 45 : 30;
  } else if (previousBestPct !== null && scorePct > previousBestPct) {
    xpAwarded = 15;
  } else if (!passed) {
    xpAwarded = 5;
  }

  return {
    score_pct: scorePct,
    correct_count: correctCount,
    total_questions: total,
    passed,
    mastery_level: masteryLevel,
    xp_awarded: xpAwarded,
    question_reviews: reviews,
  };
}

export interface ResourceQuizAttemptSummaryInput {
  id: number;
  resource_id: number;
  resource_title: string;
  skill_name: string;
  score_pct: number;
  correct_count: number;
  total_questions: number;
  passed: boolean;
  mastery_level: 'mastered' | 'passed' | 'needs_review';
  xp_awarded: number;
  submitted_at: string;
}

export function computeResourceQuizPerformance(params: {
  attempts: ResourceQuizAttemptSummaryInput[];
  visitedResourceIds: Set<number>;
  totalResources: number;
}) {
  const { attempts, visitedResourceIds, totalResources } = params;
  const sortedAsc = [...attempts].sort((a, b) => a.submitted_at.localeCompare(b.submitted_at) || a.id - b.id);

  const prevScoreByResource = new Map<number, number>();
  const enrichedAttempts = sortedAsc.map((att) => {
    const prev = prevScoreByResource.get(att.resource_id) ?? null;
    const improvementDelta = prev !== null ? round2(att.score_pct - prev) : null;
    prevScoreByResource.set(att.resource_id, att.score_pct);
    return {
      ...att,
      improvement_delta: improvementDelta,
    };
  });

  const bestByResource = new Map<number, ResourceQuizAttemptSummaryInput>();
  const latestByResource = new Map<number, ResourceQuizAttemptSummaryInput>();
  for (const att of sortedAsc) {
    latestByResource.set(att.resource_id, att);
    const existingBest = bestByResource.get(att.resource_id);
    if (!existingBest || att.score_pct >= existingBest.score_pct) {
      bestByResource.set(att.resource_id, att);
    }
  }

  const bestScores = Array.from(bestByResource.values()).map((a) => a.score_pct);
  const avgScore =
    bestScores.length > 0
      ? round2(bestScores.reduce((s, v) => s + v, 0) / bestScores.length)
      : null;
  const quizzesPassed = Array.from(bestByResource.values()).filter((a) => a.passed).length;
  const masteredCount = Array.from(bestByResource.values()).filter((a) => a.score_pct >= 80).length;
  const totalQuizXp = attempts.reduce((s, a) => s + a.xp_awarded, 0);

  const chartData = Array.from(bestByResource.values()).map((best) => {
    const latest = latestByResource.get(best.resource_id)!;
    return {
      resource_id: best.resource_id,
      resource_title: best.resource_title,
      short_name:
        best.skill_name.length > 14 ? best.skill_name.slice(0, 13) + '…' : best.skill_name,
      skill_name: best.skill_name,
      best_score_pct: best.score_pct,
      latest_score_pct: latest.score_pct,
      passed: best.passed,
    };
  });

  return {
    total_resources: totalResources,
    resources_visited_count: visitedResourceIds.size,
    resources_quizzed_count: bestByResource.size,
    quizzes_passed_count: quizzesPassed,
    resources_mastered_count: masteredCount,
    total_attempts_count: attempts.length,
    average_best_score_pct: avgScore,
    total_quiz_xp: totalQuizXp,
    chart_data: chartData,
    recent_attempts: [...enrichedAttempts].reverse(),
  };
}

export type StudyNoteProgressTag = 'learning' | 'practicing' | 'needs_review' | 'completed';

export const STUDY_NOTE_PROGRESS_TAGS: StudyNoteProgressTag[] = [
  'learning',
  'practicing',
  'needs_review',
  'completed',
];

export interface StudyNoteLike {
  id: number;
  user_id: number;
  title: string;
  content: string;
  resource_id: number | null;
  skill_id: number | null;
  progress_tag: StudyNoteProgressTag;
  tags: string[];
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export function normalizeNoteTags(rawTags: unknown): string[] {
  const arr = Array.isArray(rawTags)
    ? rawTags
    : typeof rawTags === 'string'
      ? rawTags.split(',')
      : [];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of arr) {
    if (typeof item !== 'string') continue;
    const tag = item.trim().toLowerCase().replace(/^#+/, '').replace(/\s+/g, ' ').slice(0, 24);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    cleaned.push(tag);
    if (cleaned.length >= 6) break;
  }
  return cleaned;
}

export function validateStudyNoteInput(raw: {
  title?: unknown;
  content?: unknown;
  progress_tag?: unknown;
  tags?: unknown;
  is_pinned?: unknown;
}):
  | {
      ok: true;
      data: {
        title: string;
        content: string;
        progress_tag: StudyNoteProgressTag;
        tags: string[];
        is_pinned: boolean;
      };
    }
  | { ok: false; error: string } {
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const content = typeof raw.content === 'string' ? raw.content.trim() : '';
  const progressRaw = typeof raw.progress_tag === 'string' ? raw.progress_tag.trim() : 'learning';
  const progressTag = STUDY_NOTE_PROGRESS_TAGS.includes(progressRaw as StudyNoteProgressTag)
    ? (progressRaw as StudyNoteProgressTag)
    : 'learning';

  if (title.length < 2) {
    return { ok: false, error: 'Note title must contain at least 2 characters.' };
  }
  if (title.length > 120) {
    return { ok: false, error: 'Note title cannot exceed 120 characters.' };
  }
  if (content.length === 0) {
    return { ok: false, error: 'Please write your study note before saving.' };
  }
  if (content.length > 5000) {
    return { ok: false, error: 'Note content cannot exceed 5,000 characters.' };
  }

  return {
    ok: true,
    data: {
      title,
      content,
      progress_tag: progressTag,
      tags: normalizeNoteTags(raw.tags),
      is_pinned: Boolean(raw.is_pinned),
    },
  };
}

export function filterAndSortStudyNotes<T extends StudyNoteLike>(
  notes: T[],
  filters: {
    search?: string;
    resourceId?: number | null;
    skillId?: number | null;
    progressTag?: string | null;
  },
): T[] {
  const needle = (filters.search ?? '').trim().toLowerCase();
  const tagFilter = (filters.progressTag ?? '').trim();

  return [...notes]
    .filter((n) => {
      if (filters.resourceId && n.resource_id !== filters.resourceId) return false;
      if (filters.skillId && n.skill_id !== filters.skillId) return false;
      if (tagFilter && tagFilter !== 'all' && n.progress_tag !== tagFilter) return false;
      if (needle) {
        const hay = [n.title, n.content, ...n.tags].join(' ').toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      const cmp = b.updated_at.localeCompare(a.updated_at);
      return cmp !== 0 ? cmp : b.id - a.id;
    });
}

export function computeStudyNotesStats(notes: StudyNoteLike[]) {
  const linkedResourceIds = new Set<number>();
  let pinnedCount = 0;
  let learningCount = 0;
  let practicingCount = 0;
  let needsReviewCount = 0;
  let completedCount = 0;

  for (const n of notes) {
    if (n.is_pinned) pinnedCount += 1;
    if (n.resource_id !== null) linkedResourceIds.add(n.resource_id);
    if (n.progress_tag === 'learning') learningCount += 1;
    else if (n.progress_tag === 'practicing') practicingCount += 1;
    else if (n.progress_tag === 'needs_review') needsReviewCount += 1;
    else if (n.progress_tag === 'completed') completedCount += 1;
  }

  return {
    total_notes: notes.length,
    pinned_count: pinnedCount,
    learning_count: learningCount,
    practicing_count: practicingCount,
    needs_review_count: needsReviewCount,
    completed_count: completedCount,
    linked_resources_count: linkedResourceIds.size,
  };
}

export interface RoadmapPracticalTask {
  id: string;
  label: string;
}

export interface RoadmapSkillInput {
  skill_id: number;
  skill_name: string;
  category_name: string;
  skill_type: string;
  target_competency_level: string;
  student_score_pct: number | null;
  industry_target_pct: number;
  industry_weight: number;
  gap_value: number | null;
  assessment_status: AssessmentStatus;
  priority_score: number;
  explanation: string;
  resource_title?: string | null;
  resource_provider?: string | null;
  resource_type?: string | null;
  resource_duration?: string | null;
  resource_description?: string | null;
}

export interface RoadmapStagePlan {
  skill_id: number;
  stage_order: number;
  phase_order: 1 | 2 | 3 | 4;
  phase_label: string;
  title: string;
  why_important: string;
  recommended_activity: string;
  learning_activities: string[];
  practical_tasks: RoadmapPracticalTask[];
  current_competency: AssessmentStatus;
  target_competency: 'good' | 'strong';
  current_score_pct: number | null;
  target_score_pct: number;
  gap_value: number | null;
  industry_weight: number;
  priority_level: 'high' | 'medium' | 'low';
  rationale: string;
  xp_reward: number;
  estimated_hours: number;
}

export function competencyLevelRank(level?: string | null): number {
  const norm = (level ?? '').trim().toLowerCase();
  if (norm === 'basic' || norm === 'beginner' || norm === 'foundation') return 1;
  if (norm === 'intermediate' || norm === 'mid') return 2;
  if (norm === 'advanced' || norm === 'senior' || norm === 'expert') return 3;
  return 2;
}

export function classifyRoadmapPhase(
  status: AssessmentStatus,
  currentScorePct?: number | null,
): { phaseOrder: 1 | 2 | 3 | 4; phaseLabel: string } {
  if (
    status === 'missing_skill' ||
    (status === 'needs_improvement' &&
      currentScorePct !== null &&
      currentScorePct !== undefined &&
      currentScorePct < 40)
  ) {
    return { phaseOrder: 1, phaseLabel: 'Critical Foundations' };
  }
  if (status === 'needs_improvement') {
    return { phaseOrder: 2, phaseLabel: 'Core Skill Development' };
  }
  if (status === 'not_yet_assessed') {
    return { phaseOrder: 3, phaseLabel: 'Coverage Expansion' };
  }
  return { phaseOrder: 4, phaseLabel: 'Mastery & Polish' };
}

export function determineLearningLevelLabel(matchPct: number | null): string {
  if (matchPct === null) return 'Assessment Needed';
  if (matchPct >= 80) return 'Job-Ready Mastery';
  if (matchPct >= 68) return 'Job-Ready Polishing';
  if (matchPct >= 45) return 'Intermediate Growth';
  return 'Foundation Builder';
}

export function buildSkillImportanceRationale(params: {
  careerRoleTitle: string;
  skillName: string;
  categoryName: string;
  industryWeight: number;
  studentScorePct: number | null;
  targetScorePct: number;
  status: AssessmentStatus;
}): string {
  const {
    careerRoleTitle,
    skillName,
    categoryName,
    industryWeight,
    studentScorePct,
    targetScorePct,
    status,
  } = params;
  const weightText =
    industryWeight > 0
      ? `${round2(industryWeight)}% industry weight`
      : 'pending approved industry weight';

  if (
    (status === 'missing_skill' ||
      (status === 'needs_improvement' && studentScorePct !== null && studentScorePct < 40)) &&
    studentScorePct !== null
  ) {
    const gap = round2(Math.max(0, targetScorePct - studentScorePct));
    return `${skillName} (${categoryName}) carries ${weightText} for ${careerRoleTitle} roles. Your assessed score (${round2(studentScorePct)}%) is ${gap}% below the ${round2(targetScorePct)}% target, making it an essential foundation to close first.`;
  }
  if (status === 'needs_improvement' && studentScorePct !== null) {
    const gap = round2(Math.max(0, targetScorePct - studentScorePct));
    return `Employers hiring for ${careerRoleTitle} track ${skillName} (${weightText}). Lifting your score from ${round2(studentScorePct)}% to ${round2(targetScorePct)}% closes a ${gap}% gap in ${categoryName}.`;
  }
  if (status === 'not_yet_assessed') {
    return `${skillName} (${weightText}) has not been evaluated in your completed ${careerRoleTitle} assessments. Studying and assessing it removes blind spots and expands your readiness coverage.`;
  }
  if (studentScorePct !== null) {
    return `You already show solid capability in ${skillName} (${round2(studentScorePct)}% vs ${round2(targetScorePct)}% target, ${weightText}). Polishing it cements your advantage for ${careerRoleTitle} interviews.`;
  }
  return `${skillName} contributes ${weightText} to ${careerRoleTitle} competency expectations.`;
}

export function buildLearningActivitiesForSkill(params: {
  skillName: string;
  categoryName: string;
  careerRoleTitle: string;
  status: AssessmentStatus;
  resourceTitle?: string | null;
  resourceProvider?: string | null;
  resourceDescription?: string | null;
}): string[] {
  const {
    skillName,
    categoryName,
    careerRoleTitle,
    status,
    resourceTitle,
    resourceProvider,
    resourceDescription,
  } = params;

  const steps: string[] = [];
  if (resourceTitle) {
    steps.push(
      `Review "${resourceTitle}"${resourceProvider ? ` (${resourceProvider})` : ''} to reinforce core ${skillName} concepts.`,
    );
  } else {
    steps.push(
      `Study foundational ${skillName} principles and terminology used in ${careerRoleTitle} workflows.`,
    );
  }

  if (resourceDescription) {
    steps.push(`Apply key takeaways: ${resourceDescription}`);
  } else {
    steps.push(
      `Walk through a real-world ${categoryName} example demonstrating how ${skillName} prevents common mistakes.`,
    );
  }

  if (status === 'missing_skill' || status === 'needs_improvement') {
    steps.push(
      `Capture quick takeaways and weak concepts in Study Notes while completing the hands-on exercises below.`,
    );
    steps.push(
      `Re-check your mastery with a Resource Quiz or follow-up ${careerRoleTitle} assessment attempt.`,
    );
  } else if (status === 'not_yet_assessed') {
    steps.push(
      `Complete the introductory exercises below and take an assessment covering ${categoryName} to establish a baseline score.`,
    );
  } else {
    steps.push(
      `Build one portfolio-ready ${skillName} artifact and log your key lessons in Study Notes.`,
    );
  }

  return steps;
}

export function buildPracticalTasksForSkill(params: {
  skillId: number;
  skillName: string;
  categoryName: string;
  careerRoleTitle: string;
  status: AssessmentStatus;
  currentScorePct?: number | null;
  resourceTitle?: string | null;
}): RoadmapPracticalTask[] {
  const {
    skillId,
    skillName,
    categoryName,
    careerRoleTitle,
    status,
    currentScorePct,
    resourceTitle,
  } = params;
  const isCritical =
    status === 'missing_skill' ||
    (status === 'needs_improvement' &&
      currentScorePct !== null &&
      currentScorePct !== undefined &&
      currentScorePct < 40);
  const focusVerb = isCritical
    ? 'Draft foundational'
    : status === 'needs_improvement'
      ? 'Refactor and improve'
      : status === 'not_yet_assessed'
        ? 'Explore and document'
        : 'Deliver a portfolio-ready';

  return [
    {
      id: `s${skillId}-t1`,
      label: resourceTitle
        ? `Complete core sections of "${resourceTitle}" and summarize 3 key takeaways for ${skillName}.`
        : `Summarize 3 core principles of ${skillName} relevant to ${careerRoleTitle} roles.`,
    },
    {
      id: `s${skillId}-t2`,
      label: `${focusVerb} practical ${skillName} scenario within ${categoryName} and check it against industry best practices.`,
    },
    {
      id: `s${skillId}-t3`,
      label: `Save a brief self-reflection note on ${skillName} and verify mastery via quiz or reassessment.`,
    },
  ];
}

export function buildPersonalizedRoadmapPlan(params: {
  careerRoleTitle: string;
  skills: RoadmapSkillInput[];
}): RoadmapStagePlan[] {
  const { careerRoleTitle, skills } = params;

  const isCriticalFoundation = (s: RoadmapSkillInput) =>
    s.assessment_status === 'missing_skill' ||
    (s.assessment_status === 'needs_improvement' &&
      s.student_score_pct !== null &&
      s.student_score_pct < 40);

  const missing = skills.filter(isCriticalFoundation);
  const weak = skills.filter(
    (s) => s.assessment_status === 'needs_improvement' && !isCriticalFoundation(s),
  );
  const unassessed = skills.filter((s) => s.assessment_status === 'not_yet_assessed');
  const strengths = skills
    .filter((s) => s.assessment_status === 'good' || s.assessment_status === 'strong')
    .sort((a, b) => (b.gap_value ?? -100) - (a.gap_value ?? -100) || b.industry_weight - a.industry_weight);

  const sortFoundationalFirst = (a: RoadmapSkillInput, b: RoadmapSkillInput) => {
    const levelDiff =
      competencyLevelRank(a.target_competency_level) - competencyLevelRank(b.target_competency_level);
    if (levelDiff !== 0) return levelDiff;
    if (b.priority_score !== a.priority_score) return b.priority_score - a.priority_score;
    return b.industry_weight - a.industry_weight;
  };

  missing.sort(sortFoundationalFirst);
  weak.sort(sortFoundationalFirst);
  unassessed.sort((a, b) => {
    if (b.industry_weight !== a.industry_weight) return b.industry_weight - a.industry_weight;
    return competencyLevelRank(a.target_competency_level) - competencyLevelRank(b.target_competency_level);
  });

  const requiredCount = missing.length + weak.length + unassessed.length;
  const polishSlice = requiredCount === 0 ? strengths.slice(0, 4) : strengths.slice(0, 2);
  const selected = [...missing, ...weak, ...unassessed, ...polishSlice];

  return selected.map((item, idx) => {
    const isCritical = isCriticalFoundation(item);
    const { phaseOrder, phaseLabel } = classifyRoadmapPhase(
      item.assessment_status,
      item.student_score_pct,
    );
    let priority: 'high' | 'medium' | 'low' = 'low';
    let targetComp: 'good' | 'strong' = 'strong';
    let xp = 35;
    let estHours = 2.0;

    if (isCritical) {
      priority = 'high';
      targetComp = 'good';
      xp = 60;
      estHours = 4.0;
    } else if (item.assessment_status === 'needs_improvement') {
      priority = item.industry_weight >= 8 || (item.gap_value ?? 0) >= 25 ? 'high' : 'medium';
      targetComp = (item.student_score_pct ?? 0) >= 60 ? 'strong' : 'good';
      xp = 50;
      estHours = 3.0;
    } else if (item.assessment_status === 'not_yet_assessed') {
      priority = item.industry_weight >= 7 ? 'medium' : 'low';
      targetComp = 'good';
      xp = 40;
      estHours = 2.5;
    }

    const learningActivities = buildLearningActivitiesForSkill({
      skillName: item.skill_name,
      categoryName: item.category_name,
      careerRoleTitle,
      status: item.assessment_status,
      resourceTitle: item.resource_title,
      resourceProvider: item.resource_provider,
      resourceDescription: item.resource_description,
    });

    const practicalTasks = buildPracticalTasksForSkill({
      skillId: item.skill_id,
      skillName: item.skill_name,
      categoryName: item.category_name,
      careerRoleTitle,
      status: item.assessment_status,
      currentScorePct: item.student_score_pct,
      resourceTitle: item.resource_title,
    });

    const whyImportant = buildSkillImportanceRationale({
      careerRoleTitle,
      skillName: item.skill_name,
      categoryName: item.category_name,
      industryWeight: item.industry_weight,
      studentScorePct: item.student_score_pct,
      targetScorePct: item.industry_target_pct,
      status: item.assessment_status,
    });

    return {
      skill_id: item.skill_id,
      stage_order: idx + 1,
      phase_order: phaseOrder,
      phase_label: phaseLabel,
      title: item.resource_title ? item.resource_title : `Build ${item.skill_name} Proficiency`,
      why_important: whyImportant,
      recommended_activity:
        item.resource_description ??
        `Complete focused ${item.skill_name} study and practical exercises tailored for ${careerRoleTitle} readiness.`,
      learning_activities: learningActivities,
      practical_tasks: practicalTasks,
      current_competency: item.assessment_status,
      target_competency: targetComp,
      current_score_pct: item.student_score_pct,
      target_score_pct: item.industry_target_pct,
      gap_value: item.gap_value,
      industry_weight: item.industry_weight,
      priority_level: priority,
      rationale: item.explanation,
      xp_reward: xp,
      estimated_hours: estHours,
    };
  });
}

export interface RoadmapActivityProgressSummaryInput {
  id: number;
  progress_status: 'not_started' | 'in_progress' | 'completed' | string;
  progress_pct: number;
}

export function computeRoadmapSummaryStats(activities: RoadmapActivityProgressSummaryInput[]) {
  const totalSkills = activities.length;
  let completedSkills = 0;
  let inProgressSkills = 0;
  let remainingSkills = 0;
  let sumPct = 0;

  let firstInProgressId: number | null = null;
  let firstNotStartedId: number | null = null;

  for (const act of activities) {
    if (act.progress_status === 'completed') {
      completedSkills += 1;
      sumPct += 100;
    } else if (act.progress_status === 'in_progress') {
      inProgressSkills += 1;
      sumPct += Math.max(0, Math.min(99, act.progress_pct));
      if (firstInProgressId === null) firstInProgressId = act.id;
    } else {
      remainingSkills += 1;
      if (firstNotStartedId === null) firstNotStartedId = act.id;
    }
  }

  return {
    total_skills: totalSkills,
    completed_skills: completedSkills,
    in_progress_skills: inProgressSkills,
    remaining_skills: remainingSkills,
    overall_progress_pct: totalSkills > 0 ? round2(sumPct / totalSkills) : 0,
    continue_activity_id: firstInProgressId ?? firstNotStartedId,
  };
}
