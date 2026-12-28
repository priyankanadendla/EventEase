const test = require('node:test');
const assert = require('node:assert/strict');
const { daysUntilEvent, isReminderDue } = require('../src/services/eventReminders');

test('calculates whole UTC calendar days until an event', () => {
  assert.equal(daysUntilEvent('2027-01-03', new Date('2027-01-01T23:30:00Z')), 2);
});
test('returns zero on event day and negative values after it', () => {
  assert.equal(daysUntilEvent('2027-01-01', new Date('2027-01-01T00:00:00Z')), 0);
  assert.equal(daysUntilEvent('2026-12-31', new Date('2027-01-01T00:00:00Z')), -1);
});
test('rejects impossible dates and invalid clocks', () => {
  assert.equal(daysUntilEvent('2027-02-30'), null);
  assert.equal(daysUntilEvent('2027-01-01', 'invalid'), null);
});
test('matches only the configured reminder day', () => {
  assert.equal(isReminderDue('2027-01-03', 2, new Date('2027-01-01T10:00:00Z')), true);
  assert.equal(isReminderDue('2027-01-03', -1, new Date('2027-01-01T10:00:00Z')), false);
});