import type { ApiResponse, ChatRequest, JudgeScore } from "@llm-gateway/shared";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export interface AnalyticsSummary {
  total_requests: number;
  cache_hits: number;
  avg_latency_ms: number;
  total_cost_usd: number;
  cache_hit_rate: number;
}

export interface RequestLog {
  id: string;
  model: string;
  prompt_preview: string;
  cache_status: "HIT" | "MISS";
  status_code: number;
  latency_ms: number;
  prompt_tokens: number;
  completion_tokens: number;
  estimated_cost_usd: number;
  retried: boolean;
  created_at: string;
}

export interface AnalyticsData {
  summary: AnalyticsSummary;
  request_logs: RequestLog[];
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  key_prefix: string;
  rate_limit_per_min: number;
  cache_enabled: boolean;
  is_active: boolean;
  created_at: string;
}

export interface CreatedApiKey extends ApiKeyRecord {
  rawKey: string;
}

export interface ChatResult {
  reply: string;
  cacheStatus: string;
  latencyMs: string;
  rateLimitRemaining: string | null;
}

export interface EvalSummary {
  avgScoreV1: number;
  avgScoreV2: number;
  winner: "v1" | "v2" | "tie";
  totalCases: number;
  completedCases: number;
}

export type EvalCaseResult =
  | { input: string; error: string }
  | {
      input: string;
      outputA: string;
      outputB: string;
      gradeA: JudgeScore;
      gradeB: JudgeScore;
    };

export interface EvalRun {
  id: string;
  name: string;
  prompt_v1: string;
  prompt_v2: string;
  test_cases: string[];
  results: EvalCaseResult[];
  summary: EvalSummary;
  created_at: string;
}

export interface EvalRunListItem {
  id: string;
  name: string;
  summary: EvalSummary;
  created_at: string;
}

async function parseApiResponse<T>(res: Response): Promise<T> {
  if (!res.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Gateway is waking up—please retry in a few seconds.");
  }

  const data = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !data.success) {
    throw new Error(data.success ? `HTTP ${res.status}` : data.message);
  }

  return data.payload;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  return parseApiResponse<T>(res);
}

export async function sendChat(
  body: ChatRequest,
  apiKey: string,
): Promise<ChatResult> {
  const res = await fetch(`${API}/v1/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  const reply = await parseApiResponse<string>(res);

  return {
    reply,
    cacheStatus: res.headers.get("X-Cache") ?? "MISS",
    latencyMs: res.headers.get("X-Latency-Ms") ?? "0",
    rateLimitRemaining: res.headers.get("X-RateLimit-Remaining"),
  };
}
