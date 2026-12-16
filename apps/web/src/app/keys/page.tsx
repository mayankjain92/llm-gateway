"use client";

import { apiFetch, type ApiKeyRecord, type CreatedApiKey } from "@/lib/api";
import { useEffect, useState } from "react";

export default function KeysPage() {
  const [keys, setKeys] = useState<ApiKeyRecord[]>([]);
  const [name, setName] = useState("");
  const [rateLimit, setRateLimit] = useState(20);
  const [newRawKey, setNewRawKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<ApiKeyRecord[]>("/api/keys")
      .then(setKeys)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load keys"),
      )
      .finally(() => setIsLoading(false));
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    setCopied(false);
    setIsCreating(true);
    try {
      const created = await apiFetch<CreatedApiKey>("/api/keys", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          rate_limit_per_min: rateLimit,
        }),
      });
      setKeys((prev) => [created, ...prev]);
      setNewRawKey(created.rawKey);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create key");
    } finally {
      setIsCreating(false);
    }
  }

  async function toggleCache(key: ApiKeyRecord) {
    setError(null);
    try {
      const updated = await apiFetch<ApiKeyRecord>(`/api/keys/${key.id}`, {
        method: "PATCH",
        body: JSON.stringify({ cache_enabled: !key.cache_enabled }),
      });
      setKeys((prev) => prev.map((k) => (k.id === key.id ? updated : k)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update key");
    }
  }

  async function toggleActive(key: ApiKeyRecord) {
    setError(null);
    try {
      const updated = await apiFetch<ApiKeyRecord>(`/api/keys/${key.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !key.is_active }),
      });
      setKeys((prev) => prev.map((k) => (k.id === key.id ? updated : k)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update key");
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await apiFetch<unknown>(`/api/keys/${id}`, { method: "DELETE" });
      setKeys((prev) => prev.filter((k) => k.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete key");
    }
  }

  async function copyRawKey() {
    if (!newRawKey) return;
    await navigator.clipboard.writeText(newRawKey);
    setCopied(true);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1>API keys</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
          Issue scoped gateway keys, set per-minute rate limits, and toggle
          caching or access instantly.
        </p>
      </div>

      <form onSubmit={handleCreate} className="cut-panel p-5">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_160px_auto] items-end">
          <div>
            <label htmlFor="key-name" className="field-label">
              Client key name
            </label>
            <input
              id="key-name"
              type="text"
              placeholder="prod-web or support-bot"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field-input"
              required
            />
          </div>

          <div>
            <label htmlFor="rate-limit" className="field-label">
              Rate limit / min
            </label>
            <input
              id="rate-limit"
              type="number"
              min={1}
              value={rateLimit}
              onChange={(e) => setRateLimit(Number(e.target.value))}
              className="field-input mono-val"
            />
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="key-btn key-btn-primary"
          >
            {isCreating ? "Creating…" : "Create key"}
          </button>
        </div>
      </form>

      {newRawKey && (
        <div className="graphite-panel p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium">
              Copy this key now: it is hashed with SHA-256 and will not be shown
              again.
            </p>
            <button type="button" onClick={copyRawKey} className="key-btn">
              {copied ? "Copied" : "Copy key"}
            </button>
          </div>
          <code
            className="mono-val block break-all p-3 rounded"
            style={{
              background: "var(--color-graphite-2)",
              color: "var(--color-accent-2)",
            }}
          >
            {newRawKey}
          </code>
        </div>
      )}

      {error && <p className="status-error">{error}</p>}

      <section className="cut-panel overflow-hidden">
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{
            borderBottom: "var(--rule-hair) solid var(--color-rule)",
          }}
        >
          <h2>Issued keys</h2>
          <span className="mono-val" style={{ color: "var(--color-muted)" }}>
            {keys.length} total
          </span>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            <div className="skeleton-block w-full" />
            <div className="skeleton-block w-full" />
          </div>
        ) : keys.length === 0 ? (
          <div className="p-8 text-center">
            <p style={{ color: "var(--color-muted)" }}>
              No API keys yet. Create your first key above to call{" "}
              <span className="mono-val">/v1/chat</span>.
            </p>
          </div>
        ) : (
          <div className="ledger-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Prefix</th>
                  <th>Limit / min</th>
                  <th>Cache</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id}>
                    <td className="font-medium">{k.name}</td>
                    <td className="mono-val">{k.key_prefix}…</td>
                    <td className="mono-val">{k.rate_limit_per_min}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => toggleCache(k)}
                        className="key-btn"
                      >
                        <span
                          className={
                            k.cache_enabled ? "status-hit" : "status-miss"
                          }
                        >
                          {k.cache_enabled ? "Enabled" : "Bypass"}
                        </span>
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => toggleActive(k)}
                        className="key-btn"
                      >
                        <span
                          className={
                            k.is_active ? "status-ok" : "status-error"
                          }
                        >
                          {k.is_active ? "Active" : "Disabled"}
                        </span>
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleDelete(k.id)}
                        className="key-btn key-btn-danger"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
