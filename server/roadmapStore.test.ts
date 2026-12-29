import test from 'node:test';
import assert from 'node:assert/strict';
import { CareerMateStore, hashPassword } from './store.ts';
import { seedStore } from './seed.ts';

function createFreshSeededStore() {
  const s = new CareerMateStore();
  seedStore(s);
  return s;
}

function addStudentWithRole(s: CareerMateStore, name: string, email: string, roleId: number) {
  const user = {
    id: s.nextId(),
    full_name: name,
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
    degree_program: 'BSc IT',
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

function submitTargetedAttempt(
  s: CareerMateStore,
  userId: number,
  roleId: number,
  missSkills: Set<string>,
) {
  const qs = s.questions.filter((q) => q.career_role_id === roleId && q.is_active);
  const attempt = {
    id: s.nextId(),
    user_id: userId,
    career_role_id: roleId,
    category_id: null,
    status: 'in_progress' as const,
    started_at: new Date(Date.now() - 120_000).toISOString(),
    submitted_at: null,
    duration_seconds: 120,
    total_questions: qs.length,
    answered_count: qs.length,
    question_ids: qs.map((q) => q.id),
  };
  s.attempts.push(attempt);

  for (const q of qs) {
    const opts = s.options.filter((o) => o.question_id === q.id);
    const skillName = s.skills.find((sk) => sk.id === q.skill_id)?.name ?? '';
    const chosen = missSkills.has(skillName)
      ? opts.find((o) => !o.is_correct) ?? opts[0]
      : opts.find((o) => o.is_correct) ?? opts[0];
    s.answers.push({
      attempt_id: attempt.id,
      question_id: q.id,
      selected_option_id: chosen.id,
      time_spent_seconds: 10,
    });
  }
  return s.gradeAndFinalizeAttempt(attempt);
}

test('unassessed student receives null roadmap instead of fake placeholder stages', () => {
  const s = createFreshSeededStore();
  const roleId = s.getActiveQaRole().id;
  const freshUser = addStudentWithRole(s, 'New Student', 'fresh@uni.test', roleId);

  assert.equal(s.getActiveRoadmapForRole(freshUser.id, roleId), null);
  assert.equal(s.generateOrRefreshRoadmap(freshUser.id, roleId), null);

  const emptyDto = s.serializeEmptyRoadmap(freshUser.id, roleId);
  assert.equal(emptyDto.has_assessment_evidence, false);
  assert.equal(emptyDto.activities.length, 0);
  assert.equal(emptyDto.total_skills, 0);
});

test('two students with different weak/missing skills receive distinct personalized roadmaps', () => {
  const s = createFreshSeededStore();
  const roleId = s.getActiveQaRole().id;

  const studentA = addStudentWithRole(s, 'Student A', 'a@uni.test', roleId);
  const studentB = addStudentWithRole(s, 'Student B', 'b@uni.test', roleId);

  submitTargetedAttempt(s, studentA.id, roleId, new Set(['SQL Queries']));
  submitTargetedAttempt(s, studentB.id, roleId, new Set(['Test Case Design', 'Selenium WebDriver']));

  const rmA = s.generateOrRefreshRoadmap(studentA.id, roleId)!;
  const rmB = s.generateOrRefreshRoadmap(studentB.id, roleId)!;

  const dtoA = s.serializeRoadmap(rmA, studentA.id);
  const dtoB = s.serializeRoadmap(rmB, studentB.id);

  assert.equal(dtoA.activities[0].skill_name, 'SQL Queries');
  assert.equal(dtoA.activities[0].phase_label, 'Critical Foundations');

  assert.equal(dtoB.activities[0].skill_name, 'Selenium WebDriver' === dtoB.activities[0].skill_name ? 'Selenium WebDriver' : 'Test Case Design');
  assert.notEqual(dtoA.activities[0].skill_name, dtoB.activities[0].skill_name);
});

test('in-place refresh prevents duplicates and preserves completed, in_progress, tasks, notes, and timestamps', () => {
  const s = createFreshSeededStore();
  const roleId = s.getActiveQaRole().id;
  const student = addStudentWithRole(s, 'Refresh Student', 'r@uni.test', roleId);

  submitTargetedAttempt(s, student.id, roleId, new Set(['SQL Queries', 'REST API Testing']));
  const rm1 = s.generateOrRefreshRoadmap(student.id, roleId)!;
  const acts1 = s.roadmapActivities.filter((a) => a.roadmap_id === rm1.id);
  const sqlAct = acts1.find((a) => s.skills.find((sk) => sk.id === a.skill_id)?.name === 'SQL Queries')!;
  const apiAct = acts1.find((a) => s.skills.find((sk) => sk.id === a.skill_id)?.name === 'REST API Testing')!;

  const xpBefore = s.getProfile(student.id)!.xp_total;
  s.updateActivityProgress(student.id, sqlAct.id, 'completed', 100, 'Finished joins practice.');
  const xpAfterFirstComplete = s.getProfile(student.id)!.xp_total;
  assert.equal(xpAfterFirstComplete, xpBefore + sqlAct.xp_reward);

  // Re-toggling completed -> in_progress -> completed must NOT award XP twice
  s.updateActivityProgress(student.id, sqlAct.id, 'in_progress', 80, 'Double checking HAVING.');
  s.updateActivityProgress(student.id, sqlAct.id, 'completed', 100, 'Verified again.');
  assert.equal(s.getProfile(student.id)!.xp_total, xpAfterFirstComplete);

  // Save partial task progress + notes on REST API Testing
  s.updateActivityProgress(
    student.id,
    apiAct.id,
    'in_progress',
    65,
    'Reviewed status codes 401/403/404.',
    [apiAct.practical_tasks[0].id],
  );

  // Retake assessment and refresh roadmap
  submitTargetedAttempt(s, student.id, roleId, new Set(['Cypress']));
  const rm2 = s.generateOrRefreshRoadmap(student.id, roleId)!;

  assert.equal(rm2.id, rm1.id);
  assert.equal(s.roadmaps.filter((rm) => rm.user_id === student.id && rm.career_role_id === roleId).length, 1);

  const sqlAfter = s.serializeRoadmapActivity(sqlAct, student.id);
  const apiAfter = s.serializeRoadmapActivity(apiAct, student.id);
  assert.equal(sqlAfter.progress_status, 'completed');
  assert.equal(sqlAfter.student_notes, 'Verified again.');
  assert.ok(sqlAfter.completed_at !== null);

  assert.equal(apiAfter.progress_status, 'in_progress');
  assert.equal(apiAfter.progress_pct, 65);
  assert.deepEqual(apiAfter.completed_task_ids, [apiAct.practical_tasks[0].id]);
  assert.equal(apiAfter.student_notes, 'Reviewed status codes 401/403/404.');
});

test('cross-user activity progress update is strictly rejected', () => {
  const s = createFreshSeededStore();
  const roleId = s.getActiveQaRole().id;
  const studentA = addStudentWithRole(s, 'Owner A', 'ownera@uni.test', roleId);
  const studentB = addStudentWithRole(s, 'Other B', 'otherb@uni.test', roleId);

  submitTargetedAttempt(s, studentA.id, roleId, new Set(['SQL Queries']));
  const rmA = s.generateOrRefreshRoadmap(studentA.id, roleId)!;
  const actA = s.roadmapActivities.find((a) => a.roadmap_id === rmA.id)!;

  const attemptByB = s.updateActivityProgress(studentB.id, actA.id, 'completed', 100, 'Unauthorized edit');
  assert.equal(attemptByB, null);

  const progA = s.activityProgress.find((p) => p.user_id === studentA.id && p.activity_id === actA.id);
  assert.equal(progA?.progress_status, 'not_started');
});
