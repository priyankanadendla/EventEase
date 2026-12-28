'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildEventSearch, escapeLike, MAX_SEARCH_LENGTH } = require('../src/utils/eventSearch');

test('returns no pattern for empty or non-string input', () => {
  assert.deepEqual(buildEventSearch('   '), { query: '', pattern: null });
  assert.deepEqual(buildEventSearch(null), { query: '', pattern: null });
});

test('trims search input and creates a parameterized LIKE pattern', () => {
  assert.deepEqual(buildEventSearch('  music night  '), { query: 'music night', pattern: '%music night%' });
});

test('escapes SQL LIKE wildcard characters and backslashes', () => {
  assert.equal(escapeLike('50%_off\\sale'), '50\\%\\_off\\\\sale');
});

test('limits untrusted search input length', () => {
  assert.equal(buildEventSearch('x'.repeat(150)).query.length, MAX_SEARCH_LENGTH);
});
