"use client";

import { type AnalyticsData, apiFetch } from "@/lib/api";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export default function AnalyticsPage() {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res: AnalyticsData = await apiFetch(`/api/analytics`);
      setAnalyticsData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return (
    <div className="space-y-6">
      <section className="cut-panel p-6 space-y-4" aria-label="Application overview">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h1>AI API Gateway &amp; Prompt Eval Studio</h1>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              A proxy in front of Google Gemini that enforces SHA-256 API key
              auth, Redis rate limiting and exact-match caching, structured JSON
              auto-retry, and A/B prompt evaluation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/playground" className="key-btn key-btn-primary">
              Open Playground
            </Link>
            <Link href="/keys" className="key-btn">
              Create API Key
            </Link>
          </div>
        </div>

        <div
          className="px-3 py-2 text-xs mono-val overflow-x-auto"
          style={{
            backgroundColor: "var(--color-paper-2)",
            border: "var(--rule-hair) solid var(--color-rule)",
            borderRadius: "var(--radius-input)",
            color: "var(--color-ink-2)",
          }}
        >
          x-api-key Auth (Postgres) -&gt; Rate Limit (Redis) -&gt; Cache Lookup
          (Redis) -&gt; Gemini + 1x JSON Retry -&gt; Async Logs (Postgres)
        </div>
      </section>

      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        aria-label="Core capabilities"
      >
        <Link href="/keys" className="cut-panel p-4 block space-y-1.5">
          <h2 className="text-sm font-semibold">API Keys</h2>
          <p className="text-xs" style={{ color: "var(--color-muted)" }}>
            Issue scoped keys stored as SHA-256 hashes, set per-minute rate
            limits, and toggle caching.
          </p>
        </Link>
        <Link href="/playground" className="cut-panel p-4 block space-y-1.5">
          <h2 className="text-sm font-semibold">Live Playground</h2>
          <p className="text-xs" style={{ color: "var(--color-muted)" }}>
            Send the same prompt twice to watch X-Cache flip from MISS to HIT
            and test 429 limits.
          </p>
        </Link>
        <Link href="/evals" className="cut-panel p-4 block space-y-1.5">
          <h2 className="text-sm font-semibold">Eval Studio</h2>
          <p className="text-xs" style={{ color: "var(--color-muted)" }}>
            Compare Prompt V1 vs V2 against JSON test cases with LLM-as-a-Judge
            scoring.
          </p>
        </Link>
        <a href="#telemetry" className="cut-panel p-4 block space-y-1.5">
          <h2 className="text-sm font-semibold">Gateway Analytics</h2>
          <p className="text-xs" style={{ color: "var(--color-muted)" }}>
            Inspect live request throughput, cache hit rate, latency, and token
            spend below.
          </p>
        </a>
      </section>

      <div id="telemetry" className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div>
          <h2>Gateway analytics</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
            Live request throughput, Redis cache hit rate, latency, and token
            spend across your gateway.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchAnalytics}
          disabled={isLoading}
          className="key-btn"
        >
          {isLoading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {isLoading && !analyticsData && (
        <div className="space-y-4">
          <div className="kpi-strip">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="kpi-cell space-y-2">
                <div className="skeleton-block w-24" />
                <div className="skeleton-block w-16 h-7" />
              </div>
            ))}
          </div>
          <div className="cut-panel p-6 space-y-3">
            <div className="skeleton-block w-40" />
            <div className="skeleton-block w-full" />
            <div className="skeleton-block w-full" />
          </div>
        </div>
      )}

      {error && (
        <div className="cut-panel p-5 flex items-center justify-between gap-4">
          <p className="status-error">{error}</p>
          <button type="button" onClick={fetchAnalytics} className="key-btn">
            Retry
          </button>
        </div>
      )}

      {analyticsData && (
        <>
          <section className="kpi-strip" aria-label="Gateway summary">
            <div className="kpi-cell">
              <p className="kpi-label">Total requests</p>
              <p className="kpi-value">
                {analyticsData.summary.total_requests}
              </p>
            </div>
            <div className="kpi-cell">
              <p className="kpi-label">Cache hit rate</p>
              <p className="kpi-value">
                {analyticsData.summary.cache_hit_rate}%
              </p>
            </div>
            <div className="kpi-cell">
              <p className="kpi-label">Average latency</p>
              <p className="kpi-value">
                {analyticsData.summary.avg_latency_ms} ms
              </p>
            </div>
            <div className="kpi-cell">
              <p className="kpi-label">Total cost</p>
              <p className="kpi-value">
                ${analyticsData.summary.total_cost_usd.toFixed(4)}
              </p>
            </div>
          </section>

          <section className="cut-panel overflow-hidden">
            <div
              className="flex items-center justify-between px-4 py-3"
              style={{
                borderBottom: "var(--rule-hair) solid var(--color-rule)",
              }}
            >
              <h2>Request telemetry ledger</h2>
              <span className="mono-val" style={{ color: "var(--color-muted)" }}>
                Latest {analyticsData.request_logs.length} events
              </span>
            </div>

            {analyticsData.request_logs.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p style={{ color: "var(--color-muted)" }}>
                  No gateway requests logged yet.
                </p>
                <Link href="/playground" className="key-btn key-btn-primary">
                  Open Playground
                </Link>
              </div>
            ) : (
              <div className="ledger-wrap">
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th>Prompt preview</th>
                      <th>Cache</th>
                      <th>Status</th>
                      <th>Latency</th>
                      <th>Tokens</th>
                      <th>Cost</th>
                      <th>Retry</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analyticsData.request_logs.map((log) => (
                      <tr key={log.id}>
                        <td className="mono-val">{log.model}</td>
                        <td className="max-w-xs truncate">
                          {log.prompt_preview}
                        </td>
                        <td>
                          <span
                            className={
                              log.cache_status === "HIT"
                                ? "status-hit"
                                : "status-miss"
                            }
                          >
                            {log.cache_status}
                          </span>
                        </td>
                        <td className="mono-val">{log.status_code}</td>
                        <td className="mono-val">{log.latency_ms} ms</td>
                        <td className="mono-val">
                          {log.prompt_tokens + log.completion_tokens}
                        </td>
                        <td className="mono-val">
                          ${log.estimated_cost_usd.toFixed(5)}
                        </td>
                        <td>
                          <span
                            className={
                              log.retried ? "status-hit" : "status-miss"
                            }
                          >
                            {log.retried ? "Retried" : "Direct"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
