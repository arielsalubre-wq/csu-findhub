import { api, uploadPhoto } from '../api.js';
import { icon, esc, fmtDate, toast } from '../ui.js';

export async function reportView(el, params, ctx, route) {
  const type = route.props.type; // 'lost' | 'found'
  const meta = await api('/meta');

  const values = {
    title: '',
    category: '',
    dateOccurred: new Date().toISOString().slice(0, 10),
    location: '',
    custodianInfo: '',
    description: '',
  };
  let photoFile = null;
  let photoPreviewUrl = null;
  let createdItem = null;
  let step = 1;
  let errors = {};

  const isLost = type === 'lost';
  const noun = isLost ? 'lost' : 'found';

  function stepper() {
    const stepEl = (n, label) => `
      <div class="step ${step === n ? 'active' : step > n ? 'done' : ''}">
        <span class="n">${step > n ? icon('check', 'sm') : n}</span>${label}
      </div>`;
    return `<div class="stepper">
      ${stepEl(1, 'Item details')}
      <span class="step-line"></span>
      ${stepEl(2, 'Review &amp; submit')}
      <span class="step-line"></span>
      ${stepEl(3, 'Confirmation')}
    </div>`;
  }

  function fieldError(key) {
    return errors[key] ? `<span class="field-error">${esc(errors[key])}</span>` : '';
  }

  function renderForm() {
    el.innerHTML = `
      <a class="back-link" href="#/">${icon('arrow-left', 'sm')} Back to dashboard</a>
      <div class="page-head">
        <div class="grow">
          <h1>${isLost ? 'Report a lost item' : 'Report a found item'}</h1>
          <div class="page-sub">${isLost
            ? 'Tell us what you lost and where. The catalog will help match it with turned-in items.'
            : 'Log an item you found so its owner can claim it. Please turn it over to the indicated custodian.'}</div>
        </div>
      </div>
      ${stepper()}
      <form class="card card-pad" id="reportForm" novalidate>
        <div class="form-grid">
          <div class="field full">
            <label for="rTitle">Item title <span class="req">*</span></label>
            <input id="rTitle" name="title" class="input" maxlength="120" placeholder="e.g. Black Eastpak backpack" value="${esc(values.title)}">
            ${fieldError('title')}
          </div>
          <div class="field">
            <label for="rCategory">Category <span class="req">*</span></label>
            <select id="rCategory" name="category" class="select">
              <option value="">Select a category…</option>
              ${meta.categories.map((c) => `<option ${values.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
            ${fieldError('category')}
          </div>
          <div class="field">
            <label for="rDate">${isLost ? 'Date lost' : 'Date found'} <span class="req">*</span></label>
            <input id="rDate" name="dateOccurred" type="date" class="input" max="${new Date().toISOString().slice(0, 10)}" value="${esc(values.dateOccurred)}">
            ${fieldError('dateOccurred')}
          </div>
          <div class="field">
            <label for="rLocation">${isLost ? 'Last known location' : 'Location found'} <span class="req">*</span></label>
            <input id="rLocation" name="location" class="input" maxlength="160" placeholder="e.g. University Library, 2nd floor" value="${esc(values.location)}">
            ${fieldError('location')}
          </div>
          ${isLost ? '' : `
          <div class="field">
            <label for="rCustodian">Custodian / turnover location <span class="req">*</span></label>
            <input id="rCustodian" name="custodianInfo" class="input" maxlength="200" placeholder="e.g. Security Office" value="${esc(values.custodianInfo)}">
            ${fieldError('custodianInfo')}
          </div>`}
          <div class="field full">
            <label for="rDescription">Description <span class="req">*</span></label>
            <textarea id="rDescription" name="description" class="textarea" maxlength="2000" placeholder="Describe color, brand, contents, and other details that help identify the item.">${esc(values.description)}</textarea>
            ${fieldError('description')}
          </div>
          <div class="field full">
            <label>Photo <span class="muted">(optional)</span></label>
            <label class="upload-box" for="rPhoto">
              ${icon('upload')}
              <div><strong>Attach a photo of the item</strong><span>PNG, JPG, WEBP or GIF · max 4 MB</span></div>
            </label>
            <input id="rPhoto" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
            <div id="photoPreview" class="upload-preview" style="margin-top:8px">
              ${photoPreviewUrl ? `<img src="${esc(photoPreviewUrl)}" alt="Photo preview"><span class="file-name">${esc(photoFile?.name || '')}</span>` : ''}
            </div>
          </div>
        </div>
        <div class="divider"></div>
        <div style="display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap">
          <a class="btn btn-ghost" href="#/">Cancel</a>
          <button class="btn btn-primary" type="submit">Continue to review ${icon('arrow-right')}</button>
        </div>
      </form>`;

    el.querySelector('#rPhoto').addEventListener('change', (e) => {
      photoFile = e.target.files?.[0] || null;
      photoPreviewUrl = photoFile ? URL.createObjectURL(photoFile) : null;
      el.querySelector('#photoPreview').innerHTML = photoFile
        ? `<img src="${photoPreviewUrl}" alt="Photo preview"><span class="file-name">${esc(photoFile.name)}</span>`
        : '';
    });

    el.querySelector('#reportForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      values.title = form.title.value.trim();
      values.category = form.category.value;
      values.dateOccurred = form.dateOccurred.value;
      values.location = form.location.value.trim();
      values.custodianInfo = isLost ? '' : form.custodianInfo.value.trim();
      values.description = form.description.value.trim();

      errors = {};
      if (values.title.length < 3) errors.title = 'Enter at least 3 characters.';
      if (!values.category) errors.category = 'Choose a category.';
      if (!values.dateOccurred) errors.dateOccurred = 'Choose a date.';
      else if (values.dateOccurred > new Date().toISOString().slice(0, 10)) errors.dateOccurred = 'The date cannot be in the future.';
      if (!values.location) errors.location = 'Enter a location.';
      if (!isLost && !values.custodianInfo) errors.custodianInfo = 'Enter where the item is being kept.';
      if (values.description.length < 10) errors.description = 'Describe the item in at least 10 characters.';

      if (Object.keys(errors).length) {
        renderForm();
        const firstKey = Object.keys(errors)[0];
        el.querySelector(`[name="${firstKey}"]`)?.focus();
        return;
      }
      step = 2;
      renderReview();
    });
  }

  function renderReview() {
    const rows = [
      ['Type', isLost ? 'Lost item' : 'Found item'],
      ['Item title', values.title],
      ['Category', values.category],
      [isLost ? 'Date lost' : 'Date found', fmtDate(values.dateOccurred)],
      [isLost ? 'Last known location' : 'Location found', values.location],
      ...(isLost ? [] : [['Custodian / turnover', values.custodianInfo]]),
    ];
    el.innerHTML = `
      <a class="back-link" href="#/">${icon('arrow-left', 'sm')} Back to dashboard</a>
      <div class="page-head">
        <div class="grow">
          <h1>Review your ${noun}-item report</h1>
          <div class="page-sub">Check the details below before submitting. You can still edit them.</div>
        </div>
      </div>
      ${stepper()}
      <div class="card card-pad">
        <div class="review-panel">
          <div class="review-block">
            <div class="review-block-head">Item information</div>
            <div class="review-block-body">
              ${rows.map(([k, v]) => `<div><div class="rv-k">${esc(k)}</div><div class="rv-v">${esc(v)}</div></div>`).join('')}
            </div>
          </div>
          <div class="review-block">
            <div class="review-block-head">Description</div>
            <div class="review-block-body">
              <div class="rv-full"><div class="rv-v" style="white-space:pre-wrap">${esc(values.description)}</div></div>
            </div>
          </div>
          ${photoPreviewUrl ? `
          <div class="review-block">
            <div class="review-block-head">Photo</div>
            <div class="review-block-body"><div class="rv-full"><img src="${esc(photoPreviewUrl)}" alt="Item photo" style="max-width:280px; border-radius:10px; border:1px solid var(--line)"></div></div>
          </div>` : ''}
        </div>
        <div class="divider"></div>
        <div style="display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap">
          <button class="btn btn-ghost" type="button" id="editReport">${icon('edit')} Edit details</button>
          <button class="btn btn-primary" type="button" id="submitReport">${icon('check')} Submit report</button>
        </div>
      </div>`;

    el.querySelector('#editReport').addEventListener('click', () => { step = 1; renderForm(); });
    el.querySelector('#submitReport').addEventListener('click', submit);
  }

  async function submit() {
    const btn = el.querySelector('#submitReport');
    btn.disabled = true;
    try {
      const photoUrl = photoFile ? await uploadPhoto(photoFile) : null;
      const endpoint = isLost ? '/items/lost' : '/items/found';
      const payload = { ...values, photoUrl };
      const { item } = await api(endpoint, { method: 'POST', body: payload });
      createdItem = item;
      step = 3;
      renderConfirm();
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
    }
  }

  function renderConfirm() {
    el.innerHTML = `
      ${stepper()}
      <div class="card card-pad">
        <div class="confirm-box">
          <div class="confirm-ic">${icon('check')}</div>
          <h1 style="font-size:1.4rem">Report submitted</h1>
          <p class="muted">Your ${noun}-item report was saved successfully. Keep this reference number:</p>
          <div class="confirm-ref">${esc(createdItem.referenceNo)}</div>
          <p class="muted small" style="max-width:460px">
            ${isLost
              ? 'Search the catalog regularly and file a claim if you spot your item.'
              : 'The item is now visible in the catalog. Its owner can file a claim that authorized personnel will verify.'}
          </p>
          <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:center; margin-top:8px">
            <a class="btn btn-ghost" href="#/my-reports">${icon('file')} View my reports</a>
            <a class="btn btn-ghost" href="#/item/${createdItem.id}">${icon('eye')} View item</a>
            <a class="btn btn-primary" href="#/">${icon('home')} Back to dashboard</a>
          </div>
        </div>
      </div>`;
  }

  renderForm();
}
