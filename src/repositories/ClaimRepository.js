'use strict';

function mapClaim(row) {
  if (!row) return null;
  return {
    id: row.id,
    referenceNo: row.reference_no,
    itemId: row.item_id,
    claimantId: row.claimant_id,
    evidenceDescription: row.evidence_description,
    serialNumber: row.serial_number,
    identifyingMarks: row.identifying_marks,
    evidencePhotoUrl: row.evidence_photo_url,
    status: row.status,
    reviewerId: row.reviewer_id,
    reviewNotes: row.review_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.item_title !== undefined
      ? {
          item: {
            id: row.item_id,
            title: row.item_title,
            category: row.item_category,
            referenceNo: row.item_reference,
            status: row.item_status,
            photoUrl: row.item_photo,
          },
        }
      : {}),
    ...(row.claimant_name !== undefined
      ? {
          claimant: {
            id: row.claimant_id,
            fullName: row.claimant_name,
            email: row.claimant_email,
            affiliation: row.claimant_affiliation,
          },
        }
      : {}),
    ...(row.reviewer_name !== undefined ? { reviewerName: row.reviewer_name } : {}),
  };
}

const BASE_SELECT = `
  SELECT c.*,
         i.title AS item_title, i.category AS item_category, i.reference_no AS item_reference,
         i.status AS item_status, i.photo_url AS item_photo,
         u.full_name AS claimant_name, u.email AS claimant_email, u.affiliation AS claimant_affiliation,
         r.full_name AS reviewer_name
  FROM claims c
  JOIN item_reports i ON i.id = c.item_id
  JOIN users u ON u.id = c.claimant_id
  LEFT JOIN users r ON r.id = c.reviewer_id
`;

class ClaimRepository {
  constructor(db) {
    this.db = db;
  }

  create({ itemId, claimantId, evidenceDescription, serialNumber, identifyingMarks, evidencePhotoUrl }) {
    const result = this.db
      .prepare(
        `INSERT INTO claims (reference_no, item_id, claimant_id, evidence_description, serial_number, identifying_marks, evidence_photo_url)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(`TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, itemId, claimantId, evidenceDescription, serialNumber, identifyingMarks, evidencePhotoUrl);
    return Number(result.lastInsertRowid);
  }

  setReference(id, referenceNo) {
    this.db.prepare('UPDATE claims SET reference_no = ? WHERE id = ?').run(referenceNo, id);
  }

  findById(id) {
    return mapClaim(this.db.prepare(`${BASE_SELECT} WHERE c.id = ?`).get(id));
  }

  list({ status, claimantId, itemId, page = 1, pageSize = 10 } = {}) {
    const where = [];
    const params = [];
    if (status) { where.push('c.status = ?'); params.push(status); }
    if (claimantId) { where.push('c.claimant_id = ?'); params.push(claimantId); }
    if (itemId) { where.push('c.item_id = ?'); params.push(itemId); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const total = this.db.prepare(`SELECT COUNT(*) AS n FROM claims c ${whereSql}`).get(...params).n;
    const safePageSize = Math.min(Math.max(Number(pageSize) || 10, 1), 50);
    const offset = (Math.max(Number(page) || 1, 1) - 1) * safePageSize;
    const rows = this.db
      .prepare(`${BASE_SELECT} ${whereSql} ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?`)
      .all(...params, safePageSize, offset);

    return {
      claims: rows.map(mapClaim),
      total,
      page: Math.max(Number(page) || 1, 1),
      pageSize: safePageSize,
      totalPages: Math.max(Math.ceil(total / safePageSize), 1),
    };
  }

  listByItem(itemId) {
    return this.db.prepare(`${BASE_SELECT} WHERE c.item_id = ? ORDER BY c.created_at DESC`).all(itemId).map(mapClaim);
  }

  updateReview(id, { status, reviewerId, reviewNotes }) {
    this.db
      .prepare(
        "UPDATE claims SET status = ?, reviewer_id = ?, review_notes = ?, updated_at = datetime('now') WHERE id = ?"
      )
      .run(status, reviewerId, reviewNotes, id);
    return this.findById(id);
  }

  counts() {
    const rows = this.db.prepare('SELECT status, COUNT(*) AS n FROM claims GROUP BY status').all();
    const out = { total: 0, pending: 0, needsMoreProof: 0, approved: 0, rejected: 0 };
    for (const r of rows) {
      out.total += r.n;
      if (r.status === 'pending') out.pending = r.n;
      if (r.status === 'needs_more_proof') out.needsMoreProof = r.n;
      if (r.status === 'approved') out.approved = r.n;
      if (r.status === 'rejected') out.rejected = r.n;
    }
    return out;
  }
}

module.exports = { ClaimRepository, mapClaim };
