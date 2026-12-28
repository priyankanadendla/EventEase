function parsePageQuery(query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) {
  if (!Number.isSafeInteger(defaultLimit) || defaultLimit < 1 || !Number.isSafeInteger(maxLimit) || maxLimit < defaultLimit) throw new TypeError('Invalid pagination configuration');
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? defaultLimit : Number(query.limit);
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > maxLimit) return { valid: false, error: 'page must be positive and limit must be between 1 and ' + maxLimit + '.' };
  return { valid: true, page, limit, offset: (page - 1) * limit };
}
module.exports = { parsePageQuery };