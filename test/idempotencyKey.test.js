const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeIdempotencyKey, hashIdempotencyKey } = require('../src/utils/idempotencyKey');

test('trims and accepts a well-formed idempotency key', () => {
  assert.equal(normalizeIdempotencyKey('  request-1234567890  '), 'request-1234567890');
});
test('rejects short, long and unsafe keys', () => {
  assert.equal(normalizeIdempotencyKey('short'), null);
  assert.equal(normalizeIdempotencyKey('x'.repeat(129)), null);
  assert.equal(normalizeIdempotencyKey('key with spaces 123'), null);
});
test('hashes valid keys consistently without exposing raw values', () => {
  const hash = hashIdempotencyKey('request-1234567890');
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.notEqual(hash, 'request-1234567890');
  assert.equal(hash, hashIdempotencyKey('request-1234567890'));
});
test('throws when hashing invalid keys', () => {
  assert.throws(() => hashIdempotencyKey('bad'), TypeError);
});