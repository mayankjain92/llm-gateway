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
│  2. Fixed-Window Rate Limit (Redis)        │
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

- **API Key Management (`/keys`)**: Issue scoped `gw_live_...` keys (stored as SHA-256 hashes), configure per-key rate limits, toggle caching, or disable keys instantly. Key creation (`POST /api/keys`) is IP-rate-limited (10/hr).
- **Redis Caching & Rate Limiting (`/v1/chat`)**: Fail-open Redis response caching (`X-Cache: HIT | MISS`, `X-Latency-Ms`) scoped by API key, model, prompt, JSON mode, and temperature, plus per-key rate limiting (`X-RateLimit-Remaining`, `429 Too Many Requests`).
- **JSON Mode Auto-Repair**: Validates structured JSON responses and automatically retries once with the parse error before returning `502` on persistent failure (while still logging real token usage and cost).
- **Live Playground (`/playground`)**: Test the 4 allowed Gemini models (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-3.8-flash`, `gemini-4-hydrogen`), inspect `X-Cache`, `X-Latency-Ms`, and `X-RateLimit-Remaining`, and see graceful cold-start wake-up messages on non-JSON 502/503 responses.
- **Analytics Dashboard (`/`)**: Live summary KPIs (Total Requests, Cache Hit Rate, Avg Latency, Total Cost) and recent `request_logs`.
- **Prompt Eval Studio (`/evals`)**: Run Prompt V1 vs V2 A/B evaluations (`POST /api/evals/run`, IP-rate-limited 5/hr) in controlled batches of 3, scored by a Zod-validated LLM-as-a-Judge (`{ score, reason }`, excluding `0`-score failures from averages), with clickable history rows (`GET /api/evals/:id`).

## Live Deployment

- **Web Dashboard (Vercel):** https://llm-gateway-mayank.vercel.app
- **Gateway API (Render):** https://llm-gateway-api-5l7r.onrender.com
- **Database:** Neon PostgreSQL (`aws-us-east-2`)
- **Cache & Rate Limiting:** Redis Cloud

> **Note:** The Render backend runs on the free tier and spins down after 15 minutes of inactivity. The first request after idle may take 30–60s to wake the server.

## Benchmarks

Measured with [`apps/api/scripts/benchmark.ts`](apps/api/scripts/benchmark.ts) (`gemini-3.5-flash-lite`):

| Metric | Local (Docker) | Production (Render + Neon + Redis Cloud) |
| :--- | :--- | :--- |
| Cache `MISS` Latency | `2635 ms` (`HTTP 200`) | `2890 ms` (`HTTP 200`) |
| Cache `HIT` Latency | `1 ms` (`HTTP 200`) | `205 ms` (`HTTP 200`, incl. network RTT) |
| Cache Speedup | `2635.0x` | `14.1x` |
| JSON Mode Validation | `Pass` (`HTTP 200`) | `Pass` (`HTTP 200`) |
| Rate Limit Burst Check | `Triggered HTTP 429` | `Triggered HTTP 429` |

## Local Setup

```bash
# 1. Start Postgres & Redis
pnpm db:up

# 2. Install dependencies & configure apps/api/.env from apps/api/.env.example
pnpm install
cp apps/api/.env.example apps/api/.env

# 3. Run API + Web in parallel
pnpm dev
```

- Web Dashboard: `http://localhost:3000`
- Gateway API: `http://localhost:5000`
