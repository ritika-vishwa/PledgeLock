import type { NextFunction, Request, Response } from 'express';
import { sendError } from './auth.js';

interface Bucket {
  timestamps: number[];
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, Bucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;

    const bucket = buckets.get(ip) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

    if (bucket.timestamps.length >= maxRequests) {
      const retryAfterSec = Math.ceil((bucket.timestamps[0] + windowMs - now) / 1000);
      res.setHeader('Retry-After', String(Math.max(1, retryAfterSec)));
      sendError(
        res,
        429,
        'RATE_LIMIT_EXCEEDED',
        `Public verification is rate-limited to ${maxRequests} requests per minute per IP.`,
        { limit: maxRequests, retryAfterSeconds: Math.max(1, retryAfterSec) },
      );
      return;
    }

    bucket.timestamps.push(now);
    buckets.set(ip, bucket);
    next();
  };
}
