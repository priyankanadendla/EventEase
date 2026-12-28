const crypto = require('node:crypto');

function sign(payload, secret) {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

function createCheckInToken({ registrationId, eventId, expiresAt }, secret) {
  if (!secret || typeof secret !== 'string') throw new TypeError('A signing secret is required');
  if (!Number.isSafeInteger(registrationId) || registrationId < 1 || !Number.isSafeInteger(eventId) || eventId < 1) {
    throw new TypeError('Valid registrationId and eventId are required');
  }
  const expiry = new Date(expiresAt).getTime();
  if (!Number.isFinite(expiry)) throw new TypeError('A valid expiresAt value is required');
  const payload = Buffer.from(JSON.stringify({ registrationId, eventId, exp: expiry })).toString('base64url');
  return payload + '.' + sign(payload, secret);
}

function verifyCheckInToken(token, secret, now = Date.now()) {
  if (typeof token !== 'string' || !secret || typeof secret !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const expected = Buffer.from(sign(parts[0], secret));
  const actual = Buffer.from(parts[1]);
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;
  try {
    const data = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (!Number.isSafeInteger(data.registrationId) || !Number.isSafeInteger(data.eventId) || !Number.isFinite(data.exp) || data.exp <= now) return null;
    return { registrationId: data.registrationId, eventId: data.eventId, expiresAt: new Date(data.exp).toISOString() };
  } catch {
    return null;
  }
}

module.exports = { createCheckInToken, verifyCheckInToken };