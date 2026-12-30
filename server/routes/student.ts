import { Router } from 'express';
import { AuthRequest, isValidHttpUrl, requireAuth } from '../middleware.ts';
import { round2, validateStudyNoteInput } from '../domain.ts';
import { hashPassword, signToken, store, verifyPassword, verifyToken } from '../store.ts';
import { GeminiQuizError, generateResourceQuizWithGemini } from '../gemini.ts';
import { normalizeQuestionStem, validateGeneratedQuizQuestions } from '../resourceQuizzes.ts';
import {
  deleteStudyNoteRow,
  persistActivityProgress,
  persistAssessmentAttempt,
  persistAssessmentSubmissionAndRoadmap,
  persistQuizState,
  persistResourceState,
  persistRoadmapForUserRole,
  persistStudyNote,
  persistUserBundle,
} from '../dbPersistence.ts';
import { getAdminAuth } from '../../src/lib/firebase-admin.ts';

export const publicAndStudentRouter = Router();

// ===== Health =====
publicAndStudentRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', app: 'CareerMate' });
});

// ===== Auth =====
publicAndStudentRouter.post('/auth/register', async (req, res, next) => {
  try {
    const fullName = String(req.body?.full_name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const confirmPassword = String(req.body?.confirm_password ?? '');

    if (fullName.length < 2) {
      res.status(422).json({ detail: 'Full name must contain at least 2 characters.' });
      return;
    }
    if (!email.includes('@')) {
      res.status(422).json({ detail: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(422).json({ detail: 'Password must be at least 8 characters long.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(422).json({ detail: 'Passwords do not match.' });
      return;
    }
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ detail: 'An account with this email already exists.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const user = {
      id: store.nextId(),
      full_name: fullName,
      email,
      password_hash: hashPassword(password),
      firebase_uid: null,
      role: 'student' as const,
      is_active: true,
      is_sample_data: false,
      last_login_at: nowIso,
      created_at: nowIso,
    };
    store.users.push(user);
    const qaRole = store.getActiveQaRole();
    store.profiles.push({
      id: store.nextId(),
      user_id: user.id,
      selected_career_role_id: qaRole.id,
      university_name: null,
      degree_program: null,
      academic_year: null,
      student_id_number: null,
      phone: null,
      bio: null,
      avatar_url: null,
      xp_total: 0,
      current_level: 1,
      streak_days: 1,
      last_activity_date: nowIso.slice(0, 10),
      onboarding_completed: false,
    });
    store.preferences.push({
      user_id: user.id,
      theme_mode: 'light',
      email_notifications: true,
      assessment_reminders: true,
      roadmap_reminders: true,
    });

    await persistUserBundle(user.id);

    res.status(201).json({
      access_token: signToken({ sub: user.id, role: user.role, type: 'access' }),
      refresh_token: signToken({ sub: user.id, role: user.role, type: 'refresh' }),
      token_type: 'bearer',
      user: store.serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.post('/auth/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ detail: 'Invalid email or password.' });
      return;
    }
    if (!user.is_active) {
      res.status(403).json({ detail: 'Your account has been deactivated by an administrator.' });
      return;
    }
    if (user.role !== 'student') {
      res.status(403).json({ detail: 'Please sign in through the Admin Console login.' });
      return;
    }
    user.last_login_at = new Date().toISOString();
    await persistUserBundle(user.id);
    res.json({
      access_token: signToken({ sub: user.id, role: user.role, type: 'access' }),
      refresh_token: signToken({ sub: user.id, role: user.role, type: 'refresh' }),
      token_type: 'bearer',
      user: store.serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.post('/auth/google', async (req, res, next) => {
  try {
    const idToken = String(req.body?.id_token ?? '').trim();
    if (!idToken) {
      res.status(422).json({ detail: 'Missing Google sign-in token.' });
      return;
    }
    const adminAuth = await getAdminAuth();
    if (!adminAuth) {
      res.status(503).json({
        detail: 'Google Sign-In is not configured on this server. Please use email and password.',
      });
      return;
    }
    let decoded;
    try {
      decoded = await adminAuth.verifyIdToken(idToken);
    } catch {
      res.status(401).json({ detail: 'Invalid or expired Google sign-in token.' });
      return;
    }
    const email = (decoded.email ?? '').trim().toLowerCase();
    if (!email || decoded.email_verified === false) {
      res.status(400).json({ detail: 'A verified Google email address is required.' });
      return;
    }

    const nowIso = new Date().toISOString();
    let user = store.users.find(
      (u) => u.firebase_uid === decoded.uid || u.email.toLowerCase() === email,
    );

    if (user) {
      if (!user.is_active) {
        res.status(403).json({ detail: 'Your account has been deactivated by an administrator.' });
        return;
      }
      if (!user.firebase_uid) {
        user.firebase_uid = decoded.uid;
      }
      user.last_login_at = nowIso;
    } else {
      const fullName =
        (decoded.name && decoded.name.trim().length >= 2 ? decoded.name.trim() : email.split('@')[0]) ||
        'CareerMate Student';
      user = {
        id: store.nextId(),
        full_name: fullName,
        email,
        password_hash: hashPassword(`google:${decoded.uid}:${Date.now()}`),
        firebase_uid: decoded.uid,
        role: 'student',
        is_active: true,
        is_sample_data: false,
        last_login_at: nowIso,
        created_at: nowIso,
      };
      store.users.push(user);
      const qaRole = store.getActiveQaRole();
      store.profiles.push({
        id: store.nextId(),
        user_id: user.id,
        selected_career_role_id: qaRole.id,
        university_name: null,
        degree_program: null,
        academic_year: null,
        student_id_number: null,
        phone: null,
        bio: null,
        avatar_url: decoded.picture ?? null,
        xp_total: 0,
        current_level: 1,
        streak_days: 1,
        last_activity_date: nowIso.slice(0, 10),
        onboarding_completed: false,
      });
      store.preferences.push({
        user_id: user.id,
        theme_mode: 'light',
        email_notifications: true,
        assessment_reminders: true,
        roadmap_reminders: true,
      });
    }

    await persistUserBundle(user.id);

    res.json({
      access_token: signToken({ sub: user.id, role: user.role, type: 'access' }),
      refresh_token: signToken({ sub: user.id, role: user.role, type: 'refresh' }),
      token_type: 'bearer',
      user: store.serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.post('/auth/admin/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.password_hash) || user.role !== 'admin') {
      res.status(401).json({ detail: 'Invalid administrator credentials.' });
      return;
    }
    user.last_login_at = new Date().toISOString();
    await persistUserBundle(user.id);
    res.json({
      access_token: signToken({ sub: user.id, role: user.role, type: 'access' }),
      refresh_token: signToken({ sub: user.id, role: user.role, type: 'refresh' }),
      token_type: 'bearer',
      user: store.serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.post('/auth/refresh', (req, res) => {
  const refresh = String(req.body?.refresh_token ?? '');
  const payload = verifyToken(refresh);
  if (!payload || payload.type !== 'refresh') {
    res.status(401).json({ detail: 'Invalid or expired refresh token.' });
    return;
  }
  const user = store.users.find((u) => u.id === payload.sub);
  if (!user || !user.is_active) {
    res.status(401).json({ detail: 'Account unavailable.' });
    return;
  }
  res.json({
    access_token: signToken({ sub: user.id, role: user.role, type: 'access' }),
    refresh_token: signToken({ sub: user.id, role: user.role, type: 'refresh' }),
    token_type: 'bearer',
    user: store.serializeUser(user),
  });
});

publicAndStudentRouter.post('/auth/logout', (_req, res) => {
  res.json({ message: 'Signed out cleanly.' });
});

publicAndStudentRouter.get('/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json(store.serializeUser(req.user!));
});

publicAndStudentRouter.post('/auth/change-password', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const current = String(req.body?.current_password ?? '');
    const nextPw = String(req.body?.new_password ?? '');
    if (!verifyPassword(current, req.user!.password_hash)) {
      res.status(400).json({ detail: 'Current password is incorrect.' });
      return;
    }
    if (nextPw.length < 8) {
      res.status(422).json({ detail: 'New password must be at least 8 characters.' });
      return;
    }
    req.user!.password_hash = hashPassword(nextPw);
    await persistUserBundle(req.user!.id);
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// ===== Roles =====
publicAndStudentRouter.get('/roles', (req, res) => {
  const includeArchived = String(req.query.include_archived) === 'true';
  const roles = store.careerRoles
    .filter((r) => includeArchived || r.status !== 'archived')
    .sort((a, b) => a.display_order - b.display_order)
    .map((r) => {
      const cats = store.categories
        .filter((c) => c.career_role_id === r.id)
        .sort((a, b) => a.display_order - b.display_order)
        .map((c) => ({
          id: c.id,
          career_role_id: c.career_role_id,
          name: c.name,
          slug: c.slug,
          category_type: c.category_type,
          description: c.description,
          display_order: c.display_order,
          question_count: store.questions.filter((q) => q.category_id === c.id && q.is_active).length,
          skill_count: store.skills.filter((s) => s.category_id === c.id && s.is_active).length,
        }));
      return {
        id: r.id,
        slug: r.slug,
        title: r.title,
        description: r.description,
        status: r.status,
        is_active: r.is_active,
        display_order: r.display_order,
        category_count: cats.length,
        skill_count: store.skills.filter((s) => s.career_role_id === r.id && s.is_active).length,
        categories: cats,
      };
    });
  res.json(roles);
});

publicAndStudentRouter.get('/roles/:roleId/skills', (req, res) => {
  const roleId = Number(req.params.roleId);
  const role = store.careerRoles.find((r) => r.id === roleId);
  if (!role) {
    res.status(404).json({ detail: 'Career role not found.' });
    return;
  }
  const skills = store.skills
    .filter((s) => s.career_role_id === roleId && s.is_active)
    .map((s) => ({
      id: s.id,
      career_role_id: s.career_role_id,
      category_id: s.category_id,
      category_name: store.categories.find((c) => c.id === s.category_id)?.name ?? '',
      name: s.name,
      normalized_name: s.normalized_name,
      skill_type: s.skill_type,
      description: s.description,
      target_competency_level: s.target_competency_level,
      target_score_pct: s.target_score_pct,
      is_active: s.is_active,
      synonyms: store.synonyms.filter((syn) => syn.skill_id === s.id),
    }));
  res.json(skills);
});

// ===== Student Portal =====
publicAndStudentRouter.get('/student/dashboard', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  const profile = store.getProfile(user.id);
  const roleId = profile?.selected_career_role_id ?? store.getActiveQaRole().id;
  const gap = store.buildSkillGapSummary(user.id, roleId);

  const roadmap = store.getActiveRoadmapForRole(user.id, roleId);
  const serializedRoadmap = roadmap
    ? store.serializeRoadmap(roadmap, user.id)
    : store.serializeEmptyRoadmap(user.id, roleId);

  const userResults = [...store.results]
    .filter((r) => r.user_id === user.id && r.career_role_id === roleId)
    .sort((a, b) => b.evaluated_at.localeCompare(a.evaluated_at) || b.id - a.id);

  const completedActivities = serializedRoadmap.activities.filter(
    (a) => a.progress_status === 'completed',
  ).length;
  const assessedSkillsCount = gap.skill_comparisons.filter(
    (s) => s.student_score_pct !== null,
  ).length;
  const coveragePct =
    gap.skill_comparisons.length > 0
      ? round2((assessedSkillsCount / gap.skill_comparisons.length) * 100)
      : 0;

  const xpTotal = profile?.xp_total ?? 0;
  const currentLevel = profile?.current_level ?? 1;
  const xpToNext = Math.max(0, currentLevel * 300 - xpTotal);

  const recentActivities: Array<{ title: string; date: string; kind: string }> = [];
  if (userResults[0]) {
    recentActivities.push({
      title: `Completed ${gap.career_role_title} Assessment (${userResults[0].overall_score_pct}%)`,
      date: userResults[0].evaluated_at,
      kind: 'assessment',
    });
  }
  for (const act of serializedRoadmap.activities) {
    if (act.completed_at) {
      recentActivities.push({
        title: `Completed "${act.title}" (+${act.xp_reward} XP)`,
        date: act.completed_at,
        kind: 'learning',
      });
    }
  }
  const recentQuizzes = [...store.resourceQuizAttempts]
    .filter((a) => a.user_id === user.id)
    .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
    .slice(0, 3);
  for (const qa of recentQuizzes) {
    recentActivities.push({
      title: `Resource Quiz: "${qa.resource_title}" — ${qa.score_pct}% (+${qa.xp_awarded} XP)`,
      date: qa.submitted_at,
      kind: 'quiz',
    });
  }
  recentActivities.sort((a, b) => b.date.localeCompare(a.date));

  const topGap = gap.priority_gaps[0];
  const recommendedNextFocus = topGap
    ? `Prioritize ${topGap.skill_name} (${topGap.assessment_status.replace(/_/g, ' ')}) to lift your ${gap.career_role_title} readiness score.`
    : `Complete a full ${gap.career_role_title} assessment to unlock personalised priorities.`;

  res.json({
    student_name: user.full_name,
    selected_career_role_id: roleId,
    selected_career_role_title: gap.career_role_title,
    xp_total: xpTotal,
    current_level: currentLevel,
    xp_to_next_level: xpToNext,
    streak_days: profile?.streak_days ?? 0,
    badges: serializedRoadmap.badges,
    industry_skill_match_pct: gap.industry_skill_match_pct,
    career_readiness_score: gap.career_readiness_score,
    readiness_breakdown: gap.readiness_breakdown,
    learning_progress_pct: serializedRoadmap.overall_progress_pct,
    completed_activities_count: completedActivities,
    total_activities_count: serializedRoadmap.activities.length,
    completed_assessments_count: userResults.length,
    latest_assessment_date: userResults[0]?.evaluated_at ?? null,
    overall_skill_coverage_pct: coveragePct,
    category_overview: gap.category_comparisons,
    strongest_skills: [...gap.strengths]
      .sort((a, b) => (b.student_score_pct ?? 0) - (a.student_score_pct ?? 0))
      .slice(0, 4),
    skills_needing_improvement: gap.priority_gaps.slice(0, 4),
    unassessed_priorities: gap.unassessed_priorities.slice(0, 4),
    recommended_next_focus: recommendedNextFocus,
    roadmap_preview: serializedRoadmap.activities.slice(0, 3),
    recent_activities: recentActivities.slice(0, 5),
    recent_assessments: userResults.slice(0, 4).map((r) => ({
      attempt_id: r.attempt_id,
      title: `${store.careerRoles.find((cr) => cr.id === r.career_role_id)?.title ?? 'QA Engineer'} Assessment`,
      date: r.evaluated_at,
      overall_score_pct: r.overall_score_pct,
      industry_skill_match_pct: r.industry_skill_match_pct,
      attempt_scope: store.attempts.find((a) => a.id === r.attempt_id)?.category_id
        ? 'category'
        : 'full',
    })),
    is_sample_user: user.is_sample_data,
  });
});

publicAndStudentRouter.put('/student/profile', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = req.user!;
    const profile = store.getProfile(user.id);
    const body = req.body ?? {};
    if (typeof body.full_name === 'string' && body.full_name.trim().length >= 2) {
      user.full_name = body.full_name.trim();
    }
    if (profile) {
      if (body.university_name !== undefined) profile.university_name = body.university_name || null;
      if (body.degree_program !== undefined) profile.degree_program = body.degree_program || null;
      if (body.academic_year !== undefined) profile.academic_year = body.academic_year || null;
      if (body.student_id_number !== undefined) profile.student_id_number = body.student_id_number || null;
      if (body.phone !== undefined) profile.phone = body.phone || null;
      if (body.bio !== undefined) profile.bio = body.bio || null;
      if (body.avatar_url !== undefined) {
        if (body.avatar_url && !isValidHttpUrl(body.avatar_url)) {
          res.status(422).json({ detail: 'Avatar URL must be a valid http(s) URL.' });
          return;
        }
        profile.avatar_url = body.avatar_url || null;
      }
      if (typeof body.selected_career_role_id === 'number') {
        const targetRole = store.careerRoles.find((r) => r.id === body.selected_career_role_id);
        if (targetRole && targetRole.is_active) {
          profile.selected_career_role_id = targetRole.id;
        }
      }
      if (typeof body.onboarding_completed === 'boolean') {
        profile.onboarding_completed = body.onboarding_completed;
      }
    }
    await persistUserBundle(user.id);
    res.json(store.serializeUser(user));
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.put('/student/preferences', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const pref = store.getPreferences(req.user!.id);
    const body = req.body ?? {};
    if (['light', 'dark', 'system'].includes(body.theme_mode)) {
      pref.theme_mode = body.theme_mode;
    }
    if (typeof body.email_notifications === 'boolean') pref.email_notifications = body.email_notifications;
    if (typeof body.assessment_reminders === 'boolean') pref.assessment_reminders = body.assessment_reminders;
    if (typeof body.roadmap_reminders === 'boolean') pref.roadmap_reminders = body.roadmap_reminders;
    await persistUserBundle(req.user!.id);
    res.json({
      theme_mode: pref.theme_mode,
      email_notifications: pref.email_notifications,
      assessment_reminders: pref.assessment_reminders,
      roadmap_reminders: pref.roadmap_reminders,
    });
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.post('/student/career-role', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const roleId = Number(req.body?.career_role_id);
    const role = store.careerRoles.find((r) => r.id === roleId);
    if (!role) {
      res.status(404).json({ detail: 'Career role not found.' });
      return;
    }
    if (!role.is_active || role.status !== 'active') {
      res.status(400).json({ detail: 'This career role is planned for a future release and is not yet active.' });
      return;
    }
    const profile = store.getProfile(req.user!.id);
    if (profile) profile.selected_career_role_id = role.id;
    await persistUserBundle(req.user!.id);
    res.json(store.serializeUser(req.user!));
  } catch (err) {
    next(err);
  }
});

// ===== Assessments =====
function serializePublicQuestion(q: (typeof store.questions)[number]) {
  const cat = store.categories.find((c) => c.id === q.category_id);
  const skill = store.skills.find((s) => s.id === q.skill_id);
  const opts = store.options
    .filter((o) => o.question_id === q.id)
    .sort((a, b) => a.display_order - b.display_order)
    .map((o) => ({
      id: o.id,
      option_label: o.option_label,
      option_text: o.option_text,
      display_order: o.display_order,
    }));
  return {
    id: q.id,
    career_role_id: q.career_role_id,
    category_id: q.category_id,
    category_name: cat?.name ?? 'General',
    skill_id: q.skill_id,
    skill_name: skill?.name ?? 'General',
    question_type: q.question_type,
    competency_level: q.competency_level,
    scenario_text: q.scenario_text,
    question_text: q.question_text,
    points: q.points,
    display_order: q.display_order,
    options: opts,
  };
}

function serializeAttemptSession(attempt: (typeof store.attempts)[number]) {
  const role = store.careerRoles.find((r) => r.id === attempt.career_role_id);
  const cat = attempt.category_id
    ? store.categories.find((c) => c.id === attempt.category_id)
    : null;
  const qs = attempt.question_ids
    .map((id) => store.questions.find((q) => q.id === id))
    .filter((q): q is (typeof store.questions)[number] => Boolean(q))
    .map(serializePublicQuestion);
  const ansMap: Record<
    string,
    { question_id: number; selected_option_id: number | null; time_spent_seconds: number | null }
  > = {};
  for (const a of store.answers) {
    if (a.attempt_id === attempt.id) {
      ansMap[String(a.question_id)] = {
        question_id: a.question_id,
        selected_option_id: a.selected_option_id,
        time_spent_seconds: a.time_spent_seconds,
      };
    }
  }
  return {
    id: attempt.id,
    career_role_id: attempt.career_role_id,
    career_role_title: role?.title ?? 'QA Engineer',
    category_id: attempt.category_id,
    category_name: cat?.name ?? null,
    status: attempt.status,
    started_at: attempt.started_at,
    submitted_at: attempt.submitted_at,
    duration_seconds: attempt.duration_seconds,
    total_questions: qs.length,
    answered_count: Object.values(ansMap).filter((a) => a.selected_option_id !== null).length,
    questions: qs,
    answers: ansMap,
  };
}

publicAndStudentRouter.get('/assessments/overview', requireAuth, (req: AuthRequest, res) => {
  const profile = store.getProfile(req.user!.id);
  const roleId = profile?.selected_career_role_id ?? store.getActiveQaRole().id;
  const role = store.careerRoles.find((r) => r.id === roleId) ?? store.getActiveQaRole();
  const activeQuestions = store.questions.filter((q) => q.career_role_id === role.id && q.is_active);
  const cats = store.categories
    .filter((c) => c.career_role_id === role.id)
    .sort((a, b) => a.display_order - b.display_order)
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      question_count: activeQuestions.filter((q) => q.category_id === c.id).length,
    }));
  const inProgress = store.attempts.find(
    (a) => a.user_id === req.user!.id && a.career_role_id === role.id && a.status === 'in_progress',
  );

  res.json({
    career_role_id: role.id,
    career_role_title: role.title,
    total_questions: activeQuestions.length,
    objective_count: activeQuestions.filter((q) => q.question_type === 'objective').length,
    scenario_count: activeQuestions.filter((q) => q.question_type === 'scenario_based').length,
    category_count: cats.length,
    categories: cats,
    in_progress_attempt_id: inProgress?.id ?? null,
    sample_content_notice:
      'Starter QA questions include objective and scenario-based prompts aligned with the 7 seeded competency areas.',
    competency_disclaimer:
      'Scores reflect demonstrated performance in your completed assessments only. Unanswered questions and unassessed skills remain Not Yet Assessed.',
  });
});

publicAndStudentRouter.post('/assessments/attempts', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const profile = store.getProfile(req.user!.id);
    const roleId = Number(req.body?.career_role_id) || profile?.selected_career_role_id || store.getActiveQaRole().id;
    const role = store.careerRoles.find((r) => r.id === roleId);
    if (!role || !role.is_active) {
      res.status(404).json({ detail: 'Active career role not found.' });
      return;
    }

    const rawCategoryId = req.body?.category_id;
    const categoryId = rawCategoryId !== undefined && rawCategoryId !== null && rawCategoryId !== ''
      ? Number(rawCategoryId)
      : null;

    if (categoryId !== null) {
      if (!Number.isInteger(categoryId) || categoryId <= 0) {
        res.status(422).json({ detail: 'Invalid category_id.' });
        return;
      }
      const category = store.categories.find(
        (c) => c.id === categoryId && c.career_role_id === roleId,
      );
      if (!category) {
        res.status(404).json({ detail: 'Competency category not found for the selected role.' });
        return;
      }
    }

    const qs = store.questions
      .filter(
        (q) =>
          q.career_role_id === roleId &&
          q.is_active &&
          (categoryId === null || q.category_id === categoryId),
      )
      .sort((a, b) => a.display_order - b.display_order);

    if (qs.length === 0) {
      res.status(400).json({ detail: 'No active assessment questions available for the selected scope.' });
      return;
    }

    const attempt = {
      id: store.nextId(),
      user_id: req.user!.id,
      career_role_id: roleId,
      category_id: categoryId,
      status: 'in_progress' as const,
      started_at: new Date().toISOString(),
      submitted_at: null,
      duration_seconds: null,
      total_questions: qs.length,
      answered_count: 0,
      question_ids: qs.map((q) => q.id),
    };
    store.attempts.push(attempt);
    try {
      await persistAssessmentAttempt(attempt.id);
    } catch (err) {
      const idx = store.attempts.findIndex((a) => a.id === attempt.id);
      if (idx !== -1) store.attempts.splice(idx, 1);
      throw err;
    }
    res.status(201).json(serializeAttemptSession(attempt));
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.get('/assessments/attempts/:attemptId', requireAuth, (req: AuthRequest, res) => {
  const attempt = store.attempts.find(
    (a) => a.id === Number(req.params.attemptId) && a.user_id === req.user!.id,
  );
  if (!attempt) {
    res.status(404).json({ detail: 'Assessment attempt not found.' });
    return;
  }
  res.json(serializeAttemptSession(attempt));
});

publicAndStudentRouter.put('/assessments/attempts/:attemptId/answers', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const attempt = store.attempts.find(
      (a) => a.id === Number(req.params.attemptId) && a.user_id === req.user!.id,
    );
    if (!attempt || attempt.status !== 'in_progress') {
      res.status(404).json({ detail: 'Active assessment attempt not found.' });
      return;
    }
    const qId = Number(req.body?.question_id);
    if (!Number.isInteger(qId) || !attempt.question_ids.includes(qId)) {
      res.status(422).json({ detail: 'Question does not belong to this assessment attempt.' });
      return;
    }

    const rawOptId = req.body?.selected_option_id;
    const optId =
      rawOptId !== undefined && rawOptId !== null && rawOptId !== ''
        ? Number(rawOptId)
        : null;
    if (optId !== null) {
      if (!Number.isInteger(optId)) {
        res.status(422).json({ detail: 'Invalid selected_option_id.' });
        return;
      }
      const validOpt = store.options.find((o) => o.id === optId && o.question_id === qId);
      if (!validOpt) {
        res.status(422).json({ detail: 'Selected option does not belong to this question.' });
        return;
      }
    }

    const timeSpent =
      typeof req.body?.time_spent_seconds === 'number' && Number.isFinite(req.body.time_spent_seconds)
        ? Math.max(0, Math.round(req.body.time_spent_seconds))
        : null;

    const existing = store.answers.find((a) => a.attempt_id === attempt.id && a.question_id === qId);
    const prevAnswer = existing ? { ...existing } : null;
    const prevAnsweredCount = attempt.answered_count;
    let pushedNew = false;

    if (existing) {
      existing.selected_option_id = optId;
      existing.time_spent_seconds = timeSpent;
    } else {
      store.answers.push({
        attempt_id: attempt.id,
        question_id: qId,
        selected_option_id: optId,
        time_spent_seconds: timeSpent,
      });
      pushedNew = true;
    }
    attempt.answered_count = store.answers.filter(
      (a) => a.attempt_id === attempt.id && a.selected_option_id !== null,
    ).length;

    try {
      await persistAssessmentAttempt(attempt.id);
    } catch (err) {
      if (pushedNew) {
        const idx = store.answers.findIndex((a) => a.attempt_id === attempt.id && a.question_id === qId);
        if (idx !== -1) store.answers.splice(idx, 1);
      } else if (existing && prevAnswer) {
        Object.assign(existing, prevAnswer);
      }
      attempt.answered_count = prevAnsweredCount;
      throw err;
    }
    res.json({ ok: true, answered_count: attempt.answered_count });
  } catch (err) {
    next(err);
  }
});

function formatResultWithScope(r: (typeof store.results)[number]) {
  const attempt = store.attempts.find((a) => a.id === r.attempt_id);
  const cat = attempt?.category_id
    ? store.categories.find((c) => c.id === attempt.category_id)
    : null;
  return {
    ...r,
    career_role_title:
      store.careerRoles.find((cr) => cr.id === r.career_role_id)?.title ?? 'QA Engineer',
    attempt_scope: attempt?.category_id ? 'category' : 'full',
    category_id: attempt?.category_id ?? null,
    category_name: cat?.name ?? null,
  };
}

publicAndStudentRouter.post('/assessments/attempts/:attemptId/submit', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const attempt = store.attempts.find(
      (a) => a.id === Number(req.params.attemptId) && a.user_id === req.user!.id,
    );
    if (!attempt) {
      res.status(404).json({ detail: 'Assessment attempt not found.' });
      return;
    }
    const existingResult = store.results.find((r) => r.attempt_id === attempt.id);
    if (existingResult) {
      res.json(formatResultWithScope(existingResult));
      return;
    }
    if (attempt.status !== 'in_progress') {
      res.status(409).json({
        detail: `Cannot submit an assessment attempt that has been ${attempt.status}. Please start a new attempt.`,
      });
      return;
    }

    const answeredForAttempt = store.answers.filter(
      (a) =>
        a.attempt_id === attempt.id &&
        a.selected_option_id !== null &&
        attempt.question_ids.includes(a.question_id),
    ).length;
    if (answeredForAttempt === 0) {
      res.status(400).json({
        detail: 'Please answer at least one question before submitting your assessment.',
      });
      return;
    }

    // Snapshot mutable in-memory state so a failed atomic DB write leaves store untouched
    const prevAttemptSnapshot = { ...attempt };
    const profile = store.getProfile(req.user!.id);
    const prevProfileSnapshot = profile ? { ...profile } : null;
    const prevResultsLength = store.results.length;
    const prevRoadmapIds = new Set(
      store.roadmaps
        .filter((rm) => rm.user_id === req.user!.id && rm.career_role_id === attempt.career_role_id)
        .map((rm) => rm.id),
    );
    const prevRoadmapSnapshots = store.roadmaps
      .filter((rm) => prevRoadmapIds.has(rm.id))
      .map((rm) => ({ ...rm }));
    const prevActivitySnapshots = store.roadmapActivities
      .filter((a) => prevRoadmapIds.has(a.roadmap_id))
      .map((a) => ({
        ...a,
        learning_activities: [...a.learning_activities],
        practical_tasks: a.practical_tasks.map((t) => ({ ...t })),
      }));
    const prevActivityIds = new Set(prevActivitySnapshots.map((a) => a.id));
    const prevProgressSnapshots = store.activityProgress
      .filter((p) => p.user_id === req.user!.id && prevActivityIds.has(p.activity_id))
      .map((p) => ({
        ...p,
        completed_task_ids: [...p.completed_task_ids],
      }));

    let result: (typeof store.results)[number];
    try {
      result = store.gradeAndFinalizeAttempt(attempt);
      store.generateOrRefreshRoadmap(req.user!.id, attempt.career_role_id);

      const currentActivityIds = new Set(store.roadmapActivities.map((a) => a.id));
      const removedUntouchedActivityIds = Array.from(prevActivityIds).filter(
        (id) => !currentActivityIds.has(id),
      );

      await persistAssessmentSubmissionAndRoadmap(
        attempt.id,
        req.user!.id,
        attempt.career_role_id,
        removedUntouchedActivityIds,
      );
    } catch (err) {
      // Full rollback of in-memory state on grading or DB failure
      Object.assign(attempt, prevAttemptSnapshot);
      if (profile && prevProfileSnapshot) {
        Object.assign(profile, prevProfileSnapshot);
      }
      store.results.splice(prevResultsLength);

      // Restore roadmaps for this (user, role)
      store.roadmaps = store.roadmaps.filter(
        (rm) => !(rm.user_id === req.user!.id && rm.career_role_id === attempt.career_role_id),
      );
      store.roadmaps.push(...prevRoadmapSnapshots);

      // Restore roadmapActivities for this user's role roadmaps
      const currentRoleRmIds = new Set(
        store.roadmaps
          .filter((rm) => rm.user_id === req.user!.id && rm.career_role_id === attempt.career_role_id)
          .map((rm) => rm.id),
      );
      store.roadmapActivities = store.roadmapActivities.filter(
        (a) => !prevRoadmapIds.has(a.roadmap_id) && !currentRoleRmIds.has(a.roadmap_id),
      );
      store.roadmapActivities.push(...prevActivitySnapshots);

      // Restore student progress rows for affected activities
      store.activityProgress = store.activityProgress.filter(
        (p) => !(p.user_id === req.user!.id && prevActivityIds.has(p.activity_id)),
      );
      const restoreRmIds = new Set(prevActivitySnapshots.map((a) => a.id));
      store.activityProgress = store.activityProgress.filter(
        (p) =>
          !(
            p.user_id === req.user!.id &&
            !restoreRmIds.has(p.activity_id) &&
            !store.roadmapActivities.some((a) => a.id === p.activity_id)
          ),
      );
      store.activityProgress.push(...prevProgressSnapshots);

      throw err;
    }

    res.json(formatResultWithScope(result));
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.post('/assessments/attempts/:attemptId/abandon', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const attempt = store.attempts.find(
      (a) => a.id === Number(req.params.attemptId) && a.user_id === req.user!.id,
    );
    if (attempt && attempt.status === 'in_progress') {
      attempt.status = 'abandoned';
      try {
        await persistAssessmentAttempt(attempt.id);
      } catch (err) {
        attempt.status = 'in_progress';
        throw err;
      }
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.get('/assessments/history', requireAuth, (req: AuthRequest, res) => {
  const history = [...store.results]
    .filter((r) => r.user_id === req.user!.id)
    .sort((a, b) => b.evaluated_at.localeCompare(a.evaluated_at) || b.id - a.id)
    .map(formatResultWithScope);
  res.json(history);
});

publicAndStudentRouter.get('/assessments/results/:attemptId', requireAuth, (req: AuthRequest, res) => {
  const attemptId = Number(req.params.attemptId);
  const result = store.results.find(
    (r) => r.attempt_id === attemptId && (r.user_id === req.user!.id || req.user!.role === 'admin'),
  );
  if (!result) {
    res.status(404).json({ detail: 'Assessment result not found.' });
    return;
  }
  res.json(formatResultWithScope(result));
});

// ===== Skill Gap =====
publicAndStudentRouter.get('/skill-gap/analysis', requireAuth, (req: AuthRequest, res) => {
  const profile = store.getProfile(req.user!.id);
  const roleId = Number(req.query.career_role_id) || profile?.selected_career_role_id || store.getActiveQaRole().id;
  res.json(store.buildSkillGapSummary(req.user!.id, roleId));
});

publicAndStudentRouter.get('/skill-gap/weights', (req, res) => {
  const roleId = Number(req.query.career_role_id) || store.getActiveQaRole().id;
  const rows = store.weights
    .filter(
      (w) =>
        w.career_role_id === roleId &&
        (w.review_status === 'approved' || w.review_status === 'overridden'),
    )
    .sort((a, b) => b.normalized_weight - a.normalized_weight)
    .map((w) => {
      const skill = store.skills.find((s) => s.id === w.skill_id);
      const cat = skill ? store.categories.find((c) => c.id === skill.category_id) : undefined;
      return {
        ...w,
        skill_name: skill?.name ?? '',
        category_name: cat?.name ?? '',
        skill_type: skill?.skill_type ?? 'technical',
      };
    });
  res.json(rows);
});

// ===== Roadmap & Resources =====
publicAndStudentRouter.get('/roadmap/current', requireAuth, (req: AuthRequest, res) => {
  const profile = store.getProfile(req.user!.id);
  const roleId = profile?.selected_career_role_id ?? store.getActiveQaRole().id;
  const roadmap = store.getActiveRoadmapForRole(req.user!.id, roleId);
  if (!roadmap) {
    res.json(store.serializeEmptyRoadmap(req.user!.id, roleId));
    return;
  }
  res.json(store.serializeRoadmap(roadmap, req.user!.id));
});

publicAndStudentRouter.post('/roadmap/generate', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const profile = store.getProfile(req.user!.id);
    const roleId = profile?.selected_career_role_id ?? store.getActiveQaRole().id;
    const prevRoadmapIds = new Set(
      store.roadmaps
        .filter((rm) => rm.user_id === req.user!.id && rm.career_role_id === roleId)
        .map((rm) => rm.id),
    );
    const prevActivityIds = store.roadmapActivities
      .filter((a) => prevRoadmapIds.has(a.roadmap_id))
      .map((a) => a.id);

    const roadmap = store.generateOrRefreshRoadmap(req.user!.id, roleId);
    if (!roadmap) {
      res.status(400).json({
        detail: 'Please complete a career assessment before generating your personalized roadmap.',
      });
      return;
    }
    const currentActivityIds = new Set(store.roadmapActivities.map((a) => a.id));
    const removedUntouchedActivityIds = prevActivityIds.filter((id) => !currentActivityIds.has(id));
    await persistRoadmapForUserRole(req.user!.id, roleId, removedUntouchedActivityIds);
    res.json(store.serializeRoadmap(roadmap, req.user!.id));
  } catch (err) {
    next(err);
  }
});

async function handleUpdateActivityProgress(
  req: AuthRequest,
  res: import('express').Response,
  next: import('express').NextFunction,
) {
  try {
    const activityId = Number(req.params.activityId);
    const status = req.body?.progress_status;
    if (!['not_started', 'in_progress', 'completed'].includes(status)) {
      res.status(422).json({ detail: 'Invalid progress_status.' });
      return;
    }
    const pct =
      typeof req.body?.progress_pct === 'number' && Number.isFinite(req.body.progress_pct)
        ? req.body.progress_pct
        : status === 'completed'
          ? 100
          : 0;
    const notes =
      req.body?.student_notes === null
        ? null
        : typeof req.body?.student_notes === 'string'
          ? req.body.student_notes.slice(0, 2000)
          : undefined;
    const completedTaskIds = Array.isArray(req.body?.completed_task_ids)
      ? req.body.completed_task_ids.filter((id: unknown): id is string => typeof id === 'string')
      : undefined;

    const updated = store.updateActivityProgress(
      req.user!.id,
      activityId,
      status,
      pct,
      notes,
      completedTaskIds,
    );
    if (!updated) {
      res.status(404).json({ detail: 'Roadmap activity not found.' });
      return;
    }
    await persistActivityProgress(req.user!.id, activityId);
    res.json(store.serializeRoadmapActivity(updated.activity, req.user!.id));
  } catch (err) {
    next(err);
  }
}

publicAndStudentRouter.patch('/roadmap/activities/:activityId/progress', requireAuth, handleUpdateActivityProgress);

publicAndStudentRouter.put('/roadmap/activities/:activityId/progress', requireAuth, handleUpdateActivityProgress);

publicAndStudentRouter.get('/resources', requireAuth, (req: AuthRequest, res) => {
  const list = store.resources
    .filter((r) => r.availability_status !== 'archived')
    .map((r) => store.serializeResource(r, req.user!.id));
  res.json(list);
});

publicAndStudentRouter.get('/resources/quiz-performance', requireAuth, (req: AuthRequest, res) => {
  res.json(store.getResourceQuizPerformance(req.user!.id));
});

publicAndStudentRouter.post('/resources/:resourceId/visit', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const resourceId = Number(req.params.resourceId);
    const updated = store.recordResourceVisit(req.user!.id, resourceId);
    if (!updated) {
      res.status(404).json({ detail: 'Resource not found.' });
      return;
    }
    await persistResourceState(req.user!.id, resourceId);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.get('/resources/:resourceId/quiz', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const resourceId = Number(req.params.resourceId);
    const fresh = req.query.fresh === '1' || req.query.fresh === 'true';
    const quiz = store.getResourceQuiz(resourceId, req.user!.id, { fresh });
    if (!quiz) {
      res.status(404).json({ detail: 'Resource quiz not found.' });
      return;
    }
    await persistQuizState(req.user!.id, resourceId);
    res.json(quiz);
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.post('/resources/:resourceId/quiz/generate', requireAuth, async (req: AuthRequest, res) => {
  const resourceId = Number(req.params.resourceId);
  const resource = store.resources.find((r) => r.id === resourceId);
  if (!resource) {
    res.status(404).json({ detail: 'Resource not found.' });
    return;
  }
  const skill = store.skills.find((s) => s.id === resource.skill_id);
  const skillName = skill?.name ?? 'QA Engineering';
  const existingTexts = store.getExistingQuizStemsForResource(
    req.user!.id,
    resourceId,
    resource.title,
    skillName,
  );
  const existingStems = new Set(existingTexts.map(normalizeQuestionStem));
  const roundNumber = Math.max(1, Math.floor(existingTexts.length / 3) + 1);

  try {
    const rawItems = await generateResourceQuizWithGemini({
      resourceTitle: resource.title,
      skillName,
      provider: resource.provider,
      description: resource.description,
      difficultyLevel: resource.difficulty_level,
      existingQuestionTexts: existingTexts,
      count: 3,
      roundNumber,
    });

    const startingId = store.allocateDynamicQuestionIds(rawItems.length + 3);
    const validated = validateGeneratedQuizQuestions({
      rawItems,
      startingId,
      resourceTitle: resource.title,
      skillName,
      existingQuestionStems: existingStems,
      roundSeed: roundNumber,
    });

    if (validated.length < 3) {
      res.status(502).json({
        detail: 'The AI returned fewer than 3 unique valid quiz questions. Please try generating again.',
      });
      return;
    }

    const sessionQuiz = store.createGeneratedQuizSession(
      resourceId,
      req.user!.id,
      validated.slice(0, 3),
    );
    if (!sessionQuiz) {
      res.status(404).json({ detail: 'Resource not found.' });
      return;
    }
    await persistQuizState(req.user!.id, resourceId);
    res.json(sessionQuiz);
  } catch (err) {
    if (err instanceof GeminiQuizError) {
      res.status(err.status).json({ detail: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : 'Unable to generate fresh quiz questions.';
    res.status(502).json({ detail: message });
  }
});

publicAndStudentRouter.post('/resources/:resourceId/quiz/submit', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const resourceId = Number(req.params.resourceId);
    const quizSessionId =
      typeof req.body?.quiz_session_id === 'string' && req.body.quiz_session_id.trim().length > 0
        ? req.body.quiz_session_id.trim()
        : undefined;
    const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    if (rawAnswers.length === 0) {
      res.status(422).json({ detail: 'Please answer all quiz questions before submitting.' });
      return;
    }
    const answers: Array<{ question_id: number; selected_option_label: string }> = rawAnswers
      .filter(
        (a: unknown): a is { question_id: number; selected_option_label: string } =>
          typeof a === 'object' &&
          a !== null &&
          typeof (a as { question_id?: unknown }).question_id === 'number' &&
          typeof (a as { selected_option_label?: unknown }).selected_option_label === 'string',
      )
      .map((a: { question_id: number; selected_option_label: string }) => ({
        question_id: a.question_id,
        selected_option_label: a.selected_option_label,
      }));

    const activeQuestions = store.getActiveQuizQuestionsForSubmit(
      req.user!.id,
      resourceId,
      quizSessionId,
    );
    if (!activeQuestions) {
      res.status(404).json({ detail: 'Resource quiz not found.' });
      return;
    }
    const answeredIds = new Set(answers.map((a) => a.question_id));
    if (activeQuestions.some((q) => !answeredIds.has(q.id))) {
      res.status(422).json({ detail: 'Please answer every question before submitting the quiz.' });
      return;
    }

    const submitted = store.submitResourceQuiz(req.user!.id, resourceId, answers, quizSessionId);
    if (!submitted) {
      res.status(404).json({ detail: 'Resource not found.' });
      return;
    }
    await persistQuizState(req.user!.id, resourceId, { attemptId: submitted.attempt.id });
    res.json(submitted);
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.put('/resources/:resourceId/progress', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const resourceId = Number(req.params.resourceId);
    const resource = store.resources.find((r) => r.id === resourceId);
    if (!resource) {
      res.status(404).json({ detail: 'Resource not found.' });
      return;
    }
    const status = ['not_started', 'in_progress', 'completed'].includes(req.body?.progress_status)
      ? req.body.progress_status
      : 'completed';
    const pct = status === 'completed' ? 100 : status === 'not_started' ? 0 : Math.min(99, Math.max(0, Number(req.body?.progress_pct) || 50));
    const nowIso = new Date().toISOString();

    const existing = store.resourceProgress.find(
      (p) => p.user_id === req.user!.id && p.resource_id === resourceId,
    );
    if (existing) {
      existing.progress_status = status;
      existing.progress_pct = pct;
      existing.updated_at = nowIso;
    } else {
      store.resourceProgress.push({
        user_id: req.user!.id,
        resource_id: resourceId,
        progress_status: status,
        progress_pct: pct,
        updated_at: nowIso,
      });
    }
    await persistResourceState(req.user!.id, resourceId);
    res.json(store.serializeResource(resource, req.user!.id));
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.patch('/resources/:resourceId/progress', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const resourceId = Number(req.params.resourceId);
    const resource = store.resources.find((r) => r.id === resourceId);
    if (!resource) {
      res.status(404).json({ detail: 'Resource not found.' });
      return;
    }
    const status = ['not_started', 'in_progress', 'completed'].includes(req.body?.progress_status)
      ? req.body.progress_status
      : 'completed';
    const pct = status === 'completed' ? 100 : status === 'not_started' ? 0 : Math.min(99, Math.max(0, Number(req.body?.progress_pct) || 50));
    const nowIso = new Date().toISOString();

    const existing = store.resourceProgress.find(
      (p) => p.user_id === req.user!.id && p.resource_id === resourceId,
    );
    if (existing) {
      existing.progress_status = status;
      existing.progress_pct = pct;
      existing.updated_at = nowIso;
    } else {
      store.resourceProgress.push({
        user_id: req.user!.id,
        resource_id: resourceId,
        progress_status: status,
        progress_pct: pct,
        updated_at: nowIso,
      });
    }
    await persistResourceState(req.user!.id, resourceId);
    res.json(store.serializeResource(resource, req.user!.id));
  } catch (err) {
    next(err);
  }
});

// ===== Student Study Notes & Progress Journal =====
publicAndStudentRouter.get('/notes', requireAuth, (req: AuthRequest, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search : '';
  const resourceId = req.query.resource_id ? Number(req.query.resource_id) : null;
  const skillId = req.query.skill_id ? Number(req.query.skill_id) : null;
  const progressTag = typeof req.query.progress_tag === 'string' ? req.query.progress_tag : null;

  const result = store.listStudyNotes(req.user!.id, {
    search,
    resourceId: resourceId && Number.isFinite(resourceId) ? resourceId : null,
    skillId: skillId && Number.isFinite(skillId) ? skillId : null,
    progressTag,
  });
  res.json(result);
});

publicAndStudentRouter.post('/notes', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const validated = validateStudyNoteInput(req.body ?? {});
    if (!validated.ok) {
      res.status(422).json({ detail: validated.error });
      return;
    }
    const rawResId = req.body?.resource_id;
    const resourceId =
      rawResId !== null && rawResId !== undefined && rawResId !== '' && Number.isFinite(Number(rawResId))
        ? Number(rawResId)
        : null;
    if (resourceId !== null && !store.resources.some((r) => r.id === resourceId)) {
      res.status(404).json({ detail: 'Selected learning resource was not found.' });
      return;
    }
    const rawSkillId = req.body?.skill_id;
    const skillId =
      rawSkillId !== null && rawSkillId !== undefined && rawSkillId !== '' && Number.isFinite(Number(rawSkillId))
        ? Number(rawSkillId)
        : null;
    if (skillId !== null && !store.skills.some((s) => s.id === skillId)) {
      res.status(404).json({ detail: 'Selected skill was not found.' });
      return;
    }

    const created = store.createStudyNote(req.user!.id, {
      ...validated.data,
      resource_id: resourceId,
      skill_id: skillId,
    });
    await persistStudyNote(created.id);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.put('/notes/:noteId', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const noteId = Number(req.params.noteId);
    const validated = validateStudyNoteInput(req.body ?? {});
    if (!validated.ok) {
      res.status(422).json({ detail: validated.error });
      return;
    }
    const rawResId = req.body?.resource_id;
    const resourceId =
      rawResId !== null && rawResId !== undefined && rawResId !== '' && Number.isFinite(Number(rawResId))
        ? Number(rawResId)
        : null;
    if (resourceId !== null && !store.resources.some((r) => r.id === resourceId)) {
      res.status(404).json({ detail: 'Selected learning resource was not found.' });
      return;
    }
    const rawSkillId = req.body?.skill_id;
    const skillId =
      rawSkillId !== null && rawSkillId !== undefined && rawSkillId !== '' && Number.isFinite(Number(rawSkillId))
        ? Number(rawSkillId)
        : null;
    if (skillId !== null && !store.skills.some((s) => s.id === skillId)) {
      res.status(404).json({ detail: 'Selected skill was not found.' });
      return;
    }

    const updated = store.updateStudyNote(req.user!.id, noteId, {
      ...validated.data,
      resource_id: resourceId,
      skill_id: skillId,
    });
    if (!updated) {
      res.status(404).json({ detail: 'Study note not found.' });
      return;
    }
    await persistStudyNote(noteId);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

publicAndStudentRouter.delete('/notes/:noteId', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const noteId = Number(req.params.noteId);
    const deleted = store.deleteStudyNote(req.user!.id, noteId);
    if (!deleted) {
      res.status(404).json({ detail: 'Study note not found.' });
      return;
    }
    await deleteStudyNoteRow(noteId, req.user!.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ===== Reports =====
function buildReportsSummary(userId: number) {
  const user = store.users.find((u) => u.id === userId)!;
  const profile = store.getProfile(userId);
  const roleId = profile?.selected_career_role_id ?? store.getActiveQaRole().id;
  const gap = store.buildSkillGapSummary(userId, roleId);
  const userResults = [...store.results]
    .filter((r) => r.user_id === userId && r.career_role_id === roleId)
    .sort((a, b) => b.evaluated_at.localeCompare(a.evaluated_at) || b.id - a.id);

  const latest = userResults[0] ?? null;

  const roadmap = store.roadmaps.find(
    (rm) => rm.user_id === userId && rm.career_role_id === roleId && rm.is_active,
  );
  const acts = roadmap
    ? store.roadmapActivities.filter((a) => a.roadmap_id === roadmap.id)
    : [];
  const completedActs = acts
    .map((a) => ({
      act: a,
      prog: store.activityProgress.find(
        (p) => p.user_id === userId && p.activity_id === a.id && p.progress_status === 'completed',
      ),
    }))
    .filter((item): item is { act: typeof acts[number]; prog: NonNullable<typeof item.prog> } => Boolean(item.prog));

  // Compare each category's latest assessed snapshot against its own previous assessed snapshot (ignores unassessed attempts)
  const skillDevComparison = gap.category_comparisons.map((cat) => {
    const catScores: number[] = [];
    for (const r of userResults) {
      const entry = r.category_breakdown.find(
        (c) => c.category_id === cat.category_id && c.score_pct !== null,
      );
      if (entry && entry.score_pct !== null) {
        catScores.push(entry.score_pct);
      }
      if (catScores.length >= 2) break;
    }
    const latestCatScore = catScores[0] ?? cat.student_score_pct;
    const prevCatScore = catScores[1] ?? null;
    return {
      category_id: cat.category_id,
      category_name: cat.category_name,
      previous_score_pct: prevCatScore,
      latest_score_pct: latestCatScore,
      first_assessed: latestCatScore !== null && prevCatScore === null,
    };
  });

  const timelineEvents: Array<{ date: string; event: string; kind: string }> = [];
  for (const r of userResults) {
    timelineEvents.push({
      date: r.evaluated_at,
      event: `Completed ${gap.career_role_title} Assessment — ${r.overall_score_pct}% overall`,
      kind: 'assessment',
    });
  }
  for (const c of completedActs) {
    timelineEvents.push({
      date: c.prog.completed_at ?? new Date().toISOString(),
      event: `Completed learning module: ${c.act.title} (+${c.act.xp_reward} XP)`,
      kind: 'learning',
    });
  }
  const userQuizAttempts = store.resourceQuizAttempts.filter((a) => a.user_id === userId);
  for (const qa of userQuizAttempts) {
    timelineEvents.push({
      date: qa.submitted_at,
      event: `Passed/Attempted Resource Quiz: ${qa.resource_title} — ${qa.score_pct}% (${qa.correct_count}/${qa.total_questions})`,
      kind: 'quiz',
    });
  }
  timelineEvents.sort((a, b) => b.date.localeCompare(a.date));

  const highlights: string[] = [];
  if (gap.strengths.length > 0) {
    highlights.push(
      `Strongest areas: ${gap.strengths
        .slice(0, 2)
        .map((s) => `${s.skill_name} (${s.student_score_pct}%)`)
        .join(', ')}.`,
    );
  }
  if (gap.priority_gaps.length > 0) {
    const topGap = gap.priority_gaps[0];
    const weightNote =
      topGap.industry_weight !== null
        ? `weighted ${topGap.industry_weight}%`
        : 'pending approved weight';
    highlights.push(`Top growth priority: ${topGap.skill_name} (${weightNote}).`);
  }
  if (completedActs.length > 0) {
    highlights.push(`Completed ${completedActs.length} of ${acts.length} personalised roadmap activities.`);
  }
  if (userQuizAttempts.length > 0) {
    const qPerf = store.getResourceQuizPerformance(userId);
    highlights.push(
      `Resource study quizzes: ${qPerf.quizzes_passed_count} passed with ${qPerf.average_best_score_pct ?? 0}% average best score (+${qPerf.total_quiz_xp} XP).`,
    );
  }

  return {
    student_name: user.full_name,
    career_role_title: gap.career_role_title,
    overall_progress_pct: roadmap?.overall_progress_pct ?? 0,
    completed_assessments_count: userResults.length,
    latest_assessment_date: latest?.evaluated_at ?? null,
    completed_activities_count: completedActs.length,
    total_activities_count: acts.length,
    xp_total: profile?.xp_total ?? 0,
    current_level: profile?.current_level ?? 1,
    industry_skill_match_pct: gap.industry_skill_match_pct,
    career_readiness_score: gap.career_readiness_score,
    skill_development_comparison: skillDevComparison,
    assessment_history: userResults.map((r) => {
      const attempt = store.attempts.find((a) => a.id === r.attempt_id);
      const cat = attempt?.category_id
        ? store.categories.find((c) => c.id === attempt.category_id)
        : null;
      return {
        attempt_id: r.attempt_id,
        title: cat
          ? `${gap.career_role_title} · ${cat.name} Assessment`
          : `${gap.career_role_title} Assessment`,
        attempt_scope: attempt?.category_id ? 'category' : 'full',
        evaluated_at: r.evaluated_at,
        overall_score_pct: r.overall_score_pct,
        industry_skill_match_pct: r.industry_skill_match_pct,
        career_readiness_score: r.career_readiness_score,
        total_questions: r.total_questions,
        answered_count: r.answered_count,
        correct_count: r.correct_count,
      };
    }),
    completed_learning_activities: completedActs.map((c) => ({
      title: c.act.title,
      xp_reward: c.act.xp_reward,
      completed_at: c.prog.completed_at ?? new Date().toISOString(),
      self_reported: c.prog.self_reported,
    })),
    timeline_events: timelineEvents,
    performance_highlights: highlights,
  };
}

publicAndStudentRouter.get('/reports/summary', requireAuth, (req: AuthRequest, res) => {
  res.json(buildReportsSummary(req.user!.id));
});

publicAndStudentRouter.get('/reports/export/csv', requireAuth, (req: AuthRequest, res) => {
  const summary = buildReportsSummary(req.user!.id);
  const lines = [
    ['CareerMate Readiness Report', summary.student_name, summary.career_role_title].join(','),
    ['Metric', 'Value'].join(','),
    ['Industry Skill Match %', summary.industry_skill_match_pct ?? 'Not Yet Assessed'].join(','),
    ['Career Readiness Score', summary.career_readiness_score ?? 'Not Yet Assessed'].join(','),
    ['Roadmap Progress %', summary.overall_progress_pct].join(','),
    ['Total XP', summary.xp_total].join(','),
    '',
    ['Category', 'Latest Score %', 'Previous Score %'].join(','),
    ...summary.skill_development_comparison.map((c) =>
      [
        `"${c.category_name}"`,
        c.latest_score_pct ?? 'N/A',
        c.previous_score_pct ?? 'N/A',
      ].join(','),
    ),
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="careermate-readiness-report.csv"');
  res.send(lines.join('\n'));
});

publicAndStudentRouter.get('/reports/export/pdf', requireAuth, (req: AuthRequest, res) => {
  const summary = buildReportsSummary(req.user!.id);
  const escPdf = (value: string) =>
    String(value)
      .replace(/[^\x20-\x7E]/g, '')
      .replace(/[()\\]/g, '\\$&');

  const matchText =
    summary.industry_skill_match_pct !== null
      ? `${summary.industry_skill_match_pct}%`
      : 'Not Yet Assessed';
  const readinessText =
    summary.career_readiness_score !== null
      ? `${summary.career_readiness_score} / 100`
      : 'Not Yet Assessed';

  const generatedDate = new Date().toISOString().slice(0, 10);

  // Emerald Growth RGB palette (0..1)
  // Deep Emerald #174B3A -> 0.090 0.294 0.227
  // Soft Emerald #83A98C -> 0.514 0.663 0.549
  // Alabaster #F4F1E8    -> 0.957 0.945 0.910
  // Pure White #FFFFFF   -> 1.000 1.000 1.000
  // Warm Gold #D6AD62    -> 0.839 0.678 0.384
  // Pale Gold #EBD6A5    -> 0.922 0.839 0.647
  // Dark Forest #20352C  -> 0.125 0.208 0.173
  // Secondary #3E554B    -> 0.243 0.333 0.294
  // Border #E0DCD0       -> 0.878 0.863 0.816
  const ops: string[] = [
    // Deep Emerald top header band
    '0.090 0.294 0.227 rg 0 688 612 104 re f',
    // Warm Gold accent hairline under header
    '0.839 0.678 0.384 rg 0 684 612 4 re f',
    // Header text
    `BT /F2 22 Tf 1.000 1.000 1.000 rg 44 746 Td (${escPdf('CareerMate')}) Tj ET`,
    `BT /F1 11 Tf 0.922 0.839 0.647 rg 44 724 Td (${escPdf('Career Readiness & Skill Gap Report')}) Tj ET`,
    `BT /F1 9 Tf 0.957 0.945 0.910 rg 44 704 Td (${escPdf(`Generated ${generatedDate}`)}) Tj ET`,
    // Student metadata block
    `BT /F2 10 Tf 0.090 0.294 0.227 rg 44 652 Td (${escPdf('STUDENT & TARGET PATHWAY')}) Tj ET`,
    '0.878 0.863 0.816 RG 0.8 w 44 644 m 568 644 l S',
    `BT /F2 13 Tf 0.125 0.208 0.173 rg 44 622 Td (${escPdf(summary.student_name)}) Tj ET`,
    `BT /F1 11 Tf 0.243 0.333 0.294 rg 44 604 Td (${escPdf(`Target Role: ${summary.career_role_title}`)}) Tj ET`,
    // Two separate metric boxes: Industry Skill Match vs Career Readiness Score
    '0.957 0.945 0.910 rg 44 504 252 80 re f',
    '0.878 0.863 0.816 RG 1 w 44 504 252 80 re S',
    `BT /F2 9 Tf 0.243 0.333 0.294 rg 60 562 Td (${escPdf('INDUSTRY SKILL MATCH')}) Tj ET`,
    `BT /F2 20 Tf 0.090 0.294 0.227 rg 60 534 Td (${escPdf(matchText)}) Tj ET`,
    `BT /F1 8.5 Tf 0.243 0.333 0.294 rg 60 516 Td (${escPdf('Weighted against approved industry skills')}) Tj ET`,
    '0.957 0.945 0.910 rg 316 504 252 80 re f',
    '0.878 0.863 0.816 RG 1 w 316 504 252 80 re S',
    `BT /F2 9 Tf 0.243 0.333 0.294 rg 332 562 Td (${escPdf('CAREER READINESS SCORE')}) Tj ET`,
    `BT /F2 20 Tf 0.514 0.663 0.549 rg 332 534 Td (${escPdf(readinessText)}) Tj ET`,
    `BT /F1 8.5 Tf 0.243 0.333 0.294 rg 332 516 Td (${escPdf('Separate composite readiness indicator')}) Tj ET`,
    // Summary details section
    `BT /F2 10 Tf 0.090 0.294 0.227 rg 44 468 Td (${escPdf('PREPARATION SUMMARY')}) Tj ET`,
    '0.878 0.863 0.816 RG 0.8 w 44 460 m 568 460 l S',
    `BT /F1 11 Tf 0.125 0.208 0.173 rg 44 438 Td (${escPdf(`Roadmap Progress: ${summary.overall_progress_pct}% (${summary.completed_activities_count} of ${summary.total_activities_count} activities completed)`)}) Tj ET`,
    `BT /F1 11 Tf 0.125 0.208 0.173 rg 44 416 Td (${escPdf(`Completed Assessments: ${summary.completed_assessments_count}`)}) Tj ET`,
    `BT /F1 11 Tf 0.125 0.208 0.173 rg 44 394 Td (${escPdf(`XP & Level: ${summary.xp_total} XP (Level ${summary.current_level})`)}) Tj ET`,
    // Methodology note in Soft Emerald wash
    '0.890 0.929 0.902 rg 44 316 524 54 re f',
    `BT /F2 9 Tf 0.125 0.208 0.173 rg 58 352 Td (${escPdf('Scoring Integrity Note')}) Tj ET`,
    `BT /F1 8.5 Tf 0.243 0.333 0.294 rg 58 336 Td (${escPdf('Skills without assessment evidence remain Not Yet Assessed and are excluded from scoring denominators.')}) Tj ET`,
    `BT /F1 8.5 Tf 0.243 0.333 0.294 rg 58 324 Td (${escPdf('Industry Skill Match and Career Readiness Score are reported separately.')}) Tj ET`,
    // Footer rule
    '0.878 0.863 0.816 RG 0.6 w 44 58 m 568 58 l S',
    `BT /F1 8 Tf 0.243 0.333 0.294 rg 44 42 Td (${escPdf('CareerMate - Career Readiness & Skill Gap Analysis Platform')}) Tj ET`,
  ];

  const contentOps = ops.join('\n');
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /MediaBox [0 0 612 792] /Contents 6 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
    `6 0 obj << /Length ${Buffer.byteLength(contentOps, 'utf-8')} >> stream\n${contentOps}\nendstream endobj`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf-8'));
    pdf += obj + '\n';
  }
  const xrefOffset = Buffer.byteLength(pdf, 'utf-8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="careermate-readiness-report.pdf"');
  res.send(Buffer.from(pdf, 'utf-8'));
});
