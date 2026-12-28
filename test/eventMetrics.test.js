const test = require('node:test');
const assert = require('node:assert/strict');
const { aggregateEventMetrics } = require('../src/services/eventMetrics');
test('aggregates capacity, registrations and event states', () => assert.deepEqual(aggregateEventMetrics([{ capacity: 10, registered: 4, status: 'upcoming' }, { capacity: 5, registered: 5, status: 'full' }]), { eventCount: 2, validEventCount: 2, totalCapacity: 15, totalRegistrations: 9, remainingSeats: 6, fullEvents: 1, upcomingEvents: 1 }));
test('ignores malformed event metrics in totals', () => assert.deepEqual(aggregateEventMetrics([{ capacity: -1, registered: 2 }, { capacity: 8, registered: 3 }]), { eventCount: 2, validEventCount: 1, totalCapacity: 8, totalRegistrations: 3, remainingSeats: 5, fullEvents: 0, upcomingEvents: 0 }));
test('does not report negative remaining seats', () => assert.equal(aggregateEventMetrics([{ capacity: 1, registered: 3 }]).remainingSeats, 0));
test('requires an array', () => assert.throws(() => aggregateEventMetrics({}), TypeError));