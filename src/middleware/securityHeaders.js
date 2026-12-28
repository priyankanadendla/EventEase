'use strict';
const DEFAULT_HEADERS = Object.freeze({
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
});
function securityHeaders(options = {}) {
  const headers = { ...DEFAULT_HEADERS, ...(options.headers || {}) };
  return function applySecurityHeaders(req, res, next) {
    for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
    return next();
  };
}
module.exports = { DEFAULT_HEADERS, securityHeaders };
