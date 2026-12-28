function normalizeSearchQuery(value, { maxLength = 100 } = {}) {
  if (!Number.isSafeInteger(maxLength) || maxLength < 1) throw new TypeError('maxLength must be a positive integer');
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}
function buildEventSearchPattern(value, options) {
  const query = normalizeSearchQuery(value, options);
  return query ? '%' + query.replace(/[\\%_]/g, character => '\\' + character) + '%' : null;
}
module.exports = { normalizeSearchQuery, buildEventSearchPattern };