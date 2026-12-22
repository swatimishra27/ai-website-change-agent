// Tiny in-memory rate limiter (per IP, fixed window). Fine for one server instance.
export function createRateLimiter({ windowMs = 60_000, max = 5 } = {}) {
  const hits = new Map();
  return function rateLimit(req, res, next) {
    const now = Date.now();
    const key = req.ip || 'unknown';
    const entry = hits.get(key);
    if (!entry || now >= entry.reset) {
      hits.set(key, { count: 1, reset: now + windowMs });
      return next();
    }
    if (++entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)));
      return res.status(429).json({ ok: false, message: 'Too many messages. Please wait a minute and try again.' });
    }
    next();
  };
}
