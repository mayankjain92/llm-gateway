import type { NextFunction, Request, Response } from "express";
import { redis } from "../configs/redis.js";

async function applyFixedWindowLimit(
  key: string,
  limit: number,
  windowSec: number,
  res: Response,
  next: NextFunction,
) {
  try {
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, windowSec);
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, limit - count)));
    if (count > limit)
      return res.status(429).json({
        success: false,
        message: "Too many requests",
      });
  } catch {
    return next();
  }

  return next();
}

export const rateLimit = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.apiKey)
    return res.status(401).json({ success: false, message: "Unauthorized" });
  const bucket = Math.floor(Date.now() / 60000);
  const key = `rl:${req.apiKey.id}:${bucket}`;
  return applyFixedWindowLimit(
    key,
    req.apiKey.rate_limit_per_min,
    60,
    res,
    next,
  );
};

export function ipRateLimit(limit: number, windowSec: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const bucket = Math.floor(Date.now() / (windowSec * 1000));
    const ip = req.ip ?? "unknown";
    const key = `rl:ip:${req.baseUrl}:${ip}:${bucket}`;
    return applyFixedWindowLimit(key, limit, windowSec, res, next);
  };
}
