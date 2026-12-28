'use strict';

function problem(status,
 message,
 field) {

  const error = new Error(message);

  error.status = status;

  if (field) error.field = field;

  return error;

}

function parseId(value,
 field) {

  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {

    throw problem(400,
     field + ' must be a positive integer.',
     field);

  }

  return id;

}

function parseDateTime(value, field) {
  if (typeof value !== 'string' || (value.length !== 16 && value.length !== 19)) {
    throw problem(400, field + ' must use YYYY-MM-DDTHH:mm format.', field);
  }
  const separators = [[4, '-'], [7, '-'], [10, 'T'], [13, ':']];
  if (value.length === 19) separators.push([16, ':']);
  for (const [index, expected] of separators) {
    if (value[index] !== expected) throw problem(400, field + ' must use YYYY-MM-DDTHH:mm format.', field);
  }
  const digitIndexes = [];
  for (let index = 0; index < value.length; index++) {
    if (![4, 7, 10, 13, 16].includes(index)) digitIndexes.push(index);
  }
  for (const index of digitIndexes) {
    if (value[index] < '0' || value[index] > '9') throw problem(400, field + ' must use YYYY-MM-DDTHH:mm format.', field);
  }
  const normalized = value.length === 16 ? value + ':00' : value;
  const parsed = new Date(normalized + 'Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 19) !== normalized) {
    throw problem(400, field + ' must be a valid date and time.', field);
  }
  return normalized;
}

function createEventSessions(db) {

  db.exec(
    "CREATE TABLE IF NOT EXISTS event_sessions (" +
    "id INTEGER PRIMARY KEY AUTOINCREMENT,event_id INTEGER NOT NULL," +
    "title TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',speaker TEXT NOT NULL," +
    "room TEXT NOT NULL,starts_at TEXT NOT NULL,ends_at TEXT NOT NULL," +
    "capacity INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP," +
    "FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE);" +
    "CREATE INDEX IF NOT EXISTS idx_sessions_event_time ON event_sessions(event_id,starts_at);" +
    "CREATE TABLE IF NOT EXISTS session_bookings (" +
    "id INTEGER PRIMARY KEY AUTOINCREMENT,session_id INTEGER NOT NULL,user_id INTEGER NOT NULL," +
    "booked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(session_id,user_id)," +
    "FOREIGN KEY(session_id) REFERENCES event_sessions(id) ON DELETE CASCADE," +
    "FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);" +
    "CREATE INDEX IF NOT EXISTS idx_session_bookings_user ON session_bookings(user_id,session_id);"
  );

  const createTx = db.transaction((eventId,
   input) => {

    const event = db.prepare('SELECT id,event_date FROM events WHERE id=?').get(eventId);

    if (!event) throw problem(404,
     'Event not found.');

    const startsAt = parseDateTime(input.startsAt,
     'startsAt');

    const endsAt = parseDateTime(input.endsAt,
     'endsAt');

    if (startsAt >= endsAt) throw problem(400,
     'Session end must be after its start.',
     'endsAt');

    if (startsAt.slice(0,
     10) !== event.event_date || endsAt.slice(0,
     10) !== event.event_date) {

      throw problem(400,
       'Session times must fall on the event date.',
       'startsAt');

    }

    const title = typeof input.title === 'string' ? input.title.trim() : '';

    const speaker = typeof input.speaker === 'string' ? input.speaker.trim() : '';

    const room = typeof input.room === 'string' ? input.room.trim() : '';

    const description = typeof input.description === 'string' ? input.description.trim() : '';

    const capacity = Number(input.capacity);

    if (title.length < 3 || title.length > 140) throw problem(400,
     'Title must contain 3 to 140 characters.',
     'title');

    if (!speaker || speaker.length > 100) throw problem(400,
     'Speaker is required and must be at most 100 characters.',
     'speaker');

    if (!room || room.length > 100) throw problem(400,
     'Room is required and must be at most 100 characters.',
     'room');

    if (description.length > 1200) throw problem(400,
     'Description must be at most 1,200 characters.',
     'description');

    if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 5000) throw problem(400,
     'Capacity must be between 1 and 5,000.',
     'capacity');

    const overlap = db.prepare(
      "SELECT id FROM event_sessions WHERE event_id=? AND starts_at < ? AND ends_at > ? LIMIT 1"
    ).get(eventId,
     endsAt,
     startsAt);

    if (overlap) throw problem(409,
     'This session overlaps another session for the event.');

    const result = db.prepare(
      "INSERT INTO event_sessions(event_id,title,description,speaker,room,starts_at,ends_at,capacity) VALUES(?,?,?,?,?,?,?,?)"
    ).run(eventId,
     title,
     description,
     speaker,
     room,
     startsAt,
     endsAt,
     capacity);

    return db.prepare('SELECT * FROM event_sessions WHERE id=?').get(result.lastInsertRowid);

  }
).immediate();

  const bookTx = db.transaction((sessionId,
   userId) => {

    const session = db.prepare(
      'SELECT s.*,e.event_date FROM event_sessions s JOIN events e ON e.id=s.event_id WHERE s.id=?'
    ).get(sessionId);

    if (!session) throw problem(404,
     'Session not found.');

    const registration = db.prepare(
      'SELECT id FROM registrations WHERE event_id=? AND user_id=?'
    ).get(session.event_id,
     userId);

    if (!registration) throw problem(403,
     'Register for the event before booking a session.');

    const existing = db.prepare(
      'SELECT id FROM session_bookings WHERE session_id=? AND user_id=?'
    ).get(sessionId,
     userId);

    if (existing) return {
 bookingId: existing.id,
       alreadyBooked: true
    }
;

    const overlap = db.prepare(
      "SELECT b.id FROM session_bookings b JOIN event_sessions other ON other.id=b.session_id " +
      "WHERE b.user_id=? AND other.event_id=? AND other.id<>? " +
      "AND other.starts_at < ? AND other.ends_at > ? LIMIT 1"
    ).get(userId,
     session.event_id,
     sessionId,
     session.ends_at,
     session.starts_at);

    if (overlap) throw problem(409,
     'You already booked a session during this time.');

    const count = db.prepare('SELECT COUNT(*) AS count FROM session_bookings WHERE session_id=?').get(sessionId).count;

    if (count >= session.capacity) throw problem(409,
     'This session has reached capacity.');

    const result = db.prepare(
      'INSERT INTO session_bookings(session_id,user_id) VALUES(?,?)'
    ).run(sessionId,
     userId);

    return {
 bookingId: result.lastInsertRowid,
       alreadyBooked: false
    }
;

  }
).immediate();

  function list(eventValue,
   userValue = null) {

    const eventId = parseId(eventValue,
     'eventId');

    const userId = userValue == null ? null : parseId(userValue,
     'userId');

    const event = db.prepare('SELECT id FROM events WHERE id=?').get(eventId);

    if (!event) throw problem(404,
     'Event not found.');

    return db.prepare(
      "SELECT s.id,s.event_id,s.title,s.description,s.speaker,s.room,s.starts_at,s.ends_at,s.capacity," +
      "(SELECT COUNT(*) FROM session_bookings b WHERE b.session_id=s.id) AS booked," +
      "s.capacity-(SELECT COUNT(*) FROM session_bookings b WHERE b.session_id=s.id) AS remaining," +
      "CASE WHEN ? IS NULL THEN 0 ELSE EXISTS(SELECT 1 FROM session_bookings b WHERE b.session_id=s.id AND b.user_id=?) END AS booked_by_me " +
      "FROM event_sessions s WHERE s.event_id=? ORDER BY s.starts_at,s.id"
    ).all(userId,
     userId,
     eventId);

  }

  function book(sessionValue,
   userValue) {

    return bookTx(parseId(sessionValue,
     'sessionId'),
     parseId(userValue,
     'userId'));

  }

  function cancelBooking(sessionValue,
   userValue) {

    const sessionId = parseId(sessionValue,
     'sessionId');

    const userId = parseId(userValue,
     'userId');

    const result = db.prepare('DELETE FROM session_bookings WHERE session_id=? AND user_id=?').run(sessionId,
     userId);

    if (!result.changes) throw problem(404,
     'Session booking not found.');

    return {
 sessionId,
       userId,
       cancelled: true
    }
;

  }

  function remove(sessionValue) {

    const sessionId = parseId(sessionValue,
     'sessionId');

    const session = db.prepare('SELECT id FROM event_sessions WHERE id=?').get(sessionId);

    if (!session) throw problem(404,
     'Session not found.');

    const bookings = db.prepare('SELECT COUNT(*) AS count FROM session_bookings WHERE session_id=?').get(sessionId).count;

    if (bookings) throw problem(409,
     'Cancel session bookings before deleting this session.');

    db.prepare('DELETE FROM event_sessions WHERE id=?').run(sessionId);

    return {
 id: sessionId,
       deleted: true
    }
;

  }

  return Object.freeze({
 create: (eventId,
     input) => createTx(parseId(eventId,
     'eventId'),
     input || {

    }
),
     list,
     book,
     cancelBooking,
     remove
  }
);

}

module.exports = {
 createEventSessions,
   parseId,
   parseDateTime
}
;
