function isISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validateDateRange(from, to) {
  if (from && !isISODate(from)) return { valid: false, error: 'from must be a valid YYYY-MM-DD date.' };
  if (to && !isISODate(to)) return { valid: false, error: 'to must be a valid YYYY-MM-DD date.' };
  if (from && to && from > to) return { valid: false, error: 'from must not be after to.' };
  return { valid: true, from: from || null, to: to || null };
}
module.exports = { isISODate, validateDateRange };