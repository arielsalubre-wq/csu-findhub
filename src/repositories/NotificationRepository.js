'use strict';

function mapNotification(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    message: row.message,
    link: row.link,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

class NotificationRepository {
  constructor(db) {
    this.db = db;
  }

  create({ userId, title, message, link = null }) {
    const result = this.db
      .prepare('INSERT INTO notifications (user_id, title, message, link) VALUES (?, ?, ?, ?)')
      .run(userId, title, message, link);
    return Number(result.lastInsertRowid);
  }

  listByUser(userId, limit = 50) {
    return this.db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?')
      .all(userId, limit)
      .map(mapNotification);
  }

  unreadCount(userId) {
    return this.db
      .prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0')
      .get(userId).n;
  }

  markRead(id, userId) {
    this.db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(id, userId);
  }

  markAllRead(userId) {
    this.db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(userId);
  }
}

module.exports = { NotificationRepository, mapNotification };
