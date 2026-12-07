'use strict';
// Turns raw tour events into what the report shows.
const cfg = require('./config');
const { AREAS } = require('./areas');

const SHOT = {
  printscreen: 'Print Screen key',
  'mac-shortcut': 'Mac screenshot shortcut',
  'win-snip': 'Windows snipping shortcut',
  print: 'Printed the page',
  copy: 'Copied from the page',
  contextmenu: 'Right-clicked a screen',
  drag: 'Dragged a screen image',
};

function summarize(events, from = 0, to = Infinity) {
  const ev = events.filter((x) => x.ts >= from && x.ts < to).sort((a, b) => a.ts - b.ts);
  const visits = new Map(), area = {}, shots = [];
  let video = 0, videoSec = 0;
  const orphans = [];
  for (const x of ev) {
    if (!x.v) { if (x.t !== 'dwell') orphans.push(x); continue; }
    const key = x.v;
    const vv = visits.get(key) || { id: key, start: x.ts, end: x.ts, ms: 0, dv: '', br: '', pg: '', steps: [] };
    vv.end = Math.max(vv.end, x.ts);
    if (x.t === 'visit') { vv.dv = x.dv || vv.dv; vv.br = x.br || vv.br; vv.pg = x.pg || vv.pg; }
    visits.set(key, vv);
    const A = x.a && AREAS[x.a] ? (area[x.a] = area[x.a] || { ms: 0, zms: 0, enlarged: 0, opened: 0 }) : null;
    if (x.t === 'dwell' && A) {
      const ms = Math.max(0, x.ms || 0);
      A.ms += ms; vv.ms += ms;
      if (x.z) A.zms += ms;
    }
    if (x.t === 'area' && A) A.opened++;
    if (x.t === 'enlarge' && A) A.enlarged++;
    if (x.t === 'video') { video = Math.max(video, x.p || 0); videoSec = Math.max(videoSec, x.sec || 0); }
    if (x.t === 'shot') shots.push({ ts: x.ts, k: x.k, a: x.a || '' });
    if (x.t !== 'dwell') vv.steps.push(x);
  }
  const areas = Object.keys(area)
    .map((id) => ({ id, title: AREAS[id], ...area[id] }))
    .filter((a) => a.ms >= 3000 || a.enlarged || a.opened)
    .sort((a, b) => b.ms - a.ms);
  const list = [...visits.values()];
  // events recorded by the service itself (code entered, demo asked) join the visit nearest in time
  orphans.forEach((x) => {
    let best = null;
    list.forEach((vv) => { if (!best || Math.abs(vv.start - x.ts) < Math.abs(best.start - x.ts)) best = vv; });
    if (best && Math.abs(best.start - x.ts) < 6 * 3600e3) { best.steps.push(x); best.steps.sort((p, q) => p.ts - q.ts); } else orphans.loose = (orphans.loose || []).concat(x);
  });
  return {
    visits: list, loose: orphans.loose || [],
    areas, video, videoSec, shots,
    totalMs: areas.reduce((s, a) => s + a.ms, 0),
    first: ev.length ? ev[0].ts : null,
    last: ev.length ? ev[ev.length - 1].ts : null,
  };
}

// Interest: High = asked for a demo, or came back and either opened 5+ areas or watched half the video.
//           Medium = opened 3+ areas or watched a quarter of the video. Low = everyone else.
function interest(visitor, s) {
  const back = Math.max(0, (visitor.visits || 0) - 1), n = s.areas.length, why = [];
  if (visitor.demoAt) why.push('Asked for a demo');
  if (back > 0) why.push('came back ' + (back === 1 ? 'once' : back === 2 ? 'twice' : back + ' times'));
  if (n) why.push('opened ' + n + ' of 8 areas');
  if (s.video >= 100) why.push('watched the whole video'); else if (s.video > 0) why.push('watched ' + s.video + '% of the video');
  let level = 'Low';
  if (visitor.demoAt || (back > 0 && (n >= 5 || s.video >= 50))) level = 'High';
  else if (n >= 3 || s.video >= 25) level = 'Medium';
  const text = why.join(' · ');
  return { level, why: text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Registered, nothing explored yet' };
}

const TONE = {
  High: { fg: '#0B6B47', bg: '#DDF4E8' },
  Medium: { fg: '#8A5A00', bg: '#FFF1D2' },
  Low: { fg: '#546370', bg: '#EEF2F5' },
};

function dur(ms) {
  const s = Math.round((ms || 0) / 1000);
  if (s < 60) return s + ' s';
  const m = Math.round(s / 60);
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
}
const fmt = (ts, opt) => (ts ? new Intl.DateTimeFormat('en-GB', { timeZone: cfg.tz, ...opt }).format(new Date(ts)) : '');
const day = (ts) => fmt(ts, { weekday: 'short', day: 'numeric', month: 'short' });
const dayTime = (ts) => fmt(ts, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
const longDate = (ts) => fmt(ts, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const clock = (ts) => fmt(ts, { hour: '2-digit', minute: '2-digit', hour12: false });

// Monday 00:00 Dubai time of the week that contains `ts` (Dubai is UTC+4 all year)
function weekStart(ts) {
  const d = new Date(ts + 4 * 3600e3);
  const back = (d.getUTCDay() + 6) % 7;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back) - 4 * 3600e3;
}

module.exports = { summarize, interest, TONE, SHOT, dur, day, dayTime, longDate, clock, weekStart, AREAS };
