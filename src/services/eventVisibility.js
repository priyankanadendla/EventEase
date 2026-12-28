const VISIBILITY = Object.freeze({ DRAFT: 'draft', PUBLISHED: 'published', CANCELLED: 'cancelled' });
function canViewEvent(event, viewer = {}) {
  if (!event || !Object.values(VISIBILITY).includes(event.status)) return false;
  if (event.status === VISIBILITY.PUBLISHED) return true;
  return viewer.role === 'admin';
}
function canRegisterForEvent(event, now = new Date()) {
  if (!event || event.status !== VISIBILITY.PUBLISHED || event.cancelled_at) return false;
  const date = new Date(event.event_date + 'T23:59:59.999Z');
  const clock = now instanceof Date ? now : new Date(now);
  return !Number.isNaN(date.getTime()) && !Number.isNaN(clock.getTime()) && date >= clock;
}
module.exports = { VISIBILITY, canViewEvent, canRegisterForEvent };