const test = require('node:test');
const assert = require('node:assert/strict');
const { summarizeAttendees } = require('../src/services/attendeeStatistics');
test('counts registrations and distinct attendees', () => assert.deepEqual(summarizeAttendees([{ user_id: 1 }, { user_id: 2 }, { user_id: 1 }]), { totalRegistrations: 3, validRegistrations: 3, uniqueAttendees: 2, duplicateEntries: 1 }));
test('ignores malformed attendee identifiers for unique counts', () => assert.deepEqual(summarizeAttendees([{ user_id: 1 }, { user_id: 0 }, {}]), { totalRegistrations: 3, validRegistrations: 1, uniqueAttendees: 1, duplicateEntries: 0 }));
test('handles empty input', () => assert.deepEqual(summarizeAttendees([]), { totalRegistrations: 0, validRegistrations: 0, uniqueAttendees: 0, duplicateEntries: 0 }));
test('requires an array', () => assert.throws(() => summarizeAttendees(null), TypeError));