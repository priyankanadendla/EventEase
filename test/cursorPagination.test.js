const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeCursor, decodeCursor } = require('../src/utils/cursorPagination');

test('round-trips a stable pagination cursor', () => {
  const cursor = encodeCursor({ createdAt: '2027-01-01 10:00:00', id: 23 }, 'cursor-secret');
  assert.deepEqual(decodeCursor(cursor, 'cursor-secret'), { createdAt: '2027-01-01 10:00:00', id: 23 });
});
test('rejects modified cursors and wrong secrets', () => {
  const cursor = encodeCursor({ createdAt: 'now', id: 1 }, 'secret');
  assert.equal(decodeCursor(cursor + 'x', 'secret'), null);
  assert.equal(decodeCursor(cursor, 'other'), null);
});
test('rejects malformed cursor values', () => {
  assert.equal(decodeCursor('bad', 'secret'), null);
  assert.throws(() => encodeCursor({ createdAt: '', id: 0 }, 'secret'), TypeError);
});
