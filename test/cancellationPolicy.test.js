const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateCancellation } = require('../src/services/cancellationPolicy');

test('allows cancellation before the configured cutoff', () => {
  const result = evaluateCancellation({ eventDate: '2027-01-02', now: new Date('2027-01-01T00:00:00Z'), cutoffHours: 24 });
  assert.equal(result.allowed, true);
  assert.equal(result.hoursRemaining, 24);
});
test('blocks cancellation after the cutoff has passed', () => {
  const result = evaluateCancellation({ eventDate: '2027-01-02', now: new Date('2027-01-01T12:00:00Z'), cutoffHours: 24 });
  assert.equal(result.allowed, false);
  assert.ok(result.reason);
});
test('supports a zero-hour cutoff and past events', () => {
  assert.equal(evaluateCancellation({ eventDate: '2027-01-02', now: new Date('2027-01-02T00:00:00Z'), cutoffHours: 0 }).allowed, true);
  assert.equal(evaluateCancellation({ eventDate: '2026-12-31', now: new Date('2027-01-01T00:00:00Z'), cutoffHours: 0 }).allowed, false);
});
test('rejects impossible dates and invalid cutoff values', () => {
  assert.throws(() => evaluateCancellation({ eventDate: '2027-02-30' }), TypeError);
  assert.throws(() => evaluateCancellation({ eventDate: '2027-01-01', cutoffHours: -1 }), TypeError);
});