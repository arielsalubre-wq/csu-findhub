'use strict';

class SessionRepository {
  constructor(db) {
    this.db = db;
  }

  create({ token, userId, expiresAt }) {
    this.db
      .prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)')
      .run(token, userId, expiresAt);
  }

  findValid(token) {
    if (!token) return null;
    return this.db
      .prepare(
        `SELECT s.token, s.user_id AS userId, s.expires_at AS expiresAt, u.*
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token = ? AND s.expires_at > datetime('now') AND u.status = 'active'`
      )
      .get(token) || null;
  }

  delete(token) {
    this.db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  }

  deleteForUser(userId) {
    this.db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  }

  deleteExpired() {
    this.db.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')").run();
  }
}

module.exports = { SessionRepository };
