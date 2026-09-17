'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { HttpError } = require('./http');

const DATA_URL_RE = /^data:(image\/(?:png|jpe?g|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/;
const MAX_BYTES = 4 * 1024 * 1024;

/** Persists a base64 image data URL into the uploads directory and returns its public URL. */
function saveDataUrl(dataUrl, uploadsDir) {
  const match = DATA_URL_RE.exec(String(dataUrl || '').trim());
  if (!match) {
    throw new HttpError(422, 'Photo must be a PNG, JPG, WEBP or GIF image.');
  }
  const mime = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length) throw new HttpError(422, 'The uploaded photo is empty.');
  if (buffer.length > MAX_BYTES) throw new HttpError(413, 'Photo must be 4 MB or smaller.');

  const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : mime.includes('gif') ? 'gif' : 'jpg';
  fs.mkdirSync(uploadsDir, { recursive: true });
  const filename = `${crypto.randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir, filename), buffer);
  return `/uploads/${filename}`;
}

module.exports = { saveDataUrl };
