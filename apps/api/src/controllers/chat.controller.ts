import { createHash } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { calculateCost, ChatRequestSchema } from "@llm-gateway/shared";
import type { Request, Response } from "express";
import { pool } from "../configs/db.js";
import { redis } from "../configs/redis.js";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

function logRequest(params: {
  apiKeyId: string;
  model: string;
  prompt: string;
  cacheStatus: "HIT" | "MISS";
  statusCode: number;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  retries: boolean;
}) {
  pool
    .query(
      `INSERT INTO request_logs
        (api_key_id, model, prompt_preview, cache_status, status_code, latency_ms, prompt_tokens, completion_tokens, estimated_cost_usd, retried)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        params.apiKeyId,
        params.model,
        params.prompt.slice(0, 120),
        params.cacheStatus,
        params.statusCode,
        params.latencyMs,
        params.promptTokens,
        params.completionTokens,
        params.costUsd,
        params.retries,
      ],
    )
    .catch((err) => console.error("[request_logs] insert failed:", err));
}

function tryParseJson(
  raw: string,
): { ok: true } | { ok: false; error: string } {
  try {
    JSON.parse(raw);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export const handleChat = async (req: Request, res: Response) => {
  const start = Date.now();

  if (!req.apiKey) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const parsed = ChatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Invalid input" });
  }

  const { prompt, model, temperature, jsonMode } = parsed.data;
  const hash = createHash("sha256")
    .update(`${prompt.trim()}:${jsonMode}:${temperature}`)
    .digest("hex");
  const cacheKey = `cache:${req.apiKey.id}:${model}:${hash}`;

  if (req.apiKey.cache_enabled) {
    try {
      const cached = await redis.get(cacheKey);
      if (cached !== null) {
        const latencyMs = Date.now() - start;
        res.setHeader("X-Cache", "HIT");
        res.setHeader("X-Latency-Ms", String(latencyMs));

        logRequest({
          apiKeyId: req.apiKey.id,
          model,
          prompt,
          cacheStatus: "HIT",
          statusCode: 200,
          latencyMs,
          promptTokens: 0,
          completionTokens: 0,
          costUsd: 0,
          retries: false,
        });

        return res.status(200).json({ success: true, payload: cached });
      }
    } catch {
      // Fail open if Redis is unavailable
    }
  }

  const result = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      temperature,
      ...(jsonMode ? { responseMimeType: "application/json" } : {}),
    },
  });

  let text = result.text ?? "";
  let promptTokens = result.usageMetadata?.promptTokenCount ?? 0;
  let completionTokens = result.usageMetadata?.candidatesTokenCount ?? 0;
  let costUsd = calculateCost(model, promptTokens, completionTokens);

  let retries = false;
  if (jsonMode && !tryParseJson(text).ok) {
    retries = true;
    const fix = await ai.models.generateContent({
      model,
      contents: `Fix to valid JSON:\n${text}`,
      config: { responseMimeType: "application/json" },
    });
    text = fix.text ?? "";
    promptTokens += fix.usageMetadata?.promptTokenCount ?? 0;
    completionTokens += fix.usageMetadata?.candidatesTokenCount ?? 0;
    costUsd = calculateCost(model, promptTokens, completionTokens);
  }

  if (jsonMode && !tryParseJson(text).ok) {
    const latencyMs = Date.now() - start;
    logRequest({
      apiKeyId: req.apiKey.id,
      model,
      prompt,
      cacheStatus: "MISS",
      statusCode: 502,
      latencyMs,
      promptTokens,
      completionTokens,
      costUsd,
      retries: true,
    });
    return res
      .status(502)
      .json({ success: false, message: "Model failed to return valid JSON" });
  }

  if (req.apiKey.cache_enabled) {
    try {
      await redis.set(cacheKey, text, "EX", 3600);
    } catch {
      // Fail open if Redis is unavailable
    }
  }

  const latencyMs = Date.now() - start;
  res.setHeader("X-Cache", "MISS");
  res.setHeader("X-Latency-Ms", String(latencyMs));

  logRequest({
    apiKeyId: req.apiKey.id,
    model,
    prompt,
    cacheStatus: "MISS",
    statusCode: 200,
    latencyMs,
    promptTokens,
    completionTokens,
    costUsd,
    retries,
  });

  return res.status(200).json({ success: true, payload: text });
};
