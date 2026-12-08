/* OneIWS · product tour (design V9).
   Draws each workspace area as a live screen and plays how One WS AI supports the decision:
   Ask, Analyse, Recommend, Decide. The Executive AI Command Center is public and lives in this file.
   The other seven areas are for verified visitors: their content arrives after verification as a
   short-lived link to walkthroughs.json in private storage (see api/src/lib/media.js). Until that file
   is uploaded, verified visitors see the screenshots from the same storage. */
(function () {
  'use strict';
  var O = window.OIWS; if (!O) return;
  var d = document, esc = O.esc, I = O.icon;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function on(el, ev, fn, o) { if (el) el.addEventListener(ev, fn, o || false); }

  /* ------------------------------------------------------------ the public area: Executive AI Command Center */
  var CC = {
    id: 'cc', addr: 'Executive AI Command Center', nav: 'cc', eye: 'Command Center', h: null,
    main: [
      { k: 'greet', date: 'Thursday, 3 December', hi: 'Good morning, <b>Sara.</b>', line: 'Your workspace is on track. Two approvals and one decision need you today.' },
      { k: 'ask' },
      { k: 'title', t: 'Five strategic views' },
      { k: 'views', items: [
        { t: 'Workspace Intelligence', ic: 'sparkles', v: '11', l: 'Open items needing review', s: 'This week · Target ≤ 6', viz: { bars: [3, 5, 4, 6, 8, 5, 7] } },
        { t: 'Portfolio &amp; Project Governance', ic: 'kanban', v: '14%', l: 'Milestones on schedule', s: 'Q4 to date · Target 85%', viz: { prog: 14, mark: 85 }, m: 2 },
        { t: 'Workforce &amp; Capacity', ic: 'users', v: '39%', l: 'Capacity utilisation', s: 'This month · Target 75–85%', viz: { gauge: 39, band: [75, 85] }, m: 3 },
        { t: 'Finance &amp; Commercial Control', ic: 'wallet', v: '37%', l: 'Funds secured', s: 'All requests · Target 100%', viz: { prog: 37, mark: 100, note: 'AED 21.4M secured · −63 pp' }, m: 1, wide: 1 },
        { t: 'Operational Excellence', ic: 'wrench', v: 'Coming soon', l: 'Service levels &amp; requests', s: 'In preparation', viz: { soon: 'Preview of the trend appears here once live' }, soon: 1 }
      ] }
    ],
    ai: {
      look: 'Command Center · today', q: 'What needs me today?', read: ['Finance', 'Projects', 'Workforce'],
      find: [
        { m: 1, t: 'Two approvals are waiting for you: <b>PR-3307</b>, cloud hosting, AED 420,000, and <b>CR-014</b>, AED 38,000.' },
        { m: 2, t: '<b>Service desk upgrade</b> is off track. Go-live on 5 Jan is at risk.' },
        { m: 3, t: '<b>Khalid R.</b> is at 120% in W51.' }
      ],
      rec: 'Start with <b>PR-3307</b>: UAT on 12 Dec depends on it. Then decide the new service desk test date.',
      btn: ['Start with PR-3307', 'Brief me at 14:00'],
      then: [['Open PR-3307 for your approval', 'Finance'], ['Draft the new test date for Jamal T.', 'Projects'], ['Brief you again at 14:00', 'Command Center']],
      foot: 'Acts for Sara A., within her permissions. Nothing changes until she approves.'
    }
  };
  var NAV = [['cc', 'layout-dashboard', 'Command Center'], ['my', 'house', 'My Workspace'], ['pp', 'kanban', 'Projects &amp; portfolios'], ['fin', 'wallet', 'Finance &amp; procurement'],
    ['ops', 'wrench', 'Operations &amp; IT'], ['wf', 'users', 'Workforce'], ['meet', 'message-square', 'WS Teams &amp; Planner']];
  var NAV_ICONS = {"layout-dashboard":"<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\"/>","house":"<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"/><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/>","kanban":"<path d=\"M6 5v11\"/><path d=\"M12 5v6\"/><path d=\"M18 5v14\"/>","wallet":"<path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\"/><path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\"/>","wrench":"<path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z\"/>","users":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>","message-square":"<path d=\"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z\"/>","sparkles":"<path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\"/><path d=\"M20 3v4\"/><path d=\"M22 5h-4\"/><path d=\"M4 17v2\"/><path d=\"M5 18H3\"/>","check":"<path d=\"M20 6 9 17l-5-5\"/>","circle-check":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>","plus":"<path d=\"M5 12h14\"/><path d=\"M12 5v14\"/>","lock":"<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>","send":"<path d=\"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z\"/><path d=\"m21.854 2.147-10.94 10.939\"/>","triangle-alert":"<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/><path d=\"M12 9v4\"/><path d=\"M12 17h.01\"/>","file-text":"<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\"/><path d=\"M14 2v4a2 2 0 0 0 2 2h4\"/><path d=\"M10 9H8\"/><path d=\"M16 13H8\"/><path d=\"M16 17H8\"/>","calendar-check":"<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/><path d=\"m9 16 2 2 4-4\"/>","presentation":"<path d=\"M2 3h20\"/><path d=\"M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3\"/><path d=\"m7 21 5-5 5 5\"/>","compass":"<path d=\"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z\"/><circle cx=\"12\" cy=\"12\" r=\"10\"/>","landmark":"<line x1=\"3\" x2=\"21\" y1=\"22\" y2=\"22\"/><line x1=\"6\" x2=\"6\" y1=\"18\" y2=\"11\"/><line x1=\"10\" x2=\"10\" y1=\"18\" y2=\"11\"/><line x1=\"14\" x2=\"14\" y1=\"18\" y2=\"11\"/><line x1=\"18\" x2=\"18\" y1=\"18\" y2=\"11\"/><polygon points=\"12 2 20 7 4 7\"/>","eye":"<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>","clock":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><polyline points=\"12 6 12 12 16 14\"/>"};
  function ic(name) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (NAV_ICONS[name] || NAV_ICONS.sparkles) + '</svg>'; }

  /* ------------------------------------------------------------ drawing */
  function mk(m) { return m ? ' data-m="' + m + '"' : ''; }
  function badge(m) { return m ? '<i class="ws-mk" aria-hidden="true">' + m + '</i>' : ''; }
  function cell(c) {
    if (c == null) return '';
    if (typeof c === 'string' || typeof c === 'number') return esc(c);
    if (Array.isArray(c)) return '<b>' + c[0] + '</b><small>' + (c[1] || '') + '</small>';
    if (c.pill) return '<span class="ws-pill ' + (c.tone || '') + '">' + c.pill + '</span>';
    if (c.bar != null) return '<span class="ws-bar ' + (c.tone || '') + '"><i style="--v:' + c.bar + '%"></i></span><b class="ws-num">' + c.bar + '%</b>';
    if (c.heat) return '<span class="ws-heat h' + (c.heat > 100 ? 3 : c.heat >= 90 ? 2 : c.heat >= 70 ? 1 : 0) + '">' + c.heat + '%</span>';
    if (c.t) return '<span class="' + (c.tone || '') + '">' + c.t + '</span>';
    return '';
  }
  function viz(v) {
    if (!v) return '';
    if (v.bars) { var mx = Math.max.apply(null, v.bars); return '<span class="ws-bars">' + v.bars.map(function (b, i) { return '<i style="--h:' + Math.round(b / mx * 100) + '%;--i:' + i + '"></i>'; }).join('') + '</span>' + (v.labels ? '<span class="ws-blbl">' + v.labels.map(function (l) { return '<i>' + l + '</i>'; }).join('') + '</span>' : ''); }
    if (v.prog != null) return '<span class="ws-prog"><i style="--v:' + v.prog + '%"></i>' + (v.mark ? '<em style="--m:' + v.mark + '%"></em>' : '') + '</span>' + (v.note ? '<small class="ws-vnote">' + v.note + '</small>' : '');
    if (v.gauge != null) { var a = v.gauge / 100 * 180, r = 34, x = 40 - r * Math.cos(a * Math.PI / 180), y = 40 - r * Math.sin(a * Math.PI / 180);
      return '<svg class="ws-gauge" viewBox="0 0 80 46" aria-hidden="true"><path class="g0" d="M6 40 A34 34 0 0 1 74 40"/><path class="g1" d="M6 40 A34 34 0 0 1 ' + x.toFixed(1) + ' ' + y.toFixed(1) + '"/></svg>' + (v.band ? '<small class="ws-vnote">Band ' + v.band[0] + '–' + v.band[1] + '%</small>' : ''); }
    if (v.donut) { var tot = v.donut.reduce(function (s, x) { return s + x; }, 0), acc = 0, cols = ['#2FCB7E', '#FFB547', '#E5484D'];
      return '<svg class="ws-donut" viewBox="0 0 42 42" aria-hidden="true">' + v.donut.map(function (x, i) { var seg = x / tot * 100, s = '<circle r="15.9" cx="21" cy="21" stroke="' + cols[i] + '" stroke-dasharray="' + seg.toFixed(1) + ' ' + (100 - seg).toFixed(1) + '" stroke-dashoffset="' + (25 - acc).toFixed(1) + '"/>'; acc += seg; return s; }).join('') + '</svg>'; }
    if (v.soon) return '<span class="ws-soon">' + v.soon + '</span>';
    return '';
  }
  function block(b) {
    var h = '';
    switch (b.k) {
      case 'greet': return '<div class="ws-greet"><span class="ws-orb" aria-hidden="true"></span><div><p class="ws-date">' + b.date + '</p><p class="ws-hi">' + b.hi + '</p><p class="ws-line">' + b.line + '</p></div></div>';
      case 'ask': return '<div class="ws-askbar" aria-hidden="true">' + ic('sparkles') + '<span>Ask One WS AI, or give it a task…</span><i>' + ic('send') + '</i></div>';
      case 'title': return '<p class="ws-title">' + b.t + '</p>';
      case 'p': return '<p class="ws-p">' + b.t + '</p>';
      case 'banner': return '<p class="ws-banner ' + (b.tone || '') + '">' + ic('triangle-alert') + '<span>' + b.t + '</span></p>';
      case 'views': return '<div class="ws-views">' + b.items.map(function (x) {
          return '<div class="ws-view' + (x.wide ? ' wide' : '') + (x.soon ? ' soon' : '') + '"' + mk(x.m) + '>' + badge(x.m) + '<p class="wv-t"><span class="wv-ic">' + ic(x.ic) + '</span>' + x.t + '</p><p class="wv-v">' + x.v + '</p><p class="wv-l">' + x.l + '</p><div class="wv-viz"><small>' + x.s + '</small>' + viz(x.viz) + '</div></div>';
        }).join('') + '</div>';
      case 'kpis': return '<div class="ws-kpis">' + b.items.map(function (x) {
          return '<div class="ws-kpi"' + mk(x.m) + '>' + badge(x.m) + '<p class="kp-l">' + x.l + '</p><div class="kp-row"><p class="kp-v ' + (x.tone || '') + '">' + x.v + '</p>' + viz(x.viz) + '</div>' + (x.s ? '<p class="kp-s ' + (x.stone || '') + '">' + x.s + '</p>' : '') + '</div>';
        }).join('') + '</div>';
      case 'table': return '<div class="ws-tbl"><table><thead><tr>' + b.cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + b.rows.map(function (r) {
          return '<tr' + mk(r.m) + '>' + r.c.map(function (c, i) { return '<td>' + (i === 0 ? badge(r.m) : '') + cell(c) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody>' + (b.foot ? '<tfoot><tr>' + b.foot.map(function (c) { return '<td>' + cell(c) + '</td>'; }).join('') + '</tr></tfoot>' : '') + '</table></div>';
      case 'stack': return '<div class="ws-stack">' + b.items.map(block).join('') + '</div>';
      case 'cols': return '<div class="ws-cols' + (b.items.length > 2 ? ' c3' : '') + '" style="--cols:' + (b.w || '1fr 1fr') + '">' + b.items.map(block).join('') + '</div>';
      case 'card': return '<div class="ws-card"' + mk(b.m) + '>' + badge(b.m) + (b.h ? '<div class="wc-h"><div><p class="wc-t">' + b.h + '</p>' + (b.sub ? '<p class="wc-s">' + b.sub + '</p>' : '') + '</div>' + (b.act ? '<span class="ws-btn">' + b.act + '</span>' : '') + '</div>' : '') + (b.body || []).map(block).join('') + '</div>';
      case 'list': return '<ul class="ws-list' + (b.cls ? ' ' + b.cls : '') + '">' + b.rows.map(function (r) {
          return '<li' + mk(r.m) + (r.on ? ' class="on"' : '') + '>' + badge(r.m) + (r.ic ? '<span class="wl-ic ' + (r.tone || '') + '">' + ic(r.ic) + '</span>' : '') + (r.ini ? '<span class="ws-av" style="--c:' + (r.c || '#0A7F93') + '">' + r.ini + '</span>' : '') + (r.time ? '<span class="wl-time">' + r.time + '</span>' : '')
            + '<span class="wl-t"><b>' + r.t + '</b>' + (r.s ? '<small>' + r.s + '</small>' : '') + '</span>'
            + (r.r ? '<span class="wl-r"><b>' + r.r + '</b>' + (r.rs ? '<small>' + r.rs + '</small>' : '') + '</span>' : '') + (r.n ? '<span class="wl-n">' + r.n + '</span>' : '')
            + (r.pill ? '<span class="ws-pill ' + (r.tone2 || '') + '">' + r.pill + '</span>' : '') + (r.act ? '<span class="ws-btn sm">' + r.act + '</span>' : '') + (r.ok ? '<span class="wl-ok">' + ic('circle-check') + '</span>' : '') + (r.add ? '<span class="wl-add">' + ic('plus') + '</span>' : '') + '</li>';
        }).join('') + '</ul>';
      case 'heat': return '<div class="ws-heatt"><table><thead><tr><th>' + (b.first || 'Person') + '</th>' + b.head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + b.rows.map(function (r) {
          return '<tr' + mk(r.m) + '><td>' + badge(r.m) + '<span class="ws-av" style="--c:' + (r.c || '#0A7F93') + '">' + r.ini + '</span><span class="wl-t"><b>' + r.n + '</b><small>' + r.r + '</small></span></td>' + r.v.map(function (v) { return '<td>' + cell({ heat: v }) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
      case 'match': return '<ul class="ws-list match">' + b.rows.map(function (r) {
          return '<li' + mk(r.m) + (r.on ? ' class="on"' : '') + '>' + badge(r.m) + '<span class="ws-av" style="--c:' + (r.c || '#0A7F93') + '">' + r.ini + '</span><span class="wl-t"><b>' + r.n + '</b><small>' + r.r + '</small><span class="ws-bar"><i style="--v:' + r.pct + '%"></i></span></span><span class="wl-pct">' + r.pct + '%</span></li>';
        }).join('') + '</ul>';
      case 'chat': return '<div class="ws-chat">' + b.msgs.map(function (x) {
          return '<div class="wc-msg' + (x.me ? ' me' : '') + '"' + mk(x.m) + '>' + badge(x.m) + '<span class="ws-av" style="--c:' + (x.c || '#0A7F93') + '">' + x.ini + '</span><div><p class="wc-who"><b>' + x.who + '</b> ' + x.time + '</p><p>' + x.t + '</p></div></div>';
        }).join('') + '<div class="wc-input" aria-hidden="true"><span>' + b.input + '</span><i>' + ic('send') + '</i></div></div>';
      case 'trail': return '<ol class="ws-trail">' + b.steps.map(function (s) { return '<li class="' + (s[2] || '') + '"><i></i><b>' + s[0] + '</b><small>' + s[1] + '</small></li>'; }).join('') + '</ol>';
      case 'sect': return '<div class="ws-sect"' + mk(b.m) + '>' + badge(b.m) + '<p class="wsx-h">' + b.h + '</p><ul>' + b.items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
      case 'prog': return '<div class="ws-progrow"><p><b>' + b.l + '</b><span>' + b.s + '</span></p><span class="ws-prog"><i style="--v:' + b.v + '%"></i>' + (b.mark ? '<em style="--m:' + b.mark + '%"></em>' : '') + '</span></div>';
      case 'miles': return '<ol class="ws-miles">' + b.items.map(function (x) { return '<li class="' + (x[2] ? 'done' : '') + '"><i>' + (x[2] ? ic('check') : '') + '</i><b>' + x[0] + '</b><small>' + x[1] + '</small></li>'; }).join('') + '</ol>';
      case 'src': return '<p class="ws-src">' + b.t + '</p>';
      case 'skel': return '<div class="ws-skel" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><b>' + (b.stamp || 'Preview') + '</b></div>';
      case 'toast': return '<p class="ws-toast"><i class="live"></i>' + b.t + '<small>' + b.s + '</small></p>';
      case 'tabs': return '<div class="ws-tabs">' + b.items.map(function (t) { return '<span' + (t[2] ? ' class="on"' : '') + '>' + t[0] + (t[1] != null ? '<i>' + t[1] + '</i>' : '') + '</span>'; }).join('') + '</div>';
    }
    return h;
  }
  function screen(s) {
    var a = s.ai, n = a.find.length;
    var side = '<aside class="ws-side" aria-hidden="true"><p class="ws-logo"><span class="ws-mark"></span>One<b>IWS</b></p><ul>' + NAV.map(function (x) { return '<li' + (x[0] === s.nav ? ' class="on"' : '') + '>' + ic(x[1]) + x[2] + '</li>'; }).join('') + '</ul></aside>';
    var main = '<div class="ws-main">' + (s.eye ? '<p class="ws-eye">' + s.eye + '</p>' : '') + (s.h ? '<p class="ws-h">' + s.h + '</p>' : '') + (s.sub ? '<p class="ws-sub">' + s.sub + '</p>' : '')
      + (s.tabs ? block({ k: 'tabs', items: s.tabs }) : '') + s.main.map(block).join('') + '</div>';
    var k = 0;
    var finds = a.find.map(function (f) {
      var num = f.dot ? '<i class="fd-dot"></i>' : '<i class="fd-n' + (f.tone === 'w' ? ' w' : '') + '">' + (++k) + '</i>';
      return '<li class="ws-fd" data-step="f"' + (f.m ? ' data-hit="' + f.m + '"' : '') + '>' + num + '<span>' + f.t + '</span></li>';
    }).join('');
    var ai = '<aside class="ws-ai"><div class="wa-head"><span class="av-ai" aria-hidden="true"></span><span class="who"><b>One WS AI</b><span>Work mode · acting for Sara A.</span></span><span class="ws-pill ok">Work</span></div>'
      + '<div class="wa-thread"><p class="wa-look">' + I.eye + '<span>Looking at: <b>' + a.look + '</b></span></p>'
      + '<p class="wa-q" data-step="q">' + a.q + '</p>'
      + '<div class="wa-card" data-step="card"><p class="wa-read">Read: ' + a.read.map(function (r) { return '<span class="ws-chip" data-step="chip">' + r + '</span>'; }).join('') + '</p>'
      + '<p class="wa-think" data-step="think" aria-hidden="true"><i></i><i></i><i></i><span>Reading the connected areas</span></p>'
      + '<ol class="wa-finds">' + finds + '</ol>'
      + '<div class="wa-rec" data-step="rec"><p class="wr-k">Recommendation</p><p>' + a.rec + '</p></div>'
      + '<p class="wa-btns" data-step="btns">' + a.btn.map(function (b, i) { return '<span class="ws-btn' + (i ? ' line' : '') + '"' + (i ? '' : ' data-go') + '>' + b + '</span>'; }).join('') + '</p></div>'
      + '<div class="wa-then" data-step="then"><p class="wt-h"><b>Then I will</b><span class="wt-st"><span class="w0">Waiting for your decision</span><span class="w1">Approved · on it</span></span></p><ol>'
      + a.then.map(function (t) { return '<li data-step="tick"><i>' + ic('check') + '</i><span>' + t[0] + '</span><em>' + t[1] + '</em></li>'; }).join('') + '</ol></div>'
      + '<p class="wa-foot">' + ic('lock') + '<span>' + a.foot + '</span></p></div>'
      + '<div class="wa-ask" aria-hidden="true"><span>Ask One WS AI, or give it a task…</span><i>' + ic('send') + '</i></div></aside>';
    return '<div class="ws" data-area="' + s.id + '" data-n="' + n + '" role="img" aria-label="' + esc(s.addr.replace(/&amp;/g, '&')) + ' with sample data. ' + esc(stripTags(a.q + ' ' + a.find.map(function (f) { return f.t; }).join(' ') + ' Recommendation: ' + a.rec)) + '">'
      + side + main + ai + '<span class="ws-cursor" aria-hidden="true"></span></div>';
  }
  function stripTags(s) { return String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'); }

  /* ------------------------------------------------------------ the walkthrough: Ask, Analyse, Recommend, Decide */
  function play(ws, capsEl, done) {
    var timers = [], n = +ws.getAttribute('data-n') || 0;
    function at(t, fn) { timers.push(setTimeout(fn, t * 1000)); }
    function add(el, c) { if (el) el.classList.add(c || 'on'); }
    function stop() { timers.forEach(clearTimeout); timers = []; }
    var cur = $('.ws-cursor', ws);
    if (O.reduce) { finish(); return stop; }
    var tF = 2.6, tR = tF + n * 1.0 + .2, tB = tR + .7, tC = tB + 1.4, tT = tC + .45, END = tT + 1.1 + .45 * 3 + .6;
    phase(0, 0, tF);
    at(.35, function () { add($('[data-step="q"]', ws)); });
    at(1.0, function () { add($('[data-step="card"]', ws)); });
    $$('[data-step="chip"]', ws).forEach(function (c, i) { at(1.2 + .22 * i, function () { add(c); }); });
    at(1.15, function () { add($('[data-step="think"]', ws)); });
    at(2.55, function () { $('[data-step="think"]', ws).classList.remove('on'); });
    at(tF, function () { phase(1, tF, tR); });
    $$('[data-step="f"]', ws).forEach(function (f, i) {
      at(tF + i, function () {
        add(f);
        var m = f.getAttribute('data-hit');
        $$('[data-m].hit', ws).forEach(function (x) { x.classList.remove('hit'); });
        if (m) $$('[data-m="' + m + '"]', ws).forEach(function (x) { add(x, 'hit'); add(x, 'seen'); });
      });
    });
    at(tR, function () { phase(2, tR, tC); add($('[data-step="rec"]', ws)); $$('[data-m].hit', ws).forEach(function (x) { x.classList.remove('hit'); }); });
    at(tB, function () { add($('[data-step="btns"]', ws)); });
    at(tC - 1.35, function () {   // the cursor appears, then travels to the first button
      var r = ws.getBoundingClientRect();
      cur.style.transition = 'none';
      cur.style.transform = 'translate(' + (r.width * .62) + 'px,' + (r.height * .92) + 'px)';
      void cur.offsetWidth; cur.style.transition = '';
      add(cur, 'on');
    });
    at(tC - 1.0, function () {
      var b = $('[data-go]', ws); if (!b) return;
      var r = ws.getBoundingClientRect(), br = b.getBoundingClientRect();
      if (!br.width) return;
      cur.style.transform = 'translate(' + (br.left - r.left + br.width * .6) + 'px,' + (br.top - r.top + br.height * .55) + 'px)';
    });
    at(tC, function () { phase(3, tC, END); add(cur, 'click'); add($('[data-go]', ws), 'go'); });
    at(tT, function () { add($('[data-step="then"]', ws)); var th = $('[data-step="then"]', ws); if (th && th.scrollIntoView && ws.closest('.lb-body')) th.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    at(tT + .8, function () { ws.classList.add('approved'); cur.classList.remove('on'); });
    $$('[data-step="tick"]', ws).forEach(function (t, i) { at(tT + 1.1 + .45 * i, function () { add(t, 'ok'); }); });
    at(END, function () { finish(); });
    function finish() {
      $$('[data-step]', ws).forEach(function (x) { if (x.getAttribute('data-step') !== 'think') x.classList.add(x.getAttribute('data-step') === 'tick' ? 'ok' : 'on'); });
      $$('[data-m]', ws).forEach(function (x) { x.classList.add('seen'); x.classList.remove('hit'); });
      ws.classList.add('played', 'approved');
      cur.classList.remove('on');
      phase(4);
      if (done) done();
    }
    function phase(k, t0, t1) {
      if (!capsEl) return;
      $$('li', capsEl).forEach(function (li, j) {
        var b = $('i b', li);
        li.classList.toggle('on', j === k); li.classList.toggle('done', j < k);
        b.style.transition = 'none'; b.style.width = j < k ? '100%' : '0%';
        if (j === k && t1) { b.offsetWidth; b.style.transition = 'width ' + (t1 - t0) + 's linear'; b.style.width = '100%'; }
      });
    }
    return stop;
  }

  /* ------------------------------------------------------------ the page */
  var tabs = $('#tour-tabs'), stage = $('#tour-stage');
  if (!tabs || !stage) return;
  var body = $('[data-screen]', stage), caps = $('.ex-caps', stage), addr = $('[data-address]', stage), replay = $('[data-replay]', stage), enlarge = $('[data-enlarge]', stage);
  var note = $('[data-locked-note]');
  var DATA = { cc: CC }, shots = {}, area = 'cc', stopFn = null, seen = false;
  var btns = $$('.ta', tabs);

  function render(id) {
    var s = DATA[id];
    if (stopFn) { stopFn(); stopFn = null; }
    if (s) {
      replay.hidden = false;
      if (seen) run(); else body.innerHTML = screen(s);
    } else if (shots[id]) {
      body.innerHTML = '<div class="ws ws-shot" data-area="' + id + '"><img src="' + esc(shots[id].src) + '" alt="' + esc(shots[id].alt || '') + '"></div>';
      replay.hidden = true; resetCaps();
    } else {
      body.innerHTML = '<div class="ws ws-wait"><p>' + (I.lock || '') + '<span>This area is being prepared. Please check back soon, or book a demo to see it live.</span></p></div>';
      replay.hidden = true; resetCaps();
    }
  }
  function resetCaps() { $$('li', caps).forEach(function (li) { li.classList.remove('on', 'done'); $('i b', li).style.width = '0'; }); }
  function run() { if (!DATA[area]) return; if (stopFn) stopFn(); body.innerHTML = screen(DATA[area]); stopFn = play($('.ws', body), caps); }
  function select(id, focus, fromUser) {
    var b = $('[data-area="' + id + '"]', tabs); if (!b) return;
    area = O.area = id;
    btns.forEach(function (x) { var act = x === b; x.setAttribute('aria-selected', String(act)); x.tabIndex = act ? 0 : -1; });
    stage.setAttribute('aria-labelledby', b.id);
    addr.innerHTML = $('.ta-t b', b).innerHTML;
    render(id);
    if (focus) b.focus();
    if (fromUser) { O.track('area', { a: id }); O.tick(); }
  }
  btns.forEach(function (b, i) {
    on(b, 'click', function () {
      var id = b.getAttribute('data-area');
      if (id !== 'cc' && !O.unlocked()) { O.openAccess('details', b); return; }
      select(id, false, true);
      if (window.matchMedia('(max-width: 1000px)').matches) stage.scrollIntoView({ behavior: O.reduce ? 'auto' : 'smooth', block: 'start' });
    });
    on(b, 'keydown', function (e) {
      var n = btns.length, t = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') t = (i + 1) % n; else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') t = (i - 1 + n) % n; else if (e.key === 'Home') t = 0; else if (e.key === 'End') t = n - 1;
      if (t === null) return;
      e.preventDefault(); btns[t].focus();
    });
  });
  on(replay, 'click', function () { run(); });
  on(enlarge, 'click', function () {
    var lb = $('#lightbox'), lbody = $('.lb-body', lb), s = DATA[area];
    $('#lb-title').innerHTML = $('.ta-t b', $('[data-area="' + area + '"]', tabs)).innerHTML + ' · sample data';
    $('[data-lb-note]', lb).textContent = s ? 'Watch One WS AI ask, analyse, recommend and wait for the decision.' : 'Scroll to see the whole screen.';
    if (s) { lbody.innerHTML = '<div class="lb-win">' + screen(s) + '</div>'; }
    else if (shots[area]) lbody.innerHTML = '<div class="lb-win"><img src="' + esc(shots[area].full || shots[area].src) + '" alt="' + esc(shots[area].alt || '') + '"></div>';
    else return;
    O.openDialog(lb, enlarge);
    O.lightboxArea(area);
    var ws = $('.ws', lbody); if (ws && s) setTimeout(function () { play(ws, null); }, 200);
  });

  // play when the screen first comes into view
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es, obs) { es.forEach(function (x) { if (x.isIntersecting && !seen) { seen = true; run(); obs.disconnect(); } }); }, { threshold: .35 }).observe(stage);
  } else { seen = true; }

  // verified visitors: the other seven areas
  O.onUnlock(function (j) {
    d.documentElement.classList.add('unlocked');
    btns.forEach(function (b) { b.removeAttribute('data-access'); });
    var t = j.tour || {};
    shots = t.screens || {};
    if (note) {
      note.classList.add('is-open');
      note.innerHTML = '<span class="tile t-teal">' + (I['shield-check'] || '') + '</span><span class="ut"><b>All eight areas are open for you until ' + esc(O.fmtUntil(j.until)) + '.</b><span>Select an area to watch One WS AI at work. Sample data only.</span></span>'
        + (t.video ? '<span class="ex-lk-btns"><button type="button" class="btn btn-teal" data-play-video>' + (I['circle-play'] || '') + 'Watch the demo video</button></span>' : '');
      var pv = $('[data-play-video]', note); if (pv) on(pv, 'click', function () { O.openVideo(pv); });
    }
    var want = (location.search.match(/[?&]area=(\w+)/) || [])[1];
    function after() { if (want && $('[data-area="' + want + '"]', tabs)) { select(want, false, false); want = null; } else if (area !== 'cc') render(area); }
    if (t.walkthroughs) {
      fetch(t.walkthroughs, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (w) { (w.areas || []).forEach(function (s) { if (s && s.id && s.id !== 'cc') DATA[s.id] = s; }); after(); })
        .catch(after);
    } else after();
  });
  O.onArea(function (id) { if (id && (id === 'cc' || O.unlocked())) select(id, false, true); });

  select('cc', false, false);
})();
