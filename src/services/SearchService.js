'use strict';

/** FR-004: browsing, searching and filtering of the catalog (NFR-001: 3-second target). */
class SearchService {
  constructor({ itemRepo }) {
    this.itemRepo = itemRepo;
  }

  search(filters = {}) {
    return this.itemRepo.list({
      q: filters.q,
      type: filters.type,
      category: filters.category,
      location: filters.location,
      status: filters.status,
      from: filters.from,
      to: filters.to,
      page: filters.page,
      pageSize: filters.pageSize,
    });
  }

  getItem(id) {
    return this.itemRepo.findById(id);
  }

  myItems(userId) {
    return this.itemRepo.listByUser(userId);
  }

  recent(limit = 6) {
    return this.itemRepo.recent(limit);
  }

  categories() {
    return this.itemRepo.categories();
  }

  stats() {
    return this.itemRepo.counts();
  }
}

module.exports = { SearchService };
