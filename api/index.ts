import dotenv from 'dotenv';
import { attachErrorHandler, createApiApp } from '../server/app.ts';

dotenv.config();

/**
 * Vercel Serverless Function entrypoint for CareerMate API routes (`/api/*`).
 * Routed from `vercel.json`.
 */
const app = createApiApp();
attachErrorHandler(app);

export default app;
