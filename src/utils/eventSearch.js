'use strict';

const MAX_SEARCH_LENGTH = 100;

function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, character => '\\' + character);
}

function buildEventSearch(query) {
  const normalized = typeof query === 'string'
    ? query.trim().slice(0, MAX_SEARCH_LENGTH)
    : '';
  if (!normalized) return { query: '', pattern: null };
  return { query: normalized, pattern: '%' + escapeLike(normalized) + '%' };
}

module.exports = { MAX_SEARCH_LENGTH, escapeLike, buildEventSearch };
