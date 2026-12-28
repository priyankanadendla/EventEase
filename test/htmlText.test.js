const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeHtmlText, truncateText } = require('../src/utils/htmlText');

test('escapes HTML metacharacters including quotes and backticks', () => {
  assert.equal(escapeHtmlText('<script a="b">x & y</script>'), '&lt;script a=&quot;b&quot;&gt;x &amp; y&lt;/script&gt;');
  assert.equal(escapeHtmlText("`'"), '&#96;&#39;');
});
test('handles nullish values and non-string input', () => {
  assert.equal(escapeHtmlText(null), '');
  assert.equal(escapeHtmlText(42), '42');
});
test('truncates without exceeding the requested length', () => {
  assert.equal(truncateText('EventEase platform', 10), 'EventEase…');
  assert.equal(truncateText('short', 10), 'short');
  assert.equal(truncateText('anything', 0), '');
});
test('rejects invalid maximum lengths', () => {
  assert.throws(() => truncateText('x', -1), TypeError);
  assert.throws(() => truncateText('x', 1.5), TypeError);
});