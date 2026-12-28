'use strict';

const { getPendingMigrations } = require('./migrationPlanner');

function runMigrations(db, migrations) {
  if (!db || typeof db.prepare !== 'function' || typeof db.exec !== 'function' || typeof db.transaction !== 'function') {
    throw new TypeError('A better-sqlite3 compatible database is required.');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const applied = db.prepare('SELECT version FROM schema_migrations ORDER BY version')
    .all().map(row => row.version);
  const pending = getPendingMigrations(migrations, applied);
  const record = db.prepare('INSERT INTO schema_migrations (version, name) VALUES (?, ?)');

  for (const migration of pending) {
    if (!migration.statements.every(statement => typeof statement === 'string' && statement.trim())) {
      throw new TypeError('Migration statements must be non-empty SQL strings.');
    }
    const applyOne = db.transaction(() => {
      for (const statement of migration.statements) db.exec(statement);
      record.run(migration.version, migration.name);
    });
    applyOne.immediate();
  }

  return { applied: pending.map(({ version, name }) => ({ version, name })), currentVersion: pending.at(-1)?.version ?? Math.max(0, ...applied) };
}

module.exports = { runMigrations };
