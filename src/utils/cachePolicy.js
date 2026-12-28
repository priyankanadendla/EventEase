function publicCache(maxAgeSeconds = 60, staleWhileRevalidateSeconds = 30) {
  for (const value of [maxAgeSeconds, staleWhileRevalidateSeconds]) {
    if (!Number.isSafeInteger(value) || value < 0 || value > 86400) throw new TypeError('Cache durations must be integers between 0 and 86400');
  }
  return 'public, max-age=' + maxAgeSeconds + ', stale-while-revalidate=' + staleWhileRevalidateSeconds;
}
function privateNoStore() {
  return 'private, no-store, max-age=0';
}
module.exports = { publicCache, privateNoStore };