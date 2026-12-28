function capacitySummary(capacity, registered) {
  if (!Number.isSafeInteger(capacity) || capacity < 0) throw new TypeError('capacity must be a non-negative integer');
  if (!Number.isSafeInteger(registered) || registered < 0) throw new TypeError('registered must be a non-negative integer');
  const remaining = Math.max(capacity - registered, 0);
  return {
    capacity,
    registered,
    remaining,
    isFull: registered >= capacity,
    isOverbooked: registered > capacity,
    occupancyPercent: capacity === 0 ? 100 : Math.min(100, Math.round((registered / capacity) * 100))
  };
}

function canAcceptRegistrations(capacity, registered, requested = 1) {
  if (!Number.isSafeInteger(requested) || requested < 1) return false;
  try {
    return capacitySummary(capacity, registered).remaining >= requested;
  } catch {
    return false;
  }
}

module.exports = { capacitySummary, canAcceptRegistrations };