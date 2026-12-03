// concept-forge kit: the shared helpers that scene generators (build.mjs files) are written on.
// Every helper returns plain drawing-mcp steps (objects); nothing here talks to the server.
// See docs/KIT.md. Zero dependencies, Node >= 18.
//
// Pieces: palette P · shape descriptors (ellipse, rrect, poly, smoothPoly, lens, crescent,
// teardrop) · fill/erase/shiftShape · part() · Scene builder · small props (star, ribbon,
// vine, cloudPuff, motionLines, speechBubble, groundShadow) · place() and lean() ·
// writeJson() · pyRandom().
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

// ---------- palette ----------
// P holds the colours the kit helpers use by default (ink outlines, paper, gold stars). It starts as the
// pilot's palette. A build script for any other concept calls usePalette(concept.palette) first, so no
// helper default leaks a colour that is not in that concept's palette.
export const P = { paper: '#f6eedd', ink: '#3b2a25', moss: '#7bbf5a', moss_shade: '#4f8f62', leaf: '#c3e27f', rain: '#5cc8f2', sky: '#a8dcf0', sky_shade: '#6fa9d6', sand: '#ebcf98', sand_shade: '#c9966f', terracotta: '#d9774b', thistle: '#9a62b3', thistle_shade: '#634184', gold: '#f2c14e', white: '#ffffff' };

// Replace the kit's default colours with a concept palette. gold falls back to the palette's gold,
// then its first set accent if given as accentName, then its most saturated colour.
export function usePalette(pal, { accentName } = {}) {
  if (!pal || !pal.ink || !pal.paper) throw new Error('usePalette needs a palette with ink and paper');
  for (const k of Object.keys(P)) delete P[k];
  Object.assign(P, pal, { white: '#ffffff' });
  if (!pal.gold) {
    const sat = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
    P.gold = (accentName && pal[accentName]) || Object.entries(pal).filter(([k]) => !['paper', 'ink'].includes(k)).map(([, v]) => v).sort((a, b) => sat(b) - sat(a))[0] || pal.ink;
  }
  return P;
}

export const MAX_LAYERS = 28;
const r1 = (n) => Math.round(n * 10) / 10;     // 0.1 px: keeps scene JSON small
const r6 = (n) => Math.round(n * 1e6) / 1e6;   // strips float noise after shifts and rotations
export const round1 = r1;
// Round half to even on the exact decimal value, like Python's round(v, d). Used by the curve helpers so
// layouts first made in Python reproduce exactly.
export function pyRound(v, d = 0) {
  const k = 10 ** d, s = Math.abs(v).toFixed(d + 30), cut = s.indexOf('.') + 1 + d;
  const head = Math.round(Number(s.slice(0, d ? cut : cut - 1)) * k), tail = s.slice(cut);
  const up = tail[0] > '5' || (tail[0] === '5' && (/[1-9]/.test(tail.slice(1)) || head % 2 === 1));
  return (Math.sign(v) * (head + (up ? 1 : 0))) / k;
}

// ---------- shape descriptors: plain objects that are spread into draw_gradient / erase ----------
export const ellipse = (cx, cy, rx, ry, rotation) => ({ shape: 'ellipse', cx, cy, rx, ry, ...(rotation ? { rotation } : {}) });
export const rrect = (x, y, width, height, radius, rotation) => ({ shape: 'rounded_rectangle', x, y, width, height, radius, ...(rotation ? { rotation } : {}) });
export const poly = (points, smooth = false) => ({ shape: 'polygon', smooth, points });
// Same as poly() but without the smooth flag (what the pilot characters emitted).
export const polyRaw = (points) => ({ shape: 'polygon', points });

// Catmull-Rom through points, resampled to dense points (per = samples per segment).
// closed: wraps round (n*per points); open: ends at the last point. digits: round to 10^-digits.
export function catmull(points, { closed = false, per = 8, digits = 1 } = {}) {
  const n = points.length, out = [], rd = (v) => pyRound(v, digits);
  const at = (i) => closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < per; j++) {
      const t = j / per, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3);
      out.push([rd(f(p0[0], p1[0], p2[0], p3[0])), rd(f(p0[1], p1[1], p2[1], p3[1]))]);
    }
  }
  if (!closed) out.push([rd(points[n - 1][0]), rd(points[n - 1][1])]);
  return out;
}
// A smooth closed polygon as dense points with smooth:false, so fill and erase match exactly.
// Repeat a vertex to keep a sharp corner.
export const smoothPoly = (points, o = {}) => poly(catmull(points, { ...o, closed: true }), false);
// An open curve through control points, about n samples in all.
export const curve = (ctrl, { n = 40, digits = 1 } = {}) => catmull(ctrl, { per: Math.floor(n / (ctrl.length - 1)) + 1, digits });

// Pointed leaf from base to tip, width w at its fullest.
export function lens(base, tip, w, { n = 14, digits = 1 } = {}) {
  const [bx, by] = base, [tx, ty] = tip, dx = tx - bx, dy = ty - by, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  const k = 10 ** digits, rd = (v) => Math.round(v * k) / k;
  const side = (sg) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, off = sg * w * Math.sin(Math.PI * t) * (1 - 0.35 * t); return [rd(bx + dx * t + nx * off), rd(by + dy * t + ny * off)]; });
  return polyRaw([...side(1), ...side(-1).reverse().slice(1, -1)]);
}
// Crescent: ellipse (cx,cy,rx,ry) minus the same ellipse moved by (dx,dy) (toward the light).
// Returns the sliver on the far side as one polygon: the kept outer arc, then the inner arc back.
export function crescent(cx, cy, rx, ry, dx, dy, { n = 48 } = {}) {
  const at = (ox, oy, i) => { const a = (2 * Math.PI * i) / n; return [cx + ox + rx * Math.cos(a), cy + oy + ry * Math.sin(a)]; };
  const norm = ([x, y], ox, oy) => ((x - cx - ox) / rx) ** 2 + ((y - cy - oy) / ry) ** 2;
  // one contiguous run of indices whose points satisfy keep(), starting where the run begins
  const run = (ox, oy, keep) => {
    const ok = Array.from({ length: n }, (_, i) => keep(at(ox, oy, i)));
    const start = ok.findIndex((v, i) => v && !ok[(i + n - 1) % n]);
    const out = [];
    if (start < 0) return out;
    for (let k = 0; k < n && ok[(start + k) % n]; k++) out.push(at(ox, oy, (start + k) % n));
    return out;
  };
  const outer = run(0, 0, (p) => norm(p, dx, dy) >= 1);
  const inner = run(dx, dy, (p) => norm(p, 0, 0) <= 1).reverse();
  return polyRaw([...outer, ...inner].map(([x, y]) => [r1(x), r1(y)]));
}
// Teardrop (tip up) of size s at (cx,cy), rotated by rot degrees, offset by (dx,dy). Integer points.
const DROP = [[0, -1], [0, -1], [0.25, -0.6], [0.48, -0.2], [0.55, 0.2], [0.42, 0.55], [0.15, 0.73], [0, 0.76], [-0.15, 0.73], [-0.42, 0.55], [-0.55, 0.2], [-0.48, -0.2], [-0.25, -0.6]];
export function teardropPoints(cx, cy, s, rot = 0, dx = 0, dy = 0) {
  const c = Math.cos((rot * Math.PI) / 180), sn = Math.sin((rot * Math.PI) / 180);
  return DROP.map(([x, y]) => [pyRound(cx + x * s * c - y * s * sn + dx), pyRound(cy + x * s * sn + y * s * c + dy)]);
}
export const teardrop = (cx, cy, s, rot = 0) => poly(teardropPoints(cx, cy, s, rot), true);

// ---------- fill / erase ----------
// Move a shape by (dx,dy): points, cx/cy and x/y all shift. Results are cleaned of float noise.
export function shiftShape(s, dx, dy) {
  const o = { ...s };
  if (o.points) o.points = o.points.map(([x, y, ...rest]) => [r6(x + dx), r6(y + dy), ...rest]);
  if (o.cx !== undefined) { o.cx = r6(o.cx + dx); o.cy = r6(o.cy + dy); }
  if (o.x !== undefined) { o.x = r6(o.x + dx); o.y = r6(o.y + dy); }
  return o;
}
export const fill = (layer, shape, color, extra = {}) => ({ tool: 'draw_gradient', layer, color, ...shape, ...extra });
// Erase a shape. A polygon is sent as "points", which the engine accepts for erase as it does for
// draw_gradient (it reads polygon ?? points). Not "polygon": forge's use-step scaling (dx/dy/s) only
// moves the keys it knows, and "polygon" is not one of them, so a placed part would erase in the wrong place.
export const erase = (layer, shape) => ({ tool: 'erase', layer, ...shape });
export const addLayer = (name, o = {}) => ({ tool: 'add_layer', name, ...o });
export const stroke = (layer, points, color = P.ink, size = 3, o = {}) => ({ tool: 'stroke', layer, brush: 'pen', size, color, points, ...o });
// A tapered ink stroke for brows and mouths: pressure 0.45 -> 1 -> 0.45 over a-b.
export const brow = (layer, a, b, size = 6, color = P.ink) => stroke(layer, [[a[0], a[1], 0.45], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1], [b[0], b[1], 0.45]], color, size, { brush: 'ink', smooth: true });
// Ink outline on its own layer below `layer`.
export const inkOutline = (layer, size = 5, color = P.ink) => [addLayer(layer + '-ink', { below: layer }), { tool: 'layer_effect', effect: 'outline', layer, targetLayer: layer + '-ink', size, color }];

// ---------- part ----------
// One material, built bottom to top, so ink and fill never mix:
//   <name>-ink   outline under the fill
//   <name>       flat fill (every shape)
//   <name>-shade clipToBelow, normal blend, whole layer filled with the palette *_shade colour, then
//                the same shapes erased after moving toward the light: what is left is the crescent
//   <name>-hi    clipToBelow highlight shapes (optional)
// opts: color, shade (colour, or null for no shade), off [dx,dy] toward the light (default [-10,-10]),
//   ow outline px (5), ink colour, outline (false to skip), below (layer to sit under),
//   fullShade (no erase), eraseShapes (custom erase shapes), under (steps drawn on the part layer before the shapes: a stem), shapeShade (fill the shade with the shapes instead of the whole layer), shadeBlend ('multiply'), shadeOpacity,
//   hi { shapes, color, blend, opacity }.
export function part(name, shapes, o = {}) {
  const { color, shade, off = [-10, -10], ow = 5, ink = P.ink, outline = true, below, fullShade, eraseShapes, shadeBlend, shadeOpacity, hi, under = [], shapeShade } = o;
  const st = [addLayer(name, below ? { below } : {}), ...under];
  for (const s of shapes) st.push(fill(name, s, color));
  if (outline) st.push(...inkOutline(name, ow, ink));
  if (shade) {
    st.push(addLayer(name + '-shade', { above: name, clipToBelow: true, ...(shadeBlend ? { blendMode: shadeBlend } : {}), ...(shadeOpacity ? { opacity: shadeOpacity } : {}) }));
    if (shapeShade) for (const s of shapes) st.push(fill(name + '-shade', s, shade));
    else st.push(fill(name + '-shade', {}, shade)); // whole layer; the clip keeps it inside the part
    if (!fullShade) for (const s of eraseShapes ?? shapes.map((x) => shiftShape(x, off[0], off[1]))) st.push(erase(name + '-shade', s));
  }
  if (hi?.shapes?.length) st.push(...hiLayer(name, hi.shapes, hi.color, hi));
  return st;
}
// Highlight layer clipped on the part's shade layer (or on the part when it has no shade).
export function hiLayer(name, shapes, color = P.white, { blend, opacity, hasShade = true } = {}) {
  const st = [addLayer(name + '-hi', { above: hasShade ? name + '-shade' : name, clipToBelow: true, ...(blend ? { blendMode: blend } : {}), ...(opacity ? { opacity } : {}) })];
  for (const s of shapes) st.push(fill(name + '-hi', s, color));
  return st;
}

// ---------- scene builder ----------
// Collects steps, counts layers (warns past MAX_LAYERS), and writes the scene JSON only when it changed.
export class Scene {
  constructor(width, height, { background, save, name = 'scene', maxLayers = MAX_LAYERS } = {}) {
    Object.assign(this, { width, height, background, save, name, maxLayers, steps: [], layers: 0 });
  }
  push(...steps) {
    for (const s of steps.flat()) {
      this.steps.push(s);
      if (s.tool === 'add_layer' && ++this.layers === this.maxLayers + 1) console.warn(`kit: ${this.name} passes ${this.maxLayers} layers; merge finished parts`);
    }
    return this;
  }
  layer(name, o = {}) { return this.push(addLayer(name, o)); }
  use(file, o = {}) { return this.push({ use: file, ...o }); }
  part(name, shapes, o) { return this.push(part(name, shapes, o)); }
  hi(name, shapes, color, o) { return this.push(hiLayer(name, shapes, color, o)); }
  fill(layer, shape, color, extra) { return this.push(fill(layer, shape, color, extra)); }
  toJSON() {
    return { canvas: { width: this.width, height: this.height, ...(this.background ? { background: this.background } : {}) }, steps: this.steps, ...(this.save ? { save: { png: this.save } } : {}) };
  }
  // Write { canvas, steps, save }. Returns true when the file changed.
  writeScene(path) { return writeJson(path, this.toJSON()); }
  // Write a parts file: { steps } (or a bare array with bare: true). Returns true when changed.
  writeSteps(path, { bare = false } = {}) { return writeJson(path, bare ? this.steps : { steps: this.steps }); }
}
// 1-space JSON, written only when the text differs. Creates folders. Returns true when written.
export function writeJson(path, data) {
  const text = JSON.stringify(data, null, 1);
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return false;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  return true;
}

// ---------- props ----------
// Ground shadow: a flat ellipse. opacity sits on the layer (default) or on the fill (on: 'fill').
export function groundShadow(name, { cx = 256, cy = 595, rx = 128, ry = 8, color = P.ink, opacity = 0.3, on = 'layer', blend } = {}) {
  const layerOpts = { ...(on === 'layer' ? { opacity } : {}), ...(blend ? { blendMode: blend } : {}) };
  return [addLayer(name, layerOpts), fill(name, ellipse(cx, cy, rx, ry), color, on === 'fill' ? { opacity } : {})];
}
// Short parallel streaks behind a mover. lines: [[x, y, length], ...]; angle: where the streak points (180 = left).
export function motionLines(layer, lines, { angle = 180, size = 4, color = P.ink } = {}) {
  const a = (angle * Math.PI) / 180;
  return lines.map(([x, y, len]) => stroke(layer, [[x, y], [r6(x + Math.cos(a) * len), r6(y + Math.sin(a) * len)]], color, size, { smooth: false }));
}
// White rounded box with ink outline and a triangular tail pointing at `tail` [x,y].
export function speechBubble(name, { x, y, w, h, tail, radius = 14, ow = 3 }) {
  const bx = Math.min(Math.max(tail[0], x + radius + 10), x + w - radius - 30), by = y + h;
  return [addLayer(name), fill(name, rrect(x, y, w, h, radius), P.white), fill(name, poly([[bx, by - 2], [bx + 24, by - 2], [tail[0], tail[1]]]), P.white), ...inkOutline(name, ow)];
}
// Four-point star, ink outlined (reads on light backgrounds).
export function star(layer, cx, cy, r, color = P.gold, { inner = 0.28, ink = P.ink, size = 3 } = {}) {
  const k = r * inner, pts = [[cx, cy - r], [cx + k, cy - k], [cx + r, cy], [cx + k, cy + k], [cx, cy + r], [cx - k, cy + k], [cx - r, cy], [cx - k, cy - k]];
  return [fill(layer, poly(pts), color), stroke(layer, [...pts, pts[0]], ink, size)];
}
// Ribbon along a quadratic Bezier (ctrl = 3 points), width w0 -> w1, outlined in ink.
export function ribbon(layer, ctrl, w0, w1, color, { n = 24, ink = P.ink, size = 3 } = {}) {
  const [[x0, y0], [x1, y1], [x2, y2]] = ctrl;
  const pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * x1 + t * t * x2, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * y1 + t * t * y2]; });
  const left = [], right = [];
  pts.forEach(([x, y], i) => {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, w = (w0 + ((w1 - w0) * i) / n) / 2;
    left.push([pyRound(x - (dy / m) * w, 1), pyRound(y + (dx / m) * w, 1)]); right.push([pyRound(x + (dy / m) * w, 1), pyRound(y - (dx / m) * w, 1)]);
  });
  const outline = [...left, ...right.reverse()];
  return [fill(layer, poly(outline), color), stroke(layer, [...outline, outline[0]], ink, size)];
}
// Thorny vine along a Catmull-Rom curve: alternating spikes behind, a fat outlined stroke, a shade line.
export function vine(layer, ctrl, { size = 24, spikeEvery = 5, color = P.thistle, spike = P.thistle_shade, ink = P.ink } = {}) {
  const pts = curve(ctrl), st = [];
  for (let i = 2; i < pts.length - 1; i += spikeEvery) {
    const a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m;
    const sg = Math.floor(i / spikeEvery) % 2 === 0 ? 1 : -1, [x, y] = pts[i], bw = 7;
    const tri = [[x - (dx / m) * bw + nx * sg * size * 0.3, y - (dy / m) * bw + ny * sg * size * 0.3], [x + (dx / m) * bw + nx * sg * size * 0.3, y + (dy / m) * bw + ny * sg * size * 0.3], [x + nx * sg * size * 1.05 + (dx / m) * 4, y + ny * sg * size * 1.05 + (dy / m) * 4]];
    st.push(fill(layer, poly(tri), spike), stroke(layer, [...tri, tri[0]], ink, 3));
  }
  st.push(stroke(layer, pts.map((p) => [...p, 1]), color, size, { brush: 'ink', taper: 0, outline: ink, outlineWidth: 4, join: true }));
  st.push(stroke(layer, pts.map(([x, y]) => [x + size * 0.18, y + size * 0.2]), spike, 4));
  return st;
}
// Cartoon cloud of width w centred on (cx,cy), ink outlined, with a multiply shade and an optional happy face.
export function cloudPuff(name, cx, cy, w, { face = true } = {}) {
  const h = w * 0.55, white = P.white;
  const st = [addLayer(name), fill(name, ellipse(cx - w * 0.28, cy + h * 0.1, w * 0.26, h * 0.36), white), fill(name, ellipse(cx + w * 0.05, cy - h * 0.12, w * 0.3, h * 0.5), white), fill(name, ellipse(cx + w * 0.32, cy + h * 0.1, w * 0.24, h * 0.34), white), fill(name, rrect(cx - w * 0.5, cy + h * 0.05, w, h * 0.4, h * 0.2), white), ...inkOutline(name, 5),
    addLayer(name + '-shade', { clipToBelow: true, blendMode: 'multiply' }), fill(name + '-shade', rrect(cx - w * 0.55, cy - h * 0.1, w * 1.1, h * 0.7, h * 0.25), P.sky),
    erase(name + '-shade', rrect(cx - w * 0.6, cy - h * 0.35, w * 1.15, h * 0.7, h * 0.25))];
  if (face) st.push(addLayer(name + '-face'), stroke(name + '-face', [[cx - w * 0.2, cy + h * 0.06], [cx - w * 0.13, cy - h * 0.04], [cx - w * 0.06, cy + h * 0.06]], P.ink, 4), stroke(name + '-face', [[cx + w * 0.08, cy + h * 0.06], [cx + w * 0.15, cy - h * 0.04], [cx + w * 0.22, cy + h * 0.06]], P.ink, 4), stroke(name + '-face', [[cx - w * 0.06, cy + h * 0.16], [cx + w * 0.04, cy + h * 0.28], [cx + w * 0.14, cy + h * 0.16]], P.ink, 4));
  return st;
}

// ---------- placement ----------
// Character sprites are 512x640 with x centre 256 and the baseline (feet) at y 600.
export const SPRITE = { w: 512, h: 640, cx: 256, base: 600 };
// load_image step that puts a sprite's feet at (cx, floorY) at the given scale.
export function place(png, { cx, floorY, scale = 1, layer = 'cast' }) {
  return { tool: 'load_image', path: png, layer, x: r6(cx - SPRITE.cx * scale), y: r6(floorY - SPRITE.base * scale), width: r6(SPRITE.w * scale), height: r6(SPRITE.h * scale) };
}
// Rotate layers together about an anchor (lean a character: everything except feet and ground shadow).
export const lean = (layers, deg, anchor, { dx, dy } = {}) => ({ tool: 'transform_layer', updates: layers.map((layer) => ({ layer, rotate: deg, anchor, ...(dx ? { dx } : {}), ...(dy ? { dy } : {}) })) });

// ---------- seeded random that matches Python's random.seed(n) / randint(a, b) ----------
// Lets a Python-made layout (rain, grass) be reproduced exactly from JavaScript.
export function pyRandom(seed) {
  const mt = new Uint32Array(624), imul = Math.imul;
  const init = (s) => { mt[0] = s >>> 0; for (let i = 1; i < 624; i++) mt[i] = (imul(1812433253, mt[i - 1] ^ (mt[i - 1] >>> 30)) + i) >>> 0; };
  init(19650218);
  let i = 1, j = 0; const key = [seed >>> 0];
  for (let k = Math.max(624, key.length); k; k--) { mt[i] = ((mt[i] ^ imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1664525)) + key[j] + j) >>> 0; i++; j++; if (i >= 624) { mt[0] = mt[623]; i = 1; } if (j >= key.length) j = 0; }
  for (let k = 623; k; k--) { mt[i] = ((mt[i] ^ imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1566083941)) - i) >>> 0; i++; if (i >= 624) { mt[0] = mt[623]; i = 1; } }
  mt[0] = 0x80000000;
  let idx = 624;
  const next = () => {
    if (idx >= 624) {
      for (let k = 0; k < 624; k++) { const y = (mt[k] & 0x80000000) | (mt[(k + 1) % 624] & 0x7fffffff); mt[k] = mt[(k + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0); }
      idx = 0;
    }
    let y = mt[idx++]; y ^= y >>> 11; y ^= (y << 7) & 0x9d2c5680; y ^= (y << 15) & 0xefc60000; y ^= y >>> 18;
    return y >>> 0;
  };
  return {
    // integer in [a, b], same sequence as Python's randint
    randint(a, b) { const n = b - a + 1, bits = 32 - Math.clz32(n); let r; do { r = next() >>> (32 - bits); } while (r >= n); return a + r; },
  };
}
