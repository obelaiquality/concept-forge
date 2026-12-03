// The Keeper: orthographic costume and gear sheet views (front, side, back), transparent sprites.
// Run: node build.mjs   then: node ../../../../scripts/forge.mjs run front.scene.json  (and side, back)
// Shared guides: one canvas, one floor line, one scale (7.5 heads = 560 px), centre line x = CX.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { poly, fill, stroke, erase } from '../../../../scripts/lib/kit.mjs';
import * as K from '../../../../scripts/lib/kit-real.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const W = 640, H = 720, CX = 320, FLOOR = 660, HPX = 560, U = HPX / 7.5; // U = one head in px
const PAL = { oilskin: '#55603f', oilskin_shade: '#35412c', rust: '#b3562f', rust_shade: '#7a3524', gold: '#ffb14a', rubber: '#2b2d30', sand: '#6f7d84', sand_shade: '#3f4d5a', haze: '#c7b8a8', ink: '#2a2320', sky: '#4d6a8f', sky_shade: '#2f405f', horizon: '#f0a35e', lamp: '#bff3f2' };
const KEY = K.mix(PAL.horizon, '#ffffff', 0.3), FILL = PAL.sky, LIGHT = [CX + 1100, FLOOR - 1300];
const lf = { light: LIGHT, key: KEY, fill: FILL };
const BRASS = K.mix(PAL.gold, PAL.rust_shade, 0.42), STEEL = K.mix(PAL.sand_shade, PAL.sand, 0.55);
const CANVAS = K.mix(PAL.rust, PAL.haze, 0.38), LEATHER = K.mix(PAL.rust_shade, PAL.ink, 0.25);
const TROUS = K.mix(PAL.oilskin_shade, PAL.rubber, 0.5);
const X = (d) => CX + d * U, Y = (hs) => FLOOR - hs * U;
const P = (l) => l.map(([d, hs]) => [Math.round(X(d) * 10) / 10, Math.round(Y(hs) * 10) / 10]);
const mirror = (half) => [...half, ...half.slice(1, -1).reverse().map(([a, b]) => [-a, b])];
const cap = (a, b, ra, rb, seg = 8) => K.capsulePts([X(a[0]), Y(a[1])], [X(b[0]), Y(b[1])], ra * U, rb * U, seg);
const rbox = (x0, hs0, x1, hs1, r = 0.06) => K.roundedBoxPts(X(x0), Y(hs0), (x1 - x0) * U, (hs0 - hs1) * U, r * U);
const ell = (d, hs, rx, ry, n = 40, rot = 0) => K.ellipsePts(X(d), Y(hs), rx * U, ry * U, n, rot);
const sline = (layer, l, color, w, o = {}) => stroke(layer, P(l), color, w, { smooth: false, ...o });

const SHADE = 0.75, LIFT = 0.5;
const AT = {}; // callout anchor points, front view

function build(view) {
  const b = new K.LayerBudget(), S = [], add = (...s) => S.push(...s.flat(Infinity));
  const front = view === 'front', side = view === 'side', back = view === 'back';
  const sg = back ? -1 : 1; // satchel and strap side flip in the back view (same wearer side)
  const mid = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];

  // ---------- 1. boots and trousers (one layer: lower) ----------
  // contact shadows come last (see the floor block): one hard cast shadow, no oval blobs
  add(b.layer('lower'));
  if (side) { // facing left; far leg a little behind
    const boot = (o, base) => P([[-0.2 + o, 2.05], [0.2 + o, 2.05], [0.22 + o, 0.9], [0.27 + o, 0.3], [0.3 + o, 0.05], [-0.55 + o, 0.05], [-0.62 + o, 0.2], [-0.4 + o, 0.5], [-0.24 + o, 0.9]]);
    const shaft = (o) => cap([0.0 + o, 3.9], [0.0 + o, 1.6], 0.3, 0.2);
    add(K.litForm({ layer: 'lower', points: shaft(0.1), base: K.darken(TROUS, 0.15), create: false, ...lf }));
    add(K.litForm({ layer: 'lower', points: boot(0.12), base: K.darken(PAL.rubber, 0.1), create: false, smooth: true, ...lf }));
    add(K.litForm({ layer: 'lower', points: shaft(0), base: TROUS, create: false, ...lf }));
    add(K.litForm({ layer: 'lower', points: boot(0), base: PAL.rubber, create: false, smooth: true, ...lf }));
    add(sline('lower', [[-0.6, 0.12], [0.3, 0.12]], '#0e0f11', 4, { opacity: 0.8 })); // sole
    add(sline('lower', [[-0.5, 0.3], [-0.25, 0.55], [-0.2, 1.0]], K.lighten(PAL.rubber, 0.35), 2, { opacity: 0.6 }));
    add(sline('lower', [[-0.22, 2.0], [0.22, 2.0]], K.lighten(PAL.rubber, 0.3), 2.5, { opacity: 0.6 })); // top edge
  } else {
    for (const s of [-1, 1]) {
      add(K.litForm({ layer: 'lower', points: cap([0.33 * s, 3.9], [0.34 * s, 1.6], 0.27, 0.2), base: TROUS, create: false, ...lf }));
      const c = 0.35 * s;
      const boot = P([[c - 0.25, 2.05], [c + 0.25, 2.05], [c + 0.27, 1.96], [c + 0.23, 1.9], [c + 0.21, 1.3], [c + 0.19, 0.8], [c + 0.25, 0.5], [c + 0.31, 0.3], [c + 0.31, 0.1], [c + 0.27, 0.04], [c - 0.27, 0.04], [c - 0.31, 0.1], [c - 0.31, 0.3], [c - 0.25, 0.5], [c - 0.19, 0.8], [c - 0.21, 1.3], [c - 0.23, 1.9], [c - 0.27, 1.96]]);
      add(K.litForm({ layer: 'lower', points: boot, base: PAL.rubber, create: false, smooth: true, mode: 'linear', ...lf }));
      add(sline('lower', [[c - 0.3, 0.13], [c + 0.3, 0.13]], '#0e0f11', 4.5, { opacity: 0.85 })); // welt
      add(sline('lower', [[c - 0.27, 0.02], [c + 0.27, 0.02]], K.lighten(PAL.rubber, 0.25), 1.5, { opacity: 0.6 })); // sole edge
      add(sline('lower', [[c - 0.22, 1.9], [c + 0.22, 1.9]], '#0e0f11', 2.5, { opacity: 0.7 })); // cuff fold
      add(sline('lower', [[c - 0.2, 0.85], [c + 0.2, 0.85]], '#0e0f11', 2, { opacity: 0.35 })); // ankle crease
      if (front) add(K.litForm({ layer: 'lower', points: ell(c, 0.26, 0.3, 0.19, 24), base: K.lighten(PAL.rubber, 0.08), create: false, mode: 'radial', ...lf })); // toe cap
      add(sline('lower', [[c - 0.26, 1.95], [c + 0.26, 1.95]], K.lighten(PAL.rubber, 0.3), 2.5, { opacity: 0.6 }));
      add(sline('lower', [[c + 0.15, 1.85], [c + 0.17, 0.9]], K.lighten(PAL.rubber, 0.55), 3.5, { opacity: 0.55 })); // wet sheen on lit edge
      add(sline('lower', [[c + 0.16, 1.82], [c + 0.18, 0.95]], '#ffffff', 1.2, { opacity: 0.6 }));
    }
  }
  add(K.bounce({ layer: 'lower-bounce', points: P([[-1, 2.1], [1, 2.1], [1, 0], [-1, 0]]), at: [CX, FLOOR], r: 130, color: K.mix(PAL.sand, PAL.haze, 0.35), opacity: 0.55, budget: b }));
  if (front) AT.boots = [Math.round(X(0.33)), Math.round(Y(1.0))];

  // ---------- 2. coat body, sleeves, texture ----------
  add(b.layer('coat'));
  let coat, cuffL = null;
  if (side) {
    coat = P([[-0.05, 6.14], [-0.4, 6.05], [-0.58, 5.8], [-0.66, 5.2], [-0.7, 4.3], [-0.74, 3.5], [-0.84, 2.8], [-0.95, 2.4], [0.1, 2.34], [1.02, 2.4], [0.95, 3.0], [0.86, 3.9], [0.78, 4.7], [0.8, 5.4], [0.7, 5.9], [0.4, 6.1]]);
  } else {
    const half = [[0, 6.12], [0.4, 6.08], [0.85, 5.95], [1.02, 5.7], [0.98, 5.0], [0.93, 4.4], [0.95, 3.8], [1.0, 3.1], [1.05, 2.45], [0.55, 2.37], [0, 2.42]];
    coat = P(mirror(half));
  }
  add(K.litForm({ layer: 'coat', points: coat, base: PAL.oilskin, create: false, smooth: true, mode: 'linear', ...lf }));
  // sleeves
  const sleeve = (s, o = {}) => {
    if (side) {
      return [cap([0.0, 5.8], [-0.12, 4.5], 0.25, 0.2), cap([-0.12, 4.5], [-0.24, 3.4], 0.2, 0.155)];
    }
    return [cap([1.0 * s, 5.78], [1.2 * s, 4.5], 0.25, 0.2), cap([1.2 * s, 4.5], [1.36 * s, 3.35], 0.2, 0.155)];
  };
  const hands = [];
  if (side) {
    // near arm is drawn later, in front of the satchel
  } else {
    for (const s of [-1, 1]) add(sleeve(s).map((p) => K.litForm({ layer: 'coat', points: p, base: PAL.oilskin, create: false, ...lf })));
  }
  // paint texture, folds, sheen, rim, bounce (clipped to the coat layer)
  add(K.paintTexture({ layer: 'coat-paint', region: coat, strokes: 110, seed: 11, sizes: [6, 13], angle: Math.PI / 2 + 0.1, wobble: 0.3, len: [30, 80], opacity: 0.45, strokeOpacity: 0.3, budget: b }));
  add(K.bounce({ layer: 'coat-sheen', points: coat, at: [side ? X(0.7) : X(0.85), Y(5.7)], r: 150, color: K.mix(KEY, PAL.oilskin, 0.3), opacity: 0.12, budget: b }));
  add(K.bounce({ layer: 'coat-ground', points: coat, at: [CX, FLOOR - 120], r: 190, color: K.mix(PAL.sand, PAL.haze, 0.3), opacity: 0.22, budget: b }));
  add(K.rimLight({ layer: 'coat-rim', points: coat, side: [1, -0.25], color: K.mix(KEY, '#ffffff', 0.1), width: 3, opacity: 0.55, budget: b }));
  // cast shadows on the coat (clipped to the coat layer): hood on shoulders, arm on torso, satchel and belt on coat. Key is upper right, so shadows fall down-left.
  add(b.layer('cast', { blendMode: 'multiply', clipToBelow: true }));
  const CS = '#10160f', ccast = (pts, o, bl) => add(fill('cast', poly(pts), CS, { opacity: o }));
  ccast(ell(-0.12, 5.5, side ? 0.7 : 0.95, 0.3, 36), 0.75);
  ccast(ell(-0.15, 5.2, side ? 0.5 : 0.7, 0.2, 30), 0.45);
  if (!side) for (const s of [-1, 1]) ccast(cap([0.86 * s, 5.4], [1.04 * s, 3.6], 0.14, 0.1, 6).map(([x, y]) => [x - 0.16 * U, y + 4]), 0.6);
  { const [a0, a1] = side ? [0.02, 0.8] : (sg > 0 ? [0.5, 1.3] : [-1.3, -0.5]); ccast(rbox(a0 - 0.16, 3.5 - 0.12, a1 - 0.14, 2.35 - 0.12, 0.08), 0.8); }
  ccast(P([[side ? -0.74 : -0.94, 3.98], [side ? 0.84 : 0.94, 3.98], [side ? 0.84 : 0.94, 3.72], [side ? -0.74 : -0.94, 3.72]]), 0.6);
  add({ tool: 'adjust_layer', layer: 'cast', blur: 7 });
  // fold lines (multiply) and fold lights (screen), unclipped detail layers
  add(b.layer('folds', { blendMode: 'multiply' }));
  const foldsDark = side
    ? [[[-0.55, 4.2], [-0.62, 3.2], [-0.78, 2.5]], [[0.1, 4.6], [0.15, 3.4], [0.2, 2.45]], [[0.6, 4.4], [0.7, 3.4], [0.82, 2.5]], [[-0.1, 5.7], [-0.02, 5.0], [0.0, 4.5]]]
    : [[[-0.7, 4.3], [-0.8, 3.3], [-0.95, 2.5]], [[-0.3, 3.9], [-0.35, 3.0], [-0.4, 2.45]], [[0.35, 3.9], [0.4, 3.0], [0.45, 2.45]], [[0.72, 4.3], [0.82, 3.3], [0.98, 2.5]], [[-0.5, 5.8], [-0.35, 5.2], [-0.3, 4.5]], [[0.55, 5.8], [0.45, 5.2], [0.4, 4.5]]];
  foldsDark.forEach((l, i) => add(sline('folds', l, K.darken(PAL.oilskin_shade, 0.5), 3 + (i % 3), { opacity: 0.35 })));
  // armpit and under-arm shadow
  if (!side) for (const s of [-1, 1]) add(sline('folds', [[0.95 * s, 5.5], [1.0 * s, 4.7]], K.darken(PAL.oilskin_shade, 0.6), 7, { opacity: 0.3 }));
  add(b.layer('folds-lite', { blendMode: 'screen' }));
  const foldsLite = side
    ? [[[0.52, 4.8], [0.6, 3.6], [0.72, 2.6]], [[0.2, 4.4], [0.25, 3.3]]]
    : [[[0.2, 4.0], [0.25, 3.0], [0.3, 2.5]], [[0.62, 4.5], [0.7, 3.5], [0.84, 2.55]], [[-0.1, 3.9], [-0.1, 3.0]]];
  foldsLite.forEach((l) => add(sline('folds-lite', l, K.mix(KEY, PAL.oilskin, 0.55), 2.5, { opacity: 0.35 })));
  if (front) {
    add(sline('folds', [[0, 6.0], [0, 2.4]], K.darken(PAL.oilskin_shade, 0.7), 2.2, { opacity: 0.65 })); // placket
    add(sline('folds-lite', [[0.05, 6.0], [0.05, 2.4]], K.mix(KEY, PAL.oilskin, 0.5), 1.4, { opacity: 0.4 }));
  }
  if (back) {
    add(sline('folds', [[0, 5.7], [0, 2.4]], K.darken(PAL.oilskin_shade, 0.7), 2.2, { opacity: 0.6 })); // back seam
    // storm yoke across the shoulders
    add(b.layer('yoke'));
    add(K.litForm({ layer: 'yoke', points: P(mirror([[0, 6.1], [0.45, 6.06], [0.9, 5.94], [1.0, 5.7], [0.98, 5.2], [0.5, 5.28], [0, 5.3]])), base: K.darken(PAL.oilskin, 0.12), create: false, smooth: true, mode: 'linear', ...lf }));
    add(sline('yoke', [[-0.98, 5.22], [0, 5.3], [0.98, 5.22]], K.darken(PAL.oilskin_shade, 0.55), 2.2, { opacity: 0.8 }));
  }
  // cuffs and gloves
  add(b.layer('hands'));
  const glove = (layer, wx, wy, dir) => { // wrist at (wx, wy), mitt hanging down with a thumb toward the body
    add(K.litForm({ layer, points: ell(wx, wy - 0.02, 0.19, 0.11, 20, 0), base: K.darken(PAL.oilskin_shade, 0.1), create: false, ...lf }));
    add(K.litForm({ layer, points: P([[wx - 0.14, wy - 0.05], [wx + 0.14, wy - 0.05], [wx + 0.16, wy - 0.4], [wx + 0.11, wy - 0.62], [wx - 0.1, wy - 0.62], [wx - 0.15, wy - 0.4]]), base: LEATHER, create: false, smooth: true, mode: 'radial', ...lf }));
    add(K.litForm({ layer, points: cap([wx - 0.12 * dir, wy - 0.15], [wx - 0.2 * dir, wy - 0.4], 0.06, 0.05, 6), base: K.lighten(LEATHER, 0.05), create: false, ...lf }));
    add(sline(layer, [[wx - 0.1, wy - 0.58], [wx + 0.1, wy - 0.58]], '#1a0f0a', 1.6, { opacity: 0.5 }));
    add(sline(layer, [[wx - 0.06, wy - 0.5], [wx - 0.06, wy - 0.6]], '#1a0f0a', 1.3, { opacity: 0.5 }));
    add(sline(layer, [[wx + 0.05, wy - 0.5], [wx + 0.05, wy - 0.6]], '#1a0f0a', 1.3, { opacity: 0.5 }));
  };
  const cuff = (s) => { glove('hands', 1.36 * s, 3.33, s); };
  if (!side) { cuff(-1); cuff(1); }
  if (!side) for (const s of [-1, 1]) add(sline('folds', [[1.08 * s, 4.62], [1.22 * s, 4.5]], K.darken(PAL.oilskin_shade, 0.6), 4, { opacity: 0.4 }));

  // ---------- 3. belt, strap, satchel, hooks ----------
  add(b.layer('belt'));
  if (side) {
    add(K.litForm({ layer: 'belt', points: P([[-0.72, 4.2], [0.82, 4.2], [0.84, 3.98], [-0.74, 3.98]]), base: LEATHER, create: false, mode: 'linear', ...lf }));
  } else {
    add(K.litForm({ layer: 'belt', points: P([[-0.93, 4.2], [0.93, 4.2], [0.94, 3.98], [-0.94, 3.98]]), base: LEATHER, create: false, mode: 'linear', ...lf }));
  }
  if (front) { // buckle
    add(K.litForm({ layer: 'belt', points: P([[-0.14, 4.26], [0.14, 4.26], [0.14, 3.92], [-0.14, 3.92]]), base: STEEL, create: false, mode: 'linear', ...lf }));
    add(sline('belt', [[-0.07, 4.18], [0.07, 4.18], [0.07, 4.0], [-0.07, 4.0], [-0.07, 4.18]], '#0e0f11', 1.6, { opacity: 0.7 }));
  }
  // cross strap (front/back)
  add(b.layer('strap'));
  if (!side) {
    const a = [-0.78 * sg, 5.95], c = [0.8 * sg, 3.5];
    const strap = cap(a, c, 0.085, 0.085, 4);
    add(K.litForm({ layer: 'strap', points: strap, base: LEATHER, create: false, mode: 'linear', ...lf }));
    add(sline('strap', [[a[0] * 0.98, a[1] - 0.05], [c[0] * 0.98, c[1] + 0.05]], K.mix(PAL.rust, KEY, 0.2), 1.3, { opacity: 0.3 }));
  }
  // satchel
  add(b.layer('satchel'));
  let sx0, sx1, sy0 = 3.5, sy1 = 2.35;
  if (side) { sx0 = 0.02; sx1 = 0.8; } else { [sx0, sx1] = sg > 0 ? [0.5, 1.3] : [-1.3, -0.5]; }
  const sat = rbox(sx0, sy0, sx1, sy1, 0.08);
  add(K.litForm({ layer: 'satchel', points: sat, base: CANVAS, create: false, smooth: true, mode: 'radial', ...lf }));
  const flapY = 2.95;
  const flap = P([[sx0, sy0], [sx1, sy0], [sx1, flapY + 0.04], [(sx0 + sx1) / 2, flapY - 0.1], [sx0, flapY + 0.04]]);
  add(K.litForm({ layer: 'satchel', points: flap, base: LEATHER, create: false, mode: 'linear', ...lf }));
  const pocket = rbox(sx0 + 0.07, 2.88, sx1 - 0.07, 2.45, 0.04);
  add(K.litForm({ layer: 'satchel', points: pocket, base: K.mix(CANVAS, PAL.rust, 0.25), create: false, mode: 'linear', ...lf }));
  add(sline('satchel', [[sx0 + 0.04, 2.45], [sx1 - 0.04, 2.45]], '#2a1812', 1.6, { opacity: 0.5 }));
  // stitching and wear
  add(b.layer('satchel-detail'));
  add(stroke('satchel-detail', P([[sx0 + 0.05, sy0 - 0.04], [sx1 - 0.05, sy0 - 0.04], [sx1 - 0.05, flapY + 0.1], [(sx0 + sx1) / 2, flapY - 0.04], [sx0 + 0.05, flapY + 0.1], [sx0 + 0.05, sy0 - 0.04]]), K.lighten(LEATHER, 0.4), 1.2, { brush: 'dotted', opacity: 0.7, smooth: false }));
  // buckle strap + brass-less steel buckle
  const bxm = (sx0 + sx1) / 2;
  add(K.litForm({ layer: 'satchel-detail', points: P([[bxm - 0.06, flapY + 0.02], [bxm + 0.06, flapY + 0.02], [bxm + 0.06, 2.55], [bxm - 0.06, 2.55]]), base: K.darken(LEATHER, 0.1), create: false, mode: 'linear', ...lf }));
  add(K.litForm({ layer: 'satchel-detail', points: P([[bxm - 0.08, 2.74], [bxm + 0.08, 2.74], [bxm + 0.08, 2.6], [bxm - 0.08, 2.6]]), base: STEEL, create: false, mode: 'linear', ...lf }));
  add(sline('satchel-detail', [[sx0 + 0.04, 2.5], [sx0 + 0.1, 2.4]], '#2a1812', 3, { opacity: 0.35 }));
  add(b.layer('satchel-wear', { blendMode: 'soft_light', clipToBelow: false }));
  // satchel grime: a few dark soft patches (multiply on the satchel only, via soft_light)
  for (const [d, h, rx, ry] of [[sx0 + 0.15, 2.55, 0.13, 0.08], [sx1 - 0.12, 3.3, 0.1, 0.12], [bxm, 2.4, 0.2, 0.05]]) add(fill('satchel-wear', poly(ell(d, h, rx, ry, 18)), '#000000', { opacity: 0.35 }));
  add({ tool: 'adjust_layer', layer: 'satchel-wear', blur: 4 });
  if (front) AT.satchel = [Math.round(X(0.9)), Math.round(Y(2.7))];
  if (front) AT.hooked = null;

  if (side) { // near arm in front of satchel, with a soft shadow on the coat behind it
    add(b.layer('arm-shadow', { blendMode: 'multiply' }));
    add(fill('arm-shadow', poly(sleeve(1)[0].map(([x, y]) => [x - 8, y + 2])), '#1a2018', { opacity: 0.5 }), fill('arm-shadow', poly(sleeve(1)[1].map(([x, y]) => [x - 8, y + 2])), '#1a2018', { opacity: 0.5 }), { tool: 'adjust_layer', layer: 'arm-shadow', blur: 5 });
    add(b.layer('arm'));
    sleeve(1).forEach((p) => add(K.litForm({ layer: 'arm', points: p, base: K.lighten(PAL.oilskin, 0.1), create: false, ...lf })));
    glove('arm', -0.24, 3.36, -1);
    add(K.rimLight({ layer: 'arm-rim', points: sleeve(1)[0], side: [1, -0.3], color: KEY, width: 3, opacity: 0.6, budget: b }));
  }
  // belt hooks (forged steel S-hooks)
  add(b.layer('hooks'));
  const hookAt = (d, y0, len = 0.62, curl = 1) => {
    const J = (x, y) => [d + x * curl, y];
    const jpts = [J(0, y0 - len), J(0.07, y0 - len - 0.13), J(0.17, y0 - len - 0.12), J(0.22, y0 - len + 0.0), J(0.16, y0 - len + 0.11)];
    add(K.litForm({ layer: 'hooks', points: ell(d, y0 - 0.05, 0.09, 0.09, 16), base: STEEL, create: false, mode: 'radial', ...lf }));
    add(stroke('hooks', P([[d, y0 - 0.1], [d, y0 - len]]), '#0e0f11', 8, { smooth: false, opacity: 0.9 })); // dark edge under the shank
    add(stroke('hooks', P([[d, y0 - 0.1], [d, y0 - len]]), K.mix(STEEL, PAL.sand_shade, 0.3), 5, { smooth: false }));
    add(stroke('hooks', P(jpts), '#0e0f11', 8, { smooth: true, opacity: 0.9 }));
    add(stroke('hooks', P(jpts), K.mix(STEEL, PAL.sand_shade, 0.3), 5, { smooth: true }));
    add(stroke('hooks', P([[d + 0.025, y0 - 0.12], [d + 0.025, y0 - len + 0.02]]), K.lighten(STEEL, 0.8), 2, { opacity: 0.95 }));
    add(stroke('hooks', P(jpts.slice(1, 4).map(([x, y]) => [x, y + 0.025])), K.lighten(STEEL, 0.8), 1.8, { smooth: true, opacity: 0.95 }));
    add(stroke('hooks', P([[d - 0.05, y0 - 0.03], [d - 0.02, y0 - 0.07]]), '#ffffff', 2, { opacity: 0.9 }));
  };
  if (front) { hookAt(-0.52, 3.98, 0.62, 1); hookAt(-0.3, 3.98, 0.5, -1); hookAt(0.52, 3.98, 0.7, 1); AT.hooks = [Math.round(X(-0.52)), Math.round(Y(3.55))]; }
  if (side) { hookAt(-0.35, 3.98, 0.62, -1); hookAt(-0.1, 3.98, 0.5, 1); }
  if (back) { hookAt(-0.6, 3.98, 0.6, -1); hookAt(0.58, 3.98, 0.68, 1); hookAt(0.1, 3.98, 0.45, 1); }

  // ---------- 4. hood, face shadow, head lamp ----------
  add(b.layer('hood'));
  let hood;
  if (side) {
    hood = P([[0.0, 7.64], [0.4, 7.58], [0.62, 7.28], [0.72, 6.85], [0.7, 6.4], [0.86, 6.1], [0.84, 5.8], [0.35, 5.72], [-0.2, 5.8], [-0.46, 6.1], [-0.56, 6.45], [-0.66, 6.8], [-0.6, 7.25], [-0.34, 7.56]]);
  } else {
    hood = P(mirror([[0, 7.68], [0.3, 7.62], [0.52, 7.36], [0.62, 6.95], [0.62, 6.5], [0.66, 6.2], [0.74, 5.96], [0.62, 5.76], [0.3, 5.72], [0, 5.78]]));
  }
  add(K.litForm({ layer: 'hood', points: hood, base: K.mix(PAL.oilskin, PAL.oilskin_shade, 0.15), create: false, smooth: true, mode: 'radial', ...lf }));
  add(K.paintTexture({ layer: 'hood-paint', region: hood, strokes: 30, seed: 5, sizes: [5, 10], angle: Math.PI / 2, wobble: 0.6, len: [20, 50], opacity: 0.4, budget: b }));
  add(K.rimLight({ layer: 'hood-rim', points: hood, side: [1, -0.35], color: KEY, width: 3, opacity: 0.6, budget: b }));
  add(b.layer('hood-detail'));
  if (front) {
    // face opening: a dim lit face (brow in brim shadow, cheeks and nose warmed by the head lamp), a rust gaiter over the jaw
    const open = ell(0, 6.86, 0.3, 0.42, 48);
    const upper = (yh) => open.filter(([, y]) => y <= Y(yh));
    const lower = (yh) => open.filter(([, y]) => y >= Y(yh));
    const SKIN = K.mix(PAL.rust, PAL.haze, 0.3);
    add(b.layer('hood-in'));
    add(K.litForm({ layer: 'hood-in', points: open, base: K.mix(SKIN, PAL.ink, 0.45), shade: K.mix(SKIN, PAL.ink, 0.75), core: '#1b100c', highlight: K.mix(SKIN, KEY, 0.35), create: false, smooth: true, mode: 'radial', ...lf, light: [CX + 6, Y(6.95)] }));
    add(K.litForm({ layer: 'hood-in', points: [...lower(6.6), ...[]], base: K.mix(PAL.rust_shade, CANVAS, 0.2), create: false, mode: 'linear', ...lf, light: [CX + 20, Y(6.7)] }));
    add(b.layer('face-shade', { blendMode: 'multiply' }));
    add(fill('face-shade', poly(upper(7.12)), '#140c09', { opacity: 0.8 })); // brim shadow on the brow
    add(fill('face-shade', poly(P([[-0.26, 7.02], [0.26, 7.02], [0.24, 6.9], [-0.24, 6.9]])), '#140c09', { opacity: 0.6 })); // eye sockets
    add(fill('face-shade', poly(P([[-0.3, 6.9], [-0.12, 6.9], [-0.1, 6.62], [-0.3, 6.6]])), '#140c09', { opacity: 0.5 })); // far cheek
    add({ tool: 'adjust_layer', layer: 'face-shade', blur: 2.5 });
    add(b.layer('face-lit', { blendMode: 'screen' }));
    add(sline('face-lit', [[0.02, 6.98], [0.04, 6.78]], K.mix(KEY, '#000000', 0.4), 3, { opacity: 0.8 })); // nose bridge
    add(sline('face-lit', [[0.14, 6.9], [0.2, 6.74]], K.mix(KEY, '#000000', 0.55), 3, { opacity: 0.6 })); // cheek
    add({ tool: 'adjust_layer', layer: 'face-lit', blur: 1.5 });
    add(sline('hood-detail', open.concat([open[0]]).map(([x, y]) => [(x - CX) / U, (FLOOR - y) / U]).filter(([, h]) => h > 6.9), '#0b0806', 5, { opacity: 0.85, smooth: true })); // brim underside
    add(sline('hood-detail', open.concat([open[0]]).map(([x, y]) => [(x - CX) / U, (FLOOR - y) / U + 0.025]).filter(([, h]) => h > 6.95), K.mix(KEY, PAL.oilskin, 0.35), 2, { opacity: 0.8, smooth: true })); // lamp-lit brim edge
    add(sline('hood-detail', [[-0.33, 6.4], [-0.35, 6.7], [-0.33, 7.1]], K.darken(PAL.oilskin_shade, 0.5), 3, { opacity: 0.6, smooth: true })); // hood seam
    add(sline('hood-detail', [[0.33, 6.4], [0.35, 6.7], [0.33, 7.1]], K.darken(PAL.oilskin_shade, 0.5), 3, { opacity: 0.6, smooth: true }));
  }
  if (side) {
    const open = P([[-0.3, 7.3], [-0.5, 7.2], [-0.6, 6.9], [-0.56, 6.5], [-0.4, 6.4], [-0.15, 6.45], [-0.02, 6.7], [-0.04, 7.0], [-0.12, 7.22]]);
    const SKIN = K.mix(PAL.rust, PAL.haze, 0.3);
    add(b.layer('hood-in'));
    add(K.litForm({ layer: 'hood-in', points: open, base: K.mix(SKIN, PAL.ink, 0.45), shade: K.mix(SKIN, PAL.ink, 0.75), core: '#1b100c', highlight: K.mix(SKIN, KEY, 0.35), create: false, smooth: true, mode: 'radial', ...lf, light: [X(-0.45), Y(7.0)] }));
    add(K.litForm({ layer: 'hood-in', points: P([[-0.6, 6.72], [-0.03, 6.68], [-0.15, 6.45], [-0.4, 6.4], [-0.56, 6.5]]), base: K.mix(PAL.rust_shade, CANVAS, 0.2), create: false, mode: 'linear', ...lf, light: [X(-0.3), Y(6.7)] }));
    add(b.layer('face-shade', { blendMode: 'multiply' }));
    add(fill('face-shade', poly(P([[-0.55, 7.22], [-0.3, 7.32], [-0.1, 7.2], [-0.05, 7.05], [-0.3, 7.08], [-0.58, 7.0]])), '#140c09', { opacity: 0.8 }));
    add({ tool: 'adjust_layer', layer: 'face-shade', blur: 2.5 });
    add(b.layer('face-lit', { blendMode: 'screen' }));
    add(sline('face-lit', [[-0.1, 6.96], [-0.06, 6.78]], K.mix(KEY, '#000000', 0.4), 3, { opacity: 0.8 }));
    add({ tool: 'adjust_layer', layer: 'face-lit', blur: 1.5 });
    add(sline('hood-detail', [[-0.58, 7.15], [-0.62, 6.85], [-0.58, 6.5], [-0.45, 6.38]], K.darken(PAL.oilskin_shade, 0.4), 4, { opacity: 0.7 }));
  }
  if (back) {
    add(sline('hood-detail', [[0, 7.6], [0, 5.8]], K.darken(PAL.oilskin_shade, 0.7), 2.2, { opacity: 0.6 })); // hood seam
    add(sline('hood-detail', [[-0.2, 7.3], [-0.26, 6.6]], K.darken(PAL.oilskin_shade, 0.55), 3.5, { opacity: 0.3 }));
    // head-lamp strap and battery pack on the back
    add(K.litForm({ layer: 'hood-detail', points: P(mirror([[0, 7.2], [0.5, 7.14], [0.62, 7.0], [0.62, 6.9], [0.5, 7.0], [0, 7.04]])), base: LEATHER, create: false, mode: 'linear', ...lf }));
    add(K.metal({ layer: 'hood-detail', points: rbox(-0.26, 5.1, 0.26, 4.62, 0.05), axis: 'h', base: BRASS, streaks: 0, spec: false, create: false }));
    add(sline('hood-detail', [[-0.22, 4.98], [0.22, 4.98]], '#0e0f11', 1.5, { opacity: 0.7 }));
    add(sline('hood-detail', [[-0.22, 4.8], [0.22, 4.8]], '#0e0f11', 1.5, { opacity: 0.7 }));
    add(stroke('hood-detail', P([[0.2, 5.12], [0.4, 5.6], [0.7, 6.2], [0.62, 6.85], [0.6, 7.0]]), PAL.ink, 2.4, { opacity: 0.85, smooth: true })); // cable
  }
  // head lamp: brass housing + lens + glow (front and side)
  if (!back) {
    add(b.layer('lamp'));
    if (front) {
      add(K.metal({ layer: 'lamp', points: rbox(-0.3, 7.42, 0.3, 7.14, 0.07), axis: 'h', base: BRASS, streaks: 0, spec: false, create: false }));
      add(stroke('lamp', rbox(-0.3, 7.42, 0.3, 7.14, 0.07).concat([rbox(-0.3, 7.42, 0.3, 7.14, 0.07)[0]]), '#140d08', 2, { opacity: 0.9, smooth: false }));
      add(K.litForm({ layer: 'lamp', points: ell(0, 7.28, 0.15, 0.11, 24), base: K.mix(PAL.gold, '#ffffff', 0.5), highlight: '#fff3d0', create: false, mode: 'radial', ...lf, light: [CX, Y(7.28)] }));
      add(stroke('lamp', P(mirror([[0, 7.21], [0.18, 7.2], [0.3, 7.14]]).slice(0, 5)), K.darken(BRASS, 0.4), 1.5, { opacity: 0.5 }));
      add(K.litForm({ layer: 'lamp', points: P([[-0.65, 7.1], [0.65, 7.1], [0.64, 7.0], [-0.64, 7.0]]), base: LEATHER, create: false, mode: 'linear', ...lf }));
      AT['head lamp'] = [Math.round(X(0)), Math.round(Y(7.28))];
    } else {
      add(K.metal({ layer: 'lamp', points: rbox(-0.74, 7.42, -0.44, 7.12, 0.07), axis: 'v', base: BRASS, streaks: 0, spec: false, create: false }));
      add(stroke('lamp', rbox(-0.74, 7.42, -0.44, 7.12, 0.07).concat([rbox(-0.74, 7.42, -0.44, 7.12, 0.07)[0]]), '#140d08', 2, { opacity: 0.9, smooth: false }));
      add(K.litForm({ layer: 'lamp', points: ell(-0.76, 7.27, 0.05, 0.12, 16), base: K.mix(PAL.gold, '#ffffff', 0.5), highlight: '#fff3d0', create: false, mode: 'radial', ...lf, light: [CX - 300, Y(7.27)] }));
      add(K.litForm({ layer: 'lamp', points: P([[-0.6, 7.1], [0.4, 7.1], [0.62, 7.02], [0.62, 6.94], [0.4, 7.0], [-0.6, 7.0]]), base: LEATHER, create: false, mode: 'linear', ...lf }));
    }
    add(b.layer('lamp-glow', { blendMode: 'screen' }));
    const gc = front ? [X(0), Y(7.28)] : [X(-0.76), Y(7.27)];
    add({ tool: 'draw_light', layer: 'lamp-glow', kind: 'pool', cx: gc[0], cy: gc[1], radius: 30, innerRadius: 3, color: PAL.gold, coreColor: '#fff3d0', intensity: 0.85, blend: 'add', falloff: 1.8 });
  }
  if (back) add(b.layer('lamp-sheen'));

  // ---------- 5. flatten, then one clipped value pass: cool shade on the side away from the key, warm lift on the key side ----------
  add(b.flatten());
  add(b.layer('shade', { blendMode: 'multiply', clipToBelow: true }));
  add(K.hGradient({ layer: 'shade', x0: X(1.2), x1: X(-1.5), y: Y(4), stops: [{ offset: 0, color: '#ffffff' }, { offset: 0.34, color: '#fbf6f2' }, { offset: 0.5, color: K.mix(PAL.sky_shade, '#ffffff', 0.45) }, { offset: 1, color: K.mix(PAL.sky_shade, '#000000', 0.45) }], opacity: 0.6 }));
  // the head lamp lights the hood and shoulders around it: a warm patch that dies off quickly (back view: none)
  if (!back) add(K.bounce({ layer: 'lamp-lit', points: P([[-2, 8], [2, 8], [2, 5.7], [-2, 5.7]]), at: front ? [X(0), Y(7.3)] : [X(-0.62), Y(7.27)], r: 78, color: K.mix(PAL.gold, PAL.rust, 0.2), opacity: 0.75, budget: b }));
  // ---------- 6. material and depth passes (after the flatten, clipped to the figure) ----------
  const RG = (c, a) => K.hex ? c : c;
  add(b.layer('wax-spec', { blendMode: 'screen', clipToBelow: true }));
  const SPEC = K.mix(KEY, '#ffffff', 0.5);
  const specLines = side
    ? [[[0.6, 5.2], [0.66, 4.6], [0.72, 4.1]], [[0.2, 4.7], [0.24, 4.3]], [[0.25, 6.0], [0.5, 5.85], [0.7, 5.5]], [[0.3, 3.4], [0.34, 2.9]]]
    : [[[0.66, 5.3], [0.72, 4.8], [0.78, 4.3]], [[0.2, 3.7], [0.23, 3.2]], [[0.5, 6.0], [0.8, 5.85], [0.94, 5.5]], [[1.1, 5.5], [1.2, 4.9]], [[1.0, 3.4], [1.07, 2.8]], [[-0.55, 5.95], [-0.35, 6.03], [-0.15, 6.06]]];
  specLines.forEach((l, i) => { add(sline('wax-spec', l, SPEC, 3.4, { opacity: 0.35 })); add(sline('wax-spec', l.map(([a, c]) => [a - 0.02, c]), SPEC, 1.1, { opacity: 0.8 })); });
  add({ tool: 'adjust_layer', layer: 'wax-spec', blur: 1 });
  // broad oilskin sheen: a hard-edged band of sky-and-key reflection down the lit shoulder, arm and chest, with a sharp core
  add(b.layer('sheen', { blendMode: 'screen', clipToBelow: true }));
  { const band = side ? [[0.45, 5.95], [0.62, 5.8], [0.76, 5.3], [0.8, 4.5], [0.7, 4.5], [0.62, 5.2], [0.5, 5.75]] : [[0.72, 6.0], [0.92, 5.85], [1.02, 5.3], [1.0, 4.5], [0.9, 4.5], [0.9, 5.2], [0.76, 5.75]];
    add(fill('sheen', poly(P(band)), K.mix(KEY, '#000000', 0.55), { opacity: 0.6 }));
    add({ tool: 'adjust_layer', layer: 'sheen', blur: 1.5 }); }
  add(b.layer('wear', { blendMode: 'normal', clipToBelow: true }));
  const SCUFF = K.mix(PAL.oilskin, PAL.haze, 0.5), SALT = K.mix(PAL.haze, PAL.oilskin, 0.35);
  const scuffs = side
    ? [[[0.55, 5.9], [0.7, 5.7]], [[-0.1, 4.45], [0.0, 4.3]], [[-0.6, 3.3], [-0.5, 3.1]], [[0.75, 3.0], [0.85, 2.7]]]
    : [[[0.55, 5.95], [0.8, 5.8]], [[1.2, 4.55], [1.3, 4.2]], [[-1.2, 4.55], [-1.3, 4.2]], [[-0.9, 3.0], [-0.8, 2.7]], [[0.9, 3.0], [1.0, 2.7]]];
  scuffs.forEach((l) => add(stroke('wear', P(l), SCUFF, 9, { brush: 'dry_brush', opacity: 0.3, smooth: true })));
  add(stroke('wear', P(side ? [[-0.9, 2.5], [0.0, 2.46], [0.95, 2.5]] : [[-1.1, 2.5], [0, 2.46], [1.1, 2.5]]), SALT, 5, { brush: 'dry_brush', opacity: 0.35, smooth: true }));
  add(b.layer('boot-dull', { blendMode: 'multiply', clipToBelow: true }));
  add(fill('boot-dull', poly(P([[-1.2, 2.04], [1.2, 2.04], [1.2, 0.1], [-1.2, 0.1]])), K.mix(PAL.rubber, '#ffffff', 0.55), { opacity: 0.55 }));
  // crisp value groups: a hard-edged terminator (light family / shadow family) over the whole figure, lit side held bright
  add(b.layer('terminator', { blendMode: 'multiply', clipToBelow: true }));
  { const tx = side ? -0.25 : (front ? -0.42 : -0.42);
    add(fill('terminator', poly(P([[-2.2, 8], [tx, 8], [tx - 0.06, 5.0], [tx + 0.05, 2.4], [tx - 0.02, 0.1], [-2.2, 0.1]])), K.mix(PAL.sky_shade, '#000000', 0.2), { opacity: 0.6 }));
    add({ tool: 'adjust_layer', layer: 'terminator', blur: 0.8 }); }
  // lit-side lift (hard) so the key side reads as its own light group
  add(b.layer('keylit', { blendMode: 'screen', clipToBelow: true }));
  { const kx = side ? 0.45 : 0.55;
    add(fill('keylit', poly(P([[kx, 7.7], [2.2, 7.7], [2.2, 2.4], [kx + 0.1, 2.4], [kx - 0.05, 5.0]])), K.mix(KEY, '#000000', 0.78), { opacity: 0.7 }));
    add({ tool: 'adjust_layer', layer: 'keylit', blur: 1.0 }); }
  // the satchel is a supporting accent: pull it down a step so the lamp wins the eye
  if (!side || true) { add(b.layer('quiet', { blendMode: 'multiply', clipToBelow: true }));
    add(fill('quiet', poly(rbox(sx0 - 0.02, sy0 + 0.02, sx1 + 0.02, sy1 - 0.02, 0.08)), K.mix(PAL.rust_shade, '#ffffff', 0.45), { opacity: 0.7 })); }
  // hard contour: a thin dark edge on the shadow side of every big form, so no edge is a soft blend
  add(b.layer('contour', { blendMode: 'normal', clipToBelow: false }));
  { const loop = (pts) => { const q = pts.concat([pts[0]]); return q; };
    const INK = K.mix(PAL.ink, PAL.oilskin_shade, 0.3);
    add(stroke('contour', loop(coat), INK, 1.8, { opacity: 0.7, smooth: true }));
    add(stroke('contour', loop(hood), INK, 1.8, { opacity: 0.7, smooth: true }));
    add(stroke('contour', loop(sat), '#1a0f0a', 1.8, { opacity: 0.85, smooth: true }));
    if (!side) for (const s of [-1, 1]) sleeve(s).forEach((p) => add(stroke('contour', loop(p), INK, 1.5, { opacity: 0.55, smooth: true })));
    else sleeve(1).forEach((p) => add(stroke('contour', loop(p), INK, 1.5, { opacity: 0.55, smooth: true }))); }
  // head lamp: a hard bright core and a wide warm halo, the one brightest thing on the sheet
  if (!back) { const gc2 = front ? [X(0), Y(7.28)] : [X(-0.76), Y(7.27)];
    add(b.layer('lamp-halo', { blendMode: 'screen' }));
    add({ tool: 'draw_light', layer: 'lamp-halo', kind: 'pool', cx: gc2[0], cy: gc2[1], radius: 60, innerRadius: 6, color: K.mix(PAL.gold, PAL.rust, 0.25), coreColor: '#fff3d0', intensity: 0.6, blend: 'add', falloff: 2.2 });
    add({ tool: 'draw_light', layer: 'lamp-halo', kind: 'pool', cx: gc2[0], cy: gc2[1], radius: 26, innerRadius: 4, color: '#fff3d0', coreColor: '#ffffff', intensity: 0.95, blend: 'add', falloff: 1.4 }); }
  const A = null;
  // clean the hood rim over the face void for the front (lamp over hood already drawn)
  // floor: contact occlusion under each boot, then ONE cast shadow from the key (upper right): hard at the feet, softer with distance. Drawn last so the figure passes never tint it.
  const FS = '#101622';
  add(b.layer('cast-soft', { blendMode: 'multiply' }));
  add(fill('cast-soft', poly(P(side ? [[0.7, 0.08], [0.2, 0.1], [-1.0, 0.06], [-2.7, 0.02], [-3.0, -0.14], [-2.6, -0.28], [-1.0, -0.3], [0.4, -0.22], [0.8, -0.08]] : [[0.75, 0.08], [0.2, 0.1], [-1.0, 0.06], [-2.6, 0.02], [-2.9, -0.14], [-2.6, -0.27], [-1.0, -0.3], [0.4, -0.22], [0.8, -0.08]])), FS, { opacity: 0.5 }));
  add({ tool: 'adjust_layer', layer: 'cast-soft', blur: 8 });
  add(b.layer('cast-hard', { blendMode: 'multiply' }));
  add(fill('cast-hard', poly(P(side ? [[0.7, 0.08], [0.2, 0.1], [-1.0, 0.06], [-1.4, -0.12], [-1.0, -0.3], [0.4, -0.22], [0.8, -0.08]] : [[0.75, 0.08], [0.2, 0.1], [-1.0, 0.06], [-1.4, -0.12], [-1.0, -0.3], [0.4, -0.22], [0.8, -0.08]])), FS, { opacity: 0.8 }));
  add({ tool: 'adjust_layer', layer: 'cast-hard', blur: 3 });
  add(b.layer('occl', { blendMode: 'multiply' }));
  for (const [c, rx] of (side ? [[-0.05, 0.6], [0.12, 0.6]] : [[-0.35, 0.34], [0.35, 0.34]])) add(fill('occl', poly(ell(c, 0.0, rx, 0.07, 24)), '#05070a', { opacity: 0.9 }));
  add({ tool: 'adjust_layer', layer: 'occl', blur: 2 });
  const out = [...S];
  return { steps: out, budget: b };
}

for (const v of ['front', 'side', 'back']) {
  const { steps } = build(v);
  const sc = K.realScene(W, H, { save: `../../out/keeper-${v}.png`, name: 'keeper-' + v });
  sc.push(steps);
  sc.writeScene(join(HERE, `${v}.scene.json`));
}
// callout anchors in the front view PNG (pixels): hooded coat on the chest, hood-free coat panel
AT['hooded coat'] = [Math.round(X(-0.62)), Math.round(Y(4.85))];
AT['tool satchel'] = AT.satchel; AT['boots'] = AT.boots; AT['belt hooks'] = AT.hooks;
console.log(JSON.stringify({ callouts_at: { 'hooded coat': AT['hooded coat'], 'tool satchel': AT['tool satchel'], 'head lamp': AT['head lamp'], boots: AT.boots, 'belt hooks': AT['belt hooks'] } }));
