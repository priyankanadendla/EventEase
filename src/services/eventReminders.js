const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

function daysUntilEvent(eventDate, now = new Date()) {
  const event = parseDate(eventDate);
  const current = now instanceof Date ? now : new Date(now);
  if (!event || Number.isNaN(current.getTime())) return null;
  const today = Date.UTC(current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate());
  return Math.round((event.getTime() - today) / DAY_MS);
}

function isReminderDue(eventDate, daysBefore, now = new Date()) {
  if (!Number.isSafeInteger(daysBefore) || daysBefore < 0) return false;
  return daysUntilEvent(eventDate, now) === daysBefore;
}

module.exports = { daysUntilEvent, isReminderDue };