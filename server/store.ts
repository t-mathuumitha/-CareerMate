import crypto from 'node:crypto';
import {
  AssessmentStatus,
  CAREER_READINESS_METHODOLOGY_DOC,
  METHODOLOGY_NOTE,
  SCORING_METHODOLOGY_VERSION,
  buildExplanationForSkill,
  aggregateSkillEvidence,
  calculateFrameworkWeights,
  classifySkillStatus,
  computeCareerReadinessScore,
  computeEarnedBadges,
  computeIndustrySkillMatch,
  computeMeetsTarget,
  computeNextStreakDays,
  computeResourceQuizPerformance,
  extractSkillsFromText,
  StudyNoteProgressTag,
  RoadmapPracticalTask,
  buildPersonalizedRoadmapPlan,
  computeRoadmapSummaryStats,
  computeStudyNotesStats,
  determineLearningLevelLabel,
  filterAndSortStudyNotes,
  gradeResourceQuiz,
  round2,
} from './domain.ts';
import {
  ResourceQuizQuestionSpec,
  getBaseQuestionPoolForResource,
  getQuizQuestionsForResource,
  normalizeQuestionStem,
  selectFreshQuizQuestions,
} from './resourceQuizzes.ts';

export interface RoleRecord {
  id: number;
  name: 'student' | 'admin';
  description: string;
  permissions: string[];
}

export interface StudentProfileRecord {
  id: number;
  user_id: number;
  selected_career_role_id: number | null;
  university_name: string | null;
  degree_program: string | null;
  academic_year: string | null;
  student_id_number: string | null;
  phone: string | null;
  bio: string | null;
  avatar_url: string | null;
  xp_total: number;
  current_level: number;
  streak_days: number;
  last_activity_date: string | null;
  onboarding_completed: boolean;
}

export interface UserPreferenceRecord {
  user_id: number;
  theme_mode: string;
  email_notifications: boolean;
  assessment_reminders: boolean;
  roadmap_reminders: boolean;
}

export interface UserRecord {
  id: number;
  full_name: string;
  email: string;
  password_hash: string;
  firebase_uid?: string | null;
  role: 'student' | 'admin';
  is_active: boolean;
  is_sample_data: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface CareerRoleRecord {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  status: 'active' | 'planned' | 'archived';
  is_active: boolean;
  display_order: number;
}

export interface CategoryRecord {
  id: number;
  career_role_id: number;
  name: string;
  slug: string;
  category_type: 'technical' | 'professional';
  description: string | null;
  display_order: number;
}

export interface SkillSynonymRecord {
  id: number;
  skill_id: number;
  career_role_id: number;
  synonym: string;
  normalized_synonym: string;
  source: string;
}

export interface SkillRecord {
  id: number;
  career_role_id: number;
  category_id: number;
  name: string;
  normalized_name: string;
  skill_type: 'technical' | 'professional';
  description: string | null;
  target_competency_level: string;
  target_score_pct: number;
  is_active: boolean;
}

export interface JobDescriptionRecord {
  id: number;
  career_role_id: number;
  uploaded_by: number;
  job_title: string;
  company: string;
  location: string | null;
  published_or_collected_date: string;
  source_platform: string;
  source_url: string | null;
  original_text: string;
  cleaned_text: string | null;
  file_name: string | null;
  file_type: string | null;
  content_hash: string;
  is_sample_data: boolean;
  processing_status: string;
  created_at: string;
}

export interface ExtractedSkillRecord {
  id: number;
  job_description_id: number;
  skill_id: number | null;
  raw_term: string;
  matched_method: string;
  confidence_score: number;
  emphasis_label: string;
  emphasis_score: number;
  source_excerpt: string;
  review_status: 'pending_review' | 'approved' | 'corrected' | 'rejected';
  review_notes: string | null;
  reviewed_by: number | null;
  reviewed_at: string | null;
  updated_at: string;
}

export interface IndustrySkillWeightRecord {
  id: number;
  career_role_id: number;
  skill_id: number;
  jd_occurrence_count: number;
  frequency_norm: number;
  recency_norm: number;
  emphasis_norm: number;
  calculated_weight: number;
  normalized_weight: number;
  methodology_note: string;
  review_status: 'pending_review' | 'approved' | 'overridden';
  approved_by: number | null;
  approved_at: string | null;
}

export interface QuestionOptionRecord {
  id: number;
  question_id: number;
  option_label: string;
  option_text: string;
  is_correct: boolean;
  display_order: number;
}

export interface QuestionRecord {
  id: number;
  career_role_id: number;
  category_id: number;
  skill_id: number;
  question_type: 'objective' | 'scenario_based';
  competency_level: 'basic' | 'intermediate' | 'advanced';
  scenario_text: string | null;
  question_text: string;
  explanation: string | null;
  points: number;
  display_order: number;
  is_active: boolean;
  created_by: number | null;
  updated_at: string;
}

export interface AssessmentAttemptRecord {
  id: number;
  user_id: number;
  career_role_id: number;
  category_id: number | null;
  status: 'in_progress' | 'submitted' | 'abandoned';
  started_at: string;
  submitted_at: string | null;
  duration_seconds: number | null;
  total_questions: number;
  answered_count: number;
  question_ids: number[];
}

export interface StudentAnswerRecord {
  attempt_id: number;
  question_id: number;
  selected_option_id: number | null;
  time_spent_seconds: number | null;
}

export interface SkillAssessmentResultRecord {
  skill_id: number;
  skill_name_snapshot: string;
  category_name_snapshot: string;
  target_score_pct_snapshot: number;
  questions_total: number;
  questions_correct: number;
  score_pct: number | null;
  industry_weight_snapshot: number | null;
  gap_value: number | null;
  meets_target?: boolean | null;
  assessment_status: AssessmentStatus;
  explanation: string | null;
}

export interface AssessmentResultRecord {
  id: number;
  attempt_id: number;
  user_id: number;
  career_role_id: number;
  evaluated_at: string;
  duration_seconds: number | null;
  overall_score_pct: number;
  objective_score_pct: number | null;
  scenario_score_pct: number | null;
  correct_count: number;
  total_questions: number;
  answered_count: number;
  points_earned: number;
  points_possible: number;
  industry_skill_match_pct: number | null;
  career_readiness_score: number | null;
  scoring_methodology_version: string;
  readiness_breakdown: Record<string, number | string>;
  category_breakdown: Array<{
    category_id: number;
    category_name: string;
    score_pct: number | null;
    correct_count: number;
    total_questions: number;
    status: AssessmentStatus;
  }>;
  calculation_notes: string | null;
  xp_awarded: number;
  skill_results: SkillAssessmentResultRecord[];
}

export interface LearningResourceRecord {
  id: number;
  skill_id: number;
  category_id: number | null;
  title: string;
  provider: string;
  resource_type: string;
  external_url: string;
  difficulty_level: string;
  estimated_duration: string | null;
  description: string | null;
  availability_status: string;
  created_by: number | null;
}

export interface ResourceProgressRecord {
  user_id: number;
  resource_id: number;
  progress_status: 'not_started' | 'in_progress' | 'completed';
  progress_pct: number;
  updated_at: string;
}

export interface ResourceVisitRecord {
  user_id: number;
  resource_id: number;
  visit_count: number;
  last_visited_at: string;
}

export interface ResourceQuizAttemptRecord {
  id: number;
  user_id: number;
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
  question_reviews: Array<{
    question_id: number;
    question_text: string;
    selected_option_label: string | null;
    correct_option_label: string;
    is_correct: boolean;
    explanation: string;
  }>;
}

export interface StudyNoteRecord {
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

export interface RoadmapActivityRecord {
  id: number;
  roadmap_id: number;
  skill_id: number;
  primary_resource_id: number | null;
  stage_order: number;
  phase_order: 1 | 2 | 3 | 4;
  phase_label: string;
  title: string;
  why_important: string;
  recommended_activity: string;
  learning_activities: string[];
  practical_tasks: RoadmapPracticalTask[];
  current_competency: string;
  target_competency: string;
  current_score_pct: number | null;
  target_score_pct: number;
  gap_value: number | null;
  industry_weight: number;
  priority_level: string;
  rationale: string | null;
  xp_reward: number;
  estimated_hours: number | null;
}

export interface StudentLearningProgressRecord {
  user_id: number;
  activity_id: number;
  progress_status: 'not_started' | 'in_progress' | 'completed';
  progress_pct: number;
  self_reported: boolean;
  completed_task_ids: string[];
  xp_awarded_flag: boolean;
  student_notes: string | null;
  started_at: string | null;
  completed_at: string | null;
  updated_at: string;
}

export interface LearningRoadmapRecord {
  id: number;
  user_id: number;
  career_role_id: number;
  based_on_attempt_id: number | null;
  title: string;
  current_learning_level: string;
  is_active: boolean;
  overall_progress_pct: number;
  last_refreshed_at: string;
}

let activeTokenSecret: string | null = process.env.CAREERMATE_TOKEN_SECRET?.trim() || null;

export function hasConfiguredTokenSecret(): boolean {
  return Boolean(process.env.CAREERMATE_TOKEN_SECRET?.trim());
}

export function setTokenSecret(secret: string): void {
  if (!secret || secret.trim().length < 16) {
    throw new Error('CAREERMATE_TOKEN_SECRET must be at least 16 characters.');
  }
  activeTokenSecret = secret.trim();
}

export function getTokenSecret(): string {
  if (activeTokenSecret) return activeTokenSecret;
  if (process.env.CAREERMATE_TOKEN_SECRET?.trim()) {
    activeTokenSecret = process.env.CAREERMATE_TOKEN_SECRET.trim();
    return activeTokenSecret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'CAREERMATE_TOKEN_SECRET must be configured as a persistent server-side secret in production.',
    );
  }
  activeTokenSecret = crypto.randomBytes(32).toString('hex');
  return activeTokenSecret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function signToken(payload: { sub: number; role: string; type: 'access' | 'refresh' }): string {
  const secret = getTokenSecret();
  const exp = Math.floor(Date.now() / 1000) + (payload.type === 'access' ? 60 * 60 * 24 : 60 * 60 * 24 * 7);
  const data = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token: string): { sub: number; role: string; type: 'access' | 'refresh'; exp: number } | null {
  try {
    const secret = getTokenSecret();
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8'));
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export class CareerMateStore {
  private seq = 1;
  nextId(): number {
    return this.seq++;
  }
  getSeq(): number {
    return this.seq;
  }
  setSeq(next: number): void {
    this.seq = Math.max(1, Math.floor(next));
  }

  roles: RoleRecord[] = [
    {
      id: 1,
      name: 'student',
      description: 'University student assessing competencies and tracking career readiness',
      permissions: ['assessment:attempt', 'profile:manage', 'roadmap:manage', 'reports:export'],
    },
    {
      id: 2,
      name: 'admin',
      description: 'Administrator reviewing industry skills, weights, assessments, and resources',
      permissions: [
        'assessment:attempt',
        'profile:manage',
        'roadmap:manage',
        'reports:export',
        'admin:dashboard:view',
        'admin:students:manage',
        'admin:roles:manage',
        'admin:jd:manage',
        'admin:weights:approve',
        'admin:assessments:manage',
        'admin:resources:manage',
      ],
    },
  ];

  users: UserRecord[] = [];
  profiles: StudentProfileRecord[] = [];
  preferences: UserPreferenceRecord[] = [];
  careerRoles: CareerRoleRecord[] = [];
  categories: CategoryRecord[] = [];
  skills: SkillRecord[] = [];
  synonyms: SkillSynonymRecord[] = [];
  jobDescriptions: JobDescriptionRecord[] = [];
  extractedSkills: ExtractedSkillRecord[] = [];
  weights: IndustrySkillWeightRecord[] = [];
  questions: QuestionRecord[] = [];
  options: QuestionOptionRecord[] = [];
  attempts: AssessmentAttemptRecord[] = [];
  answers: StudentAnswerRecord[] = [];
  results: AssessmentResultRecord[] = [];
  resources: LearningResourceRecord[] = [];
  resourceProgress: ResourceProgressRecord[] = [];
  resourceVisits: ResourceVisitRecord[] = [];
  resourceQuizAttempts: ResourceQuizAttemptRecord[] = [];
  studyNotes: StudyNoteRecord[] = [];
  roadmaps: LearningRoadmapRecord[] = [];
  roadmapActivities: RoadmapActivityRecord[] = [];
  activityProgress: StudentLearningProgressRecord[] = [];

  dynamicQuizPool = new Map<number, ResourceQuizQuestionSpec[]>();
  seenQuizStems = new Map<string, Set<string>>();
  lastQuizSessionIds = new Map<string, Set<number>>();
  resourceQuizVersion = new Map<string, number>();
  activeQuizSessions = new Map<
    string,
    {
      sessionId: string;
      userId: number;
      resourceId: number;
      version: number;
      source: 'question_bank' | 'ai_generated';
      generatedAt: string;
      submitted: boolean;
      questions: ResourceQuizQuestionSpec[];
    }
  >();
  latestQuizSessionKey = new Map<string, string>();
  private nextDynamicQuestionId = 20001;

  getNextDynamicQuestionId(): number {
    return this.nextDynamicQuestionId;
  }

  setNextDynamicQuestionId(next: number): void {
    this.nextDynamicQuestionId = Math.max(20001, Math.floor(next));
  }

  allocateDynamicQuestionIds(count: number): number {
    const start = this.nextDynamicQuestionId;
    this.nextDynamicQuestionId += Math.max(1, count);
    return start;
  }

  getCombinedQuizPool(resourceId: number, resourceTitle: string, skillName: string): ResourceQuizQuestionSpec[] {
    const base = getBaseQuestionPoolForResource(resourceTitle, skillName);
    const dynamic = this.dynamicQuizPool.get(resourceId) ?? [];
    return [...base, ...dynamic];
  }

  getExistingQuizStemsForResource(userId: number, resourceId: number, resourceTitle: string, skillName: string): string[] {
    const pool = this.getCombinedQuizPool(resourceId, resourceTitle, skillName);
    const texts = pool.map((q) => q.question_text);
    return texts;
  }

  private getQuizKey(userId: number, resourceId: number): string {
    return `${userId}:${resourceId}`;
  }

  private serializeQuizSession(
    session: {
      sessionId: string;
      version: number;
      source: 'question_bank' | 'ai_generated';
      generatedAt: string;
      questions: ResourceQuizQuestionSpec[];
    },
    resource: LearningResourceRecord,
    skillName: string,
    userId: number,
    poolSize: number,
  ) {
    const attempts = this.resourceQuizAttempts.filter(
      (a) => a.user_id === userId && a.resource_id === resource.id,
    );
    const bestPct =
      attempts.length > 0 ? Math.max(...attempts.map((a) => a.score_pct)) : null;

    return {
      quiz_session_id: session.sessionId,
      question_set_version: session.version,
      source: session.source,
      generated_at: session.generatedAt,
      pool_size: poolSize,
      resource_id: resource.id,
      resource_title: resource.title,
      skill_name: skillName,
      provider: resource.provider,
      pass_threshold_pct: 60,
      attempts_count: attempts.length,
      best_score_pct: bestPct,
      questions: session.questions.map((q) => ({
        id: q.id,
        question_text: q.question_text,
        options: q.options.map((o) => ({
          option_label: o.option_label,
          option_text: o.option_text,
        })),
      })),
    };
  }

  createGeneratedQuizSession(
    resourceId: number,
    userId: number,
    newQuestions: ResourceQuizQuestionSpec[],
  ) {
    const resource = this.resources.find((r) => r.id === resourceId);
    if (!resource) return null;
    const skill = this.skills.find((s) => s.id === resource.skill_id);
    const skillName = skill?.name ?? '';

    const existingDyn = this.dynamicQuizPool.get(resourceId) ?? [];
    this.dynamicQuizPool.set(resourceId, [...existingDyn, ...newQuestions]);

    const key = this.getQuizKey(userId, resourceId);
    const nextVersion = (this.resourceQuizVersion.get(key) ?? 0) + 1;
    this.resourceQuizVersion.set(key, nextVersion);

    const sessionId = crypto.randomUUID();
    const session = {
      sessionId,
      userId,
      resourceId,
      version: nextVersion,
      source: 'ai_generated' as const,
      generatedAt: new Date().toISOString(),
      submitted: false,
      questions: newQuestions,
    };
    this.activeQuizSessions.set(sessionId, session);
    this.latestQuizSessionKey.set(key, sessionId);

    const poolSize = this.getCombinedQuizPool(resourceId, resource.title, skillName).length;
    return this.serializeQuizSession(session, resource, skillName, userId, poolSize);
  }

  getPermissionsForRole(role: 'student' | 'admin'): string[] {
    return this.roles.find((r) => r.name === role)?.permissions ?? [];
  }

  getProfile(userId: number): StudentProfileRecord | null {
    return this.profiles.find((p) => p.user_id === userId) ?? null;
  }

  getPreferences(userId: number): UserPreferenceRecord {
    let pref = this.preferences.find((p) => p.user_id === userId);
    if (!pref) {
      pref = {
        user_id: userId,
        theme_mode: 'light',
        email_notifications: true,
        assessment_reminders: true,
        roadmap_reminders: true,
      };
      this.preferences.push(pref);
    }
    return pref;
  }

  getCompletedAssessmentsCount(userId: number): number {
    return this.results.filter((r) => r.user_id === userId).length;
  }

  getCompletedActivitiesCount(userId: number): number {
    return this.activityProgress.filter(
      (p) => p.user_id === userId && p.progress_status === 'completed',
    ).length;
  }

  serializeUser(user: UserRecord) {
    const profile = this.getProfile(user.id);
    const roleTitle = profile?.selected_career_role_id
      ? this.careerRoles.find((r) => r.id === profile.selected_career_role_id)?.title ?? null
      : null;
    const pref = this.getPreferences(user.id);
    const badges = profile
      ? computeEarnedBadges({
          xpTotal: profile.xp_total,
          completedAssessments: this.getCompletedAssessmentsCount(user.id),
          completedActivities: this.getCompletedActivitiesCount(user.id),
          streakDays: profile.streak_days,
        })
      : [];

    return {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      is_active: user.is_active,
      is_sample_data: user.is_sample_data,
      last_login_at: user.last_login_at,
      permissions: this.getPermissionsForRole(user.role),
      badges,
      profile: profile
        ? {
            id: profile.id,
            selected_career_role_id: profile.selected_career_role_id,
            selected_career_role_title: roleTitle,
            university_name: profile.university_name,
            degree_program: profile.degree_program,
            academic_year: profile.academic_year,
            student_id_number: profile.student_id_number,
            phone: profile.phone,
            bio: profile.bio,
            avatar_url: profile.avatar_url,
            xp_total: profile.xp_total,
            current_level: profile.current_level,
            streak_days: profile.streak_days,
            last_activity_date: profile.last_activity_date,
            onboarding_completed: profile.onboarding_completed,
          }
        : null,
      preferences: {
        theme_mode: pref.theme_mode,
        email_notifications: pref.email_notifications,
        assessment_reminders: pref.assessment_reminders,
        roadmap_reminders: pref.roadmap_reminders,
      },
    };
  }

  getActiveQaRole(): CareerRoleRecord {
    return (
      this.careerRoles.find((r) => r.is_active && r.status === 'active') ??
      this.careerRoles[0]
    );
  }

  runExtractionForJd(jd: JobDescriptionRecord, autoApprove: boolean, reviewerId: number | null) {
    const roleSkills = this.skills
      .filter((s) => s.career_role_id === jd.career_role_id && s.is_active)
      .map((s) => ({
        id: s.id,
        name: s.name,
        normalized_name: s.normalized_name,
        synonyms: this.synonyms
          .filter((syn) => syn.skill_id === s.id)
          .map((syn) => ({
            synonym: syn.synonym,
            normalized_synonym: syn.normalized_synonym,
          })),
      }));

    // Remove previous extractions for this JD if re-running
    this.extractedSkills = this.extractedSkills.filter((e) => e.job_description_id !== jd.id);

    const matches = extractSkillsFromText(jd.original_text, roleSkills);
    const nowIso = new Date().toISOString();
    const created: ExtractedSkillRecord[] = [];
    for (const m of matches) {
      const rec: ExtractedSkillRecord = {
        id: this.nextId(),
        job_description_id: jd.id,
        skill_id: m.skill_id,
        raw_term: m.raw_term,
        matched_method: m.matched_method,
        confidence_score: m.confidence_score,
        emphasis_label: m.emphasis_label,
        emphasis_score: m.emphasis_score,
        source_excerpt: m.source_excerpt,
        review_status: autoApprove ? 'approved' : 'pending_review',
        review_notes: null,
        reviewed_by: autoApprove ? reviewerId : null,
        reviewed_at: autoApprove ? nowIso : null,
        updated_at: nowIso,
      };
      this.extractedSkills.push(rec);
      created.push(rec);
    }
    jd.processing_status = autoApprove ? 'approved' : 'processed';
    jd.cleaned_text = jd.original_text.trim().replace(/\s+/g, ' ');
    return created;
  }

  recalculateRoleWeights(careerRoleId: number, autoApprove: boolean, approverId: number | null, referenceDateIso = '2026-12-01') {
    const roleSkills = this.skills.filter((s) => s.career_role_id === careerRoleId && s.is_active);
    const jdById = new Map(this.jobDescriptions.map((j) => [j.id, j]));
    const extractions = this.extractedSkills
      .filter((e) => jdById.get(e.job_description_id)?.career_role_id === careerRoleId)
      .map((e) => ({
        skill_id: e.skill_id,
        review_status: e.review_status,
        emphasis_score: e.emphasis_score,
        published_or_collected_date:
          jdById.get(e.job_description_id)?.published_or_collected_date ?? referenceDateIso,
        job_description_id: e.job_description_id,
      }));

    const calculated = calculateFrameworkWeights(
      roleSkills.map((s) => ({ id: s.id, name: s.name })),
      extractions,
      referenceDateIso,
    );
    const nowIso = new Date().toISOString();

    for (const calc of calculated) {
      let existing = this.weights.find(
        (w) => w.career_role_id === careerRoleId && w.skill_id === calc.skill_id,
      );
      if (!existing) {
        existing = {
          id: this.nextId(),
          career_role_id: careerRoleId,
          skill_id: calc.skill_id,
          jd_occurrence_count: calc.jd_occurrence_count,
          frequency_norm: calc.frequency_norm,
          recency_norm: calc.recency_norm,
          emphasis_norm: calc.emphasis_norm,
          calculated_weight: calc.calculated_weight,
          normalized_weight: calc.normalized_weight,
          methodology_note: METHODOLOGY_NOTE,
          review_status: autoApprove ? 'approved' : 'pending_review',
          approved_by: autoApprove ? approverId : null,
          approved_at: autoApprove ? nowIso : null,
        };
        this.weights.push(existing);
      } else {
        existing.jd_occurrence_count = calc.jd_occurrence_count;
        existing.frequency_norm = calc.frequency_norm;
        existing.recency_norm = calc.recency_norm;
        existing.emphasis_norm = calc.emphasis_norm;
        existing.calculated_weight = calc.calculated_weight;
        if (existing.review_status !== 'overridden') {
          existing.normalized_weight = calc.normalized_weight;
          if (autoApprove) {
            existing.review_status = 'approved';
            existing.approved_by = approverId;
            existing.approved_at = nowIso;
          } else {
            existing.review_status = 'pending_review';
          }
        }
      }
    }

    return this.weights.filter((w) => w.career_role_id === careerRoleId);
  }

  buildSkillGapSummary(userId: number, careerRoleId: number) {
    const role = this.careerRoles.find((r) => r.id === careerRoleId) ?? this.getActiveQaRole();
    const roleSkills = this.skills
      .filter((s) => s.career_role_id === role.id && s.is_active)
      .sort((a, b) => a.category_id - b.category_id || a.id - b.id);
    const roleCategories = this.categories
      .filter((c) => c.career_role_id === role.id)
      .sort((a, b) => a.display_order - b.display_order);

    const approvedWeights = new Map<number, IndustrySkillWeightRecord>();
    for (const w of this.weights) {
      if (
        w.career_role_id === role.id &&
        (w.review_status === 'approved' || w.review_status === 'overridden')
      ) {
        approvedWeights.set(w.skill_id, w);
      }
    }

    // Aggregate latest assessed evidence per skill across ALL submitted attempts for this user & role
    const roleResults = [...this.results]
      .filter((r) => r.user_id === userId && r.career_role_id === role.id)
      .sort((a, b) => b.evaluated_at.localeCompare(a.evaluated_at) || b.id - a.id);
    const latestResult = roleResults[0] ?? null;

    const attemptsById = new Map(this.attempts.map((a) => [a.id, a]));
    const aggregated = aggregateSkillEvidence(
      roleResults.map((r) => ({
        id: r.id,
        attempt_id: r.attempt_id,
        evaluated_at: r.evaluated_at,
        attempt_scope: attemptsById.get(r.attempt_id)?.category_id ? 'category' : 'full',
        objective_score_pct: r.objective_score_pct,
        scenario_score_pct: r.scenario_score_pct,
        skill_results: r.skill_results,
      })),
    );

    const assessedPairs: Array<[number | null, number]> = [];
    const skillComparisons = roleSkills.map((skill) => {
      const cat = roleCategories.find((c) => c.id === skill.category_id);
      const wRec = approvedWeights.get(skill.id);
      const weight = wRec ? round2(wRec.normalized_weight) : null;
      const weightStatus: 'approved' | 'pending_approval' =
        wRec !== undefined ? 'approved' : 'pending_approval';
      const ev = aggregated.bySkillId.get(skill.id) ?? null;
      const studentScorePct = ev ? round2(ev.score_pct) : null;
      const status = classifySkillStatus(studentScorePct);
      const meetsTarget = computeMeetsTarget(studentScorePct, skill.target_score_pct);
      const gapValue =
        studentScorePct !== null ? round2(skill.target_score_pct - studentScorePct) : null;

      if (studentScorePct !== null && weight !== null && weight > 0) {
        assessedPairs.push([weight, studentScorePct / 100.0]);
      }

      // Unassessed skills never receive an arbitrary priority_score; demonstrated gaps use real gap × weight
      const priorityScore =
        studentScorePct === null
          ? 0
          : weight !== null
            ? round2(Math.max(0, skill.target_score_pct - studentScorePct) * (weight / 10))
            : round2(Math.max(0, skill.target_score_pct - studentScorePct));

      return {
        skill_id: skill.id,
        skill_name: skill.name,
        category_id: skill.category_id,
        category_name: cat?.name ?? 'General',
        skill_type: skill.skill_type,
        student_score_pct: studentScorePct,
        industry_target_pct: round2(skill.target_score_pct),
        industry_weight: weight,
        weight_status: weightStatus,
        gap_value: gapValue,
        meets_target: meetsTarget,
        assessment_status: status,
        priority_score: priorityScore,
        source_attempt_id: ev?.source_attempt_id ?? null,
        assessed_at: ev?.assessed_at ?? null,
        attempt_scope: ev?.attempt_scope ?? null,
        explanation: buildExplanationForSkill({
          skillName: skill.name,
          studentScorePct,
          industryTargetPct: skill.target_score_pct,
          status,
        }),
      };
    });

    const statusCounts: Record<string, number> = {
      strong: 0,
      good: 0,
      needs_improvement: 0,
      missing_skill: 0,
      not_yet_assessed: 0,
    };
    for (const sc of skillComparisons) {
      statusCounts[sc.assessment_status] = (statusCounts[sc.assessment_status] ?? 0) + 1;
    }

    const categoryComparisons = roleCategories.map((cat) => {
      const catSkills = skillComparisons.filter((s) => s.category_id === cat.id);
      const assessed = catSkills.filter((s) => s.student_score_pct !== null);
      const fullTarget =
        catSkills.length > 0
          ? round2(catSkills.reduce((sum, s) => sum + s.industry_target_pct, 0) / catSkills.length)
          : 75;
      const avgTarget =
        assessed.length > 0
          ? round2(assessed.reduce((sum, s) => sum + s.industry_target_pct, 0) / assessed.length)
          : fullTarget;
      const avgScore =
        assessed.length > 0
          ? round2(
              assessed.reduce((sum, s) => sum + (s.student_score_pct ?? 0), 0) / assessed.length,
            )
          : null;
      return {
        category_id: cat.id,
        category_name: cat.name,
        category_type: cat.category_type,
        student_score_pct: avgScore,
        industry_requirement_pct: avgTarget,
        category_full_target_pct: fullTarget,
        assessed_skills_count: assessed.length,
        total_skills_count: catSkills.length,
        delta: avgScore !== null ? round2(avgScore - avgTarget) : null,
        meets_target: avgScore !== null ? avgScore >= avgTarget : null,
        status: classifySkillStatus(avgScore),
      };
    });

    const assessedCategories = categoryComparisons.filter((c) => c.student_score_pct !== null).length;
    const activeRoadmap = this.roadmaps.find(
      (rm) => rm.user_id === userId && rm.career_role_id === role.id && rm.is_active,
    );
    const roadmapCompletionPct = activeRoadmap?.overall_progress_pct ?? 0;

    const industrySkillMatchPct = computeIndustrySkillMatch(assessedPairs);
    const readiness = computeCareerReadinessScore({
      industrySkillMatchPct,
      assessedCategories,
      totalCategories: roleCategories.length,
      scenarioScorePct: aggregated.latestScenarioScorePct,
      roadmapCompletionPct,
    });

    const strengths = skillComparisons.filter(
      (s) => s.assessment_status === 'strong' || s.assessment_status === 'good',
    );
    const weaknesses = skillComparisons.filter(
      (s) => s.assessment_status === 'needs_improvement',
    );
    const missingSkills = skillComparisons.filter(
      (s) => s.assessment_status === 'missing_skill',
    );
    const unassessedSkills = skillComparisons.filter(
      (s) => s.assessment_status === 'not_yet_assessed',
    );

    // Demonstrated gaps only — never mix unassessed skills into priority_gaps
    const priorityGaps = [...missingSkills, ...weaknesses].sort(
      (a, b) =>
        b.priority_score - a.priority_score ||
        (b.industry_weight ?? -1) - (a.industry_weight ?? -1),
    );

    // Separate list of unassessed skills ranked strictly by approved industry weight
    const unassessedPriorities = [...unassessedSkills].sort(
      (a, b) =>
        (b.industry_weight ?? -1) - (a.industry_weight ?? -1) ||
        a.skill_name.localeCompare(b.skill_name),
    );

    return {
      career_role_id: role.id,
      career_role_title: role.title,
      has_assessment_evidence: aggregated.bySkillId.size > 0,
      latest_attempt_id: latestResult?.attempt_id ?? null,
      assessment_date: latestResult?.evaluated_at ?? null,
      evidence_attempt_ids: aggregated.evidenceAttemptIds,
      scoring_methodology_version: SCORING_METHODOLOGY_VERSION,
      industry_skill_match_pct: industrySkillMatchPct,
      career_readiness_score: readiness.score,
      readiness_breakdown: readiness.breakdown,
      status_counts: statusCounts,
      category_comparisons: categoryComparisons,
      skill_comparisons: skillComparisons,
      strengths,
      weaknesses,
      missing_skills: missingSkills,
      unassessed_skills: unassessedSkills,
      unassessed_priorities: unassessedPriorities,
      priority_gaps: priorityGaps,
      methodology_notes: CAREER_READINESS_METHODOLOGY_DOC,
    };
  }

  gradeAndFinalizeAttempt(attempt: AssessmentAttemptRecord): AssessmentResultRecord {
    if (attempt.status !== 'in_progress') {
      throw new Error(`Cannot submit assessment attempt in status '${attempt.status}'.`);
    }

    const nowIso = new Date().toISOString();
    const attemptQuestions = attempt.question_ids
      .map((qid) => this.questions.find((q) => q.id === qid))
      .filter((q): q is QuestionRecord => q !== undefined);

    const ansByQ = new Map<number, StudentAnswerRecord>();
    for (const a of this.answers) {
      if (a.attempt_id === attempt.id) ansByQ.set(a.question_id, a);
    }

    let correctCount = 0;
    let answeredCount = 0;
    let pointsEarned = 0;
    let pointsPossible = 0;
    let objPointsEarned = 0;
    let objPointsPossible = 0;
    let scenPointsEarned = 0;
    let scenPointsPossible = 0;

    const skillBuckets = new Map<
      number,
      {
        answered: number;
        correct: number;
        pointsEarned: number;
        pointsPossible: number;
        skill: SkillRecord;
        catName: string;
      }
    >();
    const catBuckets = new Map<
      number,
      {
        answered: number;
        correct: number;
        pointsEarned: number;
        pointsPossible: number;
        catName: string;
      }
    >();

    for (const q of attemptQuestions) {
      const ans = ansByQ.get(q.id);
      const isAnswered =
        ans?.selected_option_id !== null && ans?.selected_option_id !== undefined;

      const skill = this.skills.find((s) => s.id === q.skill_id);
      const cat = this.categories.find((c) => c.id === q.category_id);

      // Ensure bucket exists so unanswered skills/categories are transparently recorded as null
      if (skill && !skillBuckets.has(skill.id)) {
        skillBuckets.set(skill.id, {
          answered: 0,
          correct: 0,
          pointsEarned: 0,
          pointsPossible: 0,
          skill,
          catName: cat?.name ?? 'General',
        });
      }
      if (!catBuckets.has(q.category_id)) {
        catBuckets.set(q.category_id, {
          answered: 0,
          correct: 0,
          pointsEarned: 0,
          pointsPossible: 0,
          catName: cat?.name ?? 'General',
        });
      }

      // Unanswered questions are excluded from ALL scoring denominators (never counted as 0%)
      if (!isAnswered) {
        continue;
      }

      const correctOpt = this.options.find((o) => o.question_id === q.id && o.is_correct);
      const isCorrect = correctOpt?.id === ans.selected_option_id;
      const pts = q.points > 0 ? q.points : 1;

      answeredCount += 1;
      pointsPossible += pts;
      if (isCorrect) {
        correctCount += 1;
        pointsEarned += pts;
      }

      if (q.question_type === 'scenario_based') {
        scenPointsPossible += pts;
        if (isCorrect) scenPointsEarned += pts;
      } else {
        objPointsPossible += pts;
        if (isCorrect) objPointsEarned += pts;
      }

      if (skill) {
        const sb = skillBuckets.get(skill.id)!;
        sb.answered += 1;
        sb.pointsPossible += pts;
        if (isCorrect) {
          sb.correct += 1;
          sb.pointsEarned += pts;
        }
      }

      const cb = catBuckets.get(q.category_id)!;
      cb.answered += 1;
      cb.pointsPossible += pts;
      if (isCorrect) {
        cb.correct += 1;
        cb.pointsEarned += pts;
      }
    }

    if (answeredCount === 0 || pointsPossible <= 0) {
      throw new Error('Cannot submit assessment without at least one answered question.');
    }

    const overallScorePct = round2((pointsEarned / pointsPossible) * 100.0);
    const objectiveScorePct =
      objPointsPossible > 0 ? round2((objPointsEarned / objPointsPossible) * 100.0) : null;
    const scenarioScorePct =
      scenPointsPossible > 0 ? round2((scenPointsEarned / scenPointsPossible) * 100.0) : null;

    const approvedWeights = new Map<number, number>();
    for (const w of this.weights) {
      if (
        w.career_role_id === attempt.career_role_id &&
        (w.review_status === 'approved' || w.review_status === 'overridden')
      ) {
        approvedWeights.set(w.skill_id, w.normalized_weight);
      }
    }

    const assessedPairs: Array<[number | null, number]> = [];
    const skillResults: SkillAssessmentResultRecord[] = [];
    for (const [, bucket] of skillBuckets) {
      const scorePct =
        bucket.pointsPossible > 0
          ? round2((bucket.pointsEarned / bucket.pointsPossible) * 100.0)
          : null;
      const approvedWeight = approvedWeights.get(bucket.skill.id) ?? null;
      const weight = approvedWeight !== null ? round2(approvedWeight) : null;
      const status = classifySkillStatus(scorePct);
      const meetsTarget = computeMeetsTarget(scorePct, bucket.skill.target_score_pct);
      if (scorePct !== null && weight !== null && weight > 0) {
        assessedPairs.push([weight, scorePct / 100.0]);
      }
      skillResults.push({
        skill_id: bucket.skill.id,
        skill_name_snapshot: bucket.skill.name,
        category_name_snapshot: bucket.catName,
        target_score_pct_snapshot: round2(bucket.skill.target_score_pct),
        questions_total: bucket.answered,
        questions_correct: bucket.correct,
        score_pct: scorePct,
        industry_weight_snapshot: weight,
        gap_value:
          scorePct !== null ? round2(bucket.skill.target_score_pct - scorePct) : null,
        meets_target: meetsTarget,
        assessment_status: status,
        explanation: buildExplanationForSkill({
          skillName: bucket.skill.name,
          studentScorePct: scorePct,
          industryTargetPct: bucket.skill.target_score_pct,
          status,
        }),
      });
    }

    const categoryBreakdown = Array.from(catBuckets.entries()).map(([catId, b]) => {
      const scorePct =
        b.pointsPossible > 0 ? round2((b.pointsEarned / b.pointsPossible) * 100.0) : null;
      return {
        category_id: catId,
        category_name: b.catName,
        score_pct: scorePct,
        correct_count: b.correct,
        total_questions: b.answered,
        status: classifySkillStatus(scorePct),
      };
    });

    const totalCategories = this.categories.filter(
      (c) => c.career_role_id === attempt.career_role_id,
    ).length;
    const activeRoadmap = this.roadmaps.find(
      (rm) => rm.user_id === attempt.user_id && rm.career_role_id === attempt.career_role_id && rm.is_active,
    );

    const industrySkillMatchPct = computeIndustrySkillMatch(assessedPairs);
    const readiness = computeCareerReadinessScore({
      industrySkillMatchPct,
      assessedCategories: categoryBreakdown.filter((c) => c.score_pct !== null).length,
      totalCategories,
      scenarioScorePct,
      roadmapCompletionPct: activeRoadmap?.overall_progress_pct ?? 0,
    });

    const xpAwarded = Math.max(40, Math.round(overallScorePct * 1.2) + correctCount * 3);
    const startedMs = new Date(attempt.started_at).getTime();
    const durationSeconds =
      attempt.duration_seconds ?? Math.max(30, Math.round((Date.now() - startedMs) / 1000));

    attempt.status = 'submitted';
    attempt.submitted_at = nowIso;
    attempt.duration_seconds = durationSeconds;
    attempt.answered_count = answeredCount;

    const result: AssessmentResultRecord = {
      id: this.nextId(),
      attempt_id: attempt.id,
      user_id: attempt.user_id,
      career_role_id: attempt.career_role_id,
      evaluated_at: nowIso,
      duration_seconds: durationSeconds,
      overall_score_pct: overallScorePct,
      objective_score_pct: objectiveScorePct,
      scenario_score_pct: scenarioScorePct,
      correct_count: correctCount,
      total_questions: attemptQuestions.length,
      answered_count: answeredCount,
      points_earned: pointsEarned,
      points_possible: pointsPossible,
      industry_skill_match_pct: industrySkillMatchPct,
      career_readiness_score: readiness.score,
      scoring_methodology_version: SCORING_METHODOLOGY_VERSION,
      readiness_breakdown: {
        ...readiness.breakdown,
        objective_score_pct: objectiveScorePct !== null ? objectiveScorePct : 'not_yet_assessed',
        attempt_scope: attempt.category_id ? 'category' : 'full',
      },
      category_breakdown: categoryBreakdown,
      calculation_notes:
        'Unanswered questions and unassessed skills are excluded from all scoring denominators (never treated as zero). Objective and scenario scores are null when not answered. Points weighting is applied consistently.',
      xp_awarded: xpAwarded,
      skill_results: skillResults,
    };

    this.results.push(result);

    const profile = this.getProfile(attempt.user_id);
    if (profile) {
      profile.xp_total += xpAwarded;
      profile.current_level = 1 + Math.floor(profile.xp_total / 300);
      const today = new Date().toISOString().slice(0, 10);
      if (profile.last_activity_date !== today) {
        profile.streak_days = computeNextStreakDays(
          profile.last_activity_date,
          profile.streak_days,
          today,
        );
        profile.last_activity_date = today;
      }
    }

    return result;
  }

  generateOrRefreshRoadmap(userId: number, careerRoleId: number): LearningRoadmapRecord | null {
    const gapSummary = this.buildSkillGapSummary(userId, careerRoleId);
    if (!gapSummary.has_assessment_evidence) {
      return null;
    }

    const nowIso = new Date().toISOString();
    const roleSkillsById = new Map(
      this.skills
        .filter((s) => s.career_role_id === careerRoleId && s.is_active)
        .map((s) => [s.id, s]),
    );

    const skillInputs = gapSummary.skill_comparisons.map((sc) => {
      const skillRec = roleSkillsById.get(sc.skill_id);
      const res = this.resources.find(
        (r) => r.skill_id === sc.skill_id && r.availability_status === 'available',
      );
      return {
        skill_id: sc.skill_id,
        skill_name: sc.skill_name,
        category_name: sc.category_name,
        skill_type: sc.skill_type,
        target_competency_level: skillRec?.target_competency_level ?? 'intermediate',
        student_score_pct: sc.student_score_pct,
        industry_target_pct: sc.industry_target_pct,
        industry_weight: sc.industry_weight ?? 0,
        gap_value: sc.gap_value,
        assessment_status: sc.assessment_status,
        priority_score: sc.priority_score,
        explanation: sc.explanation,
        resource_title: res?.title ?? null,
        resource_provider: res?.provider ?? null,
        resource_type: res?.resource_type ?? null,
        resource_duration: res?.estimated_duration ?? null,
        resource_description: res?.description ?? null,
      };
    });

    const stagePlans = buildPersonalizedRoadmapPlan({
      careerRoleTitle: gapSummary.career_role_title,
      skills: skillInputs,
    });

    const levelLabel = determineLearningLevelLabel(gapSummary.industry_skill_match_pct);

    // Reuse existing single active roadmap for (userId, careerRoleId) to avoid duplicates
    let roadmap =
      this.roadmaps.find(
        (rm) => rm.user_id === userId && rm.career_role_id === careerRoleId && rm.is_active,
      ) ?? null;

    if (!roadmap) {
      roadmap = {
        id: this.nextId(),
        user_id: userId,
        career_role_id: careerRoleId,
        based_on_attempt_id: gapSummary.latest_attempt_id,
        title: `Personalized ${gapSummary.career_role_title} Roadmap`,
        current_learning_level: levelLabel,
        is_active: true,
        overall_progress_pct: 0,
        last_refreshed_at: nowIso,
      };
      this.roadmaps.push(roadmap);
    } else {
      roadmap.based_on_attempt_id = gapSummary.latest_attempt_id;
      roadmap.title = `Personalized ${gapSummary.career_role_title} Roadmap`;
      roadmap.current_learning_level = levelLabel;
      roadmap.last_refreshed_at = nowIso;
    }

    const existingActivitiesBySkill = new Map<number, RoadmapActivityRecord>();
    for (const act of this.roadmapActivities) {
      if (act.roadmap_id === roadmap.id) {
        existingActivitiesBySkill.set(act.skill_id, act);
      }
    }

    const activeSkillIds = new Set<number>();

    for (const plan of stagePlans) {
      activeSkillIds.add(plan.skill_id);
      const res = this.resources.find(
        (r) => r.skill_id === plan.skill_id && r.availability_status === 'available',
      );
      let activity = existingActivitiesBySkill.get(plan.skill_id);

      if (activity) {
        activity.primary_resource_id = res?.id ?? null;
        activity.stage_order = plan.stage_order;
        activity.phase_order = plan.phase_order;
        activity.phase_label = plan.phase_label;
        activity.title = plan.title;
        activity.why_important = plan.why_important;
        activity.recommended_activity = plan.recommended_activity;
        activity.learning_activities = plan.learning_activities;
        activity.practical_tasks = plan.practical_tasks;
        activity.current_competency = plan.current_competency;
        activity.target_competency = plan.target_competency;
        activity.current_score_pct = plan.current_score_pct;
        activity.target_score_pct = plan.target_score_pct;
        activity.gap_value = plan.gap_value;
        activity.industry_weight = plan.industry_weight;
        activity.priority_level = plan.priority_level;
        activity.rationale = plan.rationale;
        activity.xp_reward = plan.xp_reward;
        activity.estimated_hours = plan.estimated_hours;
      } else {
        activity = {
          id: this.nextId(),
          roadmap_id: roadmap.id,
          skill_id: plan.skill_id,
          primary_resource_id: res?.id ?? null,
          stage_order: plan.stage_order,
          phase_order: plan.phase_order,
          phase_label: plan.phase_label,
          title: plan.title,
          why_important: plan.why_important,
          recommended_activity: plan.recommended_activity,
          learning_activities: plan.learning_activities,
          practical_tasks: plan.practical_tasks,
          current_competency: plan.current_competency,
          target_competency: plan.target_competency,
          current_score_pct: plan.current_score_pct,
          target_score_pct: plan.target_score_pct,
          gap_value: plan.gap_value,
          industry_weight: plan.industry_weight,
          priority_level: plan.priority_level,
          rationale: plan.rationale,
          xp_reward: plan.xp_reward,
          estimated_hours: plan.estimated_hours,
        };
        this.roadmapActivities.push(activity);
      }

      const existingProg = this.activityProgress.find(
        (p) => p.user_id === userId && p.activity_id === activity!.id,
      );
      if (!existingProg) {
        this.activityProgress.push({
          user_id: userId,
          activity_id: activity.id,
          progress_status: 'not_started',
          progress_pct: 0,
          self_reported: true,
          completed_task_ids: [],
          xp_awarded_flag: false,
          student_notes: null,
          started_at: null,
          completed_at: null,
          updated_at: nowIso,
        });
      }
    }

    // Reorder any preserved activity whose skill is no longer in the generated plan (never delete saved progress/notes)
    let nextTailOrder = stagePlans.length + 1;
    for (let i = this.roadmapActivities.length - 1; i >= 0; i--) {
      const act = this.roadmapActivities[i];
      if (act.roadmap_id !== roadmap.id || activeSkillIds.has(act.skill_id)) continue;
      const prog = this.activityProgress.find(
        (p) => p.user_id === userId && p.activity_id === act.id,
      );
      const hasSavedWork =
        prog &&
        (prog.progress_status !== 'not_started' ||
          prog.progress_pct > 0 ||
          prog.completed_task_ids.length > 0 ||
          Boolean(prog.student_notes?.trim()));
      if (hasSavedWork) {
        act.stage_order = nextTailOrder++;
        act.phase_order = 4;
        act.phase_label = 'Mastery & Polish';
      } else {
        this.roadmapActivities.splice(i, 1);
      }
    }

    const stats = computeRoadmapSummaryStats(
      this.roadmapActivities
        .filter((a) => a.roadmap_id === roadmap!.id)
        .map((a) => {
          const p = this.activityProgress.find(
            (row) => row.user_id === userId && row.activity_id === a.id,
          );
          return {
            id: a.id,
            progress_status: p?.progress_status ?? 'not_started',
            progress_pct: p?.progress_pct ?? 0,
          };
        }),
    );
    roadmap.overall_progress_pct = stats.overall_progress_pct;

    return roadmap;
  }

  getActiveRoadmapForRole(userId: number, careerRoleId: number): LearningRoadmapRecord | null {
    const gapSummary = this.buildSkillGapSummary(userId, careerRoleId);
    if (!gapSummary.has_assessment_evidence) {
      return null;
    }
    const existing = this.roadmaps.find(
      (rm) => rm.user_id === userId && rm.career_role_id === careerRoleId && rm.is_active,
    );
    if (existing) return existing;
    return this.generateOrRefreshRoadmap(userId, careerRoleId);
  }

  updateActivityProgress(
    userId: number,
    activityId: number,
    progressStatus: 'not_started' | 'in_progress' | 'completed',
    progressPct: number,
    studentNotes?: string | null,
    completedTaskIds?: string[],
  ) {
    const act = this.roadmapActivities.find((a) => a.id === activityId);
    if (!act) return null;

    // Strict ownership verification: activity's parent roadmap must belong to userId
    const parentRoadmap = this.roadmaps.find((r) => r.id === act.roadmap_id);
    if (!parentRoadmap || parentRoadmap.user_id !== userId) {
      return null;
    }

    let record = this.activityProgress.find(
      (p) => p.user_id === userId && p.activity_id === activityId,
    );
    const validTaskIds = new Set(act.practical_tasks.map((t) => t.id));
    const sanitizedTaskIds =
      completedTaskIds !== undefined
        ? Array.from(new Set(completedTaskIds.filter((id) => validTaskIds.has(id))))
        : undefined;

    const nowIso = new Date().toISOString();
    const normalizedPct =
      progressStatus === 'completed'
        ? 100
        : progressStatus === 'not_started'
          ? 0
          : Math.max(0, Math.min(99, Math.round(progressPct)));

    if (!record) {
      record = {
        user_id: userId,
        activity_id: activityId,
        progress_status: progressStatus,
        progress_pct: normalizedPct,
        self_reported: true,
        completed_task_ids:
          sanitizedTaskIds ?? (progressStatus === 'completed' ? Array.from(validTaskIds) : []),
        xp_awarded_flag: false,
        student_notes: studentNotes ?? null,
        started_at: progressStatus !== 'not_started' ? nowIso : null,
        completed_at: progressStatus === 'completed' ? nowIso : null,
        updated_at: nowIso,
      };
      this.activityProgress.push(record);
    } else {
      record.progress_status = progressStatus;
      record.progress_pct = normalizedPct;
      record.self_reported = true;
      if (sanitizedTaskIds !== undefined) {
        record.completed_task_ids = sanitizedTaskIds;
      } else if (progressStatus === 'completed') {
        record.completed_task_ids = Array.from(validTaskIds);
      } else if (progressStatus === 'not_started') {
        record.completed_task_ids = [];
      }
      if (studentNotes !== undefined) record.student_notes = studentNotes;
      if (progressStatus !== 'not_started' && !record.started_at) record.started_at = nowIso;
      if (progressStatus === 'completed') record.completed_at = record.completed_at ?? nowIso;
      else if (progressStatus === 'not_started') {
        record.started_at = null;
        record.completed_at = null;
      }
      record.updated_at = nowIso;
    }

    // Recompute roadmap overall progress uniformly
    const stats = computeRoadmapSummaryStats(
      this.roadmapActivities
        .filter((a) => a.roadmap_id === act.roadmap_id)
        .map((sib) => {
          const p = this.activityProgress.find(
            (row) => row.user_id === userId && row.activity_id === sib.id,
          );
          return {
            id: sib.id,
            progress_status: p?.progress_status ?? 'not_started',
            progress_pct: p?.progress_pct ?? 0,
          };
        }),
    );
    parentRoadmap.overall_progress_pct = stats.overall_progress_pct;

    let xpGained = 0;
    if (progressStatus === 'completed' && !record.xp_awarded_flag) {
      xpGained = act.xp_reward;
      record.xp_awarded_flag = true;
      const profile = this.getProfile(userId);
      if (profile) {
        profile.xp_total += xpGained;
        profile.current_level = 1 + Math.floor(profile.xp_total / 300);
        const today = new Date().toISOString().slice(0, 10);
        if (profile.last_activity_date !== today) {
          profile.streak_days = computeNextStreakDays(
            profile.last_activity_date,
            profile.streak_days,
            today,
          );
          profile.last_activity_date = today;
        }
      }
    }

    return { record, xpGained, activity: act };
  }

  recordResourceVisit(userId: number, resourceId: number) {
    const resource = this.resources.find((r) => r.id === resourceId);
    if (!resource) return null;
    const nowIso = new Date().toISOString();
    let visit = this.resourceVisits.find(
      (v) => v.user_id === userId && v.resource_id === resourceId,
    );
    if (visit) {
      visit.visit_count += 1;
      visit.last_visited_at = nowIso;
    } else {
      visit = {
        user_id: userId,
        resource_id: resourceId,
        visit_count: 1,
        last_visited_at: nowIso,
      };
      this.resourceVisits.push(visit);
    }
    const existingProg = this.resourceProgress.find(
      (p) => p.user_id === userId && p.resource_id === resourceId,
    );
    if (!existingProg) {
      this.resourceProgress.push({
        user_id: userId,
        resource_id: resourceId,
        progress_status: 'in_progress',
        progress_pct: 50,
        updated_at: nowIso,
      });
    } else if (existingProg.progress_status === 'not_started') {
      existingProg.progress_status = 'in_progress';
      existingProg.progress_pct = 50;
      existingProg.updated_at = nowIso;
    }
    return this.serializeResource(resource, userId);
  }

  getResourceQuiz(resourceId: number, userId: number, options?: { fresh?: boolean }) {
    const resource = this.resources.find((r) => r.id === resourceId);
    if (!resource) return null;
    const skill = this.skills.find((s) => s.id === resource.skill_id);
    const skillName = skill?.name ?? '';
    const key = this.getQuizKey(userId, resourceId);
    const pool = this.getCombinedQuizPool(resourceId, resource.title, skillName);

    const existingSessionId = this.latestQuizSessionKey.get(key);
    const existingSession = existingSessionId
      ? this.activeQuizSessions.get(existingSessionId)
      : undefined;

    if (!options?.fresh && existingSession && !existingSession.submitted) {
      return this.serializeQuizSession(existingSession, resource, skillName, userId, pool.length);
    }

    const seen = this.seenQuizStems.get(key) ?? new Set<string>();
    const lastIds = this.lastQuizSessionIds.get(key) ?? new Set<number>();
    if (options?.fresh && existingSession) {
      const skippedIds = new Set<number>();
      for (const q of existingSession.questions) {
        seen.add(normalizeQuestionStem(q.question_text));
        skippedIds.add(q.id);
      }
      this.seenQuizStems.set(key, seen);
      this.lastQuizSessionIds.set(key, skippedIds);
      lastIds.clear();
      for (const id of skippedIds) lastIds.add(id);
    }
    const nextVersion = (this.resourceQuizVersion.get(key) ?? 0) + 1;
    this.resourceQuizVersion.set(key, nextVersion);

    const { selected, wrappedAround } = selectFreshQuizQuestions({
      pool,
      seenStems: seen,
      lastSessionIds: lastIds,
      count: 3,
      roundSeed: nextVersion - 1,
    });

    if (wrappedAround) {
      this.seenQuizStems.set(key, new Set<string>());
    }

    const sessionId = crypto.randomUUID();
    const session = {
      sessionId,
      userId,
      resourceId,
      version: nextVersion,
      source: 'question_bank' as const,
      generatedAt: new Date().toISOString(),
      submitted: false,
      questions: selected,
    };
    this.activeQuizSessions.set(sessionId, session);
    this.latestQuizSessionKey.set(key, sessionId);

    return this.serializeQuizSession(session, resource, skillName, userId, pool.length);
  }

  getActiveQuizQuestionsForSubmit(
    userId: number,
    resourceId: number,
    quizSessionId?: string,
  ): ResourceQuizQuestionSpec[] | null {
    const resource = this.resources.find((r) => r.id === resourceId);
    if (!resource) return null;
    if (quizSessionId) {
      const explicit = this.activeQuizSessions.get(quizSessionId);
      if (explicit && explicit.userId === userId && explicit.resourceId === resourceId) {
        return explicit.questions;
      }
    }
    const key = this.getQuizKey(userId, resourceId);
    const latestId = this.latestQuizSessionKey.get(key);
    const latest = latestId ? this.activeQuizSessions.get(latestId) : undefined;
    if (latest) return latest.questions;
    const skill = this.skills.find((s) => s.id === resource.skill_id);
    return getQuizQuestionsForResource(resource.title, skill?.name ?? '');
  }

  submitResourceQuiz(
    userId: number,
    resourceId: number,
    answers: Array<{ question_id: number; selected_option_label: string }>,
    quizSessionId?: string,
  ) {
    const resource = this.resources.find((r) => r.id === resourceId);
    if (!resource) return null;
    const skill = this.skills.find((s) => s.id === resource.skill_id);
    const skillName = skill?.name ?? '';

    const key = this.getQuizKey(userId, resourceId);
    const targetSession =
      (quizSessionId ? this.activeQuizSessions.get(quizSessionId) : undefined) ??
      (() => {
        const latestId = this.latestQuizSessionKey.get(key);
        return latestId ? this.activeQuizSessions.get(latestId) : undefined;
      })();

    const qs =
      targetSession && targetSession.userId === userId && targetSession.resourceId === resourceId
        ? targetSession.questions
        : getQuizQuestionsForResource(resource.title, skillName);

    const prevAttempts = this.resourceQuizAttempts.filter(
      (a) => a.user_id === userId && a.resource_id === resourceId,
    );
    const previousBestPct =
      prevAttempts.length > 0 ? Math.max(...prevAttempts.map((a) => a.score_pct)) : null;
    const alreadyPassed = prevAttempts.some((a) => a.passed);

    const graded = gradeResourceQuiz({
      questions: qs,
      answers,
      previousBestPct,
      alreadyPassed,
    });

    // Track asked stems and session IDs so subsequent quizzes serve fresh questions
    const seen = this.seenQuizStems.get(key) ?? new Set<string>();
    const sessionIds = new Set<number>();
    for (const q of qs) {
      seen.add(normalizeQuestionStem(q.question_text));
      sessionIds.add(q.id);
    }
    this.seenQuizStems.set(key, seen);
    this.lastQuizSessionIds.set(key, sessionIds);
    if (targetSession && targetSession.userId === userId && targetSession.resourceId === resourceId) {
      targetSession.submitted = true;
    }

    const nowIso = new Date().toISOString();
    const attempt: ResourceQuizAttemptRecord = {
      id: this.nextId(),
      user_id: userId,
      resource_id: resource.id,
      resource_title: resource.title,
      skill_name: skillName,
      score_pct: graded.score_pct,
      correct_count: graded.correct_count,
      total_questions: graded.total_questions,
      passed: graded.passed,
      mastery_level: graded.mastery_level,
      xp_awarded: graded.xp_awarded,
      submitted_at: nowIso,
      question_reviews: graded.question_reviews,
    };
    this.resourceQuizAttempts.push(attempt);

    // Update student XP & streak
    const profile = this.getProfile(userId);
    if (profile && graded.xp_awarded > 0) {
      profile.xp_total += graded.xp_awarded;
      profile.current_level = 1 + Math.floor(profile.xp_total / 300);
      const today = nowIso.slice(0, 10);
      if (profile.last_activity_date !== today) {
        profile.streak_days = profile.last_activity_date ? profile.streak_days + 1 : 1;
        profile.last_activity_date = today;
      }
    }

    // Record visit & update resource progress (auto-complete when passed!)
    const existingVisit = this.resourceVisits.find(
      (v) => v.user_id === userId && v.resource_id === resourceId,
    );
    if (existingVisit) {
      existingVisit.last_visited_at = nowIso;
    } else {
      this.resourceVisits.push({
        user_id: userId,
        resource_id: resourceId,
        visit_count: 1,
        last_visited_at: nowIso,
      });
    }
    const existingProg = this.resourceProgress.find(
      (p) => p.user_id === userId && p.resource_id === resourceId,
    );
    const nextStatus: 'completed' | 'in_progress' =
      graded.passed || existingProg?.progress_status === 'completed' ? 'completed' : 'in_progress';
    const nextPct = nextStatus === 'completed' ? 100 : Math.max(50, Math.round(graded.score_pct));

    if (existingProg) {
      existingProg.progress_status = nextStatus;
      existingProg.progress_pct = nextPct;
      existingProg.updated_at = nowIso;
    } else {
      this.resourceProgress.push({
        user_id: userId,
        resource_id: resourceId,
        progress_status: nextStatus,
        progress_pct: nextPct,
        updated_at: nowIso,
      });
    }

    // Also update matching active Roadmap activity for the student's selected role automatically when quiz is passed!
    if (graded.passed) {
      const activeRoleId = profile?.selected_career_role_id ?? this.getActiveQaRole().id;
      const activeRoadmap = this.roadmaps.find(
        (rm) => rm.user_id === userId && rm.career_role_id === activeRoleId && rm.is_active,
      );
      if (activeRoadmap) {
        const matchingAct = this.roadmapActivities.find(
          (a) =>
            a.roadmap_id === activeRoadmap.id &&
            (a.primary_resource_id === resourceId || a.skill_id === resource.skill_id),
        );
        if (matchingAct) {
          this.updateActivityProgress(
            userId,
            matchingAct.id,
            'completed',
            100,
            `Verified via Resource Quiz (${graded.score_pct}%).`,
          );
        }
      }
    }

    return {
      attempt,
      resource: this.serializeResource(resource, userId),
      xp_total: profile?.xp_total ?? 0,
      current_level: profile?.current_level ?? 1,
      streak_days: profile?.streak_days ?? 0,
    };
  }

  getResourceQuizPerformance(userId: number) {
    const userAttempts = this.resourceQuizAttempts.filter((a) => a.user_id === userId);
    const visitedIds = new Set(
      this.resourceVisits
        .filter((v) => v.user_id === userId)
        .map((v) => v.resource_id),
    );
    const totalResources = this.resources.filter((r) => r.availability_status !== 'archived').length;
    return computeResourceQuizPerformance({
      attempts: userAttempts,
      visitedResourceIds: visitedIds,
      totalResources,
    });
  }

  serializeResource(res: LearningResourceRecord, userId?: number) {
    const skill = this.skills.find((s) => s.id === res.skill_id);
    const cat = this.categories.find((c) => c.id === (res.category_id ?? skill?.category_id));
    const prog =
      userId !== undefined
        ? this.resourceProgress.find((p) => p.user_id === userId && p.resource_id === res.id)
        : undefined;
    const visit =
      userId !== undefined
        ? this.resourceVisits.find((v) => v.user_id === userId && v.resource_id === res.id)
        : undefined;
    const quizAttempts =
      userId !== undefined
        ? [...this.resourceQuizAttempts]
            .filter((a) => a.user_id === userId && a.resource_id === res.id)
            .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at) || b.id - a.id)
        : [];
    const quizQs = getQuizQuestionsForResource(res.title, skill?.name ?? '');
    const bestScore =
      quizAttempts.length > 0 ? Math.max(...quizAttempts.map((a) => a.score_pct)) : null;
    const latestScore = quizAttempts.length > 0 ? quizAttempts[0].score_pct : null;
    const quizPassed = quizAttempts.some((a) => a.passed);

    return {
      id: res.id,
      skill_id: res.skill_id,
      skill_name: skill?.name ?? '',
      category_id: res.category_id,
      category_name: cat?.name ?? '',
      title: res.title,
      provider: res.provider,
      resource_type: res.resource_type,
      external_url: res.external_url,
      difficulty_level: res.difficulty_level,
      estimated_duration: res.estimated_duration,
      description: res.description,
      availability_status: res.availability_status,
      progress_status: prog?.progress_status ?? 'not_started',
      progress_pct: prog?.progress_pct ?? 0,
      self_reported: true,
      quiz_question_count: quizQs.length,
      quiz_attempts_count: quizAttempts.length,
      best_quiz_score_pct: bestScore,
      latest_quiz_score_pct: latestScore,
      quiz_passed: quizPassed,
      last_visited_at: visit?.last_visited_at ?? null,
      notes_count:
        userId !== undefined
          ? this.studyNotes.filter((n) => n.user_id === userId && n.resource_id === res.id).length
          : 0,
    };
  }

  serializeStudyNote(note: StudyNoteRecord) {
    const resource =
      note.resource_id !== null ? this.resources.find((r) => r.id === note.resource_id) : undefined;
    const skillId = note.skill_id ?? resource?.skill_id ?? null;
    const skill = skillId !== null ? this.skills.find((s) => s.id === skillId) : undefined;
    return {
      id: note.id,
      user_id: note.user_id,
      title: note.title,
      content: note.content,
      resource_id: note.resource_id,
      resource_title: resource?.title ?? null,
      skill_id: skillId,
      skill_name: skill?.name ?? null,
      progress_tag: note.progress_tag,
      tags: note.tags,
      is_pinned: note.is_pinned,
      created_at: note.created_at,
      updated_at: note.updated_at,
    };
  }

  listStudyNotes(
    userId: number,
    filters: {
      search?: string;
      resourceId?: number | null;
      skillId?: number | null;
      progressTag?: string | null;
    } = {},
  ) {
    const mine = this.studyNotes.filter((n) => n.user_id === userId);
    const filtered = filterAndSortStudyNotes(mine, filters);
    return {
      notes: filtered.map((n) => this.serializeStudyNote(n)),
      stats: computeStudyNotesStats(mine),
    };
  }

  createStudyNote(
    userId: number,
    data: {
      title: string;
      content: string;
      resource_id: number | null;
      skill_id: number | null;
      progress_tag: StudyNoteProgressTag;
      tags: string[];
      is_pinned: boolean;
    },
  ) {
    const nowIso = new Date().toISOString();
    const resolvedSkillId =
      data.skill_id ??
      (data.resource_id !== null
        ? (this.resources.find((r) => r.id === data.resource_id)?.skill_id ?? null)
        : null);
    const note: StudyNoteRecord = {
      id: this.nextId(),
      user_id: userId,
      title: data.title,
      content: data.content,
      resource_id: data.resource_id,
      skill_id: resolvedSkillId,
      progress_tag: data.progress_tag,
      tags: data.tags,
      is_pinned: data.is_pinned,
      created_at: nowIso,
      updated_at: nowIso,
    };
    this.studyNotes.push(note);
    return this.serializeStudyNote(note);
  }

  updateStudyNote(
    userId: number,
    noteId: number,
    data: {
      title: string;
      content: string;
      resource_id: number | null;
      skill_id: number | null;
      progress_tag: StudyNoteProgressTag;
      tags: string[];
      is_pinned: boolean;
    },
  ) {
    const note = this.studyNotes.find((n) => n.id === noteId && n.user_id === userId);
    if (!note) return null;
    note.title = data.title;
    note.content = data.content;
    note.resource_id = data.resource_id;
    note.skill_id =
      data.skill_id ??
      (data.resource_id !== null
        ? (this.resources.find((r) => r.id === data.resource_id)?.skill_id ?? null)
        : null);
    note.progress_tag = data.progress_tag;
    note.tags = data.tags;
    note.is_pinned = data.is_pinned;
    note.updated_at = new Date().toISOString();
    return this.serializeStudyNote(note);
  }

  deleteStudyNote(userId: number, noteId: number): boolean {
    const idx = this.studyNotes.findIndex((n) => n.id === noteId && n.user_id === userId);
    if (idx === -1) return false;
    this.studyNotes.splice(idx, 1);
    return true;
  }

  serializeRoadmapActivity(act: RoadmapActivityRecord, userId: number) {
    const skill = this.skills.find((s) => s.id === act.skill_id);
    const cat = skill ? this.categories.find((c) => c.id === skill.category_id) : undefined;
    const res = act.primary_resource_id
      ? this.resources.find((r) => r.id === act.primary_resource_id)
      : undefined;
    const prog = this.activityProgress.find(
      (p) => p.user_id === userId && p.activity_id === act.id,
    );
    const linkedNotesCount = this.studyNotes.filter(
      (n) =>
        n.user_id === userId &&
        (n.skill_id === act.skill_id || (res ? n.resource_id === res.id : false)),
    ).length;

    return {
      id: act.id,
      skill_id: act.skill_id,
      skill_name: skill?.name ?? '',
      category_name: cat?.name ?? '',
      primary_resource: res ? this.serializeResource(res, userId) : null,
      stage_order: act.stage_order,
      phase_order: act.phase_order,
      phase_label: act.phase_label,
      title: act.title,
      why_important: act.why_important,
      recommended_activity: act.recommended_activity,
      learning_activities: act.learning_activities,
      practical_tasks: act.practical_tasks,
      current_competency: act.current_competency,
      target_competency: act.target_competency,
      current_score_pct: act.current_score_pct,
      target_score_pct: act.target_score_pct,
      gap_value: act.gap_value,
      industry_weight: act.industry_weight,
      priority_level: act.priority_level,
      rationale: act.rationale,
      xp_reward: act.xp_reward,
      estimated_hours: act.estimated_hours,
      progress_status: prog?.progress_status ?? 'not_started',
      progress_pct: prog?.progress_pct ?? 0,
      completed_task_ids: prog?.completed_task_ids ?? [],
      linked_notes_count: linkedNotesCount,
      self_reported: prog?.self_reported ?? true,
      student_notes: prog?.student_notes ?? null,
      started_at: prog?.started_at ?? null,
      completed_at: prog?.completed_at ?? null,
      updated_at: prog?.updated_at ?? null,
    };
  }

  serializeEmptyRoadmap(userId: number, careerRoleId: number) {
    const role = this.careerRoles.find((r) => r.id === careerRoleId) ?? this.getActiveQaRole();
    const profile = this.getProfile(userId);
    return {
      id: 0,
      career_role_id: role.id,
      career_role_title: role.title,
      has_assessment_evidence: false,
      needs_refresh: false,
      last_refreshed_at: null,
      based_on_attempt_id: null,
      industry_skill_match_pct: null,
      career_readiness_score: null,
      title: `Personalized ${role.title} Roadmap`,
      current_learning_level: 'Assessment Needed',
      overall_progress_pct: 0,
      total_skills: 0,
      completed_skills: 0,
      in_progress_skills: 0,
      remaining_skills: 0,
      continue_activity_id: null,
      total_xp: profile?.xp_total ?? 0,
      current_level: profile?.current_level ?? 1,
      streak_days: profile?.streak_days ?? 0,
      badges: profile
        ? computeEarnedBadges({
            xpTotal: profile.xp_total,
            completedAssessments: this.getCompletedAssessmentsCount(userId),
            completedActivities: this.getCompletedActivitiesCount(userId),
            streakDays: profile.streak_days,
          })
        : [],
      activities: [],
      self_reported_disclaimer:
        'Progress updates and XP reflect self-reported completion of external curated resources. CareerMate does not independently verify third-party course certificates.',
    };
  }

  serializeRoadmap(roadmap: LearningRoadmapRecord, userId: number) {
    const role = this.careerRoles.find((r) => r.id === roadmap.career_role_id);
    const profile = this.getProfile(userId);
    const gapSummary = this.buildSkillGapSummary(userId, roadmap.career_role_id);
    const acts = this.roadmapActivities
      .filter((a) => a.roadmap_id === roadmap.id)
      .sort((a, b) => a.stage_order - b.stage_order)
      .map((a) => this.serializeRoadmapActivity(a, userId));

    const stats = computeRoadmapSummaryStats(
      acts.map((a) => ({
        id: a.id,
        progress_status: a.progress_status,
        progress_pct: a.progress_pct,
      })),
    );
    roadmap.overall_progress_pct = stats.overall_progress_pct;

    const needsRefresh =
      gapSummary.has_assessment_evidence &&
      gapSummary.latest_attempt_id !== null &&
      gapSummary.latest_attempt_id !== roadmap.based_on_attempt_id;

    return {
      id: roadmap.id,
      career_role_id: roadmap.career_role_id,
      career_role_title: role?.title ?? 'Career Pathway',
      has_assessment_evidence: gapSummary.has_assessment_evidence,
      needs_refresh: needsRefresh,
      last_refreshed_at: roadmap.last_refreshed_at,
      based_on_attempt_id: roadmap.based_on_attempt_id,
      industry_skill_match_pct: gapSummary.industry_skill_match_pct,
      career_readiness_score: gapSummary.career_readiness_score,
      title: roadmap.title,
      current_learning_level: roadmap.current_learning_level,
      overall_progress_pct: stats.overall_progress_pct,
      total_skills: stats.total_skills,
      completed_skills: stats.completed_skills,
      in_progress_skills: stats.in_progress_skills,
      remaining_skills: stats.remaining_skills,
      continue_activity_id: stats.continue_activity_id,
      total_xp: profile?.xp_total ?? 0,
      current_level: profile?.current_level ?? 1,
      streak_days: profile?.streak_days ?? 0,
      badges: profile
        ? computeEarnedBadges({
            xpTotal: profile.xp_total,
            completedAssessments: this.getCompletedAssessmentsCount(userId),
            completedActivities: this.getCompletedActivitiesCount(userId),
            streakDays: profile.streak_days,
          })
        : [],
      activities: acts,
      self_reported_disclaimer:
        'Progress updates and XP reflect self-reported completion of external curated resources. CareerMate does not independently verify third-party course certificates.',
    };
  }
}

export const store = new CareerMateStore();
