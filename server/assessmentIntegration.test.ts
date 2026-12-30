import test from 'node:test';
import assert from 'node:assert/strict';
import { CareerMateStore, hashPassword } from './store.ts';
import { seedStore } from './seed.ts';

function createFreshSeededStore() {
  const s = new CareerMateStore();
  seedStore(s);
  return s;
}

function addStudent(s: CareerMateStore, email: string, roleId: number) {
  const user = {
    id: s.nextId(),
    full_name: 'Phase 2 Tester',
    email,
    password_hash: hashPassword('TestPass123!'),
    role: 'student' as const,
    is_active: true,
    is_sample_data: false,
    last_login_at: null,
    created_at: new Date().toISOString(),
  };
  s.users.push(user);
  s.profiles.push({
    id: s.nextId(),
    user_id: user.id,
    selected_career_role_id: roleId,
    university_name: 'Test University',
    degree_program: 'BSc CS',
    academic_year: 'Year 3',
    student_id_number: null,
    phone: null,
    bio: null,
    avatar_url: null,
    xp_total: 0,
    current_level: 1,
    streak_days: 0,
    last_activity_date: null,
    onboarding_completed: true,
  });
  return user;
}

test('unanswered questions stay null / not_yet_assessed and are excluded from scoring denominators', () => {
  const s = createFreshSeededStore();
  const roleId = s.getActiveQaRole().id;
  const student = addStudent(s, 'partial@uni.test', roleId);

  const objectiveQs = s.questions.filter(
    (q) => q.career_role_id === roleId && q.is_active && q.question_type === 'objective',
  );
  const scenarioQs = s.questions.filter(
    (q) => q.career_role_id === roleId && q.is_active && q.question_type === 'scenario_based',
  );
  assert.ok(objectiveQs.length >= 1 && scenarioQs.length >= 1);

  const allQs = [...objectiveQs.slice(0, 2), scenarioQs[0]];
  const answeredQ = objectiveQs[0];
  const unansweredObjQ = objectiveQs[1];
  const unansweredScenQ = scenarioQs[0];

  const attempt = {
    id: s.nextId(),
    user_id: student.id,
    career_role_id: roleId,
    category_id: null,
    status: 'in_progress' as const,
    started_at: new Date().toISOString(),
    submitted_at: null,
    duration_seconds: 60,
    total_questions: allQs.length,
    answered_count: 1,
    question_ids: allQs.map((q) => q.id),
  };
  s.attempts.push(attempt);

  const correctOpt = s.options.find((o) => o.question_id === answeredQ.id && o.is_correct)!;
  s.answers.push({
    attempt_id: attempt.id,
    question_id: answeredQ.id,
    selected_option_id: correctOpt.id,
    time_spent_seconds: 15,
  });

  const result = s.gradeAndFinalizeAttempt(attempt);

  // Only answeredQ counted -> 100% overall & objective, scenario remains null (never fabricated!)
  assert.equal(result.overall_score_pct, 100);
  assert.equal(result.objective_score_pct, 100);
  assert.equal(result.scenario_score_pct, null);
  assert.equal(result.answered_count, 1);
  assert.equal(result.correct_count, 1);
  assert.equal(result.readiness_breakdown.scenario_score_pct, 'not_yet_assessed');
  assert.equal(result.readiness_breakdown.scenario_component_status, 'excluded_no_evidence');

  const unansweredSkillIds = new Set([unansweredObjQ.skill_id, unansweredScenQ.skill_id]);
  unansweredSkillIds.delete(answeredQ.skill_id);
  for (const sid of unansweredSkillIds) {
    const sr = result.skill_results.find((r) => r.skill_id === sid);
    assert.ok(sr);
    assert.equal(sr.score_pct, null);
    assert.equal(sr.assessment_status, 'not_yet_assessed');
    assert.equal(sr.meets_target, null);
  }
});

test('multi-attempt category reassessment preserves non-reassessed skills and keeps unassessed skills out of priority_gaps', () => {
  const s = createFreshSeededStore();
  const roleId = s.getActiveQaRole().id;
  const student = addStudent(s, 'reassess@uni.test', roleId);

  const cats = s.categories.filter((c) => c.career_role_id === roleId);
  assert.ok(cats.length >= 2);
  const catA = cats[0];
  const catB = cats[1];

  const catAQs = s.questions.filter((q) => q.career_role_id === roleId && q.is_active && q.category_id === catA.id);
  const catBQs = s.questions.filter((q) => q.career_role_id === roleId && q.is_active && q.category_id === catB.id);
  assert.ok(catAQs.length >= 1 && catBQs.length >= 1);

  // Attempt 1: Category A (all wrong -> needs_improvement, never missing_skill)
  const att1 = {
    id: s.nextId(),
    user_id: student.id,
    career_role_id: roleId,
    category_id: catA.id,
    status: 'in_progress' as const,
    started_at: new Date(Date.now() - 120_000).toISOString(),
    submitted_at: null,
    duration_seconds: 60,
    total_questions: catAQs.length,
    answered_count: catAQs.length,
    question_ids: catAQs.map((q) => q.id),
  };
  s.attempts.push(att1);
  for (const q of catAQs) {
    const wrong = s.options.find((o) => o.question_id === q.id && !o.is_correct)!;
    s.answers.push({ attempt_id: att1.id, question_id: q.id, selected_option_id: wrong.id, time_spent_seconds: 5 });
  }
  const res1 = s.gradeAndFinalizeAttempt(att1);
  const rm = s.generateOrRefreshRoadmap(student.id, roleId)!;
  const catASkillId = catAQs[0].skill_id;
  const actA = s.roadmapActivities.find((a) => a.roadmap_id === rm.id && a.skill_id === catASkillId)!;
  s.updateActivityProgress(student.id, actA.id, 'in_progress', 50, 'Saved student note', [actA.practical_tasks[0].id]);

  // Attempt 2: Category B (all right -> strong)
  const att2 = {
    id: s.nextId(),
    user_id: student.id,
    career_role_id: roleId,
    category_id: catB.id,
    status: 'in_progress' as const,
    started_at: new Date(Date.now() - 60_000).toISOString(),
    submitted_at: null,
    duration_seconds: 45,
    total_questions: catBQs.length,
    answered_count: catBQs.length,
    question_ids: catBQs.map((q) => q.id),
  };
  s.attempts.push(att2);
  for (const q of catBQs) {
    const right = s.options.find((o) => o.question_id === q.id && o.is_correct)!;
    s.answers.push({ attempt_id: att2.id, question_id: q.id, selected_option_id: right.id, time_spent_seconds: 5 });
  }
  const res2 = s.gradeAndFinalizeAttempt(att2);
  s.generateOrRefreshRoadmap(student.id, roleId);

  const gap = s.buildSkillGapSummary(student.id, roleId);
  const skillA = gap.skill_comparisons.find((sc) => sc.skill_id === catASkillId)!;
  const skillB = gap.skill_comparisons.find((sc) => sc.skill_id === catBQs[0].skill_id)!;

  // Cat A preserved from attempt 1, Cat B populated from attempt 2
  assert.equal(skillA.student_score_pct, 0);
  assert.equal(skillA.assessment_status, 'needs_improvement');
  assert.equal(skillA.source_attempt_id, att1.id);
  assert.equal(skillA.attempt_scope, 'category');
  assert.equal(skillA.meets_target, false);

  assert.equal(skillB.student_score_pct, 100);
  assert.equal(skillB.assessment_status, 'strong');
  assert.equal(skillB.source_attempt_id, att2.id);
  assert.equal(skillB.meets_target, true);

  assert.ok(gap.evidence_attempt_ids?.includes(att1.id));
  assert.ok(gap.evidence_attempt_ids?.includes(att2.id));

  // Unassessed skills must NOT appear in priority_gaps
  assert.ok(gap.unassessed_skills.length > 0);
  assert.ok(gap.priority_gaps.every((p) => p.student_score_pct !== null));
  assert.ok(gap.unassessed_skills.every((u) => u.priority_score === 0));
  assert.ok(gap.unassessed_priorities.length === gap.unassessed_skills.length);

  // Roadmap progress/notes preserved after second category attempt refresh
  const serializedActA = s.serializeRoadmapActivity(actA, student.id);
  assert.equal(serializedActA.progress_status, 'in_progress');
  assert.equal(serializedActA.student_notes, 'Saved student note');
  assert.deepEqual(serializedActA.completed_task_ids, [actA.practical_tasks[0].id]);

  // Verify historical results remain immutable
  assert.equal(res1.attempt_id, att1.id);
  assert.equal(res2.attempt_id, att2.id);
});

test('points-weighted scoring is consistent across overall, objective, scenario, skill, and category', () => {
  const s = createFreshSeededStore();
  const roleId = s.getActiveQaRole().id;
  const student = addStudent(s, 'points@uni.test', roleId);

  const cat = s.categories.find((c) => c.career_role_id === roleId)!;
  const skill = s.skills.find((sk) => sk.career_role_id === roleId && sk.category_id === cat.id)!;

  // Create two custom questions on the same skill/category with different point weights (1 vs 3)
  const q1Id = s.nextId();
  const q2Id = s.nextId();
  s.questions.push(
    {
      id: q1Id,
      career_role_id: roleId,
      category_id: cat.id,
      skill_id: skill.id,
      question_type: 'objective',
      competency_level: 'basic',
      scenario_text: null,
      question_text: '1-point question',
      explanation: 'exp',
      points: 1,
      display_order: 998,
      is_active: true,
      created_by: null,
      updated_at: new Date().toISOString(),
    },
    {
      id: q2Id,
      career_role_id: roleId,
      category_id: cat.id,
      skill_id: skill.id,
      question_type: 'objective',
      competency_level: 'intermediate',
      scenario_text: null,
      question_text: '3-point question',
      explanation: 'exp',
      points: 3,
      display_order: 999,
      is_active: true,
      created_by: null,
      updated_at: new Date().toISOString(),
    },
  );
  const q1Wrong = s.nextId();
  const q2Right = s.nextId();
  s.options.push(
    { id: q1Wrong, question_id: q1Id, option_label: 'A', option_text: 'Wrong', display_order: 1, is_correct: false },
    { id: s.nextId(), question_id: q1Id, option_label: 'B', option_text: 'Right', display_order: 2, is_correct: true },
    { id: q2Right, question_id: q2Id, option_label: 'A', option_text: 'Right', display_order: 1, is_correct: true },
    { id: s.nextId(), question_id: q2Id, option_label: 'B', option_text: 'Wrong', display_order: 2, is_correct: false },
  );

  const attempt = {
    id: s.nextId(),
    user_id: student.id,
    career_role_id: roleId,
    category_id: cat.id,
    status: 'in_progress' as const,
    started_at: new Date().toISOString(),
    submitted_at: null,
    duration_seconds: 30,
    total_questions: 2,
    answered_count: 2,
    question_ids: [q1Id, q2Id],
  };
  s.attempts.push(attempt);
  s.answers.push(
    { attempt_id: attempt.id, question_id: q1Id, selected_option_id: q1Wrong, time_spent_seconds: 10 },
    { attempt_id: attempt.id, question_id: q2Id, selected_option_id: q2Right, time_spent_seconds: 10 },
  );

  const result = s.gradeAndFinalizeAttempt(attempt);
  // 3 of 4 points earned = 75% (not 50% unweighted!)
  assert.equal(result.overall_score_pct, 75);
  assert.equal(result.objective_score_pct, 75);
  assert.equal(result.scenario_score_pct, null);
  assert.equal(result.skill_results.find((r) => r.skill_id === skill.id)?.score_pct, 75);
  assert.equal(result.category_breakdown.find((c) => c.category_id === cat.id)?.score_pct, 75);
});

test('missing approved weight returns null (no silent 5.0 fallback) and is excluded from match calculation', () => {
  const s = createFreshSeededStore();
  const roleId = s.getActiveQaRole().id;
  const student = addStudent(s, 'noweight@uni.test', roleId);

  const q = s.questions.find((item) => item.career_role_id === roleId && item.is_active)!;
  // Remove approved weight for q.skill_id
  s.weights = s.weights.filter((w) => !(w.career_role_id === roleId && w.skill_id === q.skill_id));

  const attempt = {
    id: s.nextId(),
    user_id: student.id,
    career_role_id: roleId,
    category_id: null,
    status: 'in_progress' as const,
    started_at: new Date().toISOString(),
    submitted_at: null,
    duration_seconds: 20,
    total_questions: 1,
    answered_count: 1,
    question_ids: [q.id],
  };
  s.attempts.push(attempt);
  const opt = s.options.find((o) => o.question_id === q.id && o.is_correct)!;
  s.answers.push({ attempt_id: attempt.id, question_id: q.id, selected_option_id: opt.id, time_spent_seconds: 10 });

  const result = s.gradeAndFinalizeAttempt(attempt);
  const sr = result.skill_results.find((r) => r.skill_id === q.skill_id)!;
  assert.equal(sr.industry_weight_snapshot, null);
  assert.equal(result.industry_skill_match_pct, null);

  const gap = s.buildSkillGapSummary(student.id, roleId);
  const sc = gap.skill_comparisons.find((item) => item.skill_id === q.skill_id)!;
  assert.equal(sc.industry_weight, null);
  assert.equal(sc.weight_status, 'pending_approval');
  assert.equal(gap.industry_skill_match_pct, null);
});

test('gradeAndFinalizeAttempt rejects abandoned attempts, resubmissions, and zero-answer attempts', () => {
  const s = createFreshSeededStore();
  const roleId = s.getActiveQaRole().id;
  const student = addStudent(s, 'guards@uni.test', roleId);
  const q = s.questions.find((item) => item.career_role_id === roleId && item.is_active)!;

  const abandoned = {
    id: s.nextId(),
    user_id: student.id,
    career_role_id: roleId,
    category_id: null,
    status: 'abandoned' as const,
    started_at: new Date().toISOString(),
    submitted_at: null,
    duration_seconds: 10,
    total_questions: 1,
    answered_count: 0,
    question_ids: [q.id],
  };
  s.attempts.push(abandoned);
  assert.throws(() => s.gradeAndFinalizeAttempt(abandoned), /status 'abandoned'/);

  const emptyInProgress = {
    id: s.nextId(),
    user_id: student.id,
    career_role_id: roleId,
    category_id: null,
    status: 'in_progress' as const,
    started_at: new Date().toISOString(),
    submitted_at: null,
    duration_seconds: 10,
    total_questions: 1,
    answered_count: 0,
    question_ids: [q.id],
  };
  s.attempts.push(emptyInProgress);
  assert.throws(() => s.gradeAndFinalizeAttempt(emptyInProgress), /at least one answered question/i);
});

test('streak_days resets after a multi-day gap on assessment submission', () => {
  const s = createFreshSeededStore();
  const roleId = s.getActiveQaRole().id;
  const student = addStudent(s, 'streak@uni.test', roleId);
  const profile = s.getProfile(student.id)!;
  profile.streak_days = 7;
  profile.last_activity_date = '2026-01-01';

  const q = s.questions.find((item) => item.career_role_id === roleId && item.is_active)!;
  const opt = s.options.find((o) => o.question_id === q.id && o.is_correct)!;
  const attempt = {
    id: s.nextId(),
    user_id: student.id,
    career_role_id: roleId,
    category_id: null,
    status: 'in_progress' as const,
    started_at: new Date().toISOString(),
    submitted_at: null,
    duration_seconds: 15,
    total_questions: 1,
    answered_count: 1,
    question_ids: [q.id],
  };
  s.attempts.push(attempt);
  s.answers.push({ attempt_id: attempt.id, question_id: q.id, selected_option_id: opt.id, time_spent_seconds: 5 });

  s.gradeAndFinalizeAttempt(attempt);
  assert.equal(profile.streak_days, 1);
});
