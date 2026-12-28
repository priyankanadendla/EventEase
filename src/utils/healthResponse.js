function buildHealthResponse({ app = 'EventEase API', checks = {}, now = new Date() } = {}) {
  if (!checks || typeof checks !== 'object' || Array.isArray(checks)) throw new TypeError('checks must be an object');
  const timestamp = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(timestamp.getTime())) throw new TypeError('now must be a valid date');
  const entries = Object.entries(checks);
  const healthy = entries.every(([, value]) => value === true);
  return { status: healthy ? 'ok' : 'degraded', app, timestamp: timestamp.toISOString(), checks: Object.fromEntries(entries.map(([name, value]) => [name, value === true ? 'ok' : 'failed'])) };
}
module.exports = { buildHealthResponse };