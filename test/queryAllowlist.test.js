const test = require('node:test');
const assert = require('node:assert/strict');
const { pickQuery } = require('../src/utils/queryAllowlist');
test('copies only explicitly allowed query keys', () => assert.deepEqual(pickQuery({ q: ' tech ', admin: 'true' }, ['q']), { q: 'tech' }));
test('normalizes single-value query arrays', () => assert.deepEqual(pickQuery({ category: ['Music'] }, ['category']), { category: 'Music' }));
test('ignores arrays with multiple values and non-string input', () => assert.deepEqual(pickQuery({ q: ['a', 'b'], page: 2 }, ['q', 'page']), {}));
test('bounds values and validates arguments', () => { assert.equal(pickQuery({ q: 'abcdef' }, ['q'], { maxValueLength: 3 }).q, 'abc'); assert.throws(() => pickQuery({}, 'q'), TypeError); });