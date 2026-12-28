const test = require('node:test');
const assert = require('node:assert/strict');
const { isISODate, validateDateRange } = require('../src/utils/dateRange');
test('validates real ISO calendar dates', () => { assert.equal(isISODate('2027-02-28'), true); assert.equal(isISODate('2027-02-30'), false); });
test('accepts complete and open-ended ranges', () => { assert.equal(validateDateRange('2027-01-01', '2027-01-31').valid, true); assert.equal(validateDateRange('', '2027-01-31').valid, true); });
test('rejects reversed ranges and malformed boundaries', () => { assert.equal(validateDateRange('2027-02-01', '2027-01-01').valid, false); assert.equal(validateDateRange('bad', '').valid, false); });
test('normalizes empty bounds to null', () => assert.deepEqual(validateDateRange('', ''), { valid: true, from: null, to: null }));