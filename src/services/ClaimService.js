'use strict';

const { HttpError } = require('../lib/http');
const { str } = require('../lib/validation');
const { referenceFor } = require('./reportSupport');

/** FR-005: ownership claim submission with evidence. */
class ClaimService {
  constructor({ claimRepo, itemRepo, auditService, notificationService }) {
    this.claimRepo = claimRepo;
    this.itemRepo = itemRepo;
    this.auditService = auditService;
    this.notificationService = notificationService;
  }

  submit(user, itemId, input = {}) {
    const item = this.itemRepo.findById(itemId);
    if (!item) throw new HttpError(404, 'Item report not found.');
    if (item.type !== 'found') {
      throw new HttpError(409, 'Ownership claims can only be filed on found-item reports.');
    }
    if (item.status === 'archived' || item.status === 'returned') {
      throw new HttpError(409, 'This item is no longer available for claiming.');
    }
    if (item.reportedBy === user.id) {
      throw new HttpError(409, 'You cannot claim an item you reported as found.');
    }

    const existing = this.claimRepo.list({ claimantId: user.id, itemId, pageSize: 50 }).claims;
    if (existing.some((c) => c.status === 'pending' || c.status === 'needs_more_proof')) {
      throw new HttpError(409, 'You already have an active claim on this item.');
    }

    const evidenceDescription = str(input.evidenceDescription, 'Evidence description', { min: 10, max: 2000 });
    const serialNumber = str(input.serialNumber, 'Serial number', { required: false, max: 120 });
    const identifyingMarks = str(input.identifyingMarks, 'Identifying marks', { required: false, max: 500 });
    const evidencePhotoUrl = str(input.evidencePhotoUrl, 'Evidence photo', { required: false, max: 300 });

    const id = this.claimRepo.create({
      itemId,
      claimantId: user.id,
      evidenceDescription,
      serialNumber,
      identifyingMarks,
      evidencePhotoUrl,
    });
    this.claimRepo.setReference(id, referenceFor('CLM', id));
    const claim = this.claimRepo.findById(id);

    if (item.status === 'open') {
      this.itemRepo.updateStatus(item.id, 'claim_pending');
    }

    this.notificationService.notifyReviewers({
      title: 'New ownership claim',
      message: `${user.fullName} filed claim ${claim.referenceNo} for "${item.title}".`,
      link: '#/review',
    });
    this.notificationService.notify(item.reportedBy, {
      title: 'Claim submitted on your found item',
      message: `A claim (${claim.referenceNo}) was submitted for "${item.title}". Authorized personnel will review it.`,
      link: `#/item/${item.id}`,
    });
    this.notificationService.notify(user.id, {
      title: 'Claim submitted',
      message: `Your claim ${claim.referenceNo} for "${item.title}" is now pending review.`,
      link: '#/my-claims',
    });

    this.auditService.log(user.id, 'CLAIM_SUBMITTED', 'ownership_claim', id, `${claim.referenceNo} on item ${item.referenceNo}`);

    return claim;
  }

  listMine(user) {
    return this.claimRepo.list({ claimantId: user.id, pageSize: 50 });
  }

  counts() {
    return this.claimRepo.counts();
  }
}

module.exports = { ClaimService };
