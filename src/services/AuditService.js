'use strict';

class AuditService {
  constructor(auditRepo) {
    this.auditRepo = auditRepo;
  }

  log(actorId, action, entityType = null, entityId = null, details = null) {
    this.auditRepo.log({ actorId, action, entityType, entityId, details });
  }

  list(filters) {
    return {
      logs: this.auditRepo.list(filters),
      total: this.auditRepo.count(),
      actions: this.auditRepo.actions(),
    };
  }
}

module.exports = { AuditService };
