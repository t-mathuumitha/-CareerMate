import {
  type AnyPgColumn,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// ---------------------------------------------------------------------------
// 1. Identity & Preferences
// ---------------------------------------------------------------------------

export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description').notNull().default(''),
  permissions: jsonb('permissions').$type<string[]>().notNull().default([]),
});

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    firebaseUid: text('firebase_uid').unique(),
    role: text('role').$type<'student' | 'admin'>().notNull().default('student'),
    isActive: boolean('is_active').notNull().default(true),
    isSampleData: boolean('is_sample_data').notNull().default(false),
    lastLoginAt: text('last_login_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('idx_users_role').on(t.role)],
);

export const userPreferences = pgTable('user_preferences', {
  userId: integer('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  themeMode: text('theme_mode').notNull().default('light'),
  emailNotifications: boolean('email_notifications').notNull().default(true),
  assessmentReminders: boolean('assessment_reminders').notNull().default(true),
  roadmapReminders: boolean('roadmap_reminders').notNull().default(true),
});

// ---------------------------------------------------------------------------
// 2. Role Framework & Job Description Intelligence
// ---------------------------------------------------------------------------

export const careerRoles = pgTable('career_roles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status').$type<'active' | 'planned' | 'archived'>().notNull().default('active'),
  isActive: boolean('is_active').notNull().default(true),
  displayOrder: integer('display_order').notNull().default(0),
});

export const studentProfiles = pgTable(
  'student_profiles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    selectedCareerRoleId: integer('selected_career_role_id').references(() => careerRoles.id, {
      onDelete: 'set null',
    }),
    universityName: text('university_name'),
    degreeProgram: text('degree_program'),
    academicYear: text('academic_year'),
    studentIdNumber: text('student_id_number'),
    phone: text('phone'),
    bio: text('bio'),
    avatarUrl: text('avatar_url'),
    xpTotal: integer('xp_total').notNull().default(0),
    currentLevel: integer('current_level').notNull().default(1),
    streakDays: integer('streak_days').notNull().default(0),
    lastActivityDate: text('last_activity_date'),
    onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  },
  (t) => [index('idx_profiles_career_role').on(t.selectedCareerRoleId)],
);

export const competencyCategories = pgTable(
  'competency_categories',
  {
    id: serial('id').primaryKey(),
    careerRoleId: integer('career_role_id')
      .notNull()
      .references(() => careerRoles.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    categoryType: text('category_type').$type<'technical' | 'professional'>().notNull(),
    description: text('description'),
    displayOrder: integer('display_order').notNull().default(0),
  },
  (t) => [
    uniqueIndex('uq_categories_role_slug').on(t.careerRoleId, t.slug),
    index('idx_categories_career_role').on(t.careerRoleId),
  ],
);

export const skills = pgTable(
  'skills',
  {
    id: serial('id').primaryKey(),
    careerRoleId: integer('career_role_id')
      .notNull()
      .references(() => careerRoles.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id')
      .notNull()
      .references(() => competencyCategories.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    normalizedName: text('normalized_name').notNull(),
    skillType: text('skill_type').$type<'technical' | 'professional'>().notNull(),
    description: text('description'),
    targetCompetencyLevel: text('target_competency_level').notNull(),
    targetScorePct: doublePrecision('target_score_pct').notNull(),
    isActive: boolean('is_active').notNull().default(true),
  },
  (t) => [
    uniqueIndex('uq_skills_role_normalized').on(t.careerRoleId, t.normalizedName),
    index('idx_skills_category').on(t.categoryId),
  ],
);

export const skillSynonyms = pgTable(
  'skill_synonyms',
  {
    id: serial('id').primaryKey(),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    careerRoleId: integer('career_role_id')
      .notNull()
      .references(() => careerRoles.id, { onDelete: 'cascade' }),
    synonym: text('synonym').notNull(),
    normalizedSynonym: text('normalized_synonym').notNull(),
    source: text('source').notNull().default('manual'),
  },
  (t) => [
    uniqueIndex('uq_synonyms_role_norm').on(t.careerRoleId, t.normalizedSynonym),
    index('idx_synonyms_skill').on(t.skillId),
  ],
);

export const jobDescriptions = pgTable(
  'job_descriptions',
  {
    id: serial('id').primaryKey(),
    careerRoleId: integer('career_role_id')
      .notNull()
      .references(() => careerRoles.id, { onDelete: 'cascade' }),
    uploadedBy: integer('uploaded_by')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    jobTitle: text('job_title').notNull(),
    company: text('company').notNull(),
    location: text('location'),
    publishedOrCollectedDate: text('published_or_collected_date').notNull(),
    sourcePlatform: text('source_platform').notNull(),
    sourceUrl: text('source_url'),
    originalText: text('original_text').notNull(),
    cleanedText: text('cleaned_text'),
    fileName: text('file_name'),
    fileType: text('file_type'),
    contentHash: text('content_hash').notNull(),
    isSampleData: boolean('is_sample_data').notNull().default(false),
    processingStatus: text('processing_status').notNull().default('pending'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    index('idx_jds_career_role').on(t.careerRoleId),
    index('idx_jds_content_hash').on(t.contentHash),
  ],
);

export const extractedSkills = pgTable(
  'extracted_skills',
  {
    id: serial('id').primaryKey(),
    jobDescriptionId: integer('job_description_id')
      .notNull()
      .references(() => jobDescriptions.id, { onDelete: 'cascade' }),
    skillId: integer('skill_id').references(() => skills.id, { onDelete: 'set null' }),
    rawTerm: text('raw_term').notNull(),
    matchedMethod: text('matched_method').notNull(),
    confidenceScore: doublePrecision('confidence_score').notNull(),
    emphasisLabel: text('emphasis_label').notNull(),
    emphasisScore: doublePrecision('emphasis_score').notNull(),
    sourceExcerpt: text('source_excerpt').notNull(),
    reviewStatus: text('review_status')
      .$type<'pending_review' | 'approved' | 'corrected' | 'rejected'>()
      .notNull()
      .default('pending_review'),
    reviewNotes: text('review_notes'),
    reviewedBy: integer('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    reviewedAt: text('reviewed_at'),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('idx_extracted_jd').on(t.jobDescriptionId),
    index('idx_extracted_skill').on(t.skillId),
  ],
);

export const industrySkillWeights = pgTable(
  'industry_skill_weights',
  {
    id: serial('id').primaryKey(),
    careerRoleId: integer('career_role_id')
      .notNull()
      .references(() => careerRoles.id, { onDelete: 'cascade' }),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    jdOccurrenceCount: integer('jd_occurrence_count').notNull().default(0),
    frequencyNorm: doublePrecision('frequency_norm').notNull().default(0),
    recencyNorm: doublePrecision('recency_norm').notNull().default(0),
    emphasisNorm: doublePrecision('emphasis_norm').notNull().default(0),
    calculatedWeight: doublePrecision('calculated_weight').notNull().default(0),
    normalizedWeight: doublePrecision('normalized_weight').notNull().default(0),
    methodologyNote: text('methodology_note').notNull().default(''),
    reviewStatus: text('review_status')
      .$type<'pending_review' | 'approved' | 'overridden'>()
      .notNull()
      .default('pending_review'),
    approvedBy: integer('approved_by').references(() => users.id, { onDelete: 'set null' }),
    approvedAt: text('approved_at'),
  },
  (t) => [
    uniqueIndex('uq_weights_role_skill').on(t.careerRoleId, t.skillId),
    index('idx_weights_career_role').on(t.careerRoleId),
  ],
);

// ---------------------------------------------------------------------------
// 3. Assessment Engine
// ---------------------------------------------------------------------------

export const questions = pgTable(
  'questions',
  {
    id: serial('id').primaryKey(),
    careerRoleId: integer('career_role_id')
      .notNull()
      .references(() => careerRoles.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id')
      .notNull()
      .references(() => competencyCategories.id, { onDelete: 'cascade' }),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    questionType: text('question_type').$type<'objective' | 'scenario_based'>().notNull(),
    competencyLevel: text('competency_level')
      .$type<'basic' | 'intermediate' | 'advanced'>()
      .notNull(),
    scenarioText: text('scenario_text'),
    questionText: text('question_text').notNull(),
    explanation: text('explanation'),
    points: doublePrecision('points').notNull().default(1),
    displayOrder: integer('display_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('idx_questions_role').on(t.careerRoleId),
    index('idx_questions_skill').on(t.skillId),
  ],
);

export const questionOptions = pgTable(
  'question_options',
  {
    id: serial('id').primaryKey(),
    questionId: integer('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    optionLabel: text('option_label').notNull(),
    optionText: text('option_text').notNull(),
    isCorrect: boolean('is_correct').notNull().default(false),
    displayOrder: integer('display_order').notNull().default(0),
  },
  (t) => [index('idx_options_question').on(t.questionId)],
);

export const assessmentAttempts = pgTable(
  'assessment_attempts',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    careerRoleId: integer('career_role_id')
      .notNull()
      .references(() => careerRoles.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id').references(() => competencyCategories.id, {
      onDelete: 'set null',
    }),
    status: text('status')
      .$type<'in_progress' | 'submitted' | 'abandoned'>()
      .notNull()
      .default('in_progress'),
    startedAt: text('started_at').notNull(),
    submittedAt: text('submitted_at'),
    durationSeconds: integer('duration_seconds'),
    totalQuestions: integer('total_questions').notNull().default(0),
    answeredCount: integer('answered_count').notNull().default(0),
    questionIds: jsonb('question_ids').$type<number[]>().notNull().default([]),
  },
  (t) => [
    index('idx_attempts_user').on(t.userId),
    index('idx_attempts_role').on(t.careerRoleId),
  ],
);

export const studentAnswers = pgTable(
  'student_answers',
  {
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => assessmentAttempts.id, { onDelete: 'cascade' }),
    questionId: integer('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    selectedOptionId: integer('selected_option_id').references(() => questionOptions.id, {
      onDelete: 'set null',
    }),
    timeSpentSeconds: integer('time_spent_seconds'),
  },
  (t) => [primaryKey({ columns: [t.attemptId, t.questionId] })],
);

export const assessmentResults = pgTable(
  'assessment_results',
  {
    id: serial('id').primaryKey(),
    attemptId: integer('attempt_id')
      .notNull()
      .unique()
      .references(() => assessmentAttempts.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    careerRoleId: integer('career_role_id')
      .notNull()
      .references(() => careerRoles.id, { onDelete: 'cascade' }),
    evaluatedAt: text('evaluated_at').notNull(),
    durationSeconds: integer('duration_seconds'),
    overallScorePct: doublePrecision('overall_score_pct').notNull(),
    objectiveScorePct: doublePrecision('objective_score_pct').notNull(),
    scenarioScorePct: doublePrecision('scenario_score_pct').notNull(),
    correctCount: integer('correct_count').notNull(),
    totalQuestions: integer('total_questions').notNull(),
    answeredCount: integer('answered_count').notNull(),
    pointsEarned: doublePrecision('points_earned').notNull(),
    pointsPossible: doublePrecision('points_possible').notNull(),
    industrySkillMatchPct: doublePrecision('industry_skill_match_pct'),
    careerReadinessScore: doublePrecision('career_readiness_score'),
    scoringMethodologyVersion: text('scoring_methodology_version').notNull(),
    readinessBreakdown: jsonb('readiness_breakdown')
      .$type<Record<string, number | string>>()
      .notNull()
      .default({}),
    categoryBreakdown: jsonb('category_breakdown')
      .$type<
        Array<{
          category_id: number;
          category_name: string;
          score_pct: number | null;
          correct_count: number;
          total_questions: number;
          status: string;
        }>
      >()
      .notNull()
      .default([]),
    calculationNotes: text('calculation_notes'),
    xpAwarded: integer('xp_awarded').notNull().default(0),
    skillResults: jsonb('skill_results')
      .$type<
        Array<{
          skill_id: number;
          skill_name_snapshot: string;
          category_name_snapshot: string;
          target_score_pct_snapshot: number;
          questions_total: number;
          questions_correct: number;
          score_pct: number | null;
          industry_weight_snapshot: number | null;
          gap_value: number | null;
          assessment_status: string;
          explanation: string | null;
        }>
      >()
      .notNull()
      .default([]),
  },
  (t) => [
    index('idx_results_user').on(t.userId),
    index('idx_results_role').on(t.careerRoleId),
  ],
);

// ---------------------------------------------------------------------------
// 4. Learning Resources, Dynamic Quizzes & Study Notes
// ---------------------------------------------------------------------------

export const learningResources = pgTable(
  'learning_resources',
  {
    id: serial('id').primaryKey(),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id').references(() => competencyCategories.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    provider: text('provider').notNull(),
    resourceType: text('resource_type').notNull(),
    externalUrl: text('external_url').notNull(),
    difficultyLevel: text('difficulty_level').notNull(),
    estimatedDuration: text('estimated_duration'),
    description: text('description'),
    availabilityStatus: text('availability_status').notNull().default('available'),
    createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  },
  (t) => [index('idx_resources_skill').on(t.skillId)],
);

export const resourceProgress = pgTable(
  'resource_progress',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    resourceId: integer('resource_id')
      .notNull()
      .references(() => learningResources.id, { onDelete: 'cascade' }),
    progressStatus: text('progress_status')
      .$type<'not_started' | 'in_progress' | 'completed'>()
      .notNull()
      .default('not_started'),
    progressPct: doublePrecision('progress_pct').notNull().default(0),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.resourceId] })],
);

export const resourceVisits = pgTable(
  'resource_visits',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    resourceId: integer('resource_id')
      .notNull()
      .references(() => learningResources.id, { onDelete: 'cascade' }),
    visitCount: integer('visit_count').notNull().default(0),
    lastVisitedAt: text('last_visited_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.resourceId] })],
);

export const resourceQuizAttempts = pgTable(
  'resource_quiz_attempts',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    resourceId: integer('resource_id')
      .notNull()
      .references(() => learningResources.id, { onDelete: 'cascade' }),
    resourceTitle: text('resource_title').notNull(),
    skillName: text('skill_name').notNull(),
    scorePct: doublePrecision('score_pct').notNull(),
    correctCount: integer('correct_count').notNull(),
    totalQuestions: integer('total_questions').notNull(),
    passed: boolean('passed').notNull(),
    masteryLevel: text('mastery_level')
      .$type<'mastered' | 'passed' | 'needs_review'>()
      .notNull(),
    xpAwarded: integer('xp_awarded').notNull().default(0),
    submittedAt: text('submitted_at').notNull(),
    questionReviews: jsonb('question_reviews')
      .$type<
        Array<{
          question_id: number;
          question_text: string;
          selected_option_label: string | null;
          correct_option_label: string;
          is_correct: boolean;
          explanation: string;
        }>
      >()
      .notNull()
      .default([]),
  },
  (t) => [
    index('idx_quiz_attempts_user').on(t.userId),
    index('idx_quiz_attempts_resource').on(t.resourceId),
  ],
);

export const dynamicQuizQuestions = pgTable(
  'dynamic_quiz_questions',
  {
    id: serial('id').primaryKey(),
    resourceId: integer('resource_id')
      .notNull()
      .references(() => learningResources.id, { onDelete: 'cascade' }),
    questionId: integer('question_id').notNull(),
    normalizedStem: text('normalized_stem').notNull(),
    questionJson: jsonb('question_json').$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('uq_dyn_quiz_res_qid').on(t.resourceId, t.questionId),
    index('idx_dyn_quiz_resource').on(t.resourceId),
  ],
);

export const quizSessions = pgTable(
  'quiz_sessions',
  {
    sessionId: text('session_id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    resourceId: integer('resource_id')
      .notNull()
      .references(() => learningResources.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    source: text('source').$type<'question_bank' | 'ai_generated'>().notNull(),
    generatedAt: text('generated_at').notNull(),
    submitted: boolean('submitted').notNull().default(false),
    questionsJson: jsonb('questions_json').$type<Array<Record<string, unknown>>>().notNull(),
  },
  (t) => [index('idx_quiz_sessions_user_res').on(t.userId, t.resourceId)],
);

export const quizUserState = pgTable(
  'quiz_user_state',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    resourceId: integer('resource_id')
      .notNull()
      .references(() => learningResources.id, { onDelete: 'cascade' }),
    version: integer('version').notNull().default(1),
    seenStems: jsonb('seen_stems').$type<string[]>().notNull().default([]),
    lastQuestionIds: jsonb('last_question_ids').$type<number[]>().notNull().default([]),
    latestSessionKey: text('latest_session_key'),
  },
  (t) => [primaryKey({ columns: [t.userId, t.resourceId] })],
);

export const studyNotes = pgTable(
  'study_notes',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    content: text('content').notNull(),
    resourceId: integer('resource_id').references(() => learningResources.id, {
      onDelete: 'set null',
    }),
    skillId: integer('skill_id').references(() => skills.id, { onDelete: 'set null' }),
    progressTag: text('progress_tag').notNull().default('studying'),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    isPinned: boolean('is_pinned').notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('idx_study_notes_user').on(t.userId),
    index('idx_study_notes_resource').on(t.resourceId),
  ],
);

// ---------------------------------------------------------------------------
// 5. Personalized Career Roadmap
// ---------------------------------------------------------------------------

export const learningRoadmaps = pgTable(
  'learning_roadmaps',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    careerRoleId: integer('career_role_id')
      .notNull()
      .references(() => careerRoles.id, { onDelete: 'cascade' }),
    basedOnAttemptId: integer('based_on_attempt_id').references(() => assessmentAttempts.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    currentLearningLevel: text('current_learning_level').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    overallProgressPct: doublePrecision('overall_progress_pct').notNull().default(0),
    lastRefreshedAt: text('last_refreshed_at').notNull(),
  },
  (t) => [
    uniqueIndex('uq_roadmaps_user_role').on(t.userId, t.careerRoleId),
    index('idx_roadmaps_user').on(t.userId),
  ],
);

export const roadmapActivities = pgTable(
  'roadmap_activities',
  {
    id: serial('id').primaryKey(),
    roadmapId: integer('roadmap_id')
      .notNull()
      .references(() => learningRoadmaps.id, { onDelete: 'cascade' }),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    primaryResourceId: integer('primary_resource_id').references(() => learningResources.id, {
      onDelete: 'set null',
    }),
    stageOrder: integer('stage_order').notNull(),
    phaseOrder: integer('phase_order').notNull(),
    phaseLabel: text('phase_label').notNull(),
    title: text('title').notNull(),
    whyImportant: text('why_important').notNull(),
    recommendedActivity: text('recommended_activity').notNull(),
    learningActivities: jsonb('learning_activities').$type<string[]>().notNull().default([]),
    practicalTasks: jsonb('practical_tasks')
      .$type<Array<{ id: string; label: string }>>()
      .notNull()
      .default([]),
    currentCompetency: text('current_competency').notNull(),
    targetCompetency: text('target_competency').notNull(),
    currentScorePct: doublePrecision('current_score_pct'),
    targetScorePct: doublePrecision('target_score_pct').notNull(),
    gapValue: doublePrecision('gap_value'),
    industryWeight: doublePrecision('industry_weight').notNull(),
    priorityLevel: text('priority_level').notNull(),
    rationale: text('rationale'),
    xpReward: integer('xp_reward').notNull().default(0),
    estimatedHours: doublePrecision('estimated_hours'),
  },
  (t) => [
    uniqueIndex('uq_roadmap_activities_map_skill').on(t.roadmapId, t.skillId),
    index('idx_roadmap_activities_roadmap').on(t.roadmapId),
  ],
);

export const studentLearningProgress = pgTable(
  'student_learning_progress',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    activityId: integer('activity_id')
      .notNull()
      .references(() => roadmapActivities.id, { onDelete: 'cascade' }),
    progressStatus: text('progress_status')
      .$type<'not_started' | 'in_progress' | 'completed'>()
      .notNull()
      .default('not_started'),
    progressPct: doublePrecision('progress_pct').notNull().default(0),
    selfReported: boolean('self_reported').notNull().default(true),
    completedTaskIds: jsonb('completed_task_ids').$type<string[]>().notNull().default([]),
    xpAwardedFlag: boolean('xp_awarded_flag').notNull().default(false),
    studentNotes: text('student_notes'),
    startedAt: text('started_at'),
    completedAt: text('completed_at'),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.activityId] }),
    index('idx_student_progress_activity').on(t.activityId),
  ],
);

// ---------------------------------------------------------------------------
// 6. System Metadata (Persistent dev secret fallback & ID sequence markers)
// ---------------------------------------------------------------------------

export const appMeta = pgTable('app_meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// ---------------------------------------------------------------------------
// 7. AI Resume Analyzer (Additive)
// ---------------------------------------------------------------------------

export const resumes = pgTable(
  'resumes',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    originalFilename: text('original_filename').notNull(),
    mimeType: text('mime_type').notNull(),
    fileExt: text('file_ext').$type<'pdf' | 'docx'>().notNull(),
    fileSizeBytes: integer('file_size_bytes').notNull(),
    contentHash: text('content_hash').notNull(),
    fileDataBase64: text('file_data_base64'),
    extractedText: text('extracted_text').notNull().default(''),
    wordCount: integer('word_count').notNull().default(0),
    pageCount: integer('page_count').notNull().default(1),
    extractionStatus: text('extraction_status')
      .$type<'extracted' | 'no_text_scanned' | 'failed'>()
      .notNull()
      .default('extracted'),
    extractionWarning: text('extraction_warning'),
    isActive: boolean('is_active').notNull().default(true),
    uploadedAt: text('uploaded_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('idx_resumes_user').on(t.userId),
    index('idx_resumes_user_active').on(t.userId, t.isActive),
  ],
);

export const resumeAnalyses = pgTable(
  'resume_analyses',
  {
    id: serial('id').primaryKey(),
    resumeId: integer('resume_id')
      .notNull()
      .references(() => resumes.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    careerRoleId: integer('career_role_id')
      .notNull()
      .references(() => careerRoles.id, { onDelete: 'cascade' }),
    careerRoleTitle: text('career_role_title').notNull(),
    basedOnAttemptId: integer('based_on_attempt_id').references(() => assessmentAttempts.id, {
      onDelete: 'set null',
    }),
    overallQualityScore: doublePrecision('overall_quality_score').notNull(),
    careerRelevanceScore: doublePrecision('career_relevance_score').notNull(),
    skillsMatchPct: doublePrecision('skills_match_pct').notNull(),
    scoreBreakdownJson: jsonb('score_breakdown_json').$type<Record<string, unknown>>().notNull(),
    sectionAnalysisJson: jsonb('section_analysis_json')
      .$type<Array<Record<string, unknown>>>()
      .notNull()
      .default([]),
    extractedSkillsJson: jsonb('extracted_skills_json')
      .$type<Record<string, unknown>>()
      .notNull(),
    skillMatchingJson: jsonb('skill_matching_json')
      .$type<Record<string, unknown>>()
      .notNull(),
    strengthsJson: jsonb('strengths_json').$type<string[]>().notNull().default([]),
    improvementAreasJson: jsonb('improvement_areas_json').$type<string[]>().notNull().default([]),
    recommendationsJson: jsonb('recommendations_json')
      .$type<Array<Record<string, unknown>>>()
      .notNull()
      .default([]),
    rewriteSuggestionsJson: jsonb('rewrite_suggestions_json')
      .$type<Array<Record<string, unknown>>>()
      .notNull()
      .default([]),
    missingKeywordsJson: jsonb('missing_keywords_json')
      .$type<Array<Record<string, unknown>>>()
      .notNull()
      .default([]),
    grammarClarityJson: jsonb('grammar_clarity_json')
      .$type<Record<string, unknown>>()
      .notNull(),
    roadmapAlignmentJson: jsonb('roadmap_alignment_json')
      .$type<Record<string, unknown>>()
      .notNull(),
    modelUsed: text('model_used').notNull(),
    analysisSummary: text('analysis_summary').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    index('idx_resume_analyses_user').on(t.userId),
    index('idx_resume_analyses_resume').on(t.resumeId),
    index('idx_resume_analyses_user_role').on(t.userId, t.careerRoleId),
  ],
);

// ---------------------------------------------------------------------------
// 8. AI Mock Interview (Additive Only — Zero Existing Table Changes)
// ---------------------------------------------------------------------------

export const mockInterviews = pgTable(
  'mock_interviews',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    careerRoleId: integer('career_role_id')
      .notNull()
      .references(() => careerRoles.id, { onDelete: 'cascade' }),
    careerRoleTitle: text('career_role_title').notNull(),
    interviewType: text('interview_type')
      .$type<'technical' | 'behavioral' | 'mixed'>()
      .notNull(),
    difficulty: text('difficulty')
      .$type<'beginner' | 'intermediate' | 'advanced'>()
      .notNull(),
    questionCount: integer('question_count').notNull(),
    basedOnAttemptId: integer('based_on_attempt_id').references(() => assessmentAttempts.id, {
      onDelete: 'set null',
    }),
    basedOnResumeAnalysisId: integer('based_on_resume_analysis_id').references(
      () => resumeAnalyses.id,
      { onDelete: 'set null' },
    ),
    contextSummaryJson: jsonb('context_summary_json')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    status: text('status')
      .$type<'in_progress' | 'completed' | 'abandoned'>()
      .notNull()
      .default('in_progress'),
    idempotencyKey: text('idempotency_key'),
    currentQuestionIndex: integer('current_question_index').notNull().default(0),
    followUpsUsed: integer('follow_ups_used').notNull().default(0),
    maxFollowUps: integer('max_follow_ups').notNull().default(2),
    overallScore: doublePrecision('overall_score'),
    technicalScore: doublePrecision('technical_score'),
    communicationScore: doublePrecision('communication_score'),
    problemSolvingScore: doublePrecision('problem_solving_score'),
    reportJson: jsonb('report_json').$type<Record<string, unknown>>(),
    roadmapAlignmentJson: jsonb('roadmap_alignment_json').$type<Record<string, unknown>>(),
    modelUsed: text('model_used').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    completedAt: text('completed_at'),
  },
  (t) => [
    index('idx_mock_interviews_user').on(t.userId),
    index('idx_mock_interviews_user_status').on(t.userId, t.status),
    index('idx_mock_interviews_user_role').on(t.userId, t.careerRoleId),
    uniqueIndex('uq_mock_interviews_user_idem').on(t.userId, t.idempotencyKey),
  ],
);

export const mockInterviewQuestions = pgTable(
  'mock_interview_questions',
  {
    id: serial('id').primaryKey(),
    interviewId: integer('interview_id')
      .notNull()
      .references(() => mockInterviews.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    questionOrder: integer('question_order').notNull(),
    parentQuestionId: integer('parent_question_id').references(
      (): AnyPgColumn => mockInterviewQuestions.id,
      { onDelete: 'set null' },
    ),
    isFollowUp: boolean('is_follow_up').notNull().default(false),
    questionType: text('question_type').$type<'technical' | 'behavioral'>().notNull(),
    targetSkillId: integer('target_skill_id').references(() => skills.id, {
      onDelete: 'set null',
    }),
    targetSkillName: text('target_skill_name'),
    competencyFocus: text('competency_focus').notNull(),
    questionText: text('question_text').notNull(),
    followUpReason: text('follow_up_reason'),
    studentAnswer: text('student_answer'),
    answerStatus: text('answer_status')
      .$type<'unanswered' | 'pending_evaluation' | 'evaluated'>()
      .notNull()
      .default('unanswered'),
    questionScore: doublePrecision('question_score'),
    criterionScoresJson: jsonb('criterion_scores_json').$type<Record<string, unknown>>(),
    feedbackJson: jsonb('feedback_json').$type<Record<string, unknown>>(),
    answeredAt: text('answered_at'),
    evaluatedAt: text('evaluated_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    index('idx_mock_interview_q_interview_order').on(t.interviewId, t.questionOrder),
    index('idx_mock_interview_q_user').on(t.userId),
  ],
);


