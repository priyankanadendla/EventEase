function slugifyEventTitle(title) {
  if (typeof title !== 'string') throw new TypeError('title must be a string');
  return title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/g, '');
}

function eventSlug(title, id) {
  if (!Number.isSafeInteger(id) || id < 1) throw new TypeError('id must be a positive integer');
  const base = slugifyEventTitle(title) || 'event';
  return base + '-' + id;
}

module.exports = { slugifyEventTitle, eventSlug };