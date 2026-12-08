'use strict';
// Product screens and the demo video live in a private blob container (default "tour") and reach the
// browser only as short-lived read-only links, after verification.
//
// Files, by convention (any of .webp/.png/.jpg):
//   pp, fin, wf, ops, meet, rep, nav        the screen shown in the tour      e.g. pp.webp
//   pp-full, fin-full, ...                   optional larger copy for enlarging e.g. pp-full.webp
//   video.mp4, video-poster.webp, video.vtt  demo video, optional poster and captions
//   transcript.pdf or transcript.html        optional transcript
//   walkthroughs.json                        the animated walkthroughs of the seven areas (website design V9);
//                                            when present the website draws the areas from it, otherwise it
//                                            shows the screens above
//   tour.json                                optional overrides: { "screens": { "pp": { "file", "full", "alt", "caption", "ring": [l,t,w,h] } }, "video": { ... } }
const { BlobServiceClient, BlobSASPermissions } = require('@azure/storage-blob');
const cfg = require('./config');
const { AREAS } = require('./areas');

let svc = null, corsOk = false, cache = { at: 0, m: null };
const service = () => (svc || (svc = BlobServiceClient.fromConnectionString(cfg.storage)));

async function ensureCors() {
  if (corsOk) return;
  try {
    const want = cfg.origins.join(',');
    const props = await service().getProperties();
    if (!(props.cors || []).some((r) => r.allowedOrigins === want)) {
      await service().setProperties({ cors: [{ allowedOrigins: want, allowedMethods: 'GET,HEAD', allowedHeaders: '*', exposedHeaders: '*', maxAgeInSeconds: 3600 }] });
    }
    corsOk = true;
  } catch (_) { /* the video still plays without captions if this fails; try again next time */ }
}

async function manifest() {
  if (cache.m && Date.now() - cache.at < 10 * 60e3) return cache.m;
  const c = service().getContainerClient(cfg.container);
  await c.createIfNotExists(); // private: no public access level
  const names = new Set();
  for await (const b of c.listBlobsFlat()) names.add(b.name);
  let custom = {};
  if (names.has('tour.json')) {
    try { custom = JSON.parse((await c.getBlobClient('tour.json').downloadToBuffer()).toString('utf8')) || {}; } catch (_) { custom = {}; }
  }
  cache = { at: Date.now(), m: { names, custom } };
  return cache.m;
}

async function tour() {
  await ensureCors();
  const m = await manifest();
  const c = service().getContainerClient(cfg.container);
  const expiresOn = new Date(Date.now() + 3 * 3600e3);
  const link = (n) => c.getBlobClient(n).generateSasUrl({ permissions: BlobSASPermissions.parse('r'), expiresOn });
  const pick = (...opts) => opts.find((n) => n && m.names.has(n)) || null;
  const img = (base) => pick(base + '.webp', base + '.png', base + '.jpg', base + '.jpeg');

  const screens = {};
  for (const id of Object.keys(AREAS)) {
    if (id === 'cc') continue; // the Command Center is public and served by the website itself
    const o = (m.custom.screens || {})[id] || {};
    const src = pick(o.file) || img(id);
    if (!src) continue;
    const full = pick(o.full) || img(id + '-full') || src;
    screens[id] = {
      src: await link(src), full: await link(full),
      alt: o.alt || AREAS[id] + ', sample data',
      caption: o.caption || 'Sample data. Select the screen to enlarge it.',
    };
    if (Array.isArray(o.ring) && o.ring.length === 4) screens[id].ring = o.ring.map(Number);
  }

  let video = null;
  const v = m.custom.video || {};
  const vf = pick(v.file, 'video.mp4');
  if (vf) {
    video = { src: await link(vf), type: 'video/mp4' };
    const poster = pick(v.poster) || img('video-poster');
    const captions = pick(v.captions, 'video.vtt');
    const transcript = pick(v.transcript, 'transcript.pdf', 'transcript.html');
    if (poster) video.poster = await link(poster);
    if (captions) video.captions = await link(captions);
    if (transcript) video.transcript = await link(transcript);
  }
  const walk = pick(m.custom.walkthroughs, 'walkthroughs.json');
  const out = { screens, video };
  if (walk) out.walkthroughs = await link(walk);
  return out;
}

module.exports = { tour };
