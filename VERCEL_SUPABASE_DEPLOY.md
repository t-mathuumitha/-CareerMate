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

## 2. Create the Database Schema in Supabase

Choose either option below:

### Option A: Paste SQL directly in Supabase SQL Editor (Easiest)

1. Open your Supabase dashboard → **SQL Editor → New query**.
2. Open `supabase/schema.sql` from this repository, paste the entire file, and click **Run**.
3. It safely creates all **32 CareerMate tables**, foreign keys, indexes, and enables Row Level Security (RLS) on every public table so the public Supabase Data API cannot expose private student data.

### Option B: Push with Drizzle Kit from terminal

```bash
npm install
DIRECT_URL="postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres" npm run db:push
```

Or put `DATABASE_URL` and `DIRECT_URL` in a local `.env` file (ignored by `.gitignore`) and run `npm run db:push`.

Either way, on the very first API request, CareerMate automatically seeds default career roles, skills, assessment questions, curated resources, and sample accounts if `career_roles` is empty.

---

## 3. Deploy to Vercel

1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel will automatically detect `vercel.json`:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build` (builds `dist/` and bundles `api/index.mjs`)
   - **Output Directory:** `dist`
   - **Serverless API Entry:** `api/index.mjs` (handles `/api/*`)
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
- **Serverless timeouts:** `vercel.json` sets `maxDuration: 60` on `api/index.mjs` so AI Resume Analysis and AI Mock Interview evaluations have ample time to complete.
- **If Login shows a `500` or `503` on Vercel:** Push the updated `api/index.mjs` / `vercel.json` changes to GitHub, verify `DATABASE_URL`, `GEMINI_API_KEY`, and `CAREERMATE_TOKEN_SECRET` are set in Vercel **Environment Variables**, and trigger a **Redeploy** (env var changes only apply to new deployments). Check **Vercel → Deployments → Functions → Logs** if an error persists.
- **Pool sizing:** The database pool automatically caps itself to `5` connections per serverless instance when `VERCEL` is set to protect Supabase's pooler limits.
- **Existing AI Studio preview:** Leaving `DATABASE_URL` unset keeps the app connected to its existing AI Studio Cloud SQL variables (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`).
