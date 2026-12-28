const express = require('express');
const router = express.Router();
const db = require('../database');
const { auth } = require('../middleware');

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

router.post('/events/:id/register', auth, (req, res) => {
  try {
    db.prepare('INSERT INTO registrations (user_id, event_id) VALUES (?, ?)')
      .run(req.user.id, req.params.id);
    res.json({ message: 'Registration successful' });
  } catch (error) {
    res.status(400).json({ error: 'Already registered or invalid event' });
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

router.get('/admin/summary', auth, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const events = db.prepare('SELECT COUNT(*) count FROM events').get().count;
  const registrations = db.prepare('SELECT COUNT(*) count FROM registrations').get().count;
  const users = db.prepare('SELECT COUNT(*) count FROM users').get().count;

  res.json({ events, registrations, users });
});

module.exports = router;
