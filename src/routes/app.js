const express = require('express');
const router = express.Router();
const db = require('../database');
const isValidISODate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const { auth, admin } = require('../middleware');
const { recordAuditLog } = require('../services/auditLog');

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

router.get('/events/categories', (req, res) => {
  const categories = db.prepare(`
    SELECT category, COUNT(*) AS event_count
    FROM events
    WHERE TRIM(category) <> ''
    GROUP BY category COLLATE NOCASE
    ORDER BY category COLLATE NOCASE
  `).all();
  return res.json({ categories });
});

router.get('/events', (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const from = typeof req.query.from === 'string' ? req.query.from : '';
  const to = typeof req.query.to === 'string' ? req.query.to : '';
  const validDate = value => {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(value + 'T00:00:00.000Z');
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  };
  if (!validDate(from) || !validDate(to) || (from && to && from > to)) {
    return res.status(400).json({ error: 'Provide valid from/to dates in YYYY-MM-DD order.' });
  }
  const filters = [];
  const params = [];
  if (query) {
    filters.push('(e.title LIKE ? OR e.category LIKE ? OR e.venue LIKE ?)');
    const pattern = '%' + query + '%';
    params.push(pattern, pattern, pattern);
  }
  if (from) { filters.push('e.event_date >= ?'); params.push(from); }
  if (to) { filters.push('e.event_date <= ?'); params.push(to); }
  const where = filters.length ? 'WHERE ' + filters.join(' AND ') : '';
  const events = db.prepare(`
    SELECT e.*,
      (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) registered
    FROM events e ${where}
    ORDER BY e.event_date, e.id
  `).all(...params);
  return res.json(events);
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
  const hasPaging = req.query.page !== undefined || req.query.limit !== undefined;
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
    return res.status(400).json({ error: 'page must be positive and limit must be between 1 and 50.' });
  }
  const total = db.prepare('SELECT COUNT(*) AS count FROM registrations WHERE user_id = ?').get(req.user.id).count;
  const rows = db.prepare(`
    SELECT e.*, r.id AS registration_id, r.created_at AS registered_at
    FROM registrations r
    JOIN events e ON e.id = r.event_id
    WHERE r.user_id = ?
    ORDER BY r.created_at DESC, r.id DESC
    LIMIT ? OFFSET ?
  `).all(req.user.id, limit, (page - 1) * limit);
  if (!hasPaging) return res.json(rows);
  return res.json({ items: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

router.get('/admin/users', auth, admin, (req, res) => {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
  const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    return res.status(400).json({ error: 'page must be positive and limit must be between 1 and 100.' });
  }
  const where = search ? 'WHERE name LIKE ? OR email LIKE ?' : '';
  const params = search ? ['%' + search + '%', '%' + search + '%'] : [];
  const total = db.prepare('SELECT COUNT(*) AS count FROM users ' + where).get(...params).count;
  const users = db.prepare(`
    SELECT id, name, email, role, created_at
    FROM users ${where}
    ORDER BY created_at DESC, id DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, (page - 1) * limit);
  return res.json({ items: users, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

router.get('/admin/registrations', auth, admin, (req, res) => {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 25 : Number(req.query.limit);
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    return res.status(400).json({ error: 'page must be positive and limit must be between 1 and 100.' });
  }
  const filters = [];
  const params = [];
  for (const key of ['event_id', 'user_id']) {
    if (req.query[key] !== undefined) {
      const value = Number(req.query[key]);
      if (!Number.isSafeInteger(value) || value <= 0) return res.status(400).json({ error: key + ' must be a positive integer.' });
      filters.push('r.' + key + ' = ?');
      params.push(value);
    }
  }
  const where = filters.length ? 'WHERE ' + filters.join(' AND ') : '';
  const total = db.prepare('SELECT COUNT(*) AS count FROM registrations r ' + where).get(...params).count;
  const items = db.prepare(`
    SELECT r.id AS registration_id, r.created_at AS registered_at,
      u.id AS user_id, u.name AS user_name, u.email,
      e.id AS event_id, e.title AS event_title, e.event_date
    FROM registrations r
    JOIN users u ON u.id = r.user_id
    JOIN events e ON e.id = r.event_id
    ${where}
    ORDER BY r.created_at DESC, r.id DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, (page - 1) * limit);
  return res.json({ items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

router.get('/admin/exports/registrations.csv', auth, admin, (req, res) => {
  const rows = db.prepare(`
    SELECT r.id AS registration_id, r.created_at AS registered_at,
      u.name AS attendee_name, u.email,
      e.title AS event_title, e.event_date, e.venue
    FROM registrations r
    JOIN users u ON u.id = r.user_id
    JOIN events e ON e.id = r.event_id
    ORDER BY r.created_at DESC, r.id DESC
  `).all();
  const columns = ['registration_id', 'registered_at', 'attendee_name', 'email', 'event_title', 'event_date', 'venue'];
  const csvCell = value => {
    let text = value == null ? '' : String(value);
    if (['=', '+', '-', '@'].includes(text.trimStart()[0])) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  };
  const csv = [columns.join(','), ...rows.map(row => columns.map(column => csvCell(row[column])).join(','))].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="eventease-registrations.csv"');
  return res.send('\uFEFF' + csv);
});

router.post('/admin/events', auth, admin, (req, res) => {
  const body = req.body || {};
  const required = ['title', 'category', 'description', 'venue'];
  const values = {};
  for (const field of required) {
    if (typeof body[field] !== 'string' || !body[field].trim() || body[field].trim().length > 2000) {
      return res.status(400).json({ error: field + ' is required and must be at most 2000 characters.', field });
    }
    values[field] = body[field].trim();
  }
  if (typeof body.event_date !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(body.event_date) || Number.isNaN(Date.parse(body.event_date))) {
    return res.status(400).json({ error: 'event_date must use YYYY-MM-DD format.', field: 'event_date' });
  }
  const capacity = Number(body.capacity);
  const price = body.price === undefined ? 0 : Number(body.price);
  if (!Number.isSafeInteger(capacity) || capacity < 1) return res.status(400).json({ error: 'capacity must be a positive integer.', field: 'capacity' });
  if (!Number.isFinite(price) || price < 0) return res.status(400).json({ error: 'price must be zero or greater.', field: 'price' });
  const result = db.prepare(`
    INSERT INTO events (title, category, description, venue, event_date, capacity, price)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(values.title, values.category, values.description, values.venue, body.event_date, capacity, price);
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(result.lastInsertRowid);
  recordAuditLog(db, { actorUserId: req.user.id, action: 'event.created', entityType: 'event', entityId: event.id, metadata: { title: event.title } });
  return res.status(201).json({ event });
});

router.put('/admin/events/:id', auth, admin, (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isSafeInteger(eventId) || eventId <= 0) return res.status(400).json({ error: 'A valid event ID is required.' });
  const body = req.body || {};
  const fields = ['title', 'category', 'description', 'venue'];
  const values = {};
  for (const field of fields) {
    if (typeof body[field] !== 'string' || !body[field].trim() || body[field].trim().length > 2000) {
      return res.status(400).json({ error: field + ' is required and must be at most 2000 characters.', field });
    }
    values[field] = body[field].trim();
  }
  if (typeof body.event_date !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(body.event_date) || Number.isNaN(Date.parse(body.event_date))) {
    return res.status(400).json({ error: 'event_date must use YYYY-MM-DD format.', field: 'event_date' });
  }
  const capacity = Number(body.capacity);
  const price = Number(body.price);
  if (!Number.isSafeInteger(capacity) || capacity < 1) return res.status(400).json({ error: 'capacity must be a positive integer.', field: 'capacity' });
  if (!Number.isFinite(price) || price < 0) return res.status(400).json({ error: 'price must be zero or greater.', field: 'price' });
  const update = db.prepare(`
    UPDATE events
    SET title = ?, category = ?, description = ?, venue = ?, event_date = ?, capacity = ?, price = ?
    WHERE id = ?
      AND ? >= (SELECT COUNT(*) FROM registrations WHERE event_id = ?)
  `);
  const result = update.run(values.title, values.category, values.description, values.venue, body.event_date, capacity, price, eventId, capacity, eventId);
  if (!result.changes) {
    const exists = db.prepare('SELECT id FROM events WHERE id = ?').get(eventId);
    if (!exists) return res.status(404).json({ error: 'Event not found.' });
    const registered = db.prepare('SELECT COUNT(*) AS count FROM registrations WHERE event_id = ?').get(eventId).count;
    return res.status(409).json({ error: 'Capacity cannot be lower than existing registrations.', registered });
  }
  const updatedEvent = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  recordAuditLog(db, { actorUserId: req.user.id, action: 'event.updated', entityType: 'event', entityId: eventId, metadata: { title: updatedEvent.title } });
  return res.json({ event: updatedEvent });
});

const deleteUnregisteredEvent = db.transaction(eventId => {
  const event = db.prepare('SELECT id FROM events WHERE id = ?').get(eventId);
  if (!event) return { status: 'not_found' };
  const count = db.prepare('SELECT COUNT(*) AS count FROM registrations WHERE event_id = ?').get(eventId).count;
  if (count > 0) return { status: 'has_registrations', count };
  db.prepare('DELETE FROM events WHERE id = ?').run(eventId);
  return { status: 'deleted' };
}).immediate();

router.delete('/admin/events/:id', auth, admin, (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isSafeInteger(eventId) || eventId <= 0) return res.status(400).json({ error: 'A valid event ID is required.' });
  const result = deleteUnregisteredEvent(eventId);
  if (result.status === 'not_found') return res.status(404).json({ error: 'Event not found.' });
  if (result.status === 'has_registrations') {
    return res.status(409).json({ error: 'Events with registrations cannot be deleted.', registrations: result.count });
  }
  recordAuditLog(db, { actorUserId: req.user.id, action: 'event.deleted', entityType: 'event', entityId: eventId });
  return res.json({ message: 'Event deleted successfully.' });
});

router.get('/admin/audit-logs', auth, admin, (req, res) => {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 25 : Number(req.query.limit);
  const action = typeof req.query.action === 'string' ? req.query.action.trim() : '';
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    return res.status(400).json({ error: 'page must be positive and limit must be between 1 and 100.' });
  }
  const where = action ? 'WHERE a.action = ?' : '';
  const params = action ? [action] : [];
  const total = db.prepare('SELECT COUNT(*) AS count FROM audit_logs a ' + where).get(...params).count;
  const items = db.prepare(`
    SELECT a.id, a.actor_user_id, u.name AS actor_name, a.action,
      a.entity_type, a.entity_id, a.metadata_json, a.created_at
    FROM audit_logs a
    JOIN users u ON u.id = a.actor_user_id
    ${where}
    ORDER BY a.created_at DESC, a.id DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, (page - 1) * limit);
  return res.json({ items: items.map(item => ({ ...item, metadata: JSON.parse(item.metadata_json) })), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

router.get('/admin/summary', auth, admin, (req, res) => {
  const events = db.prepare('SELECT COUNT(*) count FROM events').get().count;
  const registrations = db.prepare('SELECT COUNT(*) count FROM registrations').get().count;
  const users = db.prepare('SELECT COUNT(*) count FROM users').get().count;
  res.json({ events, registrations, users });
});

module.exports = router;
