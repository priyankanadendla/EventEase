'use strict';

function createShutdownHandler({ server, db, logger, timeoutMs = 10000, exit = process.exit }) {
  if (!server || typeof server.close !== 'function') throw new TypeError('An HTTP server is required.');
  if (!db || typeof db.close !== 'function') throw new TypeError('A database connection is required.');
  if (!logger || typeof logger.info !== 'function' || typeof logger.error !== 'function') throw new TypeError('A logger is required.');
  let started = false;

  return function shutdown(signal = 'unknown') {
    if (started) return;
    started = true;
    logger.info('Graceful shutdown started', { signal });

    const forceTimer = setTimeout(() => {
      logger.error('Graceful shutdown timed out; closing remaining connections.');
      if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
      try { db.close(); } finally { exit(1); }
    }, timeoutMs);
    if (typeof forceTimer.unref === 'function') forceTimer.unref();

    if (typeof server.closeIdleConnections === 'function') server.closeIdleConnections();
    server.close(error => {
      clearTimeout(forceTimer);
      if (error) {
        logger.error('HTTP server shutdown failed', { message: error.message });
        try { db.close(); } finally { exit(1); }
        return;
      }
      try {
        db.close();
        logger.info('Graceful shutdown completed');
        exit(0);
      } catch (closeError) {
        logger.error('Database shutdown failed', { message: closeError.message });
        exit(1);
      }
    });
  };
}

module.exports = { createShutdownHandler };
