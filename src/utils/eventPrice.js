function formatEventPrice(value, { currency = 'INR', locale = 'en-IN' } = {}) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) throw new TypeError('price must be a non-negative finite number');
  if (typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) throw new TypeError('currency must be a three-letter ISO code');
  return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
}
module.exports = { formatEventPrice };