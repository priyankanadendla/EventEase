const crypto = require('node:crypto');

function normalizeIdempotencyKey(value) {
  if (typeof value !== 'string') return null;
  const key = value.trim();
  if (key.length < 16 || key.length > 128 || !/^[A-Za-z0-9._:-]+$/.test(key)) return null;
  return key;
}

function hashIdempotencyKey(value) {
  const key = normalizeIdempotencyKey(value);
  if (!key) throw new TypeError('A valid idempotency key is required');
  return crypto.createHash('sha256').update(key).digest('hex');
}

module.exports = { normalizeIdempotencyKey, hashIdempotencyKey };