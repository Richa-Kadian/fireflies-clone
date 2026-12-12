# Deployment Guide — Fireflies.ai Clone

## Target Architecture
- **Frontend:** Next.js 16 on **Vercel** (`frontend/vercel.json`)
- **Backend:** FastAPI + SQLite on **Render** (`render.yaml`) with a persistent disk mounted at `/var/data`

---

## 1. Backend Deployment (Render)

`render.yaml` is pre-configured at the repository root:
- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Persistent Disk:** `mountPath: /var/data`, `sizeGB: 1`
- **Environment Variables:**
  - `DATABASE_URL=sqlite:////var/data/fireflies.db` (prevents data loss across container restarts)
  - `ALLOWED_ORIGINS=https://<your-vercel-domain>.vercel.app`
  - `ENABLE_DEMO_RESET=false` (keeps `POST /api/admin/reset-demo` disabled in production)

### Platform Notes & Limitations
- Render's persistent disk requires a paid starter web service plan (free tier web services use ephemeral filesystems and spin down after inactivity).
- If deploying on Railway instead of Render, attach a persistent volume at `/var/data` and set the same `DATABASE_URL` and `ALLOWED_ORIGINS` variables.

---

## 2. Frontend Deployment (Vercel)

- **Root Directory:** `frontend`
- **Framework Preset:** Next.js (`frontend/vercel.json`)
- **Environment Variables:**
  - `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com` (must use HTTPS to avoid mixed-content errors)

---

## 3. Manual Steps Required Before Submission
1. Create a public GitHub repository and push this codebase.
2. Connect the repo to Render (using `render.yaml`) and note the deployed HTTPS backend URL.
3. Connect the repo to Vercel (Root Directory: `frontend`), set `NEXT_PUBLIC_API_URL` to the Render HTTPS URL, and deploy.
4. Set `ALLOWED_ORIGINS` on Render to your exact Vercel production URL and redeploy/restart the backend.
5. Verify `/api/health` returns `200 OK` and test creating/editing/deleting a meeting on the live Vercel URL.
