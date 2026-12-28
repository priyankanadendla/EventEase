'use strict';
function success(data, meta) {
  const response = { success: true, data };
  if (meta !== undefined) response.meta = meta;
  return response;
}
function failure(message, code) {
  return { success: false, error: { message: String(message), ...(code ? { code: String(code) } : {}) } };
}
module.exports = { success, failure };
