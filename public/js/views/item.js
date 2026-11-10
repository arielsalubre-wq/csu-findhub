import { api, uploadPhoto } from '../api.js';
import {
  icon, esc, fmtDate, statusBadge, roleBadge, claimCard, openReviewModal,
  openModal, toast, loadingState,
} from '../ui.js';

export async function itemView(el, params, ctx) {
  await loadItem(el, params[0], ctx);
}

async function loadItem(el, id, ctx) {
  el.innerHTML = loadingState('Loading item…');
  const data = await api(`/items/${id}`);
  const item = data.item;
  const user = ctx.state.user;
  const isStaff = ['personnel', 'admin'].includes(user.role);
  const reload = () => loadItem(el, id, ctx);

  const photo = item.photoUrl
    ? `<img src="${esc(item.photoUrl)}" alt="${esc(item.title)}">`
    : `<div class="ph">${icon(item.type === 'lost' ? 'search' : 'box')}<span>${item.type === 'lost' ? 'Lost item' : 'Found item'}</span></div>`;

  const reporter = isStaff
    ? `${esc(item.reporter.fullName)} ${roleBadge(item.reporter.role)}`
    : `${esc(item.reporter.displayName)} <span class="muted small">· ${esc(item.reporter.affiliation)}</span>`;

  const metaRow = (label, value) => value
    ? `<div class="meta-row"><span class="meta-k">${esc(label)}</span><span class="meta-v">${value}</span></div>`
    : '';

  const claimsSection = data.myClaims.length
    ? `<div class="card card-pad" style="margin-top:16px">
        <h3 style="font-size:.95rem; margin-bottom:10px">Your claims on this item</h3>
        ${data.myClaims.map((c) => claimCard(c, { actions: false })).join('')}
      </div>`
    : '';

  const claimCta = data.canClaim
    ? `<div class="claim-cta">
        <strong>Think this item is yours?</strong>
        <p>File an ownership claim with evidence. Authorized personnel will verify it before the item is released to you.</p>
        <div><button class="btn btn-primary" id="fileClaimBtn" type="button">${icon('clipboard')} File ownership claim</button></div>
      </div>`
    : item.type === 'found' && item.reportedBy === user.id
      ? `<div class="claim-cta"><strong>This is your found-item report.</strong><p class="small">You will be notified when someone files a claim on it.</p></div>`
      : '';

  const staffClaims = isStaff
    ? `<div class="card card-pad" style="margin-top:18px">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px">
          <h3 style="font-size:.95rem">Claims on this item (${data.claims.length})</h3>
          <span class="grow"></span>
          ${item.claimCount ? `<span class="chip">${icon('clipboard', 'sm')} ${item.claimCount} total</span>` : ''}
        </div>
        ${data.claims.length ? data.claims.map((c) => claimCard(c, { showClaimant: true, actions: true })).join('') : '<p class="muted small">No claims submitted on this item yet.</p>'}
        <div class="divider"></div>
        <div class="field-label">Update item status</div>
        <form id="statusForm" style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px">
          <select name="status" class="select" style="max-width:210px">
            ${['open', 'claim_pending', 'claimed', 'returned', 'archived'].map((s) => `<option value="${s}" ${item.status === s ? 'selected' : ''}>${s.replace('_', ' ')}</option>`).join('')}
          </select>
          <input name="notes" class="input" placeholder="Notes for the audit trail (optional)" style="flex:1; min-width:180px">
          <button class="btn btn-primary" type="submit">Update status</button>
        </form>
      </div>`
    : '';

  el.innerHTML = `
    <a class="back-link" href="#/browse">${icon('arrow-left', 'sm')} Back to catalog</a>
    <div class="detail-layout">
      <div>
        <div class="detail-photo">${photo}</div>
        <div class="kv-strip">
          <span class="badge ${item.type === 'lost' ? 'badge-red' : 'badge-green'}">${item.type === 'lost' ? 'Lost' : 'Found'}</span>
          ${statusBadge(item.status)}
          <span class="chip">${icon('tag', 'sm')} ${esc(item.category)}</span>
        </div>
      </div>

      <div>
        <div class="page-head" style="margin-bottom:8px">
          <div class="grow">
            <h1 style="font-size:1.45rem">${esc(item.title)}</h1>
            <div class="page-sub">Reference <strong>${esc(item.referenceNo)}</strong> · reported ${fmtDate(item.createdAt)}</div>
          </div>
        </div>

        <div class="meta-list">
          ${metaRow('Category', esc(item.category))}
          ${metaRow('Location', `${icon('pin', 'sm')} ${esc(item.location)}`)}
          ${metaRow(item.type === 'lost' ? 'Date lost' : 'Date found', fmtDate(item.dateOccurred))}
          ${item.custodianInfo ? metaRow('Custodian / turnover', esc(item.custodianInfo)) : ''}
          ${metaRow('Reported by', reporter)}
          ${metaRow('Status', statusBadge(item.status))}
        </div>

        <div class="card card-pad">
          <div class="field-label">Description</div>
          <p style="margin-top:8px; white-space:pre-wrap; font-size:.92rem">${esc(item.description)}</p>
        </div>

        ${claimCta}
        ${claimsSection}
        ${staffClaims}
      </div>
    </div>`;

  el.querySelector('#fileClaimBtn')?.addEventListener('click', () => openClaimModal(item, reload));

  el.querySelectorAll('[data-claim-review]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const claim = data.claims.find((c) => String(c.id) === btn.dataset.claimReview);
      if (claim) openReviewModal(claim, reload);
    });
  });

  el.querySelector('#statusForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      await api(`/admin/items/${id}/status`, {
        method: 'PATCH',
        body: { status: form.status.value, notes: form.notes.value.trim() },
      });
      toast('Item status updated.');
      reload();
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
    }
  });
}

function openClaimModal(item, reload) {
  openModal({
    title: `Claim "${item.title}"`,
    wide: true,
    body: `
      <p class="muted small">Provide as much proof as you can. Authorized personnel will compare your evidence with the item's details before approving.</p>
      <form id="claimForm" style="display:flex; flex-direction:column; gap:14px; margin-top:14px">
        <div class="field">
          <label for="claimEvidence">Why is this item yours? <span class="req">*</span></label>
          <textarea id="claimEvidence" name="evidenceDescription" class="textarea" minlength="10" required
            placeholder="Describe the item, where and when you lost it, and details only the owner would know."></textarea>
        </div>
        <div class="form-grid">
          <div class="field">
            <label for="claimSerial">Serial number <span class="muted">(optional)</span></label>
            <input id="claimSerial" name="serialNumber" class="input" placeholder="e.g. IMEI or device serial">
          </div>
          <div class="field">
            <label for="claimMarks">Identifying marks <span class="muted">(optional)</span></label>
            <input id="claimMarks" name="identifyingMarks" class="input" placeholder="Scratches, stickers, engravings…">
          </div>
        </div>
        <div class="field">
          <label>Evidence photo <span class="muted">(optional)</span></label>
          <label class="upload-box" for="claimPhoto">
            ${icon('upload')}
            <div><strong>Attach a photo</strong><span>PNG, JPG, WEBP or GIF · max 4 MB</span></div>
          </label>
          <input id="claimPhoto" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
          <div id="claimPhotoPreview" class="upload-preview" style="margin-top:8px"></div>
        </div>
        <div id="claimError" class="hidden"></div>
        <div style="display:flex; justify-content:flex-end; gap:8px">
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
          <button class="btn btn-primary" type="submit">${icon('check')} Submit claim</button>
        </div>
      </form>`,
  });

  let photoFile = null;
  const photoInput = document.getElementById('claimPhoto');
  const preview = document.getElementById('claimPhotoPreview');
  photoInput?.addEventListener('change', () => {
    photoFile = photoInput.files?.[0] || null;
    preview.innerHTML = photoFile
      ? `<img src="${URL.createObjectURL(photoFile)}" alt="Evidence preview"><span class="file-name">${esc(photoFile.name)}</span>`
      : '';
  });

  document.getElementById('claimForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const errorEl = document.getElementById('claimError');
    const btn = form.querySelector('button[type="submit"]');
    errorEl.classList.add('hidden');
    btn.disabled = true;
    try {
      const evidencePhotoUrl = photoFile ? await uploadPhoto(photoFile) : null;
      await api(`/items/${item.id}/claims`, {
        method: 'POST',
        body: {
          evidenceDescription: form.evidenceDescription.value,
          serialNumber: form.serialNumber.value,
          identifyingMarks: form.identifyingMarks.value,
          evidencePhotoUrl,
        },
      });
      document.getElementById('modal-root').innerHTML = '';
      toast('Claim submitted. Authorized personnel will review it.');
      reload();
    } catch (err) {
      errorEl.innerHTML = `<div class="error-box">${icon('alert')}<span>${esc(err.message)}</span></div>`;
      errorEl.classList.remove('hidden');
      btn.disabled = false;
    }
  });
}
