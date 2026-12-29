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
      res.status(503).json({ detail: 'Service temporarily unavailable. Please try again.' });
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
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error('[CareerMate Server Error]', err);
      res.status(500).json({ detail: 'Internal server error.' });
    },
  );
}
