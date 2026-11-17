import { api } from '../api.js';
import {
  claimCard, openReviewModal, loadingState, emptyState,
} from '../ui.js';

const TABS = [
  { key: 'pending', label: 'Pending' },
  { key: 'needs_more_proof', label: 'Needs more proof' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: '', label: 'All' },
];

let activeTab = 'pending';

export async function reviewView(el, params, ctx) {
  el.innerHTML = loadingState('Loading claims…');
  const [stats, data] = await Promise.all([
    api('/stats').catch(() => null),
    api(`/review/claims?status=${activeTab}&pageSize=50`),
  ]);

  const counts = {
    pending: stats?.claims?.pending,
    needs_more_proof: stats?.claims?.needsMoreProof,
    approved: stats?.claims?.approved,
    rejected: stats?.claims?.rejected,
  };

  el.innerHTML = `
    <div class="page-head">
      <div class="grow">
        <h1>Review dashboard</h1>
        <div class="page-sub">Verify ownership claims and evidence submitted by claimants.</div>
      </div>
    </div>

    <div class="tabs">
      ${TABS.map((t) => `
        <button class="tab-btn ${activeTab === t.key ? 'active' : ''}" data-tab="${t.key}" type="button">
          ${t.label}${counts[t.key] !== undefined ? `<span class="count">${counts[t.key]}</span>` : ''}
        </button>`).join('')}
    </div>

    <div class="summary-bar">
      <strong>${data.total}</strong> claim${data.total === 1 ? '' : 's'} ${activeTab ? `with status “${TABS.find((t) => t.key === activeTab).label}”` : 'in total'}.
    </div>

    ${data.claims.length
      ? data.claims.map((c) => claimCard(c, { showClaimant: true, showItem: true, actions: true })).join('')
      : emptyState({
          iconName: 'shield',
          title: 'Nothing to review here',
          text: 'Claims appear here as soon as students submit them with evidence.',
        })}`;

  el.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      reviewView(el, params, ctx);
    });
  });

  el.querySelectorAll('[data-claim-review]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const claim = data.claims.find((c) => String(c.id) === btn.dataset.claimReview);
      if (claim) {
        openReviewModal(claim, () => {
          activeTab = 'pending';
          reviewView(el, params, ctx);
          ctx.refreshUnread();
        });
      }
    });
  });
}
