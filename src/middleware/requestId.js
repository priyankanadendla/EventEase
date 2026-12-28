'use strict';
const { randomUUID } = require('node:crypto');
function requestId(options = {}) {
  const createId = options.createId || randomUUID;
  return function assignRequestId(req, res, next) {
    const id = createId();
    req.requestId = id;
    res.setHeader('X-Request-Id', id);
    return next();
  };
}
module.exports = { requestId };
