'use strict';

function mapAudit(row) {
  if (!row) return null;
  return {
    id: row.id,
    actorId: row.actor_id,
    actorName: row.actor_name || 'System',
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    details: row.details,
    createdAt: row.created_at,
  };
}

class AuditRepository {
  constructor(db) {
    this.db = db;
  }

  log({ actorId = null, action, entityType = null, entityId = null, details = null }) {
    this.db
      .prepare('INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)')
      .run(actorId, action, entityType, entityId, details);
  }

  list({ action, actorId, limit = 100, offset = 0 } = {}) {
    const where = [];
    const params = [];
    if (action) { where.push('a.action = ?'); params.push(action); }
    if (actorId) { where.push('a.actor_id = ?'); params.push(actorId); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    return this.db
      .prepare(
        `SELECT a.*, u.full_name AS actor_name
         FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
         ${whereSql} ORDER BY a.created_at DESC, a.id DESC LIMIT ? OFFSET ?`
      )
      .all(...params, Math.min(Number(limit) || 100, 500), Number(offset) || 0)
      .map(mapAudit);
  }

  count() {
    return this.db.prepare('SELECT COUNT(*) AS n FROM audit_logs').get().n;
  }

  actions() {
    return this.db.prepare('SELECT DISTINCT action FROM audit_logs ORDER BY action').all().map((r) => r.action);
  }
}

module.exports = { AuditRepository, mapAudit };
