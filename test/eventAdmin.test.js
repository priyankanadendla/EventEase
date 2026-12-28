'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Database = require('better-sqlite3');
const { createEventService } = require('../src/services/eventAdmin');

function setup() {
  const db = new Database(':memory:');
  db.exec(`
    CREATE TABLE events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL,
      venue TEXT NOT NULL, event_date TEXT NOT NULL, capacity INTEGER NOT NULL,
      price REAL NOT NULL DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL, event_id INTEGER NOT NULL,
      FOREIGN KEY(event_id) REFERENCES events(id)
    );
  `);
  return db;
}
const valid = {
  title: 'Community Tech Day', category: 'Technology',
  description: 'A day for practical engineering workshops.',
  venue: 'Innovation Hall', event_date: '2027-05-20', capacity: 120, price: 25
};

test('creates an event after validating and normalizing input', () => {
  const db = setup();
  const service = createEventService(db);
  const event = service.create({ ...valid, title: '  Community Tech Day  ' });
  assert.equal(event.title, 'Community Tech Day');
  assert.equal(event.capacity, 120);
  db.close();
});

test('rejects invalid event data with a field-specific validation error', () => {
  const db = setup();
  assert.throws(() => createEventService(db).create({ ...valid, capacity: 0 }), error => {
    assert.equal(error.status, 400);
    assert.equal(error.field, 'capacity');
    return true;
  });
  db.close();
});

test('updates an existing event and rejects unknown IDs', () => {
  const db = setup();
  const service = createEventService(db);
  const event = service.create(valid);
  const changed = service.updateById(event.id, { ...valid, title: 'Updated Tech Day' });
  assert.equal(changed.title, 'Updated Tech Day');
  assert.throws(() => service.updateById(999, valid), { status: 404 });
  db.close();
});

test('prevents deleting an event that already has registrations', () => {
  const db = setup();
  const service = createEventService(db);
  const event = service.create(valid);
  db.prepare('INSERT INTO registrations(user_id, event_id) VALUES(?, ?)').run(1, event.id);
  assert.throws(() => service.remove(event.id), { status: 409 });
  assert.ok(db.prepare('SELECT id FROM events WHERE id = ?').get(event.id));
  db.close();
});

test('deletes an unused event and reports missing IDs', () => {
  const db = setup();
  const service = createEventService(db);
  const event = service.create(valid);
  assert.deepEqual(service.remove(event.id), { id: event.id, deleted: true });
  assert.throws(() => service.remove(event.id), { status: 404 });
  db.close();
});

test('lists events with search and bounded pagination metadata', () => {
  const db = setup();
  const service = createEventService(db);
  service.create(valid);
  service.create({ ...valid, title: 'Design Meetup', category: 'Design' });
  const result = service.list({ page: 1, limit: 1, query: 'Tech' });
  assert.equal(result.items.length, 1);
  assert.equal(result.pagination.total, 1);
  assert.equal(result.pagination.totalPages, 1);
  assert.throws(() => service.list({ page: 0 }), { status: 400 });
  db.close();
});
