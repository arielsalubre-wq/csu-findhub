'use strict';

const { UserRepository } = require('./repositories/UserRepository');
const { SessionRepository } = require('./repositories/SessionRepository');
const { ItemRepository } = require('./repositories/ItemRepository');
const { ClaimRepository } = require('./repositories/ClaimRepository');
const { NotificationRepository } = require('./repositories/NotificationRepository');
const { AuditRepository } = require('./repositories/AuditRepository');

const { AuditService } = require('./services/AuditService');
const { NotificationService } = require('./services/NotificationService');
const { AuthService } = require('./services/AuthService');
const { LostReportService } = require('./services/LostReportService');
const { FoundReportService } = require('./services/FoundReportService');
const { SearchService } = require('./services/SearchService');
const { ClaimService } = require('./services/ClaimService');
const { ReviewService } = require('./services/ReviewService');
const { AccountService } = require('./services/AccountService');
const { RecordService } = require('./services/RecordService');

/**
 * Composition root: builds repositories, then services, injecting dependencies.
 * Mirrors the component diagram in the revised HLD (LW9).
 */
function createContainer({ db, uploadsDir }) {
  const repos = {
    user: new UserRepository(db),
    session: new SessionRepository(db),
    item: new ItemRepository(db),
    claim: new ClaimRepository(db),
    notification: new NotificationRepository(db),
    audit: new AuditRepository(db),
  };

  const auditService = new AuditService(repos.audit);
  const notificationService = new NotificationService(repos.notification, repos.user);

  const services = {
    audit: auditService,
    notification: notificationService,
    auth: new AuthService({
      userRepo: repos.user,
      sessionRepo: repos.session,
      auditService,
      notificationService,
    }),
    lostReport: new LostReportService({
      itemRepo: repos.item,
      auditService,
      notificationService,
    }),
    foundReport: new FoundReportService({
      itemRepo: repos.item,
      auditService,
      notificationService,
    }),
    search: new SearchService({ itemRepo: repos.item }),
    claim: new ClaimService({
      claimRepo: repos.claim,
      itemRepo: repos.item,
      auditService,
      notificationService,
    }),
    review: new ReviewService({
      claimRepo: repos.claim,
      itemRepo: repos.item,
      auditService,
      notificationService,
    }),
    account: new AccountService({
      userRepo: repos.user,
      sessionRepo: repos.session,
      auditService,
      notificationService,
    }),
    record: new RecordService({
      itemRepo: repos.item,
      claimRepo: repos.claim,
      auditService,
      notificationService,
    }),
  };

  return { repos, services, uploadsDir };
}

module.exports = { createContainer };
