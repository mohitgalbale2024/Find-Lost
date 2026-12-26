# API Reference

Base URL (development): `http://localhost:5000/api`

All responses use a consistent envelope:

```jsonc
// success
{ "success": true, "data": { /* ... */ } }

// error
{ "success": false, "error": { "message": "…", "details": [{ "field": "email", "message": "…" }] } }
```

List endpoints return `data` shaped as:

```jsonc
{
  "items": [ /* ... */ ],
  "pagination": { "page": 1, "limit": 12, "total": 42, "totalPages": 4, "hasNext": true, "hasPrev": false }
}
```

Authentication uses `Authorization: Bearer <jwt>`. Routes marked **auth** need
a valid token; **admin** routes additionally require the `admin` role.

---

## Meta

| Method | Path | Auth | Description |
| ------ | ---- | ---- | ----------- |
| GET | `/` | — | API name + version |
| GET | `/health` | — | Service, database, AI-service and Cloudinary status |
| GET | `/stats` | — | Public aggregate figures (users, lost, found, matches, recovered, category distribution) |
| GET | `/meta/categories` | — | Canonical category list for filters |

## Auth — `/auth`

| Method | Path | Auth | Description |
| ------ | ---- | ---- | ----------- |
| POST | `/auth/register` | — | Create an account. Body: `{ name, email, password }` → `{ token, user }` |
| POST | `/auth/login` | — | Body: `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | auth | Current user |
| PATCH | `/auth/me` | auth | Update `name`, `phone`, `department`, `avatarUrl` |
| PATCH | `/auth/password` | auth | Body: `{ currentPassword, newPassword }` |

## Items — `/items`

| Method | Path | Auth | Description |
| ------ | ---- | ---- | ----------- |
| GET | `/items/lost` · `/items/found` | — | List items of a type. Filters: `page`, `limit`, `status`, `category`, `location`, `brand`, `color`, `dateFrom`, `dateTo`, `q` |
| POST | `/items/lost` · `/items/found` | auth | Create a report. `multipart/form-data` with fields + up to 5 `images` files |
| GET | `/items/mine` | auth | The caller's reports (optional `type` filter) |
| GET | `/items/:id` | optional | Single item. `contactInfo` is returned only to the owner or an admin |
| GET | `/items/:id/matches` | auth | Matches for one of the caller's items (owner/admin only) |
| PATCH | `/items/:id` | auth | Update an item (owner/admin). Optional new `images`. `type` is immutable |
| DELETE | `/items/:id` | auth | Delete an item, its matches and claims, and its Cloudinary assets |

## Matches — `/matches`

| Method | Path | Auth | Description |
| ------ | ---- | ---- | ----------- |
| GET | `/matches` | auth | Matches involving the caller's items |
| POST | `/matches/item/:itemId/rematch` | auth | Re-run the AI pipeline for an item |
| GET | `/matches/:id` | auth | Single match with score breakdown |
| PATCH | `/matches/:id` | auth | Update match status (e.g. accepted/rejected) |

## Claims — `/claims`

| Method | Path | Auth | Description |
| ------ | ---- | ---- | ----------- |
| POST | `/claims` | auth | File a claim on a **found** item. Body: `{ itemId, message, proofDetails?, matchId? }` |
| GET | `/claims/mine` | auth | Claims the caller filed |
| GET | `/claims/on-my-items` | auth | Claims filed against the caller's items |
| GET | `/claims/:id` | auth | Single claim (claimant, item owner or admin) |

## Notifications — `/notifications`

| Method | Path | Auth | Description |
| ------ | ---- | ---- | ----------- |
| GET | `/notifications` | auth | The caller's notifications |
| PATCH | `/notifications/read-all` | auth | Mark all as read |
| PATCH | `/notifications/:id/read` | auth | Mark one as read |
| DELETE | `/notifications/:id` | auth | Delete one |

## Admin — `/admin` (admin only)

| Method | Path | Description |
| ------ | ---- | ----------- |
| GET | `/admin/stats` | Platform KPIs, daily report series, category distribution, match score aggregate |
| GET | `/admin/users` | Paginated user list (search supported) |
| PATCH | `/admin/users/:id` | Update a user's `role` / `isActive` |
| GET | `/admin/reports` | Paginated item reports (type/status filters) |
| GET | `/admin/claims` | Paginated claims |
| PATCH | `/admin/claims/:id` | Review a claim. Body: `{ status: "approved" \| "rejected", reviewNote? }` |

---

## AI service (internal)

The FastAPI service is reachable only by the backend and requires the header
`X-Internal-Token: <INTERNAL_TOKEN>` (unless no token is configured).

| Method | Path | Description |
| ------ | ---- | ----------- |
| GET | `/health` | Model/Gemini readiness |
| POST | `/embeddings/text` | `{ text }` → normalised 384-d embedding |
| POST | `/embeddings/image` | `{ image_url, image_base64? }` → 512-d CLIP embedding |
| POST | `/extract/attributes` | Gemini attribute extraction from a report (+ optional images) |
| POST | `/matching/rank` | `{ source, candidates[] }` → scored, ranked matches |
| POST | `/matching/visual-compare` | Gemini image-to-image comparison of two URLs |
| GET | `/vector-search/indexes` | Canonical Atlas Vector Search index definitions |

### Match score breakdown

Each ranked match returns:

```jsonc
{
  "item_id": "…",
  "score": 87,
  "text_score": 81,
  "image_score": 92,
  "attribute_score": 76,
  "breakdown": {
    "mode": "text+image",      // text-only | image-only | lexical-fallback
    "text_weight": 0.6,
    "image_weight": 0.4,
    "categoryGate": 1.0,        // <1 when the categories differ
    "attributes": { "category": 1.0, "color": 0.9, "brand": 0.0, "shape": 0.5, "location": 0.7, "date": 1.0 }
  },
  "matched_attributes": ["category", "color", "location", "date"],
  "reason": "Matched on highly similar photos, matching Navy Blue color and same category (Bags)."
}
```
