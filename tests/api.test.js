'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../src/app');

let app;
let server;
let base;
let tmp;

before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'findhub-test-'));
  app = createApp({
    dbPath: path.join(tmp, 'test.db'),
    uploadsDir: path.join(tmp, 'uploads'),
    publicDir: path.join(__dirname, '..', 'public'),
    seed: true,
  });
  server = app.server;
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  try { app.db.close(); } catch { /* already closed */ }
  fs.rmSync(tmp, { recursive: true, force: true });
});

async function api(method, url, body, cookie) {
  const res = await fetch(base + url, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  return { status: res.status, data, cookie: cookieHeader };
}

async function login(email, password) {
  const res = await api('POST', '/api/auth/login', { email, password });
  assert.equal(res.status, 200, `login failed for ${email}: ${JSON.stringify(res.data)}`);
  return res.cookie;
}

const state = {};

test('health endpoint responds', async () => {
  const res = await api('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.data.status, 'ok');
});

test('seeded accounts can log in and bad credentials are rejected', async () => {
  state.student = await login('student@csu.edu.ph', 'Student123!');
  state.personnel = await login('personnel@csu.edu.ph', 'Personnel123!');
  state.admin = await login('admin@csu.edu.ph', 'Admin123!');
  assert.match(state.student, /findhub_session=/);

  const bad = await api('POST', '/api/auth/login', { email: 'student@csu.edu.ph', password: 'wrong-password' });
  assert.equal(bad.status, 401);
});

test('registration creates a student account and a session', async () => {
  const res = await api('POST', '/api/auth/register', {
    fullName: 'Test Student',
    email: 'test.student@csu.edu.ph',
    password: 'TestPass123!',
    affiliation: 'Student',
    department: 'BS Computer Science',
  });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  assert.equal(res.data.user.role, 'student');
  assert.equal(res.data.user.email, 'test.student@csu.edu.ph');
  assert.ok(res.cookie);
  state.newStudent = res.cookie;

  const dup = await api('POST', '/api/auth/register', {
    fullName: 'Duplicate',
    email: 'test.student@csu.edu.ph',
    password: 'TestPass123!',
  });
  assert.equal(dup.status, 409);

  const me = await api('GET', '/api/auth/me', undefined, state.newStudent);
  assert.equal(me.status, 200);
  assert.equal(me.data.user.fullName, 'Test Student');
});

test('role-based access control is enforced', async () => {
  const anon = await api('GET', '/api/admin/users');
  assert.equal(anon.status, 401);

  const student = await api('GET', '/api/admin/users', undefined, state.student);
  assert.equal(student.status, 403);

  const personnel = await api('GET', '/api/admin/users', undefined, state.personnel);
  assert.equal(personnel.status, 403);

  const admin = await api('GET', '/api/admin/users', undefined, state.admin);
  assert.equal(admin.status, 200);
  assert.ok(admin.data.users.length >= 4);
});

test('lost and found reports are validated and created', async () => {
  const anon = await api('POST', '/api/items/lost', {});
  assert.equal(anon.status, 401);

  const invalid = await api('POST', '/api/items/lost', {
    title: 'Calculator',
    category: 'Electronics',
    description: 'short',
    location: 'Math Building',
    dateOccurred: '2026-10-06',
  }, state.newStudent);
  assert.equal(invalid.status, 422);

  const lost = await api('POST', '/api/items/lost', {
    title: 'Test Calculator',
    category: 'Electronics',
    description: 'A scientific calculator used for testing with a sticker on the back.',
    location: 'Math Building Room 101',
    dateOccurred: '2026-10-06',
  }, state.newStudent);
  assert.equal(lost.status, 201, JSON.stringify(lost.data));
  assert.match(lost.data.item.referenceNo, /^LST-\d{4}-\d{4}$/);
  state.lostId = lost.data.item.id;

  const missingCustodian = await api('POST', '/api/items/found', {
    title: 'Test Wallet',
    category: 'Wallet / ID',
    description: 'A brown leather wallet found near the gate with some cards.',
    location: 'Main Gate',
    dateOccurred: '2026-10-07',
  }, state.newStudent);
  assert.equal(missingCustodian.status, 422);

  const found = await api('POST', '/api/items/found', {
    title: 'Test Wallet',
    category: 'Wallet / ID',
    description: 'A brown leather wallet found near the gate with some cards.',
    location: 'Main Gate',
    dateOccurred: '2026-10-07',
    custodianInfo: 'Security Office',
  }, state.newStudent);
  assert.equal(found.status, 201);
  assert.match(found.data.item.referenceNo, /^FND-\d{4}-\d{4}$/);
  state.foundId = found.data.item.id;
});

test('catalog search and filters work and public views hide e-mail addresses', async () => {
  const byQuery = await api('GET', '/api/items?q=Test%20Wallet');
  assert.equal(byQuery.status, 200);
  assert.equal(byQuery.data.items.length, 1);
  assert.equal(byQuery.data.items[0].id, state.foundId);
  assert.ok(byQuery.data.items[0].reporter.displayName);
  assert.equal(byQuery.data.items[0].reporter.email, undefined);

  const byType = await api('GET', '/api/items?type=lost');
  assert.ok(byType.data.items.every((i) => i.type === 'lost'));

  const byCategory = await api('GET', '/api/items?category=Bag');
  assert.ok(byCategory.data.items.every((i) => i.category === 'Bag'));

  const detail = await api('GET', `/api/items/${state.foundId}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.data.item.reporter.email, undefined);
  assert.equal(detail.data.item.reportedBy !== undefined, true);
});

test('photo upload stores a file and returns a URL', async () => {
  // 1x1 transparent PNG
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const res = await api('POST', '/api/uploads', { dataUrl: png }, state.newStudent);
  assert.equal(res.status, 201, JSON.stringify(res.data));
  assert.match(res.data.url, /^\/uploads\/.+\.png$/);
  const file = path.join(tmp, 'uploads', path.basename(res.data.url));
  assert.ok(fs.existsSync(file));

  const served = await fetch(base + res.data.url);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'image/png');

  const bad = await api('POST', '/api/uploads', { dataUrl: 'data:text/html;base64,PGgxPg==' }, state.newStudent);
  assert.equal(bad.status, 422);
});

test('ownership claim flow: submit, review, approve, notify', async () => {
  const claim = await api('POST', `/api/items/${state.foundId}/claims`, {
    evidenceDescription: 'This wallet is mine; it contains my student ID and a blue library card.',
    serialNumber: 'WALLET-123',
    identifyingMarks: 'Initials "T.S." written inside.',
  }, state.student);
  assert.equal(claim.status, 201, JSON.stringify(claim.data));
  assert.match(claim.data.claim.referenceNo, /^CLM-\d{4}-\d{4}$/);
  state.claimId = claim.data.claim.id;

  const item = await api('GET', `/api/items/${state.foundId}`, undefined, state.student);
  assert.equal(item.data.item.status, 'claim_pending');

  const duplicate = await api('POST', `/api/items/${state.foundId}/claims`, {
    evidenceDescription: 'Trying to claim the same wallet a second time while the first is pending.',
  }, state.student);
  assert.equal(duplicate.status, 409);

  const pending = await api('GET', '/api/review/claims?status=pending', undefined, state.personnel);
  assert.equal(pending.status, 200);
  assert.ok(pending.data.claims.some((c) => c.id === state.claimId));

  const forbidden = await api('POST', `/api/claims/${state.claimId}/review`, { decision: 'approved' }, state.student);
  assert.equal(forbidden.status, 403);

  const approved = await api('POST', `/api/claims/${state.claimId}/review`, {
    decision: 'approved',
    notes: 'Evidence matched the wallet contents.',
  }, state.personnel);
  assert.equal(approved.status, 200, JSON.stringify(approved.data));
  assert.equal(approved.data.claim.status, 'approved');

  const after = await api('GET', `/api/items/${state.foundId}`, undefined, state.personnel);
  assert.equal(after.data.item.status, 'claimed');

  const notifications = await api('GET', '/api/notifications', undefined, state.student);
  assert.ok(notifications.data.notifications.some((n) => /Claim approved/i.test(n.title)));
});

test('rejecting a claim reopens the item when no claims remain', async () => {
  const found = await api('POST', '/api/items/found', {
    title: 'Test Umbrella',
    category: 'Umbrella',
    description: 'A black folding umbrella left at the library counter.',
    location: 'Library',
    dateOccurred: '2026-10-08',
    custodianInfo: 'Library front desk',
  }, state.personnel);
  const itemId = found.data.item.id;

  const claim = await api('POST', `/api/items/${itemId}/claims`, {
    evidenceDescription: 'It is my umbrella: black handle with a small scratch.',
  }, state.newStudent);
  assert.equal(claim.status, 201);

  const rejected = await api('POST', `/api/claims/${claim.data.claim.id}/review`, {
    decision: 'rejected',
    notes: 'The claimant could not describe the handle.',
  }, state.personnel);
  assert.equal(rejected.status, 200, JSON.stringify(rejected.data));

  const item = await api('GET', `/api/items/${itemId}`, undefined, state.personnel);
  assert.equal(item.data.item.status, 'open');
});

test('admin can change roles and deactivate accounts', async () => {
  const users = await api('GET', '/api/admin/users?q=test.student', undefined, state.admin);
  const target = users.data.users.find((u) => u.email === 'test.student@csu.edu.ph');
  assert.ok(target);

  const promoted = await api('PATCH', `/api/admin/users/${target.id}/role`, { role: 'personnel' }, state.admin);
  assert.equal(promoted.status, 200);
  assert.equal(promoted.data.user.role, 'personnel');

  const self = await api('GET', '/api/admin/users?q=admin@csu.edu.ph', undefined, state.admin);
  const adminSelf = self.data.users[0];
  const selfChange = await api('PATCH', `/api/admin/users/${adminSelf.id}/role`, { role: 'student' }, state.admin);
  assert.equal(selfChange.status, 409);

  const deactivated = await api('PATCH', `/api/admin/users/${target.id}/status`, { status: 'inactive' }, state.admin);
  assert.equal(deactivated.status, 200);
  assert.equal(deactivated.data.user.status, 'inactive');

  const blocked = await api('GET', '/api/auth/me', undefined, state.newStudent);
  assert.equal(blocked.status, 401);
});

test('audit trail records security-relevant actions', async () => {
  const audit = await api('GET', '/api/admin/audit', undefined, state.admin);
  assert.equal(audit.status, 200);
  const actions = audit.data.logs.map((l) => l.action);
  for (const expected of ['USER_LOGIN', 'CLAIM_SUBMITTED', 'CLAIM_REVIEWED', 'USER_ROLE_CHANGED', 'USER_STATUS_CHANGED', 'FOUND_REPORT_CREATED']) {
    assert.ok(actions.includes(expected), `missing audit action ${expected}`);
  }
});

test('the web UI shell is served', async () => {
  const res = await fetch(base + '/');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  const html = await res.text();
  assert.match(html, /CSU FindHUB/);
});
