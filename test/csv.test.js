const test = require('node:test');
const assert = require('node:assert/strict');
const { csvCell, toCsv } = require('../src/utils/csv');

test('quotes values and doubles embedded quotes', () => {
  assert.equal(csvCell('A "quote"'), '"A ""quote"""');
});
test('neutralizes spreadsheet formula prefixes', () => {
  assert.equal(csvCell('=1+1'), '"\'=1+1"');
  assert.equal(csvCell('  @SUM(A1)'), '"\'  @SUM(A1)"');
});
test('writes UTF-8 BOM and CRLF separated rows', () => {
  const csv = toCsv([{ name: 'Priya', score: 10 }], ['name', 'score']);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.equal(csv, '\uFEFF"name","score"\r\n"Priya","10"');
});
test('validates rows and columns', () => {
  assert.throws(() => toCsv([], []), TypeError);
  assert.throws(() => toCsv([null], ['name']), TypeError);
});