'use strict';
// Local test server: serves the built website (docs/) and the service under /api, like Azure Static Web Apps.
// Usage: STORAGE_CONNECTION=UseDevelopmentStorage=true SESSION_SECRET=... MAIL_OUTBOX=dev/outbox node dev/server.js [port]
const http = require('http');
const fs = require('fs');
const path = require('path');
const fn = require('@azure/functions');

const routes = [];
fn.app.http = (name, opt) => routes.push({ name, ...opt });
require('../src/index.js');

const ROOT = path.join(__dirname, '..', '..', 'docs');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };

function match(r, method, p) {
  if (!r.methods.includes(method)) return null;
  const a = r.route.split('/'), b = p.split('/');
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (/^\{\w+\}$/.test(a[i])) params[a[i].slice(1, -1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    const p = url.pathname.slice(5);
    let hit = null, params = null;
    for (const r of routes) { params = match(r, req.method, p); if (params) { hit = r; break; } }
    if (!hit) { res.writeHead(404); res.end(); return; }
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks).toString('utf8');
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
    headers.set('x-forwarded-for', '127.0.0.1');
    const request = { method: req.method, url: url.href, headers, query: url.searchParams, params, text: async () => body, json: async () => JSON.parse(body) };
    const ctx = { log: console.log, error: console.error, warn: console.warn };
    const out = await hit.handler(request, ctx);
    const h = { 'Content-Type': 'application/json', ...(out.headers || {}) };
    if (out.cookies) h['Set-Cookie'] = out.cookies.map((c) => `${c.name}=${encodeURIComponent(c.value)}; Path=${c.path}; Max-Age=${c.maxAge}; SameSite=${c.sameSite}${c.httpOnly ? '; HttpOnly' : ''}${c.secure ? '; Secure' : ''}`);
    res.writeHead(out.status || 200, h);
    res.end(out.jsonBody !== undefined ? JSON.stringify(out.jsonBody) : (out.body || ''));
    return;
  }
  let file = path.join(ROOT, decodeURIComponent(url.pathname));
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/html' }); res.end(fs.readFileSync(path.join(ROOT, '404.html'))); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  if (file.endsWith('.html')) {
    // local only: let the page load test media from the storage emulator (plain http)
    res.end(fs.readFileSync(file, 'utf8').replace(/img-src 'self' data: https:/g, "img-src 'self' data: https: http://127.0.0.1:10000").replace(/media-src 'self' https:/g, "media-src 'self' https: http://127.0.0.1:10000"));
    return;
  }
  fs.createReadStream(file).pipe(res);
}).listen(Number(process.argv[2] || 8790), () => console.log('dev server on', process.argv[2] || 8790, 'routes:', routes.map((r) => r.route).join(' ')));
