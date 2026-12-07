'use strict';
// Settings come from the Static Web App's environment variables (Azure portal > the app > Settings > Environment variables).
// Nothing secret lives in the repository. See README > Product tour service.

const env = (k, d = '') => String(process.env[k] || d).trim();

const cfg = {
  storage: env('STORAGE_CONNECTION'),          // Azure Storage connection string (tables + the private "tour" container)
  acs: env('ACS_EMAIL_CONNECTION'),            // Azure Communication Services connection string
  mailFrom: env('MAIL_FROM'),                  // sender address from the Email Communication Service domain
  reportTo: env('REPORT_TO', 'hazem.hassan@oneiws.com'),
  secret: env('SESSION_SECRET'),               // 32+ random characters; signs cookies and report links. Do not change once live.
  container: env('TOUR_CONTAINER', 'tour'),
  siteUrl: env('SITE_URL', 'https://www.oneiws.com').replace(/\/+$/, ''),
  allowFreeEmail: /^(1|true|yes)$/i.test(env('ALLOW_FREE_EMAIL')),
  origins: env('SITE_ORIGINS', 'https://www.oneiws.com,https://oneiws.com,https://yellow-sea-00aec530f.3.azurestaticapps.net')
    .split(',').map((s) => s.trim()).filter(Boolean),
  outbox: env('MAIL_OUTBOX'),                  // local testing only: write emails to this folder instead of sending them
  tz: 'Asia/Dubai',
};

cfg.missing = [
  !cfg.storage && 'STORAGE_CONNECTION',
  !(cfg.secret && cfg.secret.length >= 32) && 'SESSION_SECRET (32+ characters)',
  !cfg.outbox && !cfg.acs && 'ACS_EMAIL_CONNECTION',
  !cfg.outbox && !cfg.mailFrom && 'MAIL_FROM',
].filter(Boolean);
cfg.ready = cfg.missing.length === 0;

module.exports = cfg;
