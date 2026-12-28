'use strict';

const { validateEventInput } = require('../utils/eventValidation');

function createEventService(db) {
  const insert = db.prepare(`
    INSERT INTO events (title, category, description, venue, event_date, capacity, price)
    VALUES (@title, @category, @description, @venue, @event_date, @capacity, @price)
  `);
  const update = db.prepare(`
    UPDATE events
    SET title = @title, category = @category, description = @description,
        venue = @venue, event_date = @event_date, capacity = @capacity, price = @price
    WHERE id = @id
  `);

  function create(input) {
    const validation = validateEventInput(input);
    if (!validation.valid) {
      const error = new Error(validation.error);
      error.status = 400;
      error.field = validation.field;
      throw error;
    }
    const result = insert.run(validation.value);
    return db.prepare('SELECT * FROM events WHERE id = ?').get(result.lastInsertRowid);
  }

  function updateById(id, input) {
    if (!Number.isSafeInteger(id) || id <= 0) {
      const error = new Error('A valid event ID is required.');
      error.status = 400;
      throw error;
    }
    const existing = db.prepare('SELECT id FROM events WHERE id = ?').get(id);
    if (!existing) {
      const error = new Error('Event not found.');
      error.status = 404;
      throw error;
    }
    const validation = validateEventInput(input);
    if (!validation.valid) {
      const error = new Error(validation.error);
      error.status = 400;
      error.field = validation.field;
      throw error;
    }
    update.run({ ...validation.value, id });
    return db.prepare('SELECT * FROM events WHERE id = ?').get(id);
  }

  function remove(id) {
    if (!Number.isSafeInteger(id) || id <= 0) {
      const error = new Error('A valid event ID is required.');
      error.status = 400;
      throw error;
    }
    const existing = db.prepare('SELECT id FROM events WHERE id = ?').get(id);
    if (!existing) {
      const error = new Error('Event not found.');
      error.status = 404;
      throw error;
    }
    const count = db.prepare('SELECT COUNT(*) AS count FROM registrations WHERE event_id = ?').get(id).count;
    if (count > 0) {
      const error = new Error('Events with registrations cannot be deleted. Cancel registrations first.');
      error.status = 409;
      throw error;
    }
    db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return { id, deleted: true };
  }

  function list({ page = 1, limit = 20, query = '' } = {}) {
    if (!Number.isSafeInteger(page) || page < 1 ||
        !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      const error = new Error('page must be positive and limit must be between 1 and 100.');
      error.status = 400;
      throw error;
    }
    const search = String(query).trim();
    const where = search ? 'WHERE title LIKE ? OR category LIKE ? OR venue LIKE ?' : '';
    const pattern = '%' + search + '%';
    const params = search ? [pattern, pattern, pattern] : [];
    const total = db.prepare('SELECT COUNT(*) AS count FROM events ' + where).get(...params).count;
    const items = db.prepare(`
      SELECT e.*,
        (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS registered
      FROM events e ${where}
      ORDER BY e.event_date, e.id
      LIMIT ? OFFSET ?
    `).all(...params, limit, (page - 1) * limit);
    return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  return Object.freeze({ create, updateById, remove, list });
}

module.exports = { createEventService };
