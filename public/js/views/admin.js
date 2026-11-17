import { api } from '../api.js';
import {
  icon, esc, fmtDate, fmtDateTime, statusBadge, roleBadge, toast, confirmDialog, loadingState,
} from '../ui.js';

let activeTab = 'users';
let userQuery = '';
let auditAction = '';

const TABS = [
  { key: 'users', label: 'User accounts', icon: 'users' },
  { key: 'records', label: 'Item records', icon: 'box' },
  { key: 'audit', label: 'Audit logs', icon: 'history' },
];

export async function adminView(el, params, ctx) {
  el.innerHTML = `
    <div class="page-head">
      <div class="grow">
        <h1>Administration</h1>
        <div class="page-sub">Manage accounts and records, and inspect the system audit trail.</div>
      </div>
    </div>
    <div class="tabs">
      ${TABS.map((t) => `<button class="tab-btn ${activeTab === t.key ? 'active' : ''}" data-tab="${t.key}" type="button">${t.label}</button>`).join('')}
    </div>
    <div id="adminPanel">${loadingState()}</div>`;

  el.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      el.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === activeTab));
      loadPanel(el, ctx);
    });
  });

  await loadPanel(el, ctx);
}

async function loadPanel(el, ctx) {
  const panel = el.querySelector('#adminPanel');
  panel.innerHTML = loadingState();
  if (activeTab === 'users') await renderUsers(panel, ctx);
  else if (activeTab === 'records') await renderRecords(panel, ctx);
  else await renderAudit(panel, ctx);
}

/* ------------------------------ users ------------------------------ */

async function renderUsers(panel, ctx) {
  const { users } = await api(`/admin/users${userQuery ? `?q=${encodeURIComponent(userQuery)}` : ''}`);
  const me = ctx.state.user;

  panel.innerHTML = `
    <div class="filter-bar">
      <div class="field search-field">
        <label for="userSearch">Search users</label>
        <input id="userSearch" class="input" placeholder="Name, e-mail or affiliation" value="${esc(userQuery)}">
      </div>
      <div class="filter-actions">
        <button class="btn btn-primary" id="userSearchBtn" type="button">${icon('search')} Search</button>
      </div>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>User</th><th>Affiliation</th><th>Role</th><th>Status</th><th>Joined</th><th></th></tr></thead>
          <tbody>
            ${users.map((u) => `
              <tr>
                <td>
                  <div class="cell-main">${esc(u.fullName)} ${u.id === me.id ? '<span class="muted small">(you)</span>' : ''}</div>
                  <div class="cell-sub">${esc(u.email)}</div>
                </td>
                <td>${esc(u.affiliation)}${u.department ? `<div class="cell-sub">${esc(u.department)}</div>` : ''}</td>
                <td>
                  <select class="input" data-user-role="${u.id}" ${u.id === me.id ? 'disabled' : ''}>
                    ${['student', 'personnel', 'admin'].map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}
                  </select>
                  <div style="margin-top:4px">${roleBadge(u.role)}</div>
                </td>
                <td>${statusBadge(u.status, 'account')}</td>
                <td class="small muted">${fmtDate(u.createdAt)}</td>
                <td class="actions">
                  <button class="btn btn-sm ${u.status === 'active' ? 'btn-danger' : 'btn-ghost'}" data-user-status="${u.id}" data-current="${u.status}" ${u.id === me.id ? 'disabled' : ''}>
                    ${u.status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  const search = () => { userQuery = panel.querySelector('#userSearch').value.trim(); renderUsers(panel, ctx); };
  panel.querySelector('#userSearchBtn').addEventListener('click', search);
  panel.querySelector('#userSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') search(); });

  panel.querySelectorAll('[data-user-role]').forEach((select) => {
    select.addEventListener('change', async () => {
      const id = select.dataset.userRole;
      const role = select.value;
      try {
        await api(`/admin/users/${id}/role`, { method: 'PATCH', body: { role } });
        toast('User role updated.');
        renderUsers(panel, ctx);
      } catch (err) {
        toast(err.message, 'error');
        renderUsers(panel, ctx);
      }
    });
  });

  panel.querySelectorAll('[data-user-status]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.userStatus;
      const next = btn.dataset.current === 'active' ? 'inactive' : 'active';
      if (next === 'inactive') {
        const ok = await confirmDialog({
          title: 'Deactivate account?',
          message: 'The user will be signed out immediately and will not be able to log in until reactivated.',
          confirmLabel: 'Deactivate',
          danger: true,
        });
        if (!ok) return;
      }
      try {
        await api(`/admin/users/${id}/status`, { method: 'PATCH', body: { status: next } });
        toast(`Account ${next === 'active' ? 'activated' : 'deactivated'}.`);
        renderUsers(panel, ctx);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}

/* ----------------------------- records ----------------------------- */

async function renderRecords(panel, ctx) {
  const data = await api('/admin/records?pageSize=100');

  panel.innerHTML = `
    <div class="summary-bar"><strong>${data.total}</strong> item record${data.total === 1 ? '' : 's'} in the system (including archived).</div>
    <div class="card">
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Reference</th><th>Item</th><th>Type</th><th>Reported by</th><th>Date</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${data.items.map((item) => `
              <tr>
                <td><a href="#/item/${item.id}">${esc(item.referenceNo)}</a></td>
                <td>
                  <div class="cell-main">${esc(item.title)}</div>
                  <div class="cell-sub">${esc(item.category)} · ${esc(item.location)}</div>
                </td>
                <td><span class="badge ${item.type === 'lost' ? 'badge-red' : 'badge-green'}">${item.type === 'lost' ? 'Lost' : 'Found'}</span></td>
                <td class="small">${esc(item.reporter?.fullName || '—')}</td>
                <td class="small muted">${fmtDate(item.dateOccurred)}</td>
                <td>
                  <select class="input" data-item-status="${item.id}" data-current="${item.status}">
                    ${['open', 'claim_pending', 'claimed', 'returned', 'archived'].map((s) => `<option value="${s}" ${item.status === s ? 'selected' : ''}>${s.replace('_', ' ')}</option>`).join('')}
                  </select>
                  <div style="margin-top:4px">${statusBadge(item.status)}</div>
                </td>
                <td class="actions">
                  ${item.status !== 'archived' ? `<button class="btn btn-sm btn-danger" data-archive="${item.id}">${icon('trash', 'sm')} Archive</button>` : '<span class="muted small">Archived</span>'}
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  panel.querySelectorAll('[data-item-status]').forEach((select) => {
    select.addEventListener('change', async () => {
      try {
        await api(`/admin/items/${select.dataset.itemStatus}/status`, {
          method: 'PATCH',
          body: { status: select.value, notes: 'Updated from the admin console.' },
        });
        toast('Item status updated.');
      } catch (err) {
        toast(err.message, 'error');
      }
      renderRecords(panel, ctx);
    });
  });

  panel.querySelectorAll('[data-archive]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Archive item record?',
        message: 'Archived items disappear from the public catalog but stay in the audit trail.',
        confirmLabel: 'Archive',
        danger: true,
      });
      if (!ok) return;
      try {
        await api(`/admin/items/${btn.dataset.archive}/archive`, { method: 'POST' });
        toast('Item archived.');
        renderRecords(panel, ctx);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}

/* ------------------------------ audit ------------------------------ */

async function renderAudit(panel, ctx) {
  const data = await api(`/admin/audit?limit=200${auditAction ? `&action=${encodeURIComponent(auditAction)}` : ''}`);

  panel.innerHTML = `
    <div class="filter-bar">
      <div class="field">
        <label for="auditFilter">Filter by action</label>
        <select id="auditFilter" class="select">
          <option value="">All actions</option>
          ${data.actions.map((a) => `<option ${auditAction === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
        </select>
      </div>
      <div class="filter-actions">
        <button class="btn btn-ghost" id="auditRefresh" type="button">${icon('refresh')} Refresh</button>
      </div>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead>
          <tbody>
            ${data.logs.map((log) => `
              <tr>
                <td class="small muted" style="white-space:nowrap">${fmtDateTime(log.createdAt)}</td>
                <td class="small">${esc(log.actorName)}</td>
                <td><span class="chip">${esc(log.action)}</span></td>
                <td class="small muted">${esc(log.entityType || '—')}${log.entityId ? ` #${log.entityId}` : ''}</td>
                <td class="small">${esc(log.details || '')}</td>
              </tr>`).join('') || '<tr><td colspan="5" class="muted">No audit entries yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
    <div class="summary-bar" style="margin-top:12px">Showing ${data.logs.length} of ${data.total} audit entries.</div>`;

  panel.querySelector('#auditFilter').addEventListener('change', (e) => {
    auditAction = e.target.value;
    renderAudit(panel, ctx);
  });
  panel.querySelector('#auditRefresh').addEventListener('click', () => renderAudit(panel, ctx));
}
