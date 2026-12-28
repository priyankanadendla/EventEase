'use strict';

function cancelRegistration(db, userId, eventId) {
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new TypeError('A valid user ID is required.');
  }
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    throw new TypeError('A valid event ID is required.');
  }

  const result = db.prepare(
    'DELETE FROM registrations WHERE user_id = ? AND event_id = ?'
  ).run(userId, eventId);

  return { cancelled: result.changes === 1 };
}

module.exports = { cancelRegistration };
