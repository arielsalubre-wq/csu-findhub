'use strict';

const { HttpError } = require('../lib/http');
const { hashPassword, verifyPassword, newToken } = require('../lib/auth');
const { str, email, password, oneOf } = require('../lib/validation');
const { publicUser } = require('../domain/views');

const SESSION_DAYS = 7;

class AuthService {
  constructor({ userRepo, sessionRepo, auditService, notificationService }) {
    this.userRepo = userRepo;
    this.sessionRepo = sessionRepo;
    this.auditService = auditService;
    this.notificationService = notificationService;
  }

  register(input = {}) {
    const fullName = str(input.fullName, 'Full name', { min: 2, max: 120 });
    const mail = email(input.email);
    const pass = password(input.password);
    const affiliation = oneOf(input.affiliation, ['Student', 'Faculty', 'Staff'], 'Affiliation', 'Student');
    const department = str(input.department, 'Department', { required: false, max: 120 });
    const studentId = str(input.studentId, 'Student ID', { required: false, max: 40 });

    if (this.userRepo.findByEmail(mail)) {
      throw new HttpError(409, 'An account with this e-mail already exists.');
    }

    const user = this.userRepo.create({
      fullName,
      email: mail,
      affiliation,
      department,
      studentId,
      passwordHash: hashPassword(pass),
      role: 'student',
    });

    this.auditService.log(user.id, 'USER_REGISTERED', 'user', user.id, `${user.email} (${user.affiliation})`);
    this.notificationService.notify(user.id, {
      title: 'Welcome to CSU FindHUB',
      message: 'Your account is ready. You can now report lost or found items and browse the catalog.',
      link: '#/',
    });

    return this._startSession(user);
  }

  login(input = {}) {
    const mail = email(input.email);
    const pass = String(input.password ?? '');
    const user = this.userRepo.findByEmail(mail);

    if (!user || !verifyPassword(pass, user.passwordHash)) {
      throw new HttpError(401, 'Invalid e-mail or password.');
    }
    if (user.status !== 'active') {
      throw new HttpError(403, 'This account has been deactivated. Please contact the administrator.');
    }

    this.auditService.log(user.id, 'USER_LOGIN', 'user', user.id, user.email);
    return this._startSession(user);
  }

  logout(token, user) {
    if (token) this.sessionRepo.delete(token);
    if (user) this.auditService.log(user.id, 'USER_LOGOUT', 'user', user.id, null);
  }

  /** Resolves a session token to the authenticated user, or null. */
  authenticate(token) {
    const row = this.sessionRepo.findValid(token);
    if (!row) return null;
    return publicUser({
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      affiliation: row.affiliation,
      department: row.department,
      studentId: row.student_id,
      role: row.role,
      status: row.status,
      createdAt: row.created_at,
    });
  }

  _startSession(user) {
    this.sessionRepo.deleteExpired();
    const token = newToken();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
      .toISOString()
      .replace('T', ' ')
      .slice(0, 19);
    this.sessionRepo.create({ token, userId: user.id, expiresAt });
    return { user: publicUser(user), token };
  }
}

module.exports = { AuthService, SESSION_DAYS };
