// Saltline storyboard panels p01 (1.1), p02 (1.2), p03 (1.3), p04 (2.1). Realism, 960x540, kit-real only.
// Run: node a.mjs && node ../../../scripts/forge.mjs run p01.scene.json --force   (same for p02..p04)
// Paths resolve from this folder. Sprites come from ../out (cast views), saved panels go to ../out/pNN.png.
//
// LIGHT (concept "light": top-right; set notes): key = low dusk sun, gold-orange, hard, from the right.
//   fill = cool dusk sky blue from the upper left. bounce = wet-sand grey-blue, warm streaks in puddles.
//   Shadows fall away from the sun: left and toward camera. Sprites get a clipped grade + sun rim + contact shadow.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { poly, fill, stroke, ellipse } from '../../../scripts/lib/kit.mjs';
import * as K from '../../../scripts/lib/kit-real.mjs';
import { notes } from './notes.mjs';
import { SHADOW_DIR, SUN_HI } from './light.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const W = 960, H = 540;
const KEY = '#ffb14a', FILL = '#4d6a8f';
const C = { hz: '#f0a35e', hzS: '#c9654a', sk: '#4d6a8f', skS: '#2f405f', sand: '#6f7d84', sandS: '#3f4d5a', rust: '#b3562f', rustS: '#7a3524',
  sig: '#5a8a86', sigS: '#3a625f', rub: '#2b2d30', oil: '#55603f', oilS: '#35412c', gold: '#ffb14a', lamp: '#bff3f2', haze: '#c7b8a8', ink: '#2a2320', paper: '#efe6d2' };
const { mix } = K;
const rnd = K.rand;
const rgba = (c, a) => { const h = c.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(a); };
const blur = (layer, v) => ({ tool: 'adjust_layer', layer, blur: v });
const line = (layer, pts, color, size, o = {}) => stroke(layer, pts, color, size, o);
const lerp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

function ctx() {
  const b = new K.LayerBudget(); const S = [];
  return { b, S, add: (...s) => S.push(...s.flat()), L: (n, o) => b.layer(n, o) };
}
function writeScene(S, name) {
  const sc = K.realScene(W, H, { background: '#0e1220', save: `../out/${name}.png` });
  sc.push(S); sc.writeScene(join(here, `${name}.scene.json`));
  console.log(name, 'steps', S.length);
}
const SPR = '../out/';
// sprite placement from the measured sprite sheets: tern 1000x660 (tracks contact y 612, x centre 500), keeper 640x720 (feet y 661, x centre 320)
const SPRITES = {
  tern: { w: 1000, h: 660, cx: 500, fy: 612 }, keeper: { w: 640, h: 720, cx: 320, fy: 661 },
};
function place(c, file, kind, layer, { cx, floorY, s }) {
  const k = SPRITES[kind];
  c.add(c.L(layer), { tool: 'load_image', path: SPR + file, layer, x: +(cx - k.cx * s).toFixed(1), y: +(floorY - k.fy * s).toFixed(1), width: +(k.w * s).toFixed(1), height: +(k.h * s).toFixed(1) });
  return { x0: cx - k.cx * s, y0: floorY - k.fy * s, x1: cx - k.cx * s + k.w * s, y1: floorY - k.fy * s + k.h * s };
}
// the sprites are flat lit: grade them into the scene light (clipped multiply) and add a sun-side rim (clipped screen)
function grade(c, layer, bb, { top = '#ffe2c4', bot = '#7c7fa0', rim = '#ffc88a', rimOp = 0.5, rimSide = 'right', rimFrac = 0.34 } = {}) {
  const pts = rectPts(bb.x0, bb.y0, bb.x1 - bb.x0, bb.y1 - bb.y0);
  c.add(c.L(layer + '-grade', { blendMode: 'multiply', clipToBelow: true }), K.vGradient({ layer: layer + '-grade', y0: bb.y0, y1: bb.y1, points: pts, stops: [{ offset: 0, color: top }, { offset: 1, color: bot }] }));
  const w = bb.x1 - bb.x0, edge = rimSide === 'right' ? bb.x1 : bb.x0, inner = rimSide === 'right' ? bb.x1 - w * rimFrac : bb.x0 + w * rimFrac;
  c.add(c.L(layer + '-rim', { blendMode: 'screen', clipToBelow: true, opacity: rimOp }), K.hGradient({ layer: layer + '-rim', x0: edge, x1: inner, y: bb.y0, points: pts, stops: [{ offset: 0, color: rgba(rim, 255) }, { offset: 1, color: rgba(rim, 0) }] }));
}

// form(): give the flat Tern sprite a lit form. Sun from the upper right: bright front and roof, a cool core shadow on the
// rear and under the guard, warm-road bounce at the base, and hard sun-struck edges along the roof, cab slope and mast.
function form(c, layer, bb, { s, tx, fy, keyOp = 0.6, coreOp = 1 }) {
  const pts = rectPts(bb.x0, bb.y0, bb.x1 - bb.x0, bb.y1 - bb.y0), w = bb.x1 - bb.x0, h = bb.y1 - bb.y0;
  const lin = (name, x0, y0, x1, y1, stops) => ({ tool: 'draw_gradient', layer: name, type: 'linear', x0, y0, x1, y1, ...poly(pts), stops });
  const k = (px, py) => [tx + (px - 500) * s, fy + (py - 612) * s];
  // core shadow (cool, saturated): the rear end and the underside turn from the sun
  c.add(c.L(layer + '-core', { blendMode: 'multiply', clipToBelow: true, opacity: coreOp }),
    lin(layer + '-core', bb.x1, bb.y0, bb.x0 + w * 0.12, bb.y1, [{ offset: 0, color: '#ffffff' }, { offset: 0.38, color: '#e2dcdc' }, { offset: 0.7, color: '#7d86a8' }, { offset: 1, color: '#5d6a94' }]));
  // key: warm light raking across the sun-side faces from the upper right
  c.add(c.L(layer + '-key', { blendMode: 'screen', clipToBelow: true, opacity: keyOp }),
    lin(layer + '-key', bb.x1 - w * 0.04, bb.y0 + h * 0.12, bb.x0 + w * 0.5, bb.y0 + h * 0.62, [{ offset: 0, color: rgba('#ffd9a8', 255) }, { offset: 0.45, color: rgba('#f0a35e', 120) }, { offset: 1, color: rgba('#f0a35e', 0) }]));
  // bounce from the wet road: a thin warm band on the underside of the guard and the track tops only (the sprite's baked ground shadow stays untouched)
  const bpts = [k(160, 436), k(850, 436), k(850, 520), k(160, 520)];
  c.add(c.L(layer + '-bounce', { blendMode: 'screen', clipToBelow: true, opacity: 0.5 }),
    { tool: 'draw_gradient', layer: layer + '-bounce', type: 'linear', x0: 0, y0: k(0, 436)[1], x1: 0, y1: k(0, 520)[1], ...poly(bpts), stops: [{ offset: 0, color: rgba('#c98a64', 230) }, { offset: 1, color: rgba('#c98a64', 0) }] });
  // occlusion: dark contact under the cargo lip and under the guard
  c.add(c.L(layer + '-occ', { blendMode: 'multiply', clipToBelow: true, opacity: 0.8 }),
    line(layer + '-occ', [k(170, 300), k(576, 300)], '#2a2a44', Math.max(2, 18 * s), { opacity: 0.8 }),
    line(layer + '-occ', [k(160, 452), k(840, 452)], '#2a2a44', Math.max(2, 22 * s), { opacity: 0.8 }));
  // hard struck edges (the sharpest line in the frame): roof, cab roof and slope, mast, lamp housing, track top
  const wd = Math.max(1.4, 10 * s);
  c.add(c.L(layer + '-edge', { blendMode: 'screen', clipToBelow: true }),
    line(layer + '-edge', [k(168, 288), k(578, 288)], '#ffe6c0', wd, { opacity: 0.95 }),
    line(layer + '-edge', [k(580, 240), k(744, 240), k(826, 380)], '#fff0d2', wd * 1.1, { opacity: 1 }),
    line(layer + '-edge', [k(534, 285), k(534, 60)], '#ffd9a8', wd * 0.8, { opacity: 0.8 }),
    line(layer + '-edge', [k(700, 196), k(776, 196)], '#ffffff', wd * 0.9, { opacity: 0.95 }),
    line(layer + '-edge', [k(160, 436), k(850, 436)], '#d98a58', wd * 0.8, { opacity: 0.55 }));
}

// ---- shared pieces ----
// sky + sun glow + two cloud layers + flats gradient + sheen
function skyAndFlats(c, { HOR, SUN, sky, flats, glowR = 420, glowInt = 0.9, cloudOp = 0.34, cloudSeed = 3, sheen = 0.5, litCloud = true }) {
  const { add, L, b } = c;
  add(K.sky({ w: W, y1: HOR, stops: sky, glow: { at: SUN, r: glowR, intensity: glowInt, color: '#f7b46e', core: '#fff0d2' }, budget: b }));
  add(L('clouds'), { tool: 'draw_texture', layer: 'clouds', kind: 'clouds', scale: 90, octaves: 5, threshold: 0.52, contrast: 1.5, color: mix(C.hzS, C.sk, 0.45), opacity: cloudOp, seed: cloudSeed, shape: 'rectangle', x: 0, y: 0, width: W, height: HOR });
  if (litCloud) add(L('cloud-lit', { blendMode: 'screen' }), { tool: 'draw_texture', layer: 'cloud-lit', kind: 'clouds', scale: 70, octaves: 5, threshold: 0.64, contrast: 1.8, color: '#ffc58a', opacity: 0.4, seed: cloudSeed, shape: 'rectangle', x: 0, y: 0, width: W, height: HOR });
  const pts = [[0, HOR], [W, HOR], [W, H], [0, H]];
  add(L('flats'), K.vGradient({ layer: 'flats', y0: HOR, y1: H, stops: flats, points: pts }));
  add(L('flats-sheen', { blendMode: 'screen' }), K.vGradient({ layer: 'flats-sheen', y0: HOR, y1: HOR + (H - HOR) * 0.8, points: pts, stops: [{ offset: 0, color: rgba('#ffc58a', 200) }, { offset: 0.5, color: rgba('#c9654a', 60) }, { offset: 1, color: rgba('#4d6a8f', 0) }], opacity: sheen }));
}
// sun glitter on wet flats
function glitter(c, { SUN, HOR, n = 120, depth = 200, seed = 5, strength = 1 }) {
  const { add, L } = c, R = rnd(seed);
  add(L('glitter', { blendMode: 'screen' }));
  for (let i = 0; i < n; i++) {
    const y = HOR + 3 + Math.pow(R(), 1.5) * depth, spread = 10 + (y - HOR) * 0.5, x = SUN[0] + (R() - 0.5) * 2 * spread, len = (5 + R() * 18 * (0.4 + (y - HOR) / 120)) * (strength > 1.5 ? 0.85 : 1);
    add(line('glitter', [[x, y], [x + len, y + R()]], R() > 0.3 ? '#ffd9a0' : '#fff0d0', (1 + (y - HOR) / 80) * (0.78 + 0.42 * strength), { opacity: Math.min(1, (0.25 + R() * 0.35) * strength) }));
  }
}
// pale refinery skyline hazed to the sky colour, with its mist
function refinery(c, { x0, x1, baseY, scale = 1, color, name = 'ref', seed = 3, blurPx = 1.6 }) {
  const { add, L, b } = c, R = rnd(seed);
  add(L(name));
  let x = x0;
  while (x < x1) {
    const kind = R(), w = (14 + R() * 26) * scale, h = (30 + R() * 60) * scale;
    if (kind < 0.55) add(fill(name, poly([[x, baseY], [x, baseY - h + 5 * scale], [x + w * 0.5, baseY - h], [x + w, baseY - h + 5 * scale], [x + w, baseY]]), color));
    else if (kind < 0.8) add(fill(name, poly(K.circlePts(x + w / 2, baseY - w * 0.5, w * 0.5, 24)), color));
    else add(fill(name, poly([[x, baseY], [x + 3, baseY - h * 1.3], [x + 7 * scale, baseY - h * 1.3], [x + w * 0.5, baseY]]), color));
    x += w + (6 + R() * 22) * scale;
  }
  add(fill(name, poly(rectPts(x0, baseY - 10 * scale, x1 - x0, 12 * scale)), color));
  add(blur(name, blurPx));
}
function mistBand(c, { name, y, h, color, opacity, seed }) { c.add(K.mist({ name, y, h, color, opacity, w: W, seed, budget: c.b })); }
// beacon tower silhouette (dark, lens covered). baseX is left edge of the base.
function beaconTower(c, { x, baseY, h, w, SUN, lit = false, name = 'tower', dark = 0.6 }) {
  const { add, L, b } = c;
  const box = { x, baseY, w, h, d: [Math.max(2, w * 0.3), -Math.max(1, w * 0.08)], taper: Math.max(2, w * 0.28) };
  add(K.litBox({ layer: name, box, light: SUN, base: mix(C.sandS, C.ink, dark), key: KEY, fill: FILL, bevel: false, budget: b }));
  const gal = { x: x - w * 0.12, baseY: baseY - h, w: w * 1.24, h: Math.max(2, h * 0.04), d: [Math.max(2, w * 0.3), -1] };
  add(K.litBox({ layer: name + '-gal', box: gal, light: SUN, base: mix(C.sandS, C.ink, 0.55), key: KEY, fill: FILL, bevel: false, budget: b }));
  const lr = { x: x + w * 0.3, baseY: baseY - h - gal.h, w: w * 0.5, h: h * 0.13, d: [Math.max(1, w * 0.12), -1] };
  add(K.litBox({ layer: name + '-lr', box: lr, light: SUN, base: lit ? C.gold : mix(C.sandS, C.ink, 0.5), key: KEY, fill: FILL, bevel: false, budget: b }));
  add(L(name + '-fx'), line(name + '-fx', [[x + w * 0.55, baseY - h - gal.h - lr.h], [x + w * 0.55, baseY - h - gal.h - lr.h - h * 0.12]], C.ink, 1.2));
}

// =====================================================================================================
// p01 (1.1) WS eye: Tern rolls down a shed ramp onto a dark wet causeway at dusk
// =====================================================================================================
function p01() {
  const c = ctx(); const { add, L, b } = c;
  const HOR = 330, SUN = [652, 322], VP = [660, HOR + 2], KP = SUN_HI;  // SUN = horizon glow, KP = the key (upper right)
  skyAndFlats(c, {
    HOR, SUN, glowR: 300, glowInt: 0.8, cloudOp: 0.22,
    sky: [{ offset: 0, color: mix(mix(C.sk, C.haze, 0.5), C.hzS, 0.25) }, { offset: 0.5, color: mix(mix(C.sk, C.haze, 0.35), C.hzS, 0.5) }, { offset: 0.8, color: mix(C.hzS, C.hz, 0.55) }, { offset: 1, color: mix(C.hz, C.paper, 0.35) }],
    flats: [{ offset: 0, color: mix(C.hz, C.paper, 0.4) }, { offset: 0.05, color: mix(C.hz, C.hzS, 0.4) }, { offset: 0.14, color: mix(C.hzS, C.sk, 0.55) }, { offset: 0.35, color: mix(C.sandS, C.sk, 0.3) }, { offset: 1, color: mix(C.sandS, C.ink, 0.5) }],
  });
  glitter(c, { SUN, HOR, n: 110, depth: 150 });
  refinery(c, { x0: 700, x1: 950, baseY: HOR + 2, scale: 0.8, color: mix(C.haze, C.hzS, 0.4), name: 'ref-far', seed: 7 });
  mistBand(c, { name: 'ref-mist', y: HOR - 40, h: 60, color: '#f3c296', opacity: 0.5, seed: 21 });
  // low sun: small hard disc and a hot core behind the tower
  add(L('sun'), fill('sun', poly(K.circlePts(KP[0], KP[1], 14, 40)), '#ffe8b8'), { tool: 'draw_light', layer: 'sun', kind: 'pool', cx: KP[0], cy: KP[1], radius: 90, innerRadius: 8, color: '#ffd9a0', coreColor: '#fff6e0', intensity: 1, blend: 'add', falloff: 2 });
  add(L('sun-glare', { blendMode: 'screen' }), { tool: 'draw_gradient', layer: 'sun-glare', type: 'radial', cx: SUN[0] + 4, cy: SUN[1] - 6, r: 170, shape: 'rectangle', x: 380, y: 130, width: 560, height: 240, stops: [{ offset: 0, color: rgba('#fff4dc', 255) }, { offset: 0.25, color: rgba('#ffd9a0', 210) }, { offset: 0.6, color: rgba('#f0a35e', 80) }, { offset: 1, color: rgba('#f0a35e', 0) }], opacity: 0.95 });
  add({ tool: 'draw_light', layer: 'sun-glare', kind: 'pool', cx: 215, cy: 312, radius: 260, innerRadius: 10, color: '#ffc27a', coreColor: '#ffe6bc', intensity: 0.8, blend: 'add', falloff: 2 });
  // stratus bars, dark with a sun-lit underside
  add(L('cbar'));
  { const R = rnd(14);
    for (const [x0, x1, y, th] of [[640, 930, 118, 6], [500, 840, 92, 5], [30, 330, 120, 5], [470, 640, 232, 3]]) {
      const n = Math.round((x1 - x0) / 16);
      for (let i = 0; i < n; i++) { const t = i / (n - 1), env = Math.sin(Math.PI * t) ** 0.7, cx = x0 + (x1 - x0) * t + (R() - 0.5) * 8;
        add(fill('cbar', ellipse(cx, y + (R() - 0.5) * th * 0.7, 14 + R() * 22, th * (0.5 + R() * 0.8) * (0.4 + env)), mix(C.skS, C.ink, 0.25), { opacity: 0.7 * (0.5 + 0.5 * env) })); }
    } }
  add(blur('cbar', 3));
  add(L('cbar-lit', { blendMode: 'screen' }), line('cbar-lit', [[660, 126], [780, 127], [920, 124]], '#ffb36a', 2, { opacity: 0.5, smooth: true }), line('cbar-lit', [[520, 99], [680, 100], [830, 98]], '#ffb36a', 2, { opacity: 0.4, smooth: true }));
  add(blur('cbar-lit', 2));
  // islet and beacon tower at the vanishing point, dark lamp
  add(K.plane({ name: 'islet', points: [[560, HOR + 8], [575, HOR - 2], [620, HOR - 5], [700, HOR - 3], [740, HOR + 1], [760, HOR + 8]], top: mix(C.ink, C.sk, 0.3), bottom: mix(C.ink, C.sk, 0.2), blur: 0.6, budget: b }));
  beaconTower(c, { x: 624, baseY: HOR - 2, h: 80, w: 17, SUN: KP });
  // causeway road: wet, dark, a sun streak down its middle
  const road = [[-339, H + 6], [640, H + 6], [668, HOR + 4], [652, HOR + 4], [190, 430], [-100, 480]];
  add(L('road'), K.vGradient({ layer: 'road', y0: HOR, y1: H, points: road, stops: [{ offset: 0, color: mix(C.hz, C.sand, 0.5) }, { offset: 0.12, color: mix(C.sandS, C.sk, 0.35) }, { offset: 0.5, color: mix(C.sandS, C.ink, 0.5) }, { offset: 1, color: mix(C.sandS, C.ink, 0.7) }] }));
  add(L('road-wet', { blendMode: 'screen', clipToBelow: true, opacity: 0.8 }), K.vGradient({ layer: 'road-wet', y0: HOR, y1: H, points: road, stops: [{ offset: 0, color: rgba('#ffd2a0', 230) }, { offset: 0.45, color: rgba('#e0a080', 70) }, { offset: 1, color: rgba('#6a7090', 0) }] }));
  add(K.paintTexture({ layer: 'road-tex', region: road, strokes: 60, seed: 8, sizes: [5, 11], angle: -0.45, wobble: 0.15, len: [50, 140], budget: b }));
  add(L('road-detail'));
  add(line('road-detail', [[652, HOR + 4], [190, 430], [-339, H + 6]], '#e6bf9a', 1.6, { opacity: 0.35 }), line('road-detail', [[668, HOR + 4], [640, H + 6]], '#0c0e14', 2, { opacity: 0.6 }));
  for (let i = 0; i < 5; i++) { // dark lamp posts along the right edge, shrinking with depth
    const t = 0.05 + Math.pow(i / 5, 1.6) * 0.92, y = HOR + 4 + (H - HOR) * t, x = 668 - 28 * t, post = 14 + 120 * t * 0.9;
    add(line('road-detail', [[x, y], [x, y - post]], '#10121a', 1 + 3 * t, { opacity: 0.95 }), line('road-detail', [[x, y - post], [x - 8 - 18 * t, y - post - 2]], '#10121a', 1 + 2 * t, { opacity: 0.95 }));
  }
  add(blur('road-detail', 0.4));
  // the lamp posts throw long shadows across the road to the lower left: the key is high at the upper right
  add(L('post-shd', { blendMode: 'multiply' }));
  for (let i = 0; i < 5; i++) {
    const t = 0.05 + Math.pow(i / 5, 1.6) * 0.92, y = HOR + 4 + (H - HOR) * t, x = 668 - 28 * t, post = 14 + 120 * t * 0.9, ln = post * 2.3;
    add(line('post-shd', [[x, y], [x + SHADOW_DIR[0] * ln, y + SHADOW_DIR[1] * ln * 0.35]], '#1c1830', 1.5 + 4.5 * t, { opacity: 0.5 }));
  }
  add(blur('post-shd', 1.2));
  // wet puddles on the flats reflect the dusk sky (bright, hard edged, they give the near band its contrast)
  add(L('puddles'));
  { const R = rnd(33);
    for (const [cx, cy, rx, ry] of [[790, 470, 120, 9], [880, 515, 90, 8], [700, 520, 70, 6], [820, 412, 60, 4], [60, 505, 80, 7], [200, 528, 110, 8], [740, 368, 40, 3]]) {
      add({ tool: 'draw_gradient', layer: 'puddles', type: 'linear', x0: cx, y0: cy - ry, x1: cx, y1: cy + ry, shape: 'ellipse', cx, cy, rx, ry, stops: [{ offset: 0, color: '#f0b890' }, { offset: 1, color: '#7a6a90' }] });
      add(line('puddles', [[cx - rx * 0.7, cy - ry * 0.4], [cx + rx * 0.5, cy - ry * 0.4]], '#fff0d0', 1.4, { opacity: 0.5 })); }
  }
  // dark foreground rocks frame the near band
  const rock = (cx, cy, rx, ry, seed) => { const R = rnd(seed); return K.ellipsePts(cx, cy, rx, ry, 28).map(([x, y]) => [x + (R() - 0.5) * rx * 0.16, y + (R() - 0.5) * ry * 0.3]); };
  for (const [n, pts] of [['rock-r', rock(905, 536, 120, 36, 31)], ['rock-l', rock(18, 540, 90, 30, 32)]]) {
    add(K.litForm({ layer: n, points: pts, light: KP, base: '#1b1a22', highlight: '#4a4350', key: KEY, fill: FILL, mode: 'radial', smooth: true, budget: b }));
    add(K.rimLight({ layer: n + '-rim', points: pts, side: 'top', color: '#ffc58a', width: 2, opacity: 0.6, budget: b }));
  }
  add(b.flatten());
  // shed (left), pad and ramp
  const SH = { x: 8, baseY: 420, w: 196, h: 190, d: [46, -9] };
  const SF = K.extrudedBox(SH);
  add(K.castShadow({ points: K.shadowHull([[8, 420], [204, 420], [250, 411], [54, 411]], [-70, 38]), color: '#2b2438', contact: [120, 425], name: 'shed-cast', budget: b }));
  add(K.litBox({ layer: 'shed', box: SH, light: KP, base: mix(C.rustS, C.ink, 0.92), key: KEY, fill: FILL, streaks: 40, highlight: mix(C.rustS, C.hzS, 0.25), seed: 4, bounce: { at: [150, 420], r: 120, color: '#c98a64', opacity: 0.3 }, budget: b }));
  // corrugation: fine vertical ribs, dark and lit
  add(L('shed-ribs', { clipToBelow: false }));
  for (let x = SF.front[0][0] + 5; x < SF.front[1][0]; x += 7) add(line('shed-ribs', [[x, SF.front[0][1] - 2], [x, SF.front[3][1] + 2]], '#1a1620', 1.3, { opacity: 0.4 }));
  for (let x = SF.front[0][0] + 8.5; x < SF.front[1][0]; x += 7) add(line('shed-ribs', [[x, SF.front[0][1] - 2], [x, SF.front[3][1] + 2]], '#d9a37a', 1, { opacity: 0.16 }));
  for (let x = SF.side[0][0] + 6; x < SF.side[1][0]; x += 8) add(line('shed-ribs', [[x, lerp(SF.side[0], SF.side[1], (x - SF.side[0][0]) / (SF.side[1][0] - SF.side[0][0]))[1]], [x, lerp(SF.side[3], SF.side[2], (x - SF.side[0][0]) / (SF.side[1][0] - SF.side[0][0]))[1]]], '#1a1620', 1.1, { opacity: 0.35 }));
  // open door: dark, with a faint warm glow spilling onto the ramp
  const door = [[104, 420], [104, 330], [190, 330], [190, 420]];
  add(L('door'), K.vGradient({ layer: 'door', y0: 330, y1: 420, points: door, stops: [{ offset: 0, color: '#1a1216' }, { offset: 0.45, color: '#a8643a' }, { offset: 1, color: '#ffd090' }] }));
  add(line('door', [[104, 330], [104, 420]], '#e0b088', 1.5, { opacity: 0.5 }), line('door', [[104, 330], [190, 330]], '#0a0a10', 2.5, { opacity: 0.8 }));
  add({ tool: 'draw_light', layer: 'door', kind: 'pool', cx: 148, cy: 420, radius: 110, innerRadius: 4, color: '#e09050', intensity: 0.75, blend: 'add', falloff: 2.4 });
  add(b.flatten());
  // ramp: a steel plate sloping from the shed floor down onto the road
  const ramp = [[96, 421], [200, 419], [338, 448], [186, 476]];
  add(K.castShadow({ points: [[96, 424], [200, 422], [338, 452], [186, 484], [120, 470]], color: '#2b2438', contact: [300, 458], name: 'ramp-cast', budget: b }));
  add(K.metal({ layer: 'ramp', points: ramp, axis: 'v', base: '#6f7d84', streaks: 90, seed: 9, spec: false, budget: b }));
  add(L('ramp-detail'));
  for (let i = 1; i < 9; i++) { const t = i / 9; add(line('ramp-detail', [lerp(ramp[0], ramp[3], t), lerp(ramp[1], ramp[2], t)], '#14161d', 1.2, { opacity: 0.55 })); }
  add(line('ramp-detail', [ramp[0], ramp[1], ramp[2]], '#ffd9a8', 1.6, { opacity: 0.5 }), line('ramp-detail', [ramp[3], ramp[2]], '#ffd9a8', 1.2, { opacity: 0.4 }));
  add(b.flatten());
  // Tern on the ramp, cab to the right
  const s = 0.32, tx = 262, fy = 450;
  // a pale mist and sky-reflection patch behind Tern lifts the wall and sea so the dark hull reads as a shape against it
  add(L('tern-back', { blendMode: 'screen' }), { tool: 'draw_gradient', layer: 'tern-back', type: 'radial', cx: tx + 60, cy: fy - 70, r: 190, shape: 'rectangle', x: 40, y: 250, width: 420, height: 220, stops: [{ offset: 0, color: rgba('#f0a35e', 210) }, { offset: 0.5, color: rgba('#c9654a', 90) }, { offset: 1, color: rgba('#c9654a', 0) }], opacity: 0.8 });
  add(K.castShadow({ points: K.shadowHull([[tx - 112, fy - 1], [tx + 108, fy - 1], [tx + 108, fy + 4], [tx - 112, fy + 4]], [-130, 38]), color: '#1c1830', contact: [tx, fy], name: 'tern-cast', budget: b }));
  add(K.occlusion({ points: K.ellipsePts(tx, fy, 100, 6, 30), blur: 4, name: 'tern-occl', budget: b }));
  const bb = place(c, 'tern-side.png', 'tern', 'tern', { cx: tx, floorY: fy, s });
  grade(c, 'tern', bb, { top: '#fff0d8', bot: '#8a8ca8', rimOp: 0.95, rimFrac: 0.45 });
  form(c, 'tern', bb, { s, tx, fy });
  // work lamp: small warm glow on the cab roof
  add(L('tern-fx', { blendMode: 'screen' }), { tool: 'draw_light', layer: 'tern-fx', kind: 'pool', cx: tx + 235 * s, cy: fy - 404 * s, radius: 22, innerRadius: 2, color: '#ffb14a', coreColor: '#fff0c0', intensity: 0.6, blend: 'add', falloff: 2.2 });
  // low sun streak on the road ahead of Tern
  add(b.flatten());
  add(K.shafts({ from: [KP[0], KP[1]], to: [[640, 380], [560, 500]], intensity: 0.16, radius: [60, 80], blur: 10, opacity: 0.5, budget: b }));
  add(K.dust({ area: { x: 200, y: 330, width: 560, height: 190 }, count: 40, budget: b }));
  add(b.flatten());
  add(K.grain({ opacity: 0.14, budget: b }), K.vignette({ opacity: 0.55, w: W, h: H, budget: b }));
  add(notes(b, [
    { t: 'dim', x: 404, y0: 270, y1: 450, label: 'Tern 2.4 m', plate: true },
    { t: 'bar', x: 520, y: 506, ppm: 66.5, m: 2, label: '2 m' },
    { t: 'call', from: [337, 321], to: [270, 190], text: 'work lamp: glass, chrome', plate: true },
    { t: 'call', from: [200, 400], to: [60, 500], text: 'track guard: rusted steel', plate: true },
  ]));
  writeScene(c.S, 'p01');
}

// =====================================================================================================
// p02 (1.2) FS low angle: the keeper stands on Tern beside a washed-out gap in the road
// =====================================================================================================
function p02() {
  const c = ctx(); const { add, L, b } = c;
  const HOR = 361, SUN = [770, 350], VP = [570, HOR], KP = SUN_HI;  // SUN = horizon glow, KP = key at upper right
  skyAndFlats(c, {
    HOR, SUN, glowR: 380, glowInt: 0.8, cloudOp: 0.22, cloudSeed: 5,
    sky: [{ offset: 0, color: mix(mix(C.sk, C.haze, 0.5), C.hzS, 0.1) }, { offset: 0.5, color: mix(mix(C.sk, C.haze, 0.4), C.hzS, 0.3) }, { offset: 0.8, color: mix(C.hzS, C.hz, 0.5) }, { offset: 1, color: mix(C.hz, C.paper, 0.4) }],
    flats: [{ offset: 0, color: mix(C.hz, C.paper, 0.35) }, { offset: 0.06, color: mix(C.hz, C.sand, 0.5) }, { offset: 0.2, color: mix(C.sand, C.sk, 0.45) }, { offset: 0.5, color: mix(C.sandS, C.sk, 0.25) }, { offset: 1, color: mix(C.sandS, C.ink, 0.4) }],
  });
  add(L('sun'), fill('sun', poly(K.circlePts(KP[0], KP[1], 13, 40)), '#ffe8b8'), { tool: 'draw_light', layer: 'sun', kind: 'pool', cx: KP[0], cy: KP[1], radius: 90, innerRadius: 8, color: '#ffd9a0', coreColor: '#fff6e0', intensity: 1, blend: 'add', falloff: 2 });
  add(L('sun-glare', { blendMode: 'screen' }), { tool: 'draw_gradient', layer: 'sun-glare', type: 'radial', cx: SUN[0], cy: SUN[1] - 4, r: 190, shape: 'rectangle', x: 480, y: 120, width: 480, height: 250, stops: [{ offset: 0, color: rgba('#fff4dc', 255) }, { offset: 0.25, color: rgba('#ffd9a0', 200) }, { offset: 0.6, color: rgba('#f0a35e', 70) }, { offset: 1, color: rgba('#f0a35e', 0) }], opacity: 0.9 });
  add({ tool: 'draw_light', layer: 'sun-glare', kind: 'pool', cx: 400, cy: 352, radius: 230, innerRadius: 10, color: '#ffc27a', coreColor: '#ffe6bc', intensity: 0.85, blend: 'add', falloff: 2 });
  // stratus bars
  add(L('cbar'));
  { const R = rnd(21);
    for (const [x0, x1, y, th] of [[560, 940, 120, 6], [380, 760, 92, 5], [610, 930, 262, 4], [20, 300, 80, 4], [20, 260, 285, 3]]) {
      const n = Math.round((x1 - x0) / 16);
      for (let i = 0; i < n; i++) { const t = i / (n - 1), env = Math.sin(Math.PI * t) ** 0.7, cx = x0 + (x1 - x0) * t + (R() - 0.5) * 8;
        add(fill('cbar', ellipse(cx, y + (R() - 0.5) * th * 0.7, 14 + R() * 22, th * (0.5 + R() * 0.8) * (0.4 + env)), mix(C.skS, C.ink, 0.25), { opacity: 0.7 * (0.5 + 0.5 * env) })); }
    } }
  add(blur('cbar', 3));
  add(L('cbar-lit', { blendMode: 'screen' }), line('cbar-lit', [[660, 127], [780, 128], [920, 125]], '#ffb36a', 2, { opacity: 0.5, smooth: true }), line('cbar-lit', [[480, 98], [620, 99], [740, 97]], '#ffb36a', 2, { opacity: 0.4, smooth: true }), line('cbar-lit', [[640, 267], [790, 268], [900, 266]], '#ffb36a', 1.6, { opacity: 0.5, smooth: true }));
  add(blur('cbar-lit', 2));
  glitter(c, { SUN, HOR, n: 70, depth: 90, seed: 9 });
  refinery(c, { x0: 800, x1: 960, baseY: HOR + 1, scale: 0.6, color: mix(C.haze, C.hzS, 0.35), name: 'ref-far', seed: 11 });
  mistBand(c, { name: 'ref-mist', y: HOR - 30, h: 50, color: '#f3c296', opacity: 0.5, seed: 22 });
  // causeway running away, far beacon tower on its islet at the vanishing point
  add(K.plane({ name: 'islet', points: [[505, HOR + 4], [520, HOR - 1], [560, HOR - 2], [610, HOR - 1], [640, HOR + 4]], top: mix(C.ink, C.sk, 0.3), bottom: mix(C.ink, C.sk, 0.2), blur: 0.5, budget: b }));
  beaconTower(c, { x: 560, baseY: HOR - 1, h: 62, w: 13, SUN: KP });
  const L0 = [-420, H + 6], R0 = [1480, H + 6];
  const road = [L0, R0, [VP[0] + 6, HOR + 1], [VP[0] - 6, HOR + 1]];
  add(L('road'), K.vGradient({ layer: 'road', y0: HOR, y1: H, points: road, stops: [{ offset: 0, color: mix(C.hz, C.sand, 0.5) }, { offset: 0.1, color: mix(C.sandS, C.sk, 0.35) }, { offset: 0.5, color: mix(C.sandS, C.ink, 0.35) }, { offset: 1, color: mix(C.sandS, C.ink, 0.5) }] }));
  add(L('road-wet', { blendMode: 'screen', clipToBelow: true, opacity: 0.8 }), K.vGradient({ layer: 'road-wet', y0: HOR, y1: H, points: road, stops: [{ offset: 0, color: rgba('#ffd2a0', 230) }, { offset: 0.35, color: rgba('#e0a080', 70) }, { offset: 1, color: rgba('#6a7090', 0) }] }));
  add(K.paintTexture({ layer: 'road-tex', region: road, strokes: 60, seed: 12, sizes: [5, 11], angle: -0.3, wobble: 0.2, len: [60, 160], budget: b }));
  // road edge lines and cracks
  add(L('road-detail'));
  const edgeAt = (e, y) => lerp(e, VP, (H + 6 - y) / (H + 6 - HOR));
  add(line('road-detail', [[VP[0] - 6, HOR + 1], L0], '#d9b48c', 1.8, { opacity: 0.35 }), line('road-detail', [[VP[0] + 6, HOR + 1], R0], '#d9b48c', 1.8, { opacity: 0.35 }));
  { const R = rnd(41);
    for (let i = 0; i < 10; i++) { const y = 430 + R() * 100, x = 150 + R() * 700, ln = 30 + R() * 50;
      add(line('road-detail', [[x, y], [x + ln * 0.5, y + 3 * R()], [x + ln, y - 2 + 4 * R()]], '#0e1016', 1.2, { opacity: 0.5 })); } }
  // wet puddles on the road reflect the dusk sky
  add(L('puddles'));
  for (const [cx, cy, rx, ry] of [[640, 488, 130, 9], [800, 520, 100, 8], [520, 530, 70, 6], [880, 455, 60, 4], [60, 520, 60, 6]]) {
    add({ tool: 'draw_gradient', layer: 'puddles', type: 'linear', x0: cx, y0: cy - ry, x1: cx, y1: cy + ry, shape: 'ellipse', cx, cy, rx, ry, stops: [{ offset: 0, color: '#f2bc92' }, { offset: 1, color: '#7a6a90' }] });
    add(line('puddles', [[cx - rx * 0.7, cy - ry * 0.4], [cx + rx * 0.5, cy - ry * 0.4]], '#fff0d0', 1.4, { opacity: 0.5 }));
  }
  // the washed-out gap: dark trench with water, broken lips and rebar
  const gy0 = 403, gy1 = 430;
  const gL = (y) => edgeAt(L0, y)[0], gR = (y) => edgeAt(R0, y)[0];
  const lip = (y, seed, jag) => { const R = rnd(seed), pts = []; for (let x = gL(y) + 2; x < gR(y) - 2; x += 14) pts.push([x, y + (R() - 0.5) * jag]); return pts; };
  const farLip = lip(gy0, 51, 4), nearLip = lip(gy1, 52, 7);
  const gap = [...farLip, ...nearLip.slice().reverse()];
  add(L('gap'), K.vGradient({ layer: 'gap', y0: gy0, y1: gy1 + 4, points: gap, stops: [{ offset: 0, color: '#ffc896' }, { offset: 0.3, color: '#d89a84' }, { offset: 0.55, color: '#2a2e40' }, { offset: 1, color: '#07080d' }] }));
  add(line('gap', farLip, '#d8b090', 1.8, { opacity: 0.6 }));
  add(line('gap', nearLip, '#0a0b10', 3, { opacity: 0.9 }));
  { const R = rnd(53); // lit chunks of broken asphalt at the near lip and rebar curling out
    for (let i = 0; i < 9; i++) { const x = gL(gy1) + 40 + R() * (gR(gy1) - gL(gy1) - 80), w = 8 + R() * 16;
      add(fill('gap', poly([[x, gy1 + 1], [x + w * 0.4, gy1 - 3 - R() * 4], [x + w, gy1 + 1]]), '#2a2e3c', { opacity: 0.9 })); }
    for (let i = 0; i < 6; i++) { const x = gL(gy1) + 60 + R() * (gR(gy1) - gL(gy1) - 120), h = 6 + R() * 12;
      add(line('gap', [[x, gy1], [x + 2, gy1 - h * 0.6], [x + 6 + R() * 5, gy1 - h]], mix(C.rust, C.rustS, 0.4), 1.4, { opacity: 0.9, smooth: true })); } }
  add(b.flatten());
  // Tern from behind (facing away toward the gap) with the keeper on its cargo deck, both nearly backlit by the low sun
  const s = 0.62, tx = 285, fy = 506;
  add(K.castShadow({ points: K.shadowHull([[tx - 170, fy - 4], [tx + 170, fy - 4], [tx + 170, fy + 2], [tx - 170, fy + 2]], [-150, 36]), color: '#0e0c1c', contact: [tx, fy - 2], name: 'tern-cast', budget: b }));
  add(K.occlusion({ points: K.ellipsePts(tx, fy, 175, 7, 30), blur: 5, name: 'tern-occl', budget: b }));
  const bb = place(c, 'tern-back.png', 'tern', 'tern', { cx: tx, floorY: fy, s });
  grade(c, 'tern', bb, { top: '#d8b8a2', bot: '#4a4e74', rimOp: 0.6, rimFrac: 0.2 });
  const deckY = fy - (612 - 290) * s, kx = tx + (410 - 500) * s;
  add(K.occlusion({ points: K.ellipsePts(kx, deckY, 34, 4, 20), blur: 3, name: 'keeper-occl', budget: b }));
  add(K.castShadow({ points: K.shadowHull([[kx - 16, deckY - 1], [kx + 16, deckY - 1], [kx + 16, deckY + 3], [kx - 16, deckY + 3]], [-70, 7]), color: '#0e0c1c', contact: [kx, deckY], name: 'keeper-cast', budget: b }));
  const ks = 0.412, kb = place(c, 'keeper-back.png', 'keeper', 'keeper', { cx: kx, floorY: deckY + 1, s: ks });
  grade(c, 'keeper', kb, { top: '#e8c0a0', bot: '#555a80', rimOp: 0.75, rimFrac: 0.3 });
  add(b.flatten());
  add(K.shafts({ from: [KP[0], KP[1]], to: [[520, 400], [380, 330], [700, 470]], intensity: 0.2, radius: [80, 100, 70], blur: 10, opacity: 0.55, budget: b }));
  add(K.dust({ area: { x: 300, y: 300, width: 600, height: 200 }, count: 36, budget: b }));
  add(b.flatten());
  add(K.grain({ opacity: 0.14, budget: b }), K.vignette({ opacity: 0.55, w: W, h: H, budget: b }));
  add(notes(b, [
    { t: 'dim', x: 150, y0: 72, y1: 305, label: '1.75 m', side: 'l' },
    { t: 'dim', x: 460, y0: 160, y1: 502, label: 'Tern 2.4 m', ly: 200 },
    { t: 'bar', x: 520, y: 462, ppm: 133, m: 2, label: '2 m' },
    { t: 'call', from: [330, 350], to: [470, 300], text: 'deck: rusted painted steel', plate: true },
  ]));
  writeScene(c.S, 'p02');
}

// =====================================================================================================
// p03 (1.3) MS eye: the keeper at the pump house power panel, head lamp on
// LIGHT: key = the keeper's gold head lamp (local, from the right), fill = cold dusk blue ambient, bounce = rust floor.
// =====================================================================================================
function p03() {
  const c = ctx(); const { add, L, b } = c;
  const FY = 392;                    // wall / floor junction
  const KX = 575, KFY = 486, KS = 0.66;
  const LAMP = [KX - 0.66 * 55, KFY - (661 - 115) * KS];   // head lamp position
  const aim = [262, 232];            // panel face, the beam target
  const wallTop = mix(C.skS, C.sandS, 0.35), wallMid = mix(C.skS, C.sandS, 0.5), wallLow = mix(C.skS, C.ink, 0.4);
  // back wall + ceiling in one gradient so the top band and the far band stay close in value
  const wall = rectPts(0, 0, W, FY);
  add(L('wall'), K.vGradient({ layer: 'wall', y0: 0, y1: FY, points: wall, stops: [{ offset: 0, color: mix(wallTop, C.ink, 0.15) }, { offset: 0.3, color: wallMid }, { offset: 0.7, color: mix(wallMid, wallLow, 0.4) }, { offset: 1, color: wallLow }] }));
  add(K.paintTexture({ layer: 'wall-tex', region: wall, strokes: 90, seed: 3, sizes: [10, 22], angle: 1.45, wobble: 0.15, len: [60, 200], opacity: 0.5, budget: b }));
  add(L('wall-rust', { opacity: 0.4, clipToBelow: true }), { tool: 'draw_texture', layer: 'wall-rust', kind: 'clouds', scale: 60, octaves: 4, threshold: 0.62, contrast: 2.2, color: mix(C.rustS, C.sandS, 0.5), opacity: 1, seed: 8, shape: 'rectangle', x: 0, y: 200, width: W, height: 192 });
  // ribs, panel seams and rivets
  add(L('wall-detail'));
  for (const x of [0, 190, 380, 570, 760, 950]) { add(line('wall-detail', [[x, 0], [x, FY]], '#0d1119', 5, { opacity: 0.4 }), line('wall-detail', [[x + 3, 0], [x + 3, FY]], '#7f8fa4', 1.4, { opacity: 0.2 })); }
  for (const y of [48, 118]) add(line('wall-detail', [[0, y], [W, y]], '#0d1119', 2.5, { opacity: 0.5 }));
  { const R = rnd(61); for (let i = 0; i < 70; i++) { const x = [3, 193, 383, 573, 763][Math.floor(R() * 5)] + (R() > 0.5 ? 9 : -9), y = 12 + R() * 370; add(fill('wall-detail', poly(K.circlePts(x, y, 1.6, 8)), '#9aa6b4', { opacity: 0.45 })); } }
  // pipes along the wall
  add(K.metal({ layer: 'pipe1', points: K.roundedBoxPts(0, 90, W, 15, 7), axis: 'v', base: '#7d8794', streaks: 120, seed: 4, budget: b }));
  add(K.metal({ layer: 'pipe2', points: K.roundedBoxPts(0, 316, W, 11, 5), axis: 'v', base: '#6f7a86', streaks: 100, seed: 6, budget: b }));
  add(L('pipe-detail'));
  for (const x of [60, 250, 440, 640, 820]) { add(fill('pipe-detail', poly(K.roundedBoxPts(x - 3, 84, 8, 27, 2)), '#1c222c'), fill('pipe-detail', poly(K.roundedBoxPts(x - 3, 311, 8, 21, 2)), '#1c222c')); }
  // floor: wet concrete, dark and warm with a rust bounce
  const floor = rectPts(0, FY, W, H - FY);
  add(L('floor'), K.vGradient({ layer: 'floor', y0: FY, y1: H, points: floor, stops: [{ offset: 0, color: mix(C.skS, C.ink, 0.5) }, { offset: 0.25, color: mix(mix(C.rustS, C.skS, 0.55), C.ink, 0.78) }, { offset: 1, color: mix(mix(C.rustS, C.skS, 0.55), C.ink, 0.94) }] }));
  add(L('floor-lines'));
  for (let i = 0; i < 7; i++) { const x = -420 + i * 230; add(line('floor-lines', [[480 + (x - 480) * 0.18, FY], [x + 80, H]], '#07080d', 2, { opacity: 0.6 })); }
  for (const y of [FY + 14, FY + 38, FY + 76, FY + 126]) add(line('floor-lines', [[0, y], [W, y]], '#07080d', 1.6, { opacity: 0.5 }), line('floor-lines', [[0, y + 2.5], [W, y + 2.5]], '#a88a78', 1, { opacity: 0.28 }));
  add(L('floor-wet', { blendMode: 'screen', clipToBelow: true }), K.vGradient({ layer: 'floor-wet', y0: FY, y1: H, points: floor, stops: [{ offset: 0, color: rgba('#7f93b0', 90) }, { offset: 1, color: rgba('#3a4a66', 0) }], opacity: 0.8 }));
  // wet puddles: dark water with hard bright reflections of the lamp and the panel lights
  add(L('floor-puddles'));
  for (const [cx, cy, rx, ry, hot] of [[290, 464, 185, 24, 1], [140, 512, 130, 16, 0.5], [470, 524, 170, 16, 0.6], [840, 474, 140, 15, 0.3], [710, 524, 90, 10, 0.4], [610, 440, 60, 7, 0.5]]) {
    // dark water that mirrors the wall: slightly lighter than the floor, with a hard bright rim on its far edge
    add({ tool: 'draw_gradient', layer: 'floor-puddles', type: 'linear', x0: cx, y0: cy - ry, x1: cx, y1: cy + ry, shape: 'ellipse', cx, cy, rx, ry, stops: [{ offset: 0, color: mix('#b8947c', '#ffe0a8', hot * 0.8) }, { offset: 0.45, color: mix('#5a4448', '#c88a60', hot * 0.6) }, { offset: 1, color: '#100c14' }] });
    add(line('floor-puddles', [[cx - rx * 0.8, cy - ry * 0.7], [cx - rx * 0.3, cy - ry * 0.95], [cx + rx * 0.5, cy - ry * 0.9]], '#fff0d8', 1.4, { opacity: 0.4 + 0.3 * hot, smooth: true }));
  }
  // warm reflections of the panel lights and head lamp: vertical smears in the nearest puddle
  { const R = rnd(71); for (let i = 0; i < 16; i++) { const x = 205 + R() * 110, y0 = 448 + R() * 6, ln = 12 + R() * 22; add(line('floor-puddles', [[x, y0], [x + R() * 3, y0 + ln]], R() > 0.4 ? '#ffd090' : '#bff3f2', 2 + R() * 3, { opacity: 0.35 + R() * 0.45 })); } }
  add(b.flatten());
  // power panel on the wall (lit by the head lamp)
  const CB = { x: 168, baseY: FY, w: 172, h: 252, d: [20, -6] }, CF = K.extrudedBox(CB);
  add(K.castShadow({ points: [[168, FY], [362, FY - 6], [330, FY + 40], [120, FY + 44]], color: '#14121c', contact: [260, FY], name: 'cab-cast', budget: b }));
  add(K.litBox({ layer: 'cab', box: CB, light: LAMP, base: mix(C.sigS, C.sig, 0.35), key: '#ffd088', fill: '#37486a', streaks: 90, seed: 5, bevelW: 2, budget: b }));
  const inner = [[180, 154], [330, 154], [330, 380], [180, 380]];
  add(L('cab-in'), K.vGradient({ layer: 'cab-in', y0: 154, y1: 380, points: inner, stops: [{ offset: 0, color: '#34484a' }, { offset: 0.6, color: '#243236' }, { offset: 1, color: '#10171a' }] }));
  add(line('cab-in', [[180, 154], [330, 154]], '#0a0e12', 5, { opacity: 0.9 }), line('cab-in', [[180, 154], [180, 380]], '#0a0e12', 4, { opacity: 0.9 }));
  add(line('cab-in', [[330, 154], [330, 380]], '#9ab4b0', 1.4, { opacity: 0.45 }));
  // dials
  for (const [cx, cy] of [[214, 196], [255, 196], [296, 196]]) {
    add(...K.litForm({ layer: 'cab-in', points: K.circlePts(cx, cy, 19, 40), light: LAMP, base: '#7a6a52', key: '#ffd088', fill: '#37486a', create: false, mode: 'radial' }));
    add(fill('cab-in', poly(K.circlePts(cx, cy, 14.5, 36)), '#c9bea4'), line('cab-in', [[cx, cy], [cx + 9 * Math.cos(cx), cy - 9 * Math.abs(Math.sin(cx))]], '#2a2320', 1.6));
    for (let a = -140; a <= -40; a += 20) add(line('cab-in', [[cx + 11 * Math.cos(a * Math.PI / 180), cy + 11 * Math.sin(a * Math.PI / 180)], [cx + 14 * Math.cos(a * Math.PI / 180), cy + 14 * Math.sin(a * Math.PI / 180)]], '#2a2320', 1));
  }
  // switch row, indicator lights, breaker bank, hazard strip
  for (let i = 0; i < 7; i++) { const x = 194 + i * 19; add(fill('cab-in', poly(K.roundedBoxPts(x - 5, 250, 10, 26, 2)), '#12171c'), fill('cab-in', poly(K.roundedBoxPts(x - 2, 252 + (i % 3 === 0 ? 14 : 2), 4, 9, 1.5)), i % 3 === 0 ? '#8a9aa0' : '#c9d4d6')); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const x = 190 + i * 17.5, y = 292 + r * 32; add(fill('cab-in', poly(K.roundedBoxPts(x, y, 13, 26, 2)), r ? '#2a3234' : '#313a3d'), fill('cab-in', poly(K.roundedBoxPts(x + 3, y + (i % 2 ? 5 : 14), 7, 6, 1)), '#aab6b6'), line('cab-in', [[x + 1, y + 1], [x + 12, y + 1]], '#6f8286', 1, { opacity: 0.6 })); }
  for (let x = 182; x < 326; x += 16) add(fill('cab-in', poly([[x, 366], [x + 8, 366], [x + 14, 379], [x + 6, 379]]), C.gold));
  add(line('cab-in', [[180, 365], [330, 365]], '#0a0e12', 1.6, { opacity: 0.8 }));
  add(L('cab-lights', { blendMode: 'screen' }));
  for (let i = 0; i < 7; i++) { const x = 194 + i * 19, col = [C.gold, C.lamp, C.gold, '#e0603a', C.lamp, C.gold, C.lamp][i]; add({ tool: 'draw_light', layer: 'cab-lights', kind: 'pool', cx: x, cy: 240, radius: 13, innerRadius: 1.5, color: col, coreColor: '#ffffff', intensity: 0.85, blend: 'add', falloff: 2.2 }); }
  // the open door, swung left and lit on its inside face
  const door = [[170, 150], [112, 170], [112, 380], [170, 394]];
  add(L('door'), K.hGradient({ layer: 'door', x0: 170, x1: 112, y: 270, points: door, stops: [{ offset: 0, color: mix(C.sig, '#ffd9a0', 0.35) }, { offset: 0.5, color: mix(C.sigS, C.sig, 0.5) }, { offset: 1, color: mix(C.sigS, C.ink, 0.45) }] }));
  add(line('door', [[170, 150], [112, 170], [112, 380], [170, 394]], '#0d1316', 2.4, { opacity: 0.9 }), line('door', [[170, 150], [170, 394]], '#cfe4de', 1.4, { opacity: 0.5 }));
  add(fill('door', poly([[158, 176], [126, 187], [126, 215], [158, 206]]), '#d8cdb0', { opacity: 0.85 }));
  for (let i = 0; i < 4; i++) add(line('door', [[156, 184 + i * 6.5], [128, 194 + i * 6.5]], '#3a342c', 1.2, { opacity: 0.75 }));
  add(L('door-grunge', { blendMode: 'multiply', opacity: 0.5, clipToBelow: true }), { tool: 'draw_texture', layer: 'door-grunge', kind: 'clouds', scale: 20, octaves: 4, threshold: 0.55, contrast: 2, color: C.rustS, opacity: 1, seed: 11, shape: 'rectangle', x: 105, y: 150, width: 70, height: 250 });
  // conduit up the wall and a cable across the floor
  add(L('conduit'));
  add(line('conduit', [[330, 154], [330, 0]], '#12171d', 8, { opacity: 0.95 }), line('conduit', [[332, 154], [332, 0]], '#8da0b0', 1.5, { opacity: 0.55 }));
  add(line('conduit', [[250, FY], [300, FY + 70], [420, FY + 110], [600, FY + 125]], '#07080b', 7, { smooth: true, opacity: 0.95 }), line('conduit', [[250, FY - 2], [300, FY + 68], [420, FY + 108], [620, FY + 126], [760, H + 4]], '#5c6672', 1.4, { smooth: true, opacity: 0.45 }));
  add(b.flatten());
  // head lamp light: pool on the panel, beam from the lamp, warm floor spill (all screen/add, no hard edges)
  add(L('lamp-light', { blendMode: 'screen' }),
    { tool: 'draw_light', layer: 'lamp-light', kind: 'pool', cx: aim[0] + 14, cy: aim[1] + 10, radius: 190, innerRadius: 20, color: '#ffb860', coreColor: '#ffe9bc', intensity: 0.9, blend: 'add', falloff: 2.1 },
    { tool: 'draw_light', layer: 'lamp-light', kind: 'beam', x0: LAMP[0] - 8, y0: LAMP[1], x1: aim[0] + 30, y1: aim[1] + 30, radius: 95, coreWidth: 30, color: '#ffc880', intensity: 0.5, blend: 'add', taper: 0.25 },
    { tool: 'draw_light', layer: 'lamp-light', kind: 'pool', cx: 330, cy: FY + 70, radius: 250, innerRadius: 20, color: '#ffa860', coreColor: '#ffd9a0', intensity: 1.0, blend: 'add', falloff: 2.0 },
    { tool: 'draw_light', layer: 'lamp-light', kind: 'pool', cx: 560, cy: FY + 100, radius: 170, innerRadius: 10, color: '#ffa860', intensity: 0.7, blend: 'add', falloff: 2.0 });
  add(blur('lamp-light', 3));
  // keeper
  add(K.castShadow({ points: [[KX - 80, KFY - 3], [KX + 70, KFY - 3], [KX + 30, KFY + 22], [KX - 150, KFY + 30]], color: '#14121c', contact: [KX - 5, KFY], name: 'keeper-cast', budget: b }));
  add(K.occlusion({ points: K.ellipsePts(KX - 6, KFY, 52, 6, 24), blur: 4, name: 'keeper-occl', budget: b }));
  const kb = place(c, 'keeper-side.png', 'keeper', 'keeper', { cx: KX, floorY: KFY, s: KS });
  grade(c, 'keeper', kb, { top: '#ffd8a8', bot: '#6a6a88', rim: '#ffd9a8', rimOp: 0.5, rimSide: 'left', rimFrac: 0.3 });
  add(L('lamp-glow', { blendMode: 'screen' }), { tool: 'draw_light', layer: 'lamp-glow', kind: 'pool', cx: LAMP[0] - 4, cy: LAMP[1] + 2, radius: 34, innerRadius: 3, color: '#ffc070', coreColor: '#fff4d8', intensity: 0.9, blend: 'add', falloff: 2.2 });
  add(b.flatten());
  add(K.dust({ area: { x: 220, y: 90, width: 400, height: 330 }, count: 55, size: [1.2, 3], budget: b }));
  add(b.flatten());
  add(K.grain({ opacity: 0.14, budget: b }), K.vignette({ opacity: 0.6, w: W, h: H, budget: b }));
  add(notes(b, [
    { t: 'dim', x: 660, y0: 108, y1: 487, label: 'Keeper 1.75 m' },
    { t: 'hdim', x0: 112, x1: 358, y: 128, label: '1.1 m' },
    { t: 'call', from: [560, 250], to: [690, 200], text: 'waxed oilskin coat' },
    { t: 'call', from: [128, 300], to: [40, 420], text: 'enclosure: painted steel, rusted' },
  ]));
  writeScene(c.S, 'p03');
}

// =====================================================================================================
// p04 (2.1) WS high angle: Tern crosses a wide tidal flat toward a lit beacon (haze mood)
// LIGHT: pale haze dusk, the lit beacon (gold) is the key and sits far ahead, so Tern is backlit; the flats are wet
// and mirror the haze. Shadows fall toward the camera.
// =====================================================================================================
function p04() {
  const c = ctx(); const { add, L, b } = c;
  const HOR = 172, VP = [655, HOR + 1], BEACON = [655, 100];
  const hazeTop = mix(C.haze, C.sk, 0.28);
  skyAndFlats(c, {
    HOR, SUN: [655, 150], glowR: 300, glowInt: 0.45, cloudOp: 0.16, cloudSeed: 9, sheen: 0.25, litCloud: false,
    sky: [{ offset: 0, color: hazeTop }, { offset: 0.6, color: mix(C.haze, C.paper, 0.2) }, { offset: 1, color: mix(C.haze, C.paper, 0.5) }],
    flats: [{ offset: 0, color: mix(C.haze, C.paper, 0.45) }, { offset: 0.1, color: mix(C.haze, C.sand, 0.3) }, { offset: 0.3, color: mix(C.sand, C.haze, 0.2) }, { offset: 0.55, color: mix(C.sand, C.sandS, 0.6) }, { offset: 0.8, color: mix(C.sandS, C.ink, 0.55) }, { offset: 1, color: mix(C.sandS, C.ink, 0.78) }],
  });
  // tidal flats: sand ripples (dark, horizontal) and shallow channels that mirror the haze
  add(L('ripples'));
  { const R = rnd(81);
    for (let i = 0; i < 90; i++) { const y = HOR + 24 + Math.pow(R(), 0.75) * (H - HOR - 24), t = (y - HOR) / (H - HOR), x = R() * W, ln = (30 + R() * 90) * (0.4 + t * 1.2);
      add(line('ripples', [[x, y], [x + ln, y + (R() - 0.5) * 2]], mix(C.sandS, C.ink, 0.6), 0.8 + t * 2.4, { opacity: 0.25 + 0.25 * t }), line('ripples', [[x + 2, y - 1.4 - t * 1.4], [x + ln * 0.8, y - 1.4 - t * 1.4]], mix(C.haze, C.sand, 0.4), 0.6 + t * 1.2, { opacity: 0.25 })); } }
  add(blur('ripples', 0.5));
  // shallow pools that mirror the pale sky: wide and flat, a dark bank line along each near edge
  add(L('channels'));
  { const R = rnd(83);
    for (const [cx, cy, rx] of [[140, 214, 70], [330, 232, 90], [860, 220, 80], [800, 252, 110], [90, 290, 130], [270, 330, 170], [880, 340, 150], [770, 410, 190], [110, 440, 200], [420, 505, 140], [900, 505, 150], [560, 238, 38]]) {
      const ry = rx * (0.1 + 0.05 * ((cy - HOR) / (H - HOR))), pts = K.ellipsePts(cx, cy, rx, ry, 36).map(([x, y]) => [x + (R() - 0.5) * rx * 0.12, y + (R() - 0.5) * ry * 0.35]);
      add({ tool: 'draw_gradient', layer: 'channels', type: 'linear', x0: 0, y0: cy - ry, x1: 0, y1: cy + ry, shape: 'polygon', smooth: true, points: pts, stops: [{ offset: 0, color: '#eadcc8' }, { offset: 0.6, color: '#bfb3ac' }, { offset: 1, color: '#6d6a7c' }] });
      add(line('channels', pts.filter(([x, y]) => y > cy), mix(C.sandS, C.ink, 0.6), 1.8 + (cy - HOR) / 140, { opacity: 0.55, smooth: true }));
      add(line('channels', [[cx - rx * 0.7, cy - ry * 0.45], [cx + rx * 0.3, cy - ry * 0.55]], '#fff4e0', 1.2, { opacity: 0.5, smooth: true })); } }
  add(blur('channels', 0.6));
  refinery(c, { x0: 70, x1: 400, baseY: HOR + 2, scale: 0.75, color: mix(C.haze, C.sand, 0.22), name: 'ref-far', seed: 13, blurPx: 2.2 });
  mistBand(c, { name: 'ref-mist', y: HOR - 36, h: 60, color: '#e6d8c8', opacity: 0.6, seed: 23 });
  // islet and the lit beacon at the vanishing point
  add(K.plane({ name: 'islet', points: [[560, HOR + 7], [590, HOR + 1], [625, HOR - 2], [660, HOR - 1], [700, HOR - 2], [735, HOR + 3], [760, HOR + 7]], top: mix(C.sandS, C.haze, 0.35), bottom: mix(C.sandS, C.haze, 0.2), blur: 1.4, budget: b }));
  beaconTower(c, { x: 647, baseY: HOR - 2, h: 70, w: 15, SUN: [900, 60], lit: true });
  add(L('beacon-glow', { blendMode: 'screen' }),
    { tool: 'draw_light', layer: 'beacon-glow', kind: 'pool', cx: BEACON[0] + 7, cy: HOR - 76, radius: 120, innerRadius: 4, color: '#ffb14a', coreColor: '#fff2cc', intensity: 1, blend: 'add', falloff: 2.2 },
    { tool: 'draw_light', layer: 'beacon-glow', kind: 'pool', cx: BEACON[0] + 7, cy: HOR - 76, radius: 22, innerRadius: 2, color: '#fff6dc', coreColor: '#ffffff', intensity: 1, blend: 'add', falloff: 2 });
  // the lit road: wet causeway, gold where the beacon light lands
  const hw = 0.3, cxAt = (y) => VP[0] - 360 * (y - HOR) / (H - HOR);
  const road = [[cxAt(H + 6) - hw * (H + 6 - HOR), H + 6], [cxAt(H + 6) + hw * (H + 6 - HOR), H + 6], [VP[0] + 3, HOR + 1], [VP[0] - 3, HOR + 1]];
  add(L('road'), K.vGradient({ layer: 'road', y0: HOR, y1: H, points: road, stops: [{ offset: 0, color: mix(C.haze, C.paper, 0.45) }, { offset: 0.3, color: mix(C.haze, C.sand, 0.2) }, { offset: 0.65, color: mix(C.haze, C.sand, 0.45) }, { offset: 1, color: mix(C.sand, C.haze, 0.25) }] }));
  add(L('road-gold', { blendMode: 'screen', clipToBelow: true, opacity: 0.85 }), K.vGradient({ layer: 'road-gold', y0: HOR, y1: H, points: road, stops: [{ offset: 0, color: rgba('#ffd9a0', 255) }, { offset: 0.35, color: rgba('#ffb14a', 130) }, { offset: 1, color: rgba('#c9654a', 0) }] }));
  add(K.paintTexture({ layer: 'road-tex', region: road, strokes: 45, seed: 14, sizes: [4, 9], angle: -1.0, wobble: 0.2, len: [30, 90], budget: b }));
  add(L('road-detail'));
  add(line('road-detail', [[VP[0] - 3, HOR + 1], [road[0][0], H + 6]], '#0e1016', 2.2, { opacity: 0.6 }), line('road-detail', [[VP[0] + 3, HOR + 1], [road[1][0], H + 6]], '#0e1016', 2.2, { opacity: 0.6 }));
  add(line('road-detail', [[VP[0] - 3, HOR + 1], [road[0][0] + 2, H + 6]], '#ffe0b0', 1, { opacity: 0.4 }));
  for (let i = 0; i < 12; i++) { const t = 0.03 + Math.pow(i / 12, 1.5) * 0.95, y = HOR + (H - HOR) * t, x = cxAt(y), ln = 3 + 26 * t; add(line('road-detail', [[x - 1, y], [x + 1 - ln * 0.35, y + ln]], '#e8d4b4', 0.8 + 2 * t, { opacity: 0.45 })); }
  add(b.flatten());
  // Tern on the road, heading for the beacon (backlit, long shadow toward camera)
  const s = 0.17, tx = cxAt(402), fy = 414;
  add(K.castShadow({ points: [[tx - 62, fy - 2], [tx + 50, fy - 2], [tx + 12, fy + 24], [tx - 96, fy + 26]], color: '#2b2438', contact: [tx, fy], name: 'tern-cast', budget: b }));
  add(K.occlusion({ points: K.ellipsePts(tx, fy, 60, 4, 24), blur: 2, name: 'tern-occl', budget: b }));
  const bb = place(c, 'tern-side.png', 'tern', 'tern', { cx: tx, floorY: fy, s });
  grade(c, 'tern', bb, { top: '#d8bca0', bot: '#555a7c', rimOp: 0.7, rimFrac: 0.3 });
  form(c, 'tern', bb, { s, tx, fy, keyOp: 0.5 });
  // high angle: a lit top face on the cargo box and cab roof, and the work lamp reaching ahead
  const k = (px, py) => [tx + (px - 500) * s, fy + (py - 612) * s];
  add(L('tern-top'),
    fill('tern-top', poly([k(165, 288), k(580, 288), [k(580, 288)[0] + 7, k(580, 288)[1] - 9], [k(165, 288)[0] + 7, k(165, 288)[1] - 9]]), '#b4c2c0'),
    fill('tern-top', poly([k(580, 240), k(742, 240), [k(742, 240)[0] + 6, k(742, 240)[1] - 8], [k(580, 240)[0] + 6, k(580, 240)[1] - 8]]), '#c4d0cc'));
  add(L('tern-fx', { blendMode: 'screen' }), { tool: 'draw_light', layer: 'tern-fx', kind: 'pool', cx: k(735, 208)[0] + 4, cy: k(735, 208)[1], radius: 18, innerRadius: 2, color: '#ffb14a', coreColor: '#fff0c0', intensity: 0.8, blend: 'add', falloff: 2.2 });
  // wake: darker wet tracks behind Tern
  add(L('wake', { blendMode: 'multiply' }), line('wake', [[tx - 50, fy + 6], [cxAt(fy + 50) - 12, fy + 50], [cxAt(fy + 110) - 20, fy + 110]], '#28222c', 3, { opacity: 0.5, smooth: true }), line('wake', [[tx - 46, fy + 2], [cxAt(fy + 50) - 4, fy + 48], [cxAt(fy + 110) - 6, fy + 108]], '#28222c', 3, { opacity: 0.4, smooth: true }));
  add(b.flatten());
  // beacon shaft down the road toward Tern, glitter on the wet flats, dust
  add(K.shafts({ from: [BEACON[0] + 7, HOR - 74], to: [[500, 420], [300, 540], [760, 470]], color: '#ffd49c', intensity: 0.26, radius: [60, 90, 60], blur: 10, opacity: 0.55, budget: b }));
  glitter(c, { SUN: [655, HOR], HOR: HOR + 6, n: 230, depth: 330, seed: 17, strength: 1.9 });
  add(K.dust({ area: { x: 300, y: 200, width: 500, height: 300 }, count: 30, budget: b }));
  add(b.flatten());
  add(K.grain({ opacity: 0.14, budget: b }), K.vignette({ opacity: 0.55, w: W, h: H, budget: b }));
  add(notes(b, [
    { t: 'dim', x: 508, y0: 328, y1: 414, label: 'Tern 2.4 m', plate: true },
    { t: 'call', from: [655, 130], to: [640, 50], text: 'beacon tower: lens lit', align: 'right', plate: true, plateOp: 0.2 },
  ]));
  writeScene(c.S, 'p04');
}

const which = process.argv[2];
const ALL = { p01, p02, p03, p04 };
for (const [k, f] of Object.entries(ALL)) if (!which || which === k) f();
