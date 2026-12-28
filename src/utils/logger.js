'use strict';
function createLogger(options = {}) {
  const sink = options.sink || (line => process.stdout.write(line + '\n'));
  const clock = options.clock || (() => new Date());
  if (typeof sink !== 'function' || typeof clock !== 'function') throw new TypeError('sink and clock must be functions.');
  function write(level, message, context = {}) {
    const record = {
      timestamp: clock().toISOString(),
      level,
      message: String(message),
      context: context && typeof context === 'object' ? context : {}
    };
    sink(JSON.stringify(record));
  }
  return {
    info: (message, context) => write('info', message, context),
    warn: (message, context) => write('warn', message, context),
    error: (message, context) => write('error', message, context)
  };
}
module.exports = { createLogger };
