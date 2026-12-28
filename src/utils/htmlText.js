const HTML_ENTITIES = Object.freeze({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;'
});

function escapeHtmlText(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"'`]/g, character => HTML_ENTITIES[character]);
}

function truncateText(value, maxLength) {
  if (!Number.isSafeInteger(maxLength) || maxLength < 0) throw new TypeError('maxLength must be a non-negative integer');
  const text = value == null ? '' : String(value);
  if (text.length <= maxLength) return text;
  return maxLength === 0 ? '' : text.slice(0, maxLength - 1).trimEnd() + '…';
}

module.exports = { escapeHtmlText, truncateText };