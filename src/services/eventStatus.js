function getEventStatus(eventDate, capacity, registered, now = new Date()) {
  if (typeof eventDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) throw new TypeError('eventDate must use YYYY-MM-DD');
  const date = new Date(eventDate + 'T00:00:00.000Z');
  const clock = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== eventDate || Number.isNaN(clock.getTime())) throw new TypeError('Invalid date');
  if (!Number.isSafeInteger(capacity) || capacity < 0 || !Number.isSafeInteger(registered) || registered < 0) throw new TypeError('Invalid capacity values');
  if (date.getTime() < Date.UTC(clock.getUTCFullYear(), clock.getUTCMonth(), clock.getUTCDate())) return 'completed';
  if (registered >= capacity) return 'full';
  return 'upcoming';
}
module.exports = { getEventStatus };