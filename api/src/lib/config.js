'use strict';
// Settings come from the Static Web App's environment variables (Azure portal > the app > Settings > Environment variables).
// Nothing secret lives in the repository. See README > Product tour service.

const crypto = require('crypto');
const env = (k, d = '') => String(process.env[k] || d).trim();
const SWA = 'https://yellow-sea-00aec530f.3.azurestaticapps.net';

const cfg = {
  storage: env('STORAGE_CONNECTION'),          // Azure Storage connection string (tables + the private "tour" container)
  acs: env('ACS_EMAIL_CONNECTION'),            // Azure Communication Services connection string
  mailFrom: env('MAIL_FROM'),                  // sender address from the Email Communication Service domain
  reportTo: env('REPORT_TO', 'hazem.hassan@oneiws.com'),
  secret: env('SESSION_SECRET'),               // optional: 32+ random characters; signs cookies and report links (see below)
  container: env('TOUR_CONTAINER', 'tour'),
  siteUrlSet: !!env('SITE_URL'),
  siteUrl: env('SITE_URL', SWA).replace(/\/+$/, ''), // used in email links; without SITE_URL, the address the site was reached on
  allowFreeEmail: /^(1|true|yes)$/i.test(env('ALLOW_FREE_EMAIL')),
  origins: env('SITE_ORIGINS', 'https://www.oneiws.com,https://oneiws.com,' + SWA)
    .split(',').map((s) => s.trim()).filter(Boolean),
  outbox: env('MAIL_OUTBOX'),                  // local testing only: write emails to this folder instead of sending them
  tz: 'Asia/Dubai',
};

// Without SESSION_SECRET, the signing key is derived from the storage connection string, so setup needs
// one setting fewer. Rotating the storage key then signs visitors out and expires report links (harmless).
if (!cfg.secret && cfg.storage) cfg.secret = crypto.createHmac('sha256', 'oneiws-tour-session-v1').update(cfg.storage).digest('base64url');

cfg.missing = [
  !cfg.storage && 'STORAGE_CONNECTION',
  !(cfg.secret && cfg.secret.length >= 32) && 'SESSION_SECRET (32+ characters)',
  !cfg.outbox && !cfg.acs && 'ACS_EMAIL_CONNECTION',
  !cfg.outbox && !cfg.mailFrom && 'MAIL_FROM',
].filter(Boolean);
cfg.ready = cfg.missing.length === 0;

// email links follow the address the site was reached on (until SITE_URL is set for the custom domain)
cfg.noteRequest = (req) => {
  if (cfg.siteUrlSet || !req || !req.headers) return;
  let o = '';
  try { o = new URL(req.headers.get('x-ms-original-url') || '').origin; } catch (_) { o = ''; }
  if (!o) { const h = req.headers.get('x-forwarded-host'); if (h) o = 'https://' + h.split(',')[0].trim(); }
  if (o && cfg.origins.includes(o)) cfg.siteUrl = o;
};

module.exports = cfg;
