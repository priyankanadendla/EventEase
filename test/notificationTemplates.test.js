const test = require('node:test');
const assert = require('node:assert/strict');
const { registrationConfirmation, eventUpdateNotice } = require('../src/services/notificationTemplates');

test('builds plain-text and escaped HTML registration confirmation', () => {
  const message = registrationConfirmation({ attendeeName: '<Priya>', eventTitle: 'Tech <Summit>', eventDate: '2027-02-18', venue: 'Hall & Hub' });
  assert.match(message.html, /&lt;Priya&gt;/);
  assert.match(message.html, /Tech &lt;Summit&gt;/);
  assert.match(message.text, /Hall & Hub/);
});
test('requires core event details', () => {
  assert.throws(() => registrationConfirmation({ eventTitle: '', eventDate: '2027-01-01', venue: 'Hall' }), TypeError);
});
test('deduplicates changed fields in update notices', () => {
  assert.equal(eventUpdateNotice({ eventTitle: 'Meetup', changedFields: ['venue', 'venue', 'date'] }).text, 'Meetup was updated: venue, date.');
});
test('validates changed field collections', () => {
  assert.throws(() => eventUpdateNotice({ eventTitle: 'Meetup', changedFields: 'venue' }), TypeError);
});