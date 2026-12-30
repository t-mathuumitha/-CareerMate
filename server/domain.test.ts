import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifySkillStatus,
  computeMeetsTarget,
  computeNextStreakDays,
  computeIndustrySkillMatch,
  aggregateSkillEvidence,
  computeCareerReadinessScore,
  calculateFrameworkWeights,
  extractSkillsFromText,
  computeEarnedBadges,
  levenshteinDistance,
  gradeResourceQuiz,
  computeResourceQuizPerformance,
  validateStudyNoteInput,
  filterAndSortStudyNotes,
  computeStudyNotesStats,
  buildPersonalizedRoadmapPlan,
  computeRoadmapSummaryStats,
  determineLearningLevelLabel,
} from './domain';
import {
  getBaseQuestionPoolForResource,
  normalizeQuestionStem,
  selectFreshQuizQuestions,
  validateGeneratedQuizQuestions,
} from './resourceQuizzes';

test('classifySkillStatus maps thresholds accurately and preserves null as not_yet_assessed', () => {
  assert.equal(classifySkillStatus(null), 'not_yet_assessed');
  assert.equal(classifySkillStatus(85), 'strong');
  assert.equal(classifySkillStatus(80), 'strong');
  assert.equal(classifySkillStatus(70), 'good');
  assert.equal(classifySkillStatus(65), 'good');
  assert.equal(classifySkillStatus(50), 'needs_improvement');
  assert.equal(classifySkillStatus(40), 'needs_improvement');
  assert.equal(classifySkillStatus(39.9), 'needs_improvement');
  assert.equal(classifySkillStatus(0), 'needs_improvement');
});

test('computeMeetsTarget evaluates target independently from fixed proficiency tiers', () => {
  assert.equal(computeMeetsTarget(null, 75), null);
  assert.equal(computeMeetsTarget(70, 75), false);
  assert.equal(classifySkillStatus(70), 'good');
  assert.equal(computeMeetsTarget(75, 75), true);
  assert.equal(computeMeetsTarget(82, 85), false);
  assert.equal(classifySkillStatus(82), 'strong');
});

test('computeNextStreakDays handles same-day, consecutive-day, and gap resets', () => {
  assert.equal(computeNextStreakDays(null, 0, '2026-12-29'), 1);
  assert.equal(computeNextStreakDays('2026-12-29', 4, '2026-12-29'), 4);
  assert.equal(computeNextStreakDays('2026-12-28', 4, '2026-12-29'), 5);
  assert.equal(computeNextStreakDays('2026-12-25', 4, '2026-12-29'), 1);
});

test('computeIndustrySkillMatch returns null when no assessed pairs exist', () => {
  assert.equal(computeIndustrySkillMatch([]), null);
  assert.equal(computeIndustrySkillMatch([[null, 0.9], [0, 0.8]]), null);
});

test('computeIndustrySkillMatch computes weighted average across assessed skills with positive approved weights only', () => {
  // Skill A: weight 20, score 1.0; Skill B: weight 10, score 0.5; Skill C: null weight excluded
  const match = computeIndustrySkillMatch([
    [20, 1.0],
    [10, 0.5],
    [null, 0.0],
    [0, 0.0],
  ]);
  assert.equal(match, 83.33);
});

test('aggregateSkillEvidence keeps latest non-null evidence per skill across full and category attempts', () => {
  const aggregated = aggregateSkillEvidence([
    {
      id: 1,
      attempt_id: 101,
      evaluated_at: '2026-12-01T10:00:00.000Z',
      attempt_scope: 'full',
      objective_score_pct: 60,
      scenario_score_pct: 70,
      skill_results: [
        { skill_id: 1, questions_total: 2, questions_correct: 1, score_pct: 50 },
        { skill_id: 2, questions_total: 2, questions_correct: 2, score_pct: 100 },
        { skill_id: 3, questions_total: 0, questions_correct: 0, score_pct: null },
      ],
    },
    {
      id: 2,
      attempt_id: 102,
      evaluated_at: '2026-12-05T10:00:00.000Z',
      attempt_scope: 'category',
      objective_score_pct: 90,
      scenario_score_pct: null,
      skill_results: [
        { skill_id: 1, questions_total: 2, questions_correct: 2, score_pct: 100 },
        { skill_id: 2, questions_total: 0, questions_correct: 0, score_pct: null },
      ],
    },
  ]);

  assert.equal(aggregated.bySkillId.get(1)?.score_pct, 100);
  assert.equal(aggregated.bySkillId.get(1)?.source_attempt_id, 102);
  assert.equal(aggregated.bySkillId.get(1)?.attempt_scope, 'category');
  assert.equal(aggregated.bySkillId.get(2)?.score_pct, 100);
  assert.equal(aggregated.bySkillId.get(2)?.source_attempt_id, 101);
  assert.equal(aggregated.bySkillId.get(3), undefined);
  assert.equal(aggregated.latestObjectiveScorePct, 90);
  assert.equal(aggregated.latestScenarioScorePct, 70);
  assert.equal(aggregated.latestScenarioAttemptId, 101);
  assert.deepEqual(aggregated.evidenceAttemptIds.sort(), [101, 102]);
});

test('computeCareerReadinessScore returns null when industrySkillMatchPct is null', () => {
  const { score } = computeCareerReadinessScore({
    industrySkillMatchPct: null,
    assessedCategories: 0,
    totalCategories: 7,
    scenarioScorePct: 0,
    roadmapCompletionPct: 0,
  });
  assert.equal(score, null);
});

test('computeCareerReadinessScore applies exact 60/25/15 split', () => {
  const { score, breakdown } = computeCareerReadinessScore({
    industrySkillMatchPct: 80,
    assessedCategories: 7,
    totalCategories: 7,
    scenarioScorePct: 70,
    roadmapCompletionPct: 50,
  });
  // 0.60*80 = 48, 0.25*100 = 25, 0.15*(0.7*70 + 0.3*50 = 49+15 = 64) = 9.6 -> 82.6
  assert.equal(score, 82.6);
  assert.equal(breakdown.weighted_proficiency_component, 48);
  assert.equal(breakdown.category_coverage_component, 25);
  assert.equal(breakdown.scenario_roadmap_component, 9.6);
});

test('computeCareerReadinessScore excludes scenario and re-normalizes when scenarioScorePct is null', () => {
  const { score, breakdown } = computeCareerReadinessScore({
    industrySkillMatchPct: 80,
    assessedCategories: 7,
    totalCategories: 7,
    scenarioScorePct: null,
    roadmapCompletionPct: 50,
  });
  // activeWeightSum = 0.60 + 0.25 + 0.045 = 0.895
  // (0.60*80 + 0.25*100 + 0.045*50) / 0.895 = (48 + 25 + 2.25) / 0.895 = 75.25 / 0.895 = 84.08
  assert.equal(score, 84.08);
  assert.equal(breakdown.scenario_score_pct, 'not_yet_assessed');
  assert.equal(breakdown.scenario_component_status, 'excluded_no_evidence');
});

test('calculateFrameworkWeights normalizes approved extractions to ~100%', () => {
  const skills = [
    { id: 1, name: 'Test Case Design' },
    { id: 2, name: 'Cypress' },
  ];
  const weights = calculateFrameworkWeights(
    skills,
    [
      {
        skill_id: 1,
        review_status: 'approved',
        emphasis_score: 1.0,
        published_or_collected_date: '2026-11-28',
        job_description_id: 1,
      },
      {
        skill_id: 1,
        review_status: 'approved',
        emphasis_score: 1.0,
        published_or_collected_date: '2026-11-25',
        job_description_id: 2,
      },
      {
        skill_id: 2,
        review_status: 'approved',
        emphasis_score: 0.6,
        published_or_collected_date: '2026-10-01',
        job_description_id: 1,
      },
      {
        skill_id: 2,
        review_status: 'pending_review',
        emphasis_score: 1.0,
        published_or_collected_date: '2026-11-30',
        job_description_id: 3,
      },
    ],
    '2026-12-01',
  );
  assert.equal(weights.length, 2);
  assert.equal(weights[0].jd_occurrence_count, 2);
  assert.equal(weights[1].jd_occurrence_count, 1); // pending excluded
  const sum = weights[0].normalized_weight + weights[1].normalized_weight;
  assert.ok(Math.abs(sum - 100) < 0.05);
});

test('extractSkillsFromText detects exact, synonym, and fuzzy matches', () => {
  assert.equal(levenshteinDistance('cypres', 'cypress'), 1);
  const skills = [
    {
      id: 1,
      name: 'Test Case Design',
      normalized_name: 'test case design',
      synonyms: [{ synonym: 'test cases', normalized_synonym: 'test cases' }],
    },
    {
      id: 2,
      name: 'REST API Testing',
      normalized_name: 'rest api testing',
      synonyms: [{ synonym: 'api testing', normalized_synonym: 'api testing' }],
    },
    {
      id: 3,
      name: 'Cypress',
      normalized_name: 'cypress',
      synonyms: [],
    },
  ];
  const matches = extractSkillsFromText(
    'Required: Test Case Design, hands-on api testing, and Cypres automation.',
    skills,
  );
  assert.equal(matches.length, 3);
  assert.equal(matches.find((m) => m.skill_id === 1)?.matched_method, 'exact');
  assert.equal(matches.find((m) => m.skill_id === 2)?.matched_method, 'synonym');
  assert.equal(matches.find((m) => m.skill_id === 3)?.matched_method, 'fuzzy');
  assert.equal(matches.find((m) => m.skill_id === 3)?.raw_term, 'Cypres');
});

test('computeEarnedBadges awards milestone badges cleanly', () => {
  const badges = computeEarnedBadges({
    xpTotal: 160,
    completedAssessments: 1,
    completedActivities: 1,
    streakDays: 4,
  });
  assert.ok(badges.includes('First Assessment'));
  assert.ok(badges.includes('Roadmap Starter'));
  assert.ok(badges.includes('3-Day Streak'));
  assert.ok(badges.includes('QA Explorer'));
});

test('gradeResourceQuiz scores answers, awards XP, and tracks mastery levels', () => {
  const sampleQs = [
    {
      id: 1,
      question_text: 'Q1',
      explanation: 'Exp 1',
      options: [
        { option_label: 'A', option_text: 'Right', is_correct: true },
        { option_label: 'B', option_text: 'Wrong', is_correct: false },
      ],
    },
    {
      id: 2,
      question_text: 'Q2',
      explanation: 'Exp 2',
      options: [
        { option_label: 'A', option_text: 'Right', is_correct: true },
        { option_label: 'B', option_text: 'Wrong', is_correct: false },
      ],
    },
    {
      id: 3,
      question_text: 'Q3',
      explanation: 'Exp 3',
      options: [
        { option_label: 'A', option_text: 'Right', is_correct: true },
        { option_label: 'B', option_text: 'Wrong', is_correct: false },
      ],
    },
  ];

  const firstFail = gradeResourceQuiz({
    questions: sampleQs,
    answers: [
      { question_id: 1, selected_option_label: 'A' },
      { question_id: 2, selected_option_label: 'B' },
      { question_id: 3, selected_option_label: 'B' },
    ],
    previousBestPct: null,
    alreadyPassed: false,
  });
  assert.equal(firstFail.score_pct, 33.33);
  assert.equal(firstFail.passed, false);
  assert.equal(firstFail.mastery_level, 'needs_review');
  assert.equal(firstFail.xp_awarded, 5);

  const retryMaster = gradeResourceQuiz({
    questions: sampleQs,
    answers: [
      { question_id: 1, selected_option_label: 'A' },
      { question_id: 2, selected_option_label: 'A' },
      { question_id: 3, selected_option_label: 'A' },
    ],
    previousBestPct: 33.33,
    alreadyPassed: false,
  });
  assert.equal(retryMaster.score_pct, 100);
  assert.equal(retryMaster.passed, true);
  assert.equal(retryMaster.mastery_level, 'mastered');
  assert.equal(retryMaster.xp_awarded, 45);
});

test('computeResourceQuizPerformance computes improvement deltas and aggregates KPIs', () => {
  const perf = computeResourceQuizPerformance({
    attempts: [
      {
        id: 1,
        resource_id: 10,
        resource_title: 'SQL Tutorial',
        skill_name: 'SQL Queries',
        score_pct: 33.33,
        correct_count: 1,
        total_questions: 3,
        passed: false,
        mastery_level: 'needs_review',
        xp_awarded: 5,
        submitted_at: '2026-12-27T10:00:00Z',
      },
      {
        id: 2,
        resource_id: 10,
        resource_title: 'SQL Tutorial',
        skill_name: 'SQL Queries',
        score_pct: 100,
        correct_count: 3,
        total_questions: 3,
        passed: true,
        mastery_level: 'mastered',
        xp_awarded: 45,
        submitted_at: '2026-12-27T10:15:00Z',
      },
    ],
    visitedResourceIds: new Set([10, 11]),
    totalResources: 14,
  });

  assert.equal(perf.resources_visited_count, 2);
  assert.equal(perf.resources_quizzed_count, 1);
  assert.equal(perf.quizzes_passed_count, 1);
  assert.equal(perf.resources_mastered_count, 1);
  assert.equal(perf.average_best_score_pct, 100);
  assert.equal(perf.total_quiz_xp, 50);
  assert.equal(perf.recent_attempts[0].improvement_delta, 66.67);
  assert.equal(perf.recent_attempts[1].improvement_delta, null);
});

test('validateGeneratedQuizQuestions validates schema, deduplicates stems, and balances options', () => {
  const existingStems = new Set([normalizeQuestionStem('What is Postman Newman CLI?')]);
  const validated = validateGeneratedQuizQuestions({
    rawItems: [
      {
        question_text: 'What is Postman Newman CLI?',
        explanation: 'Duplicate stem should be skipped.',
        options: [
          { option_text: 'A CLI runner', is_correct: true },
          { option_text: 'A CSS linter', is_correct: false },
          { option_text: 'A database', is_correct: false },
          { option_text: 'A browser', is_correct: false },
        ],
      },
      {
        question_text: 'Which assertion checks JSON keys in Postman tests?',
        explanation: 'pm.expect(json).to.have.property verifies schema keys.',
        options: [
          { option_text: 'A. pm.expect(json).to.have.property("id")', is_correct: true },
          { option_text: 'B. pm.style.color("id")', is_correct: false },
          { option_text: 'C. html.checkKey("id")', is_correct: false },
          { option_text: 'D. css.query("id")', is_correct: false },
        ],
      },
      {
        question_text: 'Invalid question with two correct options?',
        explanation: 'Should be rejected.',
        options: [
          { option_text: 'Opt 1', is_correct: true },
          { option_text: 'Opt 2', is_correct: true },
          { option_text: 'Opt 3', is_correct: false },
          { option_text: 'Opt 4', is_correct: false },
        ],
      },
    ],
    startingId: 20001,
    resourceTitle: 'Postman Beginner Tutorials',
    skillName: 'Postman & Assertions',
    existingQuestionStems: existingStems,
    roundSeed: 2,
  });

  assert.equal(validated.length, 1);
  assert.equal(validated[0].id, 20001);
  assert.equal(validated[0].options.length, 4);
  assert.equal(validated[0].options.filter((o) => o.is_correct).length, 1);
  assert.ok(validated[0].options.every((o) => !/^[A-D]\.\s/.test(o.option_text)));
});

test('selectFreshQuizQuestions prioritizes unseen questions and avoids immediate repeats', () => {
  const pool = getBaseQuestionPoolForResource('Postman Beginner Tutorials', 'Postman & Assertions');
  assert.equal(pool.length, 6);

  const round1 = selectFreshQuizQuestions({
    pool,
    seenStems: new Set(),
    count: 3,
    roundSeed: 0,
  });
  assert.equal(round1.selected.length, 3);
  assert.equal(round1.wrappedAround, false);

  const seenAfterRound1 = new Set(round1.selected.map((q) => normalizeQuestionStem(q.question_text)));
  const lastIds1 = new Set(round1.selected.map((q) => q.id));

  const round2 = selectFreshQuizQuestions({
    pool,
    seenStems: seenAfterRound1,
    lastSessionIds: lastIds1,
    count: 3,
    roundSeed: 1,
  });
  assert.equal(round2.selected.length, 3);
  assert.equal(round2.wrappedAround, false);
  // Completely disjoint question IDs between set #1 and set #2
  assert.ok(round2.selected.every((q) => !lastIds1.has(q.id)));

  // After seeing all 6, wrap-around still avoids the immediately previous 3
  const seenAll = new Set(pool.map((q) => normalizeQuestionStem(q.question_text)));
  const lastIds2 = new Set(round2.selected.map((q) => q.id));
  const round3 = selectFreshQuizQuestions({
    pool,
    seenStems: seenAll,
    lastSessionIds: lastIds2,
    count: 3,
    roundSeed: 2,
  });
  assert.equal(round3.selected.length, 3);
  assert.equal(round3.wrappedAround, true);
  assert.ok(round3.selected.every((q) => !lastIds2.has(q.id)));
});

test('validateStudyNoteInput validates fields and normalizes tags', () => {
  const invalidTitle = validateStudyNoteInput({ title: 'A', content: 'Some note' });
  assert.equal(invalidTitle.ok, false);

  const emptyContent = validateStudyNoteInput({ title: 'Good Title', content: '   ' });
  assert.equal(emptyContent.ok, false);

  const valid = validateStudyNoteInput({
    title: '  Postman Tips  ',
    content: 'Use pm.test() and environment variables.',
    progress_tag: 'practicing',
    tags: '#API, Postman, api,   ci/cd , extra1, extra2, extra3, extra4',
    is_pinned: true,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.title, 'Postman Tips');
    assert.equal(valid.data.progress_tag, 'practicing');
    assert.equal(valid.data.is_pinned, true);
    assert.deepEqual(valid.data.tags, ['api', 'postman', 'ci/cd', 'extra1', 'extra2', 'extra3']);
  }
});

test('filterAndSortStudyNotes pins first, filters cleanly, and computes stats', () => {
  const sampleNotes = [
    {
      id: 1,
      user_id: 10,
      title: 'SQL Joins',
      content: 'LEFT JOIN keeps unmatched rows.',
      resource_id: 101,
      skill_id: 1,
      progress_tag: 'needs_review' as const,
      tags: ['sql'],
      is_pinned: false,
      created_at: '2026-12-27T10:00:00Z',
      updated_at: '2026-12-27T12:00:00Z',
    },
    {
      id: 2,
      user_id: 10,
      title: 'Postman Newman',
      content: 'Run collections in CI pipelines.',
      resource_id: 102,
      skill_id: 2,
      progress_tag: 'completed' as const,
      tags: ['postman', 'ci'],
      is_pinned: true,
      created_at: '2026-12-27T09:00:00Z',
      updated_at: '2026-12-27T09:00:00Z',
    },
  ];

  const sorted = filterAndSortStudyNotes(sampleNotes, {});
  assert.equal(sorted[0].id, 2); // pinned first even if older

  const filtered = filterAndSortStudyNotes(sampleNotes, { search: 'left join', progressTag: 'needs_review' });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 1);

  const stats = computeStudyNotesStats(sampleNotes);
  assert.equal(stats.total_notes, 2);
  assert.equal(stats.pinned_count, 1);
  assert.equal(stats.needs_review_count, 1);
  assert.equal(stats.completed_count, 1);
  assert.equal(stats.linked_resources_count, 2);
});

test('buildPersonalizedRoadmapPlan differentiates students and orders foundational missing skills first', () => {
  const baseSkills = (scores: Record<string, number | null>) => [
    {
      skill_id: 1,
      skill_name: 'SQL Queries',
      category_name: 'Database',
      skill_type: 'technical',
      target_competency_level: 'basic',
      student_score_pct: scores.sql ?? null,
      industry_target_pct: 75,
      industry_weight: 18,
      gap_value: scores.sql != null ? 75 - scores.sql : null,
      assessment_status: classifySkillStatus(scores.sql ?? null),
      priority_score: scores.sql != null ? Math.max(0, 75 - scores.sql) * 1.8 : 11.7,
      explanation: 'SQL check',
    },
    {
      skill_id: 2,
      skill_name: 'Selenium WebDriver',
      category_name: 'Automation',
      skill_type: 'technical',
      target_competency_level: 'advanced',
      student_score_pct: scores.selenium ?? null,
      industry_target_pct: 80,
      industry_weight: 22,
      gap_value: scores.selenium != null ? 80 - scores.selenium : null,
      assessment_status: classifySkillStatus(scores.selenium ?? null),
      priority_score: scores.selenium != null ? Math.max(0, 80 - scores.selenium) * 2.2 : 14.3,
      explanation: 'Selenium check',
    },
    {
      skill_id: 3,
      skill_name: 'Test Case Design',
      category_name: 'Manual Testing',
      skill_type: 'technical',
      target_competency_level: 'basic',
      student_score_pct: scores.manual ?? null,
      industry_target_pct: 85,
      industry_weight: 20,
      gap_value: scores.manual != null ? 85 - scores.manual : null,
      assessment_status: classifySkillStatus(scores.manual ?? null),
      priority_score: scores.manual != null ? Math.max(0, 85 - scores.manual) * 2.0 : 13.0,
      explanation: 'Manual check',
    },
    {
      skill_id: 4,
      skill_name: 'CI/CD Basics',
      category_name: 'DevOps',
      skill_type: 'technical',
      target_competency_level: 'basic',
      student_score_pct: scores.cicd ?? null,
      industry_target_pct: 60,
      industry_weight: 10,
      gap_value: scores.cicd != null ? 60 - scores.cicd : null,
      assessment_status: classifySkillStatus(scores.cicd ?? null),
      priority_score: scores.cicd != null ? Math.max(0, 60 - scores.cicd) : 6.5,
      explanation: 'CI/CD check',
    },
  ];

  const planA = buildPersonalizedRoadmapPlan({
    careerRoleTitle: 'Data Analyst',
    skills: baseSkills({ sql: 20, selenium: 85, manual: 50, cicd: null }),
  });

  const planB = buildPersonalizedRoadmapPlan({
    careerRoleTitle: 'Software Tester',
    skills: baseSkills({ sql: 90, selenium: 15, manual: 25, cicd: 85 }),
  });

  // Student A starts with missing SQL (Data Analyst rationale); Student B starts with missing foundational Manual Testing before advanced Selenium
  assert.equal(planA[0].skill_id, 1);
  assert.equal(planA[0].phase_order, 1);
  assert.equal(planA[0].phase_label, 'Critical Foundations');
  assert.equal(planA[0].current_competency, 'needs_improvement');
  assert.ok(planA[0].why_important.includes('Data Analyst'));
  assert.ok(!planA[0].why_important.toLowerCase().includes('qa workflow'));
  assert.equal(planA[1].phase_label, 'Core Skill Development');
  assert.equal(planA[2].phase_label, 'Coverage Expansion');
  assert.equal(planA[3].phase_label, 'Mastery & Polish');

  assert.equal(planB[0].skill_id, 3); // basic <40% needs_improvement before advanced <40%
  assert.equal(planB[1].skill_id, 2); // advanced <40% second
  assert.ok(planB[0].why_important.includes('Software Tester'));
  assert.equal(planB[0].practical_tasks.length, 3);
  assert.ok(planB[0].learning_activities.length >= 3);
  assert.equal(determineLearningLevelLabel(null), 'Assessment Needed');
});

test('computeRoadmapSummaryStats computes uniform completion percentage and continue activity ID', () => {
  const stats = computeRoadmapSummaryStats([
    { id: 101, progress_status: 'completed', progress_pct: 100 },
    { id: 102, progress_status: 'in_progress', progress_pct: 50 },
    { id: 103, progress_status: 'not_started', progress_pct: 0 },
    { id: 104, progress_status: 'not_started', progress_pct: 0 },
  ]);

  assert.equal(stats.total_skills, 4);
  assert.equal(stats.completed_skills, 1);
  assert.equal(stats.in_progress_skills, 1);
  assert.equal(stats.remaining_skills, 2);
  assert.equal(stats.overall_progress_pct, 37.5);
  assert.equal(stats.continue_activity_id, 102);

  const empty = computeRoadmapSummaryStats([]);
  assert.equal(empty.overall_progress_pct, 0);
  assert.equal(empty.continue_activity_id, null);
});
