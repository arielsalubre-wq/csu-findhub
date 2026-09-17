'use strict';

const { HttpError } = require('./http');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function str(value, field, { min = 1, max = 5000, required = true } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new HttpError(422, `${field} is required.`);
    return null;
  }
  const s = String(value).trim();
  if (!s) {
    if (required) throw new HttpError(422, `${field} is required.`);
    return null;
  }
  if (s.length < min) throw new HttpError(422, `${field} must be at least ${min} characters.`);
  if (s.length > max) throw new HttpError(422, `${field} must be at most ${max} characters.`);
  return s;
}

function email(value, field = 'Email') {
  const s = str(value, field, { max: 254 }).toLowerCase();
  if (!EMAIL_RE.test(s)) throw new HttpError(422, `${field} must be a valid e-mail address.`);
  return s;
}

function password(value, field = 'Password') {
  const s = String(value ?? '');
  if (s.length < 8) throw new HttpError(422, `${field} must be at least 8 characters.`);
  if (s.length > 128) throw new HttpError(422, `${field} must be at most 128 characters.`);
  return s;
}

function date(value, field, { required = true } = {}) {
  if (!value) {
    if (required) throw new HttpError(422, `${field} is required.`);
    return null;
  }
  const s = String(value).trim();
  if (!DATE_RE.test(s) || Number.isNaN(Date.parse(s))) {
    throw new HttpError(422, `${field} must be a valid date (YYYY-MM-DD).`);
  }
  return s;
}

function oneOf(value, allowed, field, fallback) {
  if (value === undefined || value === null || value === '') {
    if (fallback !== undefined) return fallback;
    throw new HttpError(422, `${field} is required.`);
  }
  const s = String(value);
  if (!allowed.includes(s)) {
    throw new HttpError(422, `${field} must be one of: ${allowed.join(', ')}.`);
  }
  return s;
}

function int(value, field, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(422, `${field} must be an integer between ${min} and ${max}.`);
  }
  return n;
}

module.exports = { str, email, password, date, oneOf, int, EMAIL_RE, DATE_RE };
