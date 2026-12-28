function aggregateEventMetrics(events) {
  if (!Array.isArray(events)) throw new TypeError('events must be an array');
  let totalCapacity = 0, totalRegistrations = 0, fullEvents = 0, upcomingEvents = 0, validEventCount = 0;
  for (const event of events) {
    if (!event || !Number.isSafeInteger(event.capacity) || event.capacity < 0 || !Number.isSafeInteger(event.registered) || event.registered < 0) continue;
    validEventCount++; totalCapacity += event.capacity; totalRegistrations += event.registered;
    if (event.registered >= event.capacity) fullEvents++;
    if (event.status === 'upcoming') upcomingEvents++;
  }
  return { eventCount: events.length, validEventCount, totalCapacity, totalRegistrations, remainingSeats: Math.max(totalCapacity - totalRegistrations, 0), fullEvents, upcomingEvents };
}
module.exports = { aggregateEventMetrics };