'use strict';

/** Single owner of the notification concern (LW9 improvement 3). */
class NotificationService {
  constructor(notificationRepo, userRepo) {
    this.notificationRepo = notificationRepo;
    this.userRepo = userRepo;
  }

  notify(userId, { title, message, link = null }) {
    if (!userId) return;
    this.notificationRepo.create({ userId, title, message, link });
  }

  notifyRole(role, payload) {
    for (const user of this.userRepo.listByRole(role)) {
      this.notify(user.id, payload);
    }
  }

  notifyReviewers(payload) {
    this.notifyRole('personnel', payload);
    this.notifyRole('admin', payload);
  }

  list(userId) {
    return this.notificationRepo.listByUser(userId);
  }

  unreadCount(userId) {
    return this.notificationRepo.unreadCount(userId);
  }

  markRead(userId, id) {
    this.notificationRepo.markRead(id, userId);
  }

  markAllRead(userId) {
    this.notificationRepo.markAllRead(userId);
  }
}

module.exports = { NotificationService };
