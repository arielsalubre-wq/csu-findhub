import { api } from '../api.js';
import {
  icon, esc, itemCard, bindItemCards, loadingState, emptyState,
} from '../ui.js';

// Kept at module level so filters survive navigating into an item and back.
const filters = { q: '', type: '', category: '', status: '', location: '', from: '', to: '', page: 1 };

export async function browseView(el, params, ctx) {
  const [meta, data] = await Promise.all([
    api('/meta'),
    api(`/items?${toQuery()}`),
  ]);

  el.innerHTML = `
    <div class="page-head">
      <div class="grow">
        <h1>Item catalog</h1>
        <div class="page-sub">Browse every active lost and found listing on campus.</div>
      </div>
      <div class="filter-actions">
        <a class="btn btn-ghost" href="#/report/found">${icon('box')} Report found</a>
        <a class="btn btn-primary" href="#/report/lost">${icon('megaphone')} Report lost</a>
      </div>
    </div>

    <form class="filter-bar" id="filterForm">
      <div class="field search-field">
        <label for="fQ">Search</label>
        <input id="fQ" class="input" name="q" placeholder="Title, description, location or reference no." value="${esc(filters.q)}">
      </div>
      <div class="field">
        <label for="fType">Type</label>
        <select id="fType" class="select" name="type">
          <option value="">All types</option>
          <option value="lost" ${filters.type === 'lost' ? 'selected' : ''}>Lost</option>
          <option value="found" ${filters.type === 'found' ? 'selected' : ''}>Found</option>
        </select>
      </div>
      <div class="field">
        <label for="fCategory">Category</label>
        <select id="fCategory" class="select" name="category">
          <option value="">All categories</option>
          ${meta.categories.map((c) => `<option ${filters.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="fStatus">Status</label>
        <select id="fStatus" class="select" name="status">
          <option value="">Any status</option>
          <option value="open" ${filters.status === 'open' ? 'selected' : ''}>Open</option>
          <option value="claim_pending" ${filters.status === 'claim_pending' ? 'selected' : ''}>Claim Pending</option>
          <option value="claimed" ${filters.status === 'claimed' ? 'selected' : ''}>Claimed</option>
          <option value="returned" ${filters.status === 'returned' ? 'selected' : ''}>Returned</option>
        </select>
      </div>
      <div class="field">
        <label for="fLocation">Location</label>
        <input id="fLocation" class="input" name="location" placeholder="e.g. Library" value="${esc(filters.location)}">
      </div>
      <div class="field">
        <label for="fFrom">From</label>
        <input id="fFrom" class="input" type="date" name="from" value="${esc(filters.from)}">
      </div>
      <div class="field">
        <label for="fTo">To</label>
        <input id="fTo" class="input" type="date" name="to" value="${esc(filters.to)}">
      </div>
      <div class="filter-actions">
        <button class="btn btn-primary" type="submit">${icon('search')} Search</button>
        <button class="btn btn-ghost" type="button" id="resetFilters">${icon('refresh')} Reset</button>
      </div>
    </form>

    <div id="browseResults"></div>`;

  const results = el.querySelector('#browseResults');
  renderResults(results, data);

  el.querySelector('#filterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    for (const key of ['q', 'type', 'category', 'status', 'location', 'from', 'to']) {
      filters[key] = String(fd.get(key) || '').trim();
    }
    filters.page = 1;
    reload(results);
  });

  el.querySelector('#resetFilters').addEventListener('click', () => {
    Object.assign(filters, { q: '', type: '', category: '', status: '', location: '', from: '', to: '', page: 1 });
    el.querySelectorAll('#filterForm .input, #filterForm .select').forEach((input) => {
      if (input.type !== 'date') input.value = '';
      else input.value = '';
    });
    reload(results);
  });

  function bindPagination(container, data) {
    container.querySelector('#prevPage')?.addEventListener('click', () => {
      if (data.page > 1) { filters.page = data.page - 1; reload(results); }
    });
    container.querySelector('#nextPage')?.addEventListener('click', () => {
      if (data.page < data.totalPages) { filters.page = data.page + 1; reload(results); }
    });
  }

  function renderResults(container, data) {
    container.innerHTML = `
      <div class="summary-bar">
        <strong>${data.total}</strong> item${data.total === 1 ? '' : 's'} found
        ${data.totalPages > 1 ? `<span class="muted">· page ${data.page} of ${data.totalPages}</span>` : ''}
      </div>
      ${data.items.length
        ? `<div class="items-grid">${data.items.map(itemCard).join('')}</div>`
        : emptyState({
            iconName: 'search',
            title: 'No matching items',
            text: 'Try a broader keyword or clear some filters. If you lost something, file a report so it can be matched.',
            action: '<a class="btn btn-primary" href="#/report/lost">Report a lost item</a>',
          })}
      ${data.totalPages > 1 ? `
        <div class="pagination">
          <button class="btn btn-ghost btn-sm" id="prevPage" ${data.page <= 1 ? 'disabled' : ''}>${icon('chevron-left', 'sm')} Prev</button>
          <span>Page ${data.page} of ${data.totalPages}</span>
          <button class="btn btn-ghost btn-sm" id="nextPage" ${data.page >= data.totalPages ? 'disabled' : ''}>Next ${icon('chevron-right', 'sm')}</button>
        </div>` : ''}`;
    bindItemCards(container);
    bindPagination(container, data);
  }

  async function reload(container) {
    container.innerHTML = loadingState('Searching the catalog…');
    try {
      const fresh = await api(`/items?${toQuery()}`);
      renderResults(container, fresh);
    } catch (err) {
      container.innerHTML = `<div class="error-box">${icon('alert')}<span>${esc(err.message)}</span></div>`;
    }
  }
}

function toQuery() {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) qs.set(key, String(value));
  }
  qs.set('pageSize', '9');
  return qs.toString();
}
