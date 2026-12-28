const test = require('node:test');
const assert = require('node:assert/strict');
const { createCheckInToken, verifyCheckInToken } = require('../src/services/checkInToken');

test('creates and verifies a signed check-in token', () => {
  const token = createCheckInToken({ registrationId: 12, eventId: 4, expiresAt: '2027-01-01T00:00:00Z' }, 'test-secret');
  assert.deepEqual(verifyCheckInToken(token, 'test-secret', 0), { registrationId: 12, eventId: 4, expiresAt: '2027-01-01T00:00:00.000Z' });
});
test('rejects tampering and a wrong secret', () => {
  const token = createCheckInToken({ registrationId: 12, eventId: 4, expiresAt: '2027-01-01T00:00:00Z' }, 'secret');
  assert.equal(verifyCheckInToken(token + 'x', 'secret', 0), null);
  assert.equal(verifyCheckInToken(token, 'wrong', 0), null);
});
test('rejects expired and malformed tokens', () => {
  const token = createCheckInToken({ registrationId: 1, eventId: 2, expiresAt: '2020-01-01T00:00:00Z' }, 'secret');
  assert.equal(verifyCheckInToken(token, 'secret'), null);
  assert.equal(verifyCheckInToken('not-a-token', 'secret'), null);
});
test('validates token inputs', () => {
  assert.throws(() => createCheckInToken({ registrationId: 0, eventId: 1, expiresAt: Date.now() + 1000 }, 's'), TypeError);
});