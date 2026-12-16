"use client";

import { sendChat, type ChatResult } from "@/lib/api";
import type { ChatRequest } from "@llm-gateway/shared";
import { useState } from "react";

export default function PlaygroundPage() {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState<ChatRequest["model"]>(
    "gemini-3.5-flash-lite",
  );
  const [prompt, setPrompt] = useState("");
  const [jsonMode, setJsonMode] = useState(false);
  const [temperature, setTemperature] = useState(0.7);
  const [result, setResult] = useState<ChatResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const res = await sendChat(
        { model, prompt, jsonMode, temperature },
        apiKey.trim(),
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1>Gateway playground</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
          Send live requests through <span className="mono-val">/v1/chat</span>{" "}
          to inspect Redis cache hits, latency headers, and JSON auto-repair.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
        <form onSubmit={handleSubmit} className="cut-panel p-5 space-y-4">
          <div>
            <label htmlFor="pg-key" className="field-label">
              Gateway API key
            </label>
            <input
              id="pg-key"
              type="text"
              placeholder="gw_live_…"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="field-input mono-val"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pg-model" className="field-label">
                Model
              </label>
              <select
                id="pg-model"
                value={model}
                onChange={(e) =>
                  setModel(e.target.value as ChatRequest["model"])
                }
                className="field-input"
              >
                <option value="gemini-3.5-flash-lite">
                  gemini-3.5-flash-lite
                </option>
                <option value="gemini-3.1-flash-lite">
                  gemini-3.1-flash-lite
                </option>
                <option value="gemini-3.8-flash">gemini-3.8-flash</option>
                <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
              </select>
            </div>

            <div>
              <label htmlFor="pg-temp" className="field-label">
                Temperature
              </label>
              <input
                id="pg-temp"
                type="number"
                step={0.1}
                min={0}
                max={2}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="field-input mono-val"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pg-prompt" className="field-label">
              Prompt
            </label>
            <textarea
              id="pg-prompt"
              rows={5}
              placeholder="Explain Redis caching in one sentence."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="field-input"
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={jsonMode}
                onChange={(e) => setJsonMode(e.target.checked)}
              />
              <span>Enforce JSON mode with 1x auto-retry</span>
            </label>

            <button
              type="submit"
              disabled={isLoading}
              className="key-btn key-btn-primary"
            >
              {isLoading ? "Sending…" : "Send request"}
            </button>
          </div>
        </form>

        <section className="graphite-panel p-5 space-y-4 min-h-[340px] flex flex-col">
          <div
            className="flex flex-wrap items-center justify-between gap-3 pb-3"
            style={{
              borderBottom: "var(--rule-hair) solid var(--color-graphite-2)",
            }}
          >
            <span className="text-sm font-medium">Response telemetry</span>
            {result && (
              <div className="flex items-center gap-4 mono-val">
                <span
                  style={{
                    color:
                      result.cacheStatus === "HIT"
                        ? "var(--color-accent-2)"
                        : "var(--color-graphite-muted)",
                  }}
                >
                  X-Cache: {result.cacheStatus}
                </span>
                <span>X-Latency-Ms: {result.latencyMs} ms</span>
                {result.rateLimitRemaining !== null && (
                  <span>
                    X-RateLimit-Remaining: {result.rateLimitRemaining}
                  </span>
                )}
              </div>
            )}
          </div>

          {error && <p className="status-error">{error}</p>}

          {!result && !error && (
            <p
              className="text-sm my-auto"
              style={{ color: "var(--color-graphite-muted)" }}
            >
              Submit a prompt on the left. Send the exact same prompt twice to
              observe <span className="mono-val">MISS</span> turn into{" "}
              <span className="mono-val">HIT</span>.
            </p>
          )}

          {result && (
            <pre className="mono-val whitespace-pre-wrap leading-relaxed text-sm overflow-x-auto">
              {result.reply}
            </pre>
          )}
        </section>
      </div>
    </div>
  );
}
