import { api } from '../api.js';
import { icon, esc, toast, logoMark } from '../ui.js';

const DEMO_ACCOUNTS = [
  { label: 'Student', email: 'student@csu.edu.ph', password: 'Student123!' },
  { label: 'Personnel', email: 'personnel@csu.edu.ph', password: 'Personnel123!' },
  { label: 'Admin', email: 'admin@csu.edu.ph', password: 'Admin123!' },
];

export async function authView(el, params, ctx) {
  let tab = 'login';

  el.innerHTML = `
    <div class="auth-wrap">
      <section class="auth-hero">
        <div class="brand">
          <span class="brand-mark">${logoMark()}</span>
          <span class="brand-text">
            <span class="brand-name">CSU FindHUB</span>
            <span class="brand-sub">Caraga State University</span>
          </span>
        </div>
        <h1>Lost something on campus? <em>Find it faster.</em></h1>
        <p class="lead">One centralized platform for reporting, searching, claiming and recovering lost and found items at CSU &mdash; replacing scattered bulletin posts and group chats.</p>
        <div class="auth-points">
          <div class="auth-point">
            <span class="pt-ic">${icon('megaphone')}</span>
            <div><strong>Report in minutes</strong><span>File a lost or found item report with photos and details.</span></div>
          </div>
          <div class="auth-point">
            <span class="pt-ic">${icon('search')}</span>
            <div><strong>Search one catalog</strong><span>Filter every listing by keyword, category, location or date.</span></div>
          </div>
          <div class="auth-point">
            <span class="pt-ic">${icon('shield')}</span>
            <div><strong>Verified ownership</strong><span>Claims are reviewed with evidence before an item is released.</span></div>
          </div>
        </div>
      </section>

      <section class="auth-panel">
        <div class="auth-card">
          <div class="card card-pad">
            <div class="auth-tabs">
              <button type="button" data-tab="login" class="active">Sign in</button>
              <button type="button" data-tab="register">Create account</button>
            </div>
            <div id="authFormWrap"></div>
            <div class="demo-box">
              <div class="demo-title">Demo accounts (seeded data)</div>
              <div class="demo-chips">
                ${DEMO_ACCOUNTS.map((d) => `<button type="button" class="demo-chip" data-email="${d.email}" data-password="${d.password}">${d.label}</button>`).join('')}
              </div>
            </div>
          </div>
          <div class="auth-alt">CSU FindHUB &middot; Web-Based Lost and Found Management System</div>
        </div>
      </section>
    </div>`;

  const wrap = el.querySelector('#authFormWrap');

  function errorBox(message) {
    return `<div class="error-box">${icon('alert')}<span>${esc(message)}</span></div>`;
  }

  function loginForm(prefill = {}) {
    wrap.innerHTML = `
      <form class="auth-form" id="loginForm" novalidate>
        <div class="field">
          <label for="loginEmail">Institutional e-mail</label>
          <input id="loginEmail" name="email" type="email" class="input" placeholder="you@csu.edu.ph" autocomplete="email" value="${esc(prefill.email || '')}" required>
        </div>
        <div class="field">
          <label for="loginPassword">Password</label>
          <input id="loginPassword" name="password" type="password" class="input" placeholder="Your password" autocomplete="current-password" value="${esc(prefill.password || '')}" required>
        </div>
        <div id="loginError" class="hidden"></div>
        <button class="btn btn-primary btn-block" type="submit">${icon('logout')} Sign in</button>
      </form>`;

    wrap.querySelector('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const errorEl = wrap.querySelector('#loginError');
      const btn = form.querySelector('button[type="submit"]');
      errorEl.classList.add('hidden');
      btn.disabled = true;
      try {
        const { user } = await api('/auth/login', {
          method: 'POST',
          body: { email: form.email.value, password: form.password.value },
        });
        ctx.setUser(user);
        await ctx.refreshUnread();
        toast(`Welcome back, ${user.fullName.split(' ')[0]}!`);
        ctx.navigate('#/');
      } catch (err) {
        errorEl.innerHTML = errorBox(err.message);
        errorEl.classList.remove('hidden');
        btn.disabled = false;
      }
    });
  }

  function registerForm() {
    wrap.innerHTML = `
      <form class="auth-form" id="registerForm" novalidate>
        <div class="field">
          <label for="regName">Full name</label>
          <input id="regName" name="fullName" class="input" placeholder="Juan Dela Cruz" autocomplete="name" required>
        </div>
        <div class="field">
          <label for="regEmail">Institutional e-mail</label>
          <input id="regEmail" name="email" type="email" class="input" placeholder="you@csu.edu.ph" autocomplete="email" required>
        </div>
        <div class="row2">
          <div class="field">
            <label for="regAffiliation">Affiliation</label>
            <select id="regAffiliation" name="affiliation" class="select">
              <option>Student</option>
              <option>Faculty</option>
              <option>Staff</option>
            </select>
          </div>
          <div class="field">
            <label for="regDept">Department / program</label>
            <input id="regDept" name="department" class="input" placeholder="BS Computer Science">
          </div>
        </div>
        <div class="field">
          <label for="regStudentId">Student / employee ID <span class="muted">(optional)</span></label>
          <input id="regStudentId" name="studentId" class="input" placeholder="2023-00123">
        </div>
        <div class="row2">
          <div class="field">
            <label for="regPass">Password</label>
            <input id="regPass" name="password" type="password" class="input" placeholder="Min. 8 characters" autocomplete="new-password" required>
          </div>
          <div class="field">
            <label for="regPass2">Confirm password</label>
            <input id="regPass2" name="confirm" type="password" class="input" placeholder="Repeat password" autocomplete="new-password" required>
          </div>
        </div>
        <div id="registerError" class="hidden"></div>
        <button class="btn btn-primary btn-block" type="submit">${icon('user')} Create account</button>
        <p class="hint">Student accounts self-register. Authorized personnel and administrator roles are provisioned by the system administrator.</p>
      </form>`;

    wrap.querySelector('#registerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const errorEl = wrap.querySelector('#registerError');
      const btn = form.querySelector('button[type="submit"]');
      errorEl.classList.add('hidden');

      if (form.password.value !== form.confirm.value) {
        errorEl.innerHTML = errorBox('Passwords do not match.');
        errorEl.classList.remove('hidden');
        return;
      }

      btn.disabled = true;
      try {
        const { user } = await api('/auth/register', {
          method: 'POST',
          body: {
            fullName: form.fullName.value,
            email: form.email.value,
            affiliation: form.affiliation.value,
            department: form.department.value,
            studentId: form.studentId.value,
            password: form.password.value,
          },
        });
        ctx.setUser(user);
        await ctx.refreshUnread();
        toast('Account created. Welcome to CSU FindHUB!');
        ctx.navigate('#/');
      } catch (err) {
        errorEl.innerHTML = errorBox(err.message);
        errorEl.classList.remove('hidden');
        btn.disabled = false;
      }
    });
  }

  function renderForm(prefill) {
    el.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    if (tab === 'login') loginForm(prefill);
    else registerForm();
  }

  el.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tab = btn.dataset.tab;
      renderForm();
    });
  });

  el.querySelectorAll('[data-email]').forEach((chip) => {
    chip.addEventListener('click', () => {
      tab = 'login';
      renderForm({ email: chip.dataset.email, password: chip.dataset.password });
    });
  });

  renderForm();
}
