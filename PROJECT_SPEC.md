# Project Specification — AI API Gateway & Eval Studio

## 1. What We Are Building
A developer-facing **AI API Gateway & Prompt Evaluation Studio** that sits between any client app and the Google Gemini API. Developers create scoped API keys in a Next.js dashboard and send prompts to our Express proxy (`POST /v1/chat`) instead of calling Gemini directly.

The gateway handles:
1. **API Key Auth & Rate Limiting** (per-key limits enforced in Redis).
2. **Exact-Match Response Caching** (hashed prompts served from Redis in <20ms).
3. **Structured Output Validation & Retry** (Zod validation on JSON responses with 1 automatic retry on malformed output).
4. **Request Telemetry & Analytics** (latency, tokens, cache hit/miss, estimated cost logged to PostgreSQL).
5. **Prompt Eval Studio** (compare Prompt V1 vs. Prompt V2 against a JSON test set with schema pass rate, latency, and LLM-as-a-Judge quality scoring).

---

## 2. Tech Stack & Monorepo Structure
- **Monorepo:** `pnpm` workspaces
- **Shared Package (`packages/shared`):** Shared TypeScript interfaces, Zod schemas (`ChatRequestSchema`, `EvalRunSchema`, `ApiResponse<T>`), and cost-calculation helpers.
- **Backend (`apps/api`):** Node.js, Express.js, TypeScript (`strict: true`), Zod, PostgreSQL (`pg` or Prisma/Drizzle), Redis (`ioredis`), Google Gemini SDK.
- **Frontend (`apps/web`):** Next.js (App Router), React, TypeScript, Tailwind CSS.
- **Local Infra:** `docker-compose.yml` running PostgreSQL 16 + Redis 7.

---

## 3. Core Database Tables (PostgreSQL)
1. **`api_keys`**
   - `id` (UUID, PK), `name` (text), `key_hash` (text, unique — store SHA-256 hash, never raw key), `key_prefix` (text, e.g., `gw_live_ab12`), `rate_limit_per_min` (int, default 20), `cache_enabled` (boolean, default true), `is_active` (boolean, default true), `created_at` (timestamp).
2. **`request_logs`**
   - `id` (UUID, PK), `api_key_id` (UUID, FK -> `api_keys.id`), `model` (text), `prompt_preview` (text), `cache_status` (`HIT` | `MISS`), `status_code` (int), `latency_ms` (int), `prompt_tokens` (int), `completion_tokens` (int), `estimated_cost_usd` (numeric), `retried` (boolean), `created_at` (timestamp, indexed).
3. **`eval_runs`**
   - `id` (UUID, PK), `name` (text), `prompt_v1` (text), `prompt_v2` (text), `test_cases` (jsonb), `results` (jsonb — per-case outputs, schema pass booleans, latencies, judge scores), `summary` (jsonb — V1 vs V2 aggregate metrics), `created_at` (timestamp).

---

## 4. Redis Key Conventions
- **Rate Limit:** `rl:<api_key_id>:<minute_bucket>` (fixed window with `INCR` + `EXPIRE 60`, or sorted-set sliding window).
- **Prompt Cache:** `cache:<model>:<sha256(normalized_prompt + json_mode)>` with `TTL = 3600` seconds.

---

## 5. Backend API Endpoints (`apps/api`)
- `POST /v1/chat` — Auth via `x-api-key` header. Runs rate limit -> cache check -> Gemini call (+ optional JSON Zod validation & 1 retry) -> async log to Postgres -> returns response with headers `X-Cache: HIT|MISS`, `X-Latency-Ms`, `X-RateLimit-Remaining`.
- `GET /api/keys` | `POST /api/keys` | `PATCH /api/keys/:id` | `DELETE /api/keys/:id` — Manage API keys and settings.
- `GET /api/analytics/summary` — Total requests, cache hit %, avg latency (HIT vs MISS), total estimated cost saved.
- `GET /api/analytics/logs?limit=50&offset=0` — Paginated request history.
- `POST /api/evals/run` | `GET /api/evals` | `GET /api/evals/:id` — Run Prompt V1 vs V2 against test cases + LLM-as-a-Judge grading.

---

## 6. Next.js UI Screens (`apps/web`)
1. **API Keys (`/keys`):** Create key (show raw key once on creation), edit rate limit, toggle caching, revoke key.
2. **Live Playground (`/playground`):** Recruiter-facing demo box—send the same prompt twice and watch the live badge flip from `MISS (~1200ms)` to `HIT (<20ms)` and trigger a `429` if spammed.
3. **Analytics Dashboard (`/`):** 4 KPI cards + cache-hit ratio + recent request log table.
4. **Eval Studio (`/evals`):** Side-by-side Prompt V1 vs V2 editor, JSON test case input (with 1 preloaded sample preset), "Run Evaluation" button, and side-by-side scorecard table.
