'use strict';
// Builds the visitors page data, the weekly report email and the notification emails.
const cfg = require('./config');
const store = require('./store');
const mail = require('./mail');
const I = require('./insight');
const { adminToken } = require('./tokens');

const pageLink = (vid) => cfg.siteUrl + '/visitors/#k=' + adminToken() + (vid ? '&v=' + vid : '');
const first = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const telOf = (m) => String(m || '').replace(/[^\d+]/g, '');
const shotText = (shots) => {
  if (!shots.length) return '';
  const by = {};
  shots.forEach((s) => { const k = I.SHOT[s.k] || 'Other'; by[k] = (by[k] || 0) + 1; });
  return Object.keys(by).map((k) => (by[k] > 1 ? by[k] + '× ' : '') + k.toLowerCase()).join(', ');
};

async function loadAll() {
  const visitors = await store.list('visitors', store.odata`PartitionKey eq ${'v'}`);
  const out = [];
  for (const v of visitors) {
    const ev = (await store.eventsOf(v.rowKey)).map((e) => ({ ...e, ts: Number(e.ts) }));
    out.push({ v, ev });
  }
  return out;
}

function row(v, s) {
  const r = I.interest(v, s);
  return {
    id: v.rowKey, name: v.name, title: v.title, company: v.company, size: v.size || '', email: v.email, mobile: v.mobile || '',
    status: v.verifiedAt ? 'Verified' : 'Code sent', verified: !!v.verifiedAt,
    requested: I.dayTime(v.requestedAt || v.createdAt), lastSeen: I.dayTime(v.lastSeen || v.requestedAt), lastSeenTs: v.lastSeen || v.requestedAt || 0,
    visits: v.visits || 0, visitsInPeriod: s.visits.length, active: I.dur(s.totalMs), activeMs: s.totalMs,
    areas: s.areas.length, video: s.video, shots: s.shots.length, shotText: shotText(s.shots),
    demo: v.demoAt ? I.day(v.demoAt) : '', interest: v.verifiedAt ? r.level : '', why: v.verifiedAt ? r.why : 'Has not entered the code yet',
  };
}

const ORDER = { High: 0, Medium: 1, Low: 2, '': 3 };

async function list(days) {
  const from = days ? Date.now() - days * 864e5 : 0;
  const all = await loadAll();
  const rows = all
    .map(({ v, ev }) => ({ v, s: I.summarize(ev, from) }))
    .filter(({ v, s }) => !from || s.visits.length || (v.requestedAt || 0) >= from || (v.demoAt || 0) >= from)
    .map(({ v, s }) => row(v, s))
    .sort((a, b) => ORDER[a.interest] - ORDER[b.interest] || b.lastSeenTs - a.lastSeenTs);
  const verified = rows.filter((r) => r.verified);
  return {
    generatedAt: I.dayTime(Date.now()), days: days || 0,
    totals: {
      visitors: verified.length,
      waiting: rows.length - verified.length,
      high: verified.filter((r) => r.interest === 'High').length,
      demos: rows.filter((r) => r.demo).length,
      shots: rows.reduce((n, r) => n + r.shots, 0),
    },
    rows,
  };
}

function stepText(x) {
  const a = I.AREAS[x.a] || '';
  switch (x.t) {
    case 'visit': return 'Opened the tour' + (x.pg ? ' on ' + x.pg : '');
    case 'area': return 'Opened ' + a;
    case 'enlarge': return 'Enlarged the ' + a + ' screen';
    case 'video': return x.p >= 100 ? 'Watched the demo video to the end' : x.p ? 'Watched ' + x.p + '% of the demo video' : 'Started the demo video';
    case 'shot': return (I.SHOT[x.k] || 'Possible screenshot') + (a ? ' while viewing ' + a : '');
    case 'demo': return 'Asked for a demo';
    case 'verified': return 'Entered the code; the tour unlocked';
    case 'leave': return 'Left the tour';
    default: return '';
  }
}

async function detail(vid) {
  const v = await store.get('visitors', 'v', vid);
  if (!v) return null;
  const ev = (await store.eventsOf(vid)).map((e) => ({ ...e, ts: Number(e.ts) }));
  const s = I.summarize(ev);
  const r = row(v, s);
  return {
    ...r,
    consent: v.consentAt ? 'Agreed ' + I.dayTime(v.consentAt) : '',
    registered: I.dayTime(v.createdAt), verifiedOn: v.verifiedAt ? I.dayTime(v.verifiedAt) : '',
    firstSeen: I.dayTime(s.first), videoSec: s.videoSec,
    demoDetail: v.demoAt ? { on: I.dayTime(v.demoAt), area: v.demoArea || '', date: v.demoDate || '', message: v.demoMessage || '' } : null,
    areaRows: s.areas.map((a) => ({ title: a.title, time: I.dur(a.ms), ms: a.ms, enlarged: a.enlarged, enlargedTime: a.zms ? I.dur(a.zms) : '' })),
    shotsList: s.shots.map((x) => ({ when: I.dayTime(x.ts), what: I.SHOT[x.k] || 'Possible screenshot', area: I.AREAS[x.a] || '' })),
    visitsList: s.visits.concat(s.loose.length ? [{ start: s.loose[0].ts, end: s.loose[s.loose.length - 1].ts, ms: 0, dv: '', br: '', steps: s.loose, outside: true }] : [])
      .sort((a, b) => b.start - a.start).map((vv) => ({ outside: !!vv.outside,
      start: I.dayTime(vv.start), length: I.dur(vv.end - vv.start), active: I.dur(vv.ms), device: [vv.dv, vv.br].filter(Boolean).join(' · '),
      steps: vv.steps.map((x) => ({ at: I.clock(x.ts), text: stepText(x) })).filter((x) => x.text),
    })),
  };
}

// ------------------------------------------------------------------ weekly report email
function periodLabel(from, to) {
  const f = (ts, o) => new Intl.DateTimeFormat('en-GB', { timeZone: cfg.tz, ...o }).format(new Date(ts));
  const end = to - 1;
  const sameYear = f(from, { year: 'numeric' }) === f(end, { year: 'numeric' });
  return f(from, sameYear ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' }) + ' – ' + f(end, { day: 'numeric', month: 'long', year: 'numeric' });
}

async function weekly(from, to) {
  const all = await loadAll();
  const act = [];
  let verifiedNew = 0, unverified = 0, demos = 0;
  for (const { v, ev } of all) {
    if (v.verifiedAt >= from && v.verifiedAt < to) verifiedNew++;
    if (!v.verifiedAt && v.requestedAt >= from && v.requestedAt < to) unverified++;
    if (v.demoAt >= from && v.demoAt < to) demos++;
    if (!v.verifiedAt) continue;
    const s = I.summarize(ev, from, to);
    if (!s.visits.length && !(v.demoAt >= from && v.demoAt < to)) continue;
    const before = ev.some((e) => e.t === 'visit' && e.ts < from);
    act.push({ v, s, r: I.interest(v, s), back: before || s.visits.length > 1 });
  }
  act.sort((a, b) => ORDER[a.r.level] - ORDER[b.r.level] || b.s.totalMs - a.s.totalMs);
  const tone = (l) => I.TONE[l] || I.TONE.Low;

  const highlights = act.filter((x) => x.r.level === 'High').slice(0, 5).map(({ v, s, r }) => ({
    name: v.name, first: first(v.name), title: v.title, company: v.company, size: v.size || 'Company size not given',
    email: v.email, mobile: v.mobile, mobileTel: telOf(v.mobile),
    interest: r.level, interestFg: tone(r.level).fg, interestBg: tone(r.level).bg, why: r.why,
    visits: String(s.visits.length), visitsNote: (v.visits || 0) > s.visits.length ? (v.visits + ' in total') : 'this week',
    time: I.dur(s.totalMs), timeNote: 'active viewing',
    video: s.video ? s.video + '%' : 'Not started', videoPct: s.video, videoRest: 100 - s.video,
    firstSeen: I.dayTime(s.first), lastSeen: I.dayTime(s.last),
    areas: s.areas.map((a) => ({ name: a.title, time: I.dur(a.ms) })), areasCount: s.areas.length + ' of 8 areas',
    topScreens: s.areas.filter((a) => a.enlarged).map((a) => a.title + (a.enlarged > 1 ? ' (' + a.enlarged + '×)' : '')).join(', ') || 'none enlarged',
    shots: shotText(s.shots),
    demo: v.demoAt ? 'Demo requested · ' + I.day(v.demoAt) : 'No demo request yet',
    demoFg: v.demoAt ? '#0B6B47' : '#546370', demoBg: v.demoAt ? '#DDF4E8' : '#EEF2F5',
    profileUrl: pageLink(v.rowKey),
  }));

  const rows = act.map(({ v, s, r }) => ({
    name: v.name, role: [v.title, v.company].filter(Boolean).join(' · '), last: I.day(s.last || v.demoAt),
    explored: s.areas.length + (s.areas.length === 1 ? ' area' : ' areas') + ' · ' + I.dur(s.totalMs) + ' · video ' + (s.video ? s.video + '%' : 'not started'),
    shots: shotText(s.shots), interest: r.level, interestFg: tone(r.level).fg, interestBg: tone(r.level).bg, demo: !!v.demoAt,
  }));

  const counts = {};
  act.forEach(({ s }) => s.areas.forEach((a) => { counts[a.id] = (counts[a.id] || 0) + 1; }));
  const max = Math.max(1, ...Object.values(counts));
  const areas = Object.keys(I.AREAS).filter((id) => counts[id]).sort((a, b) => counts[b] - counts[a])
    .map((id) => { const pct = Math.round((counts[id] / max) * 100); return { name: I.AREAS[id], opens: String(counts[id]), pct, rest: 100 - pct }; });
  const started = act.filter((x) => x.s.video > 0).length, finished = act.filter((x) => x.s.video >= 100).length;
  const high = highlights.length;
  const period = periodLabel(from, to);

  const view = {
    subject: 'Product tour visitors · ' + period + ' · ' + high + ' high interest',
    preheader: act.length + ' registered visitor' + (act.length === 1 ? '' : 's') + ' explored the tour' + (demos ? ', ' + demos + ' asked for a demo' : '') + '.',
    cadence: 'Weekly report', period, sentAt: I.longDate(Date.now()) + ' · ' + I.clock(Date.now()) + ' Dubai time',
    reportUrl: pageLink(),
    totals: [
      { value: String(verifiedNew), label: 'New verified visitors' },
      { value: String(act.filter((x) => x.back).length), label: 'Came back' },
      { value: String(demos), label: 'Asked for a demo' },
      { value: String(high), label: 'High interest' },
    ],
    unverified: unverified ? unverified + (unverified === 1 ? ' person' : ' people') + " asked for a code but didn't confirm it. They aren't included below." : '',
    highlights,
    visitors: rows.slice(0, 12),
    moreVisitors: rows.length > 12 ? '+ ' + (rows.length - 12) + ' more in the full report' : '',
    areas,
    video: act.length ? started + ' of ' + act.length + ' visitors started the demo video; ' + finished + ' watched it to the end.' : '',
  };
  const text = [
    'Product tour visitors · ' + period, '',
    view.totals.map((t) => t.label + ': ' + t.value).join(' · '), view.unverified, '',
    ...act.map(({ v, s, r }) => '- ' + v.name + ' (' + [v.title, v.company].filter(Boolean).join(', ') + '): ' + r.level + ' interest. ' + r.why + '. ' + I.dur(s.totalMs) + ' active.' + (s.shots.length ? ' Possible screenshots: ' + shotText(s.shots) + '.' : '')),
    '', 'Full report: ' + view.reportUrl,
  ].join('\n');
  return { view, text, count: act.length };
}

async function sendWeekly(from, to) {
  const { view, text, count } = await weekly(from, to);
  await mail.send({ to: cfg.reportTo, subject: view.subject, html: mail.render('report', view), text });
  return count;
}

// ------------------------------------------------------------------ notification emails
function requestNotice(v, ctx) {
  const name = v.name, f = first(name);
  const before = !!v.verifiedAt;
  const view = {
    subject: 'Tour request: ' + name + ', ' + v.company,
    preheader: v.title + ' · code sent to ' + v.email,
    kind: 'Product tour',
    chip: before ? 'Returning visitor · new code sent' : 'Code sent · waiting for confirmation',
    chipFg: before ? '#0B6B47' : '#8A5A00', chipBg: before ? '#DDF4E8' : '#FFF1D2',
    heading: name + ' asked for the product tour',
    sub: v.title + ' · ' + v.company,
    when: I.longDate(Date.now()) + ' · ' + I.clock(Date.now()) + ' Dubai time',
    rows: [
      { k: 'Business email', v: v.email, href: 'mailto:' + v.email, badge: before ? 'Verified before' : 'Not confirmed yet', badgeFg: before ? '#0B6B47' : '#546370', badgeBg: before ? '#DDF4E8' : '#EEF2F5' },
      { k: 'Mobile', v: v.mobile, href: 'tel:' + telOf(v.mobile) },
      { k: 'Job title', v: v.title },
      { k: 'Company', v: v.company, extra: v.size || 'Company size not given' },
      { k: 'Visit', v: before ? 'Returning · ' + (v.visits || 0) + ' visit' + (v.visits === 1 ? '' : 's') + ' so far' : 'First request' },
      { k: 'Started from', v: ctx.from || 'The website' },
      { k: 'Consent', v: 'Agreed to access, activity record and contact · ' + I.dayTime(v.consentAt) },
    ],
    actions: [
      { label: 'Email ' + f, href: 'mailto:' + v.email + '?subject=' + encodeURIComponent('Your OneIWS product tour'), primary: true },
      { label: 'Call', href: 'tel:' + telOf(v.mobile) },
      { label: 'Full report', href: pageLink(v.rowKey) },
    ],
    note: 'When ' + f + ' enters the code, the tour unlocks automatically and what they explore is recorded for your report. Codes expire after 10 minutes.',
    footer: 'You get this email each time someone asks for the product tour.',
  };
  const text = [view.heading, view.sub, view.when, '', ...view.rows.map((r) => r.k + ': ' + r.v + (r.extra ? ' (' + r.extra + ')' : '')), '', view.note, '', 'Full report: ' + pageLink(v.rowKey)].join('\n');
  return { subject: view.subject, html: mail.render('notify', view), text };
}

function demoNotice(d, v, s) {
  const r = v && s ? I.interest(v, s) : null;
  const rows = [
    { k: 'Business email', v: d.email, href: 'mailto:' + d.email, badge: v && v.verifiedAt ? 'Verified' : '', badgeFg: '#0B6B47', badgeBg: '#DDF4E8' },
    { k: 'Job title', v: d.title || '—' },
    { k: 'Organization', v: d.organization || '—' },
    { k: 'Interested in', v: d.area || '—' },
    { k: 'Preferred date', v: d.date || '—' },
  ];
  if (d.message) rows.push({ k: 'Message', v: d.message });
  if (r) rows.push({ k: 'Tour activity', v: r.level + ' interest', extra: r.why + ' · ' + I.dur(s.totalMs) + ' active' });
  const actions = [{ label: 'Email ' + first(d.name), href: 'mailto:' + d.email + '?subject=' + encodeURIComponent('Your OneIWS demo'), primary: true }];
  if (v && v.mobile) actions.push({ label: 'Call', href: 'tel:' + telOf(v.mobile) });
  if (v) actions.push({ label: 'Full timeline', href: pageLink(v.rowKey) });
  const view = {
    subject: 'Demo request: ' + d.name + (d.organization ? ', ' + d.organization : ''),
    preheader: (d.title || '') + (d.area ? ' · interested in ' + d.area : ''),
    kind: 'Book a Demo', chip: 'New demo request', chipFg: '#0B6B47', chipBg: '#DDF4E8',
    heading: d.name + ' asked for a demo', sub: [d.title, d.organization].filter(Boolean).join(' · '),
    when: I.longDate(Date.now()) + ' · ' + I.clock(Date.now()) + ' Dubai time',
    rows, actions, note: v ? '' : "This person hasn't registered for the product tour with this email.",
    footer: 'You get this email for each Book a Demo request.',
  };
  const text = [view.heading, view.sub, view.when, '', ...rows.map((x) => x.k + ': ' + x.v + (x.extra ? ' (' + x.extra + ')' : ''))].join('\n');
  return { subject: view.subject, html: mail.render('notify', view), text };
}

function codeEmail(v, code) {
  const view = { subject: code.slice(0, 3) + ' ' + code.slice(3) + ' is your OneIWS access code', preheader: 'Enter it on the OneIWS website to unlock the product tour. It expires in 10 minutes.',
    first: first(v.name), code: code.slice(0, 3) + ' ' + code.slice(3), expires: '10 minutes', email: v.email };
  const text = 'Hi ' + view.first + ',\n\nYour OneIWS access code is ' + view.code + '. It expires in 10 minutes.\n\nDidn\'t ask for a code? You can ignore this email. Nothing is unlocked without it.\n\nOneIWS · ' + cfg.siteUrl;
  return { subject: view.subject, html: mail.render('code', view), text };
}

function linkEmail() {
  const url = pageLink();
  const view = {
    subject: 'Your link to the product tour visitors report', preheader: 'Opens the private visitors page for 14 days.', kind: 'Product tour',
    chip: 'Private link', chipFg: '#087F79', chipBg: '#EAF7F5', heading: 'Your visitors report link', sub: 'Opens the private visitors page for 14 days.',
    when: I.longDate(Date.now()) + ' · ' + I.clock(Date.now()) + ' Dubai time',
    rows: [{ k: 'Valid until', v: I.longDate(Date.now() + 14 * 864e5) }], actions: [{ label: 'Open the visitors report', href: url, primary: true }],
    note: "Anyone with this link can see the report until it expires, so please don't forward it.", footer: 'You asked for a new link on the visitors page.',
  };
  return { subject: view.subject, html: mail.render('notify', view), text: 'Open the visitors report (valid 14 days): ' + url };
}

module.exports = { list, detail, weekly, sendWeekly, requestNotice, demoNotice, codeEmail, linkEmail, pageLink, first };
