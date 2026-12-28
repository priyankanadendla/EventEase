'use strict';

function recordAuditLog(db, entry) {
  if (!db || typeof db.prepare !== 'function') throw new TypeError('A database connection is required.');
  if (!entry || !Number.isSafeInteger(Number(entry.actorUserId)) || Number(entry.actorUserId) <= 0) {
    throw new TypeError('A valid actorUserId is required.');
  }
  for (const key of ['action', 'entityType']) {
    if (typeof entry[key] !== 'string' || !entry[key].trim()) throw new TypeError(key + ' is required.');
  }
  if (!Number.isSafeInteger(Number(entry.entityId)) || Number(entry.entityId) <= 0) {
    throw new TypeError('A valid entityId is required.');
  }
  const metadata = entry.metadata === undefined ? {} : entry.metadata;
  const metadataJson = JSON.stringify(metadata);
  if (metadataJson.length > 10000) throw new RangeError('Audit metadata exceeds 10000 characters.');
  const result = db.prepare(`
    INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, metadata_json)
    VALUES (?, ?, ?, ?, ?)
  `).run(Number(entry.actorUserId), entry.action.trim(), entry.entityType.trim(), Number(entry.entityId), metadataJson);
  return result.lastInsertRowid;
}

module.exports = { recordAuditLog };
