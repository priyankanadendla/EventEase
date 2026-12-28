function resolveRateLimitKey(req, { trustProxy = false } = {}) {
  if (!req || typeof req !== 'object') throw new TypeError('request is required');
  const userId = req.user && req.user.id;
  if (Number.isSafeInteger(userId) && userId > 0) return 'user:' + userId;
  if (trustProxy && typeof req.headers?.['x-forwarded-for'] === 'string') {
    const first = req.headers['x-forwarded-for'].split(',')[0].trim();
    if (first && first.length <= 64) return 'ip:' + first;
  }
  const address = typeof req.ip === 'string' && req.ip ? req.ip : req.socket?.remoteAddress;
  return 'ip:' + (typeof address === 'string' && address ? address : 'unknown');
}

module.exports = { resolveRateLimitKey };