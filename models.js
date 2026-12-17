/*
 * Loader for the 3D subject models. Every model figure ships with a pre-rendered poster image;
 * this script upgrades a figure to live 3D (public/models-engine.js, three.js) only when:
 *   - motion is allowed, WebGL works, Save-Data is off and the device has more than 2 GB memory,
 *   - the page has finished loading (and, on the Next.js site, React has hydrated),
 *   - the figure is near the viewport.
 * Figures:  data-model="atom"                  one model
 *           data-model="atom,benzene,…" data-mode="cycle"   hero: cycles every 4 s
 *           data-model="…"              data-mode="swap"    follows the nearest [data-active]
 * Only a <canvas> is added; markup text is never changed. Rendering pauses off screen and in
 * background tabs. Horizontal drags rotate a model; vertical swipes keep scrolling the page.
 */
(function () {
  var d = document, html = d.documentElement;

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  var lowMem = navigator.deviceMemory && navigator.deviceMemory <= 2;
  var gl = (function () { try { var c = d.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  if (reduce || conn.saveData || lowMem || !gl || !('IntersectionObserver' in window)) return;
  html.classList.add('models-live');

  var engineUrl = new URL('models-engine.js', (d.currentScript && d.currentScript.src) || import.meta.url).href;
  var engine = null, stages = [];

  function ready(cb) {
    var go = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(cb, { timeout: 1500 }); };
    var afterLoad = function () {
      // On the Next.js site, wait for React to hydrate before adding anything to its markup.
      if (!d.querySelector('script[src*="/_next/"]') || html.dataset.hydrated) return go();
      new MutationObserver(function (_m, o) { if (html.dataset.hydrated) { o.disconnect(); go(); } }).observe(html, { attributes: true });
    };
    if (d.readyState === 'complete') afterLoad(); else window.addEventListener('load', afterLoad, { once: true });
  }

  function mount(fig) {
    if (fig.__stage) return;
    var canvas = d.createElement('canvas');
    canvas.className = 'model-canvas';
    fig.appendChild(canvas);
    var kinds = fig.getAttribute('data-model').split(',');
    var st;
    try { st = engine.createStage(canvas, { kinds: kinds, pixelRatio: Math.min(window.innerWidth < 768 ? 1.5 : 2, window.devicePixelRatio || 1), dark: !!fig.closest('.band') }); }
    catch (e) { canvas.remove(); return; }
    var item = { fig: fig, st: st, canvas: canvas, vis: true, t0: performance.now(), mode: fig.getAttribute('data-mode') || 'single', last: 0 };
    fig.__stage = item; stages.push(item);
    fig.setAttribute('data-i', '0');
    // Drag to rotate (horizontal only, so vertical swipes still scroll the page).
    var x0 = null, last = 0;
    canvas.addEventListener('pointerdown', function (e) { x0 = e.clientX; last = e.clientX; item.held = true; });
    window.addEventListener('pointermove', function (e) { if (x0 === null) return; st.state.dragVel = (e.clientX - last) * 0.004; last = e.clientX; });
    window.addEventListener('pointerup', function () { x0 = null; item.held = false; });
    window.addEventListener('pointercancel', function () { x0 = null; item.held = false; });
    // Programme index: follow the active programme.
    if (item.mode === 'swap') {
      var host = fig.closest('[data-active]');
      if (host) new MutationObserver(function () { st.show(+host.getAttribute('data-active') || 0, (performance.now() - item.t0) / 1000); fig.setAttribute('data-i', host.getAttribute('data-active') || '0'); })
        .observe(host, { attributes: true, attributeFilter: ['data-active'] });
    }
    new ResizeObserver(function () { st.resize(); }).observe(canvas);
    requestAnimationFrame(function () { fig.classList.add('is-live'); });
    start();
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var f = e.target;
      if (f.__stage) f.__stage.vis = e.isIntersecting;
      else if (e.isIntersecting && engine) mount(f);
    });
    start();
  }, { rootMargin: '200px' });

  var running = false;
  function start() { if (!running && !d.hidden) { running = true; requestAnimationFrame(frame); } }
  function frame(now) {
    var any = false, sy = window.scrollY;
    stages.forEach(function (s) {
      if (!s.vis || !s.fig.isConnected) return;
      any = true;
      var t = (now - s.t0) / 1000;
      s.st.state.scroll = sy;
      if (s.mode === 'cycle' && !s.held && t - s.last > 4.2) {
        s.last = t; var next = (s.st.current + 1) % s.st.count;
        s.st.show(next, t); s.fig.setAttribute('data-i', String(next));
      }
      s.st.render(t);
    });
    if (any && !d.hidden) requestAnimationFrame(frame); else running = false;
  }
  d.addEventListener('visibilitychange', start);

  // Observe every model figure not yet observed (also called after client-side navigation).
  function scan() {
    if (!engine) return;
    d.querySelectorAll('[data-model]').forEach(function (f) { if (!f.__obs) { f.__obs = 1; io.observe(f); } });
    stages = stages.filter(function (s) {
      if (s.fig.isConnected) return true;
      s.st.dispose(); return false; // page left: free the GPU memory
    });
  }
  window.__models = { scan: scan };

  ready(function () {
    if (!d.querySelector('[data-model]')) return;
    import(engineUrl).then(function (m) { engine = m; scan(); })
      .catch(function () { html.classList.remove('models-live'); });
  });
})();
