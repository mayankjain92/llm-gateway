# 7-Day Build & TypeScript Mastery Roadmap

> **Rule:** Turn off inline AI code autocomplete while building Days 1–7. A day is only marked `[x]` after passing PR Review + 2 Interview Questions from `AGENTS.md`.

## Day 1 — Monorepo, Infra & Shared TypeScript Contracts
- [x] Initialize `pnpm` workspace (`apps/api`, `apps/web`, `packages/shared`) with `strict: true` + `noUncheckedIndexedAccess: true`.
- [x] Spin up PostgreSQL + Redis via `docker-compose.yml` and create DB tables.
- [x] Write shared Zod schemas and generic response types (`ApiResponse<T>`) in `packages/shared`.
- **TS Focus:** `tsconfig` strictness, `z.infer<typeof Schema>`, generics `<T>`, discriminated unions.

## Day 2 — API Key Auth & Redis Rate Limiting
- [x] Build key CRUD routes (`/api/keys`) hashing keys with Node `crypto` (SHA-256) before storing.
- [x] Write typed Express auth middleware attaching `req.apiKey` cleanly via Express module augmentation.
- [x] Build Redis rate-limiter middleware returning `429` + `X-RateLimit-Remaining` header (with graceful fallback if Redis is down).
- **TS Focus:** Extending Express `Request` types, `Record<string, unknown>`, custom typed error classes.

## Day 3 — Core Gemini Proxy, Redis Caching & Postgres Telemetry
- [ ] Build `POST /v1/chat` calling Gemini API with deterministic SHA-256 cache keys in Redis.
- [ ] Return `X-Cache: HIT|MISS` and `X-Latency-Ms` headers.
- [ ] Log every request asynchronously to `request_logs` without blocking the response.
- **TS Focus:** `async/await` error boundaries, `Promise` handling, typing external SDK responses safely.

## Day 4 — Structured JSON Enforcement & Retry Logic
- [ ] Add optional `responseSchema` / JSON-mode support to `POST /v1/chat`.
- [ ] Parse and validate model output safely (`JSON.parse` + Zod); if invalid, automatically retry once with the validation error fed back to Gemini.
- [ ] Track `retried: true` in `request_logs`.
- **TS Focus:** `unknown` narrowing, type predicates, `try/catch` typing (`err instanceof Error`).

## Day 5 — Eval Studio Backend (Prompt V1 vs V2 + LLM-as-a-Judge)
- [ ] Build `POST /api/evals/run` taking `promptV1`, `promptV2`, and a JSON array of test inputs (cap at 10–15 cases).
- [ ] Run test cases with controlled concurrency (e.g., batch size 3, not unbounded `Promise.all`) to avoid Gemini rate limits.
- [ ] Grade outputs with a strict Judge prompt returning Zod-validated `{ score: 1..10, reason: string }` and store results in `eval_runs`.
- **TS Focus:** Array transforms (`map`/`reduce`), `Promise.allSettled`, typed JSONB payloads.

## Day 6 — Next.js Dashboard (Keys, Playground & Analytics)
- [ ] Build typed API client wrapper in `apps/web` importing schemas from `packages/shared`.
- [ ] Build `/keys`, `/playground` (highlighting live `HIT` vs `MISS` latency), and `/` Analytics Dashboard.
- **TS Focus:** React props interfaces, `React.ReactNode`, IDE-inferred form/input event handlers, state unions (`'idle' | 'loading' | 'error' | 'success'`).

## Day 7 — Eval Studio UI, Benchmarks & Deployment
- [ ] Build `/evals` UI with 1-click preloaded sample dataset so recruiters can test it immediately without typing JSON.
- [ ] Write a 30-line benchmark script measuring MISS vs HIT latency, rate-limit behavior, and JSON retry pass rate.
- [ ] Deploy backend + frontend, add architecture diagram + real benchmark numbers to `README.md`, and update resume.
