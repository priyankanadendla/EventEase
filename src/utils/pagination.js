'use strict';

function parsePagination(query = {}, options = {}) {
  const defaultLimit = options.defaultLimit ?? 10;
  const maxLimit = options.maxLimit ?? 50;

  if (!Number.isSafeInteger(defaultLimit) || defaultLimit < 1) throw new TypeError('defaultLimit must be a positive integer.');
  if (!Number.isSafeInteger(maxLimit) || maxLimit < defaultLimit) throw new TypeError('maxLimit must be an integer greater than or equal to defaultLimit.');

  const parsePositive = value => {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    if (String(value).trim() === '') return null;
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  };

  const page = parsePositive(query.page) ?? 1;
  const requestedLimit = parsePositive(query.limit) ?? defaultLimit;
  const limit = Math.min(requestedLimit, maxLimit);
  return { page, limit, offset: (page - 1) * limit };
}

module.exports = { parsePagination };
