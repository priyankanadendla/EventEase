const test = require('node:test');
const assert = require('node:assert/strict');
const { getEventStatus } = require('../src/services/eventStatus');
test('classifies future events as upcoming', () => assert.equal(getEventStatus('2027-02-01', 20, 3, new Date('2027-01-01Z')), 'upcoming'));
test('classifies events at capacity as full', () => assert.equal(getEventStatus('2027-02-01', 20, 20, new Date('2027-01-01Z')), 'full'));
test('classifies past calendar dates as completed', () => assert.equal(getEventStatus('2026-12-31', 20, 2, new Date('2027-01-01Z')), 'completed'));
test('rejects invalid date and capacity values', () => { assert.throws(() => getEventStatus('2027-02-30', 10, 0), TypeError); assert.throws(() => getEventStatus('2027-02-01', -1, 0), TypeError); });