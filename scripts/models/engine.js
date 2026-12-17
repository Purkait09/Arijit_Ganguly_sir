/*
 * 3D subject models for the public website, built procedurally with three.js.
 * Bundled by `npm run build:models` into public/models-engine.js and loaded on demand by
 * public/models.js (only after the page has loaded, only when a model is near the screen, and
 * never for reduced motion, Save-Data, low-memory devices or when WebGL is unavailable).
 *
 *   atom     Physics      nucleus of protons and neutrons, three orbits, electrons
 *   benzene  Chemistry    C6H6 ball-and-stick, alternating double bonds, aromatic ring
 *   dna      Biology      double helix: two backbones joined by base pairs
 *   surface  Mathematics  saddle surface z = (x² − y²) with grid lines and a moving point
 *   chip     Computer     microprocessor package, pins, traces and a glowing die
 *
 * The same code renders the poster images (scripts/render-posters.mjs → public/models/*.webp).
 */
import {
  ACESFilmicToneMapping, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3,
  CylinderGeometry, DirectionalLight, DoubleSide, Group, LineBasicMaterial, LineSegments, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion,
  Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer, Box3, Sphere,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const ORANGE = 0xff4d1a;

/* ── Materials ────────────────────────────────────────────── */
function materials() {
  return {
    chrome: new MeshPhysicalMaterial({ color: 0xe6e6e6, metalness: 1, roughness: 0.14 }),
    ceramic: new MeshPhysicalMaterial({ color: 0xf6f4ef, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }),
    orange: new MeshPhysicalMaterial({ color: ORANGE, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 }),
    graphite: new MeshPhysicalMaterial({ color: 0x1d2024, metalness: 0.25, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }),
    glass: new MeshPhysicalMaterial({ color: 0xcfe3ea, metalness: 0, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.55, envMapIntensity: 1.6, depthWrite: false }),
    glow: new MeshPhysicalMaterial({ color: 0xe8400f, emissive: 0xff3d00, emissiveIntensity: 0.6, roughness: 0.25, clearcoat: 1 }),
  };
}

const between = (a, b, r, mat, seg = 16) => {
  const dir = new Vector3().subVectors(b, a); const len = dir.length();
  const m = new Mesh(new CylinderGeometry(r, r, len, seg, 1), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize()));
  return m;
};

/* ── Models ───────────────────────────────────────────────── */
function atom(M) {
  const g = new Group();
  // Nucleus: 6 protons (orange) and 6 neutrons (ceramic) on a Fibonacci sphere.
  const nucleus = new Group(); const ball = new SphereGeometry(0.16, 32, 24);
  for (let i = 0; i < 12; i++) {
    const y = 1 - (i / 11) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996;
    const s = new Mesh(ball, i % 2 ? M.ceramic : M.orange);
    s.position.set(Math.cos(th) * r * 0.22, y * 0.22, Math.sin(th) * r * 0.22);
    nucleus.add(s);
  }
  g.add(nucleus);
  const ring = new TorusGeometry(1.02, 0.016, 16, 220), e = new SphereGeometry(0.075, 24, 16);
  const orbits = [];
  // The classic atom: each orbit is tilted back 66° (an ellipse seen from the front), then the three
  // are turned 0°, 120° and 240° around the viewing axis. Euler order ZYX applies the tilt first.
  [0, 1, 2].forEach((i) => {
    const p = new Group(); p.rotation.order = 'ZYX'; p.rotation.set(1.15, 0, (2 * Math.PI * i) / 3);
    p.add(new Mesh(ring, M.chrome));
    const el = new Mesh(e, M.graphite); p.add(el);
    orbits.push({ el, a: i * 2.1, s: 1.2 + i * 0.25 });
    g.add(p);
  });
  g.userData.tick = (t) => {
    for (const o of orbits) { const a = o.a + t * o.s; o.el.position.set(Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0); }
    nucleus.rotation.y = t * 0.4;
  };
  g.userData.tilt = 0.05;
  return g;
}

function benzene(M) {
  const g = new Group();
  const C = [], H = [];
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI / 3) * k + Math.PI / 6;
    C.push(new Vector3(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0));
    H.push(new Vector3(Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0));
  }
  const cg = new SphereGeometry(0.17, 32, 24), hg = new SphereGeometry(0.11, 24, 16);
  C.forEach((p) => { const m = new Mesh(cg, M.graphite); m.position.copy(p); g.add(m); });
  H.forEach((p, k) => { const m = new Mesh(hg, M.ceramic); m.position.copy(p); g.add(m); g.add(between(C[k], p, 0.035, M.chrome)); });
  for (let k = 0; k < 6; k++) {
    const a = C[k], b = C[(k + 1) % 6];
    g.add(between(a, b, 0.04, M.chrome));
    if (k % 2 === 0) { // alternating double bonds, drawn slightly inside the ring
      const s = 0.82; g.add(between(a.clone().multiplyScalar(s), b.clone().multiplyScalar(s), 0.026, M.chrome));
    }
  }
  const aromatic = new Mesh(new TorusGeometry(0.33, 0.028, 16, 120), M.orange); g.add(aromatic);
  g.userData.tick = (t) => { g.rotation.z = t * 0.25; };
  g.userData.tilt = 0.55;
  g.userData.spin = 'rock'; // flat molecule: rock side to side so it never turns edge-on
  return g;
}

function dna(M) {
  const g = new Group();
  const H = 2.3, R = 0.72, turns = 1.75, groove = Math.PI * 0.78, N = 20;
  const strand = (ph) => new CatmullRomCurve3(Array.from({ length: 121 }, (_, i) => {
    const u = i / 120, a = u * turns * Math.PI * 2 + ph;
    return new Vector3(Math.cos(a) * R, u * H - H / 2, Math.sin(a) * R);
  }));
  const A = strand(0), B = strand(groove);
  // Glossy backbones: one ceramic, one graphite, so the two strands read clearly against off-white.
  g.add(new Mesh(new TubeGeometry(A, 360, 0.085, 24), M.ceramic));
  g.add(new Mesh(new TubeGeometry(B, 360, 0.085, 24), M.graphite));
  const node = new SphereGeometry(0.1, 24, 16);
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, a = A.getPoint(u), b = B.getPoint(u);
    const mid = a.clone().lerp(b, 0.5);
    const accent = i % 5 === 2; // a few orange base pairs
    g.add(between(a, mid, 0.042, accent ? M.orange : M.chrome));
    g.add(between(mid, b, 0.042, accent ? M.orange : M.ceramic));
    for (const p of [a, b]) { const s = new Mesh(node, M.chrome); s.position.copy(p); g.add(s); }
  }
  g.userData.tick = (t) => { g.rotation.y = t * 0.45; };
  g.userData.tilt = 0.08;
  return g;
}

function surface(M) {
  const g = new Group();
  const n = 72, pos = [], idx = [];
  const f = (x, z) => 0.42 * (x * x - z * z);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = (i / n) * 2 - 1, z = (j / n) * 2 - 1; pos.push(x, f(x, z), z);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d);
  }
  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const ceramic = M.ceramic.clone(); ceramic.side = DoubleSide;
  g.add(new Mesh(geo, ceramic));
  // Grid lines drawn just above the surface.
  const lp = []; const L = 10, lift = 0.006;
  for (let k = 0; k <= L; k++) {
    const c = (k / L) * 2 - 1;
    for (let s = 0; s < 40; s++) {
      const u0 = (s / 40) * 2 - 1, u1 = ((s + 1) / 40) * 2 - 1;
      lp.push(c, f(c, u0) + lift, u0, c, f(c, u1) + lift, u1);
      lp.push(u0, f(u0, c) + lift, c, u1, f(u1, c) + lift, c);
    }
  }
  const lg = new BufferGeometry(); lg.setAttribute('position', new BufferAttribute(new Float32Array(lp), 3));
  g.add(new LineSegments(lg, new LineBasicMaterial({ color: 0x3a3d42, transparent: true, opacity: 0.55 })));
  const dot = new Mesh(new SphereGeometry(0.07, 24, 16), M.orange); g.add(dot);
  const stem = new Mesh(new CylinderGeometry(0.012, 0.012, 0.35, 10), M.chrome); g.add(stem);
  g.userData.tick = (t) => {
    const x = Math.sin(t * 0.7) * 0.7, z = Math.cos(t * 0.5) * 0.55, y = f(x, z);
    dot.position.set(x, y + 0.07, z);
    const nrm = new Vector3(-0.84 * x, 1, 0.84 * z).normalize(); // surface normal at (x, z)
    stem.position.set(x, y, z).addScaledVector(nrm, 0.2);
    stem.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), nrm);
  };
  g.userData.tilt = 0.5;
  return g;
}

function chip(M) {
  const g = new Group();
  g.add(new Mesh(new RoundedBoxGeometry(1.5, 0.16, 1.5, 4, 0.05), M.graphite));
  const die = new Mesh(new RoundedBoxGeometry(0.62, 0.06, 0.62, 3, 0.02), M.glow); die.position.y = 0.1; g.add(die);
  const ring = new Mesh(new RoundedBoxGeometry(0.78, 0.03, 0.78, 3, 0.012), M.chrome); ring.position.y = 0.085; g.add(ring);
  const pinG = new RoundedBoxGeometry(0.05, 0.035, 0.22, 2, 0.01);
  for (let side = 0; side < 4; side++) {
    const pg = new Group(); pg.rotation.y = (Math.PI / 2) * side; g.add(pg);
    for (let k = 0; k < 10; k++) {
      const o = -0.63 + k * 0.14;
      const p = new Mesh(pinG, M.chrome); p.position.set(o, -0.04, 0.84); pg.add(p);
      // Traces: straight in from each pin, then a 45° fan towards the die ring.
      const y = 0.087, a = new Vector3(o, y, 0.72), b = new Vector3(o, y, 0.6), c = new Vector3(o * 0.5, y, 0.6 - Math.abs(o) * 0.5);
      pg.add(between(a, b, 0.009, M.chrome, 8)); pg.add(between(b, c, 0.009, M.chrome, 8));
    }
  }
  g.userData.tick = (t) => { M.glow.emissiveIntensity = 0.55 + 0.25 * Math.sin(t * 2.2); };
  g.userData.tilt = 0.7;
  g.userData.spin = 'rock';
  return g;
}

const BUILD = { atom, benzene, dna, surface, chip };

/* ── Stage: one renderer per figure ───────────────────────── */
function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); const gr = x.createRadialGradient(128, 128, 8, 128, 128, 128);
  gr.addColorStop(0, 'rgba(17,17,17,0.55)'); gr.addColorStop(0.5, 'rgba(17,17,17,0.18)'); gr.addColorStop(1, 'rgba(17,17,17,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

/** Centre a model on the origin; return its bounding radius (any orientation) and lowest point. */
function fit(group) {
  const box = new Box3().setFromObject(group); const sph = box.getBoundingSphere(new Sphere());
  group.position.sub(sph.center);
  return { r: sph.radius, floor: box.min.y - sph.center.y };
}

export function createStage(canvas, { kinds, pixelRatio = Math.min(2, window.devicePixelRatio || 1), poster = false, dark = false }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: poster, powerPreference: 'low-power' });
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = dark ? 1.15 : 1.0;
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new DirectionalLight(0xffffff, 1.4); key.position.set(2, 3, 2.5); scene.add(key);
  const camera = new PerspectiveCamera(28, 1, 0.1, 50);
  const M = materials();
  // Soft contact shadow; on the dark closing scene it is left out (a dark shadow would not show).
  const shadowMat = new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.32 });

  // Every model is normalised to a bounding radius of 1, so a stage holding several (the hero
  // cycle, the programme index) shows each one at the same, full size.
  const models = kinds.map((k) => {
    const holder = new Group(); const m = BUILD[k](M);
    const norm = new Group(); norm.add(m); holder.add(norm);
    const { r, floor } = fit(m);
    norm.scale.setScalar(1 / r);
    if (!dark) {
      const sh = new Mesh(new PlaneGeometry(1.9, 1.9), shadowMat);
      sh.rotation.x = -Math.PI / 2; sh.position.y = Math.max(-1, floor / r - 0.16); holder.add(sh);
    }
    holder.userData = { model: m, r: 1, tilt: m.userData.tilt ?? 0.3 };
    holder.visible = false; holder.scale.setScalar(0.001);
    scene.add(holder);
    return holder;
  });
  const R = 1;
  const dist = (R * 1.02) / Math.sin((camera.fov * Math.PI) / 360);
  camera.position.set(0, R * 0.3, dist); camera.lookAt(0, -R * 0.06, 0);

  let current = 0, from = -1, switchAt = -1;
  const state = { drag: 0, dragVel: 0, scroll: 0 };
  models[0].visible = true; models[0].scale.setScalar(1);

  function resize() {
    const w = canvas.clientWidth || 300, h = canvas.clientHeight || 300;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize();

  const ease = (x) => 1 - Math.pow(1 - x, 3);
  function render(t) {
    state.drag += state.dragVel; state.dragVel *= 0.92;
    models.forEach((h, i) => {
      if (!h.visible) return;
      const m = h.userData.model;
      m.userData.tick?.(t);
      // Flat models rock ±0.75 rad so they never turn edge-on; the others turn all the way round.
      const spin = m.userData.spin === 'rock' ? Math.sin(t * 0.5) * 0.75 : t * 0.35;
      h.rotation.y = spin + state.scroll * 0.0016 + state.drag;
      h.rotation.x = h.userData.tilt;
      if (switchAt >= 0) {
        const p = Math.min(1, (t - switchAt) / 0.9);
        if (i === from) { const s = 1 - ease(p); h.scale.setScalar(Math.max(0.001, s)); h.rotation.y += p * 2; if (p >= 1) h.visible = false; }
        if (i === current) { h.scale.setScalar(Math.max(0.001, ease(p))); h.rotation.y -= (1 - p) * 2; }
        if (p >= 1) { switchAt = -1; from = -1; }
      }
    });
    renderer.render(scene, camera);
  }
  function show(i, t) {
    if (i === current || i < 0 || i >= models.length) return;
    from = current; current = i; switchAt = t; models[i].visible = true;
  }
  function dispose() {
    scene.traverse((o) => { o.geometry?.dispose?.(); });
    Object.values(M).forEach((m) => m.dispose()); pmrem.dispose(); renderer.dispose();
  }
  return { render, show, resize, dispose, state, get current() { return current; }, count: models.length };
}

/** Poster mode: render one model at a chosen angle and return a WebP or PNG data URL. */
export function renderPoster(kind, size, type = 'image/webp', angle = 0.6) {
  const canvas = document.createElement('canvas'); canvas.style.width = canvas.style.height = `${size}px`;
  canvas.width = canvas.height = size; document.body.appendChild(canvas);
  const st = createStage(canvas, { kinds: [kind], pixelRatio: 1, poster: true });
  st.render(angle / 0.35); // the auto-rotate angle equals t × 0.35
  return canvas.toDataURL(type, 0.9);
}
