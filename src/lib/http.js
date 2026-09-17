'use strict';

const fs = require('node:fs');
const path = require('node:path');

/** Error carrying an HTTP status code, translated to a JSON response by the router. */
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

const MAX_BODY_BYTES = 6 * 1024 * 1024; // 6 MB (base64 photos included)

function readBody(req, limit = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new HttpError(413, 'Request body is too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req) {
  const buf = await readBody(req);
  if (!buf.length) return {};
  try {
    const parsed = JSON.parse(buf.toString('utf8'));
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not an object');
    }
    return parsed;
  } catch {
    throw new HttpError(400, 'Invalid JSON body.');
  }
}

function sendJson(res, status, data) {
  if (res.headersSent) return;
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function handleError(res, err) {
  if (err instanceof HttpError) {
    return sendJson(res, err.status, {
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }
  console.error('[findhub] unhandled error:', err);
  if (res.headersSent) {
    res.end();
    return;
  }
  sendJson(res, 500, { error: 'Unexpected server error.' });
}

function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const value = part.slice(idx + 1).trim();
      if (key) {
        try { out[key] = decodeURIComponent(value); } catch { out[key] = value; }
      }
    }
  }
  return out;
}

function setCookie(res, name, value, options = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`];
  if (options.maxAge !== undefined) parts.push(`Max-Age=${options.maxAge}`);
  parts.push(`Path=${options.path || '/'}`);
  if (options.httpOnly !== false) parts.push('HttpOnly');
  parts.push(`SameSite=${options.sameSite || 'Lax'}`);
  if (options.secure) parts.push('Secure');
  const existing = res.getHeader('Set-Cookie');
  const cookies = existing ? [].concat(existing, parts.join('; ')) : parts.join('; ');
  res.setHeader('Set-Cookie', cookies);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
};

/**
 * Serves a file from rootDir for the given URL path.
 * Returns true when a response was sent.
 */
function serveStatic(req, res, rootDir, urlPath) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;

  let decoded;
  try { decoded = decodeURIComponent(urlPath); } catch { return false; }
  if (decoded.includes('\0')) return false;

  let rel = decoded.replace(/^\/+/, '');
  if (rel === '') rel = 'index.html';

  const root = path.resolve(rootDir);
  const target = path.resolve(root, rel);
  if (target !== root && !target.startsWith(root + path.sep)) return false;

  let file = target;
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const stat = fs.statSync(file);
    if (!stat.isFile()) return false;

    const ext = path.extname(file).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': type,
      'Content-Length': stat.size,
      'X-Content-Type-Options': 'nosniff',
    };
    // Uploaded evidence photos may change; static assets may be cached briefly.
    headers['Cache-Control'] = decoded.startsWith('/uploads/')
      ? 'private, max-age=3600'
      : 'no-cache';

    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
    } else {
      fs.createReadStream(file).pipe(res);
    }
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  HttpError,
  readBody,
  readJson,
  sendJson,
  handleError,
  parseCookies,
  setCookie,
  serveStatic,
  MIME,
};
