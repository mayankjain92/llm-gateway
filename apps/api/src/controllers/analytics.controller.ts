import type { Request, Response } from "express";
import { pool } from "../configs/db.js";

export const getAnalytics = async (req: Request, res: Response) => {
  const result = await Promise.all([
    pool.query(
      `select COUNT(*)::int AS total_requests, COUNT(*) FILTER (WHERE cache_status = 'HIT')::int AS cache_hits, COALESCE(ROUND(AVG(latency_ms)), 0)::int AS avg_latency_ms, COALESCE(SUM(estimated_cost_usd), 0)::float AS total_cost_usd FROM request_logs`,
    ),

    pool.query(
      `SELECT id, model, prompt_preview, cache_status, status_code, latency_ms, prompt_tokens, completion_tokens, estimated_cost_usd::float, retried, created_at FROM request_logs ORDER BY created_at DESC LIMIT 20`,
    ),
  ]);

  const summary = result[0].rows[0];
  if (!summary) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to fetch summary" });
  }

  const request_logs = result[1].rows;

  const cacheHitRate =
    summary.total_requests === 0
      ? 0
      : Number(
          ((summary.cache_hits / summary.total_requests) * 100).toFixed(1),
        );

  return res.status(200).json({
    success: true,
    payload: {
      summary: { ...summary, cache_hit_rate: cacheHitRate },
      request_logs: request_logs,
    },
  });
};
