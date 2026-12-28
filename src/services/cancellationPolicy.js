function evaluateCancellation({ eventDate, now = new Date(), cutoffHours = 24 }) {
  if (typeof eventDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    throw new TypeError('eventDate must use YYYY-MM-DD format');
  }
  const event = new Date(eventDate + 'T00:00:00.000Z');
  const clock = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(event.getTime()) || event.toISOString().slice(0, 10) !== eventDate || Number.isNaN(clock.getTime())) {
    throw new TypeError('A valid event date and current time are required');
  }
  if (!Number.isFinite(cutoffHours) || cutoffHours < 0 || cutoffHours > 8760) throw new TypeError('cutoffHours must be between 0 and 8760');
  const hoursRemaining = (event.getTime() - clock.getTime()) / 3600000;
  return {
    allowed: hoursRemaining >= cutoffHours,
    hoursRemaining: Math.round(hoursRemaining * 100) / 100,
    cutoffHours,
    reason: hoursRemaining >= cutoffHours ? null : 'The cancellation deadline has passed.'
  };
}

module.exports = { evaluateCancellation };