import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const bundlePath = path.join(root, 'api/index.mjs');

if (!fs.existsSync(bundlePath)) {
  console.error('[verify-api-bundle] FAIL: api/index.mjs does not exist. Run npm run build:api.');
  process.exit(1);
}

const bundleStat = fs.statSync(bundlePath);
const sourceFiles = [
  'server/adminPersistence.ts',
  'server/dbPersistence.ts',
  'server/routes/admin.ts',
  'server/app.ts',
  'server/vercel.ts',
];

const errors = [];

for (const rel of sourceFiles) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) continue;
  const srcStat = fs.statSync(full);
  if (bundleStat.mtimeMs + 1000 < srcStat.mtimeMs) {
    errors.push(`api/index.mjs is older than ${rel} (bundle=${bundleStat.mtime.toISOString()}, source=${srcStat.mtime.toISOString()}).`);
  }
}

const bundle = fs.readFileSync(bundlePath, 'utf8');

if (/\bpersistAdminSnapshot\b/.test(bundle)) {
  errors.push('api/index.mjs still contains references to deprecated persistAdminSnapshot.');
}

const forbiddenAdminNotInArray = [
  'skillSynonyms',
  'jobDescriptions',
  'extractedSkills',
  'questions',
  'questionOptions',
  'learningResources',
];

for (const table of forbiddenAdminNotInArray) {
  const pattern = new RegExp(`notInArray\\s*\\(\\s*${table}\\b`);
  if (pattern.test(bundle)) {
    errors.push(`api/index.mjs contains forbidden notInArray deletion on ${table}.`);
  }
}

const requiredSymbols = [
  'persistAdminExtractedSkillReview',
  'replaceAdminJdExtractedSkills',
  'recalculateAndPersistAdminRoleWeights',
  'persistAdminWeightUpdateAndRenormalize',
  'persistAdminQuestionUpdate',
  'deleteAdminJobDescription',
  'deleteAdminResource',
  'deleteAdminSynonym',
];

for (const sym of requiredSymbols) {
  if (!bundle.includes(sym)) {
    errors.push(`api/index.mjs is missing expected Phase 1 helper symbol: ${sym}.`);
  }
}

if (errors.length > 0) {
  console.error('[verify-api-bundle] FAIL:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[verify-api-bundle] PASS: api/index.mjs (${bundleStat.size} bytes) matches current Phase 1 source with zero persistAdminSnapshot references and zero admin notInArray deletions.`,
);
