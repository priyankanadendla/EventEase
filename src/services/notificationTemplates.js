const { escapeHtmlText } = require('../utils/htmlText');

function registrationConfirmation({ attendeeName, eventTitle, eventDate, venue }) {
  const name = String(attendeeName || 'there').trim();
  const title = String(eventTitle || '').trim();
  const date = String(eventDate || '').trim();
  const place = String(venue || '').trim();
  if (!title || !date || !place) throw new TypeError('eventTitle, eventDate and venue are required');
  return {
    subject: 'Registration confirmed: ' + title,
    text: 'Hi ' + name + ', your registration for ' + title + ' on ' + date + ' at ' + place + ' is confirmed.',
    html: '<p>Hi ' + escapeHtmlText(name) + ',</p><p>Your registration for <strong>' + escapeHtmlText(title) +
      '</strong> on ' + escapeHtmlText(date) + ' at ' + escapeHtmlText(place) + ' is confirmed.</p>'
  };
}

function eventUpdateNotice({ eventTitle, changedFields = [] }) {
  if (!Array.isArray(changedFields) || changedFields.some(field => typeof field !== 'string')) {
    throw new TypeError('changedFields must be an array of strings');
  }
  const title = String(eventTitle || '').trim();
  if (!title) throw new TypeError('eventTitle is required');
  const fields = [...new Set(changedFields.map(field => field.trim()).filter(Boolean))];
  return { subject: 'Event updated: ' + title, text: fields.length
    ? title + ' was updated: ' + fields.join(', ') + '.'
    : title + ' details were updated.' };
}

module.exports = { registrationConfirmation, eventUpdateNotice };