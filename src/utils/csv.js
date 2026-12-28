'use strict';

function cell(value) {
  let text = value == null ? '' : String(value);
  if (/^[\s]*[=+\-@]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function toCsv(columns, rows) {
  if (!Array.isArray(columns) || !Array.isArray(rows)) {
    throw new TypeError('columns and rows must be arrays');
  }
  const delimiter = String.fromCharCode(44);
  const header = columns.map(cell).join(delimiter);
  const body = rows.map(row => columns.map(column => cell(row[column])).join(delimiter));
  return [header, ...body].join('\r\n');
}

module.exports = { toCsv, cell };
