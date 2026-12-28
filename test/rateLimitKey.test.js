const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveRateLimitKey } = require('../src/middleware/rateLimitKey');

test('uses authenticated user identity when available', () => {
  assert.equal(resolveRateLimitKey({ user: { id: 7 }, ip: '127.0.0.1' }), 'user:7');
});
test('uses forwarded address only when proxy trust is enabled', () => {
  const req = { headers: { 'x-forwarded-for': '203.0.113.5, 10.0.0.1' }, ip: '10.0.0.2' };
  assert.equal(resolveRateLimitKey(req), 'ip:10.0.0.2');
  assert.equal(resolveRateLimitKey(req, { trustProxy: true }), 'ip:203.0.113.5');
});
test('falls back to socket address and bounds forwarded values', () => {
  assert.equal(resolveRateLimitKey({ socket: { remoteAddress: '::1' } }), 'ip:::1');
  assert.equal(resolveRateLimitKey({ headers: { 'x-forwarded-for': 'x'.repeat(65) }, ip: 'safe' }, { trustProxy: true }), 'ip:safe');
});
test('rejects missing request objects', () => {
  assert.throws(() => resolveRateLimitKey(null), TypeError);
});