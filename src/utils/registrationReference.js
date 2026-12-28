const crypto = require('node:crypto');
function createRegistrationReference(id, prefix = 'EE') {
  if (!Number.isSafeInteger(id) || id < 1) throw new TypeError('id must be a positive integer');
  if (typeof prefix !== 'string' || !/^[A-Z]{2,5}$/.test(prefix)) throw new TypeError('prefix must contain 2-5 uppercase letters');
  const check = crypto.createHash('sha256').update(prefix + ':' + id).digest('hex').slice(0, 4).toUpperCase();
  return prefix + '-' + String(id).padStart(6, '0') + '-' + check;
}
function verifyRegistrationReference(reference, prefix = 'EE') {
  if (typeof reference !== 'string' || typeof prefix !== 'string' || !/^[A-Z]{2,5}$/.test(prefix)) return false;
  const match = new RegExp('^' + prefix + '-(\\d{6,})-([A-F0-9]{4})$').exec(reference);
  if (!match) return false;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 && createRegistrationReference(id, prefix) === reference;
}
module.exports = { createRegistrationReference, verifyRegistrationReference };