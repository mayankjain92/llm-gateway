const API = process.env.API_URL ?? "http://localhost:5000";

async function chat(apiKey: string, prompt: string, jsonMode = false) {
  const res = await fetch(`${API}/v1/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": apiKey },
    body: JSON.stringify({ model: "gemini-3.5-flash-lite", prompt, jsonMode, temperature: 0.2 }),
  });
  return {
    status: res.status,
    cache: res.headers.get("X-Cache") ?? "NONE",
    latencyMs: Number(res.headers.get("X-Latency-Ms") ?? 0),
  };
}

async function main() {
  const keyRes = await fetch(`${API}/api/keys`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: `bench-${Date.now()}`, rate_limit_per_min: 3 }),
  });
  const keyJson = (await keyRes.json()) as { success: boolean; payload: { id: string; rawKey: string } };
  const { id, rawKey } = keyJson.payload;

  const uniquePrompt = `Say "pong" in one word (${Date.now()})`;
  const miss = await chat(rawKey, uniquePrompt);
  const hit = await chat(rawKey, uniquePrompt);
  const jsonCheck = await chat(rawKey, `Return {"status":"ok"} as JSON`, true);
  const rateLimitCheck = await chat(rawKey, uniquePrompt);

  await fetch(`${API}/api/keys/${id}`, { method: "DELETE" });

  console.log({
    cacheMiss: `${miss.cache} (${miss.latencyMs} ms, HTTP ${miss.status})`,
    cacheHit: `${hit.cache} (${hit.latencyMs} ms, HTTP ${hit.status})`,
    speedup: hit.latencyMs > 0 ? `${(miss.latencyMs / hit.latencyMs).toFixed(1)}x` : "N/A",
    jsonModePassed: jsonCheck.status === 200,
    rateLimitTriggered429: rateLimitCheck.status === 429,
  });
}

main().catch(console.error);
