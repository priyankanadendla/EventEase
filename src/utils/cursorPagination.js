const crypto = require('node:crypto');

function signature(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

function encodeCursor({ createdAt, id }, secret) {
  if (!secret || typeof secret !== 'string') throw new TypeError('secret is required');
  if (typeof createdAt !== 'string' || !Number.isSafeInteger(id) || id < 1) throw new TypeError('A createdAt string and positive id are required');
  const payload = Buffer.from(JSON.stringify({ createdAt, id })).toString('base64url');
  return payload + '.' + signature(payload, secret);
}

function decodeCursor(cursor, secret) {
  if (typeof cursor !== 'string' || typeof secret !== 'string' || !secret) return null;
  const parts = cursor.split('.');
  if (parts.length !== 2) return null;
  const expected = Buffer.from(signature(parts[0], secret));
  const actual = Buffer.from(parts[1]);
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;
  try {
    const value = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (typeof value.createdAt !== 'string' || !Number.isSafeInteger(value.id) || value.id < 1) return null;
    return { createdAt: value.createdAt, id: value.id };
  } catch { return null; }
}

module.exports = { encodeCursor, decodeCursor };