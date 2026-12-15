import type { NextFunction, Request, Response } from "express";
import { redis } from "../configs/redis.js";

export const rateLimit = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.apiKey)
    return res.status(401).json({ success: false, message: "Unauthorized" });
  const bucket = Math.floor(Date.now() / 60000);
  const key = `rl:${req.apiKey.id}:${bucket}`;
  try {
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, 60);
    const limit = req.apiKey.rate_limit_per_min;
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, limit - count)));
    if (count > limit)
      return res.status(429).json({
        success: false,
        message: "Too many requests",
      });
  } catch (error) {
    return next();
  }

  return next();
};
