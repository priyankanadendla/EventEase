'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { cancelRegistration } = require('../src/services/registrationCancellation');

function fakeDb(changes) {
  return {
    calls: [],
    prepare(sql) {
      return {
        run(...params) {
          this.lastCall = { sql, params };
          return { changes };
        }
      };
    }
  };
}

test('deletes only the current user registration for the selected event', () => {
  const db = fakeDb(1);
  assert.deepEqual(cancelRegistration(db, 7, 12), { cancelled: true });
});

test('reports when no matching registration exists', () => {
  assert.deepEqual(cancelRegistration(fakeDb(0), 7, 12), { cancelled: false });
});

test('rejects invalid identifiers before querying the database', () => {
  const db = fakeDb(0);
  assert.throws(() => cancelRegistration(db, 0, 12), /user ID/);
  assert.throws(() => cancelRegistration(db, 7, -1), /event ID/);
});
