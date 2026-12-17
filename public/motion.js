/*
 * Scroll motion for the public website. Plain JavaScript with no dependencies, so it also runs
 * on the static (GitHub Pages) export.
 *  - [data-split] headings: letters rise in when the heading enters the viewport
 *  - [data-reveal] blocks: a gentle fade-in
 *  - [data-count] numbers: count up once (shown through a CSS counter)
 *  - [data-pscroll] programme list: the arrow and highlight follow the scroll position
 *  - --scroll on <html>: page progress, drawn by the edge ruler
 *  - [data-clock]: India time, shown through a data attribute (the markup text is untouched)
 * The 3D subject models live in public/models.js.
 * Native scrolling is never taken over. With reduced motion everything is shown at once.
 */
(function () {
  var d = document, html = d.documentElement;
  if (window.__motion) { window.__motion.scan(); return; }
  html.classList.add('js', 'motion-ready');

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var still = reduce || !('IntersectionObserver' in window);
  if (still) html.classList.remove('motion');

  var scrollers = [];
  var io = still ? null : new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      if (el.hasAttribute('data-split')) el.classList.add('is-in');
      if (el.hasAttribute('data-reveal')) el.classList.add('is-visible');
      if (el.hasAttribute('data-count')) count(el);
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  function count(el) {
    var to = parseInt(el.getAttribute('data-count'), 10);
    if (!(to > 0)) return;
    var t0 = performance.now(), dur = 1400;
    (function step(t) {
      var p = Math.min(1, (t - t0) / dur);
      // Drawn by a CSS counter (see .exp-num) so the server-rendered text is never touched.
      el.style.setProperty('--n', String(Math.round(to * (1 - Math.pow(1 - p, 3)))));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  function scan() {
    d.querySelectorAll('[data-split],[data-reveal],[data-count]').forEach(function (el) {
      if (el.__m) return;
      el.__m = 1;
      if (still) {
        el.classList.add('is-in', 'is-visible');
        return;
      }
      io.observe(el);
    });
    scrollers = Array.prototype.slice.call(d.querySelectorAll('[data-pscroll]'));
    scrollers.forEach(function (s) {
      if (s.__m) return;
      s.__m = 1;
      // Keyboard: focusing a programme shows its details, wherever the page is scrolled.
      s.addEventListener('focusin', function (e) {
        var item = e.target.closest('.pscroll-item');
        if (item) setActive(s, +item.getAttribute('data-i'));
      });
    });
    clocks = Array.prototype.slice.call(d.querySelectorAll('[data-clock]'));
    clock();
    tick();
  }

  /* ── Clock ─────────────────────────────────────────────── */
  var clocks = [];
  function clock() {
    if (!clocks.length) return;
    var t;
    try { t = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }); } catch (e) { return; }
    clocks.forEach(function (c) { c.setAttribute('data-time', t); });
  }
  setInterval(clock, 20000);

  function setActive(s, idx) {
    if (s.__active === idx) return;
    s.__active = idx;
    s.querySelectorAll('.pscroll-item').forEach(function (li) {
      var i = +li.getAttribute('data-i');
      li.classList.toggle('is-active', i === idx);
      li.style.setProperty('--d', String(Math.min(3, Math.abs(i - idx))));
    });
    s.style.setProperty('--active', String(idx));
    s.setAttribute('data-active', String(idx));
  }

  var queued = false;
  function tick() {
    queued = false;
    var vh = window.innerHeight;
    var max = html.scrollHeight - vh;
    html.style.setProperty('--scroll', max > 0 ? (window.scrollY / max).toFixed(4) : '0');
    scrollers.forEach(function (s) {
      var track = s.querySelector('.pscroll-track'), pin = s.querySelector('.pscroll-pin');
      if (!track || !pin) return;
      var items = s.querySelectorAll('.pscroll-item').length;
      var r = track.getBoundingClientRect();
      var top = parseFloat(getComputedStyle(pin).top) || 0; // sticky offset (below the header)
      var span = r.height - pin.offsetHeight;
      var p = span > 0 ? Math.min(0.9999, Math.max(0, (top - r.top) / span)) : 0;
      s.style.setProperty('--p', p.toFixed(4));
      if (!s.contains(d.activeElement) || r.top > 0 || r.bottom < vh) setActive(s, Math.floor(p * items));
    });
  }
  function onScroll() { if (!queued) { queued = true; requestAnimationFrame(tick); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  window.__motion = { scan: scan };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', scan); else scan();
})();
