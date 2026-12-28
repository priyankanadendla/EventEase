function safeDownloadName(value, fallback = 'download') {
  if (typeof fallback !== 'string' || !fallback.trim()) throw new TypeError('fallback must be a non-empty string');
  const raw = typeof value === 'string' ? value : '';
  const cleaned = raw.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\\/\r\n\0]/g, '-').replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '').slice(0, 100);
  return cleaned || fallback;
}
module.exports = { safeDownloadName };