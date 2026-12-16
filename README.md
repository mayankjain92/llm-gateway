# LLM Gateway & Prompt Evaluation Studio

A full-stack AI API Gateway and Prompt A/B Evaluation Studio built with **TypeScript**, **Express 5**, **Next.js 16**, **PostgreSQL**, **Redis**, and **Google Gemini (`@google/genai`)**.

## Architecture

```text
Client App / Playground
        │  POST /v1/chat (x-api-key)
        ▼
┌───────────────────────────────────────────┐
│              Express 5 Gateway            │
│  1. SHA-256 API Key Auth (Postgres)       │
│  2. Sliding/Fixed Window Rate Limit (Redis)│
│  3. Exact-Match Cache Lookup (Redis)      │
│  4. Gemini Call + JSON Auto-Retry (1x)    │
│  5. Async Telemetry Log (Postgres)        │
└───────────────────────────────────────────┘
        │                    │
        ▼                    ▼
   PostgreSQL 16           Redis 7
 (keys, logs, evals)  (cache + rate limits)
```

## Features

- **API Key Management (`/keys`)**: Issue scoped `gw_live_...` keys (stored as SHA-256 hashes), configure per-key rate limits, toggle caching, or disable keys instantly.
- **Redis Caching & Rate Limiting (`/v1/chat`)**: Fail-open Redis response caching (`X-Cache: HIT | MISS`, `X-Latency-Ms`) and per-key rate limiting (`429 Too Many Requests`).
- **JSON Mode Auto-Repair**: Validates structured JSON responses and automatically retries once with the parse error before returning `502` on persistent failure.
- **Analytics Dashboard (`/`)**: Live summary KPIs (Total Requests, Cache Hit Rate, Avg Latency, Total Cost) and recent `request_logs`.
- **Prompt Eval Studio (`/evals`)**: Run Prompt V1 vs V2 A/B evaluations in controlled batches of 3, scored by a Zod-validated LLM-as-a-Judge (`{ score, reason }`).

## Benchmarks

Measured locally against `apps/api` using [`apps/api/scripts/benchmark.ts`](apps/api/scripts/benchmark.ts) (`gemini-3.5-flash-lite`):

| Metric | Result |
| :--- | :--- |
| Cache `MISS` Latency | `2635 ms` (`HTTP 200`) |
| Cache `HIT` Latency | `1 ms` (`HTTP 200`) |
| Cache Speedup | `2635.0x` |
| JSON Mode Validation | `Pass` (`HTTP 200`) |
| Rate Limit Burst Check | `Triggered HTTP 429` |

## Local Setup

```bash
# 1. Start Postgres & Redis
pnpm db:up

# 2. Install dependencies & configure apps/api/.env
pnpm install

# 3. Run API + Web in parallel
pnpm dev
```

- Web Dashboard: `http://localhost:3000`
- Gateway API: `http://localhost:5000`
