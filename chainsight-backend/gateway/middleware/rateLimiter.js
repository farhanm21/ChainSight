const requests = new Map();
const WINDOW_MS = 60000;
const MAX_REQUESTS = 200;

function rateLimiter(req, res, next) {
  const key = req.ip;
  const now = Date.now();
  const windowStart = now - WINDOW_MS;
  const reqs = (requests.get(key) || []).filter(t => t > windowStart);
  if (reqs.length >= MAX_REQUESTS) {
    return res.status(429).json({ error: 'Too many requests', retryAfter: Math.ceil(WINDOW_MS / 1000) });
  }
  reqs.push(now);
  requests.set(key, reqs);
  next();
}
module.exports = { rateLimiter };
