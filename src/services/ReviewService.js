'use strict';

const { HttpError } = require('../lib/http');
const { str, oneOf } = require('../lib/validation');

const DECISIONS = ['approved', 'rejected', 'needs_more_proof'];

/** FR-006: review dashboard for authorized personnel. */
class ReviewService {
  constructor({ claimRepo, itemRepo, auditService, notificationService }) {
    this.claimRepo = claimRepo;
    this.itemRepo = itemRepo;
    this.auditService = auditService;
    this.notificationService = notificationService;
  }

  list(filters = {}) {
    return this.claimRepo.list({
      status: filters.status,
      itemId: filters.itemId,
      page: filters.page,
      pageSize: filters.pageSize || 20,
    });
  }

  claimsForItem(itemId) {
    return this.claimRepo.listByItem(itemId);
  }

  review(reviewer, claimId, input = {}) {
    const claim = this.claimRepo.findById(claimId);
    if (!claim) throw new HttpError(404, 'Claim not found.');
    if (!['pending', 'needs_more_proof'].includes(claim.status)) {
      throw new HttpError(409, 'This claim has already been decided.');
    }

    const decision = oneOf(input.decision, DECISIONS, 'Decision');
    const notes = str(input.notes, 'Review notes', { required: false, max: 1000 }) || '';

    if (decision === 'rejected' && !notes) {
      throw new HttpError(422, 'Review notes are required when rejecting a claim.');
    }

    const updated = this.claimRepo.updateReview(claimId, {
      status: decision,
      reviewerId: reviewer.id,
      reviewNotes: notes || null,
    });

    const item = this.itemRepo.findById(claim.itemId);

    if (decision === 'approved') {
      if (item && item.status !== 'returned') this.itemRepo.updateStatus(item.id, 'claimed');

      // Other active claims on the same item can no longer succeed.
      const siblings = this.claimRepo.listByItem(claim.itemId);
      for (const sibling of siblings) {
        if (sibling.id !== claim.id && ['pending', 'needs_more_proof'].includes(sibling.status)) {
          this.claimRepo.updateReview(sibling.id, {
            status: 'rejected',
            reviewerId: reviewer.id,
            reviewNotes: 'Another ownership claim was verified for this item.',
          });
          this.notificationService.notify(sibling.claimantId, {
            title: 'Claim not approved',
            message: `Your claim ${sibling.referenceNo} for "${sibling.item.title}" was closed because another claim was verified.`,
            link: '#/my-claims',
          });
        }
      }
    } else if (decision === 'rejected') {
      const remaining = this.claimRepo
        .listByItem(claim.itemId)
        .filter((c) => ['pending', 'needs_more_proof'].includes(c.status));
      if (!remaining.length && item && item.status === 'claim_pending') {
        this.itemRepo.updateStatus(item.id, 'open');
      }
    }

    const titles = {
      approved: 'Claim approved',
      rejected: 'Claim rejected',
      needs_more_proof: 'Additional proof requested',
    };
    const messages = {
      approved: `Your claim ${claim.referenceNo} was approved. Please coordinate with authorized personnel for the turnover of "${claim.item.title}".`,
      rejected: `Your claim ${claim.referenceNo} was rejected.${notes ? ' Reason: ' + notes : ''}`,
      needs_more_proof: `More evidence is needed for your claim ${claim.referenceNo}.${notes ? ' ' + notes : ''}`,
    };
    this.notificationService.notify(claim.claimantId, {
      title: titles[decision],
      message: messages[decision],
      link: '#/my-claims',
    });

    this.auditService.log(
      reviewer.id,
      'CLAIM_REVIEWED',
      'ownership_claim',
      claim.id,
      `${claim.referenceNo}: ${decision}${notes ? ' - ' + notes : ''}`
    );

    return updated;
  }
}

module.exports = { ReviewService, DECISIONS };
