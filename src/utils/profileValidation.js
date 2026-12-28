'use strict';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function validateProfileUpdate(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { valid: false, field: 'body', error: 'A profile update object is required.' };
  const value = {};
  if (Object.prototype.hasOwnProperty.call(input, 'name')) {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (name.length < 2 || name.length > 80) return { valid: false, field: 'name', error: 'Name must be between 2 and 80 characters.' };
    value.name = name;
  }
  if (Object.prototype.hasOwnProperty.call(input, 'email')) {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) return { valid: false, field: 'email', error: 'Please provide a valid email address.' };
    value.email = email;
  }
  if (Object.keys(value).length === 0) return { valid: false, field: 'body', error: 'Provide at least one supported profile field.' };
  return { valid: true, value };
}
module.exports = { validateProfileUpdate };
