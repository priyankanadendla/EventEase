'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateRegistrationInput } = require('../src/utils/registrationValidation');

test('normalizes valid registration data', () => {
  const result = validateRegistrationInput({ name: '  Priya  ', email: ' TEST@EXAMPLE.COM ', password: 'password123' });
  assert.equal(result.valid, true);
  assert.deepEqual(result.value, { name: 'Priya', email: 'test@example.com', password: 'password123' });
});

test('rejects short names and malformed email addresses', () => {
  assert.equal(validateRegistrationInput({ name: 'P', email: 'a@b.com', password: 'password123' }).field, 'name');
  assert.equal(validateRegistrationInput({ name: 'Priya', email: 'not-an-email', password: 'password123' }).field, 'email');
});

test('enforces bcrypt UTF-8 byte limit', () => {
  const result = validateRegistrationInput({ name: 'Priya', email: 'a@b.com', password: '😀'.repeat(19) });
  assert.equal(result.valid, false);
  assert.equal(result.field, 'password');
});

test('rejects missing and non-string values safely', () => {
  assert.equal(validateRegistrationInput(null).valid, false);
  assert.equal(validateRegistrationInput({ name: 42, email: [], password: null }).valid, false);
});
