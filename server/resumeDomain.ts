/**
 * Pure domain logic for CareerMate's AI Resume Analyzer:
 * - File upload validation (extension, MIME, magic bytes, size)
 * - Filename sanitization & resume text quality / scanned-PDF detection
 * - Deterministic career-specific skill matching against CareerMate's skill DB & weights
 * - Separate, transparent scoring for Overall Resume Quality, Career Relevance, and Skills Match
 * - Non-destructive alignment with the student's existing Personalized Career Roadmap
 */
import crypto from 'node:crypto';
import { type AssessmentStatus, round2 } from './domain.ts';

export const MAX_RESUME_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MIN_RESUME_TEXT_CHARS = 45;

export const ALLOWED_RESUME_EXTENSIONS = new Set(['pdf', 'docx']);
export const ALLOWED_PDF_MIMES = new Set(['application/pdf', 'application/x-pdf']);
export const ALLOWED_DOCX_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/zip',
  'application/octet-stream',
]);

export type ResumeSkillMatchCategory =
  | 'matching'
  | 'partial'
  | 'needs_evidence'
  | 'missing';

export interface ResumeFileValidationResult {
  ok: true;
  ext: 'pdf' | 'docx';
  mimeType: string;
  sanitizedFilename: string;
  contentHash: string;
}

export interface ResumeFileValidationError {
  ok: false;
  code: 'missing_file' | 'invalid_type' | 'file_too_large' | 'corrupt_signature';
  error: string;
}

export function sanitizeResumeFilename(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop() ?? 'resume';
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'resume.pdf';
  if (cleaned.length <= 120) return cleaned;
  const dot = cleaned.lastIndexOf('.');
  if (dot > 0 && cleaned.length - dot <= 8) {
    const ext = cleaned.slice(dot);
    return `${cleaned.slice(0, 120 - ext.length)}${ext}`;
  }
  return cleaned.slice(0, 120);
}

export function hasPdfMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return (
    buffer[0] === 0x25 && // %
    buffer[1] === 0x50 && // P
    buffer[2] === 0x44 && // D
    buffer[3] === 0x46 && // F
    buffer[4] === 0x2d // -
  );
}

export function hasZipMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 4) return false;
  return (
    buffer[0] === 0x50 && // P
    buffer[1] === 0x4b && // K
    (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07) &&
    (buffer[3] === 0x04 || buffer[3] === 0x06 || buffer[3] === 0x08)
  );
}

export function validateResumeFile(params: {
  originalName?: string | null;
  mimeType?: string | null;
  sizeBytes: number;
  buffer: Buffer;
}): ResumeFileValidationResult | ResumeFileValidationError {
  if (!params.buffer || params.buffer.length === 0 || params.sizeBytes <= 0) {
    return {
      ok: false,
      code: 'missing_file',
      error: 'Please choose a non-empty PDF or DOCX resume file to upload.',
    };
  }
  if (params.sizeBytes > MAX_RESUME_FILE_BYTES || params.buffer.length > MAX_RESUME_FILE_BYTES) {
    return {
      ok: false,
      code: 'file_too_large',
      error: `Resume file exceeds the maximum allowed size of ${MAX_RESUME_FILE_BYTES / (1024 * 1024)} MB.`,
    };
  }

  const sanitizedFilename = sanitizeResumeFilename(params.originalName ?? 'resume');
  const dotIdx = sanitizedFilename.lastIndexOf('.');
  const ext = dotIdx >= 0 ? sanitizedFilename.slice(dotIdx + 1).toLowerCase() : '';
  if (!ALLOWED_RESUME_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      code: 'invalid_type',
      error: 'Unsupported file format. Only PDF (.pdf) and Word (.docx) resumes are accepted.',
    };
  }

  const declaredMime = (params.mimeType ?? '').toLowerCase().trim();
  if (ext === 'pdf') {
    if (declaredMime && !ALLOWED_PDF_MIMES.has(declaredMime) && declaredMime !== 'application/octet-stream') {
      return {
        ok: false,
        code: 'invalid_type',
        error: 'The uploaded file does not appear to be a valid PDF document.',
      };
    }
    if (!hasPdfMagicBytes(params.buffer)) {
      return {
        ok: false,
        code: 'corrupt_signature',
        error: 'The file has a .pdf extension but does not contain a valid PDF header. Please export a standard PDF and retry.',
      };
    }
    return {
      ok: true,
      ext: 'pdf',
      mimeType: 'application/pdf',
      sanitizedFilename,
      contentHash: crypto.createHash('sha256').update(params.buffer).digest('hex'),
    };
  }

  // DOCX
  if (declaredMime && !ALLOWED_DOCX_MIMES.has(declaredMime)) {
    return {
      ok: false,
      code: 'invalid_type',
      error: 'The uploaded file does not appear to be a valid DOCX Word document.',
    };
  }
  if (!hasZipMagicBytes(params.buffer)) {
    return {
      ok: false,
      code: 'corrupt_signature',
      error: 'The file has a .docx extension but is not a valid Word (.docx) archive.',
    };
  }

  return {
    ok: true,
    ext: 'docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    sanitizedFilename,
    contentHash: crypto.createHash('sha256').update(params.buffer).digest('hex'),
  };
}

export function normalizeExtractedResumeText(raw: string): string {
  return raw
    .replace(/\u0000/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function assessExtractedText(params: {
  ext: 'pdf' | 'docx';
  text: string;
  pageCount?: number;
}): {
  status: 'extracted' | 'no_text_scanned';
  cleanedText: string;
  wordCount: number;
  pageCount: number;
  warning: string | null;
} {
  const cleanedText = normalizeExtractedResumeText(params.text);
  const meaningfulChars = cleanedText.replace(/[^a-zA-Z0-9]/g, '').length;
  const wordCount = countWords(cleanedText);
  const pageCount = Math.max(1, params.pageCount ?? 1);

  if (meaningfulChars < MIN_RESUME_TEXT_CHARS || wordCount < 10) {
    return {
      status: 'no_text_scanned',
      cleanedText,
      wordCount,
      pageCount,
      warning:
        params.ext === 'pdf'
          ? 'No selectable text could be extracted from this PDF. It appears to be a scanned image or image-only PDF. Please export a text-based PDF (or upload a .docx file) so CareerMate can analyze your resume accurately.'
          : 'This DOCX document contains very little readable text. Please make sure your resume text is not embedded only inside images or text boxes.',
    };
  }

  let warning: string | null = null;
  if (wordCount < 80) {
    warning =
      'Only a short amount of text was extracted. Double-check that your resume includes your education, skills, projects, and experience.';
  } else if (pageCount >= 4) {
    warning =
      'Your resume spans 4 or more pages. For university students and graduates, 1–2 concise pages are usually more effective.';
  }

  return {
    status: 'extracted',
    cleanedText,
    wordCount,
    pageCount,
    warning,
  };
}

export interface CareerSkillReference {
  skill_id: number;
  skill_name: string;
  normalized_name: string;
  category_name: string;
  skill_type: 'technical' | 'professional';
  industry_weight: number;
  target_score_pct: number;
  synonyms: string[];
  assessment_status: AssessmentStatus;
  assessment_score_pct: number | null;
  roadmap_activity_id: number | null;
  roadmap_stage_order: number | null;
  roadmap_status: 'not_started' | 'in_progress' | 'completed' | null;
  primary_resource_id: number | null;
  primary_resource_title: string | null;
}

export interface AiResumeSkillEvidenceInput {
  skill_name: string;
  category: 'technical' | 'soft';
  evidence_strength: 'strong' | 'moderate' | 'listed_only';
  evidence_excerpt: string;
}

export interface ResumeSectionEvaluation {
  section_key:
    | 'contact_summary'
    | 'education'
    | 'skills'
    | 'experience'
    | 'projects'
    | 'certifications'
    | 'achievements'
    | 'structure_formatting';
  section_title: string;
  status: 'strong' | 'adequate' | 'needs_improvement' | 'missing';
  score: number; // 0-100
  present: boolean;
  summary: string;
  issues: string[];
}

export interface CareerMatchedSkillItem {
  skill_id: number;
  skill_name: string;
  category_name: string;
  skill_type: 'technical' | 'professional';
  industry_weight: number;
  match_status: ResumeSkillMatchCategory;
  evidence_excerpt: string | null;
  why_it_matters: string;
  assessment_status: AssessmentStatus;
  assessment_score_pct: number | null;
  roadmap_activity_id: number | null;
  roadmap_stage_order: number | null;
  roadmap_status: 'not_started' | 'in_progress' | 'completed' | null;
  primary_resource_id: number | null;
  primary_resource_title: string | null;
  recommended_action: string;
}

export interface ResumeSkillMatchingResult {
  skills_match_pct: number;
  matched_count: number;
  partial_count: number;
  needs_evidence_count: number;
  missing_count: number;
  total_role_skills: number;
  matching: CareerMatchedSkillItem[];
  partial: CareerMatchedSkillItem[];
  needs_evidence: CareerMatchedSkillItem[];
  missing: CareerMatchedSkillItem[];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractMatchingSnippet(text: string, term: string): string | null {
  const rx = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'i');
  const match = rx.exec(text);
  if (!match) return null;
  const start = Math.max(0, match.index - 45);
  const end = Math.min(text.length, match.index + match[0].length + 75);
  let snippet = text.slice(start, end).replace(/\s+/g, ' ').trim();
  if (start > 0) snippet = `…${snippet}`;
  if (end < text.length) snippet = `${snippet}…`;
  return snippet;
}

function countOccurrences(text: string, term: string): number {
  const rx = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'gi');
  return text.match(rx)?.length ?? 0;
}

function buildMissingSkillImportance(careerRoleTitle: string, skill: CareerSkillReference): string {
  const weightText = `${round2(skill.industry_weight)}% industry weight`;
  const statusNote =
    skill.assessment_status === 'missing_skill' || skill.assessment_status === 'needs_improvement'
      ? ` It is also flagged as a priority gap in your latest assessment (${skill.assessment_score_pct ?? 0}%).`
      : skill.assessment_status === 'strong' || skill.assessment_status === 'good'
        ? ` You performed well on this in your CareerMate assessment (${skill.assessment_score_pct}%), so adding clear resume evidence will immediately strengthen your profile.`
        : '';
  return `${skill.skill_name} (${skill.category_name}) carries ${weightText} in ${careerRoleTitle} job requirements.${statusNote}`;
}

export function computeCareerResumeSkillMatch(params: {
  careerRoleTitle: string;
  resumeText: string;
  roleSkills: CareerSkillReference[];
  aiSkills: AiResumeSkillEvidenceInput[];
}): ResumeSkillMatchingResult {
  const { careerRoleTitle, resumeText, roleSkills, aiSkills } = params;

  const matching: CareerMatchedSkillItem[] = [];
  const partial: CareerMatchedSkillItem[] = [];
  const needsEvidence: CareerMatchedSkillItem[] = [];
  const missing: CareerMatchedSkillItem[] = [];

  let weightedScore = 0;
  let totalWeight = 0;

  for (const skill of roleSkills) {
    const weight = Math.max(1, skill.industry_weight || 5);
    totalWeight += weight;

    const terms = Array.from(
      new Set([skill.skill_name, skill.normalized_name, ...skill.synonyms].filter((t) => t.trim().length >= 2)),
    );

    let bestTerm: string | null = null;
    let totalMentions = 0;
    let snippet: string | null = null;
    for (const term of terms) {
      const count = countOccurrences(resumeText, term);
      if (count > 0) {
        totalMentions += count;
        if (!bestTerm) {
          bestTerm = term;
          snippet = extractMatchingSnippet(resumeText, term);
        }
      }
    }

    // Match against AI evidence-backed extracted skills (fuzzy substring by name/synonym)
    const aiMatch = aiSkills.find((aiSkill) => {
      const normAi = aiSkill.skill_name.trim().toLowerCase();
      return terms.some((t) => {
        const nt = t.trim().toLowerCase();
        return normAi === nt || (nt.length >= 4 && normAi.includes(nt)) || (normAi.length >= 4 && nt.includes(normAi));
      });
    });

    const isAssessedStrong =
      skill.assessment_status === 'strong' || skill.assessment_status === 'good';

    let matchStatus: ResumeSkillMatchCategory;
    let credit = 0;
    let evidenceExcerpt = snippet || aiMatch?.evidence_excerpt || null;
    let recommendedAction: string;

    const hasAppliedContext =
      aiMatch?.evidence_strength === 'strong' ||
      aiMatch?.evidence_strength === 'moderate' ||
      (totalMentions >= 2 && Boolean(snippet));

    if ((bestTerm || aiMatch) && hasAppliedContext) {
      matchStatus = 'matching';
      credit = 1.0;
      recommendedAction =
        'Keep this skill visible and quantify outcomes in your project or experience bullets if you have real metrics.';
    } else if (bestTerm || aiMatch) {
      if (aiMatch?.evidence_strength === 'listed_only' || totalMentions === 1) {
        matchStatus = isAssessedStrong ? 'needs_evidence' : 'partial';
        credit = 0.55;
        recommendedAction = isAssessedStrong
          ? `You demonstrated ${skill.skill_name} in your assessment, but your resume only mentions it briefly. Add a project or lab example proving how you used it.`
          : `Expand ${skill.skill_name} beyond a skills-list mention by adding one concrete task, project, or exercise where you applied it.`;
      } else {
        matchStatus = 'partial';
        credit = 0.55;
        recommendedAction = `Add clearer evidence and specific tooling or outcomes demonstrating ${skill.skill_name}.`;
      }
    } else if (isAssessedStrong) {
      matchStatus = 'needs_evidence';
      credit = 0.25;
      evidenceExcerpt = null;
      recommendedAction = `You scored ${skill.assessment_score_pct ?? 0}% in ${skill.skill_name} on your assessment, yet it is absent from your resume. Add it only where truthful, backed by coursework or projects.`;
    } else {
      matchStatus = 'missing';
      credit = 0;
      evidenceExcerpt = null;
      recommendedAction = skill.primary_resource_title
        ? `Build foundational proof via "${skill.primary_resource_title}" on your Personalized Career Roadmap before adding this skill to your resume.`
        : `Practice ${skill.skill_name} through a hands-on ${careerRoleTitle} exercise, then document the real project on your resume.`;
    }

    weightedScore += weight * credit;

    const item: CareerMatchedSkillItem = {
      skill_id: skill.skill_id,
      skill_name: skill.skill_name,
      category_name: skill.category_name,
      skill_type: skill.skill_type,
      industry_weight: round2(skill.industry_weight),
      match_status: matchStatus,
      evidence_excerpt: evidenceExcerpt,
      why_it_matters: buildMissingSkillImportance(careerRoleTitle, skill),
      assessment_status: skill.assessment_status,
      assessment_score_pct: skill.assessment_score_pct,
      roadmap_activity_id: skill.roadmap_activity_id,
      roadmap_stage_order: skill.roadmap_stage_order,
      roadmap_status: skill.roadmap_status,
      primary_resource_id: skill.primary_resource_id,
      primary_resource_title: skill.primary_resource_title,
      recommended_action: recommendedAction,
    };

    if (matchStatus === 'matching') matching.push(item);
    else if (matchStatus === 'partial') partial.push(item);
    else if (matchStatus === 'needs_evidence') needsEvidence.push(item);
    else missing.push(item);
  }

  const byWeightDesc = (a: CareerMatchedSkillItem, b: CareerMatchedSkillItem) =>
    b.industry_weight - a.industry_weight || a.skill_name.localeCompare(b.skill_name);
  matching.sort(byWeightDesc);
  partial.sort(byWeightDesc);
  needsEvidence.sort(byWeightDesc);
  missing.sort(byWeightDesc);

  const skillsMatchPct = totalWeight > 0 ? round2((weightedScore / totalWeight) * 100) : 0;

  return {
    skills_match_pct: skillsMatchPct,
    matched_count: matching.length,
    partial_count: partial.length,
    needs_evidence_count: needsEvidence.length,
    missing_count: missing.length,
    total_role_skills: roleSkills.length,
    matching,
    partial,
    needs_evidence: needsEvidence,
    missing,
  };
}

export interface ResumeScoreBreakdown {
  overall_quality_score: number;
  career_relevance_score: number;
  skills_match_pct: number;
  section_completeness_score: number;
  grammar_clarity_score: number;
  project_experience_score: number;
  structure_formatting_score: number;
  formulas: {
    overall_quality: string;
    career_relevance: string;
    skills_match: string;
  };
  distinction_note: string;
}

export function computeResumeEvaluationScores(params: {
  sections: ResumeSectionEvaluation[];
  grammarClarityScore: number;
  skillsMatchPct: number;
  aiCareerRelevanceSignal: number;
  wordCount: number;
}): ResumeScoreBreakdown {
  const clamp = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0));

  const sectionScores = params.sections.map((s) => clamp(s.score));
  const sectionCompletenessScore =
    sectionScores.length > 0
      ? round2(sectionScores.reduce((acc, v) => acc + v, 0) / sectionScores.length)
      : 50;

  const findSectionScore = (key: ResumeSectionEvaluation['section_key'], fallback: number) => {
    const found = params.sections.find((s) => s.section_key === key);
    return found ? clamp(found.score) : fallback;
  };

  const projectScore = findSectionScore('projects', sectionCompletenessScore);
  const experienceScore = findSectionScore('experience', 40);
  const projectExperienceScore = round2(Math.max(projectScore, experienceScore) * 0.65 + Math.min(projectScore, experienceScore) * 0.35);

  const structureBase = findSectionScore('structure_formatting', 60);
  const lengthAdjustment =
    params.wordCount >= 180 && params.wordCount <= 1100 ? 0 : params.wordCount < 100 ? -15 : -5;
  const structureFormattingScore = round2(clamp(structureBase + lengthAdjustment));

  const grammarClarityScore = round2(clamp(params.grammarClarityScore));
  const skillsMatchPct = round2(clamp(params.skillsMatchPct));
  const relevanceSignal = round2(clamp(params.aiCareerRelevanceSignal));

  // Separate, transparent, weighted resume metrics
  const overallQualityScore = round2(
    clamp(
      0.35 * sectionCompletenessScore +
        0.25 * projectExperienceScore +
        0.2 * grammarClarityScore +
        0.2 * structureFormattingScore,
    ),
  );

  const careerRelevanceScore = round2(
    clamp(0.65 * skillsMatchPct + 0.35 * relevanceSignal),
  );

  return {
    overall_quality_score: overallQualityScore,
    career_relevance_score: careerRelevanceScore,
    skills_match_pct: skillsMatchPct,
    section_completeness_score: sectionCompletenessScore,
    grammar_clarity_score: grammarClarityScore,
    project_experience_score: projectExperienceScore,
    structure_formatting_score: structureFormattingScore,
    formulas: {
      overall_quality:
        '35% Section Completeness + 25% Projects & Experience Depth + 20% Grammar & Clarity + 20% Structure & Formatting',
      career_relevance:
        '65% Industry-Weighted Resume Skills Match + 35% Role Alignment of Projects/Experience',
      skills_match:
        'Weighted coverage of career role skills (Matching = 100%, Partial = 55%, Needs Evidence = 25%, Missing = 0%)',
    },
    distinction_note:
      'Resume scores measure how effectively your uploaded CV documents your background. They remain completely separate from your assessment-based Career Readiness Score (/100) and Industry Skill Match (%).',
  };
}

export interface RoadmapAlignmentItem {
  skill_id: number;
  skill_name: string;
  resume_status: ResumeSkillMatchCategory;
  assessment_status: AssessmentStatus;
  industry_weight: number;
  overlap_type: 'both_missing_or_weak' | 'resume_gap_only' | 'assessment_gap_only' | 'aligned_strength';
  roadmap_activity_id: number | null;
  roadmap_stage_order: number | null;
  roadmap_progress_status: 'not_started' | 'in_progress' | 'completed' | null;
  recommended_resource_id: number | null;
  recommended_resource_title: string | null;
  guidance: string;
}

export function computeRoadmapAlignment(params: {
  skillMatching: ResumeSkillMatchingResult;
  hasRoadmap: boolean;
}): {
  has_roadmap: boolean;
  non_destructive_note: string;
  shared_priority_count: number;
  resume_only_gap_count: number;
  items: RoadmapAlignmentItem[];
} {
  const all = [
    ...params.skillMatching.missing,
    ...params.skillMatching.needs_evidence,
    ...params.skillMatching.partial,
    ...params.skillMatching.matching,
  ];

  let sharedPriorityCount = 0;
  let resumeOnlyGapCount = 0;

  const items: RoadmapAlignmentItem[] = all.map((item) => {
    const resumeWeakOrMissing =
      item.match_status === 'missing' ||
      item.match_status === 'partial' ||
      item.match_status === 'needs_evidence';
    const assessWeakOrMissing =
      item.assessment_status === 'missing_skill' ||
      item.assessment_status === 'needs_improvement' ||
      item.assessment_status === 'not_yet_assessed';

    let overlapType: RoadmapAlignmentItem['overlap_type'];
    let guidance: string;

    if (resumeWeakOrMissing && assessWeakOrMissing) {
      overlapType = 'both_missing_or_weak';
      sharedPriorityCount += 1;
      guidance = item.roadmap_activity_id
        ? `High alignment: flagged in both your resume and assessment. Focus on Stage ${item.roadmap_stage_order} in your existing roadmap.`
        : 'Flagged in both your resume and assessment. Complete your career assessment to unlock its guided roadmap stage.';
    } else if (resumeWeakOrMissing) {
      overlapType = 'resume_gap_only';
      resumeOnlyGapCount += 1;
      guidance =
        item.assessment_status === 'strong' || item.assessment_status === 'good'
          ? `You scored well on ${item.skill_name} in CareerMate — add concrete project evidence to your resume without retaking fundamentals.`
          : `Strengthen how ${item.skill_name} is demonstrated on your resume.`;
    } else if (assessWeakOrMissing) {
      overlapType = 'assessment_gap_only';
      guidance = item.roadmap_activity_id
        ? `Listed on your resume, but assessment indicates room to grow. Review Stage ${item.roadmap_stage_order} to deepen mastery.`
        : 'Mentioned on your resume; take or revisit the assessment to confirm depth.';
    } else {
      overlapType = 'aligned_strength';
      guidance = 'Backed by both your assessment performance and your uploaded resume.';
    }

    return {
      skill_id: item.skill_id,
      skill_name: item.skill_name,
      resume_status: item.match_status,
      assessment_status: item.assessment_status,
      industry_weight: item.industry_weight,
      overlap_type: overlapType,
      roadmap_activity_id: item.roadmap_activity_id,
      roadmap_stage_order: item.roadmap_stage_order,
      roadmap_progress_status: item.roadmap_status,
      recommended_resource_id: item.primary_resource_id,
      recommended_resource_title: item.primary_resource_title,
      guidance,
    };
  });

  // Sort high-priority overlaps first
  const rank: Record<RoadmapAlignmentItem['overlap_type'], number> = {
    both_missing_or_weak: 1,
    resume_gap_only: 2,
    assessment_gap_only: 3,
    aligned_strength: 4,
  };
  items.sort((a, b) => rank[a.overlap_type] - rank[b.overlap_type] || b.industry_weight - a.industry_weight);

  return {
    has_roadmap: params.hasRoadmap,
    non_destructive_note:
      'Resume analysis complements your existing Personalized Career Roadmap without creating duplicate roadmaps, overwriting assessment scores, or automatically marking any skill completed.',
    shared_priority_count: sharedPriorityCount,
    resume_only_gap_count: resumeOnlyGapCount,
    items,
  };
}
