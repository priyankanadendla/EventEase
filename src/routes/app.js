const express = require('express');
const router = express.Router();
const db = require('../database');
const { auth, admin } = require('../middleware');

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
  const q = '%' + (req.query.q || '') + '%';
  const events = db.prepare(`
    SELECT e.*,
    (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) registered
    FROM events e
    WHERE e.title LIKE ? OR e.category LIKE ? OR e.venue LIKE ?
    ORDER BY event_date
  `).all(q, q, q);
  res.json(events);
});

router.get('/events/:id', (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ error: 'A valid event ID is required.' });
  }
  const event = db.prepare(`
    SELECT e.*,
      (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS registered,
      MAX(e.capacity - (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id), 0) AS remaining
    FROM events e WHERE e.id = ?
  `).get(eventId);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  return res.json({ event });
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
    console.error('Event registration failed:', error);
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

router.get('/admin/summary', auth, admin, (req, res) => {
  const events = db.prepare('SELECT COUNT(*) count FROM events').get().count;
  const registrations = db.prepare('SELECT COUNT(*) count FROM registrations').get().count;
  const users = db.prepare('SELECT COUNT(*) count FROM users').get().count;
  res.json({ events, registrations, users });
});

module.exports = router;
