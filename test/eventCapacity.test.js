const test = require('node:test');
const assert = require('node:assert/strict');
const { capacitySummary, canAcceptRegistrations } = require('../src/services/eventCapacity');

test('returns remaining seats and occupancy percentage', () => {
  assert.deepEqual(capacitySummary(100, 25), { capacity: 100, registered: 25, remaining: 75, isFull: false, isOverbooked: false, occupancyPercent: 25 });
});
test('handles full, overbooked and zero-capacity events', () => {
  assert.equal(capacitySummary(5, 5).isFull, true);
  assert.equal(capacitySummary(5, 7).isOverbooked, true);
  assert.equal(capacitySummary(0, 0).occupancyPercent, 100);
});
test('rejects invalid numeric inputs', () => {
  assert.throws(() => capacitySummary(-1, 0), TypeError);
  assert.throws(() => capacitySummary(10, 1.5), TypeError);
});
test('checks requested seats without accepting invalid quantities', () => {
  assert.equal(canAcceptRegistrations(10, 8, 2), true);
  assert.equal(canAcceptRegistrations(10, 8, 3), false);
  assert.equal(canAcceptRegistrations(10, 8, 0), false);
});