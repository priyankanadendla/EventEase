'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createShutdownHandler } = require('./shutdown');

test('shutdown is idempotent and closes HTTP server before database', () => {
  const calls = [];
  const server = {
    closeIdleConnections() { calls.push('idle'); },
    close(callback) { calls.push('server'); callback(); }
  };
  const db = { close() { calls.push('database'); } };
  const logger = { info(message) { calls.push(message); }, error(message) { calls.push(message); } };
  const exits = [];
  const shutdown = createShutdownHandler({ server, db, logger, timeoutMs: 1000, exit: code => exits.push(code) });

  shutdown('SIGTERM');
  shutdown('SIGINT');

  assert.equal(calls.filter(call => call === 'server').length, 1);
  assert.ok(calls.indexOf('server') < calls.indexOf('database'));
  assert.deepEqual(exits, [0]);
});

test('shutdown rejects incomplete dependencies', () => {
  assert.throws(() => createShutdownHandler({ server: {}, db: {}, logger: {} }), /HTTP server/);
});
