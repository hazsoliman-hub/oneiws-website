'use strict';
const crypto = require('crypto');
const cfg = require('./config');

const mac = (data) => crypto.createHmac('sha256', cfg.secret).update(data).digest('base64url');

function sign(obj) {
  const p = Buffer.from(JSON.stringify(obj)).toString('base64url');
  return p + '.' + mac(p);
}

function verify(tok) {
  if (!tok || typeof tok !== 'string' || tok.length > 2000) return null;
  const i = tok.indexOf('.');
  if (i < 1) return null;
  const p = tok.slice(0, i), s = tok.slice(i + 1), e = mac(p);
  if (s.length !== e.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(e))) return null;
  try {
    const o = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
    return o && o.exp && o.exp > Date.now() ? o : null;
  } catch (_) { return null; }
}

const codeHash = (requestId, code) => mac('code:' + requestId + ':' + code);
const sameHash = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const visitorId = (email) => crypto.createHmac('sha256', cfg.secret).update('v:' + String(email).toLowerCase()).digest('hex').slice(0, 24);
const ipKey = (ip) => crypto.createHmac('sha256', cfg.secret).update('ip:' + ip).digest('hex').slice(0, 20);
const newCode = () => String(crypto.randomInt(0, 1000000)).padStart(6, '0');
const randomId = (n = 9) => crypto.randomBytes(n).toString('base64url');

// links in report emails open the private visitors page for 14 days
const adminToken = (days = 14) => sign({ r: 'admin', exp: Date.now() + days * 864e5 });
const isAdmin = (tok) => { const o = verify(tok); return !!(o && o.r === 'admin'); };

module.exports = { sign, verify, codeHash, sameHash, visitorId, ipKey, newCode, randomId, adminToken, isAdmin };
