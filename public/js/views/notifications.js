import { api } from '../api.js';
import { icon, esc, fmtDate, loadingState, emptyState } from '../ui.js';

export async function notificationsView(el, params, ctx) {
  el.innerHTML = loadingState('Loading notifications…');
  const data = await api('/notifications');

  el.innerHTML = `
    <div class="page-head">
      <div class="grow">
        <h1>Notifications</h1>
        <div class="page-sub">Updates about your reports, claims and account.</div>
      </div>
      ${data.notifications.some((n) => !n.isRead)
        ? `<button class="btn btn-ghost" id="markAllRead">${icon('check')} Mark all as read</button>`
        : ''}
    </div>
    ${data.notifications.length ? `
      <div class="card">
        <div class="notif-list">
          ${data.notifications.map((n) => `
            <div class="notif-item ${n.isRead ? '' : 'unread'}" data-notif-id="${n.id}" data-link="${esc(n.link || '')}" tabindex="0" role="link">
              <span class="notif-dot"></span>
              <div class="notif-body">
                <div class="notif-title">${esc(n.title)}</div>
                <div class="notif-msg">${esc(n.message)}</div>
                <div class="notif-time">${fmtDate(n.createdAt)}</div>
              </div>
              ${icon('chevron-right', 'sm')}
            </div>`).join('')}
        </div>
      </div>`
      : emptyState({
          iconName: 'bell',
          title: 'No notifications',
          text: 'When your reports or claims get updates, they will appear here.',
        })}`;

  el.querySelectorAll('[data-notif-id]').forEach((item) => {
    const open = async () => {
      try { await api(`/notifications/${item.dataset.notifId}/read`, { method: 'POST' }); } catch { /* ignore */ }
      await ctx.refreshUnread();
      if (item.dataset.link) location.hash = item.dataset.link.replace(/^#/, '');
      else item.classList.remove('unread');
    };
    item.addEventListener('click', open);
    item.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
  });

  el.querySelector('#markAllRead')?.addEventListener('click', async () => {
    await api('/notifications/read-all', { method: 'POST' });
    await ctx.refreshUnread();
    notificationsView(el, params, ctx);
  });
}
