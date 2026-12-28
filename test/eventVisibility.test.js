const test = require('node:test');
const assert = require('node:assert/strict');
const { VISIBILITY, canViewEvent, canRegisterForEvent } = require('../src/services/eventVisibility');
test('allows public viewing of published events', () => assert.equal(canViewEvent({ status: VISIBILITY.PUBLISHED }), true));
test('restricts draft and cancelled event viewing to admins', () => { assert.equal(canViewEvent({ status: 'draft' }), false); assert.equal(canViewEvent({ status: 'draft' }, { role: 'admin' }), true); });
test('allows registration only for published, non-cancelled future events', () => { assert.equal(canRegisterForEvent({ status: 'published', event_date: '2027-02-01' }, new Date('2027-01-01Z')), true); assert.equal(canRegisterForEvent({ status: 'published', event_date: '2027-02-01', cancelled_at: 'now' }), false); });
test('rejects invalid event dates and past dates', () => { assert.equal(canRegisterForEvent({ status: 'published', event_date: 'bad' }), false); assert.equal(canRegisterForEvent({ status: 'published', event_date: '2026-01-01' }, new Date('2027-01-01Z')), false); });