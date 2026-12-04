// concept-forge kit-real: helpers that emit drawing-mcp steps for the realism recipes
// (.claude/skills/concept-forge/references/realism.md). Every helper returns an array of plain steps.
// Built on kit.mjs (Scene, pyRandom, poly, fill, writeJson are imported, not copied). Zero dependencies.
// See docs/KIT-REAL.md.
//
// Layer order the helpers assume, bottom to top:
//   sky/floor -> far planes (+ mist) -> cast shadow + occlusion (multiply) -> form (lit radial)
//   -> clipped planes/bounce/texture -> details, rim, spec -> shafts, dust -> flatten, grain, vignette.
import { Scene, pyRandom, poly, fill as kfill, addLayer, stroke as kstroke, erase, round1 } from './kit.mjs';
export { Scene, writeJson, P } from './kit.mjs';

export const CAP = 32; // drawing-mcp layer cap, the Background layer counts

// ---------- layer budget ----------
export class LayerBudget {
  constructor(cap = CAP) { this.cap = cap; this.count = 1; } // Background counts as 1
  get remaining() { return this.cap - this.count; }
  add(name = 'layer') {
    if (this.count + 1 > this.cap) throw new Error(`LayerBudget: adding layer "${name}" would make ${this.count + 1} layers, over the cap of ${this.cap} (Background counts as 1). Call budget.flatten() after a finished subject.`);
    this.count++;
    return this;
  }
  layer(name, o = {}) { this.add(name); return addLayer(name, o); }
  flatten() { this.count = 1; return [{ tool: 'merge_layers', all: true }]; }
}
// Every helper makes its layers through here, so a budget passed in `budget` is charged.
const mk = (b, name, o = {}) => (b ? b.layer(name, o) : addLayer(name, o));

// ---------- colour ----------
const toRGB = (c) => {
  if (Array.isArray(c)) return c.slice(0, 3);
  let h = String(c).replace('#', '');
  if (h.length === 3) h = [...h].map((x) => x + x).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
export const hex = (rgb) => '#' + rgb.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = toRGB(a), B = toRGB(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
export const lighten = (c, t) => mix(c, '#ffffff', t);
export const darken = (c, t) => mix(c, '#000000', t);
const rgba = (c, a) => [...toRGB(c), a];
const lum = (c) => { const [r, g, b] = toRGB(c); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
// Saturate by pushing away from the grey of the same luminance.
const saturate = (c, k) => { const l = lum(c); return hex(toRGB(c).map((v) => l + (v - l) * k)); };

// seeded float source on top of kit's Python-exact Mersenne twister
export const rand = (seed = 1) => { const r = pyRandom(seed); return () => r.randint(0, 999999) / 1e6; };

// ---------- geometry ----------
const P2 = (x, y) => [round1(x), round1(y)];
export const ellipsePts = (cx, cy, rx, ry, n = 96, rot = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(rot), s = Math.sin(rot);
  return P2(cx + x * c - y * s, cy + x * s + y * c);
});
export const circlePts = (cx, cy, r, n = 96) => ellipsePts(cx, cy, r, r, n);
export function roundedBoxPts(x, y, w, h, r, seg = 6) {
  r = Math.min(r, w / 2, h / 2);
  const pts = [], corner = (cx, cy, a0) => { for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * Math.PI / 2; pts.push(P2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); } };
  corner(x + w - r, y + r, -Math.PI / 2); corner(x + w - r, y + h - r, 0); corner(x + r, y + h - r, Math.PI / 2); corner(x + r, y + r, Math.PI);
  return pts;
}
// Tapered capsule between cap centres a and b with radii ra, rb.
export function capsulePts(a, b, ra, rb = ra, seg = 10) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, d = [dx / L, dy / L], n = [-d[1], d[0]], pts = [];
  for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI; pts.push(P2(b[0] + rb * (Math.cos(t) * n[0] + Math.sin(t) * d[0]), b[1] + rb * (Math.cos(t) * n[1] + Math.sin(t) * d[1]))); }
  for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI; pts.push(P2(a[0] + ra * (-Math.cos(t) * n[0] - Math.sin(t) * d[0]), a[1] + ra * (-Math.cos(t) * n[1] - Math.sin(t) * d[1]))); }
  return pts;
}
export const bbox = (pts) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
};
export function pointInPoly(pt, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export const scalePts = (pts, k, about) => { const c = about || [bbox(pts).cx, bbox(pts).cy]; return pts.map(([x, y]) => P2(c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k)); };
export const shiftPts = (pts, dx, dy) => pts.map(([x, y]) => P2(x + dx, y + dy));
const unit = (v) => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };

// Extruded box in 3/4 view as three polygons. Depth runs by (dx, dy) in px (dy > 0 shows the top).
// taper insets the top footprint (px): a tapered tower. dx < 0 shows the left face instead of the right.
export function extrudedBox({ x, baseY, w, h, d = [Math.round(w * 0.5), Math.round(w * 0.28)], taper = 0 }) {
  const [dx, dy] = d, t = taper, tz = Math.min(0.45, t / Math.max(w, 1));
  const pr = (X, Y, Z) => P2(x + X + dx * Z, baseY - Y - dy * Z);
  const front = [pr(0, 0, 0), pr(w, 0, 0), pr(w - t, h, tz), pr(t, h, tz)];
  const side = dx >= 0 ? [pr(w, 0, 0), pr(w, 0, 1), pr(w - t, h, 1 - tz), pr(w - t, h, tz)] : [pr(0, 0, 0), pr(0, 0, 1), pr(t, h, 1 - tz), pr(t, h, tz)];
  const top = dy > 0 ? [pr(t, h, tz), pr(w - t, h, tz), pr(w - t, h, 1 - tz), pr(t, h, 1 - tz)] : null;
  const outline = dx >= 0 ? [front[0], front[1], side[1], side[2], ...(top ? [top[2], top[3]] : [front[3]]), front[3]] : [front[1], front[2], ...(top ? [top[1], top[2], top[3]] : [front[3]]), side[2], side[1], front[0]];
  return { front, side, top, outline, sideX: dx >= 0 ? 'right' : 'left' };
}

// ---------- gradients ----------
const rGrad = (layer, o) => ({ tool: 'draw_gradient', layer, ...o });
// Horizontal linear gradient: y1 is forced equal to y0 (otherwise it runs diagonal).
export function hGradient({ layer, x0, x1, y, stops, points, opacity }) {
  return rGrad(layer, { type: 'linear', x0: round1(x0), y0: round1(y), x1: round1(x1), y1: round1(y), ...(points ? poly(points) : {}), stops, ...(opacity != null ? { opacity } : {}) });
}
export function vGradient({ layer, y0, y1, x = 0, stops, points, opacity }) {
  return rGrad(layer, { type: 'linear', x0: x, y0: round1(y0), x1: x, y1: round1(y1), ...(points ? poly(points) : {}), stops, ...(opacity != null ? { opacity } : {}) });
}
// Linear gradient axis along `dir` across a polygon: start at the lit extreme (offset 0), end at the far extreme.
function axisAlong(points, dir, pad = 0) {
  const bb = bbox(points), c = [bb.cx, bb.cy], ts = points.map((p) => (p[0] - c[0]) * dir[0] + (p[1] - c[1]) * dir[1]);
  const tmax = Math.max(...ts), tmin = Math.min(...ts), span = tmax - tmin;
  const a = tmax + span * pad, b = tmin;
  const r = { x0: round1(c[0] + dir[0] * a), y0: round1(c[1] + dir[1] * a), x1: round1(c[0] + dir[0] * b), y1: round1(c[1] + dir[1] * b) };
  if (Math.abs(dir[1]) < 1e-6) r.y1 = r.y0; // horizontal axis: no diagonal drift
  if (Math.abs(dir[0]) < 1e-6) r.x1 = r.x0;
  return r;
}

// ---------- lit form ----------
// Derive the 7-stop light family from one base colour. key = light colour, fill = shadow-side (sky) colour.
export function ramp(base, { shade, highlight, core, key = '#ffe2bd', fill = '#4a5a86' } = {}) {
  const hl = highlight || mix(lighten(base, 0.4), key, 0.35);
  const sh = shade || darken(mix(base, fill, 0.4), 0.3);
  const co = core || darken(saturate(mix(base, fill, 0.55), 1.25), 0.55);
  return [
    { offset: 0, color: hl }, { offset: 0.18, color: mix(hl, base, 0.5) }, { offset: 0.4, color: base },
    { offset: 0.58, color: mix(base, sh, 0.5) }, { offset: 0.7, color: sh }, { offset: 0.8, color: co }, { offset: 1, color: mix(co, sh, 0.4) },
  ];
}
// The 7-stop polygon-clipped gradient (realism.md): highlight 0, light .18, halftone .40-.58, terminator .70,
// core shadow .80 (darkest, cooler), lift 1.0. mode 'radial' (off-centre light, polygon, never ellipse),
// 'linear' (across a cylinder-like form along the light direction) or 'auto' (linear when the aspect > 2.2).
// `light` is the scene light position; for a local form the effective light point is moved to 0.75 R from the
// form's centre toward it (local:true), so small figures far from the sun still get a full ramp.
export function litForm({ layer, points, light = [0, 0], r, base, shade, highlight, core, key, fill, mode = 'auto', local = true,
  smooth = false, create = true, budget, opacity, blendMode, pad = 0.2 }) {
  const steps = [];
  if (create) steps.push(mk(budget, layer, { ...(opacity != null ? { opacity } : {}), ...(blendMode ? { blendMode } : {}) }));
  const stops = ramp(base, { shade, highlight, core, key, fill }), bb = bbox(points);
  const dir = unit([light[0] - bb.cx, light[1] - bb.cy]);
  const aspect = Math.max(bb.w, bb.h) / Math.max(1, Math.min(bb.w, bb.h));
  const m = mode === 'auto' ? (aspect > 2.2 ? 'linear' : 'radial') : mode;
  const shape = { shape: 'polygon', ...(smooth ? { smooth: true } : {}), points };
  if (m === 'linear') steps.push(rGrad(layer, { type: 'linear', ...axisAlong(points, dir, pad), ...shape, stops }));
  else {
    const R = 0.5 * Math.max(bb.w, bb.h), lp = local ? [bb.cx + dir[0] * 0.75 * R, bb.cy + dir[1] * 0.75 * R] : light;
    const rr = r || Math.max(...points.map((p) => Math.hypot(p[0] - lp[0], p[1] - lp[1])));
    steps.push(rGrad(layer, { type: 'radial', cx: round1(lp[0]), cy: round1(lp[1]), r: round1(rr), ...shape, stops }));
  }
  return steps;
}

// ---------- hard-surface: lit box ----------
// Each face gets a flat-ish gradient from its angle to the light: top lightest, the face turned from the light darkest.
// box: { x, baseY, w, h, d, taper } (see extrudedBox). Options: bevel highlight strokes on the lit edges, brushed streaks.
export function litBox({ layer, box, light, base, shade, highlight, core, key, fill, bevel = true, bevelW = 2, streaks = 0, seed = 1, streakDir = 'v', bounce: bnc, budget, create = true }) {
  const F = extrudedBox(box), all = [...F.front, ...F.side, ...(F.top || [])], bb = bbox(all);
  const hl = highlight || mix(lighten(base, 0.45), key || '#ffe2bd', 0.3), co = core || darken(saturate(mix(base, fill || '#4a5a86', 0.5), 1.2), 0.5), sh = shade || darken(mix(base, fill || '#4a5a86', 0.35), 0.3);
  const dl = light[0] - bb.cx, dist = Math.hypot(dl, light[1] - bb.cy) || 1, sx = (dl / dist) * 0.8;
  const elev = Math.max(0.7, Math.min(1, (bb.cy - light[1]) / dist));
  const L = (() => { const v = [sx, -0.35, elev], n = Math.hypot(...v); return v.map((a) => a / n); })();
  const faceColor = (t) => (t >= 0.6 ? mix(base, hl, (t - 0.6) / 0.4) : t >= 0.25 ? mix(sh, base, (t - 0.25) / 0.35) : mix(co, sh, t / 0.25));
  const sideN = F.sideX === 'right' ? [1, 0, 0] : [-1, 0, 0];
  const faces = [['side', F.side, sideN], ['front', F.front, [0, -1, 0]], ...(F.top ? [['top', F.top, [0, 0, 1]]] : [])];
  const steps = [];
  if (create) steps.push(mk(budget, layer));
  const ldir = unit([light[0] - bb.cx, light[1] - bb.cy]);
  for (const [name, pts, n] of faces) {
    const t = Math.max(0, Math.min(1, n[0] * L[0] + n[1] * L[1] + n[2] * L[2])) * 0.9 + 0.08;
    const ax = axisAlong(pts, ldir, 0);
    steps.push(rGrad(layer, { type: 'linear', ...ax, ...poly(pts), stops: [{ offset: 0, color: faceColor(Math.min(1, t + 0.07)) }, { offset: 1, color: faceColor(Math.max(0, t - 0.07)) }], _face: name }));
  }
  steps.forEach((s) => delete s._face);
  if (streaks > 0) steps.push(...brushStreaks({ layer: layer + '-brush', points: F.outline, dir: streakDir, count: streaks, seed, budget }));
  if (bnc) steps.push(...bounce({ layer: layer + '-bounce', points: F.outline, budget, ...bnc }));
  if (bevel) {
    const blayer = layer + '-bevel';
    steps.push(mk(budget, blayer));
    const edges = [[F.front[3], F.front[2]]]; // top-front edge
    if (F.top) edges.push([F.top[3], F.top[2]]);
    if (sx < 0) edges.push([F.front[0], F.front[3]]); else edges.push([F.front[1], F.front[2]]);
    if (F.sideX === 'right' && sx >= 0) edges.push([F.side[2], F.side[3]]);
    edges.forEach((e) => steps.push(kstroke(blayer, e, hl, bevelW, { opacity: 0.8 })));
  }
  return steps;
}

// Convex hull of a footprint and the same footprint swept by `vec`: the ground shadow of a prism.
export function shadowHull(footprint, vec) {
  const pts = [...footprint, ...footprint.map(([x, y]) => [x + vec[0], y + vec[1]])].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of [...pts].reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)].map(([x, y]) => P2(x, y));
}

// ---------- metal ----------
const STEEL = [[0, 0.07], [0.1, 0.45], [0.2, 0.92], [0.3, 0.66], [0.46, 0.33], [0.6, 0.22], [0.7, 0.48], [0.82, 0.16], [0.93, 0.34], [1, 0.05]];
export const metalBands = (base = '#8e99a6', n) => {
  const src = n ? STEEL.slice(0, n) : STEEL;
  return src.map(([o, v], i) => ({ offset: n ? i / (src.length - 1) : o, color: mix(hex([v * 255, v * 255, v * 255]), mix('#000000', base, Math.min(1, v * 1.5)), 0.4) }));
};
function brushStreaks({ layer, points, dir = 'v', count = 400, seed = 1, budget, opacity }) {
  const bb = bbox(points), R = rand(seed), steps = [mk(budget, layer, { blendMode: 'overlay', clipToBelow: true, ...(opacity != null ? { opacity } : {}) })];
  for (let i = 0; i < count; i++) {
    const a = R(), b = R(), len = R() * 0.55 + 0.1, light = R() > 0.5, op = round1((0.08 + R() * 0.28) * 100) / 100;
    const j = (R() - 0.5) * 1.2;
    const pts = dir === 'v'
      ? [P2(bb.x0 + a * bb.w, bb.y0 + b * bb.h * (1 - len)), P2(bb.x0 + a * bb.w + j, bb.y0 + b * bb.h * (1 - len) + len * bb.h)]
      : [P2(bb.x0 + b * bb.w * (1 - len), bb.y0 + a * bb.h), P2(bb.x0 + b * bb.w * (1 - len) + len * bb.w, bb.y0 + a * bb.h + j)];
    steps.push(kstroke(layer, pts, light ? '#ffffff' : '#000000', 1, { opacity: op }));
  }
  return steps;
}
// Banded linear gradient (sharp light and dark bands across the form) + pen streaks + a hard spec strip.
// axis 'h': bands vary across x (y1 = y0), streaks run vertically. axis 'v': the reverse.
export function metal({ layer, points, axis = 'h', bands, base, streaks = 400, seed = 1, spec = true, specColor = '#ffffff', budget, create = true }) {
  const bb = bbox(points), stops = Array.isArray(bands) && bands.length && typeof bands[0] === 'object' && !Array.isArray(bands[0]) ? bands
    : Array.isArray(bands) && bands.length && Array.isArray(bands[0]) ? bands.map(([offset, color]) => ({ offset, color }))
    : Array.isArray(bands) ? bands.map((color, i) => ({ offset: i / (bands.length - 1), color })) : metalBands(base, typeof bands === 'number' ? bands : undefined);
  const steps = [];
  if (create) steps.push(mk(budget, layer));
  steps.push(axis === 'h' ? hGradient({ layer, x0: bb.x0, x1: bb.x1, y: bb.cy, stops, points }) : vGradient({ layer, y0: bb.y0, y1: bb.y1, x: bb.cx, stops, points }));
  if (streaks > 0) steps.push(...brushStreaks({ layer: layer + '-brush', points, dir: axis === 'h' ? 'v' : 'h', count: streaks, seed, budget }));
  if (spec) {
    const bright = stops.reduce((m, s) => (lum(s.color) > lum(m.color) ? s : m)), sl = layer + '-spec';
    steps.push(mk(budget, sl, { clipToBelow: true }));
    steps.push(axis === 'h'
      ? kfill(sl, { shape: 'rectangle', x: round1(bb.x0 + bright.offset * bb.w - 2.5), y: round1(bb.y0 + 2), width: 5, height: round1(bb.h - 4) }, specColor, { opacity: 0.6 })
      : kfill(sl, { shape: 'rectangle', x: round1(bb.x0 + 2), y: round1(bb.y0 + bright.offset * bb.h - 2.5), width: round1(bb.w - 4), height: 5 }, specColor, { opacity: 0.6 }));
    steps.push({ tool: 'adjust_layer', layer: sl, blur: 2 });
  }
  return steps;
}

// ---------- shadows, occlusion, bounce, spec ----------
// Two multiply layers: wide soft (far, blur 22) below, tight dark near the contact (near, blur 6) above.
// `points` is the far shape. The near shape is the same polygon shrunk toward `contact` (default: its first point).
export function castShadow({ points, color = '#4a4658', near = {}, far = {}, contact, nearPoints, name = 'cast', budget }) {
  const n = { blur: 6, color: '#2a2634', scale: 0.55, ...near }, f = { blur: 22, ...far }, c = contact || points[0];
  return [
    mk(budget, name + '-far', { blendMode: 'multiply' }), kfill(name + '-far', poly(points), f.color || color, f.opacity != null ? { opacity: f.opacity } : {}), { tool: 'adjust_layer', layer: name + '-far', blur: f.blur },
    mk(budget, name + '-near', { blendMode: 'multiply' }), kfill(name + '-near', poly(nearPoints || scalePts(points, n.scale, c)), n.color, n.opacity != null ? { opacity: n.opacity } : {}), { tool: 'adjust_layer', layer: name + '-near', blur: n.blur },
  ];
}
export function occlusion({ points, blur = 6, color = '#181420', name = 'occl', opacity, budget }) {
  return [mk(budget, name, { blendMode: 'multiply' }), kfill(name, poly(points), color, opacity != null ? { opacity } : {}), { tool: 'adjust_layer', layer: name, blur }];
}
// Screen layer clipped to the form below it: an alpha-stop radial from the bounce colour, never draw_light pool.
export function bounce({ layer = 'bounce', points, at, r, color = '#c87850', opacity = 0.5, budget }) {
  const bb = bbox(points), rr = r || Math.max(bb.w, bb.h) * 0.6;
  return [
    mk(budget, layer, { blendMode: 'screen', clipToBelow: true }),
    rGrad(layer, { type: 'radial', cx: round1(at[0]), cy: round1(at[1]), r: round1(rr), r0: 0, ...poly(points), stops: [{ offset: 0, color: rgba(color, 255) }, { offset: 0.45, color: rgba(mix(color, '#503c42', 0.35), 120) }, { offset: 1, color: rgba(mix(color, '#503c42', 0.6), 0) }], opacity }),
  ];
}
// Small hard specular with a soft edge (blur 2-3). Skip on skin and stone.
export function specular({ layer = 'spec', at, rx = 12, ry = 6, rot = -35, color = '#fffaf0', blur = 3, opacity, budget }) {
  return [mk(budget, layer), kfill(layer, { shape: 'ellipse', cx: round1(at[0]), cy: round1(at[1]), rx, ry, rotation: rot }, color, opacity != null ? { opacity } : {}), { tool: 'adjust_layer', layer, blur }];
}
// Thin screen strokes along the edges of a polygon that face `side` ('left'|'right'|'top'|'bottom' or [dx,dy]).
export function rimLight({ layer = 'rim', points, side = 'left', color = '#ffd9a8', width = 3, opacity = 0.7, clip = true, budget }) {
  const sv = Array.isArray(side) ? unit(side) : { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] }[side];
  let area = 0;
  points.forEach((p, i) => { const q = points[(i + 1) % points.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const sgn = area > 0 ? 1 : -1, steps = [mk(budget, layer, { blendMode: 'screen', ...(clip ? { clipToBelow: true } : {}) })];
  let run = [];
  const flush = () => { if (run.length > 1) steps.push(kstroke(layer, run, color, width, { opacity, brush: 'brush', hardness: 0.6, smooth: false })); run = []; };
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], e = [q[0] - p[0], q[1] - p[1]], nrm = unit([e[1] * sgn, -e[0] * sgn]);
    if (nrm[0] * sv[0] + nrm[1] * sv[1] > 0.45) { if (!run.length) run.push(p); run.push(q); } else flush();
  });
  flush();
  return steps;
}

// ---------- texture, grain, vignette ----------
// Grey/white/black oil and dry_brush strokes on a soft_light layer, along `angle` (radians) inside `region`.
export function paintTexture({ layer = 'paint', region, strokes = 120, seed = 1, sizes = [7, 16], angle = 0, wobble = 0.25, len = [40, 110], opacity = 0.85, strokeOpacity = 0.35, clip = true, budget }) {
  const R = rand(seed), bb = bbox(region), out = [mk(budget, layer, { blendMode: 'soft_light', opacity, ...(clip ? { clipToBelow: true } : {}) })];
  const greys = ['#ffffff', '#000000', '#808080', '#c4c4c4', '#454545'];
  let n = 0, guard = 0;
  while (n < strokes && guard++ < strokes * 20) {
    const x = bb.x0 + R() * bb.w, y = bb.y0 + R() * bb.h;
    if (!pointInPoly([x, y], region)) continue;
    const a = angle + (R() - 0.5) * wobble * 2, l = len[0] + R() * (len[1] - len[0]), s = sizes[0] + R() * (sizes[1] - sizes[0]);
    out.push(kstroke(layer, [P2(x, y), P2(x + Math.cos(a) * l, y + Math.sin(a) * l)], greys[Math.floor(R() * greys.length)], round1(s), { brush: R() > 0.5 ? 'oil' : 'dry_brush', opacity: strokeOpacity, seed: n }));
    n++;
  }
  return out;
}
export function grain({ opacity = 0.15, name = 'grain', budget } = {}) {
  return [mk(budget, name, { blendMode: 'overlay', opacity }), { tool: 'draw_texture', layer: name, kind: 'grain', scale: 2, contrast: 1, color: '#000000', secondaryColor: '#ffffff', opacity: 0.5, seed: 2 }];
}
export function vignette({ opacity = 0.7, w = 1920, h = 1080, color = '#3a3040', name = 'vignette', budget } = {}) {
  return [mk(budget, name, { blendMode: 'multiply' }), rGrad(name, { type: 'radial', cx: w / 2, cy: round1(h * 0.52), r: round1(Math.hypot(w, h) * 0.58), r0: round1(Math.hypot(w, h) * 0.24), stops: [{ offset: 0, color: '#ffffff' }, { offset: 1, color }], opacity })];
}

// ---------- atmosphere ----------
// Multi-sine ridge polygon, closed along `bottom`. y = mean ridge height, amp = swing.
export function ridge({ y, amp = 30, seed = 1, width = 1920, bottom = 1090, step = 24, freq }) {
  const R = rand(seed), f = freq || 22 / width, ph = [R() * 6, R() * 6, R() * 6], pts = [[-10, bottom]];
  for (let x = -10; x <= width + 10; x += step) pts.push(P2(x, y + amp * (Math.sin(x * f + ph[0]) * 0.5 + Math.sin(x * f * 2.3 + ph[1]) * 0.3 + Math.sin(x * f * 5.1 + ph[2]) * 0.2)));
  pts.push([width + 10, bottom]);
  return pts;
}
// Sky: vertical gradient layer, optional sun glow (a faint pool).
export function sky({ name = 'sky', w = 1920, y0 = 0, y1, stops, glow, budget }) {
  const out = [mk(budget, name), vGradient({ layer: name, y0, y1, stops })];
  if (glow) out.push({ tool: 'draw_light', layer: name, kind: 'pool', cx: glow.at[0], cy: glow.at[1], radius: glow.r, color: glow.color || '#ffcf94', coreColor: glow.core || '#fff2d4', intensity: glow.intensity ?? 0.9, blend: 'add', falloff: glow.falloff ?? 2.2, innerRadius: glow.inner ?? 10 });
  return out;
}
// One atmosphere plane: vertical value gradient inside a ridge polygon. Far planes: light, low contrast, a
// little blur (2-4 px). Each plane needs its own value step or two planes read as one.
export function plane({ name, points, top, bottom, fadeTo, blur = 0, rim, budget }) {
  const bb = bbox(points), out = [mk(budget, name), vGradient({ layer: name, y0: bb.y0, y1: fadeTo ?? bb.y1, stops: [{ offset: 0, color: top }, { offset: 1, color: bottom }], points })];
  if (rim) out.push(kstroke(name, points.slice(1, -1), rim.color, rim.size || 4, { brush: 'brush', hardness: 0.4, opacity: rim.opacity ?? 0.3, smooth: true }));
  if (blur) out.push({ tool: 'adjust_layer', layer: name, blur });
  return out;
}
// Mist band in the horizon colour: alpha-stop gradient + faint clouds.
export function mist({ name = 'mist', y, h = 90, color = '#f3c296', opacity = 0.4, w = 1920, clouds = true, seed = 20, budget }) {
  const out = [mk(budget, name), vGradient({ layer: name, y0: y, y1: y + h, stops: [{ offset: 0, color: rgba(color, 0) }, { offset: 0.6, color: rgba(color, 150) }, { offset: 1, color: rgba(color, 0) }], opacity })];
  if (clouds) out.push({ tool: 'draw_texture', layer: name, kind: 'clouds', scale: 140, octaves: 3, threshold: 0.3, contrast: 1.1, color: lighten(color, 0.2), opacity: 0.18, seed, shape: 'rectangle', x: 0, y, width: w, height: h });
  return out;
}
// Screen layer of beams from `from` to each target. intensity 0.15-0.4.
export function shafts({ name = 'shafts', from, to, color = '#ffd49c', intensity = 0.3, radius = 70, opacity = 0.8, blur = 0, budget }) {
  return [mk(budget, name, { blendMode: 'screen', opacity }),
    ...to.map(([x, y], i) => ({ tool: 'draw_light', layer: name, kind: 'beam', x0: from[0], y0: from[1], x1: x, y1: y, radius: Array.isArray(radius) ? radius[i % radius.length] : radius, coreWidth: round1((Array.isArray(radius) ? radius[i % radius.length] : radius) * 0.35), color, intensity, blend: 'add', taper: 0.2 })),
    ...(blur ? [{ tool: 'adjust_layer', layer: name, blur }] : [])];
}
export function dust({ name = 'dust', area, count = 90, seed = 4, size = [1.5, 4], color = '#ffe8b8', opacity = 0.8, budget }) {
  return [mk(budget, name, { blendMode: 'screen' }), { tool: 'draw_scatter', layer: name, kind: 'dust', count, seed, size, color, opacity, area }];
}

// ---------- people ----------
// A simple mid-distance figure at 7.5 heads (head = height_px / 7.5), built from lit capsules. For figures at
// 1/6 of frame height or smaller; not a close-up. palette: { skin, coat, trousers, boots, hair }.
export function human({ cx, floorY, height_px, pose = 'stand', palette = {}, coat = true, hood = false, light = [0, 0], key, fill, shadow, name = 'human', budget }) {
  const u = height_px / 7.5, y = (hs) => floorY - hs * u, X = (d) => cx + d * u;
  const pal = { skin: '#c8957a', coat: '#4d5a4a', trousers: '#2f3440', boots: '#1d1b1c', hair: '#2a1d18', ...palette };
  const lf = { light, key, fill }, steps = [];
  if (shadow) {
    const d = unit(shadow.dir || [0.9, 0.18]), L = (shadow.len ?? 0.9) * height_px;
    steps.push(...castShadow({ points: capsulePts([cx, floorY], [cx + d[0] * L, floorY + d[1] * L], 0.42 * u, 0.16 * u, 8), color: shadow.color || '#4a4658', name: name + '-cast', budget }));
    steps.push(...occlusion({ points: ellipsePts(cx, floorY, 0.55 * u, 0.12 * u, 24), blur: Math.max(2, u * 0.25), name: name + '-occl', budget }));
  }
  const walk = pose === 'walk', st = walk ? 0.5 : 0;
  const leg = (side, fwd) => {   // side -1 left, +1 right; fwd -1..1 stride
    const hip = [X(0.3 * side), y(3.85)], knee = [X(0.3 * side + fwd * 0.28), y(2.05 + (fwd > 0 ? 0.15 : 0))], ank = [X(0.3 * side + fwd * st), y(0.25 + (fwd < 0 ? 0.12 : 0))];
    return [{ pts: capsulePts(hip, knee, 0.3 * u, 0.2 * u, 8), c: pal.trousers }, { pts: capsulePts(knee, ank, 0.2 * u, 0.13 * u, 8), c: pal.trousers }, { pts: ellipsePts(ank[0] + 0.1 * u * (fwd >= 0 ? 1 : -0.3), floorY - 0.12 * u - (fwd < 0 ? 0.12 * u : 0), 0.22 * u, 0.12 * u, 20), c: pal.boots }];
  };
  const legs = [...leg(-1, walk ? -1 : 0), ...leg(1, walk ? 1 : 0)];
  steps.push(mk(budget, name + '-legs'));
  legs.forEach((p) => steps.push(...litForm({ layer: name + '-legs', points: p.pts, base: p.c, create: false, ...lf })));
  // coat or shirt: torso, then arms
  const hem = coat ? 2.4 : 3.7, tw = coat ? 0.88 : 0.74;
  const torso = [[0.26, 6.12], [0.95, 5.92], [1.05, 5.5], [0.86, 4.95], [0.7, 4.3], [tw, hem], [-tw, hem], [-0.7, 4.3], [-0.86, 4.95], [-1.05, 5.5], [-0.95, 5.92], [-0.26, 6.12]].map(([dx, hs]) => P2(X(dx), y(hs)));
  steps.push(mk(budget, name + '-coat'));
  steps.push(...litForm({ layer: name + '-coat', points: torso, base: pal.coat, create: false, smooth: true, mode: 'linear', ...lf }));
  if (coat) steps.push(kstroke(name + '-coat', [P2(cx, y(5.95)), P2(cx, y(hem + 0.05))], darken(pal.coat, 0.55), Math.max(1, round1(u * 0.07)), { opacity: 0.55 }));
  const arm = (side, sw) => {
    const sh = [X(1.0 * side), y(5.8)], el = [X(1.12 * side + sw * 0.1), y(4.5)], wr = [X(1.05 * side + sw * 0.4), y(3.55 + (sw > 0 ? 0.25 : 0))];
    return { a: capsulePts(sh, el, 0.24 * u, 0.19 * u, 8), b: capsulePts(el, wr, 0.19 * u, 0.14 * u, 8), hand: ellipsePts(wr[0], wr[1] + 0.2 * u, 0.13 * u, 0.2 * u, 16) };
  };
  const arms = [arm(-1, walk ? 1 : 0), arm(1, walk ? -1 : 0)];
  arms.forEach((a) => { steps.push(...litForm({ layer: name + '-coat', points: a.a, base: pal.coat, create: false, ...lf }), ...litForm({ layer: name + '-coat', points: a.b, base: pal.coat, create: false, ...lf })); });
  // skin: neck, head, hands
  steps.push(mk(budget, name + '-skin'));
  const faceBase = hood ? darken(pal.skin, 0.3) : pal.skin;
  steps.push(...litForm({ layer: name + '-skin', points: capsulePts([cx, y(6.1)], [cx, y(6.7)], 0.16 * u, 0.15 * u, 6), base: darken(pal.skin, 0.12), create: false, ...lf }));
  steps.push(...litForm({ layer: name + '-skin', points: ellipsePts(cx, y(7.0), 0.39 * u, 0.5 * u, 40), base: faceBase, create: false, mode: 'radial', ...lf }));
  arms.forEach((a) => steps.push(...litForm({ layer: name + '-skin', points: a.hand, base: pal.skin, create: false, ...lf })));
  // hair or hood
  steps.push(mk(budget, name + '-top'));
  if (hood) {
    const outer = ellipsePts(cx, y(7.0), 0.6 * u, 0.68 * u, 40);
    steps.push(...litForm({ layer: name + '-top', points: outer, base: pal.coat, create: false, mode: 'radial', ...lf }));
    steps.push(erase(name + '-top', poly(ellipsePts(cx, y(6.88), 0.3 * u, 0.4 * u, 32))));
  } else {
    const cap = ellipsePts(cx, y(7.08), 0.42 * u, 0.5 * u, 40).filter((p) => p[1] < y(7.0) + 0.05 * u);
    steps.push(...litForm({ layer: name + '-top', points: cap, base: pal.hair, create: false, mode: 'radial', ...lf }));
  }
  return steps;
}
// Flat 1.8 m silhouette in one colour, for sheets and key art. One layer.
export function scaleFigure({ x, floorY, px_per_m, color = '#16161c', height_m = 1.8, name = 'scale', budget }) {
  const H = height_m * px_per_m, u = H / 7.5, y = (hs) => floorY - hs * u, X = (d) => x + d * u;
  const steps = [mk(budget, name)], put = (pts) => steps.push(kfill(name, poly(pts), color));
  put(capsulePts([X(-0.3), y(3.85)], [X(-0.3), y(0.2)], 0.3 * u, 0.13 * u, 8)); put(capsulePts([X(0.3), y(3.85)], [X(0.3), y(0.2)], 0.3 * u, 0.13 * u, 8));
  put([[0.26, 6.12], [0.95, 5.92], [1.05, 5.5], [0.86, 4.95], [0.7, 4.3], [0.8, 3.7], [-0.8, 3.7], [-0.7, 4.3], [-0.86, 4.95], [-1.05, 5.5], [-0.95, 5.92], [-0.26, 6.12]].map(([dx, hs]) => P2(X(dx), y(hs))));
  put(capsulePts([X(-1.0), y(5.8)], [X(-1.08), y(3.7)], 0.23 * u, 0.14 * u, 6)); put(capsulePts([X(1.0), y(5.8)], [X(1.08), y(3.7)], 0.23 * u, 0.14 * u, 6));
  put(ellipsePts(x, y(7.0), 0.39 * u, 0.5 * u, 32)); put(capsulePts([x, y(6.1)], [x, y(6.7)], 0.16 * u, 0.15 * u, 6));
  return steps;
}

// ---------- sidecar ----------
// Pixel windows to the fractions concept.json wants (set.focal and set.depth_bands). Print the result and paste it.
export function sidecar({ focal, depth_bands, w = 1920, h = 1080 }) {
  const f3 = (v) => Math.round(v * 1000) / 1000;
  return {
    focal: { x: f3(focal[0] / w), y: f3(focal[1] / h), w: f3(focal[2] / w), h: f3(focal[3] / h) },
    depth_bands: Object.fromEntries(Object.entries(depth_bands).map(([k, [a, b]]) => [k, [f3(a / h), f3(b / h)]])),
  };
}

// A Scene with the layer warning off: the budget tracker is the guard, and merges reset the count.
export const realScene = (w, h, o = {}) => new Scene(w, h, { maxLayers: 10000, ...o });
