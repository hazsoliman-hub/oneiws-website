/* OneIWS · private product tour visitors page. Opens from the link in the report emails (valid 14 days). */
(function () {
  'use strict';
  var d = document, app = d.getElementById('app'), tools = d.getElementById('tools');
  var KEY = '', days = 30, current = '', rows = [];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (_) { /* private mode */ } },
  };

  // the link carries the key in the #fragment, so it never reaches server logs
  var h = new URLSearchParams(location.hash.slice(1));
  if (h.get('k')) { KEY = h.get('k'); store.set('oiws_admin', KEY); } else KEY = store.get('oiws_admin');
  current = h.get('v') || '';
  if (location.hash) history.replaceState(null, '', location.pathname);

  function api(path, opt) {
    opt = opt || {};
    opt.headers = { 'Accept': 'application/json', 'x-oiws-key': KEY };
    return fetch('/api/' + path, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; });
    });
  }

  function gate(title, text) {
    tools.hidden = true;
    app.innerHTML = '<div class="card gate"><h1>' + esc(title) + '</h1><p>' + esc(text) + '</p>'
      + '<button type="button" class="btn primary" id="new-link">Email me a new link</button><span class="msg" id="link-msg" role="status"></span></div>';
    d.getElementById('new-link').addEventListener('click', function () {
      var b = this, m = d.getElementById('link-msg');
      b.disabled = true;
      fetch('/api/report/link', { method: 'POST' }).then(function (r) {
        m.textContent = r.ok ? 'Sent. Open the link in the email on this device.' : r.status === 429 ? 'A link was sent recently. Please check your inbox.' : "Couldn't send a link. Please try again later.";
      }).catch(function () { m.textContent = "Couldn't send a link. Please try again later."; b.disabled = false; });
    });
  }

  function load() {
    if (!KEY) { gate('This page is private', 'Open it from the link in your visitor report or notification email.'); return; }
    api('visitors?days=' + days).then(function (j) {
      if (j.status === 401) { gate('Your link has expired', 'Links in the emails open this page for 14 days.'); return; }
      if (!j.ok) { app.innerHTML = '<div class="card empty">The report could not be loaded. Please try again.</div>'; return; }
      rows = j.rows || [];
      tools.hidden = false;
      render(j);
      if (current && rows.some(function (r) { return r.id === current; })) open(current);
      else if (rows.length) open(rows[0].id);
    }).catch(function () { app.innerHTML = '<div class="card empty">The report could not be loaded. Please check your connection.</div>'; });
  }

  function render(j) {
    var t = j.totals || {}, label = days ? 'last ' + days + ' days' : 'all time';
    var tiles = [[t.visitors, 'Verified visitors'], [t.waiting, "Asked, didn't confirm"], [t.high, 'High interest'], [t.demos, 'Asked for a demo'], [t.shots, 'Possible screenshots']];
    app.innerHTML = '<h1>Who is exploring OneIWS</h1><div class="sub">' + esc(label) + ' · updated ' + esc(j.generatedAt) + ' Dubai time</div>'
      + '<div class="tiles">' + tiles.map(function (x) { return '<div class="tile"><b>' + esc(x[0] || 0) + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>'
      + '<div class="grid"><div class="card list">' + table() + '</div><div class="card detail" id="detail"><div class="empty">Select a visitor to see everything they did.</div></div></div>'
      + '<div class="note"><b>How interest is rated.</b> High: asked for a demo, or came back and either opened 5 or more areas or watched at least half the video. Medium: opened 3 or more areas or watched a quarter of the video. Low: everyone else. '
      + '<b>Viewing time</b> counts only while the tour is open and on screen, and pauses after 2 minutes without activity. '
      + '<b>Possible screenshots</b> are the screenshot keys, printing, copying or right-clicking a screen on a computer; phone screenshots and some snipping tools can\'t be detected.</div>';
    Array.prototype.forEach.call(app.querySelectorAll('tbody tr'), function (tr) {
      tr.addEventListener('click', function () { open(tr.getAttribute('data-id')); });
      tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(tr.getAttribute('data-id')); } });
    });
  }

  function table() {
    if (!rows.length) return '<div class="empty">No visitors in this period yet.</div>';
    return '<table><thead><tr><th>Visitor</th><th>Interest</th><th class="hide-sm">Explored</th><th class="hide-sm">Last seen</th></tr></thead><tbody>'
      + rows.map(function (r) {
        var pill = r.verified ? '<span class="pill ' + esc(r.interest) + '">' + esc(r.interest) + '</span>' : '<span class="pill wait">Code sent</span>';
        var explored = !r.verified ? '<span class="mt">Not unlocked yet</span>' : !r.areas && !r.video ? '<span class="mt">Nothing explored yet</span>'
          : esc(r.areas + (r.areas === 1 ? ' area · ' : ' areas · ') + r.active + ' · video ' + (r.video ? r.video + '%' : 'not started'));
        return '<tr tabindex="0" data-id="' + esc(r.id) + '" aria-selected="' + (r.id === current) + '"><td><div class="nm">' + esc(r.name) + (r.demo ? ' <span class="pill High">Demo</span>' : '') + '</div><div class="mt">' + esc([r.title, r.company].filter(Boolean).join(' · ')) + '</div></td>'
          + '<td>' + pill + '</td><td class="hide-sm">' + explored + (r.shots ? '<div class="shots">' + esc(r.shotText) + '</div>' : '') + '</td><td class="hide-sm mt">' + esc(r.lastSeen) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  function open(id) {
    current = id;
    Array.prototype.forEach.call(app.querySelectorAll('tbody tr'), function (tr) { tr.setAttribute('aria-selected', String(tr.getAttribute('data-id') === id)); });
    var box = d.getElementById('detail');
    box.innerHTML = '<div class="empty">Loading…</div>';
    api('visitors/' + encodeURIComponent(id)).then(function (j) {
      if (j.status === 401) { gate('Your link has expired', 'Links in the emails open this page for 14 days.'); return; }
      if (!j.ok) { box.innerHTML = '<div class="empty">This visitor could not be loaded.</div>'; return; }
      box.innerHTML = detail(j.visitor);
      if (window.matchMedia('(max-width: 980px)').matches) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function detail(v) {
    var tel = String(v.mobile || '').replace(/[^\d+]/g, ''), max = Math.max.apply(null, [1].concat(v.areaRows.map(function (a) { return a.ms; })));
    var s = '<h2>' + esc(v.name) + '</h2><div class="sub">' + esc([v.title, v.company, v.size].filter(Boolean).join(' · ')) + '</div>'
      + (v.verified ? '<div class="why"><span class="pill ' + esc(v.interest) + '">' + esc(v.interest) + ' interest</span> &nbsp;' + esc(v.why) + '</div>' : '<div class="why">Asked for a code but has not entered it yet.</div>')
      + '<div class="actions"><a class="btn primary" href="mailto:' + esc(v.email) + '?subject=' + encodeURIComponent('Your OneIWS product tour') + '">Email ' + esc(String(v.name).split(' ')[0]) + '</a>'
      + (tel ? '<a class="btn" href="tel:' + esc(tel) + '">Call</a>' : '') + '</div>'
      + '<div class="nums"><div><b>' + esc(v.visits) + '</b><span>Visits</span></div><div><b>' + esc(v.active) + '</b><span>Active viewing</span></div><div><b>' + esc(v.areas) + ' of 8</b><span>Areas opened</span></div><div><b>' + (v.video ? esc(v.video) + '%' : '—') + '</b><span>Demo video</span></div></div>'
      + '<dl class="kv"><dt>Business email</dt><dd><a href="mailto:' + esc(v.email) + '">' + esc(v.email) + '</a></dd><dt>Mobile</dt><dd>' + (tel ? '<a href="tel:' + esc(tel) + '">' + esc(v.mobile) + '</a>' : '—') + '</dd>'
      + '<dt>Asked for access</dt><dd>' + esc(v.requested) + '</dd><dt>Code entered</dt><dd>' + esc(v.verifiedOn || 'Not yet') + '</dd><dt>Last seen</dt><dd>' + esc(v.lastSeen) + '</dd>'
      + '<dt>Consent</dt><dd>' + esc(v.consent || '—') + '</dd>'
      + (v.demoDetail ? '<dt>Demo request</dt><dd>' + esc(v.demoDetail.on) + (v.demoDetail.area ? ' · ' + esc(v.demoDetail.area) : '') + (v.demoDetail.date ? ' · prefers ' + esc(v.demoDetail.date) : '') + (v.demoDetail.message ? '<br><span class="mt">' + esc(v.demoDetail.message) + '</span>' : '') + '</dd>' : '<dt>Demo request</dt><dd>None yet</dd>')
      + '</dl>';
    s += '<h3>Areas and screens</h3>' + (v.areaRows.length
      ? '<table><thead><tr><th>Area</th><th>Time</th><th></th><th>Enlarged</th></tr></thead><tbody>' + v.areaRows.map(function (a) {
          return '<tr><td>' + esc(a.title) + '</td><td>' + esc(a.time) + '</td><td style="width:30%"><div class="bar"><i style="width:' + Math.round(a.ms / max * 100) + '%"></i></div></td><td>' + (a.enlarged ? esc(a.enlarged + '× · ' + (a.enlargedTime || 'under 1 s')) : '—') + '</td></tr>';
        }).join('') + '</tbody></table>'
      : '<div class="mt">Nothing explored yet.</div>');
    s += '<h3>Possible screenshots</h3>' + (v.shotsList.length
      ? '<ul class="steps">' + v.shotsList.map(function (x) { return '<li class="shot"><time>' + esc(x.when.split(', ').pop()) + '</time><span>' + esc(x.what + (x.area ? ' · ' + x.area : '') + ' · ' + x.when) + '</span></li>'; }).join('') + '</ul>'
      : '<div class="mt">None detected.</div>');
    s += '<h3>Visits</h3>' + (v.visitsList.length ? v.visitsList.map(function (x) {
      return '<div class="visit"><header>' + esc(x.outside ? 'Outside a tour visit' : x.start) + '<span>' + esc(x.outside ? '' : [x.length + ' open', x.active + ' active', x.device].filter(Boolean).join(' · ')) + '</span></header>'
        + '<ul class="steps">' + x.steps.map(function (st) { return '<li' + (/screenshot|Print|Copied|Right-clicked|Dragged|snipping/i.test(st.text) ? ' class="shot"' : '') + '><time>' + esc(st.at) + '</time><span>' + esc(st.text) + '</span></li>'; }).join('') + '</ul></div>';
    }).join('') : '<div class="mt">No visits yet.</div>');
    return s;
  }

  Array.prototype.forEach.call(d.querySelectorAll('[data-days]'), function (b) {
    b.addEventListener('click', function () {
      days = Number(b.getAttribute('data-days'));
      Array.prototype.forEach.call(d.querySelectorAll('[data-days]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      load();
    });
  });
  d.getElementById('send-report').addEventListener('click', function () {
    var b = this; b.disabled = true; b.textContent = 'Sending…';
    api('report/send', { method: 'POST' }).then(function (j) {
      b.textContent = j.ok ? 'Sent to your inbox' : j.status === 401 ? 'Link expired' : "Couldn't send";
      setTimeout(function () { b.disabled = false; b.textContent = "Email me this week's report"; }, 4000);
    });
  });
  load();
})();
