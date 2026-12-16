"use client";

import { sendChat, type ChatResult } from "@/lib/api";
import { useState } from "react";

export default function PlaygroundPage() {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("gemini-3.5-flash-lite");
  const [prompt, setPrompt] = useState("");
  const [jsonMode, setJsonMode] = useState(false);
  const [result, setResult] = useState<ChatResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const res = await sendChat(
        { model, prompt, jsonMode, temperature: 0.7 },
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
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Playground</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">API Key</label>
          <input
            type="text"
            placeholder="gw_live_..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="w-full rounded border px-3 py-2 font-mono text-sm"
            required
          />
        </div>

        <div className="flex items-center gap-4">
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium">Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded border px-3 py-2 text-sm"
            >
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
              <option value="gemini-2.5-flash">gemini-2.5-flash</option>
            </select>
          </div>

          <label className="mt-5 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={jsonMode}
              onChange={(e) => setJsonMode(e.target.checked)}
            />
            JSON Mode
          </label>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Prompt</label>
          <textarea
            rows={4}
            placeholder="Enter your prompt..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full rounded border px-3 py-2 text-sm"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {isLoading ? "Sending..." : "Send"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && (
        <div className="space-y-3 rounded border p-4">
          <div className="flex gap-4 text-xs font-semibold">
            <span
              className={
                result.cacheStatus === "HIT"
                  ? "text-green-600"
                  : "text-amber-600"
              }
            >
              X-Cache: {result.cacheStatus}
            </span>
            <span>X-Latency-Ms: {result.latencyMs} ms</span>
          </div>
          <pre className="whitespace-pre-wrap text-sm">{result.reply}</pre>
        </div>
      )}
    </div>
  );
}
