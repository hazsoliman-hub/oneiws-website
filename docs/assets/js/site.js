/* OneIWS · www.oneiws.com · v2
   Plain JavaScript, no dependencies. Settings live in config.js (window.ONEIWS). */
(function () {
  'use strict';

  var CFG = window.ONEIWS || {};
  var EMAIL = CFG.email || 'hazem.hassan@oneiws.com';
  var API = CFG.accessApi ? String(CFG.accessApi).replace(/\/+$/, '') : '';
  var OTP = !!API;
  var d = document, html = d.documentElement, body = d.body;
  if (OTP) html.classList.add('has-otp');

  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function on(el, ev, fn, opt) { if (el) el.addEventListener(ev, fn, opt || false); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, Math.max(0, ms)); }); }
  function mq(q) { return window.matchMedia ? window.matchMedia(q) : null; }
  var reduceQ = mq('(prefers-reduced-motion: reduce)');
  var reduce = !!(reduceQ && reduceQ.matches);
  var narrowQ = mq('(max-width: 1099px)');
  function isNarrow() { return !!(narrowQ && narrowQ.matches); }
  function smooth() { return reduce ? 'auto' : 'smooth'; }
  function firstName(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  function focusEl(el) { if (!el) return; try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }

  var ICON = {};
  var iconTpl = d.getElementById('icons');
  if (iconTpl) $$('[data-i]', iconTpl.content || iconTpl).forEach(function (s) { ICON[s.getAttribute('data-i')] = s.innerHTML; });
  ICON.spinner = (ICON.loader || '').replace('class="i"', 'class="i spin"');

  /* ---------------------------------------------------------------- dialogs */
  function openDialog(dlg, opener) {
    if (!dlg) return;
    dlg._opener = opener || d.activeElement;
    if (!dlg.open) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
    body.classList.add('lock');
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
      var o = dlg._opener;
      if (!dlg._noReturn && o && d.contains(o) && o.offsetParent !== null) focusEl(o);
      dlg._noReturn = false;
      var v = $('video', dlg); if (v) v.pause();
    });
    on(dlg, 'click', function (e) {
      if (e.target === dlg && /^(lightbox|video|signin)$/.test(dlg.id)) { closeDialog(dlg); return; }
      var c = e.target.closest('[data-close]');
      if (c && !c.matches('a[href^="#"]')) closeDialog(dlg);
    });
  });

  /* ------------------------------------------------- in-page links + scroll */
  function goTo(hash, push) {
    var t = hash === '#top' ? null : $(hash);
    if (deckOn && deckGoTo(t, push !== false ? hash : null)) { if (t) { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); focusEl(t); } return; }
    if (!t) window.scrollTo({ top: 0, behavior: smooth() });
    else t.scrollIntoView({ behavior: smooth(), block: 'start' });
    if (push !== false && history.pushState) history.pushState(null, '', hash === '#top' ? location.pathname + location.search : hash);
    if (t) { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); focusEl(t); }
  }

  on(d, 'click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var errLink = e.target.closest('.err-links a');
    if (errLink) {
      e.preventDefault();
      var f = d.getElementById(errLink.getAttribute('href').slice(1));
      if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: smooth() }); }
      return;
    }

    var opener = e.target.closest('[data-open]');
    if (opener) {
      e.preventDefault();
      var id = opener.getAttribute('data-open'), dlg = d.getElementById(id);
      openDialog(dlg, opener);
      if (id === 'menu') { opener.setAttribute('aria-expanded', 'true'); }
      else focusHeading(dlg);
      return;
    }

    var acc = e.target.closest('[data-access]');
    if (acc) { e.preventDefault(); onAccessTrigger(acc); return; }

    var vid = e.target.closest('[data-video]');
    if (vid) { e.preventDefault(); onVideoTrigger(vid); return; }

    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var hash = a.getAttribute('href');
    if (hash.length < 2 || (hash !== '#top' && !$(hash))) return;
    e.preventDefault();
    var inDlg = a.closest('dialog');
    if (inDlg) closeDialog(inDlg, true);
    if (a.hasAttribute('data-prefill')) prefillDemo(a.getAttribute('data-prefill'));
    goTo(hash);
  });

  // menu button state
  var menuDlg = d.getElementById('menu'), menuBtn = $('.menu-btn');
  on(menuDlg, 'close', function () { if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false'); });
  if (narrowQ && narrowQ.addEventListener) narrowQ.addEventListener('change', function () { if (!isNarrow()) closeDialog(menuDlg, true); });

  /* ------------------------------------------------------------ animations */
  var anims = $$('svg').filter(function (s) { return !s.ownerSVGElement && typeof s.pauseAnimations === 'function' && s.querySelector('animate, animateTransform, animateMotion'); });
  var userPaused = false, animBtn = $('.anim-toggle');
  function syncAnims() {
    anims.forEach(function (s) {
      var run = !reduce && !userPaused && !d.hidden && s._inView !== false;
      try { if (run) s.unpauseAnimations(); else s.pauseAnimations(); } catch (e) { /* ignore */ }
    });
  }
  function freezeAnims() { anims.forEach(function (s) { try { s.pauseAnimations(); s.setCurrentTime(0); } catch (e) { /* ignore */ } }); }
  if (reduce) freezeAnims();
  var motionBtns = $$('.anim-toggle, .motion-toggle');
  function setPaused(p) {
    userPaused = p;
    html.classList.toggle('anim-paused', p);
    motionBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', String(p));
      if (b.classList.contains('anim-toggle')) b.setAttribute('aria-label', p ? 'Play animation' : 'Pause animation');
      else { var l = $('.mt-l', b); if (l) l.textContent = p ? 'Play motion' : 'Pause motion'; }
    });
    syncAnims();
    if (typeof ecoSync === 'function') ecoSync();
  }
  motionBtns.forEach(function (b) {
    b.hidden = reduce;
    on(b, 'click', function () { setPaused(!userPaused); });
  });
  if ('IntersectionObserver' in window) {
    var aio = new IntersectionObserver(function (es) { es.forEach(function (en) { en.target._inView = en.isIntersecting; }); syncAnims(); });
    anims.forEach(function (s) { aio.observe(s); });
  }
  on(d, 'visibilitychange', syncAnims);
  if (reduceQ && reduceQ.addEventListener) reduceQ.addEventListener('change', function (e) {
    reduce = e.matches;
    motionBtns.forEach(function (b) { b.hidden = reduce; });
    if (reduce) freezeAnims(); else syncAnims();
  });

  /* ------------------------------------------------------- typing headlines */
  var typeEls = $$('[data-type]');
  function prepType(el) {
    if (el._n !== undefined) return;
    var label = el.textContent.replace(/\s+/g, ' ').trim(), i = 0;
    (function walk(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = d.createDocumentFragment();
          c.nodeValue.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(d.createTextNode(w)); return; }
            var wd = d.createElement('span'); wd.className = 'wd';
            w.split('').forEach(function (ch) { var sp = d.createElement('span'); sp.className = 'ch'; sp.style.setProperty('--i', i++); sp.textContent = ch; wd.appendChild(sp); });
            frag.appendChild(wd);
          });
          n.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
      });
    })(el);
    el._n = i;
    el.setAttribute('aria-label', label);
    $$('.wd', el).forEach(function (w) { w.setAttribute('aria-hidden', 'true'); });
    el.classList.add('t-prep');
  }
  function typeIn(scope) {
    var el = scope && (scope.matches && scope.matches('[data-type]') ? scope : $('[data-type]', scope));
    if (!el) return;
    prepType(el);
    if (reduce || userPaused) { el.classList.remove('t-wait', 't-run'); return; }
    el.classList.remove('t-run');
    el.classList.add('t-wait');
    void el.offsetWidth;
    el.classList.remove('t-wait');
    el.classList.add('t-run');
  }
  typeEls.forEach(prepType);
  if (!reduce) typeEls.forEach(function (el) { el.classList.add('t-wait'); });
  if ('IntersectionObserver' in window) {
    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting && !html.classList.contains('deck')) { typeIn(en.target); tio.unobserve(en.target); } });
    }, { threshold: 0.4 });
    typeEls.forEach(function (el) { tio.observe(el); });
  } else typeEls.forEach(function (el) { el.classList.remove('t-wait'); });

  /* ---------------------------------------------------------------- reveal */
  var reveals = $$('.reveal');
  if (!reduce && 'IntersectionObserver' in window) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); rio.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
    reveals.forEach(function (el) { rio.observe(el); });
  } else reveals.forEach(function (el) { el.classList.add('in'); });

  /* ------------------------------------------------ toggles and accordions */
  var ba = $('.ba');
  $$('[data-ba]').forEach(function (b) {
    on(b, 'click', function () {
      ba.setAttribute('data-view', b.getAttribute('data-ba'));
      $$('[data-ba]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    });
  });
  $$('[data-eco]').forEach(function (b) {
    on(b, 'click', function () {
      var v = b.getAttribute('data-eco');
      $$('[data-eco]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $$('[data-eco-view]').forEach(function (p) { p.hidden = p.getAttribute('data-eco-view') !== v; });
    });
  });
  // one group open at a time (for browsers without <details name>)
  $$('details[name]').forEach(function (det) {
    on(det, 'toggle', function () {
      if (!det.open) return;
      $$('details[name="' + det.getAttribute('name') + '"]').forEach(function (o) { if (o !== det && o.open) o.open = false; });
    });
  });

  /* ------------------------------------------------------- One WS AI demo */
  var steps = $$('.steps .step'), slides = $$('#slides .slide'), slidesWrap = d.getElementById('slides');
  var progress = $('.steps .progress'), countEl = $('.pager [data-count]'), dots = $$('.pager .dots-row i');
  var cur = 0;
  function indicate(i) {
    cur = i;
    steps.forEach(function (s, k) {
      var act = k === i;
      s.setAttribute('aria-selected', String(act));
      s.tabIndex = act ? 0 : -1;
      s.classList.toggle('done', k < i);
    });
    slides.forEach(function (s, k) { s.classList.toggle('active', k === i); });
    if (progress) progress.style.setProperty('--p', (i / (slides.length - 1)).toFixed(4));
    dots.forEach(function (dt, k) { dt.classList.toggle('on', k === i); });
    if (countEl) countEl.textContent = 'Step ' + (i + 1) + ' of ' + slides.length;
  }
  function scrollToSlide(i) {
    var s = slides[i]; if (!s || !slidesWrap) return;
    var padL = parseFloat(getComputedStyle(slidesWrap).paddingLeft) || 0;
    slidesWrap.scrollTo({ left: s.offsetLeft - padL, behavior: smooth() });
  }
  function goStep(i, focusTarget) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    indicate(i);
    if (isNarrow()) scrollToSlide(i);
    if (focusTarget === 'tab') focusEl(steps[i]);
    else if (focusTarget === 'btn') focusEl($('[data-step="next"], [data-step="first"]', slides[i]));
  }
  steps.forEach(function (s, i) {
    on(s, 'click', function () { goStep(i); });
    on(s, 'keydown', function (e) {
      var k = e.key, n = steps.length, t = null;
      if (k === 'ArrowRight' || k === 'ArrowDown') t = (i + 1) % n;
      else if (k === 'ArrowLeft' || k === 'ArrowUp') t = (i - 1 + n) % n;
      else if (k === 'Home') t = 0;
      else if (k === 'End') t = n - 1;
      if (t === null) return;
      e.preventDefault(); goStep(t, 'tab');
    });
  });
  $$('[data-step]').forEach(function (b) {
    on(b, 'click', function () {
      var a = b.getAttribute('data-step');
      goStep(a === 'next' ? cur + 1 : a === 'prev' ? cur - 1 : 0, 'btn');
    });
  });
  $$('[data-slide]').forEach(function (b) {
    on(b, 'click', function () { goStep(cur + (b.getAttribute('data-slide') === 'next' ? 1 : -1)); });
  });
  var slideQueued = false;
  on(slidesWrap, 'scroll', function () {
    if (!isNarrow() || slideQueued) return;
    slideQueued = true;
    requestAnimationFrame(function () {
      slideQueued = false;
      var left = slidesWrap.getBoundingClientRect().left + (parseFloat(getComputedStyle(slidesWrap).paddingLeft) || 0);
      var best = 0, bestD = Infinity;
      slides.forEach(function (s, k) { var dd = Math.abs(s.getBoundingClientRect().left - left); if (dd < bestD) { bestD = dd; best = k; } });
      if (best !== cur) indicate(best);
    });
  }, { passive: true });
  indicate(0);
  // in carousel mode the strip itself scrolls, so keyboard users need to reach it
  function carouselA11y() {
    if (!slidesWrap) return;
    if (isNarrow()) { slidesWrap.tabIndex = 0; slidesWrap.setAttribute('role', 'region'); slidesWrap.setAttribute('aria-label', 'One WS AI, step by step. Scroll sideways for the next step.'); }
    else { slidesWrap.removeAttribute('tabindex'); slidesWrap.removeAttribute('role'); slidesWrap.removeAttribute('aria-label'); }
  }
  carouselA11y();
  if (narrowQ && narrowQ.addEventListener) narrowQ.addEventListener('change', carouselA11y);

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
  function fieldsOf(form) {
    return $$('[data-err]', form).filter(function (el) { return !el.closest('[hidden]') && el.getClientRects().length; });
  }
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
    showAlert(form, text, bad);
    return false;
  }
  function liveValidate(form) {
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
  function mailto(subject, lines) {
    var bodyText = lines.join('\r\n');
    if (bodyText.length > 1800) bodyText = bodyText.slice(0, 1790) + '…';
    return 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyText);
  }
  // selects that show a placeholder until a choice is made
  $$('select.placeholder').forEach(function (s) {
    function upd() { s.classList.toggle('placeholder', !s.value); }
    on(s, 'change', upd); upd();
  });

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
    return mailto('OneIWS demo request · ' + v.organization, [
      'Hello OneIWS team,', '', "I'd like to book a demo of OneIWS.", '',
      'Name: ' + v.name, 'Business email: ' + v.email, 'Organization: ' + v.organization, 'Job title: ' + v.title,
      'Area of interest: ' + v.area, 'Preferred meeting date: ' + (dt ? fmtShort(dt) : 'Flexible'), '',
      'Message:', v.message || '(none)', '', 'Sent from the Book a Demo form on www.oneiws.com'
    ]);
  }
  function demoSuccess(v) {
    var dt = parseDate(v.date);
    var n = firstName(v.name), mailed = !CFG.demoApi;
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
  if (demo && /[?&]topic=security(&|$)/.test(location.search)) setTimeout(function () { prefillDemo('security'); }, 0);
  if (demo) {
    if (CFG.demoApi) $$('[data-mailnote]', demo).forEach(function (el) { el.hidden = true; });
    liveValidate(demo);
    on(demo, 'submit', function (e) {
      e.preventDefault();
      if (!validate(demo)) return;
      var v = values(demo), t0 = Date.now(), url = '';
      if (!CFG.demoApi) {
        url = demoMail(v);
        $$('[data-mailagain]', demoOk).forEach(function (a) { a.href = url; });
        launchMail(url);
      }
      busy(demo, true, CFG.demoApi ? 'Sending your request…' : 'Opening your email app…');
      var send = CFG.demoApi
        ? fetch(CFG.demoApi, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(v) })
            .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); })
        : Promise.resolve();
      send.then(function () { return wait(600 - (Date.now() - t0)); })
        .then(function () { busy(demo, false); demoSuccess(v); })
        .catch(function () {
          wait(600 - (Date.now() - t0)).then(function () {
            busy(demo, false);
            showAlert(demo, "We couldn't send your request. Please try again, or email " + EMAIL + '.');
            var lbl = $('[data-submit] [data-label]', demo); if (lbl) lbl.textContent = 'Try again';
          });
        });
    });
    on($('[data-again]', demoOk), 'click', function () {
      demo.reset(); demo._tried = false; hideAlert(demo);
      fieldsOf(demo).forEach(function (el) { setErr(el, ''); });
      if (dateEl) dateEl.classList.add('empty');
      var lbl = $('[data-submit] [data-label]', demo); if (lbl) lbl.textContent = 'Book a Demo';
      demoOk.hidden = true; demo.hidden = false;
      focusEl(d.getElementById('df-name'));
    });
  }
  function prefillDemo(kind) {
    if (kind !== 'security') return;
    var area = d.getElementById('df-area'), msg = d.getElementById('df-msg');
    if (area && !area.value) area.value = 'Hosting, security and integrations';
    if (msg && !msg.value) msg.value = 'Please include the security documentation for our deployment.';
  }
  function prefillDemoFrom(v) {
    var map = { name: 'df-name', email: 'df-email', company: 'df-org', title: 'df-title' };
    Object.keys(map).forEach(function (k) { var el = d.getElementById(map[k]); if (el && !el.value && v[k]) el.value = v[k]; });
  }

  /* ------------------------------------------------- product tour + access */
  var accDlg = d.getElementById('access');
  var panes = {};
  $$('[data-pane]', accDlg).forEach(function (p) { panes[p.getAttribute('data-pane')] = p; });
  var unlocked = false, session = null;
  var st = { requestId: null, channel: 'email', sentTo: '', expiresAt: 0, resendAt: 0, expired: false, details: null, tick: null };

  function showPane(name) {
    Object.keys(panes).forEach(function (k) { panes[k].hidden = k !== name; });
    var h = $('h2', panes[name]);
    if (h) { if (!h.id) h.id = 'ac-h-' + name; accDlg.setAttribute('aria-labelledby', h.id); }
    if (name !== 'code') focusHeading(panes[name]);
  }
  function openAccess(mode, opener) {
    showPane(mode === 'returning' && OTP ? 'returning' : 'details');
    openDialog(accDlg, opener);
  }
  function toTour() { if (d.getElementById('tour')) goTo('#tour', false); else window.location.href = '/product-tour/'; }
  function onAccessTrigger(el) {
    if (unlocked) {
      var area = el.getAttribute('data-area');
      if (area && d.getElementById('tour')) selectArea(area, true); else toTour();
      return;
    }
    openAccess(el.getAttribute('data-access'), el);
  }
  function onVideoTrigger(el) {
    if (unlocked && session && session.tour && session.tour.video) { openVideo(el); return; }
    if (unlocked) { toTour(); return; }
    openAccess('details', el);
  }
  $$('[data-goto]', accDlg).forEach(function (b) {
    on(b, 'click', function () { stopTimers(); showPane(b.getAttribute('data-goto')); });
  });

  // request by email (no verification service configured)
  function accessMail(v) {
    return mailto('OneIWS product tour access · ' + v.company, [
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
  var expEl = $('[data-expiry]', accDlg), resendBtn = $('[data-resend]', accDlg), switchBtn = $('[data-switch-channel]', accDlg);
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
    var sms = st.channel === 'sms';
    $('[data-code-title]', codeForm).textContent = sms ? 'Check your phone' : 'Check your email';
    $('[data-ch-icon="email"]', codeForm).hidden = sms;
    $('[data-ch-icon="sms"]', codeForm).hidden = !sms;
    var p = $('[data-sent-to]', codeForm).parentNode;
    p.innerHTML = isReturning
      ? 'If <b data-sent-to>' + esc(st.sentTo) + '</b> is registered, we sent a 6-digit code to it. Enter it below to confirm it\'s you.'
      : 'We sent a 6-digit code to <b data-sent-to>' + esc(st.sentTo) + '</b>. Enter it below to confirm it\'s you.';
    if (!p.id) p.id = 'ac-code-desc';
    $('.otp', codeForm).setAttribute('aria-describedby', p.id);
    switchBtn.textContent = sms ? 'Send it by email instead' : 'Send it by SMS instead';
    switchBtn.hidden = !!isReturning;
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
    var ch = v.channel || 'email';
    api('/start', { name: v.name, title: v.title, company: v.company, size: v.size, email: v.email, mobile: v.mobile, channel: ch, consent: !!v.consent })
      .then(function (j) { busy(f, false); afterSend(f, j, ch, ch === 'sms' ? v.mobile : v.email, false); })
      .catch(function () { busy(f, false); sendFailed(f, null); });
  });
  liveValidate(panes.returning);
  on(panes.returning, 'submit', function (e) {
    e.preventDefault();
    var f = panes.returning;
    if (!validate(f)) return;
    var v = values(f), ch = v.channel || 'email';
    busy(f, true, 'Sending code…');
    api('/returning', { contact: v.contact, channel: ch })
      .then(function (j) { busy(f, false); afterSend(f, j, ch, v.contact, true); })
      .catch(function () { busy(f, false); sendFailed(f, null); });
  });
  function resend(channel) {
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
  }
  on(resendBtn, 'click', function () { resend(); });
  on(switchBtn, 'click', function () {
    var ch = st.channel === 'sms' ? 'email' : 'sms';
    if (st.details) st.sentTo = ch === 'sms' ? st.details.mobile : st.details.email;
    resend(ch);
  });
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
  function fmtUntil(iso) {
    var dt = iso ? new Date(iso) : new Date(Date.now() + 30 * 864e5);
    if (isNaN(dt)) dt = new Date(Date.now() + 30 * 864e5);
    return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function accessSuccess(j) {
    var p = panes.success, n = firstName(j.name || (st.details && st.details.name));
    $('h2', p).textContent = n ? "You're in, " + n + '.' : "You're in.";
    var ch = j.channel || st.channel;
    $('[data-verified-by]', p).textContent = 'Verified by ' + (ch === 'sms' ? 'SMS' : 'email') + ' · ' + (j.contact || st.sentTo);
    $('[data-until]', p).textContent = 'Access on this device until ' + fmtUntil(j.until);
    if (j.visitor) prefillDemoFrom(j.visitor);
    showPane('success');
  }
  on($('[data-start-tour]', accDlg), 'click', function () {
    closeDialog(accDlg, true);
    if (!d.getElementById('tour')) { window.location.href = '/product-tour/'; return; }
    goTo('#tour', false);
    var t = $('.tour-tab[aria-selected="true"]');
    if (t && !isNarrow()) focusEl(t);
  });

  // unlocked tour (screens arrive from the verification service as short-lived links)
  var tourRoot = d.getElementById('tour-root'), tabsEl = d.getElementById('tour-tabs'), stage = d.getElementById('tour-stage');
  var liveEl = tourRoot && $('.tour-live', tourRoot);
  var AREAS = $$('.tour-tab', tabsEl).map(function (b) {
    return { id: b.getAttribute('data-area'), btn: b, title: $('.tt-title', b).textContent, desc: $('.tt-desc', b).textContent };
  });
  var area = 'cc';
  // the Executive AI Command Center is open to everyone; the other areas arrive after verification
  var PUBLIC = { cc: { src: '/assets/img/tour/command-center-1200.webp?v=2', full: '/assets/img/tour/command-center-2400.webp?v=2',
    alt: 'Executive AI Command Center with sample data: priorities, five strategic views and the One WS AI assistant',
    caption: 'Open to everyone. Sample data. Select the screen to enlarge it.' } };
  function screens() { var s = (session && session.tour && session.tour.screens) || {}, o = {}, k; for (k in PUBLIC) o[k] = PUBLIC[k]; for (k in s) o[k] = s[k]; return o; }
  function areaOf(id) { for (var i = 0; i < AREAS.length; i++) if (AREAS[i].id === id) return AREAS[i]; return AREAS[0]; }
  function selectArea(id, focus) {
    area = id;
    var s = screens()[id] || {}, a = areaOf(id);
    AREAS.forEach(function (x) {
      var act = x.id === id;
      x.btn.setAttribute('aria-selected', String(act));
      x.btn.tabIndex = act ? 0 : -1;
    });
    stage.setAttribute('aria-labelledby', a.btn.id);
    var scr = $('.screen', stage), img = $('img', scr), ring = $('.ring', scr);
    var live = $('.cc-live', stage); if (live) live.hidden = id !== 'cc'; scr.hidden = id === 'cc';
    var fresh = img.cloneNode(false);
    fresh.removeAttribute('srcset'); fresh.removeAttribute('sizes');
    fresh.src = s.src || ''; fresh.alt = s.alt || a.title + ', sample data';
    img.replaceWith(fresh);
    if (s.ring && s.ring.length === 4) {
      ring.hidden = false;
      ring.style.left = s.ring[0] + '%'; ring.style.top = s.ring[1] + '%';
      ring.style.width = s.ring[2] + '%'; ring.style.height = s.ring[3] + '%';
    } else ring.hidden = true;
    scr.setAttribute('aria-label', 'Enlarge ' + a.title);
    var orbEl = $('.orb-live', scr); if (orbEl) orbEl.hidden = id !== 'cc';
    $('[data-address]', stage).innerHTML = (ICON.lock || '') + esc(a.title);
    var cap = $('[data-caption]', stage);
    if (cap) cap.innerHTML = '<span class="tile tile-28">' + (ICON['shield-check'] || '') + '</span><span>' + esc(s.caption || 'Sample data. Select the screen to enlarge it.') + '</span>';
    if (focus) focusEl(a.btn);
  }
  function unlock(j) {
    session = j; unlocked = true;
    if (!tourRoot || !tabsEl || !stage) return;
    if (tourRoot.classList.contains('is-unlocked')) { selectArea(area, false); return; }
    tourRoot.classList.add('is-unlocked');
    tabsEl.setAttribute('role', 'tablist');
    tabsEl.setAttribute('aria-orientation', 'vertical');
    stage.setAttribute('role', 'tabpanel');
    AREAS.forEach(function (a, i) {
      a.btn.removeAttribute('data-access');
      a.btn.setAttribute('role', 'tab');
      a.btn.id = 'tt-' + a.id;
      a.btn.setAttribute('aria-controls', 'tour-stage');
      on(a.btn, 'click', function () { selectArea(a.id); });
      on(a.btn, 'keydown', function (e) {
        var n = AREAS.length, t = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') t = (i + 1) % n;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') t = (i - 1 + n) % n;
        else if (e.key === 'Home') t = 0;
        else if (e.key === 'End') t = n - 1;
        if (t === null) return;
        e.preventDefault(); selectArea(AREAS[t].id, true);
      });
    });
    var scr = $('.screen', stage);
    if (!scr) {
      scr = d.createElement('button');
      scr.type = 'button'; scr.className = 'screen';
      scr.innerHTML = '<img alt=""><span class="ring" hidden></span><span class="enlarge" aria-hidden="true">' + (ICON['maximize-2'] || '') + '</span>';
      $('.window', stage).appendChild(scr);
    }
    scr.removeAttribute('data-public');
    AREAS[0].btn.removeAttribute('aria-current');
    on(scr, 'click', function () { openLightbox(area, scr); });
    var sc = screens();
    liveEl.innerHTML = '<div class="tcards" role="list" aria-label="Product areas">' + AREAS.map(function (a, i) {
      var s = sc[a.id] || {};
      return '<div class="tcard" role="listitem" aria-label="' + (i + 1) + ' of ' + AREAS.length + ': ' + esc(a.title) + '">'
        + '<button type="button" class="screen" data-full="' + a.id + '" aria-label="Enlarge ' + esc(a.title) + '"><img loading="lazy" src="' + esc(s.src || '') + '" alt="' + esc(s.alt || a.title + ', sample data') + '">'
        + '<span class="enlarge" aria-hidden="true">' + (ICON['maximize-2'] || '') + '</span></button>'
        + '<span class="tt-title">' + esc(a.title) + '</span><span class="tt-desc">' + esc(a.desc) + '</span></div>';
    }).join('') + '</div>';
    liveEl.hidden = false;
    $$('[data-full]', liveEl).forEach(function (b) { on(b, 'click', function () { openLightbox(b.getAttribute('data-full'), b); }); });
    $$('[data-access="returning"]').forEach(function (b) { b.hidden = true; });
    selectArea(area, false);
  }
  function openLightbox(id, opener) {
    var s = screens()[id] || {}, a = areaOf(id), lb = d.getElementById('lightbox');
    d.getElementById('lb-title').textContent = a.title + ' · sample data';
    var img = $('img', lb); img.src = s.full || s.src || ''; img.alt = s.alt || a.title + ', sample data';
    var lbOrb = $('.orb-live', lb); if (lbOrb) lbOrb.hidden = id !== 'cc';
    openDialog(lb, opener);
    focusEl($('[data-close]', lb));
  }
  function openVideo(opener) {
    var v = session.tour.video, dlg = d.getElementById('video'), frame = $('.video-frame', dlg);
    if (!$('video', frame)) {
      frame.innerHTML = '<video controls playsinline preload="metadata" crossorigin="anonymous"' + (v.poster ? ' poster="' + esc(v.poster) + '"' : '') + '>'
        + '<source src="' + esc(v.src) + '" type="' + esc(v.type || 'video/mp4') + '">'
        + (v.captions ? '<track kind="captions" srclang="en" label="English" src="' + esc(v.captions) + '" default>' : '')
        + '</video>';
    }
    var tr = $('[data-transcript]', dlg);
    if (v.transcript) { tr.href = v.transcript; tr.hidden = false; }
    openDialog(dlg, opener);
    focusEl($('[data-close]', dlg));
  }
  $$('[data-public]').forEach(function (b) { on(b, 'click', function () { if (!unlocked) openLightbox(b.getAttribute('data-public'), b); }); });
  AREAS.forEach(function (a) { if (!a.btn.hasAttribute('data-access')) on(a.btn, 'click', function () { if (!unlocked) { var s = $('.screen', stage); if (s) focusEl(s); } }); });
  if (OTP) api('/session').then(function (j) {
    if (!j.ok) return;
    if (j.visitor) prefillDemoFrom(j.visitor);
    if (j.tour) unlock(j);
  }).catch(function () { /* stay locked */ });


  /* ------------------------------------------- desktop screens, no scrolling */
  var PAGES = [['/', 'Home'], ['/platform/', 'Platform'], ['/one-ws-ai/', 'One WS AI'], ['/product-tour/', 'Product Tour'], ['/business-value/', 'Business Value'],
    ['/editions/', 'Editions'], ['/security/', 'Security'], ['/about/', 'About Us'], ['/book-a-demo/', 'Book a Demo']];
  var deckQ = mq('(min-width: 1180px) and (min-height: 600px) and (pointer: fine)');
  var stageEl = d.getElementById('stage'), mainEl = d.getElementById('main');
  var SCREENS = $$('main [data-screen]').map(function (el) {
    return { el: el, name: el.getAttribute('data-screen'), section: el.tagName === 'SECTION' ? el : el.closest('section') };
  });
  var pageIdx = (function () {
    var path = location.pathname.replace(/index\.html$/, '');
    if (path.charAt(path.length - 1) !== '/') path += '/';
    for (var i = 0; i < PAGES.length; i++) if (PAGES[i][0] === path) return i;
    return -1;
  })();
  var deckOn = false, scr = 0, dotsEl = d.getElementById('deck-dots'), prevBtn = d.getElementById('deck-prev'), nextBtn = d.getElementById('deck-next');
  var footEl = d.getElementById('site-footer'), footOpen = $('.fl-open'), footScrim = d.getElementById('foot-scrim');
  var activeTab = $('.nav-links a.active') || $('.nav-actions .btn[aria-current]'), segsEl = null;

  /* Ecosystem wires: redrawn for the stretched map (columns grow in proportion, the hub keeps its size) */
  function ecoStretch(E) {
    var svg = d.querySelector('.eco-wires');
    if (!svg) return;
    var k = 1 + E / 1152, W = 1152 * k, L = 372 * k, R = 780 * k, C = W / 2;
    svg.setAttribute('viewBox', '0 0 ' + W.toFixed(1) + ' 423');
    $$('path.w', svg).forEach(function (p) {
      var o = p.getAttribute('data-d') || p.getAttribute('d');
      p.setAttribute('data-d', o);
      var i = 0;
      p.setAttribute('d', o.replace(/-?\d+(\.\d+)?/g, function (n) {
        var v = parseFloat(n), isX = (i++ % 2 === 0);
        if (!isX) return n;
        if (v <= 576) return (L + (v - 372) * ((C - 116) - L) / 88).toFixed(1);
        return (R - (780 - v) * (R - (C + 116)) / 88).toFixed(1);
      }));
    });
  }
  function deckScale() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var s = Math.min(vw / 1440, vh / 900), floor = Math.min(vw / 1440, 0.82);
    if (s < floor) s = floor;
    var tall = 900 * s > vh + 1;
    // wide monitors: the stage grows sideways (up to 2200 design px) instead of leaving empty gutters
    var W = Math.max(1440, Math.min(2200, vw / s)), E = W - 1440;
    html.classList.toggle('deck-scroll', tall);
    html.style.setProperty('--s', s.toFixed(4));
    html.style.setProperty('--sw', W.toFixed(1) + 'px');
    html.style.setProperty('--E', E.toFixed(1) + 'px');
    ecoStretch(E);
    html.style.setProperty('--stage-top', tall ? '0px' : ((vh - 900 * s) / 2).toFixed(1) + 'px');
    d.body.style.height = tall ? Math.ceil(900 * s) + 'px' : '';
  }
  /* Desktop: the stage is scaled as a whole. Tablets and phones: the three fixed-size visuals
     (hero mark, challenge diagrams, Command Center window) are zoomed to the width available. */
  var FIT = [['.hero-stage', 520, 520], ['.mac .ill', 528, 528], ['.tour-stage .window', 764, 580]];
  function fitScreen() {
    FIT.forEach(function (f) {
      d.querySelectorAll(f[0]).forEach(function (el) {
        el.setAttribute('data-fit', '');
        if (deckOn) { el.style.zoom = ''; return; }
        var w = window.innerWidth <= 760 ? f[2] : f[1];
        var p = el.parentElement, cs = getComputedStyle(p);
        var avail = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        el.style.zoom = avail > 0 && avail < w ? (avail / w).toFixed(4) : '';
      });
    });
  }
  function screenLabel(i) { return SCREENS[i] ? SCREENS[i].name : ''; }
  function showScreen(i, push, keepFocus) {
    if (!SCREENS.length) return;
    i = Math.max(0, Math.min(SCREENS.length - 1, i));
    var changed = i !== scr; scr = i;
    var S = SCREENS[i];
    $$('main > section').forEach(function (sec) { sec.classList.toggle('deck-on', sec === S.section); });
    SCREENS.forEach(function (x) { if (x.el !== x.section) x.el.classList.toggle('is-current', x === S); });
    SCREENS.forEach(function (x) { if (x.section !== S.section) { x.section.style.zoom = ''; x.section.style.removeProperty('--maxw'); } });
    mainEl.scrollTop = 0;
    // the dots, the header segments and the arrows
    $$('button', dotsEl).forEach(function (b, k) { b.setAttribute('aria-current', String(k === i)); });
    if (segsEl) $$('i', segsEl).forEach(function (s, k) { s.classList.toggle('on', k === i); });
    var hasPrev = i > 0 || pageIdx > 0, hasNext = i < SCREENS.length - 1 || (pageIdx > -1 && pageIdx < PAGES.length - 1);
    prevBtn.hidden = !hasPrev; nextBtn.hidden = !hasNext;
    $('.da-t', prevBtn).textContent = i > 0 ? screenLabel(i - 1) : (pageIdx > 0 ? PAGES[pageIdx - 1][1] : '');
    $('.da-t', nextBtn).textContent = i < SCREENS.length - 1 ? screenLabel(i + 1) : (pageIdx > -1 && pageIdx < PAGES.length - 1 ? PAGES[pageIdx + 1][1] : '');
    prevBtn.setAttribute('aria-label', 'Back: ' + $('.da-t', prevBtn).textContent);
    nextBtn.setAttribute('aria-label', 'Next: ' + $('.da-t', nextBtn).textContent);
    if (push !== null && history.replaceState) {
      var sp = location.search.replace(/^\?/, '').split('&').filter(function (x) { return x && !/^s=/.test(x); });
      if (i > 0) sp.push('s=' + (i + 1));
      var url = location.pathname + (sp.length ? '?' + sp.join('&') : '') + (typeof push === 'string' ? push : (push === true ? '' : location.hash));
      if (push === true || typeof push === 'string') history.pushState({ s: i }, '', url); else history.replaceState({ s: i }, '', url);
    }
    typeIn(S.section);
    syncAnims();
    ecoSync();
    if (changed && !keepFocus) {
      var h = $('h1, h2, h3', S.el) || S.el;
      if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
      focusEl(h);
    }
  }
  function step(dir) {
    var n = scr + dir;
    if (n >= 0 && n < SCREENS.length) { showScreen(n, true); return; }
    if (pageIdx < 0) return;
    var p = PAGES[pageIdx + dir];
    if (p) location.href = p[0] + (dir < 0 ? '?s=last' : '');
  }
  function deckGoTo(t, hash) {
    if (!t) { showScreen(0, hash ? true : null); return true; }
    for (var i = 0; i < SCREENS.length; i++) {
      if (SCREENS[i].el.contains(t) || t.contains(SCREENS[i].el)) { showScreen(i, hash ? true : null, true); return true; }
    }
    return false;
  }
  function setFoot(open) {
    if (!footEl) return;
    footEl.classList.toggle('open', open);
    footScrim.hidden = !open;
    footOpen.setAttribute('aria-expanded', String(open));
    if (open) focusEl($('a', footEl)); else if (d.activeElement && footEl.contains(d.activeElement)) focusEl(footOpen);
  }
  function startScreen() {
    var m = /[?&]s=(\d+|last)/.exec(location.search), i = 0;
    if (m) i = m[1] === 'last' ? SCREENS.length - 1 : parseInt(m[1], 10) - 1;
    var t = location.hash && location.hash.length > 1 ? d.getElementById(location.hash.slice(1)) : null;
    if (t) for (var k = 0; k < SCREENS.length; k++) if (SCREENS[k].el.contains(t)) i = k;
    return i;
  }
  function deckEnable(onNow) {
    if (onNow === deckOn) return;
    deckOn = onNow;
    html.classList.toggle('deck', onNow);
    html.classList.toggle('deck-ready', onNow);
    if (onNow) {
      deckScale();
      scr = -1;
      showScreen(startScreen(), false, true);
    } else {
      $$('main > section').forEach(function (sec) { sec.classList.remove('deck-on'); });
      html.classList.remove('deck-scroll'); d.body.style.height = '';
      html.style.removeProperty('--E'); html.style.removeProperty('--sw'); ecoStretch(0);
      SCREENS.forEach(function (x) { x.el.classList.remove('is-current'); });
      setFoot(false);
      prevBtn.hidden = nextBtn.hidden = true;
      syncAnims(); ecoSync();
    }
    fitScreen();
  }
  if (SCREENS.length && stageEl) {
    // dots in the footer line and one segment per screen under the active tab
    dotsEl.innerHTML = SCREENS.map(function (x, k) { return '<button type="button" aria-label="Screen ' + (k + 1) + ' of ' + SCREENS.length + ': ' + esc(x.name) + '"></button>'; }).join('');
    $$('button', dotsEl).forEach(function (b, k) { on(b, 'click', function () { showScreen(k, true); }); });
    if (activeTab && activeTab.closest('.nav-links')) {
      segsEl = d.createElement('span'); segsEl.className = 'tab-segs'; segsEl.setAttribute('aria-hidden', 'true');
      segsEl.innerHTML = SCREENS.map(function () { return '<i></i>'; }).join('');
      activeTab.appendChild(segsEl);
    }
    on(prevBtn, 'click', function () { step(-1); });
    on(nextBtn, 'click', function () { step(1); });
    on(footOpen, 'click', function () { setFoot(!footEl.classList.contains('open')); });
    on(footScrim, 'click', function () { setFoot(false); });
    on($('.foot-close', footEl), 'click', function () { setFoot(false); });
    on(d, 'keydown', function (e) {
      if (!deckOn || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === 'Escape' && footEl.classList.contains('open')) { setFoot(false); return; }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if ($('dialog[open]') || footEl.classList.contains('open')) return;
      var tg = e.target;
      if (tg && tg.closest && tg.closest('input, textarea, select, [contenteditable], [role="tab"], [role="tablist"], [role="slider"], .lb-pane, .slides')) return;
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
    });
    // a firm wheel turn moves between the screens of this page
    var wheelAcc = 0, wheelLock = 0, wheelIdle;
    on(mainEl, 'wheel', function (e) {
      if (!deckOn || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (mainEl.scrollHeight > mainEl.clientHeight + 2 || html.classList.contains('deck-scroll')) return;
      if (e.target.closest && e.target.closest('.tour-tabs, .slides, textarea, select, .lb-pane')) return;
      var now = Date.now();
      clearTimeout(wheelIdle); wheelIdle = setTimeout(function () { wheelAcc = 0; }, 220);
      if (now < wheelLock) return;
      wheelAcc += e.deltaY;
      if (Math.abs(wheelAcc) < 60) return;
      var dir = wheelAcc > 0 ? 1 : -1; wheelAcc = 0;
      var n = scr + dir;
      if (n < 0 || n >= SCREENS.length) return;
      wheelLock = now + 900;
      showScreen(n, true);
    }, { passive: true });
    on(window, 'popstate', function () { if (deckOn) showScreen(startScreen(), null); });
    var rT;
    on(window, 'resize', function () {
      clearTimeout(rT);
      rT = setTimeout(function () { var want = !!(deckQ && deckQ.matches); if (want !== deckOn) deckEnable(want); else { if (deckOn) deckScale(); fitScreen(); } }, 80);
    });
    if (deckQ && deckQ.addEventListener) deckQ.addEventListener('change', function (e) { deckEnable(e.matches); });
    fitScreen();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(fitScreen);
    on(window, 'load', fitScreen);
  }

  /* ------------------------------------------- Platform: systems quick demo */
  var ecoSec = d.getElementById('ecosystem'), ecoMap = ecoSec && $('.eco-map', ecoSec), ecoWires = ecoSec && $('svg.wires', ecoSec);
  var ecoNodes = ecoMap ? $$('.eco-node', ecoMap) : [], ecoLines = ecoWires ? $$('line', ecoWires) : [];
  var ECO_STEPS = [[0, 2000, []], [1, 3200, [0]], [2, 3000, [6]], [3, 3600, [1, 2, 3, 4, 5, 7]], [4, 3200, [0, 1, 2, 3, 4, 5, 6, 7]]];
  var ecoT = null, ecoK = 0, ecoVisible = false;
  function ecoFire(lines) {
    lines.forEach(function (li, n) {
      $$('.pkt[data-line="' + li + '"]', ecoWires).forEach(function (g) {
        var k = +g.getAttribute('data-k');
        setTimeout(function () {
          if (!ecoT) return;
          $$('animate, animateMotion', g).forEach(function (a) { try { a.beginElement(); } catch (e) { /* ignore */ } });
        }, n * 120 + k * 650);
      });
    });
  }
  function ecoTick() {
    var st = ECO_STEPS[ecoK];
    ecoSec.setAttribute('data-demo', String(st[0]));
    ecoNodes.forEach(function (n, i) { n.classList.toggle('lit', st[2].indexOf(i) > -1); });
    ecoLines.forEach(function (l) { var i = +(l.getAttribute('class') || 'w-1').slice(1); l.classList.toggle('lit', st[2].indexOf(i) > -1); });
    ecoFire(st[2]);
    ecoT = setTimeout(function () { ecoK = (ecoK + 1) % ECO_STEPS.length; ecoTick(); }, st[1]);
  }
  function ecoSync() {
    if (!ecoSec || !ecoMap) return;
    var want = ecoVisible && !reduce && !userPaused && !d.hidden && !isNarrow()
      && (!deckOn || (SCREENS[scr] && SCREENS[scr].el.contains(ecoMap)));
    if (want && !ecoT) { html.classList.add('demo-on'); ecoK = 0; ecoT = -1; ecoTick(); }
    else if (!want && ecoT) {
      clearTimeout(ecoT); ecoT = null;
      html.classList.remove('demo-on');
      ecoSec.setAttribute('data-demo', '0');
      ecoNodes.forEach(function (n) { n.classList.remove('lit'); });
      ecoLines.forEach(function (l) { l.classList.remove('lit'); });
    }
  }
  if (ecoMap && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { es.forEach(function (en) { ecoVisible = en.isIntersecting; }); ecoSync(); }, { threshold: 0.35 }).observe(ecoMap);
    on(d, 'visibilitychange', ecoSync);
  }

  if (SCREENS.length && stageEl) deckEnable(!!(deckQ && deckQ.matches));

  /* ---------------------------------------------------- sticky mobile CTA */
  var sticky = d.getElementById('sticky-cta');
  var stickyFrom = d.getElementById('hero-ctas') || $('.hero-copy .display') || $('main .section-head');
  var stickyStop = $('.cta-band') || d.getElementById('demo');
  if (sticky && stickyFrom && 'IntersectionObserver' in window) {
    var passed = false, stopShown = false, stickyLink = $('a', sticky);
    var updSticky = function () {
      var show = passed && !stopShown;
      sticky.classList.toggle('show', show);
      sticky.setAttribute('aria-hidden', String(!show));
      stickyLink.tabIndex = show ? 0 : -1;
    };
    new IntersectionObserver(function (es) { es.forEach(function (en) { passed = !en.isIntersecting && en.boundingClientRect.top < 0; }); updSticky(); }).observe(stickyFrom);
    if (stickyStop) new IntersectionObserver(function (es) { es.forEach(function (en) { stopShown = en.isIntersecting; }); updSticky(); }).observe(stickyStop);
  }
})();
