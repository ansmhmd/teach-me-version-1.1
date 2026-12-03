# Deploy Guide — Teach Me Platform

## Prerequisites
- GitHub account (connected to `adelmerabti/techme`)
- Supabase project (credentials ready)
- Vercel account (free at vercel.com)
- Render account (free at render.com)

---

## 1. Supabase — Apply Migrations

### Option A: Supabase CLI (if you have a local linked project)
```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```

### Option B: SQL Editor (easier)
1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) → your project → **SQL Editor**
2. Open each migration file in order and run:
   - `supabase/migrations/001_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_seed.sql`
   - `supabase/migrations/004_resources.sql`
   - `supabase/migrations/005_schema_enrichment.sql`
   - `supabase/migrations/006_rls_policies_v2.sql`
   - `supabase/migrations/007_seed_update.sql`

---

## 2. Vercel — Frontend

1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import `adelmerabti/techme`
3. **Root Directory**: `apps/web`
4. **Framework Preset**: Vite (auto-detected from `vercel.json`)
5. **Environment Variables** (set these):

| Name | Value |
|------|-------|
| `VITE_DEMO_MODE` | `false` |
| `VITE_SUPABASE_URL` | `https://your-project.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `your-anon-key` |
| `VITE_API_URL` | `https://your-render-app.onrender.com/api/v1` |

6. Click **Deploy**

### Vercel + GitHub Actions (optional)
After manual deploy, get your:
- `VERCEL_TOKEN` — from [vercel.com/account/tokens](https://vercel.com/account/tokens)
- `VERCEL_ORG_ID` — from Vercel project settings
- `VERCEL_PROJECT_ID` — from Vercel project settings

Add these as **GitHub Secrets** (`Settings → Secrets and variables → Actions`).

---

## 3. Render — Backend (NestJS API)

### Option A: Manual (recommended first time)
1. Go to [dashboard.render.com](https://dashboard.render.com) → **New +** → **Web Service**
2. Connect `adelmerabti/techme` repository
3. **Name**: `teachme-api`
4. **Root Directory**: `apps/api`
5. **Runtime**: `Node` (or `Docker` if using the Dockerfile)
6. **Build Command**: `npm ci && npm run build`
7. **Start Command**: `npm run start:prod`
8. **Environment Variables**:

| Name | Value |
|------|-------|
| `NODE_ENV` | `production` |
| `PORT` | `3001` |
| `SUPABASE_URL` | `https://your-project.supabase.co` |
| `SUPABASE_ANON_KEY` | `your-anon-key` |
| `CORS_ORIGIN` | `https://your-vercel-app.vercel.app` |

9. Select **Free** or **Starter** plan → **Create Web Service**

### Option B: Docker (alternative if Node build fails)
Render auto-detects the `Dockerfile` in `apps/api/`. Same steps but select **Docker** runtime.

### Render + GitHub Actions (optional)
After manual deploy, get your:
- `RENDER_API_KEY` — from [dashboard.render.com/api](https://dashboard.render.com/api)
- `RENDER_SERVICE_ID` — from your service page URL (e.g., `srv-xxxxx`)

Add as **GitHub Secrets** for auto-deploy on push.

---

## 4. Verify

1. **API health**: Visit `https://your-render-app.onrender.com/api/v1/tutors` — should return JSON
2. **Frontend**: Visit `https://your-vercel-app.vercel.app` — should show login screen
3. **Auth**: Try registering a new account — should redirect to dashboard
4. **Demo mode**: As long as `VITE_DEMO_MODE=false`, the app uses your real Supabase tables

---

## Environment Variables Summary

### apps/web (Vercel)
| Variable | Description |
|----------|-------------|
| `VITE_DEMO_MODE` | `false` for production |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key |
| `VITE_API_URL` | Render backend URL + `/api/v1` |

### apps/api (Render)
| Variable | Description |
|----------|-------------|
| `PORT` | `3001` (Render sets this) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_KEY` | Supabase service_role key (for admin operations) |
| `CORS_ORIGIN` | Vercel frontend URL |
