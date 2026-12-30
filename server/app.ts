import express from 'express';
import { ensureDbHydrated } from './dbPersistence.ts';
import { publicAndStudentRouter } from './routes/student.ts';
import { adminRouter } from './routes/admin.ts';
import { resumeRouter } from './routes/resume.ts';
import { interviewRouter } from './routes/interview.ts';

/**
 * Creates the CareerMate Express API app without binding a listening port.
 * Shared by:
 *  - `server.ts` (AI Studio preview, local dev with Vite, and standalone Node hosting)
 *  - `api/index.ts` (Vercel serverless function entrypoint)
 */
export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

function getSafeDbUnavailableMessage(error: unknown): string {
  const codes = new Set<string>();
  const messages: string[] = [];
  let cursor: unknown = error;
  for (let depth = 0; depth < 5 && cursor && typeof cursor === 'object'; depth++) {
    const rec = cursor as { code?: unknown; message?: unknown; cause?: unknown };
    if (typeof rec.code === 'string') codes.add(rec.code);
    if (typeof rec.message === 'string') messages.push(rec.message);
    cursor = rec.cause;
  }
  const combined = messages.join(' ').toLowerCase();

  if (combined.includes('environment variables are missing')) {
    return 'Database connection is not configured. Set DATABASE_URL in Vercel Environment Variables and redeploy.';
  }
  if (codes.has('28P01') || combined.includes('password authentication failed')) {
    return 'Database password authentication failed. Update DATABASE_URL with the exact Supabase Transaction Pooler URI (username postgres.<project-ref> and URL-encoded password), then redeploy.';
  }
  if (codes.has('28000') || combined.includes('tenant or user not found')) {
    return 'Database user was not found. Use the exact Supabase Transaction Pooler URI (username format postgres.<project-ref>) in DATABASE_URL and redeploy.';
  }
  if (codes.has('42P01') || combined.includes('does not exist')) {
    return 'Database tables are missing. Run supabase/schema.sql in your Supabase SQL Editor and try again.';
  }
  if (
    codes.has('ENOTFOUND') ||
    codes.has('ECONNREFUSED') ||
    codes.has('ETIMEDOUT') ||
    codes.has('EHOSTUNREACH')
  ) {
    return 'Cannot reach the database host. Use the Supabase Transaction Pooler URI (port 6543) in DATABASE_URL and redeploy.';
  }
  if (combined.includes('self signed') || combined.includes('certificate')) {
    return 'Database TLS handshake failed. Check your DATABASE_URL SSL settings and redeploy.';
  }
  return 'Service temporarily unavailable. Check Vercel Function Logs for database details and try again.';
}

  // Lazily hydrate store from PostgreSQL (Supabase or Cloud SQL) on first API request
  app.use('/api/v1', async (req, res, next) => {
    if (req.path === '/health') {
      next();
      return;
    }
    try {
      await ensureDbHydrated();
      next();
    } catch (error) {
      console.error('[CareerMate Server] Database hydration failed:', error);
      res.status(503).json({ detail: getSafeDbUnavailableMessage(error) });
    }
  });

  // Mount API routes under /api/v1
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1/resume', resumeRouter);
  app.use('/api/v1/interviews', interviewRouter);
  app.use('/api/v1', publicAndStudentRouter);

  return app;
}

/**
 * Attaches the final sanitized error handler. Call this after mounting
 * any SPA static / Vite middleware so route errors return JSON cleanly.
 */
export function attachErrorHandler(app: express.Express): void {
  app.use(
    (
      err: Error & { statusCode?: unknown; publicMessage?: unknown },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error('[CareerMate Server Error]', err);
      const statusCode =
        typeof err.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 600
          ? err.statusCode
          : 500;
      const detail =
        statusCode < 500 && typeof err.publicMessage === 'string' && err.publicMessage.trim()
          ? err.publicMessage
          : 'Internal server error.';
      res.status(statusCode).json({ detail });
    },
  );
}
