'use strict';
// OneIWS product tour service: one-time codes by email, the unlocked tour, visitor activity and the report.
// Runs as the managed API of the Azure Static Web App (routes below are served under /api/).
const { app } = require('@azure/functions');
const cfg = require('./lib/config');
const store = require('./lib/store');
const mail = require('./lib/mail');
const media = require('./lib/media');
const report = require('./lib/report');
const I = require('./lib/insight');
const T = require('./lib/tokens');
const { json, readJson, clientIp, readCookie, sessionCookie, fromSite, str } = require('./lib/http');

const CODE_MS = 10 * 60e3, RESEND_MS = 30e3, SESSION_DAYS = 30, MAX_TRIES = 5;
const SIZES = ['1 to 50 employees', '51 to 250 employees', '251 to 1,000 employees', '1,001 to 5,000 employees', 'More than 5,000 employees'];
const FREE = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|aol|icloud|me|mac|proton|protonmail|pm|gmx|yandex|mail|zoho|qq|163|126|tutanota|fastmail|hey)\.[a-z.]{2,}$/i;
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
const CONSENT = 'tour-2026-12';

function route(name, methods, path, handler) {
  app.http(name, {
    methods, route: path, authLevel: 'anonymous',
    handler: async (req, ctx) => {
      if (!cfg.ready && name !== 'health' && name !== 'report-tick') return json(503, { ok: false, error: 'not_configured' });
      if (req.method !== 'GET' && !fromSite(req)) return json(403, { ok: false });
      cfg.noteRequest(req);
      try { return await handler(req, ctx); } catch (e) { ctx.error(name, e && (e.stack || e.message || e)); return json(500, { ok: false }); }
    },
  });
}

const sessionOf = (req) => { const o = T.verify(readCookie(req)); return o && o.vid ? o : null; };
const visitorView = (v) => ({ name: v.name, email: v.email, company: v.company, title: v.title });

async function sendLimited(req, vid) {
  return (await store.hit('ip:' + T.ipKey(clientIp(req)), 15 * 60e3, 10)) && (await store.hit('em:' + vid, 15 * 60e3, 3));
}

async function issueCode(v) {
  const code = T.newCode(), requestId = v.rowKey + '.' + T.randomId();
  await store.upsert('requests', { partitionKey: v.rowKey, rowKey: requestId.split('.')[1], codeHash: T.codeHash(requestId, code), expiresAt: Date.now() + CODE_MS, resendAt: Date.now() + RESEND_MS, tries: 0 }, 'Replace');
  const m = report.codeEmail(v, code);
  await mail.send({ to: v.email, subject: m.subject, html: m.html, text: m.text, replyTo: cfg.reportTo });
  return { ok: true, requestId, sentTo: v.email, channel: 'email', expiresIn: CODE_MS / 1000, resendIn: RESEND_MS / 1000 };
}

function splitRequest(requestId) {
  const s = String(requestId || ''), i = s.indexOf('.');
  return i > 0 ? { vid: s.slice(0, i), rk: s.slice(i + 1), id: s } : null;
}

// ------------------------------------------------------------------ status
route('health', ['GET'], 'health', async () => json(200, { ok: true, ready: cfg.ready, missing: cfg.missing }));

// ------------------------------------------------------------------ 1 · details → send code
route('start', ['POST'], 'start', async (req) => {
  const b = await readJson(req);
  const v = {
    name: str(b.name, 120), title: str(b.title, 120), company: str(b.company, 160),
    size: SIZES.includes(b.size) ? b.size : '', email: str(b.email, 160).toLowerCase(), mobile: str(b.mobile, 32),
  };
  const fields = {};
  if (v.name.length < 2) fields.name = 'Enter your full name';
  if (v.title.length < 2) fields.title = 'Enter your job title';
  if (v.company.length < 2) fields.company = "Enter your company's name";
  if (!EMAIL.test(v.email)) fields.email = 'Enter a business email, like name@company.com';
  else if (!cfg.allowFreeEmail && FREE.test(v.email.split('@')[1])) fields.email = 'Please use your work email, not a personal one';
  const digits = v.mobile.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15 || /[^\d+\s()-]/.test(v.mobile)) fields.mobile = 'Enter a mobile number with the country code';
  if (b.consent !== true) fields.consent = 'Please accept to continue.';
  if (Object.keys(fields).length) return json(400, { ok: false, fields });

  const vid = T.visitorId(v.email);
  // bot trap: a hidden field people never fill, and a form filled faster than a person could
  if (str(b.website, 200) || !(Number(b.ft) >= 2500)) return json(200, { ok: true, requestId: vid + '.' + T.randomId(), sentTo: v.email, channel: 'email', expiresIn: 600, resendIn: 30 });
  if (!(await sendLimited(req, vid))) return json(429, { ok: false, error: 'rate_limited' });

  const now = Date.now();
  const old = await store.get('visitors', 'v', vid);
  const rec = {
    partitionKey: 'v', rowKey: vid, ...v, consentAt: now, consentText: CONSENT,
    requestedAt: now, createdAt: (old && old.createdAt) || now, fromPage: str(b.from, 120) || (old && old.fromPage) || '',
  };
  await store.upsert('visitors', rec);
  const full = { ...(old || {}), ...rec };
  const res = await issueCode(full);
  if (!old || !old.notifiedAt || now - old.notifiedAt > 12 * 3600e3) {
    const m = report.requestNotice(full, { from: rec.fromPage });
    await mail.send({ to: cfg.reportTo, subject: m.subject, html: m.html, text: m.text, replyTo: v.email });
    await store.upsert('visitors', { partitionKey: 'v', rowKey: vid, notifiedAt: now });
  }
  return json(200, res);
});

// ------------------------------------------------------------------ returning visitor
route('returning', ['POST'], 'returning', async (req) => {
  const b = await readJson(req);
  const email = str(b.contact, 160).toLowerCase();
  if (!EMAIL.test(email)) return json(400, { ok: false, fields: { contact: 'Enter the business email you registered with' } });
  const vid = T.visitorId(email);
  if (!(await sendLimited(req, vid))) return json(429, { ok: false, error: 'rate_limited' });
  const v = await store.get('visitors', 'v', vid);
  // same answer whether or not the address is registered
  if (!v) return json(200, { ok: true, requestId: vid + '.' + T.randomId(), sentTo: email, channel: 'email', expiresIn: 600, resendIn: 30 });
  return json(200, await issueCode(v));
});

// ------------------------------------------------------------------ resend
route('resend', ['POST'], 'resend', async (req) => {
  const b = await readJson(req), r = splitRequest(b.requestId);
  if (!r) return json(400, { ok: false });
  const q = await store.get('requests', r.vid, r.rk), v = await store.get('visitors', 'v', r.vid);
  if (!q || !v) return json(410, { ok: false, error: 'expired' });
  if (q.resendAt > Date.now()) return json(429, { ok: false, error: 'too_soon' });
  if (!(await sendLimited(req, r.vid))) return json(429, { ok: false, error: 'rate_limited' });
  await store.remove('requests', r.vid, r.rk);
  return json(200, await issueCode(v));
});

// ------------------------------------------------------------------ 2 · verify → unlock
route('verify', ['POST'], 'verify', async (req) => {
  const b = await readJson(req), r = splitRequest(b.requestId), code = String(b.code || '').replace(/\D/g, '');
  if (!r || code.length !== 6) return json(400, { ok: false, error: 'wrong_code', attemptsLeft: MAX_TRIES });
  if (!(await store.hit('vf:' + T.ipKey(clientIp(req)), 15 * 60e3, 30))) return json(429, { ok: false, error: 'rate_limited' });
  const q = await store.get('requests', r.vid, r.rk);
  if (!q || q.expiresAt < Date.now()) return json(410, { ok: false, error: 'expired' });
  if (q.tries >= MAX_TRIES) return json(400, { ok: false, error: 'locked', attemptsLeft: 0 });
  if (!T.sameHash(q.codeHash, T.codeHash(r.id, code))) {
    const tries = (q.tries || 0) + 1;
    await store.upsert('requests', { partitionKey: r.vid, rowKey: r.rk, tries });
    return json(400, { ok: false, error: tries >= MAX_TRIES ? 'locked' : 'wrong_code', attemptsLeft: Math.max(0, MAX_TRIES - tries) });
  }
  await store.remove('requests', r.vid, r.rk);
  const now = Date.now();
  const v = await store.get('visitors', 'v', r.vid);
  if (!v) return json(410, { ok: false, error: 'expired' });
  await store.upsert('visitors', { partitionKey: 'v', rowKey: r.vid, verifiedAt: (v && v.verifiedAt) || now, lastVerifiedAt: now, lastSeen: now });
  await store.addEvents(r.vid, [{ ts: now, t: 'verified' }]);
  const exp = now + SESSION_DAYS * 864e5;
  return json(200, {
    ok: true, name: v.name, contact: v.email, channel: 'email', until: new Date(exp).toISOString(),
    tour: await media.tour(), visitor: visitorView(v),
  }, { cookies: [sessionCookie(T.sign({ vid: r.vid, exp }), SESSION_DAYS * 86400)] });
});

// ------------------------------------------------------------------ session (each page load)
route('session', ['GET'], 'session', async (req) => {
  const s = sessionOf(req);
  if (!s) return json(200, { ok: false });
  const v = await store.get('visitors', 'v', s.vid);
  if (!v || !v.verifiedAt) return json(200, { ok: false });
  return json(200, { ok: true, name: v.name, contact: v.email, channel: 'email', until: new Date(s.exp).toISOString(), tour: await media.tour(), visitor: visitorView(v) });
});

// ------------------------------------------------------------------ 3 · explore: activity
const KINDS = new Set(['visit', 'area', 'enlarge', 'dwell', 'video', 'shot', 'leave']);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(n) || 0)));

route('track', ['POST'], 'track', async (req) => {
  const s = sessionOf(req);
  if (!s) return json(401, { ok: false });
  if (!(await store.hit('tr:' + s.vid, 3600e3, 400))) return json(429, { ok: false });
  const b = await readJson(req, 40000), now = Date.now(), visit = str(b.v, 24).replace(/[^\w-]/g, '');
  const evs = [];
  let newVisit = false;
  for (const x of (Array.isArray(b.e) ? b.e : []).slice(0, 80)) {
    if (!x || !KINDS.has(x.t)) continue;
    const e = { ts: now - clamp(x.ago, 0, 15 * 60e3), t: x.t };
    if (visit) e.v = visit;
    if (x.a && I.AREAS[x.a]) e.a = x.a;
    if (x.t === 'dwell') { e.ms = clamp(x.ms, 0, 120e3); if (!e.ms || !e.a) continue; if (x.z) e.z = 1; }
    if (x.t === 'video') { e.p = clamp(x.p, 0, 100); e.sec = clamp(x.sec, 0, 7200); }
    if (x.t === 'shot') { if (!I.SHOT[x.k]) continue; e.k = x.k; }
    if (x.t === 'visit') { e.pg = str(x.pg, 80); e.dv = ['desktop', 'tablet', 'phone'].includes(x.dv) ? x.dv : ''; e.br = str(x.br, 30); newVisit = true; }
    evs.push(e);
  }
  await store.addEvents(s.vid, evs);
  const v = await store.get('visitors', 'v', s.vid);
  if (v) await store.upsert('visitors', { partitionKey: 'v', rowKey: s.vid, lastSeen: now, ...(newVisit ? { visits: (v.visits || 0) + 1 } : {}) });
  return json(200, { ok: true, saved: evs.length });
});

// ------------------------------------------------------------------ Book a Demo
route('demo', ['POST'], 'demo', async (req) => {
  const b = await readJson(req);
  const d = { name: str(b.name, 120), email: str(b.email, 160).toLowerCase(), organization: str(b.organization, 160), title: str(b.title, 120), area: str(b.area, 120), date: str(b.date, 40), message: str(b.message, 2000) };
  if (d.name.length < 2 || !EMAIL.test(d.email)) return json(400, { ok: false });
  if (!(await store.hit('dm:' + T.ipKey(clientIp(req)), 3600e3, 6))) return json(429, { ok: false });
  const now = Date.now();
  await store.upsert('demos', { partitionKey: 'd', rowKey: store.timeKey(now), ts: now, ...d }, 'Replace');
  const s = sessionOf(req);
  const vid = (s && s.vid) || T.visitorId(d.email);
  const v = await store.get('visitors', 'v', vid);
  let sum = null;
  if (v) {
    await store.upsert('visitors', { partitionKey: 'v', rowKey: vid, demoAt: now, demoArea: d.area, demoDate: d.date, demoMessage: d.message });
    await store.addEvents(vid, [{ ts: now, t: 'demo' }]);
    sum = I.summarize((await store.eventsOf(vid)).map((e) => ({ ...e, ts: Number(e.ts) })));
    v.demoAt = now;
  }
  const m = report.demoNotice(d, v, sum);
  await mail.send({ to: cfg.reportTo, subject: m.subject, html: m.html, text: m.text, replyTo: d.email });
  return json(200, { ok: true });
});

// ------------------------------------------------------------------ the private report
const admin = (req) => T.isAdmin(req.headers.get('x-oiws-key') || '');

route('visitors', ['GET'], 'visitors', async (req) => {
  if (!admin(req)) return json(401, { ok: false, error: 'link_expired' });
  const days = [0, 7, 30, 90].includes(Number(req.query.get('days'))) ? Number(req.query.get('days')) : 30;
  return json(200, { ok: true, ...(await report.list(days)) });
});

route('visitor', ['GET'], 'visitors/{id}', async (req) => {
  if (!admin(req)) return json(401, { ok: false, error: 'link_expired' });
  const d = await report.detail(String(req.params.id || '').replace(/[^a-f0-9]/g, '').slice(0, 24));
  return d ? json(200, { ok: true, visitor: d }) : json(404, { ok: false });
});

route('report-send', ['POST'], 'report/send', async (req) => {
  if (!admin(req)) return json(401, { ok: false, error: 'link_expired' });
  const n = await report.sendWeekly(Date.now() - 7 * 864e5, Date.now());
  return json(200, { ok: true, visitors: n });
});

route('report-link', ['POST'], 'report/link', async () => {
  if (!(await store.hit('lk', 3600e3, 3))) return json(429, { ok: false });
  const m = report.linkEmail();
  await mail.send({ to: cfg.reportTo, subject: m.subject, html: m.html, text: m.text });
  return json(200, { ok: true });
});

// called every Monday by the "Weekly visitor report" GitHub workflow; sends last week's report once
route('report-tick', ['POST'], 'report/tick', async () => {
  if (!cfg.ready) return json(200, { ok: false, sent: false, reason: 'The service is not configured yet' });
  const now = Date.now(), wk = I.weekStart(now);
  if (now < wk + 9 * 3600e3) return json(200, { ok: true, sent: false, reason: 'Waiting for Monday 09:00 Dubai time' });
  const key = 'report-' + wk;
  if (await store.get('meta', 'meta', key)) return json(200, { ok: true, sent: false, reason: 'Already sent' });
  await store.upsert('meta', { partitionKey: 'meta', rowKey: key, at: now }, 'Replace');
  const n = await report.sendWeekly(wk - 7 * 864e5, wk);
  return json(200, { ok: true, sent: true, visitors: n });
});
