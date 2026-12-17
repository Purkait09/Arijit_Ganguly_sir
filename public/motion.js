/*
 * Scroll motion for the public website. Plain JavaScript with no dependencies, so it also runs
 * on the static (GitHub Pages) export.
 *  - [data-split] headings: letters rise in when the heading enters the viewport
 *  - [data-reveal] blocks: a gentle fade-in
 *  - [data-count] numbers: count up once (shown through a CSS counter)
 *  - [data-pscroll] programme list: the arrow and highlight follow the scroll position
 *  - --scroll on <html>: page progress, drawn by the edge ruler
 *  - [data-form] subject forms: animated only while on screen and while the tab is visible;
 *    their phase also follows the scroll, and on desktop they drift slightly with the pointer
 *  - [data-clock]: India time, shown through a data attribute (the markup text is untouched)
 * Native scrolling is never taken over. With reduced motion everything is shown at once and the
 * forms stay as drawn on the server.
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
    d.querySelectorAll('[data-form]').forEach(function (f) {
      if (f.__mf) return; // own flag: forms also carry data-reveal, handled above
      f.__mf = 1;
      if (still) return;
      f.__speed = parseFloat(f.getAttribute('data-speed')) || 1;
      f.__depth = parseFloat(f.getAttribute('data-depth')) || 0;
      f.__seed = Math.random() * 10;
      forms.push(f);
      formIO.observe(f);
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

  /* ── Subject forms ─────────────────────────────────────── */
  var forms = [], running = false, px = 0, py = 0, tx = 0, ty = 0;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var formIO = still ? null : new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.__vis = e.isIntersecting; });
    start();
  }, { rootMargin: '80px' });
  if (fine && !still) {
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX / window.innerWidth - 0.5; ty = e.clientY / window.innerHeight - 0.5; start();
    }, { passive: true });
  }
  d.addEventListener('visibilitychange', start);
  function start() { if (!running && !d.hidden) { running = true; requestAnimationFrame(frame); } }
  function num(v) { return Math.round(v * 100) / 100; }

  function frame(ts) {
    var any = false;
    px += (tx - px) * 0.06; py += (ty - py) * 0.06;
    var sy = window.scrollY;
    forms = forms.filter(function (f) { return f.isConnected; });
    forms.forEach(function (f) {
      if (!f.__vis) return;
      any = true;
      var t = (ts / 1000) * 0.6 * f.__speed + sy * 0.0016 + f.__seed;
      draw(f, t);
      if (f.__depth) f.style.translate = num(px * f.__depth) + 'px ' + num(py * f.__depth) + 'px';
    });
    if (any && !d.hidden) requestAnimationFrame(frame); else running = false;
  }

  function draw(f, t) {
    var kind = f.getAttribute('data-form');
    if (kind === 'orbit') {
      f.querySelectorAll('[data-orbit]').forEach(function (c, i) {
        var a = c.getAttribute('data-orbit').split(' ').map(Number);
        var th = a[2] + t * (1.1 + i * 0.25);
        c.setAttribute('cx', num(100 + a[0] * Math.cos(th)));
        c.setAttribute('cy', num(100 + a[1] * Math.sin(th)));
      });
    } else if (kind === 'lattice') {
      var g = f.querySelector('.f-spin');
      if (g) g.setAttribute('transform', 'rotate(' + num(t * 9) + ' 100 100)');
      var w = f.querySelector('[data-walk]');
      if (w) {
        var pts = w.__pts || (w.__pts = w.getAttribute('data-walk').split(' ').map(function (p) { return p.split(',').map(Number); }));
        var k = (t * 0.9) % pts.length, i0 = Math.floor(k), fr = k - i0, p0 = pts[i0], p1 = pts[(i0 + 1) % pts.length];
        w.setAttribute('cx', num(p0[0] + (p1[0] - p0[0]) * fr));
        w.setAttribute('cy', num(p0[1] + (p1[1] - p0[1]) * fr));
      }
    } else if (kind === 'helix') {
      var sl = f.querySelector('.f-slide');
      if (sl) sl.setAttribute('transform', 'translate(' + num(-((t * 22) % 100)) + ' 0)');
    } else if (kind === 'field') {
      var x0 = 100 + 55 * Math.sin(t * 0.8), y0 = 160 - Math.pow(x0 - 100, 2) / 55;
      var m = (-2 * (x0 - 100)) / 55, L = 62, dx = L / Math.sqrt(1 + m * m), dy = m * dx;
      var ln = f.querySelector('.f-tangent'), dot = f.querySelector('.f-tangent-dot');
      if (ln) { ln.setAttribute('x1', num(x0 - dx)); ln.setAttribute('y1', num(y0 - dy)); ln.setAttribute('x2', num(x0 + dx)); ln.setAttribute('y2', num(y0 + dy)); }
      if (dot) { dot.setAttribute('cx', num(x0)); dot.setAttribute('cy', num(y0)); }
    } else if (kind === 'graph') {
      var pos = [];
      f.querySelectorAll('[data-node]').forEach(function (n) {
        var a = n.getAttribute('data-node').split(' ').map(Number), i = a[2];
        var x = a[0] + 7 * Math.sin(t * (0.7 + i * 0.13) + i), y = a[1] + 7 * Math.cos(t * (0.6 + i * 0.11) + i * 1.7);
        pos[i] = [x, y];
        n.setAttribute('cx', num(x)); n.setAttribute('cy', num(y));
      });
      f.querySelectorAll('[data-edge]').forEach(function (e) {
        var ab = e.getAttribute('data-edge').split(' ').map(Number), a = pos[ab[0]], b = pos[ab[1]];
        if (!a || !b) return;
        e.setAttribute('x1', num(a[0])); e.setAttribute('y1', num(a[1])); e.setAttribute('x2', num(b[0])); e.setAttribute('y2', num(b[1]));
      });
    }
  }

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
  function onScroll() { if (!queued) { queued = true; requestAnimationFrame(tick); } start(); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  window.__motion = { scan: scan };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', scan); else scan();
})();
