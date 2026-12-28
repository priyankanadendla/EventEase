const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeSearchQuery, buildEventSearchPattern } = require('../src/utils/eventSearchQuery');
test('trims and collapses whitespace', () => assert.equal(normalizeSearchQuery('  tech\n  summit  '), 'tech summit'));
test('removes control characters and enforces maximum length', () => { assert.equal(normalizeSearchQuery('a\u0000b'), 'a b'); assert.equal(normalizeSearchQuery('abcdefgh', { maxLength: 4 }), 'abcd'); });
test('escapes SQL LIKE wildcard characters', () => assert.equal(buildEventSearchPattern('100%_ready'), '%100\\%\\_ready%'));
test('returns null for an empty query', () => assert.equal(buildEventSearchPattern('   '), null));