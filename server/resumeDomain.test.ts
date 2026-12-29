import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_RESUME_FILE_BYTES,
  assessExtractedText,
  computeCareerResumeSkillMatch,
  computeResumeEvaluationScores,
  computeRoadmapAlignment,
  sanitizeResumeFilename,
  validateResumeFile,
  type CareerSkillReference,
  type ResumeSectionEvaluation,
} from './resumeDomain.ts';

function sampleRoleSkills(): CareerSkillReference[] {
  return [
    {
      skill_id: 1,
      skill_name: 'SQL Queries',
      normalized_name: 'sql queries',
      category_name: 'Database Testing',
      skill_type: 'technical',
      industry_weight: 25,
      target_score_pct: 75,
      synonyms: ['sql', 'postgresql', 'mysql'],
      assessment_status: 'missing_skill',
      assessment_score_pct: 30,
      roadmap_activity_id: 101,
      roadmap_stage_order: 1,
      roadmap_status: 'not_started',
      primary_resource_id: 501,
      primary_resource_title: 'SQL Practice Lab',
    },
    {
      skill_id: 2,
      skill_name: 'Selenium WebDriver',
      normalized_name: 'selenium webdriver',
      category_name: 'Automation Testing',
      skill_type: 'technical',
      industry_weight: 35,
      target_score_pct: 80,
      synonyms: ['selenium'],
      assessment_status: 'strong',
      assessment_score_pct: 90,
      roadmap_activity_id: 102,
      roadmap_stage_order: 4,
      roadmap_status: 'in_progress',
      primary_resource_id: 502,
      primary_resource_title: 'Selenium Automation Guide',
    },
    {
      skill_id: 3,
      skill_name: 'REST API Testing',
      normalized_name: 'rest api testing',
      category_name: 'API Testing',
      skill_type: 'technical',
      industry_weight: 25,
      target_score_pct: 75,
      synonyms: ['postman', 'api testing'],
      assessment_status: 'needs_improvement',
      assessment_score_pct: 55,
      roadmap_activity_id: 103,
      roadmap_stage_order: 2,
      roadmap_status: 'not_started',
      primary_resource_id: 503,
      primary_resource_title: 'Postman API Essentials',
    },
    {
      skill_id: 4,
      skill_name: 'Bug Reporting',
      normalized_name: 'bug reporting',
      category_name: 'Manual Testing',
      skill_type: 'professional',
      industry_weight: 15,
      target_score_pct: 75,
      synonyms: ['jira', 'defect tracking'],
      assessment_status: 'good',
      assessment_score_pct: 78,
      roadmap_activity_id: null,
      roadmap_stage_order: null,
      roadmap_status: null,
      primary_resource_id: null,
      primary_resource_title: null,
    },
  ];
}

test('sanitizeResumeFilename strips directory traversal and unsafe characters', () => {
  assert.equal(sanitizeResumeFilename('../../etc/my:bad*resume?.pdf'), 'my_bad_resume_.pdf');
  assert.equal(sanitizeResumeFilename('  Student Resume 2026.docx  '), 'Student Resume 2026.docx');
});

test('validateResumeFile accepts valid PDF and DOCX signatures and rejects invalid/spoofed/oversized files', () => {
  const validPdf = Buffer.from('%PDF-1.4\nhello world');
  const pdfOk = validateResumeFile({
    originalName: 'cv.pdf',
    mimeType: 'application/pdf',
    sizeBytes: validPdf.length,
    buffer: validPdf,
  });
  assert.equal(pdfOk.ok, true);
  if (pdfOk.ok) assert.equal(pdfOk.ext, 'pdf');

  const validDocx = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]);
  const docxOk = validateResumeFile({
    originalName: 'cv.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    sizeBytes: validDocx.length,
    buffer: validDocx,
  });
  assert.equal(docxOk.ok, true);
  if (docxOk.ok) assert.equal(docxOk.ext, 'docx');

  // Spoofed extension with wrong magic bytes
  const fakePdf = Buffer.from('NOT_A_PDF_HEADER');
  const spoofed = validateResumeFile({
    originalName: 'malware.pdf',
    mimeType: 'application/pdf',
    sizeBytes: fakePdf.length,
    buffer: fakePdf,
  });
  assert.equal(spoofed.ok, false);
  if (!spoofed.ok) assert.equal(spoofed.code, 'corrupt_signature');

  // Unsupported extension
  const exe = validateResumeFile({
    originalName: 'script.exe',
    mimeType: 'application/octet-stream',
    sizeBytes: 128,
    buffer: Buffer.alloc(128, 0x41),
  });
  assert.equal(exe.ok, false);
  if (!exe.ok) assert.equal(exe.code, 'invalid_type');

  // Oversized file
  const oversized = validateResumeFile({
    originalName: 'huge.pdf',
    mimeType: 'application/pdf',
    sizeBytes: MAX_RESUME_FILE_BYTES + 1,
    buffer: validPdf,
  });
  assert.equal(oversized.ok, false);
  if (!oversized.ok) assert.equal(oversized.code, 'file_too_large');
});

test('assessExtractedText detects scanned image-only PDFs gracefully', () => {
  const scanned = assessExtractedText({ ext: 'pdf', text: '   \n\n  ', pageCount: 2 });
  assert.equal(scanned.status, 'no_text_scanned');
  assert.ok(scanned.warning && scanned.warning.toLowerCase().includes('scanned'));

  const valid = assessExtractedText({
    ext: 'pdf',
    text: 'Nimali Perera BSc Software Engineering University of Colombo Projects Built automated test suites using Selenium WebDriver and Postman for REST API testing.',
    pageCount: 1,
  });
  assert.equal(valid.status, 'extracted');
  assert.ok(valid.wordCount >= 18);
});

test('computeCareerResumeSkillMatch classifies matching, partial, needs_evidence, and missing accurately', () => {
  const resumeText =
    'Nimali Perera QA Intern. Built end-to-end tests with Selenium WebDriver and maintained Selenium scripts. ' +
    'Skills: Postman. Experienced in Jira defect tracking and wrote clear bug reporting templates.';

  const match = computeCareerResumeSkillMatch({
    careerRoleTitle: 'QA Engineer',
    resumeText,
    roleSkills: sampleRoleSkills(),
    aiSkills: [
      {
        skill_name: 'Selenium WebDriver',
        category: 'technical',
        evidence_strength: 'strong',
        evidence_excerpt: 'Built end-to-end tests with Selenium WebDriver',
      },
      {
        skill_name: 'Bug Reporting',
        category: 'soft',
        evidence_strength: 'moderate',
        evidence_excerpt: 'wrote clear bug reporting templates',
      },
      {
        skill_name: 'Postman',
        category: 'technical',
        evidence_strength: 'listed_only',
        evidence_excerpt: 'Skills: Postman',
      },
    ],
  });

  // Selenium & Bug Reporting have strong/moderate evidence -> matching
  assert.deepEqual(
    match.matching.map((s) => s.skill_name).sort(),
    ['Bug Reporting', 'Selenium WebDriver'],
  );
  // Postman mapped to REST API Testing listed only, weak assessment -> partial
  assert.deepEqual(match.partial.map((s) => s.skill_name), ['REST API Testing']);
  // SQL Queries absent and weak assessment -> missing
  assert.deepEqual(match.missing.map((s) => s.skill_name), ['SQL Queries']);
  // Weighted score: (35*1 + 15*1 + 25*0.55 + 25*0) / 100 = 63.75
  assert.equal(match.skills_match_pct, 63.75);
});

test('computeResumeEvaluationScores calculates distinct transparent metrics separate from Career Readiness', () => {
  const sections: ResumeSectionEvaluation[] = [
    {
      section_key: 'contact_summary',
      section_title: 'Contact & Summary',
      status: 'strong',
      score: 90,
      present: true,
      summary: 'Complete contact info',
      issues: [],
    },
    {
      section_key: 'projects',
      section_title: 'Projects',
      status: 'adequate',
      score: 75,
      present: true,
      summary: 'Two academic projects',
      issues: [],
    },
    {
      section_key: 'experience',
      section_title: 'Experience',
      status: 'needs_improvement',
      score: 50,
      present: true,
      summary: 'Short internship summary',
      issues: ['Add concrete tasks'],
    },
    {
      section_key: 'structure_formatting',
      section_title: 'Structure & Formatting',
      status: 'strong',
      score: 85,
      present: true,
      summary: 'Clean 1-page layout',
      issues: [],
    },
  ];

  const scores = computeResumeEvaluationScores({
    sections,
    grammarClarityScore: 88,
    skillsMatchPct: 64,
    aiCareerRelevanceSignal: 70,
    wordCount: 380,
  });

  assert.equal(scores.section_completeness_score, 75);
  assert.ok(scores.overall_quality_score > 70 && scores.overall_quality_score < 85);
  assert.equal(scores.career_relevance_score, 66.1);
  assert.ok(scores.distinction_note.toLowerCase().includes('separate'));
  assert.ok(scores.formulas.overall_quality.includes('35%'));
});

test('computeRoadmapAlignment links gaps non-destructively without marking completed or duplicating stages', () => {
  const match = computeCareerResumeSkillMatch({
    careerRoleTitle: 'QA Engineer',
    resumeText: 'Projects: built Selenium test suite.',
    roleSkills: sampleRoleSkills(),
    aiSkills: [
      {
        skill_name: 'Selenium WebDriver',
        category: 'technical',
        evidence_strength: 'strong',
        evidence_excerpt: 'built Selenium test suite',
      },
    ],
  });

  const alignment = computeRoadmapAlignment({ skillMatching: match, hasRoadmap: true });
  assert.equal(alignment.has_roadmap, true);
  assert.equal(alignment.shared_priority_count, 2); // SQL Queries & REST API Testing
  assert.equal(alignment.resume_only_gap_count, 1); // Bug Reporting assessed good but missing on resume
  assert.ok(alignment.non_destructive_note.toLowerCase().includes('without creating duplicate'));
  const sqlItem = alignment.items.find((i) => i.skill_name === 'SQL Queries');
  assert.equal(sqlItem?.roadmap_activity_id, 101);
  assert.equal(sqlItem?.roadmap_progress_status, 'not_started');
});
