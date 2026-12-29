import assert from 'node:assert/strict';
import test from 'node:test';
import {
  aggregateInterviewSkills,
  buildInterviewRoadmapAlignment,
  computeInterviewFinalScores,
  computeQuestionScore,
  getMaxFollowUps,
  normalizeCriterionScores,
  shouldTriggerAdaptiveFollowUp,
  validateInterviewAnswer,
  validateInterviewConfig,
} from './interviewDomain.ts';

test('validateInterviewConfig enforces allowed types, difficulties, and question counts', () => {
  const valid = validateInterviewConfig({
    career_role_id: 1,
    interview_type: 'mixed',
    difficulty: 'intermediate',
    question_count: 10,
    idempotency_key: 'session_abc-123',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.config.questionCount, 10);
    assert.equal(valid.config.idempotencyKey, 'session_abc-123');
  }

  assert.equal(
    validateInterviewConfig({ interview_type: 'coding_live', difficulty: 'beginner', question_count: 5 }).ok,
    false,
  );
  assert.equal(
    validateInterviewConfig({ interview_type: 'technical', difficulty: 'expert', question_count: 5 }).ok,
    false,
  );
  assert.equal(
    validateInterviewConfig({ interview_type: 'technical', difficulty: 'beginner', question_count: 7 }).ok,
    false,
  );
});

test('validateInterviewAnswer rejects empty/too short/oversized answers and preserves valid text', () => {
  assert.equal(validateInterviewAnswer('   ').ok, false);
  assert.equal(validateInterviewAnswer('short').ok, false);
  assert.equal(validateInterviewAnswer('a'.repeat(5001)).ok, false);
  const ok = validateInterviewAnswer('  I designed boundary value tests for the login form.  ');
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.answer, 'I designed boundary value tests for the login form.');
  }
});

test('getMaxFollowUps caps follow-ups proportionally to session length', () => {
  assert.equal(getMaxFollowUps(5), 1);
  assert.equal(getMaxFollowUps(10), 2);
  assert.equal(getMaxFollowUps(15), 3);
});

test('computeQuestionScore weights technical accuracy separately from communication quality', () => {
  const techHighCommLow = normalizeCriterionScores('technical', {
    relevance: 8,
    technical_accuracy: 9,
    depth: 8,
    clarity_communication: 4,
    structure: 4,
    practical_examples: 7,
  });
  // 8*0.15 + 9*0.30 + 8*0.20 + 4*0.15 + 4*0.10 + 7*0.10 = 1.2 + 2.7 + 1.6 + 0.6 + 0.4 + 0.7 = 7.2
  assert.equal(computeQuestionScore('technical', techHighCommLow), 7.2);

  const behScores = normalizeCriterionScores('behavioral', {
    relevance: 8,
    depth: 7,
    clarity_communication: 9,
    structure: 8,
    practical_examples: 8,
  });
  // 8*0.20 + 7*0.15 + 9*0.25 + 8*0.20 + 8*0.20 = 1.6 + 1.05 + 2.25 + 1.6 + 1.6 = 8.1
  assert.equal(behScores.technical_accuracy, null);
  assert.equal(computeQuestionScore('behavioral', behScores), 8.1);
});

test('shouldTriggerAdaptiveFollowUp enforces follow-up cap and only triggers on weak/shallow core answers', () => {
  const weakScores = normalizeCriterionScores('technical', {
    relevance: 6,
    technical_accuracy: 5,
    depth: 5,
    clarity_communication: 7,
    structure: 6,
    practical_examples: 4,
  });
  assert.equal(
    shouldTriggerAdaptiveFollowUp({
      isFollowUp: false,
      followUpsUsed: 0,
      maxFollowUps: 2,
      aiRecommendsFollowUp: true,
      followUpQuestionText: 'Can you walk through how you would isolate a flaky selector?',
      questionScore: 5.5,
      criterionScores: weakScores,
    }),
    true,
  );
  // Blocked when already a follow-up
  assert.equal(
    shouldTriggerAdaptiveFollowUp({
      isFollowUp: true,
      followUpsUsed: 0,
      maxFollowUps: 2,
      aiRecommendsFollowUp: true,
      followUpQuestionText: 'Another follow up question here?',
      questionScore: 5.0,
      criterionScores: weakScores,
    }),
    false,
  );
  // Blocked when cap reached
  assert.equal(
    shouldTriggerAdaptiveFollowUp({
      isFollowUp: false,
      followUpsUsed: 2,
      maxFollowUps: 2,
      aiRecommendsFollowUp: true,
      followUpQuestionText: 'Another follow up question here?',
      questionScore: 4.0,
      criterionScores: weakScores,
    }),
    false,
  );
  // Blocked when strong answer
  const strongScores = normalizeCriterionScores('technical', {
    relevance: 9,
    technical_accuracy: 9,
    depth: 8,
    clarity_communication: 8,
    structure: 8,
    practical_examples: 8,
  });
  assert.equal(
    shouldTriggerAdaptiveFollowUp({
      isFollowUp: false,
      followUpsUsed: 0,
      maxFollowUps: 2,
      aiRecommendsFollowUp: true,
      followUpQuestionText: 'Nice answer, tell me even more?',
      questionScore: 8.5,
      criterionScores: strongScores,
    }),
    false,
  );
});

test('computeInterviewFinalScores computes separate deterministic scores and handles behavioral-only', () => {
  const behavioralOnly = computeInterviewFinalScores([
    {
      is_follow_up: false,
      question_type: 'behavioral',
      target_skill_id: 10,
      target_skill_name: 'Communication',
      question_score: 8,
      criterion_scores: {
        relevance: 8,
        technical_accuracy: null,
        depth: 8,
        clarity_communication: 9,
        structure: 7,
        practical_examples: 8,
      },
    },
  ]);
  assert.equal(behavioralOnly.overall_score, 80);
  assert.equal(behavioralOnly.technical_score, null);
  assert.equal(behavioralOnly.communication_score, 82); // (9*0.6 + 7*0.4)*10 = 82
  assert.equal(behavioralOnly.problem_solving_score, 80); // (8*0.55 + 8*0.45)*10 = 80
  assert.match(behavioralOnly.distinction_note, /Career Readiness Score/i);

  const mixedWithFollowUp = computeInterviewFinalScores([
    {
      is_follow_up: false,
      question_type: 'technical',
      target_skill_id: 1,
      target_skill_name: 'SQL',
      question_score: 6,
      criterion_scores: {
        relevance: 6,
        technical_accuracy: 5,
        depth: 6,
        clarity_communication: 7,
        structure: 7,
        practical_examples: 5,
      },
    },
    {
      is_follow_up: true,
      question_type: 'technical',
      target_skill_id: 1,
      target_skill_name: 'SQL',
      question_score: 8,
      criterion_scores: {
        relevance: 8,
        technical_accuracy: 8,
        depth: 8,
        clarity_communication: 8,
        structure: 8,
        practical_examples: 8,
      },
    },
  ]);
  // (6*0.85 + 8*0.15)*10 = 63
  assert.equal(mixedWithFollowUp.overall_score, 63);
  assert.equal(mixedWithFollowUp.technical_score, 65); // (5+8)/2 * 10
});

test('buildInterviewRoadmapAlignment deduplicates skills and never modifies progress or completion', () => {
  const skillsPerf = aggregateInterviewSkills([
    {
      is_follow_up: false,
      question_type: 'technical',
      target_skill_id: 2,
      target_skill_name: 'Selenium WebDriver',
      question_score: 4,
      criterion_scores: normalizeCriterionScores('technical', { technical_accuracy: 4, depth: 4 }),
    },
    {
      is_follow_up: true,
      question_type: 'technical',
      target_skill_id: 2,
      target_skill_name: 'Selenium WebDriver',
      question_score: 5,
      criterion_scores: normalizeCriterionScores('technical', { technical_accuracy: 5, depth: 5 }),
    },
  ]);
  assert.equal(skillsPerf.length, 1);
  assert.equal(skillsPerf[0].status, 'needs_practice');

  const aligned = buildInterviewRoadmapAlignment({
    skillPerformance: skillsPerf,
    roleSkillRefs: [
      {
        skill_id: 2,
        skill_name: 'Selenium WebDriver',
        assessment_status: 'needs_improvement',
        industry_weight: 8,
        roadmap_activity_id: 101,
        roadmap_stage_order: 3,
        roadmap_progress_status: 'in_progress',
        primary_resource_title: 'Selenium Getting Started',
      },
    ],
    hasRoadmap: true,
  });

  assert.equal(aligned.items.length, 1);
  assert.equal(aligned.needs_practice_count, 1);
  assert.equal(aligned.items[0].roadmap_activity_id, 101);
  assert.equal(aligned.items[0].roadmap_progress_status, 'in_progress');
  assert.match(aligned.non_destructive_note, /auto-completing/i);
});
