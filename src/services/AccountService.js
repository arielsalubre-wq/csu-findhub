'use strict';

const { HttpError } = require('../lib/http');
const { oneOf } = require('../lib/validation');
const { publicUser } = require('../domain/views');

/** FR-007 (accounts): user account and role administration. */
class AccountService {
  constructor({ userRepo, sessionRepo, auditService, notificationService }) {
    this.userRepo = userRepo;
    this.sessionRepo = sessionRepo;
    this.auditService = auditService;
    this.notificationService = notificationService;
  }

  list(filters = {}) {
    return this.userRepo.list(filters).map(publicUser);
  }

  changeRole(actor, userId, role) {
    const target = this.userRepo.findById(userId);
    if (!target) throw new HttpError(404, 'User not found.');
    const value = oneOf(role, ['student', 'personnel', 'admin'], 'Role');
    if (actor.id === target.id) throw new HttpError(409, 'You cannot change your own role.');

    const updated = this.userRepo.update(target.id, { role: value });
    this.notificationService.notify(target.id, {
      title: 'Account role updated',
      message: `Your role was changed to ${value} by the administrator.`,
      link: '#/',
    });
    this.auditService.log(actor.id, 'USER_ROLE_CHANGED', 'user', target.id, `${target.email}: ${target.role} -> ${value}`);
    return publicUser(updated);
  }

  changeStatus(actor, userId, status) {
    const target = this.userRepo.findById(userId);
    if (!target) throw new HttpError(404, 'User not found.');
    const value = oneOf(status, ['active', 'inactive'], 'Status');
    if (actor.id === target.id) throw new HttpError(409, 'You cannot change your own account status.');

    const updated = this.userRepo.update(target.id, { status: value });
    if (value === 'inactive') this.sessionRepo.deleteForUser(target.id);
    this.notificationService.notify(target.id, {
      title: 'Account status updated',
      message: `Your account is now ${value}.`,
      link: '#/',
    });
    this.auditService.log(actor.id, 'USER_STATUS_CHANGED', 'user', target.id, `${target.email}: ${target.status} -> ${value}`);
    return publicUser(updated);
  }

  count() {
    return this.userRepo.count();
  }
}

module.exports = { AccountService };
