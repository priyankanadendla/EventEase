const SENSITIVE_KEYS = /password|token|secret|authorization|cookie|email/i;

function sanitizeAuditMetadata(input, { maxDepth = 4, maxStringLength = 500 } = {}) {
  if (!Number.isSafeInteger(maxDepth) || maxDepth < 0 || !Number.isSafeInteger(maxStringLength) || maxStringLength < 1) {
    throw new TypeError('Invalid sanitizer limits');
  }
  const visit = (value, depth) => {
    if (value === null || typeof value === 'boolean' || typeof value === 'number') return value;
    if (typeof value === 'string') return value.slice(0, maxStringLength);
    if (Array.isArray(value)) return depth >= maxDepth ? '[Max depth]' : value.slice(0, 50).map(item => visit(item, depth + 1));
    if (typeof value === 'object') {
      if (depth >= maxDepth) return '[Max depth]';
      const result = {};
      for (const [key, child] of Object.entries(value).slice(0, 50)) {
        result[key] = SENSITIVE_KEYS.test(key) ? '[Redacted]' : visit(child, depth + 1);
      }
      return result;
    }
    return String(value);
  };
  return visit(input && typeof input === 'object' ? input : {}, 0);
}

module.exports = { sanitizeAuditMetadata };