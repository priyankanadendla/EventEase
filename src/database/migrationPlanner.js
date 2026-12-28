'use strict';
function getPendingMigrations(migrations, appliedVersions = []) {
  if (!Array.isArray(migrations) || !Array.isArray(appliedVersions)) throw new TypeError('Migrations and applied versions must be arrays.');
  const seen = new Set();
  for (const migration of migrations) {
    if (!migration || !Number.isSafeInteger(migration.version) || migration.version <= 0 || typeof migration.name !== 'string' || !Array.isArray(migration.statements)) {
      throw new TypeError('Each migration requires a positive integer version, name, and statements array.');
    }
    if (seen.has(migration.version)) throw new Error('Duplicate migration version: ' + migration.version);
    seen.add(migration.version);
  }
  const applied = new Set(appliedVersions);
  if (applied.size !== appliedVersions.length) throw new Error('Applied migration versions must be unique.');
  return migrations.filter(migration => !applied.has(migration.version)).slice().sort((a, b) => a.version - b.version);
}
module.exports = { getPendingMigrations };
