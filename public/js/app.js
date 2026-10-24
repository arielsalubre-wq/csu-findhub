import { api } from './api.js';
import { icon, logoMark, initials, toast } from './ui.js';
import { authView } from './views/auth.js';
import { dashboardView } from './views/dashboard.js';
import { browseView } from './views/browse.js';
import { itemView } from './views/item.js';
import { reportView } from './views/report.js';
import { myReportsView, myClaimsView } from './views/my.js';
import { notificationsView } from './views/notifications.js';
import { reviewView } from './views/review.js';
import { adminView } from './views/admin.js';

const state = { user: null, unread: 0 };

const ROUTES = [
  { key: 'login', pattern: /^#\/login$/, view: authView, public: true, authLayout: true },
  { key: 'dashboard', pattern: /^#\/$/, view: dashboardView, title: 'Dashboard', nav: 'dashboard' },
  { key: 'browse', pattern: /^#\/browse$/, view: browseView, title: 'Browse items', nav: 'browse' },
  { key: 'item', pattern: /^#\/item\/(\d+)$/, view: itemView, title: 'Item details', nav: 'browse' },
  { key: 'report-lost', pattern: /^#\/report\/lost$/, view: reportView, title: 'Report a lost item', nav: 'report-lost', props: { type: 'lost' } },
  { key: 'report-found', pattern: /^#\/report\/found$/, view: reportView, title: 'Report a found item', nav: 'report-found', props: { type: 'found' } },
  { key: 'my-reports', pattern: /^#\/my-reports$/, view: myReportsView, title: 'My reports', nav: 'my-reports' },
  { key: 'my-claims', pattern: /^#\/my-claims$/, view: myClaimsView, title: 'My claims', nav: 'my-claims' },
  { key: 'notifications', pattern: /^#\/notifications$/, view: notificationsView, title: 'Notifications', nav: 'notifications' },
  { key: 'review', pattern: /^#\/review$/, view: reviewView, title: 'Review dashboard', nav: 'review', roles: ['personnel', 'admin'] },
  { key: 'admin', pattern: /^#\/admin$/, view: adminView, title: 'Administration', nav: 'admin', roles: ['admin'] },
];

const ctx = {
  state,
  navigate(hash) { location.hash = hash; },
  setUser(user) { state.user = user; },
  async refreshUnread() {
    if (!state.user) return;
    try {
      const { unread } = await api('/notifications/unread-count');
      state.unread = unread;
      document.querySelectorAll('.bell-dot').forEach((dot) => {
        if (unread) {
          dot.textContent = unread > 9 ? '9+' : String(unread);
          dot.classList.remove('hidden');
        } else {
          dot.classList.add('hidden');
        }
      });
      document.querySelectorAll('.nav-badge[data-badge="notifications"]').forEach((badge) => {
        badge.textContent = unread > 9 ? '9+' : String(unread);
        badge.classList.toggle('hidden', !unread);
      });
    } catch { /* not signed in */ }
  },
};

function roleLabel(role) {
  return { student: 'Student', personnel: 'Authorized Personnel', admin: 'Administrator' }[role] || role;
}

const NAV_GROUPS = [
  {
    label: 'Main',
    items: [
      { key: 'dashboard', label: 'Dashboard', hash: '#/', icon: 'home' },
      { key: 'browse', label: 'Browse items', hash: '#/browse', icon: 'search' },
      { key: 'report-lost', label: 'Report lost item', hash: '#/report/lost', icon: 'megaphone' },
      { key: 'report-found', label: 'Report found item', hash: '#/report/found', icon: 'box' },
    ],
  },
  {
    label: 'My activity',
    items: [
      { key: 'my-reports', label: 'My reports', hash: '#/my-reports', icon: 'file' },
      { key: 'my-claims', label: 'My claims', hash: '#/my-claims', icon: 'clipboard' },
      { key: 'notifications', label: 'Notifications', hash: '#/notifications', icon: 'bell', badgeKey: 'notifications' },
    ],
  },
  {
    label: 'Management',
    roles: ['personnel', 'admin'],
    items: [{ key: 'review', label: 'Review claims', hash: '#/review', icon: 'shield' }],
  },
  {
    label: 'Administration',
    roles: ['admin'],
    items: [{ key: 'admin', label: 'Admin console', hash: '#/admin', icon: 'settings' }],
  },
];

function shellHtml(route) {
  const u = state.user;
  const active = route.nav;

  const nav = NAV_GROUPS.filter((group) => !group.roles || group.roles.includes(u.role))
    .map((group) => {
      const items = group.items
        .map((item) => {
          const badge = item.badgeKey === 'notifications' && state.unread
            ? `<span class="nav-badge" data-badge="notifications">${state.unread > 9 ? '9+' : state.unread}</span>`
            : item.badgeKey === 'notifications'
              ? '<span class="nav-badge hidden" data-badge="notifications"></span>'
              : '';
          return `<a class="nav-item ${active === item.key ? 'active' : ''}" href="${item.hash}">
            ${icon(item.icon)}<span>${item.label}</span>${badge}
          </a>`;
        })
        .join('');
      return `<div class="nav-section">${group.label}</div>${items}`;
    })
    .join('');

  return `
  <div class="shell">
    <div class="mobile-overlay" id="mobileOverlay"></div>
    <aside class="sidebar" id="sidebar">
      <div class="brand">
        <span class="brand-mark">${logoMark()}</span>
        <span class="brand-text">
          <span class="brand-name">CSU FindHUB</span>
          <span class="brand-sub">Lost &amp; Found</span>
        </span>
      </div>
      <nav class="nav">${nav}</nav>
      <div class="sidebar-foot">
        <div class="user-card">
          <span class="avatar">${escInitials(u.fullName)}</span>
          <div style="min-width:0">
            <div class="u-name">${escapeHtml(u.fullName)}</div>
            <div class="u-role">${roleLabel(u.role)}</div>
          </div>
          <button class="u-out" id="logoutBtn" title="Sign out" aria-label="Sign out">${icon('logout')}</button>
        </div>
      </div>
    </aside>
    <div class="main-wrap">
      <header class="topbar">
        <button class="hamburger" id="hamburger" aria-label="Open menu">${icon('menu')}</button>
        <div>
          <div class="topbar-title">${escapeHtml(route.title || 'CSU FindHUB')}</div>
          <div class="topbar-crumb">CSU FindHUB · Caraga State University</div>
        </div>
        <div class="topbar-right">
          <button class="bell-btn" id="bellBtn" aria-label="Notifications">
            ${icon('bell')}
            <span class="bell-dot ${state.unread ? '' : 'hidden'}">${state.unread > 9 ? '9+' : state.unread}</span>
          </button>
          <span class="avatar" title="${escapeHtml(u.fullName)}">${escInitials(u.fullName)}</span>
        </div>
      </header>
      <main class="view" id="view"></main>
    </div>
  </div>`;
}

// Local tiny helpers to avoid importing the whole ui module for two functions.
function escapeHtml(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function escInitials(name) {
  return initials(name);
}

function bindShell() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('mobileOverlay');
  const close = () => {
    sidebar?.classList.remove('open');
    overlay?.classList.remove('show');
  };
  document.getElementById('hamburger')?.addEventListener('click', () => {
    sidebar?.classList.toggle('open');
    overlay?.classList.toggle('show');
  });
  overlay?.addEventListener('click', close);
  sidebar?.querySelectorAll('a.nav-item').forEach((link) => link.addEventListener('click', close));
  document.getElementById('bellBtn')?.addEventListener('click', () => { location.hash = '#/notifications'; });
  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    state.user = null;
    state.unread = 0;
    toast('You have been signed out.');
    location.hash = '#/login';
  });
}

async function render() {
  const hash = location.hash || '#/';
  const route = ROUTES.find((r) => r.pattern.test(hash));
  const app = document.getElementById('app');
  if (!route) { location.hash = '#/'; return; }

  if (!route.public && !state.user) { location.hash = '#/login'; return; }
  if (route.key === 'login' && state.user) { location.hash = '#/'; return; }
  if (route.roles && !route.roles.includes(state.user?.role)) {
    toast('You do not have access to that page.', 'error');
    location.hash = '#/';
    return;
  }

  const match = hash.match(route.pattern);
  const params = match ? match.slice(1) : [];

  if (route.authLayout) {
    app.innerHTML = '';
    await route.view(app, params, ctx, route);
    return;
  }

  app.innerHTML = shellHtml(route);
  bindShell();
  const viewEl = document.getElementById('view');
  try {
    await route.view(viewEl, params, ctx, route);
  } catch (err) {
    viewEl.innerHTML = `<div class="error-box">${icon('alert')}<div><strong>Something went wrong.</strong><div>${escapeHtml(err.message)}</div></div></div>`;
  }
}

async function boot() {
  try {
    const { user } = await api('/auth/me');
    state.user = user;
    const { unread } = await api('/notifications/unread-count');
    state.unread = unread;
  } catch {
    state.user = null;
  }
  window.addEventListener('hashchange', render);
  if (!location.hash) history.replaceState(null, '', state.user ? '#/' : '#/login');
  render();
}

boot();
