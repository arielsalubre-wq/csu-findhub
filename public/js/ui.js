/** Shared UI helpers: escaping, icons, badges, toasts and modals. */

import { api } from './api.js';

export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/* ------------------------------ icons ------------------------------ */

const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  tag: '<path d="M12 2H2v10l9.3 9.3a2 2 0 0 0 2.8 0l7.2-7.2a2 2 0 0 0 0-2.8Z"/><circle cx="7" cy="7" r="1.5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  'chevron-left': '<path d="m15 18-6-6 6-6"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5Z"/>',
  box: '<path d="m21 8-9-5-9 5v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m11 12 8.5-8.5M16 3l3 3M18.5 5.5l2 2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
  'arrow-right': '<path d="M5 12h14M12 5l7 7-7 7"/>',
  'arrow-left': '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>',
  refresh: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M9 22V12h6v10"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  megaphone: '<path d="m3 11 18-5v12L3 14v-3Z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r="0.6" fill="currentColor"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.5 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.5A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.5Z"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1Z"/><path d="M4 22v-7"/>',
};

export function icon(name, cls = '') {
  const paths = ICONS[name] || ICONS.info;
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

export function logoMark() {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="14" cy="14" r="7.5" fill="none" stroke="currentColor" stroke-width="2.6"/>
    <path d="m20 20 5.5 5.5" stroke="var(--gold-400)" stroke-width="3" stroke-linecap="round"/>
    <circle cx="14" cy="14" r="2.4" fill="var(--gold-400)"/>
  </svg>`;
}

/* --------------------------- status badges --------------------------- */

const ITEM_STATUS = {
  open: ['green', 'Open'],
  claim_pending: ['amber', 'Claim Pending'],
  claimed: ['blue', 'Claimed'],
  returned: ['violet', 'Returned'],
  archived: ['gray', 'Archived'],
};

const CLAIM_STATUS = {
  pending: ['amber', 'Pending'],
  needs_more_proof: ['blue', 'Needs More Proof'],
  approved: ['green', 'Approved'],
  rejected: ['red', 'Rejected'],
};

const ACCOUNT_STATUS = {
  active: ['green', 'Active'],
  inactive: ['gray', 'Inactive'],
};

export function statusBadge(status, kind = 'item') {
  const map = kind === 'claim' ? CLAIM_STATUS : kind === 'account' ? ACCOUNT_STATUS : ITEM_STATUS;
  const [cls, label] = map[status] || ['gray', String(status || '').replaceAll('_', ' ')];
  return `<span class="badge badge-${cls}"><span class="dot"></span>${esc(label)}</span>`;
}

export function roleBadge(role) {
  const map = {
    student: ['gray', 'Student'],
    personnel: ['blue', 'Authorized Personnel'],
    admin: ['violet', 'Administrator'],
  };
  const [cls, label] = map[role] || ['gray', role];
  return `<span class="badge badge-${cls}">${esc(label)}</span>`;
}

/* ------------------------------ dates ------------------------------ */

export function fmtDate(value) {
  if (!value) return '—';
  let date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) date = new Date(`${value}T00:00:00`);
  else if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) date = new Date(`${value.replace(' ', 'T')}Z`);
  else date = new Date(value);
  if (Number.isNaN(date.getTime())) return esc(value);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function fmtDateTime(value) {
  if (!value) return '—';
  const date = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)
    ? new Date(`${value.replace(' ', 'T')}Z`)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return esc(value);
  return `${fmtDate(value)} · ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

export function timeAgo(value) {
  if (!value) return '';
  const date = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)
    ? new Date(`${value.replace(' ', 'T')}Z`)
    : new Date(value);
  const diff = Date.now() - date.getTime();
  if (Number.isNaN(diff)) return '';
  const min = Math.round(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const hrs = Math.round(min / 60);
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'} ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return fmtDate(value);
}

export function initials(name) {
  return String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

/* ------------------------------ toast ------------------------------ */

export function toast(message, type = 'success') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'error' : ''}`;
  el.innerHTML = `${icon(type === 'error' ? 'alert' : 'check-circle')}<span>${esc(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

/* ------------------------------ modal ------------------------------ */

let activeModalCleanup = null;

/**
 * Opens a modal. Returns { el, close }.
 * @param {{title:string, body:string, footer?:string, wide?:boolean}} opts
 */
export function openModal({ title, body, footer = '', wide = false }) {
  closeModal();
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-head">
          <h2>${esc(title)}</h2>
          <button class="icon-btn" type="button" data-modal-close aria-label="Close">${icon('x')}</button>
        </div>
        <div class="modal-body">${body}</div>
        ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
      </div>
    </div>`;

  const backdrop = root.firstElementChild;
  const onKey = (e) => { if (e.key === 'Escape') closeModal(); };
  document.addEventListener('keydown', onKey);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
  backdrop.querySelectorAll('[data-modal-close]').forEach((btn) => btn.addEventListener('click', closeModal));

  activeModalCleanup = () => document.removeEventListener('keydown', onKey);
  return { el: backdrop.querySelector('.modal'), close: closeModal };
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  if (activeModalCleanup) {
    activeModalCleanup();
    activeModalCleanup = null;
  }
}

/** Promise-based confirmation dialog. */
export function confirmDialog({ title = 'Are you sure?', message, confirmLabel = 'Confirm', danger = false }) {
  return new Promise((resolve) => {
    const { close } = openModal({
      title,
      body: `<p class="muted" style="font-size:.92rem">${esc(message)}</p>`,
      footer: `
        <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-ok>${esc(confirmLabel)}</button>`,
    });
    document.querySelector('[data-cancel]')?.addEventListener('click', () => { close(); resolve(false); });
    document.querySelector('[data-ok]')?.addEventListener('click', () => { close(); resolve(true); });
  });
}

/* --------------------------- small helpers --------------------------- */

export function itemCard(item) {
  const typeCls = item.type === 'lost' ? 'badge-red' : 'badge-green';
  return `
    <article class="item-card" data-item-id="${item.id}" tabindex="0" role="link" aria-label="${esc(item.title)}">
      <div class="item-thumb">
        ${item.photoUrl
          ? `<img src="${esc(item.photoUrl)}" alt="${esc(item.title)}" loading="lazy">`
          : `<div class="ph">${icon(item.type === 'lost' ? 'search' : 'box')}<span>${item.type === 'lost' ? 'Lost item' : 'Found item'}</span></div>`}
        <div class="thumb-badges">
          <span class="badge ${typeCls}">${item.type === 'lost' ? 'Lost' : 'Found'}</span>
        </div>
      </div>
      <div class="item-body">
        <div class="item-title">${esc(item.title)}</div>
        <div class="item-meta">
          <span>${icon('tag')}<span>${esc(item.category)}</span></span>
          <span>${icon('pin')}<span>${esc(item.location)}</span></span>
          <span>${icon('calendar')}<span>${fmtDate(item.dateOccurred)}</span></span>
        </div>
        <div class="item-foot">
          <span class="ref">${esc(item.referenceNo)}</span>
          ${statusBadge(item.status)}
        </div>
      </div>
    </article>`;
}

export function bindItemCards(root) {
  root.querySelectorAll('[data-item-id]').forEach((card) => {
    const go = () => { location.hash = `#/item/${card.dataset.itemId}`; };
    card.addEventListener('click', go);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
    });
  });
}

export function emptyState({ iconName = 'inbox', title, text, action = '' }) {
  return `
    <div class="empty-state">
      <div class="empty-icon">${icon(iconName)}</div>
      <h2>${esc(title)}</h2>
      <p>${esc(text)}</p>
      ${action}
    </div>`;
}

export function loadingState(label = 'Loading…') {
  return `<div class="loading"><span class="spinner"></span>${esc(label)}</div>`;
}

export function errorState(error) {
  return `<div class="error-box">${icon('alert')}<div><strong>Something went wrong.</strong><div>${esc(error?.message || error)}</div></div></div>`;
}

/* --------------------------- claim cards --------------------------- */

export function claimCard(claim, { showClaimant = false, showItem = false, actions = false } = {}) {
  const active = ['pending', 'needs_more_proof'].includes(claim.status);
  return `
    <div class="claim-card" data-claim-id="${claim.id}">
      <div class="claim-head">
        <span class="ref">${esc(claim.referenceNo)}</span>
        ${statusBadge(claim.status, 'claim')}
        <span class="grow"></span>
        ${actions && active ? `<button class="btn btn-sm btn-ghost" type="button" data-claim-review="${claim.id}">${icon('clipboard', 'sm')} Review</button>` : ''}
      </div>
      ${showItem && claim.item ? `
        <div class="small"><strong>Item:</strong> <a href="#/item/${claim.item.id}">${esc(claim.item.title)}</a>
        <span class="muted">(${esc(claim.item.referenceNo)})</span></div>` : ''}
      ${showClaimant && claim.claimant ? `
        <div class="small"><strong>Claimant:</strong> ${esc(claim.claimant.fullName)}
        <span class="muted">· ${esc(claim.claimant.email)} · ${esc(claim.claimant.affiliation)}</span></div>` : ''}
      <div class="claim-evidence">
        <div><div class="evidence-k">Evidence</div><div class="evidence-v">${esc(claim.evidenceDescription)}</div></div>
        ${claim.serialNumber ? `<div><div class="evidence-k">Serial number</div><div class="evidence-v">${esc(claim.serialNumber)}</div></div>` : ''}
        ${claim.identifyingMarks ? `<div><div class="evidence-k">Identifying marks</div><div class="evidence-v">${esc(claim.identifyingMarks)}</div></div>` : ''}
      </div>
      ${claim.evidencePhotoUrl ? `<img class="claim-photo" src="${esc(claim.evidencePhotoUrl)}" alt="Evidence photo for ${esc(claim.referenceNo)}">` : ''}
      ${claim.reviewNotes ? `<div class="review-note"><strong>Reviewer${claim.reviewerName ? ` (${esc(claim.reviewerName)})` : ''}:</strong> ${esc(claim.reviewNotes)}</div>` : ''}
      <div class="muted small">Submitted ${timeAgo(claim.createdAt)}</div>
    </div>`;
}

/**
 * Opens the review decision modal for a claim.
 * @param {object} claim
 * @param {() => void} onDone called after a successful decision
 */
export function openReviewModal(claim, onDone) {
  const { close } = openModal({
    title: `Review claim ${claim.referenceNo}`,
    body: `
      <p class="muted small">Claim for <strong>${esc(claim.item?.title || 'item')}</strong> by ${esc(claim.claimant?.fullName || 'claimant')}.</p>
      <div class="field" style="margin-top:14px">
        <label for="reviewNotes">Decision notes</label>
        <textarea id="reviewNotes" class="textarea" placeholder="Explain the decision for the claimant (required when rejecting)…"></textarea>
      </div>
      <div id="reviewError" class="hidden"></div>`,
    footer: `
      <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
      <button class="btn btn-danger" type="button" data-decision="rejected">Reject</button>
      <button class="btn btn-ghost" type="button" data-decision="needs_more_proof">Request more proof</button>
      <button class="btn btn-primary" type="button" data-decision="approved">Approve claim</button>`,
  });

  const notes = document.getElementById('reviewNotes');
  const errorEl = document.getElementById('reviewError');
  const buttons = [...document.querySelectorAll('[data-decision]')];

  buttons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      errorEl.classList.add('hidden');
      buttons.forEach((b) => { b.disabled = true; });
      try {
        await api(`/claims/${claim.id}/review`, {
          method: 'POST',
          body: { decision: btn.dataset.decision, notes: notes.value.trim() },
        });
        close();
        toast(`Claim ${btn.dataset.decision.replaceAll('_', ' ')}.`);
        if (onDone) onDone();
      } catch (err) {
        errorEl.innerHTML = `<div class="error-box">${icon('alert')}<span>${esc(err.message)}</span></div>`;
        errorEl.classList.remove('hidden');
        buttons.forEach((b) => { b.disabled = false; });
      }
    });
  });
}
