const test = require('node:test');
const assert = require('node:assert/strict');
const { buildHealthResponse } = require('../src/utils/healthResponse');
test('builds healthy status with timestamp and checks', () => { const r = buildHealthResponse({ checks: { database: true }, now: new Date('2027-01-01Z') }); assert.equal(r.status, 'ok'); assert.equal(r.checks.database, 'ok'); });
test('marks response degraded when a check fails', () => assert.equal(buildHealthResponse({ checks: { database: false } }).status, 'degraded'));
test('handles no configured checks as healthy', () => assert.equal(buildHealthResponse().status, 'ok'));
test('rejects invalid checks and timestamps', () => { assert.throws(() => buildHealthResponse({ checks: [] }), TypeError); assert.throws(() => buildHealthResponse({ now: 'invalid' }), TypeError); });