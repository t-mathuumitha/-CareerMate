import fs from 'node:fs';
import path from 'node:path';
import type { Auth } from 'firebase-admin/auth';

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
 * Lazily imports and initializes Firebase Admin Auth ONLY when Google Sign-In
 * is invoked. This keeps `firebase-admin` off the serverless cold-start path
 * so email/password login never crashes on Vercel or Node 20/22 runtimes.
 */
export async function getAdminAuth(): Promise<Auth | null> {
  if (cachedAuth) return cachedAuth;
  try {
    const projectId = resolveFirebaseProjectId();
    const [{ getApp, getApps, initializeApp }, { getAuth }] = await Promise.all([
      import('firebase-admin/app'),
      import('firebase-admin/auth'),
    ]);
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
