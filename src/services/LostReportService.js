'use strict';

const { validateCommon, createReport } = require('./reportSupport');
const { str } = require('../lib/validation');

/** FR-002: lost item reports. */
class LostReportService {
  constructor({ itemRepo, auditService, notificationService }) {
    this.itemRepo = itemRepo;
    this.auditService = auditService;
    this.notificationService = notificationService;
  }

  create(user, input = {}) {
    const common = validateCommon(input);
    const photoUrl = str(input.photoUrl, 'Photo', { required: false, max: 300 });
    return createReport({
      itemRepo: this.itemRepo,
      auditService: this.auditService,
      notificationService: this.notificationService,
      user,
      type: 'lost',
      fields: { ...common, custodianInfo: null, photoUrl },
    });
  }
}

module.exports = { LostReportService };
