import { CreateApiKeySchema, UpdateApiKeySchema } from "@llm-gateway/shared";
import type { Request, Response } from "express";
import crypto from "node:crypto";
import { z } from "zod";
import { pool } from "../configs/db.js";

export interface ApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  rate_limit_per_min: number;
  cache_enabled: boolean;
  is_active: boolean;
  created_at: Date;
}

export const createApiKey = async (req: Request, res: Response) => {
  const parsed = CreateApiKeySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Invalid input" });
  }

  const rawKey = `gw_live_${crypto.randomBytes(24).toString("hex")}`;
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
  const keyPrefix = rawKey.slice(0, 12);

  const result = await pool.query<ApiKeyRow>(
    `INSERT INTO api_keys (name, key_hash, key_prefix, rate_limit_per_min, cache_enabled)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, key_prefix, rate_limit_per_min, cache_enabled, is_active, created_at`,
    [
      parsed.data.name,
      keyHash,
      keyPrefix,
      parsed.data.rate_limit_per_min ?? 20,
      parsed.data.cache_enabled ?? true,
    ],
  );

  const row = result.rows[0];
  if (!row) {
    return res.status(500).json({ success: false, message: "Failed to create API key" });
  }

  return res.status(201).json({ success: true, payload: { ...row, rawKey } });
};

export const listApiKeys = async (_req: Request, res: Response) => {
  const result = await pool.query<ApiKeyRow>(
    `SELECT id, name, key_prefix, rate_limit_per_min, cache_enabled, is_active, created_at
     FROM api_keys
     ORDER BY created_at DESC`,
  );

  return res.status(200).json({ success: true, payload: result.rows });
};

export const updateApiKeys = async (req: Request, res: Response) => {
  const id = z.string().uuid().safeParse(req.params.id);
  const body = UpdateApiKeySchema.safeParse(req.body);
  if (!id.success || !body.success) {
    return res.status(400).json({ success: false, message: "Invalid input" });
  }

  const result = await pool.query<ApiKeyRow>(
    `UPDATE api_keys
     SET rate_limit_per_min = COALESCE($1, rate_limit_per_min),
         cache_enabled = COALESCE($2, cache_enabled),
         is_active = COALESCE($3, is_active)
     WHERE id = $4
     RETURNING id, name, key_prefix, rate_limit_per_min, cache_enabled, is_active, created_at`,
    [
      body.data.rate_limit_per_min ?? null,
      body.data.cache_enabled ?? null,
      body.data.isActive ?? null,
      id.data,
    ],
  );

  const row = result.rows[0];
  if (!row) {
    return res.status(404).json({ success: false, message: "API key not found" });
  }

  return res.status(200).json({ success: true, payload: row });
};

export const deleteApiKey = async (req: Request, res: Response) => {
  const id = z.string().uuid().safeParse(req.params.id);
  if (!id.success) {
    return res.status(400).json({ success: false, message: "Invalid API key ID" });
  }

  const result = await pool.query(`DELETE FROM api_keys WHERE id = $1`, [id.data]);
  if (result.rowCount === 0) {
    return res.status(404).json({ success: false, message: "API key not found" });
  }

  return res.status(200).json({ success: true, payload: { deleted: true } });
};
