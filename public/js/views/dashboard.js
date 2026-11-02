import { api } from '../api.js';
import { icon, esc, itemCard, bindItemCards, loadingState, emptyState } from '../ui.js';

export async function dashboardView(el, params, ctx) {
  el.innerHTML = loadingState('Loading your dashboard…');
  const stats = await api('/stats');
  const user = ctx.state.user;
  const isStaff = ['personnel', 'admin'].includes(user.role);
  const firstName = user.fullName.split(' ')[0];
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  const statCard = (label, value, iconName, hint) => `
    <div class="stat-card">
      <div class="stat-top">${icon(iconName)}<span>${esc(label)}</span></div>
      <div class="stat-value">${value}</div>
      <div class="stat-hint">${esc(hint)}</div>
    </div>`;

  el.innerHTML = `
    <div class="page-head">
      <div class="grow">
        <h1>Welcome back, ${esc(firstName)}</h1>
        <div class="page-sub">${esc(today)} &middot; Here is what is happening at CSU FindHUB.</div>
      </div>
      <div class="filter-actions">
        <a class="btn btn-ghost" href="#/report/found">${icon('box')} Report found</a>
        <a class="btn btn-primary" href="#/report/lost">${icon('megaphone')} Report lost</a>
      </div>
    </div>

    <div class="stat-grid">
      ${statCard('Open items', stats.items.open, 'inbox', 'Awaiting an owner')}
      ${statCard('Lost reports', stats.items.lost, 'search', 'Items being searched for')}
      ${statCard('Found reports', stats.items.found, 'box', 'Items turned in')}
      ${statCard('Returned', stats.items.returned, 'check-circle', 'Successfully recovered')}
      ${isStaff ? statCard('Pending claims', stats.claims?.pending ?? 0, 'clipboard', 'Waiting for review') : ''}
      ${user.role === 'admin' ? statCard('Registered users', stats.users ?? 0, 'users', 'Accounts in the system') : ''}
    </div>

    <div class="two-col">
      <section>
        <div class="card-head" style="padding:0 0 12px; border:0">
          <h2>Recent reports</h2>
          <span class="grow"></span>
          <a class="btn btn-ghost btn-sm" href="#/browse">View catalog ${icon('arrow-right', 'sm')}</a>
        </div>
        ${stats.recent.length
          ? `<div class="items-grid" id="recentGrid">${stats.recent.map(itemCard).join('')}</div>`
          : emptyState({
              iconName: 'inbox',
              title: 'No reports yet',
              text: 'Be the first to report a lost or found item on campus.',
              action: '<a class="btn btn-primary" href="#/report/lost">Report an item</a>',
            })}
      </section>

      <div class="side-stack">
        <section class="card card-pad">
          <h2 style="font-size:1rem; margin-bottom:14px">Quick actions</h2>
          <div class="quick-list">
            <a class="quick-item" href="#/report/lost">
              <span class="quick-ic">${icon('megaphone')}</span>
              <span><strong>Report a lost item</strong><span class="small muted">Tell us what you lost and where.</span></span>
              ${icon('chevron-right')}
            </a>
            <a class="quick-item" href="#/report/found">
              <span class="quick-ic">${icon('box')}</span>
              <span><strong>Report a found item</strong><span class="small muted">Turn in something you picked up.</span></span>
              ${icon('chevron-right')}
            </a>
            <a class="quick-item" href="#/browse">
              <span class="quick-ic">${icon('search')}</span>
              <span><strong>Browse the catalog</strong><span class="small muted">Search every active listing.</span></span>
              ${icon('chevron-right')}
            </a>
            <a class="quick-item" href="#/my-claims">
              <span class="quick-ic">${icon('clipboard')}</span>
              <span><strong>Track my claims</strong><span class="small muted">See the status of your ownership claims.</span></span>
              ${icon('chevron-right')}
            </a>
            ${isStaff ? `<a class="quick-item" href="#/review">
              <span class="quick-ic">${icon('shield')}</span>
              <span><strong>Review claims</strong><span class="small muted">${stats.claims?.pending ?? 0} claim(s) waiting for verification.</span></span>
              ${icon('chevron-right')}
            </a>` : ''}
          </div>
        </section>

        <section class="card card-pad">
          <h2 style="font-size:1rem; margin-bottom:6px">How CSU FindHUB works</h2>
          <div class="how-step">
            <span class="how-n">1</span>
            <div><strong>Report</strong><div class="small muted">Post the item you lost or found with a photo and details.</div></div>
          </div>
          <div class="how-step">
            <span class="how-n">2</span>
            <div><strong>Match &amp; claim</strong><div class="small muted">Search the catalog and file a claim with your evidence.</div></div>
          </div>
          <div class="how-step">
            <span class="how-n">3</span>
            <div><strong>Verify &amp; recover</strong><div class="small muted">Authorized personnel verify the claim before turnover.</div></div>
          </div>
        </section>
      </div>
    </div>`;

  bindItemCards(el);
}
