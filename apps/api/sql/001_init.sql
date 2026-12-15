create table if not exists api_keys(
    id uuid primary key default gen_random_uuid(),
    name text not null,
    key_hash text not null unique,
    key_prefix text not null,
    rate_limit_per_min integer not null default 20,
    cache_enabled boolean not null default true,
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

create table if not exists request_logs(
    id uuid primary key default gen_random_uuid(),
    api_key_id uuid not null references api_keys(id) on delete cascade,
    model text not null,
    prompt_preview text not null,
    cache_status text not null check(cache_status in ('HIT', 'MISS')),
    status_code integer not null,
    latency_ms INTEGER NOT NULL,
    prompt_tokens INTEGER NOT NULL DEFAULT 0,
    completion_tokens INTEGER NOT NULL DEFAULT 0,
    estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
    retried BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

create index if not exists idx_request_logs_created_at on request_logs(created_at DESC);

create table if not exists eval_runs(
    id uuid primary key default gen_random_uuid(),
    name text not null,
    prompt_v1 text not null,
    prompt_v2 text not null,
    test_cases jsonb not null,
    results jsonb not null,
    summary jsonb not null,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

