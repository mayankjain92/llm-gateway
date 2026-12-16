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
- **Shared Package (`packages/shared`):** Shared TypeScript interfaces, Zod schemas (`ChatRequestSchema` with `ALLOWED_MODELS` allowlist, `EvalRequestSchema`, `JudgeScoreSchema`, `UuidSchema`, `ApiResponse<T>`), and `MODEL_PRICING` / `calculateCost()` helpers.
- **Backend (`apps/api`):** Node.js, Express 5 (`trust proxy` enabled for Render, CORS exposing `X-Cache`, `X-Latency-Ms`, `X-RateLimit-Remaining`), TypeScript (`strict: true`), Zod, PostgreSQL (`pg`), Redis (`ioredis`), Google Gemini SDK (`@google/genai`), and `apps/api/.env.example` template.
- **Frontend (`apps/web`):** Next.js 16 (App Router), React, TypeScript, Tailwind CSS (managed via root `pnpm` workspace).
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
- **Per-Key Rate Limit:** `rl:<api_key_id>:<minute_bucket>` (fixed window with `INCR` + `EXPIRE 60`).
- **IP Rate Limit (`ipRateLimit`):** `rl:ip:<baseUrl>:<ip>:<window_bucket>` (fixed window on `POST /api/keys` at 10/hr and `POST /api/evals/run` at 5/hr; relies on `trust proxy`).
- **Prompt Cache:** `cache:<api_key_id>:<model>:<sha256(trimmed_prompt:json_mode:temperature)>` with `TTL = 3600` seconds.

---

## 5. Backend API Endpoints (`apps/api`)
- `POST /v1/chat` — Auth via `x-api-key` header. Runs per-key rate limit -> cache check -> Gemini call (model validated against `ALLOWED_MODELS`) + optional JSON Zod validation & 1 retry (logs real token usage and cost even on `502`) -> async log to Postgres -> returns response with headers `X-Cache: HIT|MISS`, `X-Latency-Ms`, `X-RateLimit-Remaining`.
- `GET /api/keys` | `POST /api/keys` (IP-rate-limited 10/hr) | `PATCH /api/keys/:id` | `DELETE /api/keys/:id` — Manage API keys and settings.
- `GET /api/analytics/summary` — Total requests, cache hit %, avg latency (HIT vs MISS), total estimated cost saved.
- `GET /api/analytics/logs?limit=50&offset=0` — Paginated request history.
- `POST /api/evals/run` (IP-rate-limited 5/hr) | `GET /api/evals` | `GET /api/evals/:id` (UUID-validated, `404` if missing) — Run Prompt V1 vs V2 against test cases + LLM-as-a-Judge grading (`avgScoreV1`/`avgScoreV2` exclude `score === 0` cases).

---

## 6. Next.js UI Screens (`apps/web`)
1. **API Keys (`/keys`):** Create key (show raw key once on creation), edit rate limit, toggle caching, revoke key.
2. **Live Playground (`/playground`):** Recruiter-facing demo box—pick from the 4 allowed Gemini models, send the same prompt twice to watch `X-Cache` flip from `MISS` to `HIT`, inspect `X-Latency-Ms` and `X-RateLimit-Remaining`, trigger a `429` if spammed, and see a friendly cold-start wake-up message on non-JSON 502/503 responses.
3. **Analytics Dashboard (`/`):** 4 KPI cards + cache-hit ratio + recent request log table.
4. **Eval Studio (`/evals`):** Side-by-side Prompt V1 vs V2 editor, JSON test case input (with 1 preloaded sample preset), "Run Evaluation" button, side-by-side scorecard table, and clickable history rows that load past runs via `GET /api/evals/:id`.
