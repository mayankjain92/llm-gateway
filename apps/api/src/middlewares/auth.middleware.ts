import type { NextFunction, Request, Response } from "express";
import crypto from "node:crypto";
import { pool } from "../configs/db.js";
import type { ApiKeyRow } from "../controllers/apiKey.controller.js";

declare global {
  namespace Express {
    interface Request {
      apiKey?: ApiKeyRow;
    }
  }
}

export const requireApiKey = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const rawKey = req.header("x-api-key");
  if (!rawKey) {
    return res.status(401).json({ success: false, message: "Missing API key" });
  }

  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
  const result = await pool.query<ApiKeyRow>(
    `SELECT id, name, key_prefix, rate_limit_per_min, cache_enabled, is_active, created_at
     FROM api_keys
     WHERE key_hash = $1 AND is_active = true`,
    [keyHash],
  );

  const row = result.rows[0];
  if (!row) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or inactive API key" });
  }

  req.apiKey = row;
  return next();
};
