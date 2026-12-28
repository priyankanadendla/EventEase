function evaluatePassword(password) {
  if (typeof password !== 'string') return { valid: false, errors: ['Password must be a string.'], score: 0 };
  const errors = [];
  if (password.length < 8) errors.push('Use at least 8 characters.');
  if (Buffer.byteLength(password, 'utf8') > 72) errors.push('Password must not exceed 72 UTF-8 bytes.');
  if (!/[a-z]/.test(password)) errors.push('Add a lowercase letter.');
  if (!/[A-Z]/.test(password)) errors.push('Add an uppercase letter.');
  if (!/[0-9]/.test(password)) errors.push('Add a number.');
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('Add a symbol.');
  return { valid: errors.length === 0, errors, score: 6 - errors.length };
}

module.exports = { evaluatePassword };