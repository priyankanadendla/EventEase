const test = require('node:test');
const assert = require('node:assert/strict');
const { parsePageQuery } = require('../src/utils/paginationQuery');
test('applies defaults and calculates offsets', () => assert.deepEqual(parsePageQuery({}), { valid: true, page: 1, limit: 20, offset: 0 }));
test('accepts numeric query strings', () => assert.deepEqual(parsePageQuery({ page: '3', limit: '10' }), { valid: true, page: 3, limit: 10, offset: 20 }));
test('rejects zero, fractional and excessive values', () => { assert.equal(parsePageQuery({ page: 0 }).valid, false); assert.equal(parsePageQuery({ page: '1.2' }).valid, false); assert.equal(parsePageQuery({ limit: 101 }).valid, false); });
test('supports endpoint-specific limits', () => assert.equal(parsePageQuery({ limit: 50 }, { defaultLimit: 10, maxLimit: 50 }).valid, true));