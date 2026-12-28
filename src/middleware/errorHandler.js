'use strict';
function errorHandler(options = {}) {
  const logger = options.logger || console;
  return function handleError(error, req, res, next) {
    if (res.headersSent) return next(error);
    if (error && error.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request body is too large.' });
    }
    if (error instanceof SyntaxError && error.status === 400 && Object.prototype.hasOwnProperty.call(error, 'body')) {
      return res.status(400).json({ error: 'Request body must contain valid JSON.' });
    }
    if (logger && typeof logger.error === 'function') {
      logger.error('Unhandled API error', { requestId: req.requestId, message: error?.message });
    }
    return res.status(500).json({ error: 'Unexpected server error.' });
  };
}
module.exports = { errorHandler };
