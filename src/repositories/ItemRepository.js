'use strict';

function mapItem(row) {
  if (!row) return null;
  return {
    id: row.id,
    referenceNo: row.reference_no,
    type: row.type,
    title: row.title,
    category: row.category,
    description: row.description,
    location: row.location,
    dateOccurred: row.date_occurred,
    custodianInfo: row.custodian_info,
    photoUrl: row.photo_url,
    status: row.status,
    reportedBy: row.reported_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.reporter_name
      ? {
          reporter: {
            fullName: row.reporter_name,
            role: row.reporter_role,
            affiliation: row.reporter_affiliation,
          },
        }
      : {}),
    ...(row.claim_count !== undefined ? { claimCount: row.claim_count } : {}),
  };
}

const BASE_SELECT = `
  SELECT i.*, u.full_name AS reporter_name, u.role AS reporter_role, u.affiliation AS reporter_affiliation,
         (SELECT COUNT(*) FROM claims c WHERE c.item_id = i.id) AS claim_count
  FROM item_reports i
  JOIN users u ON u.id = i.reported_by
`;

class ItemRepository {
  constructor(db) {
    this.db = db;
  }

  create({ type, title, category, description, location, dateOccurred, custodianInfo, photoUrl, reportedBy }) {
    const result = this.db
      .prepare(
        `INSERT INTO item_reports (reference_no, type, title, category, description, location, date_occurred, custodian_info, photo_url, reported_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(`TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, type, title, category, description, location, dateOccurred, custodianInfo, photoUrl, reportedBy);
    return Number(result.lastInsertRowid);
  }

  setReference(id, referenceNo) {
    this.db.prepare('UPDATE item_reports SET reference_no = ? WHERE id = ?').run(referenceNo, id);
  }

  findById(id) {
    return mapItem(this.db.prepare(`${BASE_SELECT} WHERE i.id = ?`).get(id));
  }

  list({ q, type, category, location, status, from, to, page = 1, pageSize = 9, includeArchived = false, reportedBy } = {}) {
    const where = [];
    const params = [];

    if (!includeArchived) where.push("i.status <> 'archived'");
    if (type) { where.push('i.type = ?'); params.push(type); }
    if (category) { where.push('i.category = ?'); params.push(category); }
    if (status) { where.push('i.status = ?'); params.push(status); }
    if (reportedBy) { where.push('i.reported_by = ?'); params.push(reportedBy); }
    if (location) {
      where.push('i.location LIKE ?');
      params.push(`%${location}%`);
    }
    if (from) { where.push('i.date_occurred >= ?'); params.push(from); }
    if (to) { where.push('i.date_occurred <= ?'); params.push(to); }
    if (q) {
      where.push('(i.title LIKE ? OR i.description LIKE ? OR i.category LIKE ? OR i.location LIKE ? OR i.reference_no LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = this.db.prepare(`SELECT COUNT(*) AS n FROM item_reports i ${whereSql}`).get(...params).n;

    const safePageSize = Math.min(Math.max(Number(pageSize) || 9, 1), 50);
    const offset = (Math.max(Number(page) || 1, 1) - 1) * safePageSize;
    const rows = this.db
      .prepare(`${BASE_SELECT} ${whereSql} ORDER BY i.created_at DESC, i.id DESC LIMIT ? OFFSET ?`)
      .all(...params, safePageSize, offset);

    return {
      items: rows.map(mapItem),
      total,
      page: Math.max(Number(page) || 1, 1),
      pageSize: safePageSize,
      totalPages: Math.max(Math.ceil(total / safePageSize), 1),
    };
  }

  listByUser(userId) {
    return this.db
      .prepare(`${BASE_SELECT} WHERE i.reported_by = ? ORDER BY i.created_at DESC, i.id DESC`)
      .all(userId)
      .map(mapItem);
  }

  updateStatus(id, status) {
    this.db
      .prepare("UPDATE item_reports SET status = ?, updated_at = datetime('now') WHERE id = ?")
      .run(status, id);
    return this.findById(id);
  }

  update(id, fields) {
    const columns = {
      title: 'title',
      category: 'category',
      description: 'description',
      location: 'location',
      dateOccurred: 'date_occurred',
      custodianInfo: 'custodian_info',
    };
    const sets = [];
    const params = [];
    for (const [key, column] of Object.entries(columns)) {
      if (fields[key] !== undefined) {
        sets.push(`${column} = ?`);
        params.push(fields[key]);
      }
    }
    if (sets.length) {
      params.push(id);
      this.db
        .prepare(`UPDATE item_reports SET ${sets.join(', ')}, updated_at = datetime('now') WHERE id = ?`)
        .run(...params);
    }
    return this.findById(id);
  }

  counts() {
    const byStatus = Object.fromEntries(
      this.db.prepare('SELECT status, COUNT(*) AS n FROM item_reports GROUP BY status').all().map((r) => [r.status, r.n])
    );
    const byType = Object.fromEntries(
      this.db.prepare('SELECT type, COUNT(*) AS n FROM item_reports GROUP BY type').all().map((r) => [r.type, r.n])
    );
    return {
      total: Object.values(byStatus).reduce((a, b) => a + b, 0),
      open: byStatus.open || 0,
      claimPending: byStatus.claim_pending || 0,
      claimed: byStatus.claimed || 0,
      returned: byStatus.returned || 0,
      archived: byStatus.archived || 0,
      lost: byType.lost || 0,
      found: byType.found || 0,
    };
  }

  recent(limit = 6) {
    return this.db
      .prepare(`${BASE_SELECT} WHERE i.status <> 'archived' ORDER BY i.created_at DESC, i.id DESC LIMIT ?`)
      .all(limit)
      .map(mapItem);
  }

  categories() {
    return this.db
      .prepare("SELECT DISTINCT category FROM item_reports WHERE status <> 'archived' ORDER BY category")
      .all()
      .map((r) => r.category);
  }
}

module.exports = { ItemRepository, mapItem };
