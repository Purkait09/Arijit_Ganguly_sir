/**
 * Subject forms: five abstract line drawings built from the subjects that are taught.
 *
 *   orbit   (Physics)      ellipses around a nucleus, with electrons
 *   lattice (Chemistry)    a hexagonal ring network
 *   helix   (Biology)      two strands joined by rungs
 *   field   (Mathematics)  a grid, a parabola and a moving tangent
 *   graph   (Computer)     nodes, edges and a pair of braces
 *
 * The drawing is rendered here on the server, so it is visible without JavaScript and with
 * reduced motion. public/motion.js animates it (only while it is on screen) by updating SVG
 * attributes; the base geometry it needs is carried in data-* attributes.
 * Decorative: always aria-hidden.
 */
import type { CSSProperties } from 'react';

export type FormKind = 'orbit' | 'lattice' | 'helix' | 'field' | 'graph';

const r2 = (n: number) => Math.round(n * 100) / 100;

function Orbit() {
  const rings = [0, 60, 120];
  return (
    <>
      {rings.map((deg, i) => (
        <g key={deg} transform={`rotate(${deg} 100 100)`}>
          <ellipse pathLength={1} cx="100" cy="100" rx="82" ry="27" />
          {/* electron: motion.js moves it along its ellipse */}
          <circle className="f-dot" data-orbit={`82 27 ${i * 2.1}`}
                  cx={r2(100 + 82 * Math.cos(i * 2.1))} cy={r2(100 + 27 * Math.sin(i * 2.1))} r="3.2" />
        </g>
      ))}
      <circle className="f-accent" cx="100" cy="100" r="6" />
      <circle cx="100" cy="100" r="13" />
    </>
  );
}

function Lattice() {
  // Seven hexagons (one ring around a centre), flat-topped, side 24.
  const s = 24, w = Math.sqrt(3) * s;
  const centres: [number, number][] = [[0, 0], [w, 0], [-w, 0], [w / 2, 1.5 * s], [-w / 2, 1.5 * s], [w / 2, -1.5 * s], [-w / 2, -1.5 * s]];
  const hex = (cx: number, cy: number) =>
    Array.from({ length: 6 }, (_, k) => {
      const a = (Math.PI / 3) * k + Math.PI / 6;
      return `${k ? 'L' : 'M'}${r2(100 + cx + s * Math.cos(a))} ${r2(100 + cy + s * Math.sin(a))}`;
    }).join(' ') + ' Z';
  const inner: [number, number][] = Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k + Math.PI / 6;
    return [r2(100 + s * Math.cos(a)), r2(100 + s * Math.sin(a))];
  });
  return (
    <g className="f-spin" data-spin="0.05">
      <path pathLength={1} d={centres.map(([x, y]) => hex(x, y)).join(' ')} />
      {/* inner ring drawn twice, like a double bond */}
      <circle cx="100" cy="100" r="13" />
      {/* the accent dot walks round the centre ring */}
      <circle className="f-accent" data-walk={inner.map((p) => p.join(',')).join(' ')} cx={inner[0]![0]} cy={inner[0]![1]} r="4.5" />
    </g>
  );
}

function Helix() {
  // Strands drawn over 4 periods and shifted left by motion.js, so the twist runs continuously.
  const P = 100, A = 44, y0 = 100;
  const pts = (phase: number) => Array.from({ length: 81 }, (_, i) => {
    const x = -100 + i * 5;
    return `${i ? 'L' : 'M'}${x} ${r2(y0 + A * Math.sin((2 * Math.PI * x) / P + phase))}`;
  }).join(' ');
  const rungs = Array.from({ length: 33 }, (_, i) => -100 + i * 12.5).map((x) => {
    const a = r2(y0 + A * Math.sin((2 * Math.PI * x) / P)), b = r2(y0 - A * Math.sin((2 * Math.PI * x) / P));
    return `M${x} ${a} L${x} ${b}`;
  }).join(' ');
  return (
    <g transform="rotate(-24 100 100)">
      <g className="f-slide" data-slide={P}>
        <path pathLength={1} className="f-faint" d={rungs} />
        <path pathLength={1} d={pts(0)} />
        <path pathLength={1} d={pts(Math.PI)} />
        <circle className="f-accent" cx="125" cy={r2(y0 + A)} r="4.5" />
      </g>
    </g>
  );
}

function Field() {
  const grid = [];
  for (let v = 20; v <= 180; v += 20) grid.push(`M${v} 20 L${v} 180 M20 ${v} L180 ${v}`);
  const curve = Array.from({ length: 29 }, (_, i) => {
    const x = 30 + i * 5;
    return `${i ? 'L' : 'M'}${x} ${r2(160 - ((x - 100) ** 2) / 55)}`;
  }).join(' ');
  return (
    <>
      <path pathLength={1} className="f-faint" d={grid.join(' ')} />
      <path pathLength={1} d="M20 160 L180 160 M100 20 L100 180" />
      <path pathLength={1} d={curve} />
      {/* tangent: motion.js slides the point along the curve and turns the line with it */}
      <line pathLength={1} className="f-tangent" data-tangent="55" x1="40" y1="112" x2="160" y2="112" />
      <circle className="f-accent f-tangent-dot" cx="100" cy="160" r="4.5" />
    </>
  );
}

function Graph() {
  const nodes: [number, number][] = [[62, 58], [118, 44], [150, 96], [104, 104], [58, 128], [120, 152], [82, 88]];
  const edges: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 6], [6, 0], [3, 5], [5, 2], [6, 3]];
  return (
    <>
      <path pathLength={1} className="f-brace" d="M34 40 C22 40 26 70 26 86 C26 96 18 100 14 100 C18 100 26 104 26 114 C26 130 22 160 34 160" />
      <path pathLength={1} className="f-brace" d="M166 40 C178 40 174 70 174 86 C174 96 182 100 186 100 C182 100 174 104 174 114 C174 130 178 160 166 160" />
      {edges.map(([a, b]) => (
        <line pathLength={1} key={`${a}-${b}`} data-edge={`${a} ${b}`} x1={nodes[a]![0]} y1={nodes[a]![1]} x2={nodes[b]![0]} y2={nodes[b]![1]} />
      ))}
      {nodes.map(([x, y], i) => (
        <circle key={i} className={i === 3 ? 'f-accent' : 'f-node'} data-node={`${x} ${y} ${i}`} cx={x} cy={y} r={i === 3 ? 5.5 : 4} />
      ))}
    </>
  );
}

const DRAW: Record<FormKind, () => React.JSX.Element> = { orbit: Orbit, lattice: Lattice, helix: Helix, field: Field, graph: Graph };

/**
 * One subject form. `depth` sets how far it drifts with the pointer (desktop only);
 * `speed` scales its motion.
 */
export function Form({ kind, className = '', depth = 0, speed = 1, style }: {
  kind: FormKind; className?: string; depth?: number; speed?: number; style?: CSSProperties;
}) {
  const D = DRAW[kind];
  return (
    <svg className={`form form--${kind} ${className}`} viewBox="0 0 200 200" aria-hidden="true" focusable="false"
         data-form={kind} data-depth={depth} data-speed={speed} data-reveal="" style={style}>
      <D />
    </svg>
  );
}

/** Which form stands for which programme. */
export const PROGRAMME_FORM: Record<string, FormKind> = {
  school: 'orbit',
  'higher-secondary': 'lattice',
  neet: 'helix',
  undergraduate: 'graph',
};
