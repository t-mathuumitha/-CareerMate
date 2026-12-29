import dotenv from 'dotenv';
import { attachErrorHandler, createApiApp } from './app.ts';

dotenv.config();

/**
 * Source entrypoint for the Vercel Serverless Function bundle (`api/index.mjs`).
 * Built by `npm run build:api` using esbuild so Node.js ESM on Vercel executes
 * pure JavaScript with zero `.ts` or bare `.json` import failures.
 */
const app = createApiApp();
attachErrorHandler(app);

export default app;
