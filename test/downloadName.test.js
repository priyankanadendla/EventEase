const test = require('node:test');
const assert = require('node:assert/strict');
const { safeDownloadName } = require('../src/utils/downloadName');
test('normalizes names and preserves safe extensions', () => assert.equal(safeDownloadName('Event Report.csv'), 'Event-Report.csv'));
test('removes path separators and control characters', () => assert.equal(safeDownloadName('../../secret\r\n.csv'), 'secret-.csv'));
test('uses fallback for empty or unsafe names', () => assert.equal(safeDownloadName('🔥'), 'download'));
test('bounds output and validates fallback', () => { assert.ok(safeDownloadName('a'.repeat(150)).length <= 100); assert.throws(() => safeDownloadName('', ' '), TypeError); });