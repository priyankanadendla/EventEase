const test = require('node:test');
const assert = require('node:assert/strict');
const { publicCache, privateNoStore } = require('../src/utils/cachePolicy');
test('creates bounded public cache directives', () => assert.equal(publicCache(120, 15), 'public, max-age=120, stale-while-revalidate=15'));
test('supports zero-age revalidation', () => assert.equal(publicCache(0, 0), 'public, max-age=0, stale-while-revalidate=0'));
test('rejects invalid cache durations', () => { assert.throws(() => publicCache(-1), TypeError); assert.throws(() => publicCache(90000), TypeError); assert.throws(() => publicCache(1.5), TypeError); });
test('provides a no-store policy for private responses', () => assert.equal(privateNoStore(), 'private, no-store, max-age=0'));