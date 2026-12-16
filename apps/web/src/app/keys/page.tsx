"use client";

import { apiFetch, type ApiKeyRecord, type CreatedApiKey } from "@/lib/api";
import { useEffect, useState } from "react";

export default function KeysPage() {
  const [keys, setKeys] = useState<ApiKeyRecord[]>([]);
  const [name, setName] = useState("");
  const [rateLimit, setRateLimit] = useState(20);
  const [newRawKey, setNewRawKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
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

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">API Keys</h1>

      <form onSubmit={handleCreate} className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Key name (e.g. prod-web)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 rounded border px-3 py-2"
          required
        />
        <input
          type="number"
          min={1}
          value={rateLimit}
          onChange={(e) => setRateLimit(Number(e.target.value))}
          className="w-28 rounded border px-3 py-2"
        />
        <button
          type="submit"
          className="rounded bg-black px-4 py-2 text-white"
        >
          Create Key
        </button>
      </form>

      {newRawKey && (
        <div className="rounded border border-green-500 bg-green-50 p-4 text-sm text-green-900">
          <p className="font-semibold">
            Copy this key now — it will not be shown again:
          </p>
          <code className="mt-1 block break-all font-mono">{newRawKey}</code>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
      {isLoading && <p className="text-sm text-gray-500">Loading...</p>}

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b text-gray-500">
            <th className="p-2">Name</th>
            <th className="p-2">Prefix</th>
            <th className="p-2">Limit/min</th>
            <th className="p-2">Cache</th>
            <th className="p-2">Status</th>
            <th className="p-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => (
            <tr key={k.id} className="border-t">
              <td className="p-2 font-medium">{k.name}</td>
              <td className="p-2 font-mono">{k.key_prefix}...</td>
              <td className="p-2">{k.rate_limit_per_min}</td>
              <td className="p-2">
                <button
                  type="button"
                  onClick={() => toggleCache(k)}
                  className="rounded border px-2 py-1 text-xs"
                >
                  {k.cache_enabled ? "ON" : "OFF"}
                </button>
              </td>
              <td className="p-2">
                <button
                  type="button"
                  onClick={() => toggleActive(k)}
                  className="rounded border px-2 py-1 text-xs"
                >
                  {k.is_active ? "Active" : "Disabled"}
                </button>
              </td>
              <td className="p-2">
                <button
                  type="button"
                  onClick={() => handleDelete(k.id)}
                  className="rounded border border-red-300 px-2 py-1 text-xs text-red-600"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
