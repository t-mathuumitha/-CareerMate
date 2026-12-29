-- ===========================================================================
-- CareerMate — Complete Supabase PostgreSQL Schema (32 Tables)
-- Generated directly from src/db/schema.ts via Drizzle Kit
--
-- How to run in Supabase:
--   1. Open your Supabase project dashboard.
--   2. Go to SQL Editor -> New query.
--   3. Paste this entire file and click Run.
--
-- Notes:
--   - Safe to re-run (uses IF NOT EXISTS and duplicate_object guards).
--   - Enables Row Level Security (RLS) on all tables with no public policies
--     so Supabase's public Data API cannot expose private student data.
--     CareerMate's Express backend (Vercel api/index.ts) connects with your
--     PostgreSQL DATABASE_URL role and continues to work normally.
--   - On the first API request, CareerMate automatically seeds career roles,
--     skills, assessment questions, curated resources, and sample accounts
--     if the career_roles table is empty.
-- ===========================================================================

CREATE TABLE IF NOT EXISTS "app_meta" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL,
	"updated_at" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "assessment_attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"career_role_id" integer NOT NULL,
	"category_id" integer,
	"status" text DEFAULT 'in_progress' NOT NULL,
	"started_at" text NOT NULL,
	"submitted_at" text,
	"duration_seconds" integer,
	"total_questions" integer DEFAULT 0 NOT NULL,
	"answered_count" integer DEFAULT 0 NOT NULL,
	"question_ids" jsonb DEFAULT '[]'::jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS "assessment_results" (
	"id" serial PRIMARY KEY NOT NULL,
	"attempt_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"career_role_id" integer NOT NULL,
	"evaluated_at" text NOT NULL,
	"duration_seconds" integer,
	"overall_score_pct" double precision NOT NULL,
	"objective_score_pct" double precision NOT NULL,
	"scenario_score_pct" double precision NOT NULL,
	"correct_count" integer NOT NULL,
	"total_questions" integer NOT NULL,
	"answered_count" integer NOT NULL,
	"points_earned" double precision NOT NULL,
	"points_possible" double precision NOT NULL,
	"industry_skill_match_pct" double precision,
	"career_readiness_score" double precision,
	"scoring_methodology_version" text NOT NULL,
	"readiness_breakdown" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"category_breakdown" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"calculation_notes" text,
	"xp_awarded" integer DEFAULT 0 NOT NULL,
	"skill_results" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "assessment_results_attempt_id_unique" UNIQUE("attempt_id")
);

CREATE TABLE IF NOT EXISTS "career_roles" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"status" text DEFAULT 'active' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "career_roles_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "competency_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"career_role_id" integer NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"category_type" text NOT NULL,
	"description" text,
	"display_order" integer DEFAULT 0 NOT NULL
);

CREATE TABLE IF NOT EXISTS "dynamic_quiz_questions" (
	"id" serial PRIMARY KEY NOT NULL,
	"resource_id" integer NOT NULL,
	"question_id" integer NOT NULL,
	"normalized_stem" text NOT NULL,
	"question_json" jsonb NOT NULL,
	"created_at" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "extracted_skills" (
	"id" serial PRIMARY KEY NOT NULL,
	"job_description_id" integer NOT NULL,
	"skill_id" integer,
	"raw_term" text NOT NULL,
	"matched_method" text NOT NULL,
	"confidence_score" double precision NOT NULL,
	"emphasis_label" text NOT NULL,
	"emphasis_score" double precision NOT NULL,
	"source_excerpt" text NOT NULL,
	"review_status" text DEFAULT 'pending_review' NOT NULL,
	"review_notes" text,
	"reviewed_by" integer,
	"reviewed_at" text,
	"updated_at" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "industry_skill_weights" (
	"id" serial PRIMARY KEY NOT NULL,
	"career_role_id" integer NOT NULL,
	"skill_id" integer NOT NULL,
	"jd_occurrence_count" integer DEFAULT 0 NOT NULL,
	"frequency_norm" double precision DEFAULT 0 NOT NULL,
	"recency_norm" double precision DEFAULT 0 NOT NULL,
	"emphasis_norm" double precision DEFAULT 0 NOT NULL,
	"calculated_weight" double precision DEFAULT 0 NOT NULL,
	"normalized_weight" double precision DEFAULT 0 NOT NULL,
	"methodology_note" text DEFAULT '' NOT NULL,
	"review_status" text DEFAULT 'pending_review' NOT NULL,
	"approved_by" integer,
	"approved_at" text
);

CREATE TABLE IF NOT EXISTS "job_descriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"career_role_id" integer NOT NULL,
	"uploaded_by" integer NOT NULL,
	"job_title" text NOT NULL,
	"company" text NOT NULL,
	"location" text,
	"published_or_collected_date" text NOT NULL,
	"source_platform" text NOT NULL,
	"source_url" text,
	"original_text" text NOT NULL,
	"cleaned_text" text,
	"file_name" text,
	"file_type" text,
	"content_hash" text NOT NULL,
	"is_sample_data" boolean DEFAULT false NOT NULL,
	"processing_status" text DEFAULT 'pending' NOT NULL,
	"created_at" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "learning_resources" (
	"id" serial PRIMARY KEY NOT NULL,
	"skill_id" integer NOT NULL,
	"category_id" integer,
	"title" text NOT NULL,
	"provider" text NOT NULL,
	"resource_type" text NOT NULL,
	"external_url" text NOT NULL,
	"difficulty_level" text NOT NULL,
	"estimated_duration" text,
	"description" text,
	"availability_status" text DEFAULT 'available' NOT NULL,
	"created_by" integer
);

CREATE TABLE IF NOT EXISTS "learning_roadmaps" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"career_role_id" integer NOT NULL,
	"based_on_attempt_id" integer,
	"title" text NOT NULL,
	"current_learning_level" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"overall_progress_pct" double precision DEFAULT 0 NOT NULL,
	"last_refreshed_at" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "mock_interview_questions" (
	"id" serial PRIMARY KEY NOT NULL,
	"interview_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"question_order" integer NOT NULL,
	"parent_question_id" integer,
	"is_follow_up" boolean DEFAULT false NOT NULL,
	"question_type" text NOT NULL,
	"target_skill_id" integer,
	"target_skill_name" text,
	"competency_focus" text NOT NULL,
	"question_text" text NOT NULL,
	"follow_up_reason" text,
	"student_answer" text,
	"answer_status" text DEFAULT 'unanswered' NOT NULL,
	"question_score" double precision,
	"criterion_scores_json" jsonb,
	"feedback_json" jsonb,
	"answered_at" text,
	"evaluated_at" text,
	"created_at" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "mock_interviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"career_role_id" integer NOT NULL,
	"career_role_title" text NOT NULL,
	"interview_type" text NOT NULL,
	"difficulty" text NOT NULL,
	"question_count" integer NOT NULL,
	"based_on_attempt_id" integer,
	"based_on_resume_analysis_id" integer,
	"context_summary_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'in_progress' NOT NULL,
	"idempotency_key" text,
	"current_question_index" integer DEFAULT 0 NOT NULL,
	"follow_ups_used" integer DEFAULT 0 NOT NULL,
	"max_follow_ups" integer DEFAULT 2 NOT NULL,
	"overall_score" double precision,
	"technical_score" double precision,
	"communication_score" double precision,
	"problem_solving_score" double precision,
	"report_json" jsonb,
	"roadmap_alignment_json" jsonb,
	"model_used" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"completed_at" text
);

CREATE TABLE IF NOT EXISTS "question_options" (
	"id" serial PRIMARY KEY NOT NULL,
	"question_id" integer NOT NULL,
	"option_label" text NOT NULL,
	"option_text" text NOT NULL,
	"is_correct" boolean DEFAULT false NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL
);

CREATE TABLE IF NOT EXISTS "questions" (
	"id" serial PRIMARY KEY NOT NULL,
	"career_role_id" integer NOT NULL,
	"category_id" integer NOT NULL,
	"skill_id" integer NOT NULL,
	"question_type" text NOT NULL,
	"competency_level" text NOT NULL,
	"scenario_text" text,
	"question_text" text NOT NULL,
	"explanation" text,
	"points" double precision DEFAULT 1 NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by" integer,
	"updated_at" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "quiz_sessions" (
	"session_id" text PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"resource_id" integer NOT NULL,
	"version" integer NOT NULL,
	"source" text NOT NULL,
	"generated_at" text NOT NULL,
	"submitted" boolean DEFAULT false NOT NULL,
	"questions_json" jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS "quiz_user_state" (
	"user_id" integer NOT NULL,
	"resource_id" integer NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"seen_stems" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"last_question_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"latest_session_key" text,
	CONSTRAINT "quiz_user_state_user_id_resource_id_pk" PRIMARY KEY("user_id","resource_id")
);

CREATE TABLE IF NOT EXISTS "resource_progress" (
	"user_id" integer NOT NULL,
	"resource_id" integer NOT NULL,
	"progress_status" text DEFAULT 'not_started' NOT NULL,
	"progress_pct" double precision DEFAULT 0 NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "resource_progress_user_id_resource_id_pk" PRIMARY KEY("user_id","resource_id")
);

CREATE TABLE IF NOT EXISTS "resource_quiz_attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"resource_id" integer NOT NULL,
	"resource_title" text NOT NULL,
	"skill_name" text NOT NULL,
	"score_pct" double precision NOT NULL,
	"correct_count" integer NOT NULL,
	"total_questions" integer NOT NULL,
	"passed" boolean NOT NULL,
	"mastery_level" text NOT NULL,
	"xp_awarded" integer DEFAULT 0 NOT NULL,
	"submitted_at" text NOT NULL,
	"question_reviews" jsonb DEFAULT '[]'::jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS "resource_visits" (
	"user_id" integer NOT NULL,
	"resource_id" integer NOT NULL,
	"visit_count" integer DEFAULT 0 NOT NULL,
	"last_visited_at" text NOT NULL,
	CONSTRAINT "resource_visits_user_id_resource_id_pk" PRIMARY KEY("user_id","resource_id")
);

CREATE TABLE IF NOT EXISTS "resume_analyses" (
	"id" serial PRIMARY KEY NOT NULL,
	"resume_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"career_role_id" integer NOT NULL,
	"career_role_title" text NOT NULL,
	"based_on_attempt_id" integer,
	"overall_quality_score" double precision NOT NULL,
	"career_relevance_score" double precision NOT NULL,
	"skills_match_pct" double precision NOT NULL,
	"score_breakdown_json" jsonb NOT NULL,
	"section_analysis_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"extracted_skills_json" jsonb NOT NULL,
	"skill_matching_json" jsonb NOT NULL,
	"strengths_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"improvement_areas_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"recommendations_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"rewrite_suggestions_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"missing_keywords_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"grammar_clarity_json" jsonb NOT NULL,
	"roadmap_alignment_json" jsonb NOT NULL,
	"model_used" text NOT NULL,
	"analysis_summary" text NOT NULL,
	"created_at" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "resumes" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"original_filename" text NOT NULL,
	"mime_type" text NOT NULL,
	"file_ext" text NOT NULL,
	"file_size_bytes" integer NOT NULL,
	"content_hash" text NOT NULL,
	"file_data_base64" text,
	"extracted_text" text DEFAULT '' NOT NULL,
	"word_count" integer DEFAULT 0 NOT NULL,
	"page_count" integer DEFAULT 1 NOT NULL,
	"extraction_status" text DEFAULT 'extracted' NOT NULL,
	"extraction_warning" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"uploaded_at" text NOT NULL,
	"updated_at" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "roadmap_activities" (
	"id" serial PRIMARY KEY NOT NULL,
	"roadmap_id" integer NOT NULL,
	"skill_id" integer NOT NULL,
	"primary_resource_id" integer,
	"stage_order" integer NOT NULL,
	"phase_order" integer NOT NULL,
	"phase_label" text NOT NULL,
	"title" text NOT NULL,
	"why_important" text NOT NULL,
	"recommended_activity" text NOT NULL,
	"learning_activities" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"practical_tasks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"current_competency" text NOT NULL,
	"target_competency" text NOT NULL,
	"current_score_pct" double precision,
	"target_score_pct" double precision NOT NULL,
	"gap_value" double precision,
	"industry_weight" double precision NOT NULL,
	"priority_level" text NOT NULL,
	"rationale" text,
	"xp_reward" integer DEFAULT 0 NOT NULL,
	"estimated_hours" double precision
);

CREATE TABLE IF NOT EXISTS "roles" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"permissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "roles_name_unique" UNIQUE("name")
);

CREATE TABLE IF NOT EXISTS "skill_synonyms" (
	"id" serial PRIMARY KEY NOT NULL,
	"skill_id" integer NOT NULL,
	"career_role_id" integer NOT NULL,
	"synonym" text NOT NULL,
	"normalized_synonym" text NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL
);

CREATE TABLE IF NOT EXISTS "skills" (
	"id" serial PRIMARY KEY NOT NULL,
	"career_role_id" integer NOT NULL,
	"category_id" integer NOT NULL,
	"name" text NOT NULL,
	"normalized_name" text NOT NULL,
	"skill_type" text NOT NULL,
	"description" text,
	"target_competency_level" text NOT NULL,
	"target_score_pct" double precision NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);

CREATE TABLE IF NOT EXISTS "student_answers" (
	"attempt_id" integer NOT NULL,
	"question_id" integer NOT NULL,
	"selected_option_id" integer,
	"time_spent_seconds" integer,
	CONSTRAINT "student_answers_attempt_id_question_id_pk" PRIMARY KEY("attempt_id","question_id")
);

CREATE TABLE IF NOT EXISTS "student_learning_progress" (
	"user_id" integer NOT NULL,
	"activity_id" integer NOT NULL,
	"progress_status" text DEFAULT 'not_started' NOT NULL,
	"progress_pct" double precision DEFAULT 0 NOT NULL,
	"self_reported" boolean DEFAULT true NOT NULL,
	"completed_task_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"xp_awarded_flag" boolean DEFAULT false NOT NULL,
	"student_notes" text,
	"started_at" text,
	"completed_at" text,
	"updated_at" text NOT NULL,
	CONSTRAINT "student_learning_progress_user_id_activity_id_pk" PRIMARY KEY("user_id","activity_id")
);

CREATE TABLE IF NOT EXISTS "student_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"selected_career_role_id" integer,
	"university_name" text,
	"degree_program" text,
	"academic_year" text,
	"student_id_number" text,
	"phone" text,
	"bio" text,
	"avatar_url" text,
	"xp_total" integer DEFAULT 0 NOT NULL,
	"current_level" integer DEFAULT 1 NOT NULL,
	"streak_days" integer DEFAULT 0 NOT NULL,
	"last_activity_date" text,
	"onboarding_completed" boolean DEFAULT false NOT NULL,
	CONSTRAINT "student_profiles_user_id_unique" UNIQUE("user_id")
);

CREATE TABLE IF NOT EXISTS "study_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"resource_id" integer,
	"skill_id" integer,
	"progress_tag" text DEFAULT 'studying' NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_pinned" boolean DEFAULT false NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "user_preferences" (
	"user_id" integer PRIMARY KEY NOT NULL,
	"theme_mode" text DEFAULT 'light' NOT NULL,
	"email_notifications" boolean DEFAULT true NOT NULL,
	"assessment_reminders" boolean DEFAULT true NOT NULL,
	"roadmap_reminders" boolean DEFAULT true NOT NULL
);

CREATE TABLE IF NOT EXISTS "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"firebase_uid" text,
	"role" text DEFAULT 'student' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"is_sample_data" boolean DEFAULT false NOT NULL,
	"last_login_at" text,
	"created_at" text NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_firebase_uid_unique" UNIQUE("firebase_uid")
);

DO $$ BEGIN
  ALTER TABLE "assessment_attempts" ADD CONSTRAINT "assessment_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "assessment_attempts" ADD CONSTRAINT "assessment_attempts_career_role_id_career_roles_id_fk" FOREIGN KEY ("career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "assessment_attempts" ADD CONSTRAINT "assessment_attempts_category_id_competency_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."competency_categories"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "assessment_results" ADD CONSTRAINT "assessment_results_attempt_id_assessment_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."assessment_attempts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "assessment_results" ADD CONSTRAINT "assessment_results_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "assessment_results" ADD CONSTRAINT "assessment_results_career_role_id_career_roles_id_fk" FOREIGN KEY ("career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "competency_categories" ADD CONSTRAINT "competency_categories_career_role_id_career_roles_id_fk" FOREIGN KEY ("career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "dynamic_quiz_questions" ADD CONSTRAINT "dynamic_quiz_questions_resource_id_learning_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."learning_resources"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "extracted_skills" ADD CONSTRAINT "extracted_skills_job_description_id_job_descriptions_id_fk" FOREIGN KEY ("job_description_id") REFERENCES "public"."job_descriptions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "extracted_skills" ADD CONSTRAINT "extracted_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "extracted_skills" ADD CONSTRAINT "extracted_skills_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "industry_skill_weights" ADD CONSTRAINT "industry_skill_weights_career_role_id_career_roles_id_fk" FOREIGN KEY ("career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "industry_skill_weights" ADD CONSTRAINT "industry_skill_weights_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "industry_skill_weights" ADD CONSTRAINT "industry_skill_weights_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "job_descriptions" ADD CONSTRAINT "job_descriptions_career_role_id_career_roles_id_fk" FOREIGN KEY ("career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "job_descriptions" ADD CONSTRAINT "job_descriptions_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "learning_resources" ADD CONSTRAINT "learning_resources_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "learning_resources" ADD CONSTRAINT "learning_resources_category_id_competency_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."competency_categories"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "learning_resources" ADD CONSTRAINT "learning_resources_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "learning_roadmaps" ADD CONSTRAINT "learning_roadmaps_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "learning_roadmaps" ADD CONSTRAINT "learning_roadmaps_career_role_id_career_roles_id_fk" FOREIGN KEY ("career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "learning_roadmaps" ADD CONSTRAINT "learning_roadmaps_based_on_attempt_id_assessment_attempts_id_fk" FOREIGN KEY ("based_on_attempt_id") REFERENCES "public"."assessment_attempts"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "mock_interview_questions" ADD CONSTRAINT "mock_interview_questions_interview_id_mock_interviews_id_fk" FOREIGN KEY ("interview_id") REFERENCES "public"."mock_interviews"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "mock_interview_questions" ADD CONSTRAINT "mock_interview_questions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "mock_interview_questions" ADD CONSTRAINT "mock_interview_questions_parent_question_id_mock_interview_questions_id_fk" FOREIGN KEY ("parent_question_id") REFERENCES "public"."mock_interview_questions"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "mock_interview_questions" ADD CONSTRAINT "mock_interview_questions_target_skill_id_skills_id_fk" FOREIGN KEY ("target_skill_id") REFERENCES "public"."skills"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "mock_interviews" ADD CONSTRAINT "mock_interviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "mock_interviews" ADD CONSTRAINT "mock_interviews_career_role_id_career_roles_id_fk" FOREIGN KEY ("career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "mock_interviews" ADD CONSTRAINT "mock_interviews_based_on_attempt_id_assessment_attempts_id_fk" FOREIGN KEY ("based_on_attempt_id") REFERENCES "public"."assessment_attempts"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "mock_interviews" ADD CONSTRAINT "mock_interviews_based_on_resume_analysis_id_resume_analyses_id_fk" FOREIGN KEY ("based_on_resume_analysis_id") REFERENCES "public"."resume_analyses"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "question_options" ADD CONSTRAINT "question_options_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "questions" ADD CONSTRAINT "questions_career_role_id_career_roles_id_fk" FOREIGN KEY ("career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "questions" ADD CONSTRAINT "questions_category_id_competency_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."competency_categories"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "questions" ADD CONSTRAINT "questions_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "questions" ADD CONSTRAINT "questions_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "quiz_sessions" ADD CONSTRAINT "quiz_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "quiz_sessions" ADD CONSTRAINT "quiz_sessions_resource_id_learning_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."learning_resources"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "quiz_user_state" ADD CONSTRAINT "quiz_user_state_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "quiz_user_state" ADD CONSTRAINT "quiz_user_state_resource_id_learning_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."learning_resources"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "resource_progress" ADD CONSTRAINT "resource_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "resource_progress" ADD CONSTRAINT "resource_progress_resource_id_learning_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."learning_resources"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "resource_quiz_attempts" ADD CONSTRAINT "resource_quiz_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "resource_quiz_attempts" ADD CONSTRAINT "resource_quiz_attempts_resource_id_learning_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."learning_resources"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "resource_visits" ADD CONSTRAINT "resource_visits_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "resource_visits" ADD CONSTRAINT "resource_visits_resource_id_learning_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."learning_resources"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "resume_analyses" ADD CONSTRAINT "resume_analyses_resume_id_resumes_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resumes"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "resume_analyses" ADD CONSTRAINT "resume_analyses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "resume_analyses" ADD CONSTRAINT "resume_analyses_career_role_id_career_roles_id_fk" FOREIGN KEY ("career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "resume_analyses" ADD CONSTRAINT "resume_analyses_based_on_attempt_id_assessment_attempts_id_fk" FOREIGN KEY ("based_on_attempt_id") REFERENCES "public"."assessment_attempts"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "resumes" ADD CONSTRAINT "resumes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "roadmap_activities" ADD CONSTRAINT "roadmap_activities_roadmap_id_learning_roadmaps_id_fk" FOREIGN KEY ("roadmap_id") REFERENCES "public"."learning_roadmaps"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "roadmap_activities" ADD CONSTRAINT "roadmap_activities_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "roadmap_activities" ADD CONSTRAINT "roadmap_activities_primary_resource_id_learning_resources_id_fk" FOREIGN KEY ("primary_resource_id") REFERENCES "public"."learning_resources"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "skill_synonyms" ADD CONSTRAINT "skill_synonyms_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "skill_synonyms" ADD CONSTRAINT "skill_synonyms_career_role_id_career_roles_id_fk" FOREIGN KEY ("career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "skills" ADD CONSTRAINT "skills_career_role_id_career_roles_id_fk" FOREIGN KEY ("career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "skills" ADD CONSTRAINT "skills_category_id_competency_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."competency_categories"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "student_answers" ADD CONSTRAINT "student_answers_attempt_id_assessment_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."assessment_attempts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "student_answers" ADD CONSTRAINT "student_answers_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "student_answers" ADD CONSTRAINT "student_answers_selected_option_id_question_options_id_fk" FOREIGN KEY ("selected_option_id") REFERENCES "public"."question_options"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "student_learning_progress" ADD CONSTRAINT "student_learning_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "student_learning_progress" ADD CONSTRAINT "student_learning_progress_activity_id_roadmap_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."roadmap_activities"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_selected_career_role_id_career_roles_id_fk" FOREIGN KEY ("selected_career_role_id") REFERENCES "public"."career_roles"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "study_notes" ADD CONSTRAINT "study_notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "study_notes" ADD CONSTRAINT "study_notes_resource_id_learning_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."learning_resources"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "study_notes" ADD CONSTRAINT "study_notes_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE INDEX IF NOT EXISTS "idx_attempts_user" ON "assessment_attempts" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "idx_attempts_role" ON "assessment_attempts" USING btree ("career_role_id");
CREATE INDEX IF NOT EXISTS "idx_results_user" ON "assessment_results" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "idx_results_role" ON "assessment_results" USING btree ("career_role_id");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_categories_role_slug" ON "competency_categories" USING btree ("career_role_id","slug");
CREATE INDEX IF NOT EXISTS "idx_categories_career_role" ON "competency_categories" USING btree ("career_role_id");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_dyn_quiz_res_qid" ON "dynamic_quiz_questions" USING btree ("resource_id","question_id");
CREATE INDEX IF NOT EXISTS "idx_dyn_quiz_resource" ON "dynamic_quiz_questions" USING btree ("resource_id");
CREATE INDEX IF NOT EXISTS "idx_extracted_jd" ON "extracted_skills" USING btree ("job_description_id");
CREATE INDEX IF NOT EXISTS "idx_extracted_skill" ON "extracted_skills" USING btree ("skill_id");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_weights_role_skill" ON "industry_skill_weights" USING btree ("career_role_id","skill_id");
CREATE INDEX IF NOT EXISTS "idx_weights_career_role" ON "industry_skill_weights" USING btree ("career_role_id");
CREATE INDEX IF NOT EXISTS "idx_jds_career_role" ON "job_descriptions" USING btree ("career_role_id");
CREATE INDEX IF NOT EXISTS "idx_jds_content_hash" ON "job_descriptions" USING btree ("content_hash");
CREATE INDEX IF NOT EXISTS "idx_resources_skill" ON "learning_resources" USING btree ("skill_id");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_roadmaps_user_role" ON "learning_roadmaps" USING btree ("user_id","career_role_id");
CREATE INDEX IF NOT EXISTS "idx_roadmaps_user" ON "learning_roadmaps" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "idx_mock_interview_q_interview_order" ON "mock_interview_questions" USING btree ("interview_id","question_order");
CREATE INDEX IF NOT EXISTS "idx_mock_interview_q_user" ON "mock_interview_questions" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "idx_mock_interviews_user" ON "mock_interviews" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "idx_mock_interviews_user_status" ON "mock_interviews" USING btree ("user_id","status");
CREATE INDEX IF NOT EXISTS "idx_mock_interviews_user_role" ON "mock_interviews" USING btree ("user_id","career_role_id");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_mock_interviews_user_idem" ON "mock_interviews" USING btree ("user_id","idempotency_key");
CREATE INDEX IF NOT EXISTS "idx_options_question" ON "question_options" USING btree ("question_id");
CREATE INDEX IF NOT EXISTS "idx_questions_role" ON "questions" USING btree ("career_role_id");
CREATE INDEX IF NOT EXISTS "idx_questions_skill" ON "questions" USING btree ("skill_id");
CREATE INDEX IF NOT EXISTS "idx_quiz_sessions_user_res" ON "quiz_sessions" USING btree ("user_id","resource_id");
CREATE INDEX IF NOT EXISTS "idx_quiz_attempts_user" ON "resource_quiz_attempts" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "idx_quiz_attempts_resource" ON "resource_quiz_attempts" USING btree ("resource_id");
CREATE INDEX IF NOT EXISTS "idx_resume_analyses_user" ON "resume_analyses" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "idx_resume_analyses_resume" ON "resume_analyses" USING btree ("resume_id");
CREATE INDEX IF NOT EXISTS "idx_resume_analyses_user_role" ON "resume_analyses" USING btree ("user_id","career_role_id");
CREATE INDEX IF NOT EXISTS "idx_resumes_user" ON "resumes" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "idx_resumes_user_active" ON "resumes" USING btree ("user_id","is_active");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_roadmap_activities_map_skill" ON "roadmap_activities" USING btree ("roadmap_id","skill_id");
CREATE INDEX IF NOT EXISTS "idx_roadmap_activities_roadmap" ON "roadmap_activities" USING btree ("roadmap_id");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_synonyms_role_norm" ON "skill_synonyms" USING btree ("career_role_id","normalized_synonym");
CREATE INDEX IF NOT EXISTS "idx_synonyms_skill" ON "skill_synonyms" USING btree ("skill_id");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_skills_role_normalized" ON "skills" USING btree ("career_role_id","normalized_name");
CREATE INDEX IF NOT EXISTS "idx_skills_category" ON "skills" USING btree ("category_id");
CREATE INDEX IF NOT EXISTS "idx_student_progress_activity" ON "student_learning_progress" USING btree ("activity_id");
CREATE INDEX IF NOT EXISTS "idx_profiles_career_role" ON "student_profiles" USING btree ("selected_career_role_id");
CREATE INDEX IF NOT EXISTS "idx_study_notes_user" ON "study_notes" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "idx_study_notes_resource" ON "study_notes" USING btree ("resource_id");
CREATE INDEX IF NOT EXISTS "idx_users_role" ON "users" USING btree ("role");

-- ===========================================================================
-- Security: Enable Row Level Security (RLS) on all public tables
-- Blocks direct public access via Supabase anon/Data API while allowing
-- CareerMate's server-side DATABASE_URL connection full access.
-- ===========================================================================
ALTER TABLE "app_meta" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "assessment_attempts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "assessment_results" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "career_roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "competency_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "dynamic_quiz_questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "extracted_skills" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "industry_skill_weights" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "job_descriptions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "learning_resources" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "learning_roadmaps" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "mock_interview_questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "mock_interviews" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "question_options" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quiz_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quiz_user_state" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "resource_progress" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "resource_quiz_attempts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "resource_visits" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "resume_analyses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "resumes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "roadmap_activities" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "skill_synonyms" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "skills" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "student_answers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "student_learning_progress" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "student_profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "study_notes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_preferences" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
