const test = require('node:test');
const assert = require('node:assert/strict');
const { apiError, ERROR_CODES } = require('../src/utils/apiErrors');

test('maps known error codes to stable HTTP statuses', () => {
  assert.equal(apiError('VALIDATION_ERROR').status, 400);
  assert.equal(apiError('FORBIDDEN').status, 403);
  assert.equal(apiError('CONFLICT').status, 409);
  assert.equal(apiError('RATE_LIMITED').status, 429);
});
test('returns a consistent machine-readable error body', () => {
  assert.deepEqual(apiError('RESOURCE_NOT_FOUND'), { status: 404, body: { error: { code: 'RESOURCE_NOT_FOUND', message: 'The requested resource was not found.' } } });
});
test('falls back safely for unknown codes', () => {
  assert.equal(apiError('NOT_A_CODE').status, 500);
  assert.equal(apiError('NOT_A_CODE').body.error.code, 'INTERNAL_ERROR');
});
test('includes object details but ignores unsafe detail shapes', () => {
  assert.deepEqual(apiError('VALIDATION_ERROR', { field: 'email' }).body.error.details, { field: 'email' });
  assert.equal(apiError('VALIDATION_ERROR', ['secret']).body.error.details, undefined);
  assert.ok(ERROR_CODES.includes('INTERNAL_ERROR'));
});