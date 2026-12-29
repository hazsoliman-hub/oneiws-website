/* OneIWS · www.oneiws.com · design V9
   Plain JavaScript, no dependencies. Settings live in config.js (window.ONEIWS).
   The product tour page adds tour.js, which draws the walkthroughs and talks to this file through window.OIWS. */
(function () {
  'use strict';

  var CFG = window.ONEIWS || {};
  var EMAIL = CFG.email || 'support@oneiws.com';
  var SALES = 'sales@oneiws.com';
  var API = CFG.accessApi ? String(CFG.accessApi).replace(/\/+$/, '') : '';
  var OTP = false;          // switches on once the verification service reports it is ready (see serviceReady)
  var DEMO_API = CFG.demoApi || '';
  var d = document, html = d.documentElement, body = d.body;

  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function on(el, ev, fn, opt) { if (el) el.addEventListener(ev, fn, opt || false); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, Math.max(0, ms)); }); }
  function mq(q) { return window.matchMedia ? window.matchMedia(q) : null; }
  var reduceQ = mq('(prefers-reduced-motion: reduce)');
  var reduce = !!(reduceQ && reduceQ.matches);
  function smooth() { return reduce ? 'auto' : 'smooth'; }
  function firstName(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  function focusEl(el) { if (!el) return; try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }

  var ICON = {};
  var iconTpl = d.getElementById('icons');
  if (iconTpl) $$('[data-i]', iconTpl.content || iconTpl).forEach(function (s) { ICON[s.getAttribute('data-i')] = s.innerHTML; });
  ICON.spinner = (ICON.loader || '').replace('class="i"', 'class="i spin"');

  /* the bridge to tour.js */
  var hooks = { unlock: [], area: [] };
  var OIWS = window.OIWS = {
    icon: ICON, esc: esc, reduce: reduce,
    unlocked: function () { return unlocked; },
    session: function () { return session; },
    area: 'cc',
    onUnlock: function (fn) { hooks.unlock.push(fn); if (unlocked) fn(session); },
    onArea: function (fn) { hooks.area.push(fn); },
    openAccess: function (mode, opener) { openAccess(mode, opener); },
    track: function (t, o) { track(t, o); },
    tick: function () { tickNow(); },
    openDialog: function (dlg, opener) { openDialog(dlg, opener); },
    lightboxArea: function (id) { if (TR) { TR.lb = id; track('enlarge', { a: id }); tickNow(); } }
  };

  /* ---------------------------------------------------------------- dialogs */
  function openDialog(dlg, opener) {
    if (!dlg) return;
    dlg._opener = opener || d.activeElement;
    if (!dlg.open) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
    body.classList.add('lock');
    if (dlg.id === 'menu') html.classList.add('menu-open');
  }
  function closeDialog(dlg, noReturn) {
    if (!dlg || !dlg.open) return;
    dlg._noReturn = !!noReturn;
    if (typeof dlg.close === 'function') dlg.close();
    else { dlg.removeAttribute('open'); dlg.dispatchEvent(new Event('close')); }
  }
  function focusHeading(scope) {
    var h = $('h2', scope);
    if (h) { h.setAttribute('tabindex', '-1'); setTimeout(function () { focusEl(h); }, 0); }
  }
  $$('dialog').forEach(function (dlg) {
    on(dlg, 'close', function () {
      if (!$$('dialog[open]').length) body.classList.remove('lock');
      if (dlg.id === 'menu') html.classList.remove('menu-open');
      var o = dlg._opener;
      if (!dlg._noReturn && o && d.contains(o) && o.offsetParent !== null) focusEl(o);
      dlg._noReturn = false;
      var v = $('video', dlg); if (v) v.pause();
      if (dlg.id === 'lightbox') { var b = $('.lb-body', dlg); if (b) b.innerHTML = ''; if (TR) { TR.lb = null; tickNow(); } }
    });
    on(dlg, 'click', function (e) {
      if (e.target === dlg && dlg.id !== 'access') { closeDialog(dlg); return; }
      var c = e.target.closest('[data-close]');
      if (c) closeDialog(dlg, !!c.getAttribute('href'));
    });
  });
  on(d, 'click', function (e) {
    var o = e.target.closest('[data-open]');
    if (!o) return;
    e.preventDefault();
    var id = o.getAttribute('data-open'), dlg = d.getElementById(id);
    var openNow = $$('dialog[open]').filter(function (x) { return x !== dlg; });
    openNow.forEach(function (x) { closeDialog(x, true); });
    openDialog(dlg, o);
  });

  /* ------------------------------------------------- menu drawer: sub-pages open under their section */
  $$('.dr-tog').forEach(function (b) {
    var sub = d.getElementById(b.getAttribute('aria-controls'));
    function set(x) { b.setAttribute('aria-expanded', String(x)); sub.hidden = !x; }
    if ($('[aria-current]', sub) || $('.dr-a.on', b.parentNode)) set(true);
    on(b, 'click', function () { set(b.getAttribute('aria-expanded') !== 'true'); });
  });

  /* ------------------------------------------------- header: hides on the way down, returns on the way up */
  var bar = d.getElementById('topbar'), lastY = window.scrollY, ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY, stuck = y > 140;
    if (!bar) return;
    bar.classList.toggle('stuck', stuck);
    bar.classList.toggle('show', stuck && y < lastY - 2);
    if (stuck && y > lastY + 2) bar.classList.remove('show');
    lastY = y;
  }
  on(window, 'scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ------------------------------------------------- in-page links */
  function goTo(t, push) {
    if (typeof t === 'string') t = $(t);
    if (!t) return;
    t.scrollIntoView({ behavior: smooth(), block: 'start' });
    if (push && t.id && history.replaceState) history.replaceState(null, '', '#' + t.id);
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    setTimeout(function () { focusEl(t); }, reduce ? 0 : 450);
  }
  var demoSection = d.getElementById('demo');
  on(d, 'click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var errLink = e.target.closest('.err-links a');
    if (errLink) {
      e.preventDefault();
      var f = $(errLink.getAttribute('href'));
      if (f) { f.scrollIntoView({ behavior: smooth(), block: 'center' }); focusEl(f); }
      return;
    }
    var dm = e.target.closest('[data-demo]');
    if (dm && demoSection) {   // already on Book a Demo: go to the form
      e.preventDefault();
      $$('dialog[open]').forEach(function (x) { closeDialog(x, true); });
      if (dm.getAttribute('data-demo') === 'security') prefillDemo('security');
      goTo(demoSection, true);
      return;
    }
    var a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href').length > 1 && !a.hasAttribute('data-open')) {
      var t = $(a.getAttribute('href'));
      if (t) { e.preventDefault(); goTo(t, true); }
    }
    var v = e.target.closest('[data-video]');
    if (v) { e.preventDefault(); onVideoTrigger(v); return; }
    var acc = e.target.closest('[data-access]');
    if (acc && !acc.closest('#tour-tabs')) { e.preventDefault(); onAccessTrigger(acc); }
  });
  if (demoSection && location.hash === '#demo') setTimeout(function () { demoSection.scrollIntoView({ block: 'start' }); }, 50);

  /* ------------------------------------------------- the public film on the home page
     Plays inside its own card, for everyone. The product demo video stays behind registration (openVideo).
     While it plays, html.film-on pauses the page's moving effects: the hero runs over a hundred at once and
     they starve the film of graphics time (it froze every few seconds in Chrome on a fast PC). */
  $$('[data-film]').forEach(function (card) {
    var btn = $('[data-film-play]', card), note = $('[data-film-note]', card), film = null, timer = 0, tries = 0, pos = 0;
    if (!btn) return;
    function reset(text, from) {
      if (!film) return;
      var v = film, had = d.activeElement === v;
      clearTimeout(timer); film = null; tries = 0; pos = from;
      html.classList.remove('film-on');
      if (d.fullscreenElement === v && d.exitFullscreen) d.exitFullscreen().catch(function () {});
      else if (v.webkitDisplayingFullscreen && v.webkitExitFullscreen) v.webkitExitFullscreen();
      v.removeAttribute('src'); v.load(); v.remove();
      card.classList.remove('playing');
      if (note) note.textContent = text;
      if (had) btn.focus({ preventScroll: true });
    }
    function start() {
      var p = film.play();
      if (p && p.catch) p.catch(function () { /* the controls stay on screen, so the visitor can press play */ });
    }
    // The connection dropped or went quiet: ask for the film again and carry on from the same moment.
    function reconnect() {
      if (!film) return;
      if (tries >= 3) { reset('The connection was lost. Press play to continue.', pos); return; }
      tries++;
      film.src = card.getAttribute('data-film');
      film.load(); start(); watch();
    }
    function watch() { clearTimeout(timer); timer = setTimeout(function () { if (film && !film.paused) reconnect(); }, 10000); }
    on(btn, 'click', function () {
      if (film) return;
      var v = film = d.createElement('video');
      v.className = 'mf-film';
      v.controls = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('aria-label', 'OneIWS in 90 seconds');
      function mine(fn) { return function () { if (film === v) fn(); }; }
      on(v, 'loadedmetadata', mine(function () { if (pos > 0 && pos < v.duration - 1) v.currentTime = pos; }));
      on(v, 'timeupdate', mine(function () { if (v.readyState > 2 && !v.seeking && v.currentTime > 0) { pos = v.currentTime; if (!v.paused) { tries = 0; clearTimeout(timer); } } }));
      on(v, 'seeking', mine(function () { if (v.readyState > 0) pos = v.currentTime; }));
      on(v, 'waiting', mine(watch));
      on(v, 'play', mine(function () { html.classList.add('film-on'); }));
      on(v, 'pause', mine(function () { clearTimeout(timer); html.classList.remove('film-on'); }));
      on(v, 'ended', mine(function () { reset('Watch again', 0); }));
      on(v, 'error', mine(function () { clearTimeout(timer); timer = setTimeout(reconnect, 1500); }));
      v.src = card.getAttribute('data-film');
      card.appendChild(v);
      card.classList.add('playing');
      html.classList.add('film-on');
      v.focus({ preventScroll: true });
      start(); watch();
    });
  });

  /* ------------------------------------------------- reveal on scroll, numbers that count up */
  var rv = $$('[data-rv]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); countUp(x.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    rv.forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });
  function countUp(el) {
    var b = $('[data-count]', el); if (!b) return;
    var n = +b.getAttribute('data-count'), t0 = performance.now();
    (function step(t) { var p = Math.min(1, (t - t0) / 900); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
  }

  /* ------------------------------------------------- tabs (teams) */
  $$('[data-tabs]').forEach(function (root) {
    var tabs = $$('[role="tab"]', root);
    function sel(t, focus) {
      tabs.forEach(function (x) {
        var act = x === t;
        x.setAttribute('aria-selected', String(act)); x.tabIndex = act ? 0 : -1;
        var p = d.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !act;
      });
      if (focus) focusEl(t);
      if (t.scrollIntoView && root.querySelector('.tm-list') && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.parentNode.scrollTo({ left: t.offsetLeft - 20, behavior: smooth() });
    }
    tabs.forEach(function (t, i) {
      on(t, 'click', function () { sel(t); });
      on(t, 'keydown', function (e) {
        var k = e.key, n = tabs.length, j = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') j = (i + 1) % n; else if (k === 'ArrowUp' || k === 'ArrowLeft') j = (i - 1 + n) % n; else if (k === 'Home') j = 0; else if (k === 'End') j = n - 1;
        if (j !== null) { e.preventDefault(); sel(tabs[j], true); }
      });
    });
  });

  /* ------------------------------------------------- accordion: one row open at a time */
  $$('[data-accordion]').forEach(function (root) {
    var items = $$('.acc-it', root);
    items.forEach(function (it) {
      var b = $('button', it);
      on(b, 'click', function () {
        var open = b.getAttribute('aria-expanded') !== 'true';
        items.forEach(function (x) { var xb = $('button', x), o = open && x === it; x.classList.toggle('open', o); xb.setAttribute('aria-expanded', String(o)); });
      });
    });
  });

  /* ------------------------------------------------- carousels */
  $$('[data-carousel]').forEach(function (root) {
    var track = $('.car-track', root), prev = $('[data-prev]', root), next = $('[data-next]', root), dots = $('.car-dots', root);
    if (!track) return;
    var items = Array.prototype.slice.call(track.children);
    function step() { var a = items[0], b = items[1]; return b ? b.offsetLeft - a.offsetLeft : track.clientWidth; }
    function upd() {
      var max = track.scrollWidth - track.clientWidth - 2, x = track.scrollLeft;
      if (prev) prev.disabled = x <= 2;
      if (next) next.disabled = x >= max;
      if (dots) {
        var pages = Math.max(1, items.length - Math.max(1, Math.floor(track.clientWidth / step())) + 1);
        if (dots.children.length !== pages) dots.innerHTML = new Array(pages + 1).join('<i></i>');
        var k = Math.min(pages - 1, Math.round(x / step()));
        Array.prototype.forEach.call(dots.children, function (dt, j) { dt.classList.toggle('on', j === (x >= max ? pages - 1 : k)); });
      }
    }
    // drag with a mouse (touch and trackpads scroll natively)
    var drag = null, suppress = false;
    on(track, 'pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, moved: false, id: e.pointerId };
    });
    on(track, 'pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6) {
        drag.moved = true; track.classList.add('dragging');
        try { track.setPointerCapture(drag.id); } catch (_) { /* old browsers */ }
      }
      if (drag.moved) { e.preventDefault(); track.scrollLeft = drag.left - dx; }
    });
    function endDrag() {
      if (!drag) return;
      var moved = drag.moved; drag = null;
      if (!moved) return;
      suppress = true; setTimeout(function () { suppress = false; }, 50);
      var s = step(), max = track.scrollWidth - track.clientWidth;
      track.scrollTo({ left: Math.min(max, Math.round(track.scrollLeft / s) * s), behavior: smooth() });
      setTimeout(function () { track.classList.remove('dragging'); }, reduce ? 0 : 450);
    }
    on(track, 'pointerup', endDrag); on(track, 'pointercancel', endDrag); on(track, 'lostpointercapture', endDrag);
    on(track, 'click', function (e) { if (suppress) { e.preventDefault(); e.stopPropagation(); } }, true);
    on(track, 'dragstart', function (e) { e.preventDefault(); });
    on(prev, 'click', function () { track.scrollBy({ left: -step(), behavior: smooth() }); });
    on(next, 'click', function () { track.scrollBy({ left: step(), behavior: smooth() }); });
    on(track, 'scroll', function () { requestAnimationFrame(upd); }, { passive: true });
    on(window, 'resize', upd);
    on(track, 'keydown', function (e) {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step(), behavior: smooth() }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step(), behavior: smooth() }); }
    });
    upd();
  });

  /* ------------------------------------------------- Explore OneIWS: one panel open at a time */
  $$('[data-xp]').forEach(function (root) {
    var ps = $$('.xp-p', root);
    ps.forEach(function (p) {
      on($('.xp-tab', p), 'click', function () {
        ps.forEach(function (x) {
          var o = x === p, b = $('.xp-body', x);
          x.classList.toggle('open', o); $('.xp-tab', x).setAttribute('aria-expanded', String(o)); b.hidden = !o;
        });
        var first = $('.xp-body a, .xp-body button', p);
        if (first && !window.matchMedia('(max-width: 860px)').matches) focusEl(first);
      });
    });
  });

  /* ------------------------------------------------- marquee: a second copy for the endless loop */
  $$('.mq-row').forEach(function (r) {
    $$('li', r).forEach(function (li) { var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); r.appendChild(c); });
  });

  /* ------------------------------------------------- Connected ecosystem: quick demo */
  $$('[data-eco]').forEach(function (root) {
    var btns = $$('.sys', root), lines = $$('.eco-lines path', root), txt = $('[data-eco-text]'), k = 0, timer = null, paused = false;
    function show(i) {
      k = i;
      btns.forEach(function (b, j) { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', String(j === i)); });
      lines.forEach(function (l, j) { l.classList.toggle('on', j === i); });
      if (txt) txt.textContent = btns[i].getAttribute('data-t');
    }
    btns.forEach(function (b, j) { on(b, 'click', function () { paused = true; clearInterval(timer); show(j); }); });
    show(0);
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (x) {
          clearInterval(timer);
          if (x.isIntersecting && !paused) timer = setInterval(function () { show((k + 1) % btns.length); }, 3200);
        });
      }, { threshold: .3 }).observe(root);
    }
  });

  /* ------------------------------------------------- Platform › The challenge: the story in four steps
     Eight scenes in 40 seconds (a to d: the challenge, e: connected ecosystem, f: start fresh, g and h: decision
     intelligence). The page's CSS shows whatever carries the scene's letter in data-in; this draws the lines from
     the same positions the CSS uses. It pauses while the pointer or keyboard focus is on it, when it is off screen
     and on request; with reduced motion each step shows one still picture instead. */
  $$('[data-cs]').forEach(function (cs) {
    var SC = [['a', 5], ['b', 4], ['c', 4], ['d', 3.5], ['e', 7], ['f', 7], ['g', 5.5], ['h', 4]];
    var CH = [0, 0, 0, 0, 1, 2, 3, 3], START = [], TOTAL = 0;
    SC.forEach(function (s) { START.push(TOTAL); TOTAL += s[1]; });
    var CH_START = [0, 16.5, 23.5, 30.5], CH_LEN = [16.5, 7, 7, 9.5], STILL = ['c', 'e', 'f', 'h'];
    var btns = $$('.cs-ch', cs), play = $('.cs-play', cs), stage = $('.cs-stage', cs), diag = $('.cs-diag', cs), svg = $('.cs-svg', cs);
    var NS = 'http://www.w3.org/2000/svg';
    var t = 0, scene = '', last = 0, raf = 0, user = false, hold = false, seen = false;

    function idx(s) { for (var i = 0; i < SC.length; i++) if (SC[i][0] === s) return i; return 0; }
    function sceneAt(x) { for (var i = SC.length - 1; i >= 0; i--) if (x >= START[i]) return SC[i][0]; return 'a'; }
    function setScene(s) {
      if (s === scene) return;
      scene = s; cs.setAttribute('data-scene', s);
      $$('[data-in]', cs).forEach(function (el) {
        var shown = (' ' + el.getAttribute('data-in') + ' ').indexOf(' ' + s + ' ') > -1;
        if (el.classList.contains('cs-cap') || el.classList.contains('cs-pill')) el.setAttribute('aria-hidden', String(!shown));
        if (el.tagName === 'A') { el.setAttribute('aria-hidden', String(!shown)); if (shown) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', '-1'); }
      });
    }
    function paint() {
      var c = CH[idx(scene)];
      btns.forEach(function (b, k) {
        var p = reduce ? (k === c ? 1 : 0) : k < c ? 1 : k > c ? 0 : Math.max(0, Math.min(1, (t - CH_START[k]) / CH_LEN[k]));
        b.style.setProperty('--p', p.toFixed(3));
        b.setAttribute('aria-pressed', String(k === c));
      });
    }
    function running() { return !reduce && seen && !user && !hold && !d.hidden; }
    function tick(now) {
      raf = 0;
      if (!running()) { last = 0; return; }
      if (last) t += Math.min(.1, (now - last) / 1000);
      last = now;
      if (t >= TOTAL) t = 0;
      setScene(sceneAt(t)); paint();
      raf = requestAnimationFrame(tick);
    }
    function go() { if (!raf && running()) { last = 0; raf = requestAnimationFrame(tick); } }

    btns.forEach(function (b, k) {
      on(b, 'click', function () {
        t = CH_START[k];
        setScene(reduce ? STILL[k] : sceneAt(t)); paint(); go();
      });
    });
    on(play, 'click', function () {
      user = !user;
      cs.classList.toggle('paused', user);
      play.setAttribute('aria-label', user ? 'Play the story' : 'Pause the story');
      go();
    });
    on(stage, 'pointerenter', function (e) { if (e.pointerType === 'mouse') hold = true; });
    on(stage, 'pointerleave', function () { hold = false; go(); });
    on(cs, 'focusin', function (e) { try { if (e.target.matches(':focus-visible')) hold = true; } catch (x) { /* older browsers: keep playing */ } });
    on(cs, 'focusout', function (e) { if (!cs.contains(e.relatedTarget)) { hold = false; go(); } });
    on(d, 'visibilitychange', go);

    /* lines, in pixels of the diagram, from the CSS positions */
    function narrow() { return cs.clientWidth < 56 * parseFloat(getComputedStyle(html).fontSize); }
    function v(el, name) { return parseFloat(getComputedStyle(el).getPropertyValue(name)); }
    function at(el, W, H, kx, ky) { return [v(el, kx) * W / 100, v(el, ky) * H / 100]; }
    function line(g, a, b, cls) {
      var l = d.createElementNS(NS, 'line');
      l.setAttribute('x1', a[0].toFixed(1)); l.setAttribute('y1', a[1].toFixed(1)); l.setAttribute('x2', b[0].toFixed(1)); l.setAttribute('y2', b[1].toFixed(1));
      l.setAttribute('class', cls); g.appendChild(l); return l;
    }
    function flow(g, a, b) { line(g, a, b, 'ln'); line(g, a, b, 'pk'); }
    function draw() {
      var W = diag.clientWidth, H = diag.clientHeight, n = narrow();
      if (!W || !H) return;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var X = n ? '--mx' : '--x', Y = n ? '--my' : '--y';
      var orb = $('.cs-orb', diag), team = $('.cs-team', diag), rec = $('.cs-rec', diag);
      var sys = $$('.cs-sys', diag).map(function (el) { return at(el, W, H, X, Y); });
      var o = at(orb, W, H, X, Y), o4 = at(orb, W, H, X, n ? '--my4' : '--y'), r = orb.offsetWidth / 2;
      var mesh = $('.cs-mesh', svg), spokes = $('.cs-spokes', svg), ins = $('.cs-ins', svg), out = $('.cs-out', svg);
      [mesh, spokes, ins, out].forEach(function (g) { while (g.firstChild) g.removeChild(g.firstChild); });
      var k = 0;
      for (var i = 0; i < sys.length; i++) for (var j = i + 1; j < sys.length; j++) {
        var l = line(mesh, sys[i], sys[j], 'm');
        l.style.setProperty('--l', Math.hypot(sys[j][0] - sys[i][0], sys[j][1] - sys[i][1]).toFixed(1));
        l.style.setProperty('--dl', (k++ * .05).toFixed(2) + 's');
      }
      $('.cs-flat', svg).setAttribute('d', 'M0 ' + o[1].toFixed(1) + 'H' + W);
      var beat = $('.cs-beat', svg), y = o[1];
      function spike(x) { return 'H' + (x).toFixed(1) + 'l' + (.25 * r).toFixed(1) + ' ' + (-.9 * r).toFixed(1) + 'l' + (.3 * r).toFixed(1) + ' ' + (1.6 * r).toFixed(1) + 'l' + (.25 * r).toFixed(1) + ' ' + (-.7 * r).toFixed(1); }
      beat.setAttribute('d', 'M0 ' + y.toFixed(1) + spike(o[0] - 3.4 * r) + 'H' + o[0].toFixed(1) + spike(o[0] + 2.6 * r) + 'H' + W);
      beat.style.setProperty('--l', beat.getTotalLength ? beat.getTotalLength().toFixed(1) : W * 1.2);
      sys.forEach(function (p) { flow(spokes, p, o); });
      $$('.cs-area', diag).forEach(function (el) { flow(ins, at(el, W, H, n ? '--mx4' : '--x4', n ? '--my4' : '--y4'), o4); });
      var rl = rec.offsetLeft, rt = rec.offsetTop, rw = rec.offsetWidth, rh = rec.offsetHeight;
      flow(ins, o4, n ? [rl + rw / 2, rt] : [rl, rt + rh * .4]);
      flow(out, n ? [rl + rw / 2, rt + rh] : o4, at(team, W, H, X, Y));
    }
    if ('ResizeObserver' in window) new ResizeObserver(function () { draw(); }).observe(diag);
    draw();

    if (reduce) { if (play) play.hidden = true; setScene(STILL[0]); paint(); return; }
    setScene('a'); paint();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (x) { seen = x.isIntersecting; go(); }); }, { threshold: .35 }).observe(cs);
    } else { seen = true; go(); }
  });

  /* ------------------------------------------------- implementation journey: steps light up in turn */
  $$('.jr-list').forEach(function (l) {
    var li = $$('li', l), k = 0;
    if (reduce) return;
    setInterval(function () { k = (k + 1) % li.length; li.forEach(function (x, j) { x.classList.toggle('on', j === k); }); }, 2400);
  });

  /* ------------------------------------------------- One WS AI scenario */
  $$('[data-scenario]').forEach(function (root) {
    var tabs = $$('[role="tab"]', root), slides = $$('.sc-slide', root), line = $('.sc-line', root), cur = 0;
    function go(i, focusTab) {
      cur = Math.max(0, Math.min(tabs.length - 1, i));
      tabs.forEach(function (t, j) { t.setAttribute('aria-selected', String(j === cur)); t.tabIndex = j === cur ? 0 : -1; t.classList.toggle('sc-done', j < cur); });
      slides.forEach(function (s, j) { s.hidden = j !== cur; });
      if (line) line.style.setProperty('--p', (cur / (tabs.length - 1)).toFixed(3));
      if (focusTab) focusEl(tabs[cur]);
    }
    tabs.forEach(function (t, i) {
      on(t, 'click', function () { go(i); });
      on(t, 'keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = i + 1; else if (e.key === 'ArrowLeft') j = i - 1; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); go(j, true); }
      });
    });
    on(root, 'click', function (e) {
      var b = e.target.closest('[data-sc]'); if (!b) return;
      var a = b.getAttribute('data-sc');
      go(a === 'next' ? cur + 1 : a === 'prev' ? cur - 1 : 0);
      var s = slides[cur]; if (s) { var top = $('.sc-steps', root).getBoundingClientRect().top; if (top < 0) $('.sc-steps', root).scrollIntoView({ behavior: smooth(), block: 'start' }); focusEl(s); }
    });
    go(0);
  });

  /* ---------------------------------------------------- forms: validation */
  var EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
  function normPhone(v) { v = String(v || '').replace(/[\s().\-\/]/g, ''); if (v.indexOf('00') === 0) v = '+' + v.slice(2); return v; }
  function isPhone(v) { return /^\+[1-9]\d{7,14}$/.test(normPhone(v)); }
  function fieldValid(el) {
    if (el.type === 'checkbox') return !el.required || el.checked;
    var v = (el.value || '').trim();
    if (!v) return !el.required;
    if (el.type === 'email') return EMAIL_RE.test(v);
    if (el.type === 'tel') return isPhone(v);
    if (el.type === 'date') return !el.min || v >= el.min;
    if (el.name === 'contact') return EMAIL_RE.test(v) || isPhone(v);
    return true;
  }
  function setErr(el, msg) {
    var f = el.closest('.field'), p = f && $('.ferr', f);
    if (!f || !p) return;
    f.classList.toggle('invalid', !!msg);
    if (msg) {
      p.innerHTML = (ICON['circle-alert'] || '') + '<span>' + esc(msg) + '</span>';
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', p.id);
    } else {
      p.innerHTML = '';
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    }
  }
  function check(el) { var ok = fieldValid(el); setErr(el, ok ? '' : el.getAttribute('data-err')); return ok; }
  function fieldsOf(form) { return $$('[data-err]', form).filter(function (el) { return !el.closest('[hidden]') && el.getClientRects().length; }); }
  function labelOf(el) {
    if (el.type === 'checkbox') return 'Consent';
    var l = el.id && $('label[for="' + el.id + '"]');
    return l ? l.firstChild.textContent.trim() : el.name;
  }
  var WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
  function showAlert(form, text, links) {
    var al = $('.alert', form); if (!al) return;
    $('[data-alert-text]', al).textContent = text;
    var ul = $('.err-links', al);
    if (ul) ul.innerHTML = (links || []).map(function (el) { return '<li><a href="#' + el.id + '">' + esc(labelOf(el)) + '</a></li>'; }).join('');
    al.hidden = false;
    focusEl(al);
    al.scrollIntoView({ behavior: smooth(), block: 'nearest' });
  }
  function hideAlert(form) { var al = $('.alert', form); if (al) al.hidden = true; }
  function validate(form) {
    form._tried = true;
    var bad = fieldsOf(form).filter(function (el) { return !check(el); });
    if (!bad.length) { hideAlert(form); return true; }
    var missing = bad.every(function (el) { return el.type === 'checkbox' ? !el.checked : !(el.value || '').trim(); });
    var n = bad.length, word = WORDS[n] || String(n), s = n > 1 ? 's' : '';
    var text = form.id === 'demo-form'
      ? (missing ? 'Please complete the ' + word + ' required field' + s + ' highlighted below.' : 'Please check the field' + s + ' highlighted below.')
      : (missing ? 'Please complete the highlighted fields.' : 'Please check the highlighted fields.');
    if ($('.alert', form)) showAlert(form, text, bad); else focusEl(bad[0]);
    return false;
  }
  function liveValidate(form) {
    if (!form) return;
    on(form, 'focusout', function (e) {
      var el = e.target;
      if (!el.matches || !el.matches('[data-err]')) return;
      if (form._tried || (el.value && el.value.trim())) check(el);
    });
    function recheck(e) { var el = e.target; if (el.matches && el.matches('[data-err]') && el.closest('.field.invalid')) check(el); }
    on(form, 'input', recheck);
    on(form, 'change', recheck);
  }
  function values(form) {
    var o = {};
    $$('input, select, textarea', form).forEach(function (el) {
      if (!el.name || el.closest('.otp')) return;
      if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; return; }
      o[el.name] = el.type === 'checkbox' ? el.checked : (el.value || '').trim();
    });
    if (o.mobile) o.mobile = normPhone(o.mobile);
    return o;
  }
  function busy(form, isBusy, label) {
    var b = $('[data-submit]', form); if (!b) return;
    if (isBusy) {
      if (!b._html) b._html = b.innerHTML;
      b.disabled = true;
      b.innerHTML = ICON.spinner + '<span>' + esc(label) + '</span>';
    } else {
      b.disabled = false;
      if (b._html) b.innerHTML = b._html;
    }
  }
  function launchMail(url) { window.location.href = url; }
  function mailto(to, subject, lines) {
    var bodyText = lines.join('\r\n');
    if (bodyText.length > 1800) bodyText = bodyText.slice(0, 1790) + '…';
    return 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyText);
  }
  $$('select.placeholder').forEach(function (s) {
    function upd() { s.classList.toggle('placeholder', !s.value); }
    on(s, 'change', upd); upd();
  });

  /* ----------------------------------------------------------- Stay updated (by email) */
  var sub = d.getElementById('subscribe');
  if (sub) {
    liveValidate(sub);
    on(sub, 'submit', function (e) {
      e.preventDefault();
      if (!validate(sub)) return;
      var v = values(sub);
      launchMail(mailto(SALES, 'Subscribe to OneIWS updates', ['Hello OneIWS team,', '', 'Please send product updates, new workspace areas and One WS AI capabilities to:', v.email, '', 'Sent from the Stay updated form on www.oneiws.com']));
      $('.up-ok', sub).hidden = false;
    });
  }

  /* ----------------------------------------------------------- Book a Demo */
  var demo = d.getElementById('demo-form'), demoOk = d.getElementById('demo-success');
  var dateEl = d.getElementById('df-date');
  function parseDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function fmtShort(dt) { return dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(/,/g, ''); }
  function fmtLong(dt) { return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); }
  if (dateEl) {
    var today = new Date();
    dateEl.min = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
    var updDate = function () { dateEl.classList.toggle('empty', !dateEl.value); };
    on(dateEl, 'input', updDate); on(dateEl, 'change', updDate); updDate();
  }
  function demoMail(v) {
    var dt = parseDate(v.date);
    return mailto(EMAIL, 'OneIWS demo request · ' + v.organization, [
      'Hello OneIWS team,', '', "I'd like to book a demo of OneIWS.", '',
      'Name: ' + v.name, 'Business email: ' + v.email, 'Organization: ' + v.organization, 'Job title: ' + v.title,
      'Area of interest: ' + v.area, 'Preferred meeting date: ' + (dt ? fmtShort(dt) : 'Flexible'), '',
      'Message:', v.message || '(none)', '', 'Sent from the Book a Demo form on www.oneiws.com'
    ]);
  }
  function demoSuccess(v) {
    var dt = parseDate(v.date);
    var n = firstName(v.name), mailed = !DEMO_API;
    d.getElementById('ds-title').textContent = mailed
      ? (n ? 'Almost done, ' + n + '.' : 'Almost done.')
      : (n ? 'Thank you, ' + n + '. Your request is in.' : 'Thank you. Your request is in.');
    $$('[data-sent]', demoOk).forEach(function (el) { el.hidden = mailed; });
    $$('[data-mailed]', demoOk).forEach(function (el) { el.hidden = !mailed; });
    $$('[data-email]', demoOk).forEach(function (el) { el.textContent = v.email; });
    $('[data-area]', demoOk).textContent = v.area;
    $('[data-org]', demoOk).textContent = v.organization;
    $('[data-date-row]', demoOk).hidden = !dt;
    $('[data-date-clause]', demoOk).hidden = !dt;
    if (dt) { $('[data-date]', demoOk).textContent = fmtShort(dt); $('[data-date-long]', demoOk).textContent = fmtLong(dt); }
    demo.hidden = true;
    demoOk.hidden = false;
    focusEl(demoOk);
  }
  function prefillDemo(kind) {
    if (kind !== 'security') return;
    var area = d.getElementById('df-area'), msg = d.getElementById('df-msg');
    if (area && !area.value) { area.value = 'Hosting, security and integrations'; area.classList.remove('placeholder'); }
    if (msg && !msg.value) msg.value = 'Please include the security documentation for our deployment.';
  }
  function demoMode() { if (demo) $$('[data-mailnote]', demo).forEach(function (el) { el.hidden = !!DEMO_API; }); }
  function prefillDemoFrom(v) {
    var map = { name: 'df-name', email: 'df-email', company: 'df-org', title: 'df-title' };
    Object.keys(map).forEach(function (k) { var el = d.getElementById(map[k]); if (el && !el.value && v[k]) el.value = v[k]; });
  }
  if (demo && /[?&]topic=security(&|$)/.test(location.search)) setTimeout(function () { prefillDemo('security'); }, 0);
  if (demo) {
    demoMode();
    liveValidate(demo);
    on(demo, 'submit', function (e) {
      e.preventDefault();
      if (!validate(demo)) return;
      var v = values(demo), t0 = Date.now(), url = '';
      if (!DEMO_API) {
        url = demoMail(v);
        $$('[data-mailagain]', demoOk).forEach(function (a) { a.href = url; });
        launchMail(url);
      }
      busy(demo, true, DEMO_API ? 'Sending your request…' : 'Opening your email app…');
      var send = DEMO_API
        ? fetch(DEMO_API, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(v) })
            .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); })
        : Promise.resolve();
      send.then(function () { return wait(600 - (Date.now() - t0)); })
        .then(function () { busy(demo, false); demoSuccess(v); })
        .catch(function () {
          wait(600 - (Date.now() - t0)).then(function () {
            busy(demo, false);
            showAlert(demo, "We couldn't send your request. Please try again, or email " + SALES + '.');
            var lbl = $('[data-submit] [data-label]', demo); if (lbl) lbl.textContent = 'Try again';
          });
        });
    });
    on($('[data-again]', demoOk), 'click', function () {
      demo.reset(); demo._tried = false; hideAlert(demo);
      fieldsOf(demo).forEach(function (el) { setErr(el, ''); });
      if (dateEl) dateEl.classList.add('empty');
      $$('select', demo).forEach(function (s) { s.classList.add('placeholder'); });
      var lbl = $('[data-submit] [data-label]', demo); if (lbl) lbl.textContent = 'Book a Demo';
      demoOk.hidden = true; demo.hidden = false;
      focusEl(d.getElementById('df-name'));
    });
  }

  /* ------------------------------------------------- product tour access */
  var accDlg = d.getElementById('access');
  var panes = {};
  $$('[data-pane]', accDlg).forEach(function (p) { panes[p.getAttribute('data-pane')] = p; });
  var unlocked = false, session = null, pendingArea = null;
  var st = { requestId: null, channel: 'email', sentTo: '', expiresAt: 0, resendAt: 0, expired: false, details: null, tick: null };

  function showPane(name) {
    Object.keys(panes).forEach(function (k) { panes[k].hidden = k !== name; });
    var h = $('h2', panes[name]);
    if (h) { if (!h.id) h.id = 'ac-h-' + name; accDlg.setAttribute('aria-labelledby', h.id); }
    if (name !== 'code') focusHeading(panes[name]);
  }
  var AREA_NAMES = { pp: 'Portfolio & projects', fin: 'Finance & procurement', wf: 'Workforce & resources', ops: 'Operations & services', meet: 'Meetings & collaboration', rep: 'Reporting & presentations', nav: 'AI Navigator' };
  function openAccess(mode, opener) {
    st.openedAt = Date.now();
    var ar = opener && opener.getAttribute && opener.getAttribute('data-area');
    pendingArea = ar && AREA_NAMES[ar] ? ar : pendingArea;
    st.from = (d.title.split(' · ')[0] || 'Website') + ' page' + (ar && AREA_NAMES[ar] ? ', from ' + AREA_NAMES[ar] : '');
    showPane(mode === 'returning' && OTP ? 'returning' : 'details');
    openDialog(accDlg, opener);
  }
  function toTour(area) {
    if (d.getElementById('tour')) { if (area) fire('area', area); goTo('#tour'); }
    else window.location.href = '/product-tour/' + (area ? '?area=' + encodeURIComponent(area) : '') + '#tour';
  }
  function onAccessTrigger(el) {
    var area = el.getAttribute('data-area');
    if (unlocked) { toTour(area && AREA_NAMES[area] ? area : null); return; }
    openAccess(el.getAttribute('data-access'), el);
  }
  function onVideoTrigger(el) {
    if (unlocked && session && session.tour && session.tour.video) { openVideo(el); return; }
    if (unlocked) { toTour(); return; }
    openAccess('details', el);
  }
  $$('[data-goto]', accDlg).forEach(function (b) { on(b, 'click', function () { stopTimers(); showPane(b.getAttribute('data-goto')); }); });
  function fire(kind, arg) { hooks[kind].forEach(function (fn) { try { fn(arg); } catch (e) { /* keep going */ } }); }

  // request by email (no verification service configured)
  function accessMail(v) {
    return mailto(EMAIL, 'OneIWS product tour access · ' + v.company, [
      'Hello OneIWS team,', '', "I'd like access to the OneIWS product tour.", '',
      'Name: ' + v.name, 'Job title: ' + v.title, 'Company: ' + v.company, 'Company size: ' + (v.size || 'Not given'),
      'Business email: ' + v.email, 'Mobile number: ' + v.mobile, '',
      'I agree that OneIWS can use these details to give me access and to contact me about OneIWS.', '',
      'Sent from www.oneiws.com'
    ]);
  }

  // verification service
  function api(path, payload) {
    var opt = { method: payload ? 'POST' : 'GET', credentials: 'include', headers: { 'Accept': 'application/json' } };
    if (payload) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(payload); }
    return fetch(API + path, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        j = j && typeof j === 'object' ? j : {};
        j.status = r.status; j.ok = r.ok && j.ok !== false;
        return j;
      });
    });
  }
  var otpIns = $$('.otp input', accDlg);
  var expEl = $('[data-expiry]', accDlg), resendBtn = $('[data-resend]', accDlg);
  var codeForm = panes.code;
  function codeValue() { return otpIns.map(function (i) { return i.value; }).join('').replace(/\D/g, ''); }
  function codeMsg(text) {
    var m = $('[data-msg="error"]', codeForm);
    if (!text) { m.hidden = true; $('.otp', codeForm).classList.remove('err'); return; }
    $('span', m).textContent = text; m.hidden = false; $('.otp', codeForm).classList.add('err');
  }
  function stopTimers() { clearInterval(st.tick); st.tick = null; }
  function mmss(s) { return pad(Math.floor(s / 60)) + ':' + pad(s % 60); }
  function updTimers() {
    var now = Date.now();
    var exp = Math.max(0, Math.ceil((st.expiresAt - now) / 1000));
    var rs = Math.max(0, Math.ceil((st.resendAt - now) / 1000));
    expEl.textContent = exp ? 'Code expires in ' + mmss(exp) : 'Code expired';
    resendBtn.disabled = rs > 0;
    resendBtn.textContent = rs > 0 ? 'Resend code in ' + Math.floor(rs / 60) + ':' + pad(rs % 60) : 'Resend code';
    if (!exp && !st.expired) setExpired(true);
  }
  function startTimers(expiresIn, resendIn) {
    st.expiresAt = Date.now() + (expiresIn || 600) * 1000;
    st.resendAt = Date.now() + (resendIn || 30) * 1000;
    stopTimers(); st.tick = setInterval(updTimers, 1000); updTimers();
  }
  function setExpired(x) {
    st.expired = x;
    codeForm.classList.toggle('expired', x);
    $('[data-msg="expired"]', codeForm).hidden = !x;
    if (x) codeMsg('');
    var lbl = $('[data-submit] [data-label]', codeForm); if (lbl) lbl.textContent = x ? 'Send a new code' : 'Verify';
  }
  function prepCode(isReturning) {
    var p = $('[data-sent-to]', codeForm).parentNode;
    p.innerHTML = isReturning
      ? 'If <b data-sent-to>' + esc(st.sentTo) + '</b> is registered, we sent a 6-digit code to it. Enter it below to confirm it\'s you.'
      : 'We sent a 6-digit code to <b data-sent-to>' + esc(st.sentTo) + '</b>. Enter it below to confirm it\'s you.';
    if (!p.id) p.id = 'ac-code-desc';
    $('.otp', codeForm).setAttribute('aria-describedby', p.id);
    otpIns.forEach(function (i) { i.value = ''; });
    codeMsg(''); setExpired(false);
  }
  function sendFailed(form, j) {
    if (j && j.status === 400 && j.fields) {
      Object.keys(j.fields).forEach(function (n) { var el = form.elements[n]; if (el) setErr(el, j.fields[n]); });
      showAlert(form, 'Please check the highlighted fields.');
    } else if (j && j.status === 429) {
      showAlert(form, 'Too many codes requested. Please wait a few minutes and try again.');
    } else {
      showAlert(form, "We couldn't send your code. Please try again, or email " + EMAIL + '.');
    }
  }
  function afterSend(form, j, channel, contact, isReturning) {
    if (!j.ok) { sendFailed(form, j); return; }
    st.requestId = j.requestId || null;
    st.channel = j.channel || channel;
    st.sentTo = j.sentTo || contact;
    prepCode(isReturning);
    startTimers(j.expiresIn, j.resendIn);
    showPane('code');
    setTimeout(function () { focusEl(otpIns[0]); }, 0);
  }
  if (accDlg) {
    liveValidate(panes.details);
    on(panes.details, 'submit', function (e) {
      e.preventDefault();
      var f = panes.details;
      if (!validate(f)) return;
      var v = values(f);
      st.details = v;
      prefillDemoFrom(v);
      if (!OTP) {
        var url = accessMail(v);
        $$('[data-mailagain]', panes.mailsent).forEach(function (a) { a.href = url; });
        var n = firstName(v.name), h = $('h2', panes.mailsent);
        h.textContent = n ? 'Almost done, ' + n + '.' : 'Almost done.';
        launchMail(url);
        showPane('mailsent');
        return;
      }
      busy(f, true, 'Sending code…');
      api('/start', { name: v.name, title: v.title, company: v.company, size: v.size, email: v.email, mobile: v.mobile, channel: 'email', consent: !!v.consent,
        website: v.website || '', ft: Date.now() - (st.openedAt || Date.now()), from: st.from || '' })
        .then(function (j) { busy(f, false); afterSend(f, j, 'email', v.email, false); })
        .catch(function () { busy(f, false); sendFailed(f, null); });
    });
    liveValidate(panes.returning);
    on(panes.returning, 'submit', function (e) {
      e.preventDefault();
      var f = panes.returning;
      if (!validate(f)) return;
      var v = values(f), ch = 'email';
      busy(f, true, 'Sending code…');
      api('/returning', { contact: v.contact, channel: ch })
        .then(function (j) { busy(f, false); afterSend(f, j, ch, v.contact, true); })
        .catch(function () { busy(f, false); sendFailed(f, null); });
    });
    var resend = function (channel) {
      var ch = channel || st.channel;
      resendBtn.disabled = true;
      api('/resend', { requestId: st.requestId, channel: ch }).then(function (j) {
        if (!j.ok) { codeMsg(j.status === 429 ? 'Too many codes requested. Please wait a few minutes and try again.' : "We couldn't send a new code. Please try again."); updTimers(); return; }
        st.channel = j.channel || ch;
        if (j.sentTo) st.sentTo = j.sentTo;
        if (j.requestId) st.requestId = j.requestId;
        prepCode(false);
        startTimers(j.expiresIn, j.resendIn);
        focusEl(otpIns[0]);
      }).catch(function () { codeMsg("We couldn't send a new code. Please try again."); updTimers(); });
    };
    on(resendBtn, 'click', function () { resend(); });
    otpIns.forEach(function (inp, i) {
      on(inp, 'input', function () {
        var v = inp.value.replace(/\D/g, '');
        if (v.length > 1) {
          v.slice(0, otpIns.length - i).split('').forEach(function (c, k) { otpIns[i + k].value = c; });
          focusEl(otpIns[Math.min(i + v.length, otpIns.length - 1)]);
        } else {
          inp.value = v;
          if (v && i < otpIns.length - 1) focusEl(otpIns[i + 1]);
        }
        codeMsg('');
      });
      on(inp, 'keydown', function (e) {
        if (e.key === 'Backspace' && !inp.value && i > 0) { e.preventDefault(); otpIns[i - 1].value = ''; focusEl(otpIns[i - 1]); }
        else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); focusEl(otpIns[i - 1]); }
        else if (e.key === 'ArrowRight' && i < otpIns.length - 1) { e.preventDefault(); focusEl(otpIns[i + 1]); }
      });
      on(inp, 'paste', function (e) {
        var t = ((e.clipboardData || window.clipboardData).getData('text') || '').replace(/\D/g, '').slice(0, otpIns.length);
        if (!t) return;
        e.preventDefault();
        t.split('').forEach(function (c, k) { otpIns[k].value = c; });
        focusEl(otpIns[Math.min(t.length, otpIns.length) - 1]);
        codeMsg('');
      });
      on(inp, 'focus', function () { inp.select(); });
    });
    on(codeForm, 'submit', function (e) {
      e.preventDefault();
      if (st.expired) { resend(); return; }
      var code = codeValue();
      if (code.length !== otpIns.length) { codeMsg('Enter all 6 digits of the code.'); focusEl(otpIns[Math.min(code.length, otpIns.length - 1)]); return; }
      busy(codeForm, true, 'Verifying…');
      api('/verify', { requestId: st.requestId, code: code }).then(function (j) {
        busy(codeForm, false);
        if (j.ok) { stopTimers(); unlock(j); accessSuccess(j); return; }
        if (j.status === 410 || j.error === 'expired') { setExpired(true); return; }
        if (j.error === 'locked' || j.attemptsLeft === 0) { codeMsg('Too many wrong codes. Send a new code to try again.'); st.resendAt = 0; updTimers(); return; }
        if (typeof j.attemptsLeft === 'number') {
          codeMsg("That code doesn't match. You have " + j.attemptsLeft + ' attempt' + (j.attemptsLeft === 1 ? '' : 's') + ' left.');
          focusEl(otpIns[0]); return;
        }
        codeMsg("We couldn't check your code. Please try again.");
      }).catch(function () { busy(codeForm, false); codeMsg("We couldn't check your code. Please try again."); });
    });
    on($('[data-start-tour]', accDlg), 'click', function () {
      closeDialog(accDlg, true);
      toTour(pendingArea);
    });
  }
  function fmtUntil(iso) {
    var dt = iso ? new Date(iso) : new Date(Date.now() + 30 * 864e5);
    if (isNaN(dt)) dt = new Date(Date.now() + 30 * 864e5);
    return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  OIWS.fmtUntil = fmtUntil;
  function accessSuccess(j) {
    var p = panes.success, n = firstName(j.name || (st.details && st.details.name));
    $('h2', p).textContent = n ? "You're in, " + n + '.' : "You're in.";
    $('[data-verified-by]', p).textContent = 'Email verified · ' + (j.contact || st.sentTo);
    $('[data-until]', p).textContent = 'Access on this device until ' + fmtUntil(j.until);
    if (j.visitor) prefillDemoFrom(j.visitor);
    showPane('success');
  }
  function unlock(j) {
    session = j; unlocked = true;
    html.classList.add('unlocked');
    if (j.visitor) watermark(j.visitor);
    startTracking();
    $$('[data-access="returning"]').forEach(function (b) { b.hidden = true; });
    var hasVideo = !!(j.tour && j.tour.video);
    $$('[data-video-note]').forEach(function (s) { s.textContent = hasVideo ? 'Play the OneIWS demo video' : 'Open the product tour'; });
    fire('unlock', j);
  }
  function openVideo(opener) {
    var v = session.tour.video, dlg = d.getElementById('video'), frame = $('.video-frame', dlg);
    if (!$('video', frame)) {
      frame.innerHTML = '<video controls playsinline preload="metadata" crossorigin="anonymous"' + (v.poster ? ' poster="' + esc(v.poster) + '"' : '') + '>'
        + '<source src="' + esc(v.src) + '" type="' + esc(v.type || 'video/mp4') + '">'
        + (v.captions ? '<track kind="captions" srclang="en" label="English" src="' + esc(v.captions) + '" default>' : '')
        + '</video>';
      watchVideo($('video', frame));
    }
    var tr = $('[data-transcript]', dlg);
    if (v.transcript) { tr.href = v.transcript; tr.hidden = false; }
    openDialog(dlg, opener);
    focusEl($('[data-close]', dlg));
  }
  OIWS.openVideo = function (opener) { if (unlocked && session && session.tour && session.tour.video) openVideo(opener); };
  function serviceReady() {
    OTP = true;
    html.classList.add('has-otp');
    if (!CFG.demoApi) DEMO_API = API + '/demo';
    demoMode();
    api('/session').then(function (j) {
      if (!j.ok) return;
      if (j.visitor) prefillDemoFrom(j.visitor);
      if (j.tour) unlock(j);
    }).catch(function () { /* stay locked */ });
  }
  if (API) fetch(API + '/health', { headers: { 'Accept': 'application/json' }, cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : {}; })
    .then(function (j) { if (j && j.ready) serviceReady(); })
    .catch(function () { /* no service: access requests go by email */ });

  /* ------------------------------------- your name on the screens (verified visitors) */
  function watermark(v) {
    var who = [v.name, v.company].filter(Boolean).join(' · ');
    var sub2 = [v.email, new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })].filter(Boolean).join(' · ');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="440" height="230"><g transform="rotate(-22 220 115)" font-family="Inter, Segoe UI, Arial, sans-serif" fill="#0F2433" fill-opacity="0.12">'
      + '<text x="24" y="112" font-size="15" font-weight="700">' + esc(who) + '</text><text x="24" y="132" font-size="11.5">' + esc(sub2) + '</text></g></svg>';
    html.style.setProperty('--wm', 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")');
    html.classList.add('has-wm');
  }

  /* ------------------------------------------ tour activity (verified visitors only)
     Records which areas are on screen and for how long, enlarged screens, video progress and possible
     screenshots. Time counts only while the tour is visible and the visitor was active in the last 2 minutes.
     Sent to the service in small batches; nothing is recorded before verification. */
  var TR = null;
  function track(t, o) {
    if (!TR) return;
    o = o || {}; o.t = t; o.at = Date.now();
    TR.q.push(o);
    if (t !== 'dwell') tickNow();
    if (TR.q.length > 40) flushTrack(false);
  }
  function lookingAt() {
    var lb = d.getElementById('lightbox'), vd = d.getElementById('video');
    if (d.visibilityState !== 'visible' || Date.now() - TR.act > 120000) return '';
    if (lb && lb.open && TR.lb) return TR.lb + '|1';
    if (vd && vd.open) return '';
    if (!TR.inView) return '';
    return OIWS.area + '|0';
  }
  function tickNow() {
    if (!TR) return;
    var now = Date.now();
    if (TR.cur && TR.since) TR.b[TR.cur] = (TR.b[TR.cur] || 0) + Math.min(now - TR.since, 30000);
    TR.cur = lookingAt(); TR.since = now;
  }
  function flushTrack(beacon) {
    if (!TR) return;
    tickNow();
    Object.keys(TR.b).forEach(function (k) {
      var p = k.split('|');
      if (TR.b[k] >= 1000) TR.q.push({ t: 'dwell', a: p[0], z: p[1] === '1' ? 1 : 0, ms: Math.round(TR.b[k]), at: Date.now() });
    });
    TR.b = {};
    if (!TR.q.length) return;
    var now = Date.now(), e = TR.q.splice(0, 80).map(function (x) {
      var y = {}, k; for (k in x) if (k !== 'at') y[k] = x[k]; y.ago = now - x.at; return y;
    });
    var data = JSON.stringify({ v: TR.v, e: e });
    try { sessionStorage.setItem('oiws_seen', String(now)); } catch (_) { /* private mode */ }
    if (beacon && navigator.sendBeacon && navigator.sendBeacon(API + '/track', new Blob([data], { type: 'text/plain' }))) return;
    fetch(API + '/track', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: data }).catch(function () {});
  }
  function shot(k) {
    if (!TR) return;
    var lb = d.getElementById('lightbox');
    if (!TR.inView && !(lb && lb.open)) return;
    var now = Date.now();
    if (TR.lastShot && TR.lastShot.k === k && now - TR.lastShot.t < 3000) return;
    TR.lastShot = { k: k, t: now };
    tickNow();
    track('shot', { k: k, a: (TR.cur || '').split('|')[0] || OIWS.area });
    flushTrack(false);
  }
  function watchVideo(v) {
    if (!v || !TR) return;
    var done = {}, maxT = 0;
    function mark(p) { if (done[p]) return; done[p] = 1; track('video', { p: p, sec: Math.round(maxT) }); }
    on(v, 'play', function () { mark(0); });
    on(v, 'timeupdate', function () {
      if (!v.duration) return;
      maxT = Math.max(maxT, v.currentTime);
      var pct = maxT / v.duration * 100;
      [25, 50, 75].forEach(function (m) { if (pct >= m) mark(m); });
      if (pct >= 98) mark(100);
    });
    on(v, 'ended', function () { maxT = v.duration || maxT; mark(100); });
  }
  function device() {
    var touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0, w = Math.min(screen.width, screen.height);
    return touch && w < 600 ? 'phone' : touch && w < 1100 ? 'tablet' : 'desktop';
  }
  function browser() {
    var u = navigator.userAgent;
    return /Edg\//.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'Other';
  }
  function startTracking() {
    if (TR || !OTP || !API) return;
    var vid = '', seen = 0;
    try { vid = sessionStorage.getItem('oiws_visit') || ''; seen = Number(sessionStorage.getItem('oiws_seen')) || 0; } catch (_) { /* private mode */ }
    var fresh = !vid || Date.now() - seen > 30 * 60e3;
    if (fresh) { vid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); try { sessionStorage.setItem('oiws_visit', vid); } catch (_) {} }
    TR = { v: vid, q: [], b: {}, cur: '', since: Date.now(), act: Date.now(), inView: false, lb: null, lastShot: null };
    if (fresh) track('visit', { pg: d.title.split(' · ')[0] || 'Website', dv: device(), br: browser() });
    var root = d.getElementById('tour');
    if (root && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (x) { TR.inView = x.isIntersecting; }); tickNow(); }, { threshold: 0.25 }).observe(root);
    }
    ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'].forEach(function (ev) {
      on(window, ev, function () { var idle = Date.now() - TR.act > 120000; TR.act = Date.now(); if (idle) tickNow(); }, { passive: true });
    });
    on(d, 'visibilitychange', function () { tickNow(); if (d.visibilityState === 'hidden') flushTrack(true); });
    on(window, 'pagehide', function () { flushTrack(true); });
    var vd = d.getElementById('video'); if (vd) on(vd, 'close', function () { tickNow(); });
    // possible screenshots: keys and actions a browser can see (phone screenshots can't be detected)
    on(d, 'keyup', function (e) { if (e.key === 'PrintScreen') shot('printscreen'); });
    on(d, 'keydown', function (e) {
      if (e.key === 'PrintScreen') shot('printscreen');
      else if (e.metaKey && e.shiftKey && /^(Digit[345])$/.test(e.code || '')) shot('mac-shortcut');
      else if (e.metaKey && e.shiftKey && (e.code === 'KeyS')) shot('win-snip');
    });
    on(window, 'beforeprint', function () { shot('print'); });
    on(d, 'copy', function () { shot('copy'); });
    function onScreen(e) { return e.target && e.target.closest && e.target.closest('.ws, #lightbox'); }
    on(d, 'contextmenu', function (e) { if (onScreen(e)) shot('contextmenu'); });
    on(d, 'dragstart', function (e) { if (onScreen(e)) shot('drag'); });
    setInterval(tickNow, 5000);
    setInterval(function () { flushTrack(false); }, 20000);
    tickNow();
  }
})();
