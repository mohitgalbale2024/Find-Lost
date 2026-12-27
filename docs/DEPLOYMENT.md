# Find Lost AI — Deployment Guide

Production topology:

```
Browser ──HTTPS──▶ Vercel (React SPA / Vite)
                     │  VITE_API_URL → absolute backend URL
                     ▼
              Render Web Service — Express backend (PORT injected by Render)
                     │  AI_SERVICE_URL + X-Internal-Token
                     ▼
              Render Web Service — FastAPI AI service ($PORT)
                     │
                     ├─▶ MongoDB Atlas (data + Vector Search)
                     ├─▶ Cloudinary (image storage, called by the backend)
                     └─▶ Google Gemini (text/vision attribute extraction)
```

Three independently deployed services. The backend is the only service that
talks to MongoDB, Cloudinary and the AI service; the frontend talks only to the
backend. The AI service is never exposed to the browser.

---

## 1. Frontend → Vercel

Create a Vercel project pointing at this repository.

| Setting | Value |
| --- | --- |
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Install Command | `npm ci` |
| Build Command | `npm run build` (runs `tsc --noEmit && vite build`) |
| Output Directory | `dist` |
| Node Version | 20.x |

`frontend/vercel.json` already declares the framework, build command, output
directory and the SPA rewrite, so the dashboard defaults are fine.

### Environment variables

| Name | Value |
| --- | --- |
| `VITE_API_URL` | `https://<your-backend>.onrender.com/api` |

> `VITE_API_URL` is inlined at **build time**. It must be an absolute URL — the
> relative default `/api` only works behind the local Vite/nginx proxy and will
> 404 on Vercel. Changing it requires a redeploy.

### SPA routing

`frontend/vercel.json` rewrites all unmatched paths to `/index.html` so React
Router deep links (`/dashboard`, `/items/:id`, …) do not 404. Hashed assets
under `/assets/*` are served from the filesystem before the rewrite applies.

---

## 2. Backend → Render (Express)

Either deploy as a native Node service or as a Docker service.

### Native Node

| Setting | Value |
| --- | --- |
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm ci` |
| Start Command | `npm start` (`node src/server.js`) |
| Health Check Path | `/api/health` |

### Docker

Root Directory `backend`, environment Docker; Render builds
`backend/Dockerfile`. The server binds to `process.env.PORT`, so it honours
Render's injected port.

### Environment variables

| Name | Notes |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | Injected by Render — do not set manually |
| `MONGODB_URI` | Atlas connection string, includes the database name |
| `JWT_SECRET` | Long random secret (required in production) |
| `JWT_EXPIRES_IN` | e.g. `7d` |
| `CLIENT_ORIGINS` | Comma-separated allowed browser origins, e.g. `https://find-lost.vercel.app` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary |
| `CLOUDINARY_API_KEY` | Cloudinary |
| `CLOUDINARY_API_SECRET` | Cloudinary |
| `CLOUDINARY_FOLDER` | e.g. `find-lost-ai` |
| `MAX_IMAGE_SIZE_MB` | e.g. `5` |
| `AI_SERVICE_URL` | Public URL of the Render AI service, e.g. `https://find-lost-ai.onrender.com` |
| `AI_SERVICE_TOKEN` | Shared secret — must equal the AI service's `INTERNAL_TOKEN` |
| `AI_REQUEST_TIMEOUT_MS` | e.g. `30000` |
| `ATLAS_TEXT_INDEX` | Real Atlas index name (see §4) |
| `ATLAS_IMAGE_INDEX` | Real Atlas index name (see §4) |
| `VECTOR_DIM_TEXT` | `384` |
| `VECTOR_DIM_IMAGE` | `512` |
| `VECTOR_NUM_CANDIDATES` | e.g. `200` |
| `MATCH_W_TEXT` | `0.60` |
| `MATCH_W_IMAGE` | `0.40` |

---

## 3. AI service → Render (FastAPI)

| Setting | Value |
| --- | --- |
| Root Directory | `ai-service` |
| Environment | Docker (`ai-service/Dockerfile`) |
| Start Command | Uses the Dockerfile `CMD` — binds to `$PORT` (8000 fallback) |
| Health Check Path | `/health` |

### Environment variables

| Name | Notes |
| --- | --- |
| `PORT` | Injected by Render — the Dockerfile `CMD` reads it |
| `INTERNAL_TOKEN` | Must equal the backend's `AI_SERVICE_TOKEN` |
| `GOOGLE_API_KEY` | Gemini API key |
| `GEMINI_MODEL` | e.g. `gemini-2.5-flash` |
| `GEMINI_TIMEOUT_MS` | e.g. `20000` |
| `TEXT_MODEL_NAME` | `sentence-transformers/all-MiniLM-L6-v2` |
| `CLIP_MODEL_NAME` | `openai/clip-vit-base-patch32` |
| `TEXT_EMBEDDING_DIM` | `384` |
| `IMAGE_EMBEDDING_DIM` | `512` |
| `PRELOAD_MODELS` | `true` needs enough RAM (see below) |
| `WEIGHT_TEXT` | `0.60` |
| `WEIGHT_IMAGE` | `0.40` |
| `WEIGHT_ATTRIBUTE` | `0.30` |
| `MAX_IMAGE_BYTES` | e.g. `6291456` |

### Resource sizing

Loading torch + MiniLM + CLIP is memory-heavy. At startup the service preloads
both models when `PRELOAD_MODELS=true`, which exceeds a 512 MB instance. Use at
least **2 GB RAM (4 GB recommended)**, or set `PRELOAD_MODELS=false` to load
lazily on first request (still needs headroom at runtime).

Gemini keys beginning with `AQ.` have returned `403`; valid Google AI Studio
keys start with `AIza`. If Gemini is unavailable the service falls back to
deterministic heuristic extraction, so the app keeps working.

---

## 4. MongoDB Atlas + Vector Search

1. Ensure the cluster's **Network Access** allowlists the Render egress
   (Render egress IPs are dynamic — allowlist `0.0.0.0/0` for simplicity, or
   configure Render static outbound IPs).
2. `MONGODB_URI` must include the database that holds the `items` collection.
3. Set `ATLAS_TEXT_INDEX` / `ATLAS_IMAGE_INDEX` to the **actual** index names in
   your cluster. The live configuration uses the Atlas auto-embedding indexes
   `autoembed_index` (384-d, text) and `autoembed_index_1` (512-d, image) — set
   these explicitly, since the code fallback defaults differ from them.
4. Canonical index definitions are served by the AI service at
   `GET /vector-search/indexes`.
5. If Atlas Vector Search is unavailable the backend falls back to an in-memory
   cosine scan, so the app degrades gracefully instead of failing.

---

## 5. CORS

The backend allows browser requests only from the exact origins listed in
`CLIENT_ORIGINS`. Set it to the Vercel production domain. Vercel **preview**
deployments use generated URLs (e.g. `find-lost-git-branch-xxx.vercel.app`)
which will not match an exact allow-list — add them if preview testing is
needed.

---

## 6. Health checks & logging

| Service | Endpoint | Notes |
| --- | --- | --- |
| Backend | `GET /` | Minimal liveness JSON |
| Backend | `GET /api/health` | DB state + AI reachability + Cloudinary status |
| AI service | `GET /health` | Text/CLIP/Gemini readiness (unauthenticated) |

Both services log to stdout (backend uses morgan `combined` in production;
AI service uses `logging` at INFO), which Render captures.

---

## 7. Docker / Docker Compose (local parity only)

`docker-compose.yml` starts the full stack locally:

```bash
cp backend/.env.example backend/.env
cp ai-service/.env.example ai-service/.env
docker compose up --build
```

- Frontend on `http://localhost:8080` (nginx serves the SPA and proxies `/api`)
- Backend on `http://localhost:5000`
- AI service internal only (`http://ai-service:8000`)
- Optional local MongoDB: `docker compose --profile local-db up` (no Atlas
  Vector Search support)

Compose is for local development; Vercel and Render do not use it.

---

## 8. Production testing checklist

1. `npm run build` passes locally in `frontend/`.
2. Backend `GET /api/health` → `database: connected`, `aiService.reachable: true`, `cloudinary.configured: true`.
3. AI `GET /health` → `text_model_ready` and `clip_model_ready` are `true`.
4. Register → log in → `GET /auth/me` over HTTPS from the Vercel origin (confirms CORS).
5. Report an item with an image → confirm Cloudinary upload and AI embedding.
6. Run a match → confirm vector-search results (not the in-memory fallback) with non-zero scores.
7. Send a preflight `OPTIONS` from the Vercel origin → returns `Access-Control-Allow-Origin`.
8. Browser network tab shows no `localhost` URLs.
9. Re-check cold-start time after ~15 min idle (Render free instances sleep).
10. Render logs show `[db] MongoDB connected` and no `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`.
