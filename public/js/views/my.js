import { api } from '../api.js';
import {
  icon, itemCard, bindItemCards, claimCard, loadingState, emptyState,
} from '../ui.js';

export async function myReportsView(el, params, ctx) {
  el.innerHTML = loadingState('Loading your reports…');
  const { items } = await api('/my/items');

  el.innerHTML = `
    <div class="page-head">
      <div class="grow">
        <h1>My reports</h1>
        <div class="page-sub">Lost and found items you have reported.</div>
      </div>
      <div class="filter-actions">
        <a class="btn btn-ghost" href="#/report/found">${icon('box')} Report found</a>
        <a class="btn btn-primary" href="#/report/lost">${icon('megaphone')} Report lost</a>
      </div>
    </div>
    ${items.length
      ? `<div class="items-grid">${items.map(itemCard).join('')}</div>`
      : emptyState({
          iconName: 'file',
          title: 'You have no reports yet',
          text: 'Report a lost or found item and it will appear here with its status.',
          action: '<a class="btn btn-primary" href="#/report/lost">Report an item</a>',
        })}`;

  bindItemCards(el);
}

export async function myClaimsView(el, params, ctx) {
  el.innerHTML = loadingState('Loading your claims…');
  const data = await api('/my/claims');

  const groups = {
    active: data.claims.filter((c) => ['pending', 'needs_more_proof'].includes(c.status)),
    decided: data.claims.filter((c) => ['approved', 'rejected'].includes(c.status)),
  };

  el.innerHTML = `
    <div class="page-head">
      <div class="grow">
        <h1>My claims</h1>
        <div class="page-sub">Ownership claims you filed on found items, and their review status.</div>
      </div>
      <a class="btn btn-ghost" href="#/browse">${icon('search')} Browse catalog</a>
    </div>

    ${data.claims.length ? `
      <div class="card card-pad" style="margin-bottom:18px">
        <h2 style="font-size:1rem; margin-bottom:12px">Active claims (${groups.active.length})</h2>
        ${groups.active.length ? groups.active.map((c) => claimCard(c, { showItem: true })).join('') : '<p class="muted small">No active claims.</p>'}
      </div>
      <div class="card card-pad">
        <h2 style="font-size:1rem; margin-bottom:12px">Decided claims (${groups.decided.length})</h2>
        ${groups.decided.length ? groups.decided.map((c) => claimCard(c, { showItem: true })).join('') : '<p class="muted small">No decided claims yet.</p>'}
      </div>`
      : emptyState({
          iconName: 'clipboard',
          title: 'No claims yet',
          text: 'Found something that is yours in the catalog? Open the item and file an ownership claim with your evidence.',
          action: '<a class="btn btn-primary" href="#/browse">Browse the catalog</a>',
        })}`;
}
