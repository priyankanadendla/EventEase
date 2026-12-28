'use strict';

function createRateLimiter(options = {}) {
  const windowMs = options.windowMs ?? 15 * 60 * 1000;
  const max = options.max ?? 5;
  const now = options.now ?? Date.now;
  const keyGenerator = options.keyGenerator ?? (req => req.ip || req.socket?.remoteAddress || 'unknown');

  if (!Number.isSafeInteger(windowMs) || windowMs <= 0) throw new TypeError('windowMs must be a positive integer.');
  if (!Number.isSafeInteger(max) || max <= 0) throw new TypeError('max must be a positive integer.');
  if (typeof keyGenerator !== 'function' || typeof now !== 'function') throw new TypeError('keyGenerator and now must be functions.');

  const buckets = new Map();

  function middleware(req, res, next) {
    const key = String(keyGenerator(req));
    const time = now();
    let bucket = buckets.get(key);

    if (!bucket || time >= bucket.resetAt) {
      bucket = { count: 0, resetAt: time + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    if (bucket.count > max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - time) / 1000));
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }

    return next();
  }

  middleware.reset = key => buckets.delete(String(key));
  middleware.clear = () => buckets.clear();
  return middleware;
}

module.exports = { createRateLimiter };
