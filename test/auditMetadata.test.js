const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeAuditMetadata } = require('../src/services/auditMetadata');

test('redacts credentials, tokens, cookies and email fields recursively', () => {
  assert.deepEqual(sanitizeAuditMetadata({ actor: 'admin', password: 'pw', nested: { accessToken: 'abc', email: 'a@b.com' } }),
    { actor: 'admin', password: '[Redacted]', nested: { accessToken: '[Redacted]', email: '[Redacted]' } });
});
test('limits string length and collection size', () => {
  assert.equal(sanitizeAuditMetadata({ value: 'abcdef' }, { maxStringLength: 3 }).value, 'abc');
  assert.equal(Object.keys(sanitizeAuditMetadata(Object.fromEntries(Array.from({ length: 60 }, (_, i) => ['k' + i, i])))).length, 50);
});
test('bounds nested structures', () => {
  assert.deepEqual(sanitizeAuditMetadata({ a: { b: { c: { d: 1 } } } }, { maxDepth: 2 }), { a: { b: '[Max depth]' } });
});
test('rejects invalid limits and normalizes unsupported root values', () => {
  assert.deepEqual(sanitizeAuditMetadata('secret'), {});
  assert.throws(() => sanitizeAuditMetadata({}, { maxDepth: -1 }), TypeError);
});