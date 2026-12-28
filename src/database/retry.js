function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function withBusyRetry(operation, { attempts = 3, delayMs = 25, sleepFn = sleep } = {}) {
  if (typeof operation !== 'function' || !Number.isSafeInteger(attempts) || attempts < 1 ||
      !Number.isFinite(delayMs) || delayMs < 0 || typeof sleepFn !== 'function') {
    throw new TypeError('Invalid retry configuration');
  }
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation(attempt);
    } catch (error) {
      const busy = error && (error.code === 'SQLITE_BUSY' || error.code === 'SQLITE_LOCKED');
      if (!busy || attempt >= attempts) throw error;
      await sleepFn(delayMs * attempt);
    }
  }
}

module.exports = { withBusyRetry };