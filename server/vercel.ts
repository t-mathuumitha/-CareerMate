import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import { attachErrorHandler, createApiApp } from './app.ts';

dotenv.config();

/**
 * Source entrypoint for the Vercel Serverless Function bundle (`api/index.mjs`).
 * Built by `npm run build:api` using esbuild so Node.js ESM on Vercel executes
 * pure JavaScript with zero `.ts` or bare `.json` import failures.
 */
let cachedApp: ReturnType<typeof createApiApp> | null = null;

function getApp() {
  if (!cachedApp) {
    const app = createApiApp();
    attachErrorHandler(app);
    cachedApp = app;
  }
  return cachedApp;
}

export default function handler(req: Request, res: Response) {
  try {
    return getApp()(req, res);
  } catch (err) {
    console.error('[CareerMate Vercel Handler Error]', err);
    if (!res.headersSent) {
      res.status(500).json({ detail: 'Server failed to initialize. Check Vercel Function Logs.' });
    }
  }
}
