'use strict';

const http = require('node:http');
const { openDatabase } = require('./db');
const { createContainer } = require('./container');
const { seedDemoData } = require('./seed');
const { ApiRouter } = require('./api/router');
const { sendJson, handleError, serveStatic } = require('./lib/http');

/**
 * Builds the application server. Inputs are injectable so tests can run
 * against a temporary database and uploads directory.
 */
function createApp({ dbPath, uploadsDir, publicDir, secureCookies = false, seed = true }) {
  const db = openDatabase(dbPath);
  const container = createContainer({ db, uploadsDir });
  if (seed) seedDemoData(container);

  const api = new ApiRouter(container, { secureCookies });

  const server = http.createServer(async (req, res) => {
    // Baseline security headers (NFR-003).
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'"
    );

    let url;
    try {
      url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    } catch {
      return sendJson(res, 400, { error: 'Bad request.' });
    }

    try {
      if (url.pathname.startsWith('/api/')) {
        return await api.handle(req, res, url);
      }

      if (url.pathname.startsWith('/uploads/')) {
        const served = serveStatic(req, res, uploadsDir, url.pathname.slice('/uploads'.length));
        if (!served) sendJson(res, 404, { error: 'File not found.' });
        return;
      }

      if (serveStatic(req, res, publicDir, url.pathname)) return;

      // Hash-based SPA routing: unknown non-file paths return the shell.
      if (!url.pathname.includes('.') && serveStatic(req, res, publicDir, '/index.html')) return;

      return sendJson(res, 404, { error: 'Not found.' });
    } catch (err) {
      return handleError(res, err);
    }
  });

  return { server, db, container };
}

module.exports = { createApp };
