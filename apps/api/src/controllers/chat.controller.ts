import { createHash } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { ChatRequestSchema } from "@llm-gateway/shared";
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
}) {
  pool
    .query(
      `INSERT INTO request_logs
        (api_key_id, model, prompt_preview, cache_status, status_code, latency_ms, prompt_tokens, completion_tokens, estimated_cost_usd, retried)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, false)`,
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
      ],
    )
    .catch((err) => console.error("[request_logs] insert failed:", err));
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
    .update(`${prompt.trim()}:${jsonMode}`)
    .digest("hex");
  const cacheKey = `cache:${model}:${hash}`;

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
    config: { temperature },
  });

  const text = result.text ?? "";
  const promptTokens = result.usageMetadata?.promptTokenCount ?? 0;
  const completionTokens = result.usageMetadata?.candidatesTokenCount ?? 0;
  const costUsd = (promptTokens * 0.1 + completionTokens * 0.4) / 1_000_000;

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
  });

  return res.status(200).json({ success: true, payload: text });
};
