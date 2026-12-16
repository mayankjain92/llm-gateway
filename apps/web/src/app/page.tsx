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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Gateway analytics</h1>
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
