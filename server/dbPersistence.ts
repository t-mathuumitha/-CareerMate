import crypto from 'node:crypto';
import { and, eq, inArray, notInArray, sql } from 'drizzle-orm';
import { db, isDatabaseConfigured } from '../src/db/index.ts';
import * as schema from '../src/db/schema.ts';
import type { ResourceQuizQuestionSpec } from './resourceQuizzes.ts';
import { seedStore } from './seed.ts';
import {
  type CareerMateStore,
  hasConfiguredTokenSecret,
  setTokenSecret,
  store,
} from './store.ts';

type DbExecutor = Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db;

const SERIAL_TABLES = [
  'roles',
  'users',
  'student_profiles',
  'career_roles',
  'competency_categories',
  'skills',
  'skill_synonyms',
  'job_descriptions',
  'extracted_skills',
  'industry_skill_weights',
  'questions',
  'question_options',
  'assessment_attempts',
  'assessment_results',
  'learning_resources',
  'resource_quiz_attempts',
  'study_notes',
  'learning_roadmaps',
  'roadmap_activities',
] as const;

let hydrated = false;
let hydrationInFlight: Promise<void> | null = null;

function wrapDbError(context: string, error: unknown): Error {
  console.error(`[CareerMate DB Error] ${context}:`, error);
  return new Error('Database operation failed. Please try again later.', { cause: error });
}

async function syncPostgresSequences(tx: DbExecutor): Promise<void> {
  for (const table of SERIAL_TABLES) {
    await tx.execute(
      sql.raw(
        `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1), COALESCE((SELECT MAX(id) FROM "${table}"), 0) > 0)`,
      ),
    );
  }
}

async function ensurePersistentTokenSecret(tx: DbExecutor): Promise<void> {
  if (hasConfiguredTokenSecret()) {
    setTokenSecret(process.env.CAREERMATE_TOKEN_SECRET!.trim());
    return;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'CAREERMATE_TOKEN_SECRET must be set as a persistent server-side secret in production.',
    );
  }
  const existing = await tx
    .select()
    .from(schema.appMeta)
    .where(eq(schema.appMeta.key, 'token_secret_dev'));
  if (existing.length > 0 && existing[0].value.length >= 32) {
    setTokenSecret(existing[0].value);
    return;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  await tx
    .insert(schema.appMeta)
    .values({
      key: 'token_secret_dev',
      value: generated,
      updatedAt: new Date().toISOString(),
    })
    .onConflictDoNothing();

  const reloaded = await tx
    .select()
    .from(schema.appMeta)
    .where(eq(schema.appMeta.key, 'token_secret_dev'));
  setTokenSecret(reloaded[0]?.value ?? generated);
}

async function insertFullStoreInTx(tx: DbExecutor, target: CareerMateStore): Promise<void> {
  if (target.roles.length > 0) {
    await tx
      .insert(schema.roles)
      .values(
        target.roles.map((r) => ({
          id: r.id,
          name: r.name,
          description: r.description,
          permissions: r.permissions,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.careerRoles.length > 0) {
    await tx
      .insert(schema.careerRoles)
      .values(
        target.careerRoles.map((cr) => ({
          id: cr.id,
          slug: cr.slug,
          title: cr.title,
          description: cr.description,
          status: cr.status,
          isActive: cr.is_active,
          displayOrder: cr.display_order,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.users.length > 0) {
    await tx
      .insert(schema.users)
      .values(
        target.users.map((u) => ({
          id: u.id,
          fullName: u.full_name,
          email: u.email,
          passwordHash: u.password_hash,
          firebaseUid: u.firebase_uid ?? null,
          role: u.role,
          isActive: u.is_active,
          isSampleData: u.is_sample_data,
          lastLoginAt: u.last_login_at,
          createdAt: u.created_at,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.profiles.length > 0) {
    await tx
      .insert(schema.studentProfiles)
      .values(
        target.profiles.map((p) => ({
          id: p.id,
          userId: p.user_id,
          selectedCareerRoleId: p.selected_career_role_id,
          universityName: p.university_name,
          degreeProgram: p.degree_program,
          academicYear: p.academic_year,
          studentIdNumber: p.student_id_number,
          phone: p.phone,
          bio: p.bio,
          avatarUrl: p.avatar_url,
          xpTotal: p.xp_total,
          currentLevel: p.current_level,
          streakDays: p.streak_days,
          lastActivityDate: p.last_activity_date,
          onboardingCompleted: p.onboarding_completed,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.preferences.length > 0) {
    await tx
      .insert(schema.userPreferences)
      .values(
        target.preferences.map((p) => ({
          userId: p.user_id,
          themeMode: p.theme_mode,
          emailNotifications: p.email_notifications,
          assessmentReminders: p.assessment_reminders,
          roadmapReminders: p.roadmap_reminders,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.categories.length > 0) {
    await tx
      .insert(schema.competencyCategories)
      .values(
        target.categories.map((c) => ({
          id: c.id,
          careerRoleId: c.career_role_id,
          name: c.name,
          slug: c.slug,
          categoryType: c.category_type,
          description: c.description,
          displayOrder: c.display_order,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.skills.length > 0) {
    await tx
      .insert(schema.skills)
      .values(
        target.skills.map((s) => ({
          id: s.id,
          careerRoleId: s.career_role_id,
          categoryId: s.category_id,
          name: s.name,
          normalizedName: s.normalized_name,
          skillType: s.skill_type,
          description: s.description,
          targetCompetencyLevel: s.target_competency_level,
          targetScorePct: s.target_score_pct,
          isActive: s.is_active,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.synonyms.length > 0) {
    await tx
      .insert(schema.skillSynonyms)
      .values(
        target.synonyms.map((syn) => ({
          id: syn.id,
          skillId: syn.skill_id,
          careerRoleId: syn.career_role_id,
          synonym: syn.synonym,
          normalizedSynonym: syn.normalized_synonym,
          source: syn.source,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.jobDescriptions.length > 0) {
    await tx
      .insert(schema.jobDescriptions)
      .values(
        target.jobDescriptions.map((jd) => ({
          id: jd.id,
          careerRoleId: jd.career_role_id,
          uploadedBy: jd.uploaded_by,
          jobTitle: jd.job_title,
          company: jd.company,
          location: jd.location,
          publishedOrCollectedDate: jd.published_or_collected_date,
          sourcePlatform: jd.source_platform,
          sourceUrl: jd.source_url,
          originalText: jd.original_text,
          cleanedText: jd.cleaned_text,
          fileName: jd.file_name,
          fileType: jd.file_type,
          contentHash: jd.content_hash,
          isSampleData: jd.is_sample_data,
          processingStatus: jd.processing_status,
          createdAt: jd.created_at,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.extractedSkills.length > 0) {
    const chunkSize = 100;
    for (let i = 0; i < target.extractedSkills.length; i += chunkSize) {
      await tx
        .insert(schema.extractedSkills)
        .values(
          target.extractedSkills.slice(i, i + chunkSize).map((es) => ({
            id: es.id,
            jobDescriptionId: es.job_description_id,
            skillId: es.skill_id,
            rawTerm: es.raw_term,
            matchedMethod: es.matched_method,
            confidenceScore: es.confidence_score,
            emphasisLabel: es.emphasis_label,
            emphasisScore: es.emphasis_score,
            sourceExcerpt: es.source_excerpt,
            reviewStatus: es.review_status,
            reviewNotes: es.review_notes,
            reviewedBy: es.reviewed_by,
            reviewedAt: es.reviewed_at,
            updatedAt: es.updated_at,
          })),
        )
        .onConflictDoNothing();
    }
  }

  if (target.weights.length > 0) {
    await tx
      .insert(schema.industrySkillWeights)
      .values(
        target.weights.map((w) => ({
          id: w.id,
          careerRoleId: w.career_role_id,
          skillId: w.skill_id,
          jdOccurrenceCount: w.jd_occurrence_count,
          frequencyNorm: w.frequency_norm,
          recencyNorm: w.recency_norm,
          emphasisNorm: w.emphasis_norm,
          calculatedWeight: w.calculated_weight,
          normalizedWeight: w.normalized_weight,
          methodologyNote: w.methodology_note,
          reviewStatus: w.review_status,
          approvedBy: w.approved_by,
          approvedAt: w.approved_at,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.questions.length > 0) {
    await tx
      .insert(schema.questions)
      .values(
        target.questions.map((q) => ({
          id: q.id,
          careerRoleId: q.career_role_id,
          categoryId: q.category_id,
          skillId: q.skill_id,
          questionType: q.question_type,
          competencyLevel: q.competency_level,
          scenarioText: q.scenario_text,
          questionText: q.question_text,
          explanation: q.explanation,
          points: q.points,
          displayOrder: q.display_order,
          isActive: q.is_active,
          createdBy: q.created_by,
          updatedAt: q.updated_at,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.options.length > 0) {
    await tx
      .insert(schema.questionOptions)
      .values(
        target.options.map((o) => ({
          id: o.id,
          questionId: o.question_id,
          optionLabel: o.option_label,
          optionText: o.option_text,
          isCorrect: o.is_correct,
          displayOrder: o.display_order,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.resources.length > 0) {
    await tx
      .insert(schema.learningResources)
      .values(
        target.resources.map((r) => ({
          id: r.id,
          skillId: r.skill_id,
          categoryId: r.category_id,
          title: r.title,
          provider: r.provider,
          resourceType: r.resource_type,
          externalUrl: r.external_url,
          difficultyLevel: r.difficulty_level,
          estimatedDuration: r.estimated_duration,
          description: r.description,
          availabilityStatus: r.availability_status,
          createdBy: r.created_by,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.attempts.length > 0) {
    await tx
      .insert(schema.assessmentAttempts)
      .values(
        target.attempts.map((a) => ({
          id: a.id,
          userId: a.user_id,
          careerRoleId: a.career_role_id,
          categoryId: a.category_id,
          status: a.status,
          startedAt: a.started_at,
          submittedAt: a.submitted_at,
          durationSeconds: a.duration_seconds,
          totalQuestions: a.total_questions,
          answeredCount: a.answered_count,
          questionIds: a.question_ids,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.answers.length > 0) {
    await tx
      .insert(schema.studentAnswers)
      .values(
        target.answers.map((ans) => ({
          attemptId: ans.attempt_id,
          questionId: ans.question_id,
          selectedOptionId: ans.selected_option_id,
          timeSpentSeconds: ans.time_spent_seconds,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.results.length > 0) {
    await tx
      .insert(schema.assessmentResults)
      .values(
        target.results.map((res) => ({
          id: res.id,
          attemptId: res.attempt_id,
          userId: res.user_id,
          careerRoleId: res.career_role_id,
          evaluatedAt: res.evaluated_at,
          durationSeconds: res.duration_seconds,
          overallScorePct: res.overall_score_pct,
          objectiveScorePct: res.objective_score_pct,
          scenarioScorePct: res.scenario_score_pct,
          correctCount: res.correct_count,
          totalQuestions: res.total_questions,
          answeredCount: res.answered_count,
          pointsEarned: res.points_earned,
          pointsPossible: res.points_possible,
          industrySkillMatchPct: res.industry_skill_match_pct,
          careerReadinessScore: res.career_readiness_score,
          scoringMethodologyVersion: res.scoring_methodology_version,
          readinessBreakdown: res.readiness_breakdown,
          categoryBreakdown: res.category_breakdown,
          calculationNotes: res.calculation_notes,
          xpAwarded: res.xp_awarded,
          skillResults: res.skill_results,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.resourceProgress.length > 0) {
    await tx
      .insert(schema.resourceProgress)
      .values(
        target.resourceProgress.map((rp) => ({
          userId: rp.user_id,
          resourceId: rp.resource_id,
          progressStatus: rp.progress_status,
          progressPct: rp.progress_pct,
          updatedAt: rp.updated_at,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.resourceVisits.length > 0) {
    await tx
      .insert(schema.resourceVisits)
      .values(
        target.resourceVisits.map((rv) => ({
          userId: rv.user_id,
          resourceId: rv.resource_id,
          visitCount: rv.visit_count,
          lastVisitedAt: rv.last_visited_at,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.resourceQuizAttempts.length > 0) {
    await tx
      .insert(schema.resourceQuizAttempts)
      .values(
        target.resourceQuizAttempts.map((qa) => ({
          id: qa.id,
          userId: qa.user_id,
          resourceId: qa.resource_id,
          resourceTitle: qa.resource_title,
          skillName: qa.skill_name,
          scorePct: qa.score_pct,
          correctCount: qa.correct_count,
          totalQuestions: qa.total_questions,
          passed: qa.passed,
          masteryLevel: qa.mastery_level,
          xpAwarded: qa.xp_awarded,
          submittedAt: qa.submitted_at,
          questionReviews: qa.question_reviews,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.studyNotes.length > 0) {
    await tx
      .insert(schema.studyNotes)
      .values(
        target.studyNotes.map((n) => ({
          id: n.id,
          userId: n.user_id,
          title: n.title,
          content: n.content,
          resourceId: n.resource_id,
          skillId: n.skill_id,
          progressTag: n.progress_tag,
          tags: n.tags,
          isPinned: n.is_pinned,
          createdAt: n.created_at,
          updatedAt: n.updated_at,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.roadmaps.length > 0) {
    await tx
      .insert(schema.learningRoadmaps)
      .values(
        target.roadmaps.map((rm) => ({
          id: rm.id,
          userId: rm.user_id,
          careerRoleId: rm.career_role_id,
          basedOnAttemptId: rm.based_on_attempt_id,
          title: rm.title,
          currentLearningLevel: rm.current_learning_level,
          isActive: rm.is_active,
          overallProgressPct: rm.overall_progress_pct,
          lastRefreshedAt: rm.last_refreshed_at,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.roadmapActivities.length > 0) {
    await tx
      .insert(schema.roadmapActivities)
      .values(
        target.roadmapActivities.map((act) => ({
          id: act.id,
          roadmapId: act.roadmap_id,
          skillId: act.skill_id,
          primaryResourceId: act.primary_resource_id,
          stageOrder: act.stage_order,
          phaseOrder: act.phase_order,
          phaseLabel: act.phase_label,
          title: act.title,
          whyImportant: act.why_important,
          recommendedActivity: act.recommended_activity,
          learningActivities: act.learning_activities,
          practicalTasks: act.practical_tasks,
          currentCompetency: act.current_competency,
          targetCompetency: act.target_competency,
          currentScorePct: act.current_score_pct,
          targetScorePct: act.target_score_pct,
          gapValue: act.gap_value,
          industryWeight: act.industry_weight,
          priorityLevel: act.priority_level,
          rationale: act.rationale,
          xpReward: act.xp_reward,
          estimatedHours: act.estimated_hours,
        })),
      )
      .onConflictDoNothing();
  }

  if (target.activityProgress.length > 0) {
    await tx
      .insert(schema.studentLearningProgress)
      .values(
        target.activityProgress.map((ap) => ({
          userId: ap.user_id,
          activityId: ap.activity_id,
          progressStatus: ap.progress_status,
          progressPct: ap.progress_pct,
          selfReported: ap.self_reported,
          completedTaskIds: ap.completed_task_ids,
          xpAwardedFlag: ap.xp_awarded_flag,
          studentNotes: ap.student_notes,
          startedAt: ap.started_at,
          completedAt: ap.completed_at,
          updatedAt: ap.updated_at,
        })),
      )
      .onConflictDoNothing();
  }

  await tx
    .insert(schema.appMeta)
    .values({
      key: 'next_dynamic_question_id',
      value: String(target.getNextDynamicQuestionId()),
      updatedAt: new Date().toISOString(),
    })
    .onConflictDoUpdate({
      target: schema.appMeta.key,
      set: {
        value: String(target.getNextDynamicQuestionId()),
        updatedAt: new Date().toISOString(),
      },
    });

  await syncPostgresSequences(tx);
}

async function loadStoreFromDb(target: CareerMateStore): Promise<void> {
  const [
    roleRows,
    userRows,
    profileRows,
    prefRows,
    careerRoleRows,
    categoryRows,
    skillRows,
    synonymRows,
    jdRows,
    extractedRows,
    weightRows,
    questionRows,
    optionRows,
    attemptRows,
    answerRows,
    resultRows,
    resourceRows,
    resProgressRows,
    resVisitRows,
    quizAttemptRows,
    dynQuestionRows,
    quizSessionRows,
    quizUserStateRows,
    noteRows,
    roadmapRows,
    roadmapActRows,
    actProgressRows,
    metaRows,
  ] = await Promise.all([
    db.select().from(schema.roles),
    db.select().from(schema.users),
    db.select().from(schema.studentProfiles),
    db.select().from(schema.userPreferences),
    db.select().from(schema.careerRoles),
    db.select().from(schema.competencyCategories),
    db.select().from(schema.skills),
    db.select().from(schema.skillSynonyms),
    db.select().from(schema.jobDescriptions),
    db.select().from(schema.extractedSkills),
    db.select().from(schema.industrySkillWeights),
    db.select().from(schema.questions),
    db.select().from(schema.questionOptions),
    db.select().from(schema.assessmentAttempts),
    db.select().from(schema.studentAnswers),
    db.select().from(schema.assessmentResults),
    db.select().from(schema.learningResources),
    db.select().from(schema.resourceProgress),
    db.select().from(schema.resourceVisits),
    db.select().from(schema.resourceQuizAttempts),
    db.select().from(schema.dynamicQuizQuestions),
    db.select().from(schema.quizSessions),
    db.select().from(schema.quizUserState),
    db.select().from(schema.studyNotes),
    db.select().from(schema.learningRoadmaps),
    db.select().from(schema.roadmapActivities),
    db.select().from(schema.studentLearningProgress),
    db.select().from(schema.appMeta),
  ]);

  if (roleRows.length > 0) {
    target.roles = roleRows.map((r) => ({
      id: r.id,
      name: r.name === 'admin' ? 'admin' : 'student',
      description: r.description,
      permissions: r.permissions,
    }));
  }

  target.users = userRows
    .sort((a, b) => a.id - b.id)
    .map((u) => ({
      id: u.id,
      full_name: u.fullName,
      email: u.email,
      password_hash: u.passwordHash,
      firebase_uid: u.firebaseUid,
      role: u.role === 'admin' ? 'admin' : 'student',
      is_active: u.isActive,
      is_sample_data: u.isSampleData,
      last_login_at: u.lastLoginAt,
      created_at: u.createdAt,
    }));

  target.profiles = profileRows
    .sort((a, b) => a.id - b.id)
    .map((p) => ({
      id: p.id,
      user_id: p.userId,
      selected_career_role_id: p.selectedCareerRoleId,
      university_name: p.universityName,
      degree_program: p.degreeProgram,
      academic_year: p.academicYear,
      student_id_number: p.studentIdNumber,
      phone: p.phone,
      bio: p.bio,
      avatar_url: p.avatarUrl,
      xp_total: p.xpTotal,
      current_level: p.currentLevel,
      streak_days: p.streakDays,
      last_activity_date: p.lastActivityDate,
      onboarding_completed: p.onboardingCompleted,
    }));

  target.preferences = prefRows.map((p) => ({
    user_id: p.userId,
    theme_mode: p.themeMode,
    email_notifications: p.emailNotifications,
    assessment_reminders: p.assessmentReminders,
    roadmap_reminders: p.roadmapReminders,
  }));

  target.careerRoles = careerRoleRows
    .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id)
    .map((cr) => ({
      id: cr.id,
      slug: cr.slug,
      title: cr.title,
      description: cr.description,
      status: cr.status,
      is_active: cr.isActive,
      display_order: cr.displayOrder,
    }));

  target.categories = categoryRows
    .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id)
    .map((c) => ({
      id: c.id,
      career_role_id: c.careerRoleId,
      name: c.name,
      slug: c.slug,
      category_type: c.categoryType,
      description: c.description,
      display_order: c.displayOrder,
    }));

  target.skills = skillRows
    .sort((a, b) => a.id - b.id)
    .map((s) => ({
      id: s.id,
      career_role_id: s.careerRoleId,
      category_id: s.categoryId,
      name: s.name,
      normalized_name: s.normalizedName,
      skill_type: s.skillType,
      description: s.description,
      target_competency_level: s.targetCompetencyLevel,
      target_score_pct: s.targetScorePct,
      is_active: s.isActive,
    }));

  target.synonyms = synonymRows
    .sort((a, b) => a.id - b.id)
    .map((syn) => ({
      id: syn.id,
      skill_id: syn.skillId,
      career_role_id: syn.careerRoleId,
      synonym: syn.synonym,
      normalized_synonym: syn.normalizedSynonym,
      source: syn.source,
    }));

  target.jobDescriptions = jdRows
    .sort((a, b) => a.id - b.id)
    .map((jd) => ({
      id: jd.id,
      career_role_id: jd.careerRoleId,
      uploaded_by: jd.uploadedBy,
      job_title: jd.jobTitle,
      company: jd.company,
      location: jd.location,
      published_or_collected_date: jd.publishedOrCollectedDate,
      source_platform: jd.sourcePlatform,
      source_url: jd.sourceUrl,
      original_text: jd.originalText,
      cleaned_text: jd.cleanedText,
      file_name: jd.fileName,
      file_type: jd.fileType,
      content_hash: jd.contentHash,
      is_sample_data: jd.isSampleData,
      processing_status: jd.processingStatus,
      created_at: jd.createdAt,
    }));

  target.extractedSkills = extractedRows
    .sort((a, b) => a.id - b.id)
    .map((es) => ({
      id: es.id,
      job_description_id: es.jobDescriptionId,
      skill_id: es.skillId,
      raw_term: es.rawTerm,
      matched_method: es.matchedMethod,
      confidence_score: es.confidenceScore,
      emphasis_label: es.emphasisLabel,
      emphasis_score: es.emphasisScore,
      source_excerpt: es.sourceExcerpt,
      review_status: es.reviewStatus,
      review_notes: es.reviewNotes,
      reviewed_by: es.reviewedBy,
      reviewed_at: es.reviewedAt,
      updated_at: es.updatedAt,
    }));

  target.weights = weightRows
    .sort((a, b) => a.id - b.id)
    .map((w) => ({
      id: w.id,
      career_role_id: w.careerRoleId,
      skill_id: w.skillId,
      jd_occurrence_count: w.jdOccurrenceCount,
      frequency_norm: w.frequencyNorm,
      recency_norm: w.recencyNorm,
      emphasis_norm: w.emphasisNorm,
      calculated_weight: w.calculatedWeight,
      normalized_weight: w.normalizedWeight,
      methodology_note: w.methodologyNote,
      review_status: w.reviewStatus,
      approved_by: w.approvedBy,
      approved_at: w.approvedAt,
    }));

  target.questions = questionRows
    .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id)
    .map((q) => ({
      id: q.id,
      career_role_id: q.careerRoleId,
      category_id: q.categoryId,
      skill_id: q.skillId,
      question_type: q.questionType,
      competency_level: q.competencyLevel,
      scenario_text: q.scenarioText,
      question_text: q.questionText,
      explanation: q.explanation,
      points: q.points,
      display_order: q.displayOrder,
      is_active: q.isActive,
      created_by: q.createdBy,
      updated_at: q.updatedAt,
    }));

  target.options = optionRows
    .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id)
    .map((o) => ({
      id: o.id,
      question_id: o.questionId,
      option_label: o.optionLabel,
      option_text: o.optionText,
      is_correct: o.isCorrect,
      display_order: o.displayOrder,
    }));

  target.attempts = attemptRows
    .sort((a, b) => a.id - b.id)
    .map((a) => ({
      id: a.id,
      user_id: a.userId,
      career_role_id: a.careerRoleId,
      category_id: a.categoryId,
      status: a.status,
      started_at: a.startedAt,
      submitted_at: a.submittedAt,
      duration_seconds: a.durationSeconds,
      total_questions: a.totalQuestions,
      answered_count: a.answeredCount,
      question_ids: a.questionIds,
    }));

  target.answers = answerRows.map((ans) => ({
    attempt_id: ans.attemptId,
    question_id: ans.questionId,
    selected_option_id: ans.selectedOptionId,
    time_spent_seconds: ans.timeSpentSeconds,
  }));

  target.results = resultRows
    .sort((a, b) => a.id - b.id)
    .map((res) => ({
      id: res.id,
      attempt_id: res.attemptId,
      user_id: res.userId,
      career_role_id: res.careerRoleId,
      evaluated_at: res.evaluatedAt,
      duration_seconds: res.durationSeconds,
      overall_score_pct: res.overallScorePct,
      objective_score_pct: res.objectiveScorePct,
      scenario_score_pct: res.scenarioScorePct,
      correct_count: res.correctCount,
      total_questions: res.totalQuestions,
      answered_count: res.answeredCount,
      points_earned: res.pointsEarned,
      points_possible: res.pointsPossible,
      industry_skill_match_pct: res.industrySkillMatchPct,
      career_readiness_score: res.careerReadinessScore,
      scoring_methodology_version: res.scoringMethodologyVersion,
      readiness_breakdown: res.readinessBreakdown,
      category_breakdown: res.categoryBreakdown.map((cb) => ({
        ...cb,
        status: cb.status as CareerMateStore['results'][number]['category_breakdown'][number]['status'],
      })),
      calculation_notes: res.calculationNotes,
      xp_awarded: res.xpAwarded,
      skill_results: res.skillResults.map((sr) => ({
        ...sr,
        assessment_status:
          sr.assessment_status as CareerMateStore['results'][number]['skill_results'][number]['assessment_status'],
      })),
    }));

  target.resources = resourceRows
    .sort((a, b) => a.id - b.id)
    .map((r) => ({
      id: r.id,
      skill_id: r.skillId,
      category_id: r.categoryId,
      title: r.title,
      provider: r.provider,
      resource_type: r.resourceType,
      external_url: r.externalUrl,
      difficulty_level: r.difficultyLevel,
      estimated_duration: r.estimatedDuration,
      description: r.description,
      availability_status: r.availabilityStatus,
      created_by: r.createdBy,
    }));

  target.resourceProgress = resProgressRows.map((rp) => ({
    user_id: rp.userId,
    resource_id: rp.resourceId,
    progress_status: rp.progressStatus,
    progress_pct: rp.progressPct,
    updated_at: rp.updatedAt,
  }));

  target.resourceVisits = resVisitRows.map((rv) => ({
    user_id: rv.userId,
    resource_id: rv.resourceId,
    visit_count: rv.visitCount,
    last_visited_at: rv.lastVisitedAt,
  }));

  target.resourceQuizAttempts = quizAttemptRows
    .sort((a, b) => a.id - b.id)
    .map((qa) => ({
      id: qa.id,
      user_id: qa.userId,
      resource_id: qa.resourceId,
      resource_title: qa.resourceTitle,
      skill_name: qa.skillName,
      score_pct: qa.scorePct,
      correct_count: qa.correctCount,
      total_questions: qa.totalQuestions,
      passed: qa.passed,
      mastery_level: qa.masteryLevel,
      xp_awarded: qa.xpAwarded,
      submitted_at: qa.submittedAt,
      question_reviews: qa.questionReviews,
    }));

  target.studyNotes = noteRows
    .sort((a, b) => a.id - b.id)
    .map((n) => ({
      id: n.id,
      user_id: n.userId,
      title: n.title,
      content: n.content,
      resource_id: n.resourceId,
      skill_id: n.skillId,
      progress_tag: n.progressTag as CareerMateStore['studyNotes'][number]['progress_tag'],
      tags: n.tags,
      is_pinned: n.isPinned,
      created_at: n.createdAt,
      updated_at: n.updatedAt,
    }));

  target.roadmaps = roadmapRows
    .sort((a, b) => a.id - b.id)
    .map((rm) => ({
      id: rm.id,
      user_id: rm.userId,
      career_role_id: rm.careerRoleId,
      based_on_attempt_id: rm.basedOnAttemptId,
      title: rm.title,
      current_learning_level: rm.currentLearningLevel,
      is_active: rm.isActive,
      overall_progress_pct: rm.overallProgressPct,
      last_refreshed_at: rm.lastRefreshedAt,
    }));

  target.roadmapActivities = roadmapActRows
    .sort((a, b) => a.stageOrder - b.stageOrder || a.id - b.id)
    .map((act) => ({
      id: act.id,
      roadmap_id: act.roadmapId,
      skill_id: act.skillId,
      primary_resource_id: act.primaryResourceId,
      stage_order: act.stageOrder,
      phase_order: (act.phaseOrder >= 1 && act.phaseOrder <= 4 ? act.phaseOrder : 1) as
        | 1
        | 2
        | 3
        | 4,
      phase_label: act.phaseLabel,
      title: act.title,
      why_important: act.whyImportant,
      recommended_activity: act.recommendedActivity,
      learning_activities: act.learningActivities,
      practical_tasks: act.practicalTasks,
      current_competency: act.currentCompetency,
      target_competency: act.targetCompetency,
      current_score_pct: act.currentScorePct,
      target_score_pct: act.targetScorePct,
      gap_value: act.gapValue,
      industry_weight: act.industryWeight,
      priority_level: act.priorityLevel,
      rationale: act.rationale,
      xp_reward: act.xpReward,
      estimated_hours: act.estimatedHours,
    }));

  target.activityProgress = actProgressRows.map((ap) => ({
    user_id: ap.userId,
    activity_id: ap.activityId,
    progress_status: ap.progressStatus,
    progress_pct: ap.progressPct,
    self_reported: ap.selfReported,
    completed_task_ids: ap.completedTaskIds,
    xp_awarded_flag: ap.xpAwardedFlag,
    student_notes: ap.studentNotes,
    started_at: ap.startedAt,
    completed_at: ap.completedAt,
    updated_at: ap.updatedAt,
  }));

  // Restore dynamic quiz state maps
  target.dynamicQuizPool.clear();
  for (const dq of dynQuestionRows) {
    const list = target.dynamicQuizPool.get(dq.resourceId) ?? [];
    list.push(dq.questionJson as unknown as ResourceQuizQuestionSpec);
    target.dynamicQuizPool.set(dq.resourceId, list);
  }

  target.activeQuizSessions.clear();
  for (const qs of quizSessionRows) {
    target.activeQuizSessions.set(qs.sessionId, {
      sessionId: qs.sessionId,
      userId: qs.userId,
      resourceId: qs.resourceId,
      version: qs.version,
      source: qs.source,
      generatedAt: qs.generatedAt,
      submitted: qs.submitted,
      questions: qs.questionsJson as unknown as ResourceQuizQuestionSpec[],
    });
  }

  target.resourceQuizVersion.clear();
  target.seenQuizStems.clear();
  target.lastQuizSessionIds.clear();
  target.latestQuizSessionKey.clear();
  for (const qus of quizUserStateRows) {
    const key = `${qus.userId}:${qus.resourceId}`;
    target.resourceQuizVersion.set(key, qus.version);
    target.seenQuizStems.set(key, new Set(qus.seenStems));
    target.lastQuizSessionIds.set(key, new Set(qus.lastQuestionIds));
    if (qus.latestSessionKey) {
      target.latestQuizSessionKey.set(key, qus.latestSessionKey);
    }
  }

  // Restore persistent sequence markers
  const maxId = Math.max(
    0,
    ...target.roles.map((r) => r.id),
    ...target.users.map((u) => u.id),
    ...target.profiles.map((p) => p.id),
    ...target.careerRoles.map((cr) => cr.id),
    ...target.categories.map((c) => c.id),
    ...target.skills.map((s) => s.id),
    ...target.synonyms.map((s) => s.id),
    ...target.jobDescriptions.map((j) => j.id),
    ...target.extractedSkills.map((e) => e.id),
    ...target.weights.map((w) => w.id),
    ...target.questions.map((q) => q.id),
    ...target.options.map((o) => o.id),
    ...target.attempts.map((a) => a.id),
    ...target.results.map((r) => r.id),
    ...target.resources.map((r) => r.id),
    ...target.resourceQuizAttempts.map((q) => q.id),
    ...target.studyNotes.map((n) => n.id),
    ...target.roadmaps.map((rm) => rm.id),
    ...target.roadmapActivities.map((a) => a.id),
  );
  target.setSeq(maxId + 1);

  const metaDynId = metaRows.find((m) => m.key === 'next_dynamic_question_id');
  const maxDynId = Math.max(20000, ...dynQuestionRows.map((d) => d.questionId));
  target.setNextDynamicQuestionId(
    Math.max(maxDynId + 1, metaDynId ? Number(metaDynId.value) || 20001 : 20001),
  );
}

/**
 * Lazily hydrates the CareerMate store from PostgreSQL on first incoming request.
 * Never runs startup probe loops on module load.
 * Seeds idempotently if and only if the database has no career roles yet.
 */
export async function ensureDbHydrated(): Promise<void> {
  if (hydrated) return;
  if (!isDatabaseConfigured()) {
    throw new Error(
      'PostgreSQL environment variables are missing. Set DATABASE_URL (Supabase/Vercel) or SQL_HOST, SQL_USER, SQL_PASSWORD, SQL_DB_NAME (Cloud SQL).',
    );
  }
  if (hydrationInFlight) {
    return hydrationInFlight;
  }

  hydrationInFlight = (async () => {
    try {
      await ensurePersistentTokenSecret(db);

      const [{ count }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.careerRoles);

      if (count === 0) {
        // Fresh PostgreSQL database — seed once transactionally and preserve exact IDs
        store.careerRoles = [];
        seedStore(store);
        await db.transaction(async (tx) => {
          await insertFullStoreInTx(tx, store);
        });
      } else {
        // Existing PostgreSQL database — load everything without resetting or overwriting
        await loadStoreFromDb(store);
      }

      hydrated = true;
    } catch (error) {
      hydrationInFlight = null;
      throw wrapDbError('ensureDbHydrated', error);
    }
  })();

  return hydrationInFlight;
}

// ---------------------------------------------------------------------------
// Scoped Transactional Persistence Helpers
// ---------------------------------------------------------------------------

export async function persistUserBundle(userId: number): Promise<void> {
  try {
    const user = store.users.find((u) => u.id === userId);
    if (!user) return;
    const profile = store.profiles.find((p) => p.user_id === userId);
    const pref = store.preferences.find((p) => p.user_id === userId);

    await db.transaction(async (tx) => {
      await tx
        .insert(schema.users)
        .values({
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          passwordHash: user.password_hash,
          firebaseUid: user.firebase_uid ?? null,
          role: user.role,
          isActive: user.is_active,
          isSampleData: user.is_sample_data,
          lastLoginAt: user.last_login_at,
          createdAt: user.created_at,
        })
        .onConflictDoUpdate({
          target: schema.users.id,
          set: {
            fullName: user.full_name,
            email: user.email,
            passwordHash: user.password_hash,
            firebaseUid: user.firebase_uid ?? null,
            role: user.role,
            isActive: user.is_active,
            lastLoginAt: user.last_login_at,
          },
        });

      if (profile) {
        await tx
          .insert(schema.studentProfiles)
          .values({
            id: profile.id,
            userId: profile.user_id,
            selectedCareerRoleId: profile.selected_career_role_id,
            universityName: profile.university_name,
            degreeProgram: profile.degree_program,
            academicYear: profile.academic_year,
            studentIdNumber: profile.student_id_number,
            phone: profile.phone,
            bio: profile.bio,
            avatarUrl: profile.avatar_url,
            xpTotal: profile.xp_total,
            currentLevel: profile.current_level,
            streakDays: profile.streak_days,
            lastActivityDate: profile.last_activity_date,
            onboardingCompleted: profile.onboarding_completed,
          })
          .onConflictDoUpdate({
            target: schema.studentProfiles.userId,
            set: {
              selectedCareerRoleId: profile.selected_career_role_id,
              universityName: profile.university_name,
              degreeProgram: profile.degree_program,
              academicYear: profile.academic_year,
              studentIdNumber: profile.student_id_number,
              phone: profile.phone,
              bio: profile.bio,
              avatarUrl: profile.avatar_url,
              xpTotal: profile.xp_total,
              currentLevel: profile.current_level,
              streakDays: profile.streak_days,
              lastActivityDate: profile.last_activity_date,
              onboardingCompleted: profile.onboarding_completed,
            },
          });
      }

      if (pref) {
        await tx
          .insert(schema.userPreferences)
          .values({
            userId: pref.user_id,
            themeMode: pref.theme_mode,
            emailNotifications: pref.email_notifications,
            assessmentReminders: pref.assessment_reminders,
            roadmapReminders: pref.roadmap_reminders,
          })
          .onConflictDoUpdate({
            target: schema.userPreferences.userId,
            set: {
              themeMode: pref.theme_mode,
              emailNotifications: pref.email_notifications,
              assessmentReminders: pref.assessment_reminders,
              roadmapReminders: pref.roadmap_reminders,
            },
          });
      }
    });
  } catch (error) {
    throw wrapDbError('persistUserBundle', error);
  }
}

export async function persistAssessmentAttempt(attemptId: number): Promise<void> {
  try {
    const attempt = store.attempts.find((a) => a.id === attemptId);
    if (!attempt) return;
    const answers = store.answers.filter((a) => a.attempt_id === attemptId);
    const result = store.results.find((r) => r.attempt_id === attemptId);
    const profile = store.profiles.find((p) => p.user_id === attempt.user_id);

    await db.transaction(async (tx) => {
      await tx
        .insert(schema.assessmentAttempts)
        .values({
          id: attempt.id,
          userId: attempt.user_id,
          careerRoleId: attempt.career_role_id,
          categoryId: attempt.category_id,
          status: attempt.status,
          startedAt: attempt.started_at,
          submittedAt: attempt.submitted_at,
          durationSeconds: attempt.duration_seconds,
          totalQuestions: attempt.total_questions,
          answeredCount: attempt.answered_count,
          questionIds: attempt.question_ids,
        })
        .onConflictDoUpdate({
          target: schema.assessmentAttempts.id,
          set: {
            status: attempt.status,
            submittedAt: attempt.submitted_at,
            durationSeconds: attempt.duration_seconds,
            answeredCount: attempt.answered_count,
            questionIds: attempt.question_ids,
          },
        });

      await tx.delete(schema.studentAnswers).where(eq(schema.studentAnswers.attemptId, attemptId));
      if (answers.length > 0) {
        await tx.insert(schema.studentAnswers).values(
          answers.map((ans) => ({
            attemptId: ans.attempt_id,
            questionId: ans.question_id,
            selectedOptionId: ans.selected_option_id,
            timeSpentSeconds: ans.time_spent_seconds,
          })),
        );
      }

      if (result) {
        await tx
          .insert(schema.assessmentResults)
          .values({
            id: result.id,
            attemptId: result.attempt_id,
            userId: result.user_id,
            careerRoleId: result.career_role_id,
            evaluatedAt: result.evaluated_at,
            durationSeconds: result.duration_seconds,
            overallScorePct: result.overall_score_pct,
            objectiveScorePct: result.objective_score_pct,
            scenarioScorePct: result.scenario_score_pct,
            correctCount: result.correct_count,
            totalQuestions: result.total_questions,
            answeredCount: result.answered_count,
            pointsEarned: result.points_earned,
            pointsPossible: result.points_possible,
            industrySkillMatchPct: result.industry_skill_match_pct,
            careerReadinessScore: result.career_readiness_score,
            scoringMethodologyVersion: result.scoring_methodology_version,
            readinessBreakdown: result.readiness_breakdown,
            categoryBreakdown: result.category_breakdown,
            calculationNotes: result.calculation_notes,
            xpAwarded: result.xp_awarded,
            skillResults: result.skill_results,
          })
          .onConflictDoUpdate({
            target: schema.assessmentResults.attemptId,
            set: {
              overallScorePct: result.overall_score_pct,
              objectiveScorePct: result.objective_score_pct,
              scenarioScorePct: result.scenario_score_pct,
              industrySkillMatchPct: result.industry_skill_match_pct,
              careerReadinessScore: result.career_readiness_score,
              readinessBreakdown: result.readiness_breakdown,
              categoryBreakdown: result.category_breakdown,
              skillResults: result.skill_results,
              xpAwarded: result.xp_awarded,
            },
          });
      }

      if (profile) {
        await tx
          .update(schema.studentProfiles)
          .set({
            xpTotal: profile.xp_total,
            currentLevel: profile.current_level,
            streakDays: profile.streak_days,
            lastActivityDate: profile.last_activity_date,
          })
          .where(eq(schema.studentProfiles.userId, profile.user_id));
      }
    });
  } catch (error) {
    throw wrapDbError('persistAssessmentAttempt', error);
  }
}

export async function persistRoadmapForUserRole(userId: number, careerRoleId?: number): Promise<void> {
  try {
    const targetRoadmaps = store.roadmaps.filter(
      (rm) => rm.user_id === userId && (careerRoleId === undefined || rm.career_role_id === careerRoleId),
    );
    if (targetRoadmaps.length === 0) return;

    await db.transaction(async (tx) => {
      for (const rm of targetRoadmaps) {
        await tx
          .insert(schema.learningRoadmaps)
          .values({
            id: rm.id,
            userId: rm.user_id,
            careerRoleId: rm.career_role_id,
            basedOnAttemptId: rm.based_on_attempt_id,
            title: rm.title,
            currentLearningLevel: rm.current_learning_level,
            isActive: rm.is_active,
            overallProgressPct: rm.overall_progress_pct,
            lastRefreshedAt: rm.last_refreshed_at,
          })
          .onConflictDoUpdate({
            target: schema.learningRoadmaps.id,
            set: {
              basedOnAttemptId: rm.based_on_attempt_id,
              title: rm.title,
              currentLearningLevel: rm.current_learning_level,
              isActive: rm.is_active,
              overallProgressPct: rm.overall_progress_pct,
              lastRefreshedAt: rm.last_refreshed_at,
            },
          });

        const acts = store.roadmapActivities.filter((a) => a.roadmap_id === rm.id);
        const keepIds = acts.map((a) => a.id);

        if (keepIds.length > 0) {
          await tx
            .delete(schema.roadmapActivities)
            .where(
              and(
                eq(schema.roadmapActivities.roadmapId, rm.id),
                notInArray(schema.roadmapActivities.id, keepIds),
              ),
            );
        } else {
          await tx
            .delete(schema.roadmapActivities)
            .where(eq(schema.roadmapActivities.roadmapId, rm.id));
        }

        for (const act of acts) {
          await tx
            .insert(schema.roadmapActivities)
            .values({
              id: act.id,
              roadmapId: act.roadmap_id,
              skillId: act.skill_id,
              primaryResourceId: act.primary_resource_id,
              stageOrder: act.stage_order,
              phaseOrder: act.phase_order,
              phaseLabel: act.phase_label,
              title: act.title,
              whyImportant: act.why_important,
              recommendedActivity: act.recommended_activity,
              learningActivities: act.learning_activities,
              practicalTasks: act.practical_tasks,
              currentCompetency: act.current_competency,
              targetCompetency: act.target_competency,
              currentScorePct: act.current_score_pct,
              targetScorePct: act.target_score_pct,
              gapValue: act.gap_value,
              industryWeight: act.industry_weight,
              priorityLevel: act.priority_level,
              rationale: act.rationale,
              xpReward: act.xp_reward,
              estimatedHours: act.estimated_hours,
            })
            .onConflictDoUpdate({
              target: schema.roadmapActivities.id,
              set: {
                primaryResourceId: act.primary_resource_id,
                stageOrder: act.stage_order,
                phaseOrder: act.phase_order,
                phaseLabel: act.phase_label,
                title: act.title,
                whyImportant: act.why_important,
                recommendedActivity: act.recommended_activity,
                learningActivities: act.learning_activities,
                practicalTasks: act.practical_tasks,
                currentCompetency: act.current_competency,
                targetCompetency: act.target_competency,
                currentScorePct: act.current_score_pct,
                targetScorePct: act.target_score_pct,
                gapValue: act.gap_value,
                industryWeight: act.industry_weight,
                priorityLevel: act.priority_level,
                rationale: act.rationale,
                xpReward: act.xp_reward,
                estimatedHours: act.estimated_hours,
              },
            });
        }

        if (keepIds.length > 0) {
          const progs = store.activityProgress.filter(
            (ap) => ap.user_id === userId && keepIds.includes(ap.activity_id),
          );
          for (const ap of progs) {
            await tx
              .insert(schema.studentLearningProgress)
              .values({
                userId: ap.user_id,
                activityId: ap.activity_id,
                progressStatus: ap.progress_status,
                progressPct: ap.progress_pct,
                selfReported: ap.self_reported,
                completedTaskIds: ap.completed_task_ids,
                xpAwardedFlag: ap.xp_awarded_flag,
                studentNotes: ap.student_notes,
                startedAt: ap.started_at,
                completedAt: ap.completed_at,
                updatedAt: ap.updated_at,
              })
              .onConflictDoUpdate({
                target: [
                  schema.studentLearningProgress.userId,
                  schema.studentLearningProgress.activityId,
                ],
                set: {
                  progressStatus: ap.progress_status,
                  progressPct: ap.progress_pct,
                  selfReported: ap.self_reported,
                  completedTaskIds: ap.completed_task_ids,
                  xpAwardedFlag: ap.xp_awarded_flag,
                  studentNotes: ap.student_notes,
                  startedAt: ap.started_at,
                  completedAt: ap.completed_at,
                  updatedAt: ap.updated_at,
                },
              });
          }
        }
      }
    });
  } catch (error) {
    throw wrapDbError('persistRoadmapForUserRole', error);
  }
}

export async function persistActivityProgress(userId: number, activityId: number): Promise<void> {
  try {
    const progress = store.activityProgress.find(
      (ap) => ap.user_id === userId && ap.activity_id === activityId,
    );
    const activity = store.roadmapActivities.find((a) => a.id === activityId);
    if (!progress || !activity) return;
    const roadmap = store.roadmaps.find((rm) => rm.id === activity.roadmap_id);
    const profile = store.profiles.find((p) => p.user_id === userId);

    await db.transaction(async (tx) => {
      await tx
        .insert(schema.studentLearningProgress)
        .values({
          userId: progress.user_id,
          activityId: progress.activity_id,
          progressStatus: progress.progress_status,
          progressPct: progress.progress_pct,
          selfReported: progress.self_reported,
          completedTaskIds: progress.completed_task_ids,
          xpAwardedFlag: progress.xp_awarded_flag,
          studentNotes: progress.student_notes,
          startedAt: progress.started_at,
          completedAt: progress.completed_at,
          updatedAt: progress.updated_at,
        })
        .onConflictDoUpdate({
          target: [
            schema.studentLearningProgress.userId,
            schema.studentLearningProgress.activityId,
          ],
          set: {
            progressStatus: progress.progress_status,
            progressPct: progress.progress_pct,
            selfReported: progress.self_reported,
            completedTaskIds: progress.completed_task_ids,
            xpAwardedFlag: progress.xp_awarded_flag,
            studentNotes: progress.student_notes,
            startedAt: progress.started_at,
            completedAt: progress.completed_at,
            updatedAt: progress.updated_at,
          },
        });

      if (roadmap) {
        await tx
          .update(schema.learningRoadmaps)
          .set({
            overallProgressPct: roadmap.overall_progress_pct,
            lastRefreshedAt: roadmap.last_refreshed_at,
          })
          .where(eq(schema.learningRoadmaps.id, roadmap.id));
      }

      if (profile) {
        await tx
          .update(schema.studentProfiles)
          .set({
            xpTotal: profile.xp_total,
            currentLevel: profile.current_level,
            streakDays: profile.streak_days,
            lastActivityDate: profile.last_activity_date,
          })
          .where(eq(schema.studentProfiles.userId, userId));
      }
    });
  } catch (error) {
    throw wrapDbError('persistActivityProgress', error);
  }
}

export async function persistResourceState(userId: number, resourceId: number): Promise<void> {
  try {
    const rp = store.resourceProgress.find(
      (p) => p.user_id === userId && p.resource_id === resourceId,
    );
    const rv = store.resourceVisits.find(
      (v) => v.user_id === userId && v.resource_id === resourceId,
    );
    const profile = store.profiles.find((p) => p.user_id === userId);

    await db.transaction(async (tx) => {
      if (rp) {
        await tx
          .insert(schema.resourceProgress)
          .values({
            userId: rp.user_id,
            resourceId: rp.resource_id,
            progressStatus: rp.progress_status,
            progressPct: rp.progress_pct,
            updatedAt: rp.updated_at,
          })
          .onConflictDoUpdate({
            target: [schema.resourceProgress.userId, schema.resourceProgress.resourceId],
            set: {
              progressStatus: rp.progress_status,
              progressPct: rp.progress_pct,
              updatedAt: rp.updated_at,
            },
          });
      }

      if (rv) {
        await tx
          .insert(schema.resourceVisits)
          .values({
            userId: rv.user_id,
            resourceId: rv.resource_id,
            visitCount: rv.visit_count,
            lastVisitedAt: rv.last_visited_at,
          })
          .onConflictDoUpdate({
            target: [schema.resourceVisits.userId, schema.resourceVisits.resourceId],
            set: {
              visitCount: rv.visit_count,
              lastVisitedAt: rv.last_visited_at,
            },
          });
      }

      if (profile) {
        await tx
          .update(schema.studentProfiles)
          .set({
            xpTotal: profile.xp_total,
            currentLevel: profile.current_level,
            streakDays: profile.streak_days,
            lastActivityDate: profile.last_activity_date,
          })
          .where(eq(schema.studentProfiles.userId, userId));
      }
    });
  } catch (error) {
    throw wrapDbError('persistResourceState', error);
  }
}

export async function persistQuizState(
  userId: number,
  resourceId: number,
  options?: { attemptId?: number },
): Promise<void> {
  try {
    const stateKey = `${userId}:${resourceId}`;
    const pool = store.dynamicQuizPool.get(resourceId) ?? [];
    const latestSessionKey = store.latestQuizSessionKey.get(stateKey) ?? null;
    const latestSession = latestSessionKey ? store.activeQuizSessions.get(latestSessionKey) : undefined;
    const version = store.resourceQuizVersion.get(stateKey) ?? 1;
    const seenStems = Array.from(store.seenQuizStems.get(stateKey) ?? []);
    const lastIds = Array.from(store.lastQuizSessionIds.get(stateKey) ?? []);
    const attempt = options?.attemptId
      ? store.resourceQuizAttempts.find((a) => a.id === options.attemptId)
      : undefined;

    await db.transaction(async (tx) => {
      for (const q of pool) {
        await tx
          .insert(schema.dynamicQuizQuestions)
          .values({
            resourceId,
            questionId: q.id,
            normalizedStem: q.question_text.trim().toLowerCase(),
            questionJson: q as unknown as Record<string, unknown>,
            createdAt: new Date().toISOString(),
          })
          .onConflictDoNothing();
      }

      if (latestSession) {
        await tx
          .insert(schema.quizSessions)
          .values({
            sessionId: latestSession.sessionId,
            userId: latestSession.userId,
            resourceId: latestSession.resourceId,
            version: latestSession.version,
            source: latestSession.source,
            generatedAt: latestSession.generatedAt,
            submitted: latestSession.submitted,
            questionsJson: latestSession.questions as unknown as Array<Record<string, unknown>>,
          })
          .onConflictDoUpdate({
            target: schema.quizSessions.sessionId,
            set: {
              submitted: latestSession.submitted,
              questionsJson: latestSession.questions as unknown as Array<Record<string, unknown>>,
            },
          });
      }

      await tx
        .insert(schema.quizUserState)
        .values({
          userId,
          resourceId,
          version,
          seenStems,
          lastQuestionIds: lastIds,
          latestSessionKey,
        })
        .onConflictDoUpdate({
          target: [schema.quizUserState.userId, schema.quizUserState.resourceId],
          set: {
            version,
            seenStems,
            lastQuestionIds: lastIds,
            latestSessionKey,
          },
        });

      await tx
        .insert(schema.appMeta)
        .values({
          key: 'next_dynamic_question_id',
          value: String(store.getNextDynamicQuestionId()),
          updatedAt: new Date().toISOString(),
        })
        .onConflictDoUpdate({
          target: schema.appMeta.key,
          set: {
            value: String(store.getNextDynamicQuestionId()),
            updatedAt: new Date().toISOString(),
          },
        });

      if (attempt) {
        await tx
          .insert(schema.resourceQuizAttempts)
          .values({
            id: attempt.id,
            userId: attempt.user_id,
            resourceId: attempt.resource_id,
            resourceTitle: attempt.resource_title,
            skillName: attempt.skill_name,
            scorePct: attempt.score_pct,
            correctCount: attempt.correct_count,
            totalQuestions: attempt.total_questions,
            passed: attempt.passed,
            masteryLevel: attempt.mastery_level,
            xpAwarded: attempt.xp_awarded,
            submittedAt: attempt.submitted_at,
            questionReviews: attempt.question_reviews,
          })
          .onConflictDoNothing();
      }
    });

    if (options?.attemptId) {
      await persistResourceState(userId, resourceId);
      const profile = store.profiles.find((p) => p.user_id === userId);
      if (profile?.selected_career_role_id) {
        await persistRoadmapForUserRole(userId, profile.selected_career_role_id);
      }
    }
  } catch (error) {
    throw wrapDbError('persistQuizState', error);
  }
}

export async function persistStudyNote(noteId: number): Promise<void> {
  try {
    const note = store.studyNotes.find((n) => n.id === noteId);
    if (!note) return;

    await db
      .insert(schema.studyNotes)
      .values({
        id: note.id,
        userId: note.user_id,
        title: note.title,
        content: note.content,
        resourceId: note.resource_id,
        skillId: note.skill_id,
        progressTag: note.progress_tag,
        tags: note.tags,
        isPinned: note.is_pinned,
        createdAt: note.created_at,
        updatedAt: note.updated_at,
      })
      .onConflictDoUpdate({
        target: schema.studyNotes.id,
        set: {
          title: note.title,
          content: note.content,
          resourceId: note.resource_id,
          skillId: note.skill_id,
          progressTag: note.progress_tag,
          tags: note.tags,
          isPinned: note.is_pinned,
          updatedAt: note.updated_at,
        },
      });
  } catch (error) {
    throw wrapDbError('persistStudyNote', error);
  }
}

export async function deleteStudyNoteRow(noteId: number, userId: number): Promise<void> {
  try {
    await db
      .delete(schema.studyNotes)
      .where(and(eq(schema.studyNotes.id, noteId), eq(schema.studyNotes.userId, userId)));
  } catch (error) {
    throw wrapDbError('deleteStudyNoteRow', error);
  }
}

/**
 * Syncs admin-managed framework tables (roles, categories, skills, synonyms, JDs,
 * extracted skills, weights, questions, options, resources, and user active flags)
 * inside a single atomic PostgreSQL transaction. Never resets student progress/notes.
 */
export async function persistAdminSnapshot(): Promise<void> {
  try {
    await db.transaction(async (tx) => {
      // User status updates
      for (const u of store.users) {
        await tx
          .update(schema.users)
          .set({ isActive: u.is_active })
          .where(eq(schema.users.id, u.id));
      }

      // Career roles
      for (const cr of store.careerRoles) {
        await tx
          .insert(schema.careerRoles)
          .values({
            id: cr.id,
            slug: cr.slug,
            title: cr.title,
            description: cr.description,
            status: cr.status,
            isActive: cr.is_active,
            displayOrder: cr.display_order,
          })
          .onConflictDoUpdate({
            target: schema.careerRoles.id,
            set: {
              slug: cr.slug,
              title: cr.title,
              description: cr.description,
              status: cr.status,
              isActive: cr.is_active,
              displayOrder: cr.display_order,
            },
          });
      }

      // Categories
      for (const c of store.categories) {
        await tx
          .insert(schema.competencyCategories)
          .values({
            id: c.id,
            careerRoleId: c.career_role_id,
            name: c.name,
            slug: c.slug,
            categoryType: c.category_type,
            description: c.description,
            displayOrder: c.display_order,
          })
          .onConflictDoUpdate({
            target: schema.competencyCategories.id,
            set: {
              name: c.name,
              slug: c.slug,
              categoryType: c.category_type,
              description: c.description,
              displayOrder: c.display_order,
            },
          });
      }

      // Skills
      for (const s of store.skills) {
        await tx
          .insert(schema.skills)
          .values({
            id: s.id,
            careerRoleId: s.career_role_id,
            categoryId: s.category_id,
            name: s.name,
            normalizedName: s.normalized_name,
            skillType: s.skill_type,
            description: s.description,
            targetCompetencyLevel: s.target_competency_level,
            targetScorePct: s.target_score_pct,
            isActive: s.is_active,
          })
          .onConflictDoUpdate({
            target: schema.skills.id,
            set: {
              name: s.name,
              normalizedName: s.normalized_name,
              skillType: s.skill_type,
              description: s.description,
              targetCompetencyLevel: s.target_competency_level,
              targetScorePct: s.target_score_pct,
              isActive: s.is_active,
            },
          });
      }

      // Synonyms (insert new + remove deleted)
      const synIds = store.synonyms.map((s) => s.id);
      if (synIds.length > 0) {
        await tx.delete(schema.skillSynonyms).where(notInArray(schema.skillSynonyms.id, synIds));
      } else {
        await tx.delete(schema.skillSynonyms);
      }
      if (store.synonyms.length > 0) {
        await tx
          .insert(schema.skillSynonyms)
          .values(
            store.synonyms.map((syn) => ({
              id: syn.id,
              skillId: syn.skill_id,
              careerRoleId: syn.career_role_id,
              synonym: syn.synonym,
              normalizedSynonym: syn.normalized_synonym,
              source: syn.source,
            })),
          )
          .onConflictDoNothing();
      }

      // Job descriptions + extracted skills
      const jdIds = store.jobDescriptions.map((j) => j.id);
      if (jdIds.length > 0) {
        await tx.delete(schema.jobDescriptions).where(notInArray(schema.jobDescriptions.id, jdIds));
      } else {
        await tx.delete(schema.jobDescriptions);
      }
      for (const jd of store.jobDescriptions) {
        await tx
          .insert(schema.jobDescriptions)
          .values({
            id: jd.id,
            careerRoleId: jd.career_role_id,
            uploadedBy: jd.uploaded_by,
            jobTitle: jd.job_title,
            company: jd.company,
            location: jd.location,
            publishedOrCollectedDate: jd.published_or_collected_date,
            sourcePlatform: jd.source_platform,
            sourceUrl: jd.source_url,
            originalText: jd.original_text,
            cleanedText: jd.cleaned_text,
            fileName: jd.file_name,
            fileType: jd.file_type,
            contentHash: jd.content_hash,
            isSampleData: jd.is_sample_data,
            processingStatus: jd.processing_status,
            createdAt: jd.created_at,
          })
          .onConflictDoUpdate({
            target: schema.jobDescriptions.id,
            set: {
              processingStatus: jd.processing_status,
              cleanedText: jd.cleaned_text,
            },
          });
      }

      const extIds = store.extractedSkills.map((e) => e.id);
      if (extIds.length > 0) {
        await tx.delete(schema.extractedSkills).where(notInArray(schema.extractedSkills.id, extIds));
      } else {
        await tx.delete(schema.extractedSkills);
      }
      for (const es of store.extractedSkills) {
        await tx
          .insert(schema.extractedSkills)
          .values({
            id: es.id,
            jobDescriptionId: es.job_description_id,
            skillId: es.skill_id,
            rawTerm: es.raw_term,
            matchedMethod: es.matched_method,
            confidenceScore: es.confidence_score,
            emphasisLabel: es.emphasis_label,
            emphasisScore: es.emphasis_score,
            sourceExcerpt: es.source_excerpt,
            reviewStatus: es.review_status,
            reviewNotes: es.review_notes,
            reviewedBy: es.reviewed_by,
            reviewedAt: es.reviewed_at,
            updatedAt: es.updated_at,
          })
          .onConflictDoUpdate({
            target: schema.extractedSkills.id,
            set: {
              skillId: es.skill_id,
              reviewStatus: es.review_status,
              reviewNotes: es.review_notes,
              reviewedBy: es.reviewed_by,
              reviewedAt: es.reviewed_at,
              updatedAt: es.updated_at,
            },
          });
      }

      // Industry weights
      for (const w of store.weights) {
        await tx
          .insert(schema.industrySkillWeights)
          .values({
            id: w.id,
            careerRoleId: w.career_role_id,
            skillId: w.skill_id,
            jdOccurrenceCount: w.jd_occurrence_count,
            frequencyNorm: w.frequency_norm,
            recencyNorm: w.recency_norm,
            emphasisNorm: w.emphasis_norm,
            calculatedWeight: w.calculated_weight,
            normalizedWeight: w.normalized_weight,
            methodologyNote: w.methodology_note,
            reviewStatus: w.review_status,
            approvedBy: w.approved_by,
            approvedAt: w.approved_at,
          })
          .onConflictDoUpdate({
            target: schema.industrySkillWeights.id,
            set: {
              jdOccurrenceCount: w.jd_occurrence_count,
              frequencyNorm: w.frequency_norm,
              recencyNorm: w.recency_norm,
              emphasisNorm: w.emphasis_norm,
              calculatedWeight: w.calculated_weight,
              normalizedWeight: w.normalized_weight,
              methodologyNote: w.methodology_note,
              reviewStatus: w.review_status,
              approvedBy: w.approved_by,
              approvedAt: w.approved_at,
            },
          });
      }

      // Questions & options
      const qIds = store.questions.map((q) => q.id);
      if (qIds.length > 0) {
        await tx.delete(schema.questions).where(notInArray(schema.questions.id, qIds));
      } else {
        await tx.delete(schema.questions);
      }
      for (const q of store.questions) {
        await tx
          .insert(schema.questions)
          .values({
            id: q.id,
            careerRoleId: q.career_role_id,
            categoryId: q.category_id,
            skillId: q.skill_id,
            questionType: q.question_type,
            competencyLevel: q.competency_level,
            scenarioText: q.scenario_text,
            questionText: q.question_text,
            explanation: q.explanation,
            points: q.points,
            displayOrder: q.display_order,
            isActive: q.is_active,
            createdBy: q.created_by,
            updatedAt: q.updated_at,
          })
          .onConflictDoUpdate({
            target: schema.questions.id,
            set: {
              careerRoleId: q.career_role_id,
              categoryId: q.category_id,
              skillId: q.skill_id,
              questionType: q.question_type,
              competencyLevel: q.competency_level,
              scenarioText: q.scenario_text,
              questionText: q.question_text,
              explanation: q.explanation,
              points: q.points,
              displayOrder: q.display_order,
              isActive: q.is_active,
              updatedAt: q.updated_at,
            },
          });
      }

      const optIds = store.options.map((o) => o.id);
      if (optIds.length > 0) {
        await tx.delete(schema.questionOptions).where(notInArray(schema.questionOptions.id, optIds));
      } else {
        await tx.delete(schema.questionOptions);
      }
      for (const o of store.options) {
        await tx
          .insert(schema.questionOptions)
          .values({
            id: o.id,
            questionId: o.question_id,
            optionLabel: o.option_label,
            optionText: o.option_text,
            isCorrect: o.is_correct,
            displayOrder: o.display_order,
          })
          .onConflictDoUpdate({
            target: schema.questionOptions.id,
            set: {
              optionLabel: o.option_label,
              optionText: o.option_text,
              isCorrect: o.is_correct,
              displayOrder: o.display_order,
            },
          });
      }

      // Learning resources
      const resIds = store.resources.map((r) => r.id);
      if (resIds.length > 0) {
        await tx
          .delete(schema.learningResources)
          .where(notInArray(schema.learningResources.id, resIds));
      } else {
        await tx.delete(schema.learningResources);
      }
      for (const r of store.resources) {
        await tx
          .insert(schema.learningResources)
          .values({
            id: r.id,
            skillId: r.skill_id,
            categoryId: r.category_id,
            title: r.title,
            provider: r.provider,
            resourceType: r.resource_type,
            externalUrl: r.external_url,
            difficultyLevel: r.difficulty_level,
            estimatedDuration: r.estimated_duration,
            description: r.description,
            availabilityStatus: r.availability_status,
            createdBy: r.created_by,
          })
          .onConflictDoUpdate({
            target: schema.learningResources.id,
            set: {
              skillId: r.skill_id,
              categoryId: r.category_id,
              title: r.title,
              provider: r.provider,
              resourceType: r.resource_type,
              externalUrl: r.external_url,
              difficultyLevel: r.difficulty_level,
              estimatedDuration: r.estimated_duration,
              description: r.description,
              availabilityStatus: r.availability_status,
            },
          });
      }

      await syncPostgresSequences(tx);
    });
  } catch (error) {
    throw wrapDbError('persistAdminSnapshot', error);
  }
}

export async function findOrDeleteResource(resourceId: number): Promise<void> {
  try {
    await db.delete(schema.learningResources).where(eq(schema.learningResources.id, resourceId));
  } catch (error) {
    throw wrapDbError('findOrDeleteResource', error);
  }
}

export async function checkInArraySafety(ids: number[]): Promise<boolean> {
  if (ids.length === 0) return true;
  const rows = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(inArray(schema.users.id, ids));
  return rows.length === ids.length;
}
