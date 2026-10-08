'use strict';

const { HttpError } = require('../lib/http');
const { oneOf } = require('../lib/validation');

const ITEM_STATUSES = ['open', 'claim_pending', 'claimed', 'returned', 'archived'];

/** FR-007 (records): item record management and status transitions. */
class RecordService {
  constructor({ itemRepo, claimRepo, auditService, notificationService }) {
    this.itemRepo = itemRepo;
    this.claimRepo = claimRepo;
    this.auditService = auditService;
    this.notificationService = notificationService;
  }

  list(filters = {}) {
    return this.itemRepo.list({ ...filters, includeArchived: true, pageSize: filters.pageSize || 20 });
  }

  changeStatus(actor, itemId, status, notes) {
    const item = this.itemRepo.findById(itemId);
    if (!item) throw new HttpError(404, 'Item report not found.');
    const value = oneOf(status, ITEM_STATUSES, 'Status');
    if (item.status === value) return item;

    const updated = this.itemRepo.updateStatus(itemId, value);
    this.auditService.log(actor.id, 'ITEM_STATUS_CHANGED', 'item_report', itemId, `${item.referenceNo}: ${item.status} -> ${value}${notes ? ' - ' + notes : ''}`);

    this.notificationService.notify(item.reportedBy, {
      title: 'Item report status updated',
      message: `"${item.title}" (${item.referenceNo}) is now ${value.replace('_', ' ')}.`,
      link: `#/item/${itemId}`,
    });

    const approved = this.claimRepo.listByItem(itemId).find((c) => c.status === 'approved');
    if (approved && (value === 'claimed' || value === 'returned')) {
      this.notificationService.notify(approved.claimantId, {
        title: value === 'returned' ? 'Item returned' : 'Item ready for turnover',
        message: `"${item.title}" (${item.referenceNo}) is marked as ${value.replace('_', ' ')}. Please coordinate with authorized personnel.`,
        link: '#/my-claims',
      });
    }

    return updated;
  }

  archive(actor, itemId) {
    return this.changeStatus(actor, itemId, 'archived', 'Archived by administrator');
  }

  stats() {
    return this.itemRepo.counts();
  }
}

module.exports = { RecordService, ITEM_STATUSES };
