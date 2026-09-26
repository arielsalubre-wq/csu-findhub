'use strict';

const { validateCommon, createReport } = require('./reportSupport');
const { str } = require('../lib/validation');

/** FR-003: found item reports with custodian / turnover details. */
class FoundReportService {
  constructor({ itemRepo, auditService, notificationService }) {
    this.itemRepo = itemRepo;
    this.auditService = auditService;
    this.notificationService = notificationService;
  }

  create(user, input = {}) {
    const common = validateCommon(input);
    const custodianInfo = str(input.custodianInfo, 'Custodian / turnover location', { min: 2, max: 200 });
    const photoUrl = str(input.photoUrl, 'Photo', { required: false, max: 300 });
    return createReport({
      itemRepo: this.itemRepo,
      auditService: this.auditService,
      notificationService: this.notificationService,
      user,
      type: 'found',
      fields: { ...common, custodianInfo, photoUrl },
    });
  }
}

module.exports = { FoundReportService };
