const test = require('node:test');
const assert = require('node:assert/strict');
const { STATES, transitionCheckIn } = require('../src/services/checkInState');
test('allows check-in from registered state', () => assert.deepEqual(transitionCheckIn(STATES.REGISTERED, 'check_in'), { allowed: true, state: STATES.CHECKED_IN }));
test('allows cancellation before check-in', () => assert.equal(transitionCheckIn(STATES.REGISTERED, 'cancel').state, STATES.CANCELLED));
test('prevents repeated check-in and cancellation after check-in', () => { assert.equal(transitionCheckIn(STATES.CHECKED_IN, 'check_in').allowed, false); assert.equal(transitionCheckIn(STATES.CHECKED_IN, 'cancel').allowed, false); });
test('rejects unknown states', () => assert.throws(() => transitionCheckIn('unknown', 'check_in'), TypeError));