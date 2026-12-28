const path = require('node:path');
const fs = require('node:fs');
const db = require('../src/database');

async function main() {
  const destination = process.argv[2];
  if (!destination) {
    console.error('Usage: node scripts/backup-database.js <destination.db>');
    process.exitCode = 1;
    return;
  }

  const absolutePath = path.resolve(destination);
  if (fs.existsSync(absolutePath)) {
    console.error(`Refusing to overwrite existing backup: ${absolutePath}`);
    process.exitCode = 1;
    return;
  }

  await db.backup(absolutePath);
  console.log(`SQLite backup created: ${absolutePath}`);
}

main().catch((error) => {
  console.error('Database backup failed:', error.message);
  process.exitCode = 1;
}).finally(() => db.close());
