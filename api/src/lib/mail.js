'use strict';
const fs = require('fs');
const path = require('path');
const Mustache = require('mustache');
const cfg = require('./config');

let client = null;
const cache = {};

function render(name, view) {
  if (!cache[name]) cache[name] = fs.readFileSync(path.join(__dirname, '..', 'emails', name + '.html'), 'utf8');
  return Mustache.render(cache[name], { siteUrl: cfg.siteUrl, privacyUrl: cfg.siteUrl + '/privacy.html', contactEmail: cfg.reportTo, recipient: cfg.reportTo, ...view });
}

async function send({ to, subject, html, text, replyTo }) {
  if (cfg.outbox) {
    fs.mkdirSync(cfg.outbox, { recursive: true });
    const file = path.join(cfg.outbox, Date.now() + '-' + String(to).replace(/[^a-z0-9.@_-]/gi, '_') + '.json');
    fs.writeFileSync(file, JSON.stringify({ to, subject, replyTo: replyTo || null, text, html }, null, 1));
    return 'outbox';
  }
  if (!client) {
    const { EmailClient } = require('@azure/communication-email');
    client = new EmailClient(cfg.acs);
  }
  const message = {
    senderAddress: cfg.mailFrom,
    content: { subject, html, plainText: text },
    recipients: { to: [{ address: to }] },
  };
  if (replyTo) message.replyTo = [{ address: replyTo }];
  // the email service has accepted the message once beginSend returns; delivery carries on without us
  const poller = await client.beginSend(message);
  return (poller.getOperationState() || {}).id || 'sent';
}

module.exports = { render, send };
