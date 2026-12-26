# Find Lost AI — SmartCampus Item Recovery

An AI-powered lost-and-found platform for campuses. People report **lost** or
**found** items, and a hybrid AI matching engine (semantic text + CLIP image
embeddings + structured attributes, reranked by Google Gemini) surfaces the
most likely owner–finder pairs. Every statistic shown in the UI is a real
database aggregate — there is no mock or random data anywhere.

## Contents

- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Prerequisites](#prerequisites)
- [One-time setup](#one-time-setup)
- [Running locally](#running-locally)
- [Running with Docker](#running-with-docker)
- [Environment variables](#environment-variables)
- [Testing](#testing)
- [Security notes](#security-notes)
- [Legacy app](#legacy-app)

## Architecture

Three independently deployable services plus a managed database:

```
┌──────────────────┐        /api (JSON)        ┌──────────────────┐
│  React + Vite    │ ───────────────────────▶ │  Express API     │
│  SPA (nginx)     │ ◀─────────────────────── │  (Node 20)       │
└──────────────────┘                           └────────┬─────────┘
                                                        │ Mongoose
                              X-Internal-Token          │
                              (backend only)            ▼
┌──────────────────┐        ┌──────────────────┐  ┌──────────────────┐
│  Gemini API      │ ◀───── │  FastAPI AI svc  │  │ MongoDB Atlas    │
│  (text + vision) │        │  (Python)        │  │ + Vector Search  │
└──────────────────┘        └──────────────────┘  └──────────────────┘
```

- **The AI service is never exposed to the browser.** The backend is the only
  client, authenticated with a shared `X-Internal-Token`.
- **MongoDB Atlas is both the primary database and the vector store.** Two
  Atlas Vector Search indexes (`item_text_vector` 384-d, `item_image_vector`
  512-d) back candidate retrieval. If Atlas search is unavailable, the backend
  falls back to an in-memory cosine scan so the app keeps working.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the request/data flows.

## Tech stack

| Layer        | Technology |
| ------------ | ---------- |
| Frontend     | React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Axios, Framer Motion, Lucide, Recharts, Radix UI, Context API |
| Backend      | Node.js, Express 4, MongoDB Atlas + Mongoose, JWT, bcryptjs, express-validator, Multer, Cloudinary, express-rate-limit, Helmet, CORS |
| AI service   | Python, FastAPI, Uvicorn, PyTorch, Sentence-Transformers (`all-MiniLM-L6-v2`), CLIP (`clip-vit-base-patch32`), NumPy, scikit-learn, Google Gemini (`gemini-2.0-flash`) |
| Infra        | Docker, Docker Compose, env-based configuration |

## Repository layout

```
backend/      Express REST API (models, routes, controllers, services)
frontend/     React + TypeScript SPA (Vite)
ai-service/   FastAPI AI/ML microservice (embeddings, extraction, matching)
docs/         Architecture and API reference
docker-compose.yml
app/ lib/ …   Legacy Next.js prototype (see “Legacy app”)
```

## Prerequisites

- Node.js 18+ and npm
- Python 3.10–3.12 (3.13+ lacks PyTorch wheels — use the Docker image for the
  full AI stack)
- A MongoDB Atlas cluster (M0 free tier is fine)
- A Google Gemini API key
- A Cloudinary account (cloud name, API key, API secret)
- Docker + Docker Compose (optional, for the containerised workflow)

## One-time setup

### 1. MongoDB Atlas

1. Create a cluster and a database named `find_lost_ai`.
2. Copy the connection string into `backend/.env` as `MONGODB_URI`.
3. Create the two **Atlas Vector Search** indexes on the `items` collection
   (Database → Search → Create Index → JSON Editor). The canonical definitions
   are served by the AI service at `GET /vector-search/indexes`:

   ```json
   {
     "name": "item_text_vector",
     "type": "vectorSearch",
     "definition": {
       "fields": [
         { "type": "vector", "path": "textEmbedding", "numDimensions": 384, "similarity": "cosine" },
         { "type": "filter", "path": "type" },
         { "type": "filter", "path": "status" },
         { "type": "filter", "path": "category" }
       ]
     }
   }
   ```

   ...and the same shape for `item_image_vector` with `path: "imageEmbedding"`
   and `numDimensions: 512`.

### 2. Secrets

```bash
cp backend/.env.example  backend/.env
cp ai-service/.env.example ai-service/.env
cp frontend/.env.example frontend/.env        # optional in dev
```

Fill in Atlas, Cloudinary and Gemini credentials. Generate a strong JWT secret
and an internal token that match across services:

```bash
openssl rand -hex 32   # use for JWT_SECRET
openssl rand -hex 32   # use for AI_SERVICE_TOKEN (backend) / INTERNAL_TOKEN (ai-service)
```

> `AI_SERVICE_TOKEN` in `backend/.env` and `INTERNAL_TOKEN` in
> `ai-service/.env` **must be identical**.

## Running locally

Three terminals:

```bash
# 1 — AI service (http://localhost:8000)
cd ai-service
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 2 — Backend (http://localhost:5000)
cd backend
npm install
npm run dev

# 3 — Frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

Vite proxies `/api` to `http://localhost:5000`, so no CORS configuration is
needed in development. The first AI-service start downloads the model weights
(set `PRELOAD_MODELS=false` to load them lazily instead).

## Running with Docker

```bash
cp backend/.env.example backend/.env         # fill in Atlas/Cloudinary/JWT
cp ai-service/.env.example ai-service/.env   # fill in Gemini + INTERNAL_TOKEN
docker compose up --build
```

- Frontend → http://localhost:8080 (nginx serves the SPA and proxies `/api`)
- Backend  → http://localhost:5000
- AI service → internal only (backend reaches it at `http://ai-service:8000`)

For an offline local database (no Atlas Vector Search), start the optional
MongoDB container instead of Atlas:

```bash
docker compose --profile local-db up
# then set MONGODB_URI=mongodb://mongo:27017/find_lost_ai in backend/.env
```

## Environment variables

### `backend/.env`

| Variable | Purpose |
| -------- | ------- |
| `NODE_ENV`, `PORT`, `CLIENT_ORIGINS` | Runtime + CORS allow-list |
| `MONGODB_URI` | Atlas connection string (includes the database name) |
| `ATLAS_TEXT_INDEX`, `ATLAS_IMAGE_INDEX`, `VECTOR_DIM_*`, `VECTOR_NUM_CANDIDATES` | Vector search configuration |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Token signing |
| `CLOUDINARY_*`, `MAX_IMAGE_SIZE_MB` | Image storage |
| `AI_SERVICE_URL`, `AI_SERVICE_TOKEN`, `AI_REQUEST_TIMEOUT_MS` | AI service client |
| `MATCH_W_TEXT`, `MATCH_W_IMAGE` | Matching weights (must sum to 1.0) |

### `ai-service/.env`

| Variable | Purpose |
| -------- | ------- |
| `AI_SERVICE_HOST`, `AI_SERVICE_PORT`, `INTERNAL_TOKEN` | Service binding + shared secret |
| `GOOGLE_API_KEY`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS` | Gemini extraction/vision |
| `TEXT_MODEL_NAME`, `CLIP_MODEL_NAME`, `*_EMBEDDING_DIM`, `PRELOAD_MODELS` | Model selection |
| `WEIGHT_TEXT`, `WEIGHT_IMAGE`, `WEIGHT_ATTRIBUTE` | Scoring weights |
| `MAX_IMAGE_BYTES` | Upload guard |

### `frontend/.env`

| Variable | Purpose |
| -------- | ------- |
| `VITE_API_URL` | Backend base URL (`/api` in dev, proxied by Vite/nginx) |

## Testing

```bash
# Backend — 30 Jest + Supertest tests against an in-memory MongoDB
cd backend && npm test

# AI service — 18 pytest tests (scoring engine + HTTP endpoints)
cd ai-service && pip install -r requirements-dev.txt && pytest

# Frontend — type-check and production build
cd frontend && npm run typecheck && npm run build
```

Backend tests mock Cloudinary and the AI pipeline, so they need no network.
AI-service tests never load torch/CLIP — the scorer is designed to degrade
gracefully, and that degradation is itself under test.

## Security notes

- Passwords are hashed with bcrypt (cost 12) and never serialised.
- JWTs are verified on every protected route; `optionalAuth` personalises
  public responses without ever failing the request.
- Uploads are validated by MIME type and size, held in memory and streamed
  straight to Cloudinary.
- Rate limiting: 300 req/15 min globally, 20 req/15 min on credential
  endpoints, 30 req/min on AI endpoints.
- Helmet sets security headers; CORS is restricted to `CLIENT_ORIGINS`.
- The AI service rejects any request without the shared internal token and is
  not published to the host in the Compose setup.
- Secrets live only in `.env` files (git-ignored); `.env.example` holds
  placeholders.

## API reference

See [docs/API.md](docs/API.md).

## Legacy app

The repository root still contains the original **Next.js + Supabase**
prototype (`app/`, `lib/`, `components/`, `supabase/`). It is kept for
reference only and is not part of the new stack. The production application
lives entirely in `frontend/`, `backend/` and `ai-service/`.
