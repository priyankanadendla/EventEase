const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluatePassword } = require('../src/utils/passwordPolicy');

test('accepts a password meeting all policy rules', () => assert.equal(evaluatePassword('Strong#Pass123').valid, true));
test('reports missing character classes', () => {
  const result = evaluatePassword('password');
  assert.equal(result.valid, false);
  assert.ok(result.errors.length >= 3);
});
test('enforces bcrypt UTF-8 byte limit', () => assert.ok(evaluatePassword('界'.repeat(25)).errors.some(x => x.includes('72 UTF-8 bytes'))));
test('rejects non-string input', () => assert.equal(evaluatePassword(null).valid, false));