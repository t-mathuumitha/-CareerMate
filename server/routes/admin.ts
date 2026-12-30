import { Router } from 'express';
import multer from 'multer';
import { AuthRequest, isSafePublicUrl, isValidHttpUrl, requireAdmin } from '../middleware.ts';
import {
  computeContentHash,
  extractSkillsFromText,
  METHODOLOGY_NOTE,
  round2,
} from '../domain.ts';
import { store } from '../store.ts';
import {
  deleteAdminJobDescription,
  deleteAdminResource,
  deleteAdminSynonym,
  persistAdminCareerRoleCreate,
  persistAdminCareerRoleUpdate,
  persistAdminCategoryCreate,
  persistAdminExtractedSkillReview,
  persistAdminExtractedSkillsBulkApprove,
  persistAdminJobDescriptionCreate,
  persistAdminQuestionActiveStatus,
  persistAdminQuestionCreate,
  persistAdminQuestionUpdate,
  persistAdminResourceCreate,
  persistAdminResourceUpdate,
  persistAdminRoleWeightsApproval,
  persistAdminSkillCreate,
  persistAdminSynonymCreate,
  persistAdminUserStatus,
  persistAdminWeightUpdate,
  persistAdminWeightUpdateAndRenormalize,
  recalculateAndPersistAdminRoleWeights,
  replaceAdminJdExtractedSkills,
} from '../adminPersistence.ts';

function bumpStoreSeq(id: number): void {
  if (id >= store.getSeq()) {
    store.setSeq(id + 1);
  }
}

export function parsePositiveIntId(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^[1-9]\d*$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

// Per-JD in-process mutex preventing overlapping extract/delete mutations on the
// same Node.js instance from interleaving local store updates. Cross-instance
// consistency still relies on PostgreSQL transactions.
const jdLocks = new Map<number, Promise<void>>();

async function withJdLock<T>(jdId: number, fn: () => Promise<T>): Promise<T> {
  const prev = jdLocks.get(jdId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = prev.then(() => current);
  jdLocks.set(jdId, chained);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (jdLocks.get(jdId) === chained) {
      jdLocks.delete(jdId);
    }
  }
}

export const adminRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

adminRouter.use(requireAdmin);

// ===== Dashboard =====
adminRouter.get('/dashboard', (_req, res) => {
  const students = store.users.filter((u) => u.role === 'student');
  const activeStudents = students.filter((u) => u.is_active).length;
  const rolesActive = store.careerRoles.filter((r) => r.is_active && r.status === 'active').length;
  const rolesPlanned = store.careerRoles.filter((r) => r.status === 'planned').length;

  const approvedWeights = store.weights.filter(
    (w) => w.review_status === 'approved' || w.review_status === 'overridden',
  );
  const pendingExtracted = store.extractedSkills.filter((e) => e.review_status === 'pending_review').length;
  const correctedExtracted = store.extractedSkills.filter((e) => e.review_status === 'corrected').length;
  const avgScore =
    store.results.length > 0
      ? round2(store.results.reduce((s, r) => s + r.overall_score_pct, 0) / store.results.length)
      : 0;
  const availableResources = store.resources.filter((r) => r.availability_status === 'available').length;

  const now = Date.now();
  const weeklyActivity = Array.from({ length: 8 }, (_, idx) => {
    const weekOffset = 7 - idx;
    const start = now - (weekOffset + 1) * 7 * 86_400_000;
    const end = now - weekOffset * 7 * 86_400_000;
    const attempts = store.results.filter((r) => {
      const t = new Date(r.evaluated_at).getTime();
      return t >= start && t < end;
    }).length;
    return { label: `W${8 - weekOffset}`, attempts };
  });

  const topWeights = [...approvedWeights]
    .sort((a, b) => b.normalized_weight - a.normalized_weight)
    .slice(0, 6)
    .map((w) => ({
      skill_id: w.skill_id,
      skill_name: store.skills.find((s) => s.id === w.skill_id)?.name ?? '',
      normalized_weight: w.normalized_weight,
      calculated_weight: w.calculated_weight,
      jd_occurrence_count: w.jd_occurrence_count,
      review_status: w.review_status,
    }));

  const recentStudentActivity = [...students]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 4)
    .map((u) => {
      const prof = store.getProfile(u.id);
      return {
        name: u.full_name,
        email: u.email,
        action: prof?.selected_career_role_id
          ? `Active QA pathway · ${prof.xp_total} XP`
          : 'Registered student account',
        timestamp: u.last_login_at ?? u.created_at,
        is_sample_data: u.is_sample_data,
      };
    });

  const recentAdminActions: Array<{ action: string; timestamp: string }> = [];
  const reviewed = [...store.extractedSkills]
    .filter((e) => e.reviewed_at)
    .sort((a, b) => (b.reviewed_at ?? '').localeCompare(a.reviewed_at ?? ''))
    .slice(0, 2);
  for (const ext of reviewed) {
    recentAdminActions.push({
      action: `Reviewed extracted term '${ext.raw_term}' (${ext.review_status})`,
      timestamp: ext.reviewed_at ?? ext.updated_at,
    });
  }
  const latestJd = store.jobDescriptions[store.jobDescriptions.length - 1];
  if (latestJd) {
    recentAdminActions.push({
      action: `Job description ingested: ${latestJd.job_title} (${latestJd.company})`,
      timestamp: latestJd.created_at,
    });
  }
  const latestQ = store.questions[store.questions.length - 1];
  if (latestQ) {
    recentAdminActions.push({
      action: `Question bank updated (#Q-${latestQ.id})`,
      timestamp: latestQ.updated_at,
    });
  }

  res.json({
    kpis: {
      total_students: students.length,
      active_students: activeStudents,
      career_roles_active: rolesActive,
      career_roles_planned: rolesPlanned,
      industry_skills_total: store.weights.length,
      industry_skills_approved: approvedWeights.length,
      pending_extracted_reviews: pendingExtracted,
      corrected_extracted_reviews: correctedExtracted,
      assessment_attempts_total: store.results.length,
      assessment_avg_score_pct: avgScore,
      learning_resources_total: store.resources.length,
      learning_resources_available: availableResources,
      job_descriptions_total: store.jobDescriptions.length,
    },
    weekly_assessment_activity: weeklyActivity,
    industry_skill_overview: topWeights,
    recent_student_activity: recentStudentActivity,
    recent_administrative_actions: recentAdminActions,
  });
});

// ===== Students =====
adminRouter.get('/students', (_req, res) => {
  const rows = store.users
    .filter((u) => u.role === 'student')
    .map((u) => {
      const prof = store.getProfile(u.id);
      const role = prof?.selected_career_role_id
        ? store.careerRoles.find((r) => r.id === prof.selected_career_role_id)
        : undefined;
      return {
        id: u.id,
        full_name: u.full_name,
        email: u.email,
        is_active: u.is_active,
        is_sample_data: u.is_sample_data,
        university_name: prof?.university_name ?? null,
        selected_role: role?.title ?? 'Unassigned',
        xp_total: prof?.xp_total ?? 0,
        completed_assessments: store.getCompletedAssessmentsCount(u.id),
        created_at: u.created_at,
      };
    });
  res.json(rows);
});

adminRouter.patch('/students/:studentId/status', async (req, res, next) => {
  try {
    const studentId = parsePositiveIntId(req.params.studentId);
    if (studentId === null) {
      res.status(400).json({ detail: 'Invalid student ID.' });
      return;
    }
    const student = store.users.find(
      (u) => u.id === studentId && u.role === 'student',
    );
    if (!student) {
      res.status(404).json({ detail: 'Student not found.' });
      return;
    }
    const nextIsActive = Boolean(req.body?.is_active);
    const updated = await persistAdminUserStatus(student.id, nextIsActive);
    if (!updated) {
      res.status(404).json({ detail: 'Student not found.' });
      return;
    }
    student.is_active = nextIsActive;
    res.json({ id: student.id, is_active: student.is_active });
  } catch (err) {
    next(err);
  }
});

// ===== Career Roles, Categories, Skills & Synonyms =====
adminRouter.post('/roles', async (req, res, next) => {
  try {
    const title = String(req.body?.title ?? '').trim();
    if (!title) {
      res.status(422).json({ detail: 'Role title is required.' });
      return;
    }
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const status = ['active', 'planned', 'archived'].includes(req.body?.status)
      ? req.body.status
      : 'planned';
    const roleData = {
      slug,
      title,
      description: req.body?.description ?? null,
      status,
      is_active: status === 'active',
      display_order: store.careerRoles.length + 1,
    };
    const roleId = await persistAdminCareerRoleCreate(roleData);
    bumpStoreSeq(roleId);
    const role = { id: roleId, ...roleData };
    store.careerRoles.push(role);
    res.status(201).json(role);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/roles/:roleId', async (req, res, next) => {
  try {
    const roleId = parsePositiveIntId(req.params.roleId);
    if (roleId === null) {
      res.status(400).json({ detail: 'Invalid career role ID.' });
      return;
    }
    const role = store.careerRoles.find((r) => r.id === roleId);
    if (!role) {
      res.status(404).json({ detail: 'Role not found.' });
      return;
    }
    const nextTitle =
      typeof req.body?.title === 'string' && req.body.title.trim()
        ? req.body.title.trim()
        : role.title;
    const nextDescription =
      req.body?.description !== undefined ? req.body.description : role.description;
    const nextStatus = ['active', 'planned', 'archived'].includes(req.body?.status)
      ? req.body.status
      : role.status;
    const nextIsActive = nextStatus === 'active';

    const updated = await persistAdminCareerRoleUpdate({
      id: role.id,
      title: nextTitle,
      description: nextDescription,
      status: nextStatus,
      is_active: nextIsActive,
    });
    if (!updated) {
      res.status(404).json({ detail: 'Role not found.' });
      return;
    }
    role.title = nextTitle;
    role.description = nextDescription;
    role.status = nextStatus;
    role.is_active = nextIsActive;
    res.json(role);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/categories', async (req, res, next) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const careerRoleId = Number(req.body?.career_role_id) || store.getActiveQaRole().id;
    if (!name) {
      res.status(422).json({ detail: 'Category name is required.' });
      return;
    }
    const catData = {
      career_role_id: careerRoleId,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      category_type: (req.body?.category_type === 'professional' ? 'professional' : 'technical') as
        | 'technical'
        | 'professional',
      description: req.body?.description ?? null,
      display_order: store.categories.filter((c) => c.career_role_id === careerRoleId).length + 1,
    };
    const catId = await persistAdminCategoryCreate(catData);
    bumpStoreSeq(catId);
    const cat = { id: catId, ...catData };
    store.categories.push(cat);
    res.status(201).json(cat);
  } catch (err) {
    next(err);
  }
});

function serializeAdminSkill(s: (typeof store.skills)[number]) {
  return {
    ...s,
    category_name: store.categories.find((c) => c.id === s.category_id)?.name ?? '',
    synonyms: store.synonyms.filter((syn) => syn.skill_id === s.id),
  };
}

adminRouter.get('/skills', (req, res) => {
  let roleId: number | null = null;
  if (req.query.career_role_id !== undefined && req.query.career_role_id !== '') {
    roleId = parsePositiveIntId(req.query.career_role_id);
    if (roleId === null) {
      res.status(400).json({ detail: 'Invalid career_role_id.' });
      return;
    }
  }
  const rows = store.skills
    .filter((s) => roleId === null || s.career_role_id === roleId)
    .map(serializeAdminSkill);
  res.json(rows);
});

adminRouter.post('/skills', async (req, res, next) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const careerRoleId = Number(req.body?.career_role_id) || store.getActiveQaRole().id;
    const categoryId = Number(req.body?.category_id) || store.categories[0]?.id;
    if (!name) {
      res.status(422).json({ detail: 'Skill name is required.' });
      return;
    }
    const skillData = {
      career_role_id: careerRoleId,
      category_id: categoryId,
      name,
      normalized_name: name.toLowerCase(),
      skill_type: (req.body?.skill_type === 'professional' ? 'professional' : 'technical') as
        | 'technical'
        | 'professional',
      description: req.body?.description ?? null,
      target_competency_level: req.body?.target_competency_level ?? 'intermediate',
      target_score_pct: Number(req.body?.target_score_pct) || 75,
      is_active: true,
    };
    const skillId = await persistAdminSkillCreate(skillData);
    bumpStoreSeq(skillId);
    const skill = { id: skillId, ...skillData };
    store.skills.push(skill);
    res.status(201).json(serializeAdminSkill(skill));
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/synonyms', async (req, res, next) => {
  try {
    const skillId = parsePositiveIntId(req.body?.skill_id);
    const synText = String(req.body?.synonym ?? '').trim();
    const skill = skillId !== null ? store.skills.find((s) => s.id === skillId) : undefined;
    if (!skill || !synText) {
      res.status(422).json({ detail: 'Valid skill_id and synonym are required.' });
      return;
    }
    const synData = {
      skill_id: skill.id,
      career_role_id: skill.career_role_id,
      synonym: synText,
      normalized_synonym: synText.toLowerCase(),
      source: 'manual',
    };
    const synId = await persistAdminSynonymCreate(synData);
    bumpStoreSeq(synId);
    const rec = { id: synId, ...synData };
    store.synonyms.push(rec);
    res.status(201).json(rec);
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/synonyms/:synId', async (req, res, next) => {
  try {
    const synId = parsePositiveIntId(req.params.synId);
    if (synId === null) {
      res.status(400).json({ detail: 'Invalid synonym ID.' });
      return;
    }
    const deleted = await deleteAdminSynonym(synId);
    if (!deleted) {
      res.status(404).json({ detail: 'Synonym not found.' });
      return;
    }
    store.synonyms = store.synonyms.filter((s) => s.id !== synId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// ===== Job Descriptions =====
function serializeJd(jd: (typeof store.jobDescriptions)[number]) {
  return {
    ...jd,
    extracted_skill_count: store.extractedSkills.filter((e) => e.job_description_id === jd.id).length,
  };
}

adminRouter.get('/job-descriptions', (_req, res) => {
  const list = [...store.jobDescriptions].reverse().map(serializeJd);
  res.json(list);
});

adminRouter.post('/job-descriptions/fetch-url', async (req, res) => {
  const rawUrl = String(req.body?.url ?? '').trim();
  if (!isSafePublicUrl(rawUrl)) {
    res.json({
      status: 'fallback_required',
      source_platform: 'Company Career Page',
      normalized_url: rawUrl,
      job_title: null,
      company: null,
      location: null,
      published_or_collected_date: null,
      extracted_text: null,
      extraction_method: null,
      fallback_reason: 'URL must be a public http(s) address.',
      suggested_fallback: 'paste',
      message: 'Please paste the job description text directly or upload a text/PDF file.',
    });
    return;
  }
  const platform = rawUrl.includes('linkedin.com')
    ? 'LinkedIn'
    : rawUrl.includes('indeed.')
      ? 'Indeed'
      : 'Company Career Page';
  res.json({
    status: 'fallback_required',
    source_platform: platform,
    normalized_url: rawUrl,
    job_title: null,
    company: null,
    location: null,
    published_or_collected_date: new Date().toISOString().slice(0, 10),
    extracted_text: null,
    extraction_method: null,
    fallback_reason: 'Direct automated scraping is restricted in this environment.',
    suggested_fallback: 'paste',
    message: `Could not auto-fetch from ${platform}. Please paste the job description text directly or upload a file.`,
  });
});

adminRouter.post('/job-descriptions', async (req: AuthRequest, res, next) => {
  try {
    const careerRoleId = Number(req.body?.career_role_id) || store.getActiveQaRole().id;
    const originalText = String(req.body?.original_text ?? '').trim();
    if (originalText.length < 20) {
      res.status(422).json({ detail: 'Job description text must be at least 20 characters.' });
      return;
    }
    const hash = computeContentHash(originalText);
    const jdData = {
      career_role_id: careerRoleId,
      uploaded_by: req.user!.id,
      job_title: String(req.body?.job_title ?? 'QA Engineer').trim(),
      company: String(req.body?.company ?? 'Unknown Company').trim(),
      location: req.body?.location ?? null,
      published_or_collected_date:
        req.body?.published_or_collected_date ?? new Date().toISOString().slice(0, 10),
      source_platform: String(req.body?.source_platform ?? 'Manual Entry'),
      source_url: isValidHttpUrl(req.body?.source_url) ? req.body.source_url : null,
      original_text: originalText,
      cleaned_text: originalText,
      file_name: null,
      file_type: 'pasted_text',
      content_hash: hash,
      is_sample_data: Boolean(req.body?.is_sample_data),
      processing_status: 'pending',
      created_at: new Date().toISOString(),
    };
    const jdId = await persistAdminJobDescriptionCreate(jdData);
    bumpStoreSeq(jdId);
    const jd = { id: jdId, ...jdData };
    store.jobDescriptions.push(jd);
    res.status(201).json(serializeJd(jd));
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/job-descriptions/upload', upload.single('file'), async (req: AuthRequest, res, next) => {
  try {
    const file = req.file;
    const textContent = file
      ? file.buffer.toString('utf-8').replace(/[^\x20-\x7E\n\r\t]/g, ' ').trim()
      : '';
    const bodyText = String(req.body?.original_text ?? textContent).trim();
    if (!bodyText) {
      res.status(422).json({ detail: 'Uploaded file contained no readable text.' });
      return;
    }
    const jdData = {
      career_role_id: Number(req.body?.career_role_id) || store.getActiveQaRole().id,
      uploaded_by: req.user!.id,
      job_title: String(req.body?.job_title ?? file?.originalname ?? 'Uploaded QA JD').trim(),
      company: String(req.body?.company ?? 'Uploaded Source').trim(),
      location: req.body?.location ?? null,
      published_or_collected_date:
        req.body?.published_or_collected_date ?? new Date().toISOString().slice(0, 10),
      source_platform: String(req.body?.source_platform ?? 'Uploaded File'),
      source_url: null,
      original_text: bodyText,
      cleaned_text: bodyText,
      file_name: file?.originalname ?? null,
      file_type: file?.mimetype ?? 'text/plain',
      content_hash: computeContentHash(bodyText),
      is_sample_data: false,
      processing_status: 'pending',
      created_at: new Date().toISOString(),
    };
    const jdId = await persistAdminJobDescriptionCreate(jdData);
    bumpStoreSeq(jdId);
    const jd = { id: jdId, ...jdData };
    store.jobDescriptions.push(jd);
    res.status(201).json(serializeJd(jd));
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/job-descriptions/:jdId/extract', async (req, res, next) => {
  try {
    const jdId = parsePositiveIntId(req.params.jdId);
    if (jdId === null) {
      res.status(400).json({ detail: 'Invalid job description ID.' });
      return;
    }
    const result = await withJdLock(jdId, async () => {
      const jd = store.jobDescriptions.find((j) => j.id === jdId);
      if (!jd) {
        return { status: 404 as const, created: [] };
      }
      const roleSkills = store.skills
        .filter((s) => s.career_role_id === jd.career_role_id && s.is_active)
        .map((s) => ({
          id: s.id,
          name: s.name,
          normalized_name: s.normalized_name,
          synonyms: store.synonyms
            .filter((syn) => syn.skill_id === s.id)
            .map((syn) => ({
              synonym: syn.synonym,
              normalized_synonym: syn.normalized_synonym,
            })),
        }));
      const matches = extractSkillsFromText(jd.original_text, roleSkills);
      const nowIso = new Date().toISOString();
      const cleanedText = jd.original_text.trim().replace(/\s+/g, ' ');
      const extractionInputs = matches.map((m) => ({
        job_description_id: jd.id,
        skill_id: m.skill_id,
        raw_term: m.raw_term,
        matched_method: m.matched_method,
        confidence_score: m.confidence_score,
        emphasis_label: m.emphasis_label,
        emphasis_score: m.emphasis_score,
        source_excerpt: m.source_excerpt,
        review_status: 'pending_review' as const,
        review_notes: null,
        reviewed_by: null,
        reviewed_at: null,
        updated_at: nowIso,
      }));

      const persisted = await replaceAdminJdExtractedSkills(
        jd.id,
        'processed',
        cleanedText,
        extractionInputs,
      );
      if (!persisted.updated) {
        return { status: 404 as const, created: [] };
      }

      // Re-resolve the JD in store after await so a concurrent state change cannot
      // attach extracted skills to a removed JD record.
      const currentJd = store.jobDescriptions.find((j) => j.id === jdId);
      if (!currentJd) {
        return { status: 404 as const, created: [] };
      }

      for (const row of persisted.inserted) {
        bumpStoreSeq(row.id);
      }
      store.extractedSkills = store.extractedSkills.filter((e) => e.job_description_id !== jdId);
      store.extractedSkills.push(...persisted.inserted);
      currentJd.processing_status = 'processed';
      currentJd.cleaned_text = cleanedText;
      return { status: 200 as const, created: persisted.inserted.map(serializeExtracted) };
    });

    if (result.status === 404) {
      res.status(404).json({ detail: 'Job description not found.' });
      return;
    }
    res.json(result.created);
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/job-descriptions/:jdId', async (req, res, next) => {
  try {
    const jdId = parsePositiveIntId(req.params.jdId);
    if (jdId === null) {
      res.status(400).json({ detail: 'Invalid job description ID.' });
      return;
    }
    const deleted = await withJdLock(jdId, async () => {
      const ok = await deleteAdminJobDescription(jdId);
      if (!ok) return false;
      store.jobDescriptions = store.jobDescriptions.filter((j) => j.id !== jdId);
      store.extractedSkills = store.extractedSkills.filter((e) => e.job_description_id !== jdId);
      return true;
    });
    if (!deleted) {
      res.status(404).json({ detail: 'Job description not found.' });
      return;
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// ===== Extracted Skills Review =====
function serializeExtracted(e: (typeof store.extractedSkills)[number]) {
  const jd = store.jobDescriptions.find((j) => j.id === e.job_description_id);
  const skill = e.skill_id ? store.skills.find((s) => s.id === e.skill_id) : undefined;
  const cat = skill ? store.categories.find((c) => c.id === skill.category_id) : undefined;
  return {
    id: e.id,
    job_description_id: e.job_description_id,
    job_title: jd?.job_title ?? 'QA Engineer',
    company: jd?.company ?? '',
    published_or_collected_date: jd?.published_or_collected_date ?? '',
    skill_id: e.skill_id,
    skill_name: skill?.name ?? null,
    category_name: cat?.name ?? null,
    raw_term: e.raw_term,
    matched_method: e.matched_method,
    confidence_score: e.confidence_score,
    emphasis_label: e.emphasis_label,
    emphasis_score: e.emphasis_score,
    source_excerpt: e.source_excerpt,
    review_status: e.review_status,
    review_notes: e.review_notes,
    reviewed_at: e.reviewed_at,
  };
}

adminRouter.get('/extracted-skills', (req, res) => {
  const statusFilter = req.query.review_status ? String(req.query.review_status) : '';
  const rows = store.extractedSkills
    .filter((e) => !statusFilter || statusFilter === 'all' || e.review_status === statusFilter)
    .map(serializeExtracted);
  res.json(rows);
});

adminRouter.patch('/extracted-skills/:extId/review', async (req: AuthRequest, res, next) => {
  try {
    const extId = parsePositiveIntId(req.params.extId);
    if (extId === null) {
      res.status(400).json({ detail: 'Invalid extracted skill ID.' });
      return;
    }
    const ext = store.extractedSkills.find((e) => e.id === extId);
    if (!ext) {
      res.status(404).json({ detail: 'Extracted skill record not found.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const status = req.body?.review_status;
    const nextStatus = ['pending_review', 'approved', 'corrected', 'rejected'].includes(status)
      ? status
      : ext.review_status;
    let nextSkillId: number | null = ext.skill_id;
    if (req.body?.skill_id !== undefined) {
      if (req.body.skill_id === null) {
        nextSkillId = null;
      } else {
        const parsedSkillId = parsePositiveIntId(req.body.skill_id);
        if (parsedSkillId === null) {
          res.status(400).json({ detail: 'Invalid skill_id.' });
          return;
        }
        nextSkillId = parsedSkillId;
      }
    }
    const nextEmphasisLabel =
      typeof req.body?.emphasis_label === 'string' ? req.body.emphasis_label : ext.emphasis_label;
    const nextEmphasisScore =
      typeof req.body?.emphasis_label === 'string'
        ? nextEmphasisLabel === 'required'
          ? 1.0
          : nextEmphasisLabel === 'preferred'
            ? 0.6
            : 0.75
        : ext.emphasis_score;
    const nextReviewNotes =
      typeof req.body?.review_notes === 'string' ? req.body.review_notes : ext.review_notes;

    const targetSkillForSyn =
      status === 'corrected' && req.body?.add_synonym && nextSkillId
        ? store.skills.find((s) => s.id === nextSkillId) ?? null
        : null;
    const newSynData = targetSkillForSyn
      ? {
          skill_id: targetSkillForSyn.id,
          career_role_id: targetSkillForSyn.career_role_id,
          synonym: ext.raw_term,
          normalized_synonym: ext.raw_term.toLowerCase(),
          source: 'admin_correction',
        }
      : null;

    const { updated, synonymId } = await persistAdminExtractedSkillReview(
      {
        id: ext.id,
        skill_id: nextSkillId,
        emphasis_label: nextEmphasisLabel,
        emphasis_score: nextEmphasisScore,
        review_status: nextStatus,
        review_notes: nextReviewNotes,
        reviewed_by: req.user!.id,
        reviewed_at: nowIso,
        updated_at: nowIso,
      },
      newSynData,
    );

    if (!updated) {
      res.status(404).json({ detail: 'Extracted skill record not found.' });
      return;
    }

    ext.review_status = nextStatus;
    ext.skill_id = nextSkillId;
    ext.emphasis_label = nextEmphasisLabel;
    ext.emphasis_score = nextEmphasisScore;
    ext.review_notes = nextReviewNotes;
    ext.reviewed_by = req.user!.id;
    ext.reviewed_at = nowIso;
    ext.updated_at = nowIso;

    if (newSynData && synonymId !== null) {
      bumpStoreSeq(synonymId);
      store.synonyms.push({ id: synonymId, ...newSynData });
    }
    res.json(serializeExtracted(ext));
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/extracted-skills/bulk-approve', async (req: AuthRequest, res, next) => {
  try {
    const rawIds = req.body?.extracted_ids;
    if (!Array.isArray(rawIds)) {
      res.status(400).json({ detail: 'extracted_ids must be an array of positive integers.' });
      return;
    }
    const validIds: number[] = [];
    const seen = new Set<number>();
    for (const item of rawIds) {
      const parsed = parsePositiveIntId(item);
      if (parsed === null) {
        res.status(400).json({ detail: 'All extracted_ids must be positive integers.' });
        return;
      }
      if (!seen.has(parsed)) {
        seen.add(parsed);
        validIds.push(parsed);
      }
    }
    const nowIso = new Date().toISOString();
    const approvedIds = await persistAdminExtractedSkillsBulkApprove(validIds, req.user!.id, nowIso);
    const approvedSet = new Set(approvedIds);
    for (const e of store.extractedSkills) {
      if (approvedSet.has(e.id)) {
        e.review_status = 'approved';
        e.reviewed_by = req.user!.id;
        e.reviewed_at = nowIso;
        e.updated_at = nowIso;
      }
    }
    res.json({ approved_count: approvedIds.length });
  } catch (err) {
    next(err);
  }
});

// ===== Weights =====
function serializeWeight(w: (typeof store.weights)[number]) {
  const skill = store.skills.find((s) => s.id === w.skill_id);
  const cat = skill ? store.categories.find((c) => c.id === skill.category_id) : undefined;
  return {
    ...w,
    skill_name: skill?.name ?? '',
    category_name: cat?.name ?? '',
    skill_type: skill?.skill_type ?? 'technical',
  };
}

adminRouter.get('/weights', (req, res) => {
  let roleId = store.getActiveQaRole().id;
  if (req.query.career_role_id !== undefined && req.query.career_role_id !== '') {
    const parsed = parsePositiveIntId(req.query.career_role_id);
    if (parsed === null) {
      res.status(400).json({ detail: 'Invalid career_role_id.' });
      return;
    }
    roleId = parsed;
  }
  const rows = store.weights
    .filter((w) => w.career_role_id === roleId)
    .sort((a, b) => b.normalized_weight - a.normalized_weight)
    .map(serializeWeight);
  res.json(rows);
});

adminRouter.post('/weights/recalculate', async (req: AuthRequest, res, next) => {
  try {
    let roleId = store.getActiveQaRole().id;
    if (req.query.career_role_id !== undefined && req.query.career_role_id !== '') {
      const parsed = parsePositiveIntId(req.query.career_role_id);
      if (parsed === null) {
        res.status(400).json({ detail: 'Invalid career_role_id.' });
        return;
      }
      roleId = parsed;
    }
    const autoApprove = String(req.query.auto_approve) === 'true';
    const approverId = autoApprove ? req.user!.id : null;
    const referenceDateIso = '2026-12-01';
    const nowIso = new Date().toISOString();

    const persistedRows = await recalculateAndPersistAdminRoleWeights({
      careerRoleId: roleId,
      autoApprove,
      approverId,
      referenceDateIso,
      methodologyNote: METHODOLOGY_NOTE,
      nowIso,
    });

    for (const row of persistedRows) {
      bumpStoreSeq(row.id);
      const existingById = store.weights.find((w) => w.id === row.id);
      if (existingById) {
        Object.assign(existingById, row);
        continue;
      }
      const existingByPair = store.weights.find(
        (w) => w.career_role_id === row.career_role_id && w.skill_id === row.skill_id,
      );
      if (existingByPair) {
        Object.assign(existingByPair, row);
      } else {
        store.weights.push(row);
      }
    }

    res.json(
      [...persistedRows]
        .sort((a, b) => b.normalized_weight - a.normalized_weight)
        .map(serializeWeight),
    );
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/weights/approve-all', async (req: AuthRequest, res, next) => {
  try {
    let roleId = store.getActiveQaRole().id;
    if (req.query.career_role_id !== undefined && req.query.career_role_id !== '') {
      const parsed = parsePositiveIntId(req.query.career_role_id);
      if (parsed === null) {
        res.status(400).json({ detail: 'Invalid career_role_id.' });
        return;
      }
      roleId = parsed;
    }
    const nowIso = new Date().toISOString();
    const approvedIds = await persistAdminRoleWeightsApproval(roleId, req.user!.id, nowIso);
    if (approvedIds.length === 0) {
      res.status(404).json({ detail: 'No skill weights found for this career role.' });
      return;
    }
    const approvedSet = new Set(approvedIds);
    for (const w of store.weights) {
      if (approvedSet.has(w.id)) {
        w.review_status = 'approved';
        w.approved_by = req.user!.id;
        w.approved_at = nowIso;
      }
    }
    res.json({ ok: true, approved_count: approvedIds.length });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/weights/:weightId', async (req: AuthRequest, res, next) => {
  try {
    const weightId = parsePositiveIntId(req.params.weightId);
    if (weightId === null) {
      res.status(400).json({ detail: 'Invalid weight ID.' });
      return;
    }
    const w = store.weights.find((item) => item.id === weightId);
    if (!w) {
      res.status(404).json({ detail: 'Weight record not found.' });
      return;
    }
    const hasFreq = typeof req.body?.frequency_norm === 'number' && Number.isFinite(req.body.frequency_norm);
    const hasRecency = typeof req.body?.recency_norm === 'number' && Number.isFinite(req.body.recency_norm);
    const hasEmphasis = typeof req.body?.emphasis_norm === 'number' && Number.isFinite(req.body.emphasis_norm);
    const nextStatus = ['pending_review', 'approved', 'overridden'].includes(req.body?.review_status)
      ? (req.body.review_status as 'pending_review' | 'approved' | 'overridden')
      : undefined;
    const nowIso = new Date().toISOString();

    if (req.body?.recalculate_normalized) {
      const result = await persistAdminWeightUpdateAndRenormalize({
        id: w.id,
        frequency_norm: hasFreq ? req.body.frequency_norm : undefined,
        recency_norm: hasRecency ? req.body.recency_norm : undefined,
        emphasis_norm: hasEmphasis ? req.body.emphasis_norm : undefined,
        review_status: nextStatus,
        approver_id: req.user!.id,
        approved_at: nowIso,
      });
      if (!result.updated || !result.updatedWeight) {
        res.status(404).json({ detail: 'Weight record not found.' });
        return;
      }
      for (const row of result.roleWeights) {
        bumpStoreSeq(row.id);
        const target = store.weights.find((item) => item.id === row.id);
        if (target) {
          Object.assign(target, row);
        } else {
          const byPair = store.weights.find(
            (item) =>
              item.career_role_id === row.career_role_id && item.skill_id === row.skill_id,
          );
          if (byPair) {
            Object.assign(byPair, row);
          } else {
            store.weights.push(row);
          }
        }
      }
      res.json(serializeWeight(result.updatedWeight));
      return;
    }

    const nextFreq = hasFreq ? req.body.frequency_norm : w.frequency_norm;
    const nextRecency = hasRecency ? req.body.recency_norm : w.recency_norm;
    const nextEmphasis = hasEmphasis ? req.body.emphasis_norm : w.emphasis_norm;
    const nextCalculated = round2(0.5 * nextFreq + 0.3 * nextRecency + 0.2 * nextEmphasis);
    const resolvedStatus = nextStatus ?? w.review_status;
    const approving = nextStatus === 'approved' || nextStatus === 'overridden';
    const nextApprovedBy = approving ? req.user!.id : w.approved_by;
    const nextApprovedAt = approving ? nowIso : w.approved_at;

    const updated = await persistAdminWeightUpdate({
      id: w.id,
      frequency_norm: nextFreq,
      recency_norm: nextRecency,
      emphasis_norm: nextEmphasis,
      calculated_weight: nextCalculated,
      normalized_weight: w.normalized_weight,
      review_status: resolvedStatus,
      approved_by: nextApprovedBy,
      approved_at: nextApprovedAt,
    });
    if (!updated) {
      res.status(404).json({ detail: 'Weight record not found.' });
      return;
    }
    w.frequency_norm = nextFreq;
    w.recency_norm = nextRecency;
    w.emphasis_norm = nextEmphasis;
    w.calculated_weight = nextCalculated;
    w.review_status = resolvedStatus;
    w.approved_by = nextApprovedBy;
    w.approved_at = nextApprovedAt;
    res.json(serializeWeight(w));
  } catch (err) {
    next(err);
  }
});

// ===== Questions =====
function serializeAdminQuestion(q: (typeof store.questions)[number]) {
  const cat = store.categories.find((c) => c.id === q.category_id);
  const skill = store.skills.find((s) => s.id === q.skill_id);
  const opts = store.options
    .filter((o) => o.question_id === q.id)
    .sort((a, b) => a.display_order - b.display_order);
  const correctCount = opts.filter((o) => o.is_correct).length;
  const checks: string[] = [];
  if (opts.length >= 2) checks.push('At least 2 options');
  if (correctCount === 1) checks.push('Exactly 1 correct answer');
  if (q.explanation) checks.push('Has explanation');
  return {
    ...q,
    category_name: cat?.name ?? '',
    skill_name: skill?.name ?? '',
    options: opts,
    validation_checks: checks,
  };
}

adminRouter.get('/questions', (_req, res) => {
  res.json(store.questions.map(serializeAdminQuestion));
});

adminRouter.post('/questions', async (req: AuthRequest, res, next) => {
  try {
    const body = req.body ?? {};
    const questionData = {
      career_role_id: Number(body.career_role_id) || store.getActiveQaRole().id,
      category_id: Number(body.category_id) || store.categories[0]?.id,
      skill_id: Number(body.skill_id) || store.skills[0]?.id,
      question_type: (body.question_type === 'scenario_based' ? 'scenario_based' : 'objective') as
        | 'objective'
        | 'scenario_based',
      competency_level: (['basic', 'intermediate', 'advanced'].includes(body.competency_level)
        ? body.competency_level
        : 'intermediate') as 'basic' | 'intermediate' | 'advanced',
      scenario_text: body.scenario_text ?? null,
      question_text: String(body.question_text ?? '').trim(),
      explanation: body.explanation ?? null,
      points: Number(body.points) || 1,
      display_order: store.questions.length + 1,
      is_active: body.is_active !== false,
      created_by: req.user!.id,
      updated_at: new Date().toISOString(),
    };
    const rawOpts = Array.isArray(body.options) ? body.options : [];
    const optionInputs = rawOpts.map((o: any, idx: number) => ({
      option_label: o.option_label ?? String.fromCharCode(65 + idx),
      option_text: String(o.option_text ?? ''),
      is_correct: Boolean(o.is_correct),
      display_order: idx + 1,
    }));

    const { questionId, options } = await persistAdminQuestionCreate(questionData, optionInputs);
    bumpStoreSeq(questionId);
    const question = { id: questionId, ...questionData };
    store.questions.push(question);
    for (const opt of options) {
      bumpStoreSeq(opt.id);
      store.options.push(opt);
    }
    res.status(201).json(serializeAdminQuestion(question));
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/questions/:questionId', async (req, res, next) => {
  try {
    const questionId = parsePositiveIntId(req.params.questionId);
    if (questionId === null) {
      res.status(400).json({ detail: 'Invalid question ID.' });
      return;
    }
    const q = store.questions.find((item) => item.id === questionId);
    if (!q) {
      res.status(404).json({ detail: 'Question not found.' });
      return;
    }
    const body = req.body ?? {};
    let nextCategoryId = q.category_id;
    if (body.category_id !== undefined) {
      const parsedCat = parsePositiveIntId(body.category_id);
      if (parsedCat === null) {
        res.status(400).json({ detail: 'Invalid category_id.' });
        return;
      }
      nextCategoryId = parsedCat;
    }
    let nextSkillId = q.skill_id;
    if (body.skill_id !== undefined) {
      const parsedSkill = parsePositiveIntId(body.skill_id);
      if (parsedSkill === null) {
        res.status(400).json({ detail: 'Invalid skill_id.' });
        return;
      }
      nextSkillId = parsedSkill;
    }
    const nextQuestion = {
      id: q.id,
      category_id: nextCategoryId,
      skill_id: nextSkillId,
      question_type:
        body.question_type === 'objective' || body.question_type === 'scenario_based'
          ? (body.question_type as 'objective' | 'scenario_based')
          : q.question_type,
      competency_level: ['basic', 'intermediate', 'advanced'].includes(body.competency_level)
        ? (body.competency_level as 'basic' | 'intermediate' | 'advanced')
        : q.competency_level,
      scenario_text: body.scenario_text !== undefined ? body.scenario_text : q.scenario_text,
      question_text:
        typeof body.question_text === 'string' && body.question_text.trim()
          ? body.question_text.trim()
          : q.question_text,
      explanation: body.explanation !== undefined ? body.explanation : q.explanation,
      is_active: typeof body.is_active === 'boolean' ? body.is_active : q.is_active,
      updated_at: new Date().toISOString(),
    };
    const newOptionInputs = Array.isArray(body.options)
      ? body.options.map((o: any, idx: number) => {
          const parsedOptId = parsePositiveIntId(o?.id);
          return {
            ...(parsedOptId !== null ? { id: parsedOptId } : {}),
            option_label: o.option_label ?? String.fromCharCode(65 + idx),
            option_text: String(o.option_text ?? ''),
            is_correct: Boolean(o.is_correct),
            display_order: idx + 1,
          };
        })
      : undefined;

    const result = await persistAdminQuestionUpdate(nextQuestion, newOptionInputs);
    if (!result.updated) {
      res.status(404).json({ detail: 'Question not found.' });
      return;
    }

    q.category_id = nextQuestion.category_id;
    q.skill_id = nextQuestion.skill_id;
    q.question_type = nextQuestion.question_type;
    q.competency_level = nextQuestion.competency_level;
    q.scenario_text = nextQuestion.scenario_text;
    q.question_text = nextQuestion.question_text;
    q.explanation = nextQuestion.explanation;
    q.is_active = nextQuestion.is_active;
    q.updated_at = nextQuestion.updated_at;

    if (result.options !== null) {
      store.options = store.options.filter((o) => o.question_id !== q.id);
      for (const opt of result.options) {
        bumpStoreSeq(opt.id);
        store.options.push(opt);
      }
    }
    res.json(serializeAdminQuestion(q));
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/questions/:questionId', async (req, res, next) => {
  try {
    const qId = parsePositiveIntId(req.params.questionId);
    if (qId === null) {
      res.status(400).json({ detail: 'Invalid question ID.' });
      return;
    }
    const q = store.questions.find((item) => item.id === qId);
    if (!q) {
      res.status(404).json({ detail: 'Question not found.' });
      return;
    }
    const nextIsActive = !q.is_active;
    const updatedAt = new Date().toISOString();
    const updated = await persistAdminQuestionActiveStatus(q.id, nextIsActive, updatedAt);
    if (!updated) {
      res.status(404).json({ detail: 'Question not found.' });
      return;
    }
    q.is_active = nextIsActive;
    q.updated_at = updatedAt;
    res.json({ message: q.is_active ? 'Question restored.' : 'Question archived.' });
  } catch (err) {
    next(err);
  }
});

// ===== Resources =====
adminRouter.get('/resources', (_req, res) => {
  res.json(store.resources.map((r) => store.serializeResource(r)));
});

adminRouter.post('/resources', async (req: AuthRequest, res, next) => {
  try {
    const body = req.body ?? {};
    if (!isValidHttpUrl(body.external_url)) {
      res.status(422).json({ detail: 'A valid http(s) external resource URL is required.' });
      return;
    }
    const skillId = Number(body.skill_id) || store.skills[0]?.id;
    const skill = store.skills.find((s) => s.id === skillId);
    const resourceData = {
      skill_id: skillId,
      category_id: skill?.category_id ?? null,
      title: String(body.title ?? '').trim(),
      provider: String(body.provider ?? '').trim(),
      resource_type: String(body.resource_type ?? 'tutorial'),
      external_url: String(body.external_url).trim(),
      difficulty_level: String(body.difficulty_level ?? 'beginner'),
      estimated_duration: body.estimated_duration ?? null,
      description: body.description ?? null,
      availability_status: String(body.availability_status ?? 'available'),
      created_by: req.user!.id,
    };
    const resourceId = await persistAdminResourceCreate(resourceData);
    bumpStoreSeq(resourceId);
    const rec = { id: resourceId, ...resourceData };
    store.resources.push(rec);
    res.status(201).json(store.serializeResource(rec));
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/resources/:resourceId', async (req, res, next) => {
  try {
    const resourceId = parsePositiveIntId(req.params.resourceId);
    if (resourceId === null) {
      res.status(400).json({ detail: 'Invalid resource ID.' });
      return;
    }
    const r = store.resources.find((item) => item.id === resourceId);
    if (!r) {
      res.status(404).json({ detail: 'Resource not found.' });
      return;
    }
    const body = req.body ?? {};
    let nextExternalUrl = r.external_url;
    if (body.external_url !== undefined) {
      if (!isValidHttpUrl(body.external_url)) {
        res.status(422).json({ detail: 'A valid http(s) external resource URL is required.' });
        return;
      }
      nextExternalUrl = String(body.external_url).trim();
    }
    let nextSkillId = r.skill_id;
    if (body.skill_id !== undefined) {
      const parsedSkillId = parsePositiveIntId(body.skill_id);
      if (parsedSkillId === null) {
        res.status(400).json({ detail: 'Invalid skill_id.' });
        return;
      }
      nextSkillId = parsedSkillId;
    }
    const nextCategoryId = body.skill_id !== undefined
      ? store.skills.find((s) => s.id === nextSkillId)?.category_id ?? r.category_id
      : r.category_id;
    const nextResource = {
      id: r.id,
      skill_id: nextSkillId,
      category_id: nextCategoryId,
      title: body.title !== undefined ? String(body.title).trim() : r.title,
      provider: body.provider !== undefined ? String(body.provider).trim() : r.provider,
      resource_type: body.resource_type !== undefined ? String(body.resource_type) : r.resource_type,
      external_url: nextExternalUrl,
      difficulty_level:
        body.difficulty_level !== undefined ? String(body.difficulty_level) : r.difficulty_level,
      estimated_duration:
        body.estimated_duration !== undefined ? body.estimated_duration : r.estimated_duration,
      description: body.description !== undefined ? body.description : r.description,
      availability_status:
        body.availability_status !== undefined
          ? String(body.availability_status)
          : r.availability_status,
    };

    const updated = await persistAdminResourceUpdate(nextResource);
    if (!updated) {
      res.status(404).json({ detail: 'Resource not found.' });
      return;
    }
    Object.assign(r, nextResource);
    res.json(store.serializeResource(r));
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/resources/:resourceId', async (req, res, next) => {
  try {
    const id = parsePositiveIntId(req.params.resourceId);
    if (id === null) {
      res.status(400).json({ detail: 'Invalid resource ID.' });
      return;
    }
    const deleted = await deleteAdminResource(id);
    if (!deleted) {
      res.status(404).json({ detail: 'Resource not found.' });
      return;
    }
    store.resources = store.resources.filter((r) => r.id !== id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
