import fs from 'node:fs';
import path from 'node:path';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { type Auth, getAuth } from 'firebase-admin/auth';

function resolveFirebaseProjectId(): string | null {
  const fromEnv =
    process.env['FIREBASE_PROJECT_ID']?.trim() ||
    process.env['VITE_FIREBASE_PROJECT_ID']?.trim();
  if (fromEnv) return fromEnv;

  // Read JSON from disk instead of a bare `.json` ESM import, which crashes
  // Node.js ESM runtimes (e.g. Vercel) without import attributes.
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
        projectId?: string;
      };
      if (parsed.projectId?.trim()) {
        return parsed.projectId.trim();
      }
    }
  } catch {
    // Ignore missing/unreadable optional config so email/password auth keeps working.
  }

  return null;
}

let cachedAuth: Auth | null = null;

/**
 * Lazily initializes Firebase Admin Auth only when Google Sign-In is invoked.
 * Returns null if no project ID is configured so email/password authentication
 * never fails on external hosts like Vercel.
 */
export function getAdminAuth(): Auth | null {
  if (cachedAuth) return cachedAuth;
  try {
    const projectId = resolveFirebaseProjectId();
    if (!projectId && !getApps().length) {
      return null;
    }
    const adminApp = getApps().length
      ? getApp()
      : initializeApp({ projectId: projectId ?? undefined });
    cachedAuth = getAuth(adminApp);
    return cachedAuth;
  } catch (err) {
    console.error('[Firebase Admin] Lazy initialization failed:', err);
    return null;
  }
}
