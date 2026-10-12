'use strict';

const { HttpError, readJson, sendJson, handleError, parseCookies, setCookie } = require('../lib/http');
const { saveDataUrl } = require('../lib/uploads');
const { maskItem } = require('../domain/views');
const { CATEGORIES } = require('../services/reportSupport');

const COOKIE_NAME = 'findhub_session';
const SESSION_MAX_AGE = 7 * 24 * 60 * 60; // seconds

function isSecure(req, secureCookies) {
  if (secureCookies) return true;
  return String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

/**
 * REST API facade (LW9, Improvement 2): the single entry point from the
 * presentation layer to the application services.
 */
class ApiRouter {
  constructor(container, options = {}) {
    this.container = container;
    this.secureCookies = Boolean(options.secureCookies);
    this.routes = this._routes();
  }

  async handle(req, res, url) {
    const path = url.pathname.replace(/^\/api/, '');
    const query = Object.fromEntries(url.searchParams.entries());
    const cookies = parseCookies(req);
    const token = cookies[COOKIE_NAME] || null;
    const user = token ? this.container.services.auth.authenticate(token) : null;

    for (const route of this.routes) {
      if (route.method !== req.method) continue;
      const match = path.match(route.pattern);
      if (!match) continue;

      try {
        if (route.roles === 'authenticated' && !user) {
          throw new HttpError(401, 'Authentication required.');
        }
        if (Array.isArray(route.roles) && !user) {
          throw new HttpError(401, 'Authentication required.');
        }
        if (Array.isArray(route.roles) && !route.roles.includes(user.role)) {
          throw new HttpError(403, 'You do not have permission to perform this action.');
        }

        const body = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await readJson(req) : {};
        const params = match.groups || {};
        const result = await route.handler({ req, res, user, token, params, query, body });
        if (result !== undefined && !res.headersSent) {
          sendJson(res, route.status || 200, result);
        }
      } catch (err) {
        handleError(res, err);
      }
      return;
    }

    sendJson(res, 404, { error: 'API route not found.' });
  }

  _routes() {
    const { services } = this.container;

    return [
      // ---- Health ---------------------------------------------------------
      {
        method: 'GET',
        pattern: /^\/health$/,
        handler: () => ({ status: 'ok', system: 'CSU FindHUB' }),
      },

      // ---- Metadata --------------------------------------------------------
      {
        method: 'GET',
        pattern: /^\/meta$/,
        handler: () => ({
          categories: CATEGORIES,
          itemStatuses: ['open', 'claim_pending', 'claimed', 'returned', 'archived'],
          claimStatuses: ['pending', 'needs_more_proof', 'approved', 'rejected'],
        }),
      },

      // ---- Authentication (FR-001) ---------------------------------------
      {
        method: 'POST',
        pattern: /^\/auth\/register$/,
        status: 201,
        handler: ({ body, req, res }) => {
          const { user, token } = services.auth.register(body);
          setCookie(res, COOKIE_NAME, token, { maxAge: SESSION_MAX_AGE, secure: isSecure(req, this.secureCookies) });
          return { user };
        },
      },
      {
        method: 'POST',
        pattern: /^\/auth\/login$/,
        handler: ({ body, req, res }) => {
          const { user, token } = services.auth.login(body);
          setCookie(res, COOKIE_NAME, token, { maxAge: SESSION_MAX_AGE, secure: isSecure(req, this.secureCookies) });
          return { user };
        },
      },
      {
        method: 'POST',
        pattern: /^\/auth\/logout$/,
        handler: ({ user, token, res }) => {
          services.auth.logout(token, user);
          setCookie(res, COOKIE_NAME, '', { maxAge: 0 });
          return { ok: true };
        },
      },
      {
        method: 'GET',
        pattern: /^\/auth\/me$/,
        roles: 'authenticated',
        handler: ({ user }) => ({ user }),
      },

      // ---- Item catalog (FR-002, FR-003, FR-004) --------------------------
      {
        method: 'GET',
        pattern: /^\/items\/categories$/,
        handler: () => ({ categories: services.search.categories() }),
      },
      {
        method: 'GET',
        pattern: /^\/items$/,
        handler: ({ query }) => {
          const result = services.search.search(query);
          return { ...result, items: result.items.map(maskItem) };
        },
      },
      {
        method: 'GET',
        pattern: /^\/items\/(?<id>\d+)$/,
        handler: ({ params, user }) => {
          const item = services.search.getItem(Number(params.id));
          if (!item) throw new HttpError(404, 'Item report not found.');

          const isStaff = Boolean(user && ['personnel', 'admin'].includes(user.role));
          const payload = {
            item: isStaff ? item : maskItem(item),
            claims: [],
            myClaims: [],
            canClaim: false,
          };

          if (isStaff) {
            payload.claims = services.review.claimsForItem(item.id);
          } else if (user) {
            payload.myClaims = services.claim.listMine(user).claims.filter((c) => c.itemId === item.id);
            payload.canClaim =
              item.type === 'found' &&
              item.reportedBy !== user.id &&
              ['open', 'claim_pending'].includes(item.status) &&
              !payload.myClaims.some((c) => ['pending', 'needs_more_proof'].includes(c.status));
          }
          return payload;
        },
      },
      {
        method: 'POST',
        pattern: /^\/items\/lost$/,
        roles: 'authenticated',
        status: 201,
        handler: ({ body, user }) => ({ item: services.lostReport.create(user, body) }),
      },
      {
        method: 'POST',
        pattern: /^\/items\/found$/,
        roles: 'authenticated',
        status: 201,
        handler: ({ body, user }) => ({ item: services.foundReport.create(user, body) }),
      },
      {
        method: 'GET',
        pattern: /^\/my\/items$/,
        roles: 'authenticated',
        handler: ({ user }) => ({ items: services.search.myItems(user.id) }),
      },
      {
        method: 'POST',
        pattern: /^\/items\/(?<id>\d+)\/claims$/,
        roles: 'authenticated',
        status: 201,
        handler: ({ params, body, user }) => ({
          claim: services.claim.submit(user, Number(params.id), body),
        }),
      },
      {
        method: 'GET',
        pattern: /^\/my\/claims$/,
        roles: 'authenticated',
        handler: ({ user }) => services.claim.listMine(user),
      },
      {
        method: 'POST',
        pattern: /^\/uploads$/,
        roles: 'authenticated',
        status: 201,
        handler: ({ body }) => ({ url: saveDataUrl(body.dataUrl, this.container.uploadsDir) }),
      },

      // ---- Notifications (FR-008) ----------------------------------------
      {
        method: 'GET',
        pattern: /^\/notifications$/,
        roles: 'authenticated',
        handler: ({ user }) => ({
          notifications: services.notification.list(user.id),
          unread: services.notification.unreadCount(user.id),
        }),
      },
      {
        method: 'GET',
        pattern: /^\/notifications\/unread-count$/,
        roles: 'authenticated',
        handler: ({ user }) => ({ unread: services.notification.unreadCount(user.id) }),
      },
      {
        method: 'POST',
        pattern: /^\/notifications\/read-all$/,
        roles: 'authenticated',
        handler: ({ user }) => {
          services.notification.markAllRead(user.id);
          return { ok: true };
        },
      },
      {
        method: 'POST',
        pattern: /^\/notifications\/(?<id>\d+)\/read$/,
        roles: 'authenticated',
        handler: ({ params, user }) => {
          services.notification.markRead(user.id, Number(params.id));
          return { ok: true };
        },
      },

      // ---- Dashboard stats ------------------------------------------------
      {
        method: 'GET',
        pattern: /^\/stats$/,
        handler: ({ user }) => {
          const payload = {
            items: services.search.stats(),
            categories: services.search.categories(),
            recent: services.search.recent(6).map(maskItem),
          };
          if (user && ['personnel', 'admin'].includes(user.role)) {
            payload.claims = services.claim.counts();
          }
          if (user && user.role === 'admin') {
            payload.users = services.account.count();
          }
          return payload;
        },
      },

      // ---- Review dashboard (FR-006) -------------------------------------
      {
        method: 'GET',
        pattern: /^\/review\/claims$/,
        roles: ['personnel', 'admin'],
        handler: ({ query }) => services.review.list(query),
      },
      {
        method: 'POST',
        pattern: /^\/claims\/(?<id>\d+)\/review$/,
        roles: ['personnel', 'admin'],
        handler: ({ params, body, user }) => ({
          claim: services.review.review(user, Number(params.id), body),
        }),
      },

      // ---- Administration (FR-007) ---------------------------------------
      {
        method: 'GET',
        pattern: /^\/admin\/users$/,
        roles: ['admin'],
        handler: ({ query }) => ({ users: services.account.list(query) }),
      },
      {
        method: 'PATCH',
        pattern: /^\/admin\/users\/(?<id>\d+)\/role$/,
        roles: ['admin'],
        handler: ({ params, body, user }) => ({
          user: services.account.changeRole(user, Number(params.id), body.role),
        }),
      },
      {
        method: 'PATCH',
        pattern: /^\/admin\/users\/(?<id>\d+)\/status$/,
        roles: ['admin'],
        handler: ({ params, body, user }) => ({
          user: services.account.changeStatus(user, Number(params.id), body.status),
        }),
      },
      {
        method: 'GET',
        pattern: /^\/admin\/records$/,
        roles: ['admin'],
        handler: ({ query }) => services.record.list(query),
      },
      {
        method: 'PATCH',
        pattern: /^\/admin\/items\/(?<id>\d+)\/status$/,
        roles: ['personnel', 'admin'],
        handler: ({ params, body, user }) => ({
          item: services.record.changeStatus(user, Number(params.id), body.status, body.notes),
        }),
      },
      {
        method: 'POST',
        pattern: /^\/admin\/items\/(?<id>\d+)\/archive$/,
        roles: ['admin'],
        handler: ({ params, user }) => ({ item: services.record.archive(user, Number(params.id)) }),
      },
      {
        method: 'GET',
        pattern: /^\/admin\/audit$/,
        roles: ['admin'],
        handler: ({ query }) =>
          services.audit.list({
            action: query.action,
            actorId: query.actorId ? Number(query.actorId) : undefined,
            limit: query.limit,
            offset: query.offset,
          }),
      },
    ];
  }
}

module.exports = { ApiRouter, COOKIE_NAME };
