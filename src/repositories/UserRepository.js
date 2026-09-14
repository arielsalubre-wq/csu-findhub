'use strict';

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    affiliation: row.affiliation,
    department: row.department,
    studentId: row.student_id,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
    ...(row.password_hash ? { passwordHash: row.password_hash } : {}),
  };
}

class UserRepository {
  constructor(db) {
    this.db = db;
  }

  create({ fullName, email, affiliation = 'Student', department = null, studentId = null, passwordHash, role = 'student' }) {
    const result = this.db
      .prepare(
        `INSERT INTO users (full_name, email, affiliation, department, student_id, password_hash, role)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(fullName, email, affiliation, department, studentId, passwordHash, role);
    return this.findById(Number(result.lastInsertRowid));
  }

  findById(id) {
    return mapUser(this.db.prepare('SELECT * FROM users WHERE id = ?').get(id));
  }

  findByEmail(email) {
    return mapUser(this.db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).toLowerCase()));
  }

  list({ role, status, q } = {}) {
    const where = [];
    const params = [];
    if (role) { where.push('role = ?'); params.push(role); }
    if (status) { where.push('status = ?'); params.push(status); }
    if (q) {
      where.push('(full_name LIKE ? OR email LIKE ? OR affiliation LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like);
    }
    const sql = `SELECT * FROM users ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC, id DESC`;
    return this.db.prepare(sql).all(...params).map(mapUser);
  }

  update(id, fields) {
    const columns = {
      fullName: 'full_name',
      affiliation: 'affiliation',
      department: 'department',
      studentId: 'student_id',
      role: 'role',
      status: 'status',
    };
    const sets = [];
    const params = [];
    for (const [key, column] of Object.entries(columns)) {
      if (fields[key] !== undefined) {
        sets.push(`${column} = ?`);
        params.push(fields[key]);
      }
    }
    if (!sets.length) return this.findById(id);
    params.push(id);
    this.db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...params);
    return this.findById(id);
  }

  listByRole(role) {
    return this.db
      .prepare("SELECT * FROM users WHERE role = ? AND status = 'active'")
      .all(role)
      .map(mapUser);
  }

  count() {
    return this.db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  }
}

module.exports = { UserRepository, mapUser };
