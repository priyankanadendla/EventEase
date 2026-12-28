'use strict';
const TEXT_LIMITS = { title: 120, category: 50, description: 2000, venue: 160 };
function isRealIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validateEventInput(input = {}) {
  const value = {};
  for (const [field, max] of Object.entries(TEXT_LIMITS)) {
    const text = typeof input[field] === 'string' ? input[field].trim() : '';
    if (!text || text.length > max) return { valid: false, field, error: field + ' is required and must be at most ' + max + ' characters.' };
    value[field] = text;
  }
  if (!isRealIsoDate(input.event_date)) return { valid: false, field: 'event_date', error: 'Event date must be a real date in YYYY-MM-DD format.' };
  const capacity = Number(input.capacity);
  if (!Number.isSafeInteger(capacity) || capacity <= 0) return { valid: false, field: 'capacity', error: 'Capacity must be a positive whole number.' };
  const price = Number(input.price ?? 0);
  if (!Number.isFinite(price) || price < 0) return { valid: false, field: 'price', error: 'Price must be a non-negative number.' };
  return { valid: true, value: { ...value, event_date: input.event_date, capacity, price } };
}
module.exports = { isRealIsoDate, validateEventInput };
