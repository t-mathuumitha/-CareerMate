# Deploying CareerMate with Supabase & Vercel

CareerMate is configured to run seamlessly on **AI Studio Preview (Cloud SQL)** and on **Vercel + Supabase PostgreSQL** without code changes. Both database backends use the same Drizzle schema and server API routes.

---

## 1. Create a Supabase Project & Copy Connection Strings

1. Go to [supabase.com](https://supabase.com) and create a new PostgreSQL project (choose a region close to your users, e.g., `ap-southeast-1`).
2. Open **Project Settings → Database → Connect**.
3. Copy **two** PostgreSQL connection URIs (replace `[YOUR-PASSWORD]` with your database password):
   - **`DATABASE_URL`** — Use the **Transaction Pooler** URI (port `6543`, recommended for Vercel serverless functions).
     Example format:
     ```text
     postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres
     ```
   - **`DIRECT_URL`** — Use the **Session Pooler** or **Direct Connection** URI (port `5432`, used for running Drizzle schema pushes).
     Example format:
     ```text
     postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
     ```

> Keep database passwords private. Never commit `.env` files to GitHub.

---

## 2. Push the Database Schema to Supabase

From your local terminal (after cloning/pushing your repo to GitHub):

```bash
npm install
DIRECT_URL="postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres" npm run db:push
```

Or put `DATABASE_URL` and `DIRECT_URL` in a local `.env` file (which is ignored by `.gitignore`) and run:

```bash
npm run db:push
```

This creates all CareerMate tables (users, profiles, assessments, roadmaps, resumes, study notes, and AI mock interviews) in your Supabase `public` schema. On the very first API request, CareerMate automatically seeds default career roles, skills, assessment questions, curated resources, and sample accounts if the database is empty.

---

## 3. Deploy to Vercel

1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel will automatically detect `vercel.json`:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Serverless API Entry:** `api/index.ts` (handles `/api/*`)
4. In **Project Settings → Environment Variables**, add these **Production** (and Preview) variables:

| Variable | Required | Value |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Supabase Transaction Pooler URI (port `6543`) |
| `DIRECT_URL` | Recommended | Supabase Direct/Session URI (port `5432`) |
| `GEMINI_API_KEY` | Yes | Your Gemini API key for AI Resume Analyzer, Mock Interview & Quizzes |
| `CAREERMATE_TOKEN_SECRET` | Yes | Random 32+ byte hex secret (generate via `openssl rand -hex 32`) |
| `APP_URL` | Optional | Your deployed Vercel URL (e.g., `https://your-app.vercel.app`) |
| `DATABASE_SSL_CERT` | Optional | Supabase Root CA PEM certificate if you want strict CA pinning |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | Optional | Set to `true` when providing `DATABASE_SSL_CERT` |

5. Click **Deploy**.

---

## 4. Verify After Deployment

- Visit `https://<your-vercel-domain>/api/v1/health` to confirm the serverless API responds cleanly.
- Open the app, sign in or register an account, and confirm data persists in your Supabase **Table Editor**.

---

## Notes & Limits

- **Resume uploads on Vercel:** CareerMate stores uploaded PDF/DOCX files directly inside PostgreSQL (no local disk writes, so serverless deployments work reliably). Note that Vercel Serverless Functions enforce a **4.5 MB** maximum request body size on HTTP uploads.
- **Serverless timeouts:** `vercel.json` sets `maxDuration: 60` on `api/index.ts` so AI Resume Analysis and AI Mock Interview evaluations have ample time to complete.
- **Pool sizing:** The database pool automatically caps itself to `5` connections per serverless instance when `VERCEL` is set to protect Supabase's pooler limits.
- **Existing AI Studio preview:** Leaving `DATABASE_URL` unset keeps the app connected to its existing AI Studio Cloud SQL variables (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`).
