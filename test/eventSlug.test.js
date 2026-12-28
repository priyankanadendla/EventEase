const test = require('node:test');
const assert = require('node:assert/strict');
const { slugifyEventTitle, eventSlug } = require('../src/utils/eventSlug');

test('normalizes titles into URL-safe slugs', () => {
  assert.equal(slugifyEventTitle('  Spring Tech & Design 2027! '), 'spring-tech-design-2027');
});
test('normalizes accents and bounds slug length', () => {
  assert.equal(slugifyEventTitle('Café Meetup'), 'cafe-meetup');
  assert.ok(slugifyEventTitle('A'.repeat(100)).length <= 80);
});
test('uses a stable ID suffix and handles empty titles', () => {
  assert.equal(eventSlug('Campus Music Night', 42), 'campus-music-night-42');
  assert.equal(eventSlug('🔥', 3), 'event-3');
});
test('rejects invalid inputs', () => {
  assert.throws(() => slugifyEventTitle(null), TypeError);
  assert.throws(() => eventSlug('Meetup', 0), TypeError);
});