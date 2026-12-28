'use strict';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegistrationInput(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) input = {};
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (name.length < 2 || name.length > 80) {
    return { valid: false, field: 'name', error: 'Name must be between 2 and 80 characters.' };
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { valid: false, field: 'email', error: 'Please provide a valid email address.' };
  }
  const passwordBytes = Buffer.byteLength(password, 'utf8');
  if (passwordBytes < 8 || passwordBytes > 72) {
    return { valid: false, field: 'password', error: 'Password must be 8 or more characters and no more than 72 UTF-8 bytes.' };
  }

  return { valid: true, value: { name, email, password } };
}

module.exports = { validateRegistrationInput };
