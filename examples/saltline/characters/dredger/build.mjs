// The Dredger: three orthographic views (front, side, back) on shared guide lines.
// Canvas 512x640, ground line y 600, apex y 40 (560 px = 9 m, 62.2 px per metre), x centre 256.
// Light: key top-right (warm), cool fill from the dusk sky, ground bounce from wet sand.
// Run: node build.mjs   then   node ../../../../scripts/forge.mjs run <view>.scene.json
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';
import { poly, fill, stroke } from '../../../../scripts/lib/kit.mjs';
import * as K from '../../../../scripts/lib/kit-real.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PAL = JSON.parse(readFileSync(join(HERE, '../../concept.json'), 'utf8')).palette;
const W = 512, H = 640, GY = 600;
const KEY = K.mix(PAL.gold, PAL.paper, 0.35), FILL = PAL.dusk_sky, BOUNCE = K.mix(PAL.sand, PAL.haze, 0.45);
const LIGHT = [900, -380]; // top right, far
const RIMDIR = [0.75, -0.65];
const C = {
  rust: PAL.rust, rustS: PAL.rust_shade, rub: PAL.rubber, ink: PAL.ink, lamp: PAL.dredger_lamp,
  teeth: K.mix(PAL.sand_shade, PAL.sand, 0.12), steel: K.mix(PAL.sand_shade, PAL.rubber, 0.35),
  hullc: K.mix(PAL.rust_shade, PAL.ink, 0.22), cab: K.mix(PAL.rust_shade, PAL.rust, 0.5), boomc: K.mix(PAL.rust, PAL.dusk_horizon, 0.3),
  dark: K.mix(PAL.ink, PAL.rubber, 0.5), drip: K.mix(PAL.rust_shade, PAL.ink, 0.55),
};
const lerp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
const mirror = (pts) => pts.map(([x, y]) => [512 - x, y]).reverse();
const bev = (x0, y0, x1, y1, c = 8) => [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];
const quadAlong = (a, b, w0, w1 = w0) => { // a quad around the segment a-b, widths at a and b
  const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), n = [-d[1] / l, d[0] / l];
  return [[a[0] + n[0] * w0 / 2, a[1] + n[1] * w0 / 2], [b[0] + n[0] * w1 / 2, b[1] + n[1] * w1 / 2], [b[0] - n[0] * w1 / 2, b[1] - n[1] * w1 / 2], [a[0] - n[0] * w0 / 2, a[1] - n[1] * w0 / 2]];
};
const ptsBB = (pts) => K.bbox(pts);

function view(id) {
  const b = new K.LayerBudget();
  const S = [];
  const add = (...s) => S.push(...s.flat());
  const room = (n) => { if (b.count + n > 29) add(b.flatten()); };
  let seed = 10;
  let recOn = false;
  const on = () => { recOn = true; };
  // one lit hard-surface part: lit form + optional bloom, paint, bounce, rim
  const part = (name, pts, base, o = {}) => {
    room(recOn && o.contour !== false ? 7 : 6);
    seed++;
    add(K.litForm({ layer: name, points: pts, light: LIGHT, base, key: KEY, fill: FILL, mode: o.mode, local: o.local, budget: b }));
    const bb = ptsBB(pts);
    if (o.bloom !== false && bb.w > 40 && bb.h > 40) {
      add(b.layer(name + '-bloom', { blendMode: o.bloomBlend || 'overlay', clipToBelow: true, opacity: o.bloomOpacity ?? 0.5 }),
        { tool: 'draw_texture', layer: name + '-bloom', kind: 'clouds', scale: o.bloomScale || 34, octaves: 4, threshold: 0.52, contrast: 1.7, color: o.bloom || C.rust, opacity: 0.9, seed, shape: 'rectangle', x: bb.x0, y: bb.y0, width: bb.w, height: bb.h });
    }
    if (o.paint !== 0) add(K.paintTexture({ layer: name + '-paint', region: pts, strokes: o.paint ?? Math.round(Math.max(18, bb.w * bb.h / 900)), seed, sizes: [5, 12], angle: o.angle ?? -0.2, len: [30, 90], budget: b }));
    if (o.bounce !== false && bb.y1 > 440) add(K.bounce({ layer: name + '-bounce', points: pts, at: [bb.cx, GY], r: Math.max(80, Math.min(190, bb.w * 0.6)), color: BOUNCE, opacity: 0.4, budget: b }));
    if (o.rim !== false) add(K.rimLight({ layer: name + '-rim', points: pts, side: RIMDIR, color: o.rimColor || K.mix(KEY, '#ffffff', 0.25), width: o.rimW || 2.4, opacity: 0.8, budget: b }));
    if (recOn && o.contour !== false) add(b.layer(name + '-ct'), contourSteps(name + '-ct', pts)); // drawn per part so nearer parts cover it
  };
  const metalPart = (name, pts, base, o = {}) => {
    room(4);
    add(K.metal({ layer: name, points: pts, axis: o.axis || 'h', base, streaks: o.streaks ?? 140, seed: ++seed, spec: o.spec ?? true, budget: b }));
    if (o.rim !== false) add(K.rimLight({ layer: name + '-rim', points: pts, side: RIMDIR, color: K.mix(KEY, '#ffffff', 0.25), width: 2, opacity: 0.7, budget: b }));
  };
  const detail = (name, steps) => { room(2); add(b.layer(name), steps); };
  const dark = (l, p, w = 2.4, o = {}) => stroke(l, p, C.ink, w, { opacity: 0.8, ...o });
  const lite = (l, p, w = 1.4, o = {}) => stroke(l, p, K.mix(KEY, C.rust, 0.3), w, { opacity: 0.5, ...o });
  const rivets = (l, pts, color = C.ink) => pts.map(([x, y]) => fill(l, { shape: 'ellipse', cx: x, cy: y, rx: 1.8, ry: 1.8 }, color, { opacity: 0.7 }));
  const drips = (l, list, color = C.drip) => list.map(([x, y, len], i) => stroke(l, [[x, y], [x + (i % 3 - 1) * 0.8, y + len]], color, 2 + (i % 2), { opacity: 0.55, brush: 'dry_brush' }));

  // ---- ground: shadow falls away to the left (key from the right) ----
  const cs = view_cfg[id];
  // the shadow stays inside the sheet (feathered, never cut by the canvas edge) and falls left, away from the key
  add(K.castShadow({ points: K.ellipsePts(cs.shx, GY - 1, cs.shrx, 11, 48), contact: [cs.shx + cs.shrx * 0.5, GY - 2], name: 'cast', color: '#3a3548', budget: b }));
  add(K.occlusion({ points: K.ellipsePts(cs.occl[0], GY - 1, cs.occl[1], 5, 48), blur: 5, name: 'occl', budget: b }));

  cs.build({ b, add, part, metalPart, detail, dark, lite, rivets, drips, on });
  add(b.flatten());
  finish(id, b, add);
  const sc = K.realScene(W, H, { save: `../../out/dredger-${id}.png` });
  sc.push(S);
  sc.writeScene(join(HERE, `${id}.scene.json`));
  return S.length;
}

// ---------------- shared sub-assemblies ----------------
// lattice between two legs of the A frame (front/back views)
function mastLegs({ part, detail, dark, lite }) {
  const left = [[150, 420], [186, 420], [265, 70], [247, 70]], right = mirror(left);
  part('mast-l', left, C.boomc, { mode: 'linear', bounce: false });
  part('mast-r', right, C.boomc, { mode: 'linear', bounce: false });
  const xl = (y) => 168 + (256 - 168) * (420 - y) / 350;
  detail('mast-lattice', (() => {
    const o = [];
    const ys = [400, 350, 300, 250, 200, 150, 105];
    ys.forEach((y, i) => {
      o.push(dark('mast-lattice', [[xl(y) + 8, y], [512 - xl(y) - 8, y]], 3.4, { opacity: 0.85 }), lite('mast-lattice', [[xl(y) + 8, y - 2], [512 - xl(y) - 8, y - 2]], 1.4));
      if (i < ys.length - 1) {
        const y2 = ys[i + 1];
        o.push(dark('mast-lattice', [[xl(y) + 8, y], [512 - xl(y2) - 8, y2]], 2.2, { opacity: 0.7 }), dark('mast-lattice', [[512 - xl(y) - 8, y], [xl(y2) + 8, y2]], 2.2, { opacity: 0.7 }));
      }
    });
    return o;
  })());
}
const apex = ({ part, metalPart, detail, dark }, cx = 256) => {
  part('apex', bev(cx - 32, 40, cx + 32, 88, 9), C.steel, { bloom: false, paint: 14, bounce: false });
  metalPart('sheave', K.circlePts(cx, 64, 15, 40), C.teeth, { axis: 'h', streaks: 40 });
  detail('apex-detail', [dark('apex-detail', [[cx - 24, 88], [cx + 24, 88]], 3), fill('apex-detail', { shape: 'ellipse', cx, cy: 64, rx: 4.5, ry: 4.5 }, C.ink, { opacity: 0.9 })]);
};

// track unit seen end-on (front/back): cleats, hub, guard plate
function trackEnd(h, x0, x1, kind) {
  const { part, metalPart, detail, dark, lite, rivets, drips } = h;
  part('track-' + x0, bev(x0, 506, x1, 600, 13), C.rub, { bloom: false, paint: 26, rimW: 2.4 });
  platewash(h.b, h.add, 'tw-' + x0, x0, 506, x1, 600);
  const cx = (x0 + x1) / 2;
  detail('track-detail-' + x0, [
    ...Array.from({ length: 9 }, (_, i) => dark('track-detail-' + x0, [[x0 + 5, 516 + i * 9.6], [x1 - 5, 516 + i * 9.6]], 2.2, { opacity: 0.85 })),
    ...Array.from({ length: 9 }, (_, i) => lite('track-detail-' + x0, [[x0 + 5, 514 + i * 9.6], [x1 - 5, 514 + i * 9.6]], 1.1, { opacity: 0.35 })),
  ]);
  metalPart('hub-' + x0, K.circlePts(cx, 556, 24, 40), kind === 'back' ? C.steel : C.teeth, { axis: 'h', streaks: 60 });
  detail('hub-detail-' + x0, [
    fill('hub-detail-' + x0, { shape: 'ellipse', cx, cy: 556, rx: 8, ry: 8 }, C.ink, { opacity: 0.85 }),
    ...rivets('hub-detail-' + x0, Array.from({ length: 8 }, (_, i) => [cx + Math.cos(i * Math.PI / 4) * 16, 556 + Math.sin(i * Math.PI / 4) * 16]), C.ink),
  ]);
  part('guard-' + x0, [[x0 - 6, 482], [x1 + 6, 482], [x1 + 2, 510], [x0 - 2, 510]], C.rust, { bloomBlend: 'overlay', paint: 20, bounce: false });
  detail('guard-detail-' + x0, [...rivets('guard-detail-' + x0, [[x0 + 6, 496], [x0 + 30, 496], [x1 - 30, 496], [x1 - 6, 496]]), ...drips('guard-detail-' + x0, [[x0 + 10, 510, 14], [cx, 510, 20], [x1 - 14, 510, 12]])]);
}


// ---------------- finish pass (round 1): aerial depth, value groups, cast shadows ----------------
// Runs on the flattened machine. Every layer is clipped to it, so nothing paints outside the silhouette.
const rg = (c, a) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), a];
function finish(id, b, add) {
  const HAZE = K.mix(PAL.dusk_horizon, PAL.haze, 0.55), DEEP = K.mix(PAL.dusk_sky_shade, PAL.ink, 0.55);
  const grad = (layer, o) => ({ tool: 'draw_gradient', layer, ...o });
  // 1. cast shadows (key top-right: shadows fall left and down onto the hull and cab)
  const sh = {
    front: [[[150, 396], [232, 396], [226, 520], [138, 524]], [[178, 404], [262, 404], [262, 430], [190, 440]]],
    side: [[[60, 396], [240, 396], [250, 440], [70, 450]], [[196, 396], [236, 396], [236, 366], [200, 366]]],
    back: [[[118, 396], [190, 396], [190, 520], [118, 524]], [[178, 404], [334, 404], [334, 440], [178, 440]]],
  }[id];
  add(b.layer('cs-far', { blendMode: 'multiply', clipToBelow: true, opacity: 0.55 }), ...sh.map((p) => fill('cs-far', poly(p), DEEP)), { tool: 'adjust_layer', layer: 'cs-far', blur: 14 });
  add(b.layer('cs-near', { blendMode: 'multiply', clipToBelow: true, opacity: 0.6 }), ...sh.map((p) => fill('cs-near', poly(K.scalePts(p, 0.55, p[0])), K.mix(DEEP, PAL.ink, 0.5))), { tool: 'adjust_layer', layer: 'cs-near', blur: 5 });
  // 2. value structure with one key direction (top right): a lit half, a hard-ish terminator running up to the right, a cool
  //    core-shadow half on the lower left, and warm sand bounce lifting the underside (the base is lit, not smoked out)
  const SH = K.mix(PAL.dusk_sky_shade, PAL.paper, 0.45);
  add(b.layer('key-wash', { blendMode: 'screen', clipToBelow: true, opacity: 0.5 }),
    grad('key-wash', { type: 'radial', cx: 470, cy: 140, r: 430, r0: 0, stops: [{ offset: 0, color: rg(KEY, 255) }, { offset: 0.5, color: rg(K.mix(KEY, PAL.rust, 0.6), 110) }, { offset: 1, color: rg(PAL.rust, 0) }] }));
  add(b.layer('core-shadow', { blendMode: 'multiply', clipToBelow: true, opacity: 0.8 }),
    grad('core-shadow', { type: 'linear', x0: 450, y0: 130, x1: 90, y1: 520, stops: [{ offset: 0, color: rg(SH, 0) }, { offset: 0.5, color: rg(SH, 0) }, { offset: 0.64, color: rg(SH, 255) }, { offset: 1, color: rg(K.mix(SH, PAL.dusk_sky_shade, 0.5), 255) }] }));
  add(b.layer('under-bounce', { blendMode: 'screen', clipToBelow: true, opacity: 0.5 }),
    grad('under-bounce', { type: 'linear', x0: 0, y0: 440, x1: 0, y1: 604, stops: [{ offset: 0, color: rg(BOUNCE, 0) }, { offset: 1, color: rg(BOUNCE, 230) }] }));
  // 3. depth: only a light dusk haze on the tall far structure; near parts stay crisp
  add(b.layer('haze', { blendMode: 'normal', clipToBelow: true, opacity: 0.12 }),
    grad('haze', { type: 'linear', x0: 0, y0: 36, x1: 0, y1: 400, stops: [{ offset: 0, color: rg(HAZE, 255) }, { offset: 0.55, color: rg(K.mix(HAZE, PAL.dusk_sky, 0.4), 120) }, { offset: 1, color: rg(PAL.dusk_sky, 0) }] }));
  // 4. round 2: focus and value structure. The lamp is the one bright, sharp, cool spot; everything else steps down around it.
  const F = { front: [256, 328], side: [349, 323], back: [256, 274] }[id];
  const COOL = K.mix(PAL.dredger_lamp, PAL.dusk_sky, 0.35);
  // a) dark pit around the lamp: the surrounding hull and cab fall to the darkest group so the pale lamp pops
  add(b.layer('focal-pit', { blendMode: 'multiply', clipToBelow: true, opacity: 0.7 }),
    grad('focal-pit', { type: 'radial', cx: F[0], cy: F[1], r: 520, r0: 0, stops: [{ offset: 0, color: rg(PAL.ink, 0) }, { offset: 0.16, color: rg(PAL.ink, 0) }, { offset: 0.34, color: rg(DEEP, 40) }, { offset: 1, color: rg(DEEP, 120) }] }));
  // b) the lamp throws cool light onto the nearest surfaces (hard fall-off, cool against the warm rust)
  add(b.layer('lamp-throw', { blendMode: 'screen', clipToBelow: true, opacity: 0.7 }),
    grad('lamp-throw', { type: 'radial', cx: F[0] + (id === 'side' ? 40 : 0), cy: F[1] + 10, r: id === 'back' ? 60 : 190, r0: 0, stops: [{ offset: 0, color: rg(COOL, 200) }, { offset: 0.35, color: rg(COOL, 90) }, { offset: 1, color: rg(COOL, 0) }] }));
  // c) lit side of the far boom/mast: a clean light group, kept off the lamp
  add(b.layer('far-lift', { blendMode: 'screen', clipToBelow: true, opacity: 0.45 }),
    grad('far-lift', { type: 'linear', x0: 0, y0: 30, x1: 0, y1: 330, stops: [{ offset: 0, color: rg(K.mix(PAL.dusk_horizon, PAL.paper, 0.3), 235) }, { offset: 1, color: rg(PAL.dusk_horizon, 0) }] }));
  if (id === 'side') add(b.layer('lens-core', { blendMode: 'screen', clipToBelow: true, opacity: 1 }),
    fill('lens-core', poly([[336, 299], [350, 304], [350, 342], [336, 347]]), K.mix(PAL.dredger_lamp, '#ffffff', 0.5)),
    { tool: 'draw_light', layer: 'lens-core', kind: 'pool', cx: 345, cy: 323, radius: 30, innerRadius: 6, color: PAL.dredger_lamp, coreColor: '#ffffff', intensity: 0.8, blend: 'add', falloff: 2 });
  add(b.layer('ground-fog', { blendMode: 'screen', opacity: 0.35 }),
    fill('ground-fog', { shape: 'ellipse', cx: 256, cy: 598, rx: 190, ry: 6 }, HAZE), { tool: 'adjust_layer', layer: 'ground-fog', blur: 12 });
}


// Contour (per part, see part()): the near parts get a crisp edge. Edges turned from the key (left, bottom) take a heavy dark line, edges facing the
// key take a thin faint one, so the line weight itself shows where the light comes from.
function contourSteps(layer, pts) {
  const KD = [0.92, -0.39], out = [];
  let area = 0;
  for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; area += x0 * y1 - x1 * y0; }
  const sg = area > 0 ? 1 : -1;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
    if (l < 6) continue;
    const nx = sg * dy / l, ny = -sg * dx / l, lit = nx * KD[0] + ny * KD[1];
    out.push(stroke(layer, [p, q], PAL.ink, lit > 0.35 ? 1 : lit < -0.2 ? 2.6 : 1.7, { opacity: lit > 0.35 ? 0.3 : lit < -0.2 ? 0.85 : 0.6 }));
  }
  return out;
}

// ---------------- round 3: far plane, material separation ----------------
// Far plane: the mast, apex, stack and antenna are flattened, softened and lifted toward the dusk haze, so they sit
// one value step behind the near hull, arm and tracks (which stay crisp, dark and saturated).
function farPlane({ b, add, on }) {
  on();
  const HZ = K.mix(PAL.dusk_horizon, PAL.haze, 0.55);
  add(b.flatten());
  add({ tool: 'adjust_layer', layer: 'Background', blur: 0.9 });
  add(b.layer('far-haze', { blendMode: 'normal', clipToBelow: true, opacity: 0.26 }),
    { tool: 'draw_gradient', layer: 'far-haze', type: 'linear', x0: 0, y0: 36, x1: 0, y1: 430, stops: [{ offset: 0, color: rg(K.mix(HZ, '#ffffff', 0.15), 255) }, { offset: 0.6, color: rg(K.mix(HZ, PAL.dusk_sky, 0.45), 200) }, { offset: 1, color: rg(PAL.dusk_sky, 120) }] });
}
// Painted hull: chipped paint down to bare steel, plus a satin sheen band. Raw rusted steel elsewhere has no sheen.
function hullPaint({ b, add, detail }, x0, x1, y0, y1, seed0 = 70) {
  const rnd = K.rand(seed0), steel = K.mix(PAL.sand, PAL.paper, 0.25), under = K.mix(PAL.rust_shade, PAL.ink, 0.5);
  const o = [];
  for (let i = 0; i < 110; i++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), l = 5 + rnd() * 13, a = (rnd() - 0.5) * 0.9;
    o.push(stroke('hull-chips', [[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5]], i % 3 === 0 ? steel : under, 2.4 + rnd() * 3, { opacity: i % 3 === 0 ? 0.9 : 0.95, brush: 'dry_brush' }));
  }
  add(b.layer('hull-chips', { clipToBelow: true }), o);
  add(b.layer('hull-sheen', { blendMode: 'screen', clipToBelow: true, opacity: 0.4 }),
    { tool: 'draw_gradient', layer: 'hull-sheen', type: 'linear', x0, y0: 0, x1, y1: 0, stops: [{ offset: 0, color: rg(KEY, 0) }, { offset: 0.55, color: rg(K.mix(KEY, PAL.paper, 0.4), 0) }, { offset: 0.8, color: rg(K.mix(KEY, PAL.paper, 0.4), 210) }, { offset: 0.9, color: rg(KEY, 0) }, { offset: 1, color: rg(KEY, 0) }] });
}
// Track plates: cool, dark steel with a pale cool edge, so the tracks read as plate and not as more rust.
const platewash = (b, add, name, x0, y0, x1, y1) => {
  add(b.layer(name, { blendMode: 'color', clipToBelow: true, opacity: 0.55 }), fill(name, poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), K.mix(PAL.sand_shade, PAL.rubber, 0.3)));
};

const view_cfg = {
  // ======================= FRONT =======================
  front: {
    shx: 236, shrx: 188, occl: [256, 200],
    build(h) {
      const { part, metalPart, detail, dark, lite, rivets, drips, add, b } = h;
      mastLegs(h);
      apex(h);
      detail('antenna', [dark('antenna', [[200, 262], [190, 160], [176, 120]], 3), dark('antenna', [[180, 176], [200, 172]], 2)]);
      // exhaust stack, right of the cab (behind it)
      metalPart('stack', [[322, 266], [322, 164], [318, 152], [346, 152], [342, 164], [342, 266]], C.steel, { axis: 'h', streaks: 80 });
      detail('stack-detail', [dark('stack-detail', [[316, 150], [348, 150]], 3.4), ...rivets('stack-detail', [[326, 210], [338, 210], [326, 240], [338, 240]])]);
      farPlane(h);
      // hull base
      part('hull', [[118, 524], [394, 524], [408, 450], [396, 396], [116, 396], [104, 450]], C.hullc, { paint: 60, bloomScale: 40 });
      hullPaint(h, 110, 400, 400, 520, 71);
      detail('hull-detail', [
        dark('hull-detail', [[120, 430], [392, 430]], 2.6), lite('hull-detail', [[120, 428], [392, 428]]),
        dark('hull-detail', [[112, 480], [400, 480]], 2.6), lite('hull-detail', [[112, 478], [400, 478]]),
        dark('hull-detail', [[256, 396], [256, 524]], 2.2, { opacity: 0.55 }),
        ...rivets('hull-detail', Array.from({ length: 14 }, (_, i) => [128 + i * 19.5, 408]).concat(Array.from({ length: 14 }, (_, i) => [128 + i * 19.5, 506]))),
        ...drips('hull-detail', [[150, 432, 34], [208, 432, 22], [312, 432, 40], [360, 432, 26], [176, 482, 30], [290, 482, 38], [378, 482, 22]]),
      ]);
      trackEnd(h, 62, 168, 'front');
      trackEnd(h, 344, 450, 'front');
      // cab
      part('cab', [[178, 404], [334, 404], [346, 330], [327, 262], [185, 262], [166, 330]], C.cab, { paint: 50 });
      part('roof', bev(168, 244, 344, 266, 6), C.hullc, { bloom: false, paint: 12, bounce: false });
      detail('cab-detail', [
        dark('cab-detail', [[178, 366], [334, 366]], 2.6), lite('cab-detail', [[178, 364], [334, 364]]),
        dark('cab-detail', [[185, 262], [166, 330]], 2.2, { opacity: 0.5 }),
        ...rivets('cab-detail', [[190, 276], [220, 276], [292, 276], [322, 276], [190, 390], [322, 390]]),
        ...drips('cab-detail', [[200, 368, 30], [250, 368, 20], [300, 368, 36]]),
      ]);
      // lamp housing and LED cluster: the threat cue
      part('lamp-box', bev(196, 278, 316, 366, 12), C.rub, { contour: false, bloom: false, paint: 12, bounce: false });
      part('lamp-brow', [[190, 270], [322, 270], [322, 296], [256, 308], [190, 296]], K.mix(C.rub, C.hullc, 0.3), { contour: false, bloom: false, paint: 8, bounce: false });
      detail('lamp-frame', [dark('lamp-frame', [[200, 270], [312, 270]], 3), dark('lamp-frame', [[196, 292], [316, 292]], 2, { opacity: 0.4 })]);
      room_lamp();
      function room_lamp() {
        const xs = [226, 256, 286], ys = [314, 342];
        add(b.layer('led', { }), ...xs.flatMap((x) => ys.map((y) => fill('led', { shape: 'ellipse', cx: x, cy: y, rx: 12, ry: 12 }, K.mix(C.lamp, '#ffffff', 0.55)))));
        add(b.layer('led-ring'), ...xs.flatMap((x) => ys.map((y) => stroke('led-ring', K.circlePts(x, y, 13.5, 24).concat([K.circlePts(x, y, 13.5, 24)[0]]), C.ink, 2.2, { opacity: 0.9 }))));
        add(b.layer('lamp-glow', { blendMode: 'screen' }),
          ...xs.flatMap((x) => ys.map((y) => ({ tool: 'draw_light', layer: 'lamp-glow', kind: 'pool', cx: x, cy: y, radius: 46, innerRadius: 8, color: C.lamp, coreColor: '#ffffff', intensity: 0.9, blend: 'add', falloff: 2.0 }))),
          { tool: 'draw_light', layer: 'lamp-glow', kind: 'pool', cx: 256, cy: 330, radius: 118, innerRadius: 20, color: C.lamp, intensity: 0.5, blend: 'add', falloff: 2.4 });
      }
      // boom and stick, seen end-on and offset to the right of the cab so the lamp stays visible (the side view shows the same
      // boom, elbow at the top, stick down to the bucket). Column centre x 366; the boom is the wider part behind the stick.
      const BX = 366, fx = (x) => BX + (x - 256) * 0.9;
      part('boom-f', [[BX - 21, 392], [BX + 21, 392], [BX + 19, 142], [BX - 19, 142]], C.boomc, { paint: 40, bounce: false, mode: 'linear', angle: 1.5 });
      detail('boom-f-detail', [
        ...[170, 210, 250, 290, 330].map((y) => dark('boom-f-detail', [[BX - 19, y], [BX + 19, y + 24]], 2, { opacity: 0.6 })),
        ...[170, 210, 250, 290, 330].map((y) => dark('boom-f-detail', [[BX + 19, y], [BX - 19, y + 24]], 2, { opacity: 0.45 })),
      ]);
      part('stick-f', [[BX - 15, 150], [BX + 15, 150], [BX + 14, 492], [BX - 14, 492]], K.mix(C.boomc, C.rust, 0.5), { paint: 36, bounce: false, mode: 'linear', angle: 1.5 });
      metalPart('elbow-pin', K.circlePts(BX, 150, 16, 32), C.teeth, { axis: 'h', streaks: 30, spec: false });
      detail('stick-f-detail', [
        dark('stick-f-detail', [[BX, 168], [BX, 484]], 2.2, { opacity: 0.4 }),
        fill('stick-f-detail', { shape: 'ellipse', cx: BX, cy: 150, rx: 5, ry: 5 }, C.ink, { opacity: 0.9 }),
        dark('stick-f-detail', [[BX - 15, 330], [BX + 14, 330]], 2.4), dark('stick-f-detail', [[BX - 15, 420], [BX + 14, 420]], 2.4),
        ...rivets('stick-f-detail', [[BX - 8, 250], [BX + 8, 250], [BX - 8, 370], [BX + 8, 370], [BX - 8, 460], [BX + 8, 460]]),
        ...drips('stick-f-detail', [[BX - 6, 332, 26], [BX + 6, 422, 22]]),
      ]);
      const bk = (pts) => pts.map(([x, y]) => [fx(x), y]);
      part('bucket', bk([[168, 484], [344, 484], [354, 540], [340, 580], [172, 580], [158, 540]]), K.mix(C.rustS, C.rust, 0.35), { paint: 50, bloomScale: 28 });
      add(b.layer('bucket-mouth'), fill('bucket-mouth', poly(bk([[184, 494], [328, 494], [338, 536], [174, 536]])), K.mix(C.ink, C.rub, 0.4), { opacity: 0.93 }));
      detail('bucket-detail', [
        dark('bucket-detail', [[fx(168), 484], [fx(344), 484]], 3.2), lite('bucket-detail', [[fx(172), 482], [fx(340), 482]], 2.2, { opacity: 0.8 }),
        dark('bucket-detail', [[fx(162), 548], [fx(350), 548]], 2.4), lite('bucket-detail', [[fx(162), 546], [fx(350), 546]]),
        ...rivets('bucket-detail', Array.from({ length: 9 }, (_, i) => [fx(178 + i * 20), 566])),
        ...drips('bucket-detail', [[fx(190), 550, 22], [fx(250), 550, 14], [fx(306), 550, 26]]),
      ]);
      // bucket teeth (worn cast steel), five at 30 px, tallest under x 366, one under x 336
      [306, 336, 366, 396, 426].forEach((x, i) => metalPart('tooth-' + i, [[x - 12, 574], [x + 12, 574], [x + 5, i === 2 ? 592 : GY], [x - 5, i === 2 ? 592 : GY]], C.teeth, { axis: 'h', streaks: 0, spec: false, rim: false }));
      detail('tooth-detail', [dark('tooth-detail', [[fx(176), 578], [fx(346), 578]], 3.4)]);
    },
  },
  // ======================= SIDE (faces right) =======================
  side: {
    shx: 226, shrx: 198, occl: [262, 236],
    build(h) {
      const { part, metalPart, detail, dark, lite, rivets, drips, add, b } = h;
      // counterweight at the rear
      part('counter', bev(22, 372, 96, 476, 7), C.hullc, { paint: 40 });
      detail('counter-detail', [dark('counter-detail', [[24, 408], [94, 408]], 2.4), dark('counter-detail', [[24, 440], [94, 440]], 2.4), ...rivets('counter-detail', [[32, 384], [86, 384], [32, 462], [86, 462]]), ...drips('counter-detail', [[40, 410, 24], [70, 442, 28]])]);
      // A-frame mast (rear leg + front leg)
      const rear = [[62, 400], [100, 400], [136, 44], [124, 44]], front = [[204, 400], [168, 400], [150, 44], [162, 44]];
      part('mast-rear', rear, C.boomc, { mode: 'linear', bounce: false });
      part('mast-front', front, C.boomc, { mode: 'linear', bounce: false });
      const xr = (y) => 80 + (130 - 80) * (400 - y) / 356, xf = (y) => 186 + (156 - 186) * (400 - y) / 356;
      detail('mast-lattice', (() => {
        const o = [], ys = [380, 330, 280, 230, 180, 130, 90];
        ys.forEach((y, i) => {
          o.push(dark('mast-lattice', [[xr(y) + 7, y], [xf(y) - 7, y]], 3.2), lite('mast-lattice', [[xr(y) + 7, y - 2], [xf(y) - 7, y - 2]], 1.3));
          if (i < ys.length - 1) { const y2 = ys[i + 1]; o.push(dark('mast-lattice', [[xr(y) + 7, y], [xf(y2) - 7, y2]], 2.1, { opacity: 0.7 }), dark('mast-lattice', [[xf(y) - 7, y], [xr(y2) + 7, y2]], 2.1, { opacity: 0.7 })); }
        });
        return o;
      })());
      part('apex', bev(112, 40, 176, 88, 9), C.steel, { bloom: false, paint: 14, bounce: false });
      metalPart('sheave', K.circlePts(144, 64, 15, 40), C.teeth, { axis: 'h', streaks: 40 });
      detail('apex-detail', [dark('apex-detail', [[120, 88], [168, 88]], 3), fill('apex-detail', { shape: 'ellipse', cx: 144, cy: 64, rx: 4.5, ry: 4.5 }, C.ink, { opacity: 0.9 })]);
      // exhaust stack
      metalPart('stack', [[222, 290], [222, 192], [218, 180], [246, 180], [242, 192], [242, 290]], C.steel, { axis: 'h', streaks: 80 });
      detail('stack-detail', [dark('stack-detail', [[216, 178], [248, 178]], 3.4), ...rivets('stack-detail', [[228, 230], [238, 230], [228, 260], [238, 260]])]);
      farPlane(h);
      // hull
      part('hull', [[52, 524], [328, 524], [342, 452], [328, 396], [52, 396], [40, 452]], C.hullc, { paint: 70, bloomScale: 42 });
      hullPaint(h, 46, 336, 400, 520, 72);
      detail('hull-detail', [
        dark('hull-detail', [[44, 432], [336, 432]], 2.6), lite('hull-detail', [[44, 430], [336, 430]]),
        dark('hull-detail', [[44, 482], [336, 482]], 2.6), lite('hull-detail', [[44, 480], [336, 480]]),
        ...[110, 180, 250].map((x) => dark('hull-detail', [[x, 396], [x, 524]], 2.1, { opacity: 0.5 })),
        ...rivets('hull-detail', Array.from({ length: 15 }, (_, i) => [58 + i * 19, 408]).concat(Array.from({ length: 15 }, (_, i) => [58 + i * 19, 506]))),
        ...drips('hull-detail', [[90, 434, 34], [150, 434, 22], [220, 434, 40], [290, 434, 26], [130, 484, 30], [260, 484, 38]]),
      ]);
      // long pontoon track
      part('track', bev(28, 498, 344, 600, 24), C.rub, { bloom: false, paint: 50 });
      platewash(b, add, 'tw-side', 28, 498, 344, 600);
      detail('track-detail', [
        ...Array.from({ length: 32 }, (_, i) => dark('track-detail', [[52 + i * 9, 502], [52 + i * 9, 515]], 2.6, { opacity: 0.8 })),
        ...Array.from({ length: 32 }, (_, i) => dark('track-detail', [[52 + i * 9, 586], [52 + i * 9, 598]], 2.6, { opacity: 0.8 })),
        dark('track-detail', [[48, 516], [324, 516]], 2.4, { opacity: 0.7 }), dark('track-detail', [[48, 584], [324, 584]], 2.4, { opacity: 0.7 }),
      ]);
      [[84, 22], [292, 22], [140, 13], [188, 13], [236, 13]].forEach(([cx, r], i) => {
        metalPart('wheel-' + i, K.circlePts(cx, i < 2 ? 550 : 566, r + (i < 2 ? 12 : 0), 40), i < 2 ? C.steel : C.teeth, { axis: 'h', streaks: 30, spec: false });
      });
      detail('wheel-detail', [
        ...[[84, 550], [292, 550]].flatMap(([x, y]) => [fill('wheel-detail', { shape: 'ellipse', cx: x, cy: y, rx: 9, ry: 9 }, C.ink, { opacity: 0.85 }), ...rivets('wheel-detail', Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * Math.PI / 4) * 24, y + Math.sin(i * Math.PI / 4) * 24]))]),
        ...rivets('wheel-detail', [[140, 566], [188, 566], [236, 566]]),
      ]);
      part('guard', [[32, 476], [340, 476], [346, 502], [26, 502]], C.rust, { paint: 30, bounce: false });
      detail('guard-detail', [...rivets('guard-detail', Array.from({ length: 12 }, (_, i) => [44 + i * 26, 490])), ...drips('guard-detail', [[70, 502, 14], [160, 502, 22], [250, 502, 16], [320, 502, 12]])]);
      // cab
      part('cab', [[196, 396], [314, 396], [324, 332], [308, 278], [204, 278], [190, 332]], C.cab, { paint: 40 });
      part('roof', bev(188, 262, 318, 282, 6), C.hullc, { bloom: false, paint: 10, bounce: false });
      detail('cab-detail', [
        dark('cab-detail', [[196, 366], [316, 366]], 2.4), lite('cab-detail', [[196, 364], [316, 364]]),
        fill('cab-detail', poly([[214, 296], [262, 296], [262, 336], [214, 336]]), C.dark, { opacity: 0.85 }),
        lite('cab-detail', [[216, 298], [260, 298]], 1.6, { opacity: 0.55 }),
        ...rivets('cab-detail', [[206, 290], [300, 290], [206, 388], [304, 388]]),
        ...drips('cab-detail', [[230, 368, 22], [290, 368, 30]]),
      ]);
      // lamp housing at the cab front, lens facing right, beam across the lit front
      part('lamp-box', bev(310, 290, 348, 356, 7), C.rub, { contour: false, bloom: false, paint: 8, bounce: false });
      add(b.layer('lamp-lens'), fill('lamp-lens', poly([[334, 296], [352, 302], [352, 344], [334, 350]]), K.mix(C.lamp, '#ffffff', 0.55)));
      add(b.layer('lamp-glow', { blendMode: 'screen' }),
        { tool: 'draw_light', layer: 'lamp-glow', kind: 'pool', cx: 349, cy: 323, radius: 70, innerRadius: 8, color: C.lamp, coreColor: '#ffffff', intensity: 0.9, blend: 'add', falloff: 2.1 },
        { tool: 'draw_light', layer: 'lamp-glow', kind: 'beam', x0: 349, y0: 323, x1: 410, y1: 318, radius: 34, coreWidth: 12, color: C.lamp, intensity: 0.4, blend: 'add' });
      // boom: pivot (236,384) up to elbow (350,140), stick down to the bucket
      const boomA = [236, 384], boomB = [350, 140], stickB = [452, 408];
      part('boom', quadAlong(boomA, boomB, 44, 32), C.boomc, { paint: 60, bloomScale: 30, angle: -1.1 });
      detail('boom-lattice', (() => {
        const o = [], n = 9;
        for (let i = 0; i < n; i++) {
          const t0 = i / n, t1 = (i + 1) / n, a = lerp(boomA, boomB, t0), c = lerp(boomA, boomB, t1);
          const w0 = 44 - 12 * t0, w1 = 44 - 12 * t1;
          const nx = (boomB[1] - boomA[1]), ny = -(boomB[0] - boomA[0]), nl = Math.hypot(nx, ny), u = [nx / nl, ny / nl];
          const p = (pt, w, s) => [pt[0] + u[0] * w / 2 * s, pt[1] + u[1] * w / 2 * s];
          o.push(dark('boom-lattice', [p(a, w0 * 0.78, 1), p(c, w1 * 0.78, -1)], 2.4, { opacity: 0.7 }), dark('boom-lattice', [p(a, w0 * 0.78, -1), p(c, w1 * 0.78, 1)], 2.4, { opacity: 0.7 }));
        }
        o.push(dark('boom-lattice', [lerp(boomA, boomB, 0.02), lerp(boomA, boomB, 0.98)], 2, { opacity: 0.35 }));
        return o;
      })());
      part('stick', quadAlong(boomB, stickB, 30, 26), C.boomc, { paint: 40, bloomScale: 26, angle: 1.2 });
      detail('stick-detail', [dark('stick-detail', [lerp(boomB, stickB, 0.15), lerp(boomB, stickB, 0.95)], 2.2, { opacity: 0.4 }), ...rivets('stick-detail', [lerp(boomB, stickB, 0.3), lerp(boomB, stickB, 0.55), lerp(boomB, stickB, 0.8)]), ...drips('stick-detail', [[372, 170, 30], [392, 250, 36], [418, 330, 24]])]);
      // hydraulic ram (boom to stick) and cables from the apex
      metalPart('ram', quadAlong([284, 300], [372, 214], 11), C.teeth, { axis: 'v', streaks: 40, spec: false });
      detail('cables', [
        dark('cables', [[146, 66], [346, 142]], 3.2, { opacity: 0.9 }), lite('cables', [[146, 64], [346, 140]], 1.2, { opacity: 0.45 }),
        dark('cables', [[150, 74], [352, 152]], 2.2, { opacity: 0.8 }),
        fill('cables', { shape: 'ellipse', cx: 350, cy: 140, rx: 9, ry: 9 }, C.ink, { opacity: 0.9 }),
        fill('cables', { shape: 'ellipse', cx: 236, cy: 384, rx: 8, ry: 8 }, C.ink, { opacity: 0.9 }),
        fill('cables', { shape: 'ellipse', cx: 452, cy: 408, rx: 9, ry: 9 }, C.ink, { opacity: 0.9 }),
      ]);
      // bucket (scoop opening to the front) and teeth
      part('bucket', [[432, 404], [474, 404], [496, 462], [502, 540], [484, 584], [428, 590], [412, 540], [416, 462]], K.mix(C.rustS, C.rust, 0.35), { paint: 50, bloomScale: 24 });
      add(b.layer('bucket-mouth'), fill('bucket-mouth', poly([[470, 420], [492, 468], [496, 540], [480, 572], [462, 520]]), K.mix(C.ink, C.rub, 0.4), { opacity: 0.93 }));
      detail('bucket-detail', [dark('bucket-detail', [[418, 470], [498, 470]], 2.4), dark('bucket-detail', [[414, 530], [502, 530]], 2.4), lite('bucket-detail', [[430, 406], [474, 406]], 2), ...rivets('bucket-detail', [[436, 420], [466, 420], [428, 560], [460, 574]]), ...drips('bucket-detail', [[430, 472, 26], [440, 532, 22]])]);
      [436, 458, 480].forEach((x, i) => metalPart('tooth-' + i, [[x - 10, 582], [x + 10, 582], [x + 12, GY], [x + 4, GY]], C.teeth, { axis: 'h', streaks: 0, spec: false, rim: false }));
    },
  },
  // ======================= BACK =======================
  back: {
    shx: 236, shrx: 188, occl: [256, 200],
    build(h) {
      const { part, metalPart, detail, dark, lite, rivets, drips, add, b } = h;
      mastLegs(h);
      // boom seen from behind: the same column as the front view (x 366 there, 512-366 here), rising behind the hull
      part('knuckle', [[146 - 21, 400], [146 + 21, 400], [146 + 19, 142], [146 - 19, 142]], C.boomc, { paint: 36, bounce: false, mode: 'linear', angle: 1.5 });
      metalPart('elbow-pin', K.circlePts(146, 150, 16, 32), C.teeth, { axis: 'h', streaks: 30, spec: false });
      detail('knuckle-detail', [
        ...[170, 210, 250, 290, 330].map((y) => dark('knuckle-detail', [[127, y], [165, y + 24]], 2, { opacity: 0.6 })),
        ...[170, 210, 250, 290, 330].map((y) => dark('knuckle-detail', [[165, y], [127, y + 24]], 2, { opacity: 0.45 })),
        fill('knuckle-detail', { shape: 'ellipse', cx: 146, cy: 150, rx: 5, ry: 5 }, C.ink, { opacity: 0.9 }),
      ]);
      apex(h);
      metalPart('stack', [[322, 266], [322, 164], [318, 152], [346, 152], [342, 164], [342, 266]], C.steel, { axis: 'h', streaks: 80 });
      detail('stack-detail', [dark('stack-detail', [[316, 150], [348, 150]], 3.4), ...rivets('stack-detail', [[326, 210], [338, 210], [326, 240], [338, 240]])]);
      // antenna mast, left
      detail('antenna', [dark('antenna', [[196, 262], [188, 150]], 3), dark('antenna', [[183, 168], [194, 166]], 2), dark('antenna', [[185, 150], [191, 146]], 2)]);
      farPlane(h);
      // hull with counterweight
      part('hull', [[118, 524], [394, 524], [408, 450], [396, 396], [116, 396], [104, 450]], C.hullc, { paint: 60, bloomScale: 40 });
      hullPaint(h, 110, 400, 400, 520, 73);
      part('counter', bev(146, 404, 366, 520, 10), K.mix(C.rustS, C.hullc, 0.5), { paint: 50 });
      detail('counter-detail', [
        fill('counter-detail', poly([[186, 430], [326, 430], [326, 492], [186, 492]]), C.dark, { opacity: 0.85 }),
        ...Array.from({ length: 8 }, (_, i) => lite('counter-detail', [[188, 436 + i * 8], [324, 436 + i * 8]], 1.4, { opacity: 0.5 })),
        ...Array.from({ length: 8 }, (_, i) => dark('counter-detail', [[188, 440 + i * 8], [324, 440 + i * 8]], 2.2, { opacity: 0.9 })),
        dark('counter-detail', [[186, 430], [326, 430]], 3), lite('counter-detail', [[184, 428], [328, 428]], 1.6),
        ...rivets('counter-detail', [[158, 416], [354, 416], [158, 508], [354, 508], [172, 462], [340, 462]]),
        ...drips('counter-detail', [[170, 420, 30], [250, 520, 18], [330, 420, 38], [352, 470, 24]]),
        fill('counter-detail', poly([[236, 512], [276, 512], [276, 540], [236, 540]]), C.steel, { opacity: 0.9 }),
      ]);
      trackEnd(h, 62, 168, 'back');
      trackEnd(h, 344, 450, 'back');
      // cab rear with hatch and ladder
      part('cab', [[178, 404], [334, 404], [346, 330], [327, 262], [185, 262], [166, 330]], C.cab, { paint: 50 });
      part('roof', bev(168, 244, 344, 266, 6), C.hullc, { bloom: false, paint: 12, bounce: false });
      detail('cab-detail', [
        fill('cab-detail', poly([[206, 290], [262, 290], [262, 396], [206, 396]]), C.dark, { opacity: 0.4 }),
        dark('cab-detail', [[206, 290], [262, 290], [262, 396], [206, 396], [206, 290]], 2.4),
        lite('cab-detail', [[208, 292], [260, 292]], 1.6, { opacity: 0.6 }),
        ...rivets('cab-detail', [[190, 276], [322, 276], [190, 390], [322, 390], [250, 344]]),
        // ladder rails and rungs
        dark('cab-detail', [[290, 398], [290, 290]], 3.2), dark('cab-detail', [[316, 398], [316, 290]], 3.2),
        ...Array.from({ length: 8 }, (_, i) => dark('cab-detail', [[290, 392 - i * 13.5], [316, 392 - i * 13.5]], 2.4)),
        ...drips('cab-detail', [[220, 396, 0], [274, 366, 20]]),
      ]);
      // rear lamp, dead and dark
      part('lamp-box', bev(214, 258, 298, 290, 8), C.rub, { contour: false, bloom: false, paint: 6, bounce: false, rim: true });
      detail('lamp-dead', [fill('lamp-dead', { shape: 'ellipse', cx: 256, cy: 274, rx: 30, ry: 9 }, PAL.signal_shade, { opacity: 0.75 }), lite('lamp-dead', [[236, 270], [262, 268]], 2, { opacity: 0.65 }), dark('lamp-dead', [[214, 258], [298, 258]], 2.4)]);
    },
  },
};

for (const id of ['front', 'side', 'back']) console.log(id, view(id), 'steps');
