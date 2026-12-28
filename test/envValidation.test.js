const test = require('node:test');
const assert = require('node:assert/strict');
const { validateEnvironment } = require('../src/utils/envValidation');

test('accepts a sufficiently strong secret and valid port', () => {
  const result = validateEnvironment({ JWT_SECRET: 'x'.repeat(40), PORT: '8080', NODE_ENV: 'production' });
  assert.equal(result.valid, true);
  assert.deepEqual(result.config, { port: 8080, nodeEnv: 'production' });
});
test('reports missing or weak JWT secrets', () => {
  const result = validateEnvironment({ PORT: '3000' });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes('JWT_SECRET')));
});
test('rejects invalid ports and runtime environments', () => {
  const result = validateEnvironment({ JWT_SECRET: 'x'.repeat(40), PORT: '70000', NODE_ENV: 'staging' });
  assert.equal(result.config, null);
  assert.equal(result.errors.length, 2);
});
test('uses safe defaults for optional values', () => {
  const result = validateEnvironment({ JWT_SECRET: 'x'.repeat(32) });
  assert.deepEqual(result.config, { port: 3000, nodeEnv: 'development' });
});