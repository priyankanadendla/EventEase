const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeEmail, maskEmail } = require('../src/utils/email');

test('normalizes valid email addresses', () => assert.equal(normalizeEmail('  Priya@Example.COM '), 'priya@example.com'));
test('rejects malformed and oversized email addresses', () => {
  assert.equal(normalizeEmail('missing-at.example.com'), null);
  assert.equal(normalizeEmail('a@b'), null);
  assert.equal(normalizeEmail('x'.repeat(250) + '@a.com'), null);
});
test('masks local parts without exposing full addresses', () => {
  assert.equal(maskEmail('priyanka@example.com'), 'pr***@example.com');
  assert.equal(maskEmail('a@example.com'), 'a***@example.com');
});
test('handles non-string values safely', () => assert.equal(maskEmail(null), null));