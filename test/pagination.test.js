'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parsePagination } = require('../src/utils/pagination');

test('uses safe defaults when query parameters are absent', () => {
  assert.deepEqual(parsePagination(), { page: 1, limit: 10, offset: 0 });
});

test('calculates page offsets', () => {
  assert.deepEqual(parsePagination({ page: '3', limit: '20' }), { page: 3, limit: 20, offset: 40 });
});

test('clamps requested limit to configured maximum', () => {
  assert.deepEqual(parsePagination({ page: '2', limit: '500' }, { maxLimit: 25 }), { page: 2, limit: 25, offset: 25 });
});

test('falls back for malformed, fractional, and negative values', () => {
  assert.deepEqual(parsePagination({ page: '-1', limit: '2.5' }), { page: 1, limit: 10, offset: 0 });
});
