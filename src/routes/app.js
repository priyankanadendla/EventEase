const express = require('express');
const router = express.Router();
const db = require('../database');
const { auth, admin } = require('../middleware');
const { parsePagination } = require('../utils/pagination');
const { buildEventSearch } = require('../utils/eventSearch');
const { cancelRegistration } = require('../services/registrationCancellation');
const { validateEventInput } = require('../utils/eventValidation');
const { createLogger } = require('../utils/logger');
const logger = createLogger();

// BEGIN IMMEDIATE serializes competing registrations before the capacity check.
const registerForEvent = db.transaction((userId, eventId) => {
  const event = db.prepare('SELECT id, capacity FROM events WHERE id = ?').get(eventId);
  if (!event) return { status: 'not_found' };

  const count = db.prepare(
    'SELECT COUNT(*) AS count FROM registrations WHERE event_id = ?'
  ).get(eventId).count;

  if (count >= event.capacity) return { status: 'full' };

  try {
    db.prepare(
      'INSERT INTO registrations (user_id, event_id) VALUES (?, ?)'
    ).run(userId, eventId);
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return { status: 'duplicate' };
    }
    throw error;
  }

  return { status: 'registered' };
}).immediate();

router.get('/events', (req, res) => {
  const search = buildEventSearch(req.query.q);
  const pagination = parsePagination(req.query, { defaultLimit: 10, maxLimit: 50 });
  const where = search.pattern
    ? "WHERE e.title LIKE ? ESCAPE char(92) OR e.category LIKE ? ESCAPE char(92) OR e.venue LIKE ? ESCAPE char(92)"
    : '';
  const params = search.pattern
    ? [search.pattern, search.pattern, search.pattern]
    : [];
  const total = db.prepare(`SELECT COUNT(*) AS count FROM events e ${where}`).get(...params).count;
  const events = db.prepare(`
    SELECT e.*,
    (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) registered
    FROM events e
    ${where}
    ORDER BY e.event_date, e.id
    LIMIT ? OFFSET ?
  `).all(...params, pagination.limit, pagination.offset);

  // Keep the original array response for existing clients; paged clients opt in with page/limit.
  if (req.query.page !== undefined || req.query.limit !== undefined) {
    return res.json({
      items: events,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit)
      }
    });
  }
  return res.json(events);
});

router.post('/events/:id/register', auth, (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ error: 'A valid event ID is required.' });
  }

  try {
    const result = registerForEvent(req.user.id, eventId);

    if (result.status === 'not_found') {
      return res.status(404).json({ error: 'Event not found.' });
    }
    if (result.status === 'full') {
      return res.status(409).json({ error: 'This event is full.' });
    }
    if (result.status === 'duplicate') {
      return res.status(409).json({ error: 'You are already registered for this event.' });
    }

    return res.status(201).json({ message: 'Registration successful' });
  } catch (error) {
    logger.error('Event registration failed', { message: error.message, requestId: req.requestId });
    return res.status(500).json({ error: 'Unable to complete registration.' });
  }
});

router.get('/registrations/mine', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT e.*, r.id AS registration_id
    FROM registrations r
    JOIN events e ON e.id = r.event_id
    WHERE r.user_id = ?
  `).all(req.user.id);
  res.json(rows);
});

router.delete('/registrations/:eventId', auth, (req, res) => {
  const eventId = Number(req.params.eventId);
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ error: 'A valid event ID is required.' });
  }
  try {
    const result = cancelRegistration(db, req.user.id, eventId);
    if (!result.cancelled) {
      return res.status(404).json({ error: 'Registration not found.' });
    }
    return res.json({ message: 'Registration cancelled successfully.' });
  } catch (error) {
    if (error instanceof TypeError) return res.status(400).json({ error: error.message });
    return res.status(500).json({ error: 'Unable to cancel registration.' });
  }
});

router.post('/admin/events', auth, admin, (req, res) => {
  const validation = validateEventInput(req.body || {});
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error, field: validation.field });
  }
  const event = validation.value;
  try {
    const result = db.prepare(`
      INSERT INTO events (title, category, description, venue, event_date, capacity, price)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(event.title, event.category, event.description, event.venue, event.event_date, event.capacity, event.price);
    const created = db.prepare('SELECT * FROM events WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json({ event: created });
  } catch (error) {
    logger.error('Admin event creation failed', { message: error.message, requestId: req.requestId });
    return res.status(500).json({ error: 'Unable to create event.' });
  }
});

router.put('/admin/events/:id', auth, admin, (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ error: 'A valid event ID is required.' });
  }
  const existing = db.prepare('SELECT id FROM events WHERE id = ?').get(eventId);
  if (!existing) return res.status(404).json({ error: 'Event not found.' });

  const validation = validateEventInput(req.body || {});
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error, field: validation.field });
  }
  const event = validation.value;
  db.prepare(`
    UPDATE events
    SET title = ?, category = ?, description = ?, venue = ?, event_date = ?, capacity = ?, price = ?
    WHERE id = ?
  `).run(event.title, event.category, event.description, event.venue, event.event_date, event.capacity, event.price, eventId);
  return res.json({ event: db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) });
});

router.delete('/admin/events/:id', auth, admin, (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ error: 'A valid event ID is required.' });
  }
  const event = db.prepare('SELECT id FROM events WHERE id = ?').get(eventId);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  const registrations = db.prepare(
    'SELECT COUNT(*) AS count FROM registrations WHERE event_id = ?'
  ).get(eventId).count;
  if (registrations > 0) {
    return res.status(409).json({
      error: 'Events with existing registrations cannot be deleted.',
      registrations
    });
  }
  db.prepare('DELETE FROM events WHERE id = ?').run(eventId);
  return res.json({ message: 'Event deleted successfully.' });
});

router.get('/admin/events/:id/attendees', auth, admin, (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ error: 'A valid event ID is required.' });
  }
  const event = db.prepare('SELECT id, title, event_date, capacity FROM events WHERE id = ?').get(eventId);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  const attendees = db.prepare(`
    SELECT u.id AS user_id, u.name, u.email, r.created_at AS registered_at
    FROM registrations r
    JOIN users u ON u.id = r.user_id
    WHERE r.event_id = ?
    ORDER BY r.created_at ASC, r.id ASC
  `).all(eventId);
  return res.json({ event, count: attendees.length, attendees });
});

router.get('/admin/reports/event-capacity', auth, admin, (req, res) => {
  const rows = db.prepare(`
    SELECT e.id, e.title, e.event_date, e.capacity,
      COUNT(r.id) AS registered,
      MAX(e.capacity - COUNT(r.id), 0) AS remaining,
      CASE WHEN e.capacity = 0 THEN 0
        ELSE ROUND(COUNT(r.id) * 100.0 / e.capacity, 1)
      END AS fill_percent
    FROM events e
    LEFT JOIN registrations r ON r.event_id = e.id
    GROUP BY e.id
    ORDER BY e.event_date ASC, e.id ASC
  `).all();
  return res.json({ events: rows, totalEvents: rows.length });
});

router.get('/admin/summary', auth, admin, (req, res) => {
  const events = db.prepare('SELECT COUNT(*) count FROM events').get().count;
  const registrations = db.prepare('SELECT COUNT(*) count FROM registrations').get().count;
  const users = db.prepare('SELECT COUNT(*) count FROM users').get().count;
  res.json({ events, registrations, users });
});

module.exports = router;
