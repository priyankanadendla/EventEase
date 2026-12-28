function csvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function toCsv(rows, columns) {
  if (!Array.isArray(rows) || !Array.isArray(columns) || columns.length === 0 ||
      columns.some(column => typeof column !== 'string' || !column)) {
    throw new TypeError('rows and non-empty string columns are required');
  }
  const lines = [columns.map(csvCell).join(',')];
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw new TypeError('each row must be an object');
    lines.push(columns.map(column => csvCell(row[column])).join(','));
  }
  return '\uFEFF' + lines.join('\r\n');
}

module.exports = { csvCell, toCsv };