function pickQuery(query, allowed, { maxValueLength = 200 } = {}) {
  if (!query || typeof query !== 'object' || Array.isArray(query) || !Array.isArray(allowed) || allowed.some(key => typeof key !== 'string' || !key) || !Number.isSafeInteger(maxValueLength) || maxValueLength < 1) throw new TypeError('Invalid query allowlist arguments');
  const result = {};
  for (const key of allowed) {
    const value = query[key];
    if (typeof value === 'string') result[key] = value.trim().slice(0, maxValueLength);
    else if (Array.isArray(value) && value.length === 1 && typeof value[0] === 'string') result[key] = value[0].trim().slice(0, maxValueLength);
  }
  return result;
}
module.exports = { pickQuery };