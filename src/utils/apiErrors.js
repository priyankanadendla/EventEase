const DEFINITIONS = Object.freeze({
  VALIDATION_ERROR: { status: 400, message: 'The request contains invalid data.' },
  AUTHENTICATION_REQUIRED: { status: 401, message: 'Authentication is required.' },
  FORBIDDEN: { status: 403, message: 'You do not have permission to perform this action.' },
  RESOURCE_NOT_FOUND: { status: 404, message: 'The requested resource was not found.' },
  CONFLICT: { status: 409, message: 'The request conflicts with the current resource state.' },
  RATE_LIMITED: { status: 429, message: 'Too many requests. Please try again later.' },
  INTERNAL_ERROR: { status: 500, message: 'An unexpected error occurred.' }
});

function apiError(code, details) {
  const definition = DEFINITIONS[code] || DEFINITIONS.INTERNAL_ERROR;
  const response = { error: { code: DEFINITIONS[code] ? code : 'INTERNAL_ERROR', message: definition.message } };
  if (details && typeof details === 'object' && !Array.isArray(details)) response.error.details = details;
  return { status: definition.status, body: response };
}

module.exports = { apiError, ERROR_CODES: Object.freeze(Object.keys(DEFINITIONS)) };