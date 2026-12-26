# Architecture

Find Lost AI is composed of three deployable services that share one managed
database. Each service has a single, well-defined responsibility.

| Service | Responsibility | Talks to |
| ------- | -------------- | -------- |
| `frontend` | SPA UI (public site + authed dashboard + admin) | backend only, over `/api` |
| `backend` | Auth, CRUD, vector retrieval, matching orchestration, notifications | Atlas, Cloudinary, AI service |
| `ai-service` | Embeddings, Gemini extraction/vision, hybrid scoring | Gemini; called only by the backend |

The AI service is intentionally **not** reachable from the browser. The backend
authenticates to it with a shared `X-Internal-Token`.

## Data model (MongoDB Atlas)

```
User    { name, email(unique), password(bcrypt, select:false), role(user|admin),
          avatarUrl, phone, department, isActive, lastLoginAt }

Item    { type(lost|found), title, description, category, brand, color, shape,
          distinguishingMarks, location, building, date, contactInfo,
          images[{ url, publicId }], status(open|matched|claimed|recovered|closed),
          reporter→User,
          ai{ attributes, ocrText, visionSummary, processedAt, embeddedAt, … },
          textEmbedding[384](select:false), imageEmbedding[512](select:false) }

Match   { lostItem→Item, foundItem→Item, pairKey(unique), score, textScore,
          imageScore, attributeScore, breakdown, matchedAttributes[], reason, status }

Claim   { item→Item, claimant→User, match→Match?, message, proofDetails,
          status(pending|approved|rejected), reviewedBy, reviewNote, reviewedAt }

Notification { user→User, type, title, message, link, item?, claim?, read }
```

Two fields are deliberately excluded from normal reads and only loaded with an
explicit `.select("+textEmbedding +imageEmbedding")`:

- `Item.textEmbedding` (384-d, Sentence-Transformers)
- `Item.imageEmbedding` (512-d, CLIP)

`toPublicJSON()` strips them, so vectors never leave the backend.

## Flows

### 1. Authentication

`POST /auth/register` → bcrypt hash (cost 12) via a `pre("save")` hook →
`signToken({ id, role })`. Protected routes run `protect`, which verifies the
Bearer JWT and loads an active user onto `req.user`. `authorize("admin")` gates
the admin surface. `optionalAuth` is used on the public item-detail route so
owners/admins see their own `contactInfo` while everyone else gets a sanitised
item.

### 2. Reporting an item → AI pipeline

```
POST /items/{lost|found}
  └─ Multer (memory, ≤5 files, image/* only)
  └─ Cloudinary uploadMany() → { url, publicId }[]
  └─ Item.create(...)
  └─ setImmediate(runItemAiPipeline(itemId))   ← never blocks the HTTP response
       1. Gemini extractItemAttributes()      (best-effort, non-fatal)
       2. generateAndStoreEmbeddings()        (text + image)
       3. runMatchingForItem()                (retrieve → score → persist)
```

The pipeline is fire-and-forget: a failure in Gemini, the AI service or Atlas
is logged but never breaks item reporting. Only after at least one embedding
exists is matching attempted.

### 3. Matching engine

Retrieval (`vectorSearch.js`) uses both modalities:

1. **Atlas Vector Search** — `$vectorSearch` against `item_text_vector` and
   `item_image_vector`, filtered to opposite-type items with `status ∈ {open,
   matched}`.
2. **In-memory cosine fallback** — if the Atlas index is missing or errors, a
   bounded scan (≤ `VECTOR_NUM_CANDIDATES`) ranks candidates with pure-JS
   cosine similarity. This keeps local development functional.

Candidates from both modalities are merged by item id, then scored by the AI
service (`POST /matching/rank`), which is the single source of truth for the
formula:

```
similarity = blend(text_similarity, image_similarity, lexical_fallback)
attribute  = 0.30·category + 0.20·color + 0.15·brand + 0.10·shape
           + 0.15·location + 0.10·date
blended    = similarity·(1 − w_attr) + attribute·w_attr
score      = blended · categoryGate        # 0.55 when categories differ
```

**Graceful degradation** is central:

- text + image available → weighted blend (`text+image`)
- only one modality → used alone (`text-only` / `image-only`)
- neither → lexical token overlap (`lexical-fallback`)

The **category gate** ensures two items cannot score highly on colour/photo
similarity alone when their categories differ.

Results are persisted as `Match` documents keyed by a deterministic
`pairKey = "{lostId}__{foundId}"`, so a pair is scored once and only improved
scores overwrite an existing record. Pairs scoring ≥ 55 raise the item status
to `matched` and generate notifications.

### 4. Claim lifecycle

A user claims a **found** item (`POST /claims`). Guards reject claims on lost
items, on your own items, on already-resolved items, and duplicates (enforced
by a unique `{ item, claimant }` index). The finder is notified. Admins review
claims via `PATCH /admin/claims/:id` with `approved | rejected`.

### 5. Notifications

`notificationService` writes a `Notification` for the relevant user on claim
submission and on strong matches. The UI shows an unread badge polled from
`GET /notifications`.

### 6. Analytics (no fabricated data)

- `GET /stats` (public) and `GET /admin/stats` compute **real aggregate
  queries** — `countDocuments`, grouped category aggregations, a daily
  lost-vs-found time series, and average match scores. There is no random or
  hardcoded data anywhere in the dashboards.

## Frontend

- Vite SPA with `@` → `src` alias and a dev proxy `/api` → backend.
- `AuthContext` holds the JWT/user and persists the token; `ProtectedRoute`
  (`adminOnly`) and `PublicOnlyRoute` gate route trees.
- Routes are code-split with `React.lazy` + `Suspense` for small initial
  bundles.
- Design system: HSL CSS variables, light/dark theme, Radix primitives,
  Recharts for analytics, Lucide icons, Framer Motion on the landing page.

## Configuration

Behaviour is entirely env-driven: matching weights (`MATCH_W_TEXT`,
`MATCH_W_IMAGE`, `WEIGHT_ATTRIBUTE`), Atlas index names and dimensions, model
names, rate-limit thresholds and the internal token. See the tables in the
[root README](../README.md#environment-variables).

## Security

- bcrypt (cost 12); password hashes never serialised.
- JWT-verified protected routes; role checks on admin routes.
- MIME + size validated uploads held in memory.
- Layered rate limiting (global / auth / AI).
- Helmet headers; CORS restricted to `CLIENT_ORIGINS`.
- Internal-token auth between the backend and the AI service.
- Secrets only in git-ignored `.env` files.
