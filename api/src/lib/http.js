'use strict';
const cfg = require('./config');

const COOKIE = 'oiws_tour';

function json(status, body, extra = {}) {
  const res = { status, jsonBody: body, headers: { 'Cache-Control': 'no-store', ...(extra.headers || {}) } };
  if (extra.cookies) res.cookies = extra.cookies;
  return res;
}

async function readJson(req, max = 32000) {
  try {
    const t = await req.text();
    if (!t || t.length > max) return {};
    const o = JSON.parse(t);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch (_) { return {}; }
}

function clientIp(req) {
  const h = req.headers.get('x-forwarded-for') || req.headers.get('x-azure-clientip') || req.headers.get('x-client-ip') || '';
  return h.split(',')[0].trim() || 'unknown';
}

function readCookie(req, name = COOKIE) {
  for (const part of (req.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}

const sessionCookie = (value, maxAgeSec) => ({ name: COOKIE, value, path: '/', httpOnly: true, secure: true, sameSite: 'Lax', maxAge: maxAgeSec });

// requests that change something must come from the site itself
function fromSite(req) {
  const o = req.headers.get('origin');
  if (!o) return true;
  return cfg.origins.includes(o) || (!!cfg.outbox && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o));
}

const str = (v, max = 200) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');

module.exports = { json, readJson, clientIp, readCookie, sessionCookie, fromSite, str, COOKIE };
