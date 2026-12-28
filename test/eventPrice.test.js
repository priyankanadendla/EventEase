const test = require('node:test');
const assert = require('node:assert/strict');
const { formatEventPrice } = require('../src/utils/eventPrice');
test('formats INR amounts using Indian locale grouping', () => assert.match(formatEventPrice(12500), /12,500/));
test('supports alternate currency and locale', () => assert.match(formatEventPrice(10, { currency: 'USD', locale: 'en-US' }), /10/));
test('rejects negative and non-finite amounts', () => { assert.throws(() => formatEventPrice(-1), TypeError); assert.throws(() => formatEventPrice(Infinity), TypeError); });
test('rejects invalid currency codes', () => assert.throws(() => formatEventPrice(10, { currency: 'rupee' }), TypeError));