export interface StudentProfileDTO {
  id: number
  selected_career_role_id: number | null
  selected_career_role_title: string | null
  university_name: string | null
  degree_program: string | null
  academic_year: string | null
  student_id_number: string | null
  phone: string | null
  bio: string | null
  avatar_url: string | null
  xp_total: number
  current_level: number
  streak_days: number
  last_activity_date: string | null
  onboarding_completed: boolean
}

export interface UserPreferenceDTO {
  theme_mode: 'light' | 'dark' | 'system' | string
  email_notifications: boolean
  assessment_reminders: boolean
  roadmap_reminders: boolean
}

export interface UserDTO {
  id: number
  full_name: string
  email: string
  role: 'student' | 'admin' | string
  is_active: boolean
  is_sample_data: boolean
  last_login_at: string | null
  permissions: string[]
  badges: string[]
  profile: StudentProfileDTO | null
  preferences: UserPreferenceDTO | null
}

export interface AuthResponseDTO {
  access_token: string
  refresh_token?: string | null
  token_type: string
  user: UserDTO
}

export interface CompetencyCategoryDTO {
  id: number
  career_role_id: number
  name: string
  slug: string
  category_type: 'technical' | 'professional' | string
  description: string | null
  display_order: number
  question_count: number
  skill_count: number
}

export interface CareerRoleDTO {
  id: number
  slug: string
  title: string
  description: string | null
  status: 'active' | 'planned' | 'archived' | string
  is_active: boolean
  display_order: number
  category_count: number
  skill_count: number
  categories: CompetencyCategoryDTO[]
}

export interface SkillComparisonDTO {
  skill_id: number
  skill_name: string
  category_id: number
  category_name: string
  skill_type: string
  student_score_pct: number | null
  industry_target_pct: number
  industry_weight: number | null
  weight_status?: 'approved' | 'pending_approval'
  gap_value: number | null
  meets_target?: boolean | null
  source_attempt_id?: number | null
  assessed_at?: string | null
  attempt_scope?: 'full' | 'category' | null
  assessment_status:
    | 'strong'
    | 'good'
    | 'needs_improvement'
    | 'missing_skill'
    | 'not_yet_assessed'
  priority_score: number
  explanation: string
}

export interface CategoryComparisonDTO {
  category_id: number
  category_name: string
  category_type: string
  student_score_pct: number | null
  industry_requirement_pct: number
  category_full_target_pct?: number
  assessed_skills_count?: number
  total_skills_count?: number
  delta: number | null
  meets_target?: boolean | null
  status: 'strong' | 'good' | 'needs_improvement' | 'missing_skill' | 'not_yet_assessed'
}

export interface LearningResourceDTO {
  id: number
  skill_id: number
  skill_name: string
  category_id: number | null
  category_name: string
  title: string
  provider: string
  resource_type: string
  external_url: string
  difficulty_level: string
  estimated_duration: string | null
  description: string | null
  availability_status: string
  progress_status: 'not_started' | 'in_progress' | 'completed' | string
  progress_pct: number
  self_reported: boolean
  quiz_question_count?: number
  quiz_attempts_count?: number
  best_quiz_score_pct?: number | null
  latest_quiz_score_pct?: number | null
  quiz_passed?: boolean
  last_visited_at?: string | null
  notes_count?: number
}

export type StudyNoteProgressTag = 'learning' | 'practicing' | 'needs_review' | 'completed'

export interface StudyNoteDTO {
  id: number
  user_id: number
  title: string
  content: string
  resource_id: number | null
  resource_title: string | null
  skill_id: number | null
  skill_name: string | null
  progress_tag: StudyNoteProgressTag
  tags: string[]
  is_pinned: boolean
  created_at: string
  updated_at: string
}

export interface StudyNoteStatsDTO {
  total_notes: number
  pinned_count: number
  learning_count: number
  practicing_count: number
  needs_review_count: number
  completed_count: number
  linked_resources_count: number
}

export interface StudyNotesResponseDTO {
  notes: StudyNoteDTO[]
  stats: StudyNoteStatsDTO
}

export interface ResourceQuizDTO {
  quiz_session_id?: string
  question_set_version?: number
  source?: 'question_bank' | 'ai_generated'
  generated_at?: string
  pool_size?: number
  resource_id: number
  resource_title: string
  skill_name: string
  provider: string
  pass_threshold_pct: number
  attempts_count: number
  best_score_pct: number | null
  questions: Array<{
    id: number
    question_text: string
    options: Array<{
      option_label: string
      option_text: string
    }>
  }>
}

export interface ResourceQuizAttemptDTO {
  id: number
  resource_id: number
  resource_title: string
  skill_name: string
  score_pct: number
  correct_count: number
  total_questions: number
  passed: boolean
  mastery_level: 'mastered' | 'passed' | 'needs_review' | string
  xp_awarded: number
  submitted_at: string
  improvement_delta?: number | null
  question_reviews?: Array<{
    question_id: number
    question_text: string
    selected_option_label: string | null
    correct_option_label: string
    is_correct: boolean
    explanation: string
  }>
}

export interface ResourceQuizSubmitResponseDTO {
  attempt: ResourceQuizAttemptDTO
  resource: LearningResourceDTO
  xp_total: number
  current_level: number
  streak_days: number
}

export interface ResourceQuizPerformanceDTO {
  total_resources: number
  resources_visited_count: number
  resources_quizzed_count: number
  quizzes_passed_count: number
  resources_mastered_count: number
  total_attempts_count: number
  average_best_score_pct: number | null
  total_quiz_xp: number
  chart_data: Array<{
    resource_id: number
    resource_title: string
    short_name: string
    skill_name: string
    best_score_pct: number
    latest_score_pct: number
    passed: boolean
  }>
  recent_attempts: ResourceQuizAttemptDTO[]
}

export interface RoadmapPracticalTaskDTO {
  id: string
  label: string
}

export interface RoadmapActivityDTO {
  id: number
  skill_id: number
  skill_name: string
  category_name: string
  primary_resource: LearningResourceDTO | null
  stage_order: number
  phase_order?: 1 | 2 | 3 | 4
  phase_label?: string
  title: string
  why_important?: string
  recommended_activity: string
  learning_activities?: string[]
  practical_tasks?: RoadmapPracticalTaskDTO[]
  current_competency: string
  target_competency: string
  current_score_pct?: number | null
  target_score_pct?: number
  gap_value?: number | null
  industry_weight?: number
  priority_level: 'high' | 'medium' | 'low' | string
  rationale: string | null
  xp_reward: number
  estimated_hours: number | null
  progress_status: 'not_started' | 'in_progress' | 'completed' | string
  progress_pct: number
  completed_task_ids?: string[]
  linked_notes_count?: number
  self_reported: boolean
  student_notes: string | null
  started_at: string | null
  completed_at: string | null
  updated_at?: string | null
}

export interface LearningRoadmapDTO {
  id: number
  career_role_id: number
  career_role_title: string
  has_assessment_evidence?: boolean
  needs_refresh?: boolean
  last_refreshed_at?: string | null
  based_on_attempt_id: number | null
  industry_skill_match_pct?: number | null
  career_readiness_score?: number | null
  title: string
  current_learning_level: string
  overall_progress_pct: number
  total_skills?: number
  completed_skills?: number
  in_progress_skills?: number
  remaining_skills?: number
  continue_activity_id?: number | null
  total_xp: number
  current_level: number
  streak_days: number
  badges: string[]
  activities: RoadmapActivityDTO[]
  self_reported_disclaimer: string
}

export interface StudentDashboardDTO {
  student_name: string
  selected_career_role_id: number | null
  selected_career_role_title: string | null
  xp_total: number
  current_level: number
  xp_to_next_level: number
  streak_days: number
  badges: string[]
  industry_skill_match_pct: number | null
  career_readiness_score: number | null
  readiness_breakdown: Record<string, number | string>
  learning_progress_pct: number
  completed_activities_count: number
  total_activities_count: number
  completed_assessments_count: number
  latest_assessment_date: string | null
  overall_skill_coverage_pct: number
  category_overview: CategoryComparisonDTO[]
  strongest_skills: SkillComparisonDTO[]
  skills_needing_improvement: SkillComparisonDTO[]
  unassessed_priorities?: SkillComparisonDTO[]
  recommended_next_focus: string
  roadmap_preview: RoadmapActivityDTO[]
  recent_activities: Array<{ title: string; date: string; kind: string }>
  recent_assessments: Array<{
    attempt_id: number
    title: string
    date: string
    overall_score_pct: number
    industry_skill_match_pct: number | null
    attempt_scope?: 'full' | 'category' | null
  }>
  is_sample_user: boolean
}

export interface AssessmentOverviewDTO {
  career_role_id: number
  career_role_title: string
  total_questions: number
  objective_count: number
  scenario_count: number
  category_count: number
  categories: Array<{ id: number; name: string; slug: string; question_count: number }>
  in_progress_attempt_id: number | null
  sample_content_notice: string
  competency_disclaimer: string
}

export interface QuestionOptionPublicDTO {
  id: number
  option_label: string
  option_text: string
  display_order: number
}

export interface QuestionPublicDTO {
  id: number
  career_role_id: number
  category_id: number
  category_name: string
  skill_id: number
  skill_name: string
  question_type: 'objective' | 'scenario_based' | string
  competency_level: string
  scenario_text: string | null
  question_text: string
  points: number
  display_order: number
  options: QuestionOptionPublicDTO[]
}

export interface AttemptSessionDTO {
  id: number
  career_role_id: number
  career_role_title: string
  category_id?: number | null
  category_name?: string | null
  status: string
  started_at: string
  submitted_at: string | null
  duration_seconds: number | null
  total_questions: number
  answered_count: number
  questions: QuestionPublicDTO[]
  answers: Record<string, { question_id: number; selected_option_id: number | null; time_spent_seconds: number | null }>
}

export interface AssessmentResultDTO {
  id: number
  attempt_id: number
  career_role_id: number
  career_role_title: string
  attempt_scope?: 'full' | 'category'
  category_id?: number | null
  category_name?: string | null
  evaluated_at: string
  duration_seconds: number | null
  overall_score_pct: number
  objective_score_pct: number | null
  scenario_score_pct: number | null
  correct_count: number
  total_questions: number
  answered_count?: number | null
  points_earned: number
  points_possible: number
  industry_skill_match_pct: number | null
  career_readiness_score: number | null
  scoring_methodology_version: string
  readiness_breakdown: Record<string, number | string>
  category_breakdown: Array<{
    category_id: number
    category_name: string
    score_pct: number | null
    correct_count: number
    total_questions: number
    status: 'strong' | 'good' | 'needs_improvement' | 'missing_skill' | 'not_yet_assessed'
  }>
  calculation_notes: string | null
  xp_awarded: number
  skill_results: Array<{
    skill_id: number
    skill_name_snapshot: string
    category_name_snapshot: string
    target_score_pct_snapshot: number
    questions_total: number
    questions_correct: number
    score_pct: number | null
    industry_weight_snapshot: number | null
    gap_value: number | null
    meets_target?: boolean | null
    assessment_status: 'strong' | 'good' | 'needs_improvement' | 'missing_skill' | 'not_yet_assessed'
    explanation: string | null
  }>
}

export interface SkillGapResponseDTO {
  career_role_id: number
  career_role_title: string
  has_assessment_evidence: boolean
  latest_attempt_id: number | null
  evidence_attempt_ids?: number[]
  scoring_methodology_version?: string
  assessment_date: string | null
  industry_skill_match_pct: number | null
  career_readiness_score: number | null
  readiness_breakdown: Record<string, number | string>
  status_counts: Record<string, number>
  category_comparisons: CategoryComparisonDTO[]
  skill_comparisons: SkillComparisonDTO[]
  strengths: SkillComparisonDTO[]
  weaknesses: SkillComparisonDTO[]
  missing_skills: SkillComparisonDTO[]
  unassessed_skills: SkillComparisonDTO[]
  unassessed_priorities?: SkillComparisonDTO[]
  priority_gaps: SkillComparisonDTO[]
  methodology_notes: string
}

export interface ReportsSummaryDTO {
  student_name: string
  career_role_title: string
  overall_progress_pct: number
  completed_assessments_count: number
  latest_assessment_date: string | null
  completed_activities_count: number
  total_activities_count: number
  xp_total: number
  current_level: number
  industry_skill_match_pct: number | null
  career_readiness_score: number | null
  skill_development_comparison: Array<{
    category_id: number
    category_name: string
    previous_score_pct: number | null
    latest_score_pct: number | null
    first_assessed: boolean
  }>
  assessment_history: Array<{
    attempt_id: number
    title: string
    evaluated_at: string
    overall_score_pct: number
    industry_skill_match_pct: number | null
    career_readiness_score: number | null
    total_questions: number
    answered_count?: number | null
    correct_count: number
    attempt_scope?: 'full' | 'category'
  }>
  completed_learning_activities: Array<{
    title: string
    xp_reward: number
    completed_at: string
    self_reported: boolean
  }>
  timeline_events: Array<{ date: string; event: string; kind: string }>
  performance_highlights: string[]
}

export interface AdminDashboardDTO {
  kpis: {
    total_students: number
    active_students: number
    career_roles_active: number
    career_roles_planned: number
    industry_skills_total: number
    industry_skills_approved: number
    pending_extracted_reviews: number
    corrected_extracted_reviews: number
    assessment_attempts_total: number
    assessment_avg_score_pct: number
    learning_resources_total: number
    learning_resources_available: number
    job_descriptions_total: number
  }
  weekly_assessment_activity: Array<{ label: string; attempts: number }>
  industry_skill_overview: Array<{
    skill_id: number
    skill_name: string
    normalized_weight: number
    calculated_weight: number
    jd_occurrence_count: number
    review_status: string
  }>
  recent_student_activity: Array<{
    name: string
    email: string
    action: string
    timestamp: string
    is_sample_data: boolean
  }>
  recent_administrative_actions: Array<{ action: string; timestamp: string }>
}

export interface JobDescriptionDTO {
  id: number
  career_role_id: number
  job_title: string
  company: string
  location: string | null
  published_or_collected_date: string
  source_platform: string
  source_url: string | null
  original_text: string
  cleaned_text: string | null
  file_name: string | null
  file_type: string | null
  content_hash: string
  is_sample_data: boolean
  processing_status: string
  extracted_skill_count: number
  created_at: string
}

export interface JobDescriptionUrlFetchDTO {
  status: 'ok' | 'fallback_required'
  source_platform: 'LinkedIn' | 'Indeed' | 'Company Career Page'
  normalized_url: string
  job_title: string | null
  company: string | null
  location: string | null
  published_or_collected_date: string | null
  extracted_text: string | null
  extraction_method: 'json_ld' | 'html_fallback' | null
  fallback_reason: string | null
  suggested_fallback: 'paste' | 'pdf' | null
  message: string
}

export interface ExtractedSkillDTO {
  id: number
  job_description_id: number
  job_title: string
  company: string
  published_or_collected_date: string
  skill_id: number | null
  skill_name: string | null
  category_name: string | null
  raw_term: string
  matched_method: string
  confidence_score: number
  emphasis_label: string
  emphasis_score: number
  source_excerpt: string
  review_status: 'pending_review' | 'approved' | 'corrected' | 'rejected' | string
  review_notes: string | null
  reviewed_at: string | null
}

export interface IndustrySkillWeightDTO {
  id: number
  career_role_id: number
  skill_id: number
  skill_name: string
  category_name: string
  skill_type: string
  jd_occurrence_count: number
  frequency_norm: number
  recency_norm: number
  emphasis_norm: number
  calculated_weight: number
  normalized_weight: number
  methodology_note: string
  review_status: string
  approved_at: string | null
}

export interface QuestionAdminDTO {
  id: number
  career_role_id: number
  category_id: number
  category_name: string
  skill_id: number
  skill_name: string
  question_type: 'objective' | 'scenario_based' | string
  competency_level: 'basic' | 'intermediate' | 'advanced' | string
  scenario_text: string | null
  question_text: string
  explanation: string | null
  points: number
  display_order: number
  is_active: boolean
  options: Array<{ id: number; option_label: string; option_text: string; display_order: number; is_correct: boolean }>
  validation_checks: string[]
}

export interface AdminSkillDTO {
  id: number
  career_role_id: number
  category_id: number
  category_name: string
  name: string
  normalized_name: string
  skill_type: string
  description: string | null
  target_competency_level: string
  target_score_pct: number
  is_active: boolean
  synonyms: Array<{ id: number; skill_id: number; career_role_id: number; synonym: string; normalized_synonym: string; source: string }>
}

export interface AdminStudentDTO {
  id: number
  full_name: string
  email: string
  is_active: boolean
  is_sample_data: boolean
  university_name: string | null
  selected_role: string
  xp_total: number
  completed_assessments: number
  created_at: string
}

// ---------------------------------------------------------------------------
// AI Resume Analyzer DTOs
// ---------------------------------------------------------------------------

export type ResumeSkillMatchStatus = 'matching' | 'partial' | 'needs_evidence' | 'missing'

export interface ResumeRecordDTO {
  id: number
  original_filename: string
  mime_type: string
  file_ext: 'pdf' | 'docx'
  file_size_bytes: number
  word_count: number
  page_count: number
  extraction_status: 'extracted' | 'no_text_scanned' | 'failed'
  extraction_warning: string | null
  is_active: boolean
  uploaded_at: string
  updated_at: string
}

export interface ResumeSectionEvaluationDTO {
  section_key:
    | 'contact_summary'
    | 'education'
    | 'skills'
    | 'experience'
    | 'projects'
    | 'certifications'
    | 'achievements'
    | 'structure_formatting'
  section_title: string
  status: 'strong' | 'adequate' | 'needs_improvement' | 'missing'
  score: number
  present: boolean
  summary: string
  issues: string[]
}

export interface ResumeExtractedSkillDTO {
  skill_name: string
  evidence_strength: 'strong' | 'moderate' | 'listed_only'
  evidence_excerpt: string
}

export interface ResumeSkillMatchItemDTO {
  skill_id: number
  skill_name: string
  category_name: string
  skill_type: 'technical' | 'professional'
  industry_weight: number
  match_status: ResumeSkillMatchStatus
  evidence_excerpt: string | null
  why_it_matters: string
  assessment_status: string
  assessment_score_pct: number | null
  roadmap_activity_id: number | null
  roadmap_stage_order: number | null
  roadmap_status: 'not_started' | 'in_progress' | 'completed' | null
  primary_resource_id: number | null
  primary_resource_title: string | null
  recommended_action: string
}

export interface ResumeSkillMatchingDTO {
  skills_match_pct: number
  matched_count: number
  partial_count: number
  needs_evidence_count: number
  missing_count: number
  total_role_skills: number
  matching: ResumeSkillMatchItemDTO[]
  partial: ResumeSkillMatchItemDTO[]
  needs_evidence: ResumeSkillMatchItemDTO[]
  missing: ResumeSkillMatchItemDTO[]
}

export interface ResumeScoreBreakdownDTO {
  overall_quality_score: number
  career_relevance_score: number
  skills_match_pct: number
  section_completeness_score: number
  grammar_clarity_score: number
  project_experience_score: number
  structure_formatting_score: number
  formulas: {
    overall_quality: string
    career_relevance: string
    skills_match: string
  }
  distinction_note: string
}

export interface ResumeRecommendationDTO {
  category: string
  priority: 'high' | 'medium' | 'low'
  title: string
  detail: string
}

export interface ResumeRewriteSuggestionDTO {
  section: string
  original_excerpt: string
  suggested_rewrite: string
  reason: string
}

export interface ResumeMissingKeywordDTO {
  keyword: string
  importance: 'high' | 'medium' | 'low'
  why_it_matters: string
}

export interface ResumeGrammarClarityDTO {
  score: number
  tone_assessment: string
  issues: string[]
  clarity_tips: string[]
}

export interface ResumeRoadmapAlignmentItemDTO {
  skill_id: number
  skill_name: string
  resume_status: ResumeSkillMatchStatus
  assessment_status: string
  industry_weight: number
  overlap_type:
    | 'both_missing_or_weak'
    | 'resume_gap_only'
    | 'assessment_gap_only'
    | 'aligned_strength'
  roadmap_activity_id: number | null
  roadmap_stage_order: number | null
  roadmap_progress_status: 'not_started' | 'in_progress' | 'completed' | null
  recommended_resource_id: number | null
  recommended_resource_title: string | null
  guidance: string
}

export interface ResumeRoadmapAlignmentDTO {
  has_roadmap: boolean
  non_destructive_note: string
  shared_priority_count: number
  resume_only_gap_count: number
  items: ResumeRoadmapAlignmentItemDTO[]
}

export interface ResumeAnalysisSummaryDTO {
  id: number
  resume_id: number
  resume_filename: string | null
  career_role_id: number
  career_role_title: string
  overall_quality_score: number
  career_relevance_score: number
  skills_match_pct: number
  model_used: string
  analysis_summary: string
  created_at: string
}

export interface ResumeAnalysisDTO extends ResumeAnalysisSummaryDTO {
  based_on_attempt_id: number | null
  score_breakdown: ResumeScoreBreakdownDTO
  sections: ResumeSectionEvaluationDTO[]
  extracted_skills: {
    technical: ResumeExtractedSkillDTO[]
    soft: ResumeExtractedSkillDTO[]
  }
  skill_matching: ResumeSkillMatchingDTO
  strengths: string[]
  improvement_areas: string[]
  recommendations: ResumeRecommendationDTO[]
  rewrite_suggestions: ResumeRewriteSuggestionDTO[]
  missing_keywords: ResumeMissingKeywordDTO[]
  grammar_clarity: ResumeGrammarClarityDTO
  roadmap_alignment: ResumeRoadmapAlignmentDTO
}

export interface ResumeComparisonMetricsDTO {
  career_role_id: number
  career_role_title: string
  career_readiness_score: number | null
  industry_skill_match_pct: number | null
  has_assessment_evidence: boolean
  has_roadmap: boolean
}

export interface ResumeCurrentResponseDTO {
  active_resume: ResumeRecordDTO | null
  resumes: ResumeRecordDTO[]
  latest_analysis: ResumeAnalysisDTO | null
  analyses_history: ResumeAnalysisSummaryDTO[]
  comparison_metrics: ResumeComparisonMetricsDTO
}

export interface ResumeRoadmapInsightsDTO {
  has_resume_analysis: boolean
  career_role_id: number
  career_role_title: string
  resume_filename: string | null
  analyzed_at: string | null
  skills_match_pct: number | null
  overall_quality_score: number | null
  skill_flags: Record<
    string,
    {
      match_status: ResumeSkillMatchStatus
      guidance: string
      why_it_matters: string
    }
  >
}

// ---------------------------------------------------------------------------
// AI Mock Interview DTOs
// ---------------------------------------------------------------------------

export type MockInterviewType = 'technical' | 'behavioral' | 'mixed'
export type MockInterviewDifficulty = 'beginner' | 'intermediate' | 'advanced'
export type MockInterviewStatus = 'in_progress' | 'completed' | 'abandoned'

export interface MockInterviewCriterionScoresDTO {
  relevance: number
  technical_accuracy: number | null
  depth: number
  clarity_communication: number
  structure: number
  practical_examples: number | null
}

export interface MockInterviewFeedbackDTO {
  what_went_well: string[]
  missing_or_incorrect: string[]
  improvement_suggestions: string[]
  example_stronger_answer: string
  technical_vs_communication_note: string
}

export interface MockInterviewQuestionDTO {
  id: number
  interview_id: number
  question_order: number
  parent_question_id: number | null
  is_follow_up: boolean
  question_type: 'technical' | 'behavioral'
  target_skill_id: number | null
  target_skill_name: string | null
  competency_focus: string
  question_text: string
  follow_up_reason: string | null
  student_answer: string | null
  answer_status: 'unanswered' | 'pending_evaluation' | 'evaluated'
  question_score: number | null
  criterion_scores: MockInterviewCriterionScoresDTO | null
  feedback: MockInterviewFeedbackDTO | null
  answered_at: string | null
  evaluated_at: string | null
  created_at: string
}

export interface MockInterviewRoadmapAlignmentItemDTO {
  skill_id: number
  skill_name: string
  interview_status: 'demonstrated' | 'developing' | 'needs_practice'
  interview_score_pct: number
  assessment_status: string
  roadmap_activity_id: number | null
  roadmap_stage_order: number | null
  roadmap_progress_status: 'not_started' | 'in_progress' | 'completed' | null
  recommended_resource_title: string | null
  guidance: string
}

export interface MockInterviewRoadmapAlignmentDTO {
  has_roadmap: boolean
  non_destructive_note: string
  needs_practice_count: number
  demonstrated_count: number
  items: MockInterviewRoadmapAlignmentItemDTO[]
}

export interface MockInterviewReportDTO {
  executive_summary: string
  key_strengths: string[]
  areas_requiring_improvement: string[]
  skills_demonstrated: Array<{
    skill_id: number
    skill_name: string
    average_score_pct: number
  }>
  skills_needing_development: Array<{
    skill_id: number
    skill_name: string
    average_score_pct: number
    status: string
  }>
  recommended_practice_topics: string[]
  actionable_next_steps: string[]
  core_average_pct: number
  follow_up_average_pct: number | null
  scoring_methodology: {
    overall_formula: string
    technical_formula: string
    communication_formula: string
    problem_solving_formula: string
    question_rubric_technical: string
    question_rubric_behavioral: string
  }
  distinction_note: string
  evaluated_count: number
  total_questions_in_session: number
}

export interface MockInterviewSummaryDTO {
  id: number
  career_role_id: number
  career_role_title: string
  interview_type: MockInterviewType
  difficulty: MockInterviewDifficulty
  question_count: number
  status: MockInterviewStatus
  current_question_index: number
  follow_ups_used: number
  max_follow_ups: number
  overall_score: number | null
  technical_score: number | null
  communication_score: number | null
  problem_solving_score: number | null
  context_summary: Record<string, unknown>
  model_used: string
  created_at: string
  updated_at: string
  completed_at: string | null
}

export interface MockInterviewDetailDTO extends MockInterviewSummaryDTO {
  based_on_attempt_id: number | null
  based_on_resume_analysis_id: number | null
  report: MockInterviewReportDTO | null
  roadmap_alignment: MockInterviewRoadmapAlignmentDTO | null
  questions: MockInterviewQuestionDTO[]
}

export interface MockInterviewOverviewDTO {
  default_career_role_id: number
  default_career_role_title: string
  available_roles: Array<{ id: number; title: string }>
  personalization_signals: {
    has_assessment_evidence: boolean
    priority_gap_count: number
    priority_gap_skills: string[]
    has_resume_analysis: boolean
    resume_filename: string | null
    has_roadmap: boolean
  }
  comparison_metrics: {
    career_role_title: string
    career_readiness_score: number | null
    industry_skill_match_pct: number | null
    resume_skills_match_pct: number | null
  }
  in_progress_session: MockInterviewSummaryDTO | null
  history: MockInterviewSummaryDTO[]
}

export interface MockInterviewRoadmapInsightsDTO {
  has_interview_insights: boolean
  career_role_id: number
  career_role_title: string
  interview_id: number | null
  overall_score: number | null
  completed_at: string | null
  skill_flags: Record<
    string,
    {
      interview_status: 'demonstrated' | 'developing' | 'needs_practice'
      interview_score_pct: number
      guidance: string
    }
  >
}


