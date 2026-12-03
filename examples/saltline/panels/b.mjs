// Saltline storyboard panels p05..p08 (boards 2.2, 2.3, 2.4, 3.1). Realism track, 960x540, kit-real helpers.
// Run: node b.mjs   then: node ../../../scripts/forge.mjs run pNN.scene.json --force
//
// Light for all four: the concept key is a low dusk sun at top-right (warm gold), cool dusk-sky fill, and the
// Dredger's cold white-cyan lamp as the threat light. Palette: concept colours and mixes of them only.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { poly, fill, stroke } from '../../../scripts/lib/kit.mjs';
import * as K from '../../../scripts/lib/kit-real.mjs';
import { notes } from './notes.mjs';
import { SHADOW_DIR, SUN_HI } from './light.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const PAL = JSON.parse(readFileSync(join(here, '..', 'concept.json'), 'utf8')).palette;
const W = 960, H = 540;
const { mix } = K;
const C = { hz: PAL.dusk_horizon, hzS: PAL.dusk_horizon_shade, sk: PAL.dusk_sky, skS: PAL.dusk_sky_shade, sand: PAL.sand, sandS: PAL.sand_shade,
  rust: PAL.rust, rustS: PAL.rust_shade, sig: PAL.signal, sigS: PAL.signal_shade, rub: PAL.rubber, oil: PAL.oilskin, oilS: PAL.oilskin_shade,
  gold: PAL.gold, lamp: PAL.dredger_lamp, haze: PAL.haze, ink: PAL.ink, paper: PAL.paper };
const KEY = mix(C.gold, C.haze, 0.25), FILL = C.skS;
const rgba = (c, a) => { const h = c.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(a); };
const blur = (layer, v) => ({ tool: 'adjust_layer', layer, blur: v });
const rnd = K.rand;
const lerp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
const rectPts = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const FULL = rectPts(0, 0, W, H);
const pool = (layer, cx, cy, radius, color, intensity, o = {}) => ({ tool: 'draw_light', layer, kind: 'pool', cx, cy, radius, innerRadius: o.inner ?? 2, color, coreColor: o.core || color, intensity, blend: o.blend || 'add', falloff: o.falloff ?? 2.2 });
const img = (path, layer, x, y, width, height) => ({ tool: 'load_image', path, layer, x, y, width, height });

const blob = (cx, cy, r, R, n = 9) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, rr = r * (0.55 + R() * 0.7); return [cx + Math.cos(a) * rr * 1.5, cy + Math.sin(a) * rr * 0.6]; });
function kit(name) {
  const b = new K.LayerBudget();
  const S = [];
  const add = (...s) => S.push(...s.flat());
  const L = (n, o) => b.layer(n, o);
  const finish = (bg) => {
    const sc = K.realScene(W, H, { background: bg || C.skS, save: `../out/${name}.png` });
    sc.push(S);
    sc.writeScene(join(here, `${name}.scene.json`));
    console.log(name, 'steps', S.length);
  };
  return { b, S, add, L, finish };
}

// wet flat with streaky reflections: a vertical gradient + horizontal strokes
function wetFlat({ b, add, L }, { y0, y1 = H, top, mid, bot, seed = 3, streaks = 120, streakColor = C.haze, streakOp = 0.3, name = 'flat' }) {
  const pts = rectPts(-5, y0, W + 5, y1);
  add(L(name), K.vGradient({ layer: name, y0, y1, points: pts, stops: [{ offset: 0, color: top }, { offset: 0.25, color: mid }, { offset: 1, color: bot }] }));
  add(K.paintTexture({ layer: name + '-tex', region: pts, strokes: 70, seed, sizes: [3, 8], angle: 0, wobble: 0.02, len: [60, 200], opacity: 0.5, budget: b }));
  add(L(name + '-glint', { blendMode: 'screen' }));
  const R = rnd(seed + 5);
  for (let i = 0; i < streaks; i++) {
    const y = y0 + 4 + Math.pow(R(), 1.6) * (y1 - y0), x = R() * W, len = 14 + R() * 70 * (0.4 + (y - y0) / (y1 - y0));
    add(stroke(name + '-glint', [[x, y], [x + len, y + R() * 1.2]], streakColor, 1 + (y - y0) / 90, { opacity: streakOp * (0.4 + R() * 0.8) }));
  }
}

// =============================================================================================== p05 (2.2, OTS)
// Over the keeper's shoulder. The Dredger sits far across the flat; its cold lamp cone sweeps toward us.
// Value plan: darkest = keeper silhouette (lower left), brightest = the cold lamp cluster and the lit puddles.
function p05() {
  const k = kit('p05'), { b, add, L } = k;
  const HOR = 292, LAMPX = 668, LAMPY = 268;
  add(K.sky({ y1: HOR, budget: b, stops: [{ offset: 0, color: mix(C.skS, C.sk, 0.3) }, { offset: 0.6, color: mix(C.skS, C.sk, 0.5) },
    { offset: 0.86, color: mix(C.sk, C.hzS, 0.35) }, { offset: 1, color: mix(C.hzS, C.hz, 0.75) }], glow: { at: [880, 300], r: 330, intensity: 0.6, color: C.hz, core: mix(C.hz, C.paper, 0.4) } }));
  add(L('clouds'), { tool: 'draw_texture', layer: 'clouds', kind: 'clouds', scale: 130, octaves: 5, threshold: 0.5, contrast: 1.5, color: mix(C.skS, C.hzS, 0.25), opacity: 0.22, seed: 7, shape: 'rectangle', x: 0, y: 0, width: W, height: HOR });
  add(L('cloud-lit', { blendMode: 'screen' }), { tool: 'draw_texture', layer: 'cloud-lit', kind: 'clouds', scale: 90, octaves: 5, threshold: 0.64, contrast: 1.8, color: C.hz, opacity: 0.3, seed: 7, shape: 'rectangle', x: 0, y: 246, width: W, height: HOR - 246 });
  // far haze plane (dim refinery stubs) and sea strip
  add(K.plane({ name: 'far', points: K.ridge({ y: 288, amp: 5, seed: 4, width: W, bottom: HOR + 6, step: 12 }), top: mix(C.hzS, C.sk, 0.45), bottom: mix(C.hz, C.sk, 0.5), blur: 1.5, budget: b }));
  add(K.mist({ name: 'far-mist', y: 270, h: 46, color: mix(C.hz, C.haze, 0.5), opacity: 0.55, w: W, seed: 12, budget: b }));
  wetFlat(k, { y0: HOR, top: mix(C.hz, C.sk, 0.35), mid: mix(C.sk, C.skS, 0.55), bot: mix(C.skS, C.rub, 0.6), seed: 3, streaks: 80, streakColor: mix(C.hz, C.haze, 0.5), streakOp: 0.28 });
  // the cold beam: a cyan cone from the Dredger lamp, falling across the flat toward the lower left of frame
  add(L('cold-pool', { blendMode: 'screen' }));
  add({ tool: 'draw_gradient', layer: 'cold-pool', type: 'radial', cx: 400, cy: 440, r: 280, ...poly([[LAMPX - 20, LAMPY + 12], [700, 300], [900, 420], [760, 540], [20, 540], [120, 400]]), stops: [{ offset: 0, color: rgba(C.lamp, 200) }, { offset: 0.5, color: rgba(mix(C.lamp, C.sk, 0.6), 100) }, { offset: 1, color: rgba(C.sk, 0) }], opacity: 1 });
  add(blur('cold-pool', 6));
  // lit puddles inside the cone (bright, hard) so the flat reads wet
  add(L('puddles', { blendMode: 'screen' }));
  { const R = rnd(21); for (let i = 0; i < 9; i++) { const y = HOR + 14 + Math.pow(R(), 1.5) * 220, x = 160 + R() * 620, w = (20 + R() * 70) * (0.5 + (y - HOR) / 200), h = 1.5 + (y - HOR) / 40;
    add(K.vGradient({ layer: 'puddles', y0: y - h, y1: y + h, points: K.ellipsePts(x, y, w, h, 20), stops: [{ offset: 0, color: mix(C.lamp, C.haze, 0.4) }, { offset: 1, color: mix(C.lamp, C.sk, 0.55) }], opacity: 0.3 })); } }
  // cast ground shadow of the Dredger: long thin shape toward us would be hidden by the beam, so only a contact blot
  add(K.castShadow({ points: K.shadowHull([[LAMPX - 62, HOR + 14], [LAMPX + 52, HOR + 14], [LAMPX + 52, HOR + 20], [LAMPX - 62, HOR + 20]], [SHADOW_DIR[0] * 300, SHADOW_DIR[1] * 130]), color: C.rub, contact: [LAMPX - 8, HOR + 16], name: 'dred-cast', budget: b }));
  add(K.occlusion({ points: K.ellipsePts(LAMPX - 8, HOR + 18, 62, 7, 24), blur: 5, color: C.rub, name: 'dred-occl', budget: b }));
  add(b.flatten());
  // the Dredger, far: the finished front view, graded down into the haze, with the lamp cluster left bright
  add(img('../out/dredger-front.png', 'dredger', LAMPX - 118, 168, 150, 188));
  add(L('dred-grade', { blendMode: 'multiply', clipToBelow: true }), K.vGradient({ layer: 'dred-grade', y0: 170, y1: 358, points: rectPts(500, 160, 800, 360), stops: [{ offset: 0, color: mix(C.skS, C.haze, 0.45) }, { offset: 1, color: mix(C.skS, C.rub, 0.3) }] }));
  add(L('dred-rim', { blendMode: 'screen', clipToBelow: true }), { tool: 'draw_gradient', layer: 'dred-rim', type: 'radial', cx: 790, cy: 250, r: 190, ...poly(rectPts(500, 160, 800, 360)), stops: [{ offset: 0, color: rgba(C.hz, 220) }, { offset: 1, color: rgba(C.hz, 0) }], opacity: 0.45 });
  add(K.mist({ name: 'dred-mist', y: 312, h: 50, color: mix(C.hz, C.haze, 0.45), opacity: 0.55, w: W, seed: 31, budget: b }));
  // lamp glow and the beam shafts (cold)
  add(L('lamp-glow', { blendMode: 'screen' }), pool('lamp-glow', LAMPX + 1, LAMPY + 10, 76, C.lamp, 1.0, { core: C.paper, inner: 6, blend: 'add', falloff: 1.8 }));
  add(K.shafts({ name: 'cold-shafts', from: [LAMPX - 6, LAMPY + 12], to: [[240, 540], [470, 560], [60, 420]], color: C.lamp, intensity: 0.5, radius: [95, 70, 80], opacity: 0.85, blur: 8, budget: b }));
  add(K.dust({ name: 'cold-dust', area: { x: 120, y: 300, width: 560, height: 230 }, count: 70, color: C.lamp, size: [1, 3], opacity: 0.6, budget: b }));
  add(b.flatten());
  // keeper, over the shoulder: hood, shoulder mass, satchel strap, cold rim light from the lamp side (right)
  const hood = [[92, 392], [84, 330], [96, 276], [128, 238], [166, 226], [204, 244], [226, 290], [234, 346], [248, 396]];
  const shoulders = [[-30, 546], [-30, 424], [24, 392], [96, 384], [150, 398], [214, 388], [292, 410], [372, 452], [410, 546]];
  const KL = [LAMPX, LAMPY];
  add(K.litForm({ layer: 'sh', points: shoulders, light: KL, base: mix(C.oilS, C.rub, 0.6), key: C.lamp, fill: C.skS, mode: 'radial', smooth: true, budget: b }));
  add(K.paintTexture({ layer: 'sh-tex', region: shoulders, strokes: 40, seed: 5, sizes: [8, 18], angle: 0.4, len: [60, 140], budget: b }));
  add(K.rimLight({ layer: 'sh-rim', points: shoulders, side: [1, -0.8], color: mix(C.gold, C.paper, 0.45), width: 4, opacity: 0.95, budget: b }));
  add(b.layer('sh-detail'), stroke('sh-detail', [[110, 392], [200, 440], [300, 520]], mix(C.rust, C.rub, 0.5), 11, { opacity: 0.9 }), stroke('sh-detail', [[112, 388], [204, 436], [302, 514]], mix(C.rust, C.lamp, 0.35), 2, { opacity: 0.45 }));
  add(K.litForm({ layer: 'hood', points: hood, light: KL, base: mix(C.oil, C.rub, 0.6), key: C.lamp, fill: C.skS, mode: 'radial', smooth: true, budget: b }));
  add(K.paintTexture({ layer: 'hood-tex', region: hood, strokes: 20, seed: 9, sizes: [6, 12], angle: 1.2, len: [30, 80], budget: b }));
  add(K.rimLight({ layer: 'hood-rim', points: hood, side: [1, -0.8], color: mix(C.gold, C.paper, 0.45), width: 5, opacity: 1, budget: b }));
  add(b.layer('hood-detail'), stroke('hood-detail', [[162, 232], [158, 330], [166, 392]], C.rub, 2, { opacity: 0.5 }), stroke('hood-detail', [[132, 360], [236, 354]], C.rub, 2, { opacity: 0.45 }));
  add(b.flatten());
  add(K.grain({ opacity: 0.12, budget: b }), K.vignette({ opacity: 0.4, w: W, h: H, budget: b }));
  add(notes(b, [
    { t: 'dim', x: 712, y0: 180, y1: 345, label: '9 m' },
    { t: 'bar', x: 650, y: 514, ppm: 553, m: 0.5, label: '0.5 m at hood' },
    { t: 'call', from: [150, 300], to: [250, 470], text: 'hood: waxed oilskin' },
  ]));
  k.finish(C.skS);
}

// =============================================================================================== p06 (2.3, CU)
// Close on Tern's work lamp. Out-of-focus dusk behind; the lamp is switched off (dark glass) while the Dredger's
// cold light slides across it from the right. Value plan: lens flare streak brightest, housing mid, roof darkest.
function p06() {
  const k = kit('p06'), { b, add, L } = k;
  const SUN = [900, 330];
  // soft background: dusk sky, a warm horizon band and a dark flat, all blurred (shallow depth of field)
  add(K.sky({ y1: 360, budget: b, stops: [{ offset: 0, color: mix(C.skS, C.sk, 0.3) }, { offset: 0.62, color: mix(C.skS, C.sk, 0.5) }, { offset: 0.86, color: mix(C.hzS, C.sk, 0.45) }, { offset: 1, color: mix(C.hz, C.hzS, 0.4) }], glow: { at: SUN, r: 380, intensity: 0.8, color: C.hz, core: mix(C.hz, C.paper, 0.4) } }));
  add(L('bg-flat'), K.vGradient({ layer: 'bg-flat', y0: 352, y1: H, points: rectPts(-10, 352, W + 10, H + 10), stops: [{ offset: 0, color: mix(C.hz, C.sk, 0.4) }, { offset: 0.12, color: mix(C.sk, C.skS, 0.5) }, { offset: 1, color: mix(C.skS, C.rub, 0.7) }] }));
  add(L('bg-bokeh', { blendMode: 'screen' }), { tool: 'draw_scatter', layer: 'bg-bokeh', kind: 'bokeh', count: 22, seed: 5, color: C.hz, size: [8, 22], opacity: 0.35, area: { x: 300, y: 320, width: 660, height: 120 } });
  add({ tool: 'adjust_layer', layer: 'bg-bokeh', blur: 3 });
  add(b.flatten(), blur('Background', 10));
  // Tern's roof (teal steel with rust) along the bottom, and the mast at the left
  const roof = [[-20, 436], [260, 418], [620, 410], [980, 400], [980, 560], [-20, 560]];
  add(K.castShadow({ points: [[300, 360], [700, 360], [760, 440], [240, 446]], contact: [480, 410], color: C.rub, name: 'bracket-cast', budget: b }));
  add(K.litForm({ layer: 'roof', points: roof, light: [900, 100], base: mix(C.sig, C.haze, 0.3), key: C.hz, fill: C.skS, mode: 'linear', budget: b }));
  add(K.paintTexture({ layer: 'roof-tex', region: roof, strokes: 90, seed: 11, sizes: [8, 18], angle: -0.04, len: [60, 200], budget: b }));
  add(b.layer('roof-rust', { clipToBelow: true }));
  { const R = rnd(14); for (let i = 0; i < 90; i++) { const x = R() * W, y = 420 + Math.pow(R(), 0.8) * 120, r = 2 + R() * 11;
    add(fill('roof-rust', poly(blob(x, y, r, R), true), R() > 0.45 ? C.rust : C.rustS, { opacity: 0.35 + R() * 0.5 })); } }
  add(b.layer('roof-detail'), stroke('roof-detail', [[-20, 440], [980, 404]], C.haze, 3, { opacity: 0.4 }), stroke('roof-detail', [[-20, 446], [980, 410]], C.rub, 3, { opacity: 0.6 }));
  for (let i = 0; i < 6; i++) { const x = 70 + i * 175, y0 = 438 - i * 6; add(stroke('roof-detail', [[x, y0 + 10], [x - 22, 548]], C.rub, 3.5, { opacity: 0.75 }), stroke('roof-detail', [[x + 4, y0 + 10], [x - 18, 548]], mix(C.haze, C.hz, 0.4), 2, { opacity: 0.55 })); }
  add(stroke('roof-detail', [[-20, 500], [980, 484]], C.rub, 3, { opacity: 0.55 }), stroke('roof-detail', [[-20, 504], [980, 488]], C.haze, 1.6, { opacity: 0.4 }));
  { const R = rnd(6); for (let i = 0; i < 10; i++) { const x = 40 + i * 98, y = 470 + R() * 40; add(fill('roof-detail', { shape: 'ellipse', cx: x, cy: y, rx: 5, ry: 3 }, C.rub, { opacity: 0.7 }), fill('roof-detail', { shape: 'ellipse', cx: x - 1, cy: y - 1.5, rx: 3, ry: 1.2 }, C.haze, { opacity: 0.3 })); } }
  add(b.flatten());
  // mast (galvanised) behind the lamp, slightly soft: it sits a little behind the focus plane
  const mast = K.capsulePts([210, 416], [210, -10], 15, 11, 6);
  add(K.metal({ layer: 'mast', points: mast, axis: 'h', base: mix(C.sand, C.haze, 0.35), streaks: 70, seed: 2, budget: b }));
  add(K.metal({ layer: 'mast-arm', points: K.capsulePts([112, 96], [320, 96], 7, 7, 6), axis: 'v', base: mix(C.sand, C.haze, 0.3), streaks: 30, seed: 3, budget: b }));
  add(blur('mast', 1.5), blur('mast-arm', 1.5));
  add(b.flatten());
  // lamp: bracket, housing (horizontal cylinder), chrome ring, dark glass, cold light sliding across it
  const HX0 = 330, HX1 = 668, HY = 268, HR = 96;
  const bracket = K.roundedBoxPts(470, 330, 120, 100, 14);
  add(K.metal({ layer: 'bracket', points: bracket, axis: 'h', base: mix(C.sand, C.sandS, 0.5), streaks: 60, seed: 4, spec: false, budget: b }));
  add(K.occlusion({ points: K.ellipsePts(530, 334, 108, 14, 24), blur: 6, color: C.rub, name: 'hous-occl', budget: b }));
  const housing = K.capsulePts([HX0, HY], [HX1 - 14, HY], HR, HR - 6, 14);
  add(K.metal({ layer: 'housing', points: housing, axis: 'v', base: mix(C.sand, C.haze, 0.25), streaks: 340, seed: 8, budget: b,
    bands: [[0, mix(C.hz, C.haze, 0.4)], [0.07, mix(C.sand, C.haze, 0.3)], [0.2, mix(C.sand, C.sandS, 0.4)], [0.5, C.sandS], [0.78, mix(C.sandS, C.skS, 0.6)], [0.92, mix(C.skS, C.rub, 0.5)], [1, mix(C.sandS, C.sk, 0.35)]] }));
  add(b.layer('hous-wear', { clipToBelow: true }));
  { const R = rnd(33); for (let i = 0; i < 26; i++) { const x = HX0 + R() * (HX1 - HX0 - 60), y = HY - HR + 20 + R() * (2 * HR - 40), r = 3 + R() * 12;
    add(fill('hous-wear', poly(blob(x, y, r * 0.8, R), true), R() > 0.5 ? C.rust : C.rustS, { opacity: 0.3 + R() * 0.35 })); } }
  add(b.layer('hous-seam'), stroke('hous-seam', [[470, HY - HR + 2], [470, HY + HR - 2]], C.rub, 3, { opacity: 0.55 }), stroke('hous-seam', [[474, HY - HR + 4], [474, HY + HR - 4]], C.haze, 1.5, { opacity: 0.3 }), stroke('hous-seam', [[400, HY - HR + 2], [400, HY + HR - 2]], C.rub, 2, { opacity: 0.4 }));
  // lens end: chrome ring, glass (dark, lit form), cold highlight
  const ring = K.ellipsePts(HX1, HY, 44, HR - 4, 48), glass = K.ellipsePts(HX1 + 4, HY, 32, HR - 18, 48);
  add(K.metal({ layer: 'ring', points: ring, axis: 'h', base: mix(C.haze, C.sand, 0.4), streaks: 60, seed: 5, spec: false, budget: b }));
  add(K.litForm({ layer: 'glass', points: glass, light: [980, 80], base: mix(C.rub, C.skS, 0.25), shade: C.rub, core: mix(C.rub, C.ink, 0.5), key: C.lamp, fill: C.skS, highlight: mix(C.skS, C.lamp, 0.2), mode: 'radial', budget: b }));
  add(b.layer('glass-inner', { clipToBelow: true }), { tool: 'draw_gradient', layer: 'glass-inner', type: 'radial', cx: HX1 + 6, cy: HY + 10, r: 34, ...poly(glass), stops: [{ offset: 0, color: rgba(mix(C.rust, C.rub, 0.5), 200) }, { offset: 1, color: rgba(C.rub, 0) }], opacity: 0.8 });
  add(b.layer('glass-slide', { blendMode: 'screen', clipToBelow: true }));
  add(fill('glass-slide', poly([[HX1 + 2, HY - 90], [HX1 + 14, HY - 90], [HX1 + 24, HY + 90], [HX1 + 12, HY + 90]]), C.lamp, { opacity: 0.6 }));
  add(fill('glass-slide', poly([[HX1 + 18, HY - 90], [HX1 + 22, HY - 90], [HX1 + 32, HY + 90], [HX1 + 28, HY + 90]]), C.paper, { opacity: 0.85 }));
  add(blur('glass-slide', 1.2));
  add(K.rimLight({ layer: 'ring-rim', points: ring, side: [0.9, -0.5], color: C.lamp, width: 3, opacity: 0.85, clip: false, budget: b }));
  add(K.rimLight({ layer: 'hous-rim', points: housing, side: 'top', color: mix(C.hz, C.lamp, 0.45), width: 3, opacity: 0.65, clip: false, budget: b }));
  add(b.flatten());
  // the cold beam: wide, soft, from the right edge across the lens and housing
  add(K.shafts({ name: 'cold', from: [1040, 140], to: [[560, 300], [330, 420]], color: C.lamp, intensity: 0.22, radius: [130, 100], opacity: 0.7, blur: 12, budget: b }));
  add(K.dust({ name: 'cold-dust', area: { x: 380, y: 100, width: 580, height: 330 }, count: 50, color: C.lamp, size: [1, 3], opacity: 0.6, budget: b }));
  add(b.flatten(), K.grain({ opacity: 0.12, budget: b }), K.vignette({ opacity: 0.55, w: W, h: H, budget: b }));
  add(notes(b, [
    { t: 'hdim', x0: 235, x1: 743, y: 150, label: 'housing 0.5 m' },
    { t: 'call', from: [690, 265], to: [840, 410], text: 'lens: glass', align: 'center' },
    { t: 'call', from: [330, 470], to: [30, 395], text: 'deck: salt-rusted steel' },
  ]));
  k.finish(C.skS);
}

// =============================================================================================== p07 (2.4, WS low)
// Low camera. The Dredger (9 m) tears up the road behind Tern (2.4 m); wet sand sprays up into the cold lamp light.
// Value plan: darkest = Dredger body and the hole, brightest = lamp cluster and the sunlit spray crest.
function p07() {
  const k = kit('p07'), { b, add, L } = k;
  const HOR = 286, VP = [770, HOR], SUN = [850, 280];
  add(K.sky({ y1: HOR, budget: b, stops: [{ offset: 0, color: mix(C.skS, C.sk, 0.3) }, { offset: 0.62, color: mix(C.skS, C.sk, 0.5) }, { offset: 0.9, color: mix(C.sk, C.hzS, 0.3) }, { offset: 1, color: mix(C.hz, C.paper, 0.2) }], glow: { at: SUN, r: 250, intensity: 0.8, color: C.hz, core: mix(C.hz, C.paper, 0.5) } }));
  add(L('clouds'), { tool: 'draw_texture', layer: 'clouds', kind: 'clouds', scale: 120, octaves: 5, threshold: 0.5, contrast: 1.5, color: mix(C.hzS, C.skS, 0.5), opacity: 0.25, seed: 9, shape: 'rectangle', x: 0, y: 0, width: W, height: HOR });
  add(L('cloud-lit', { blendMode: 'screen' }), { tool: 'draw_texture', layer: 'cloud-lit', kind: 'clouds', scale: 80, octaves: 5, threshold: 0.62, contrast: 1.8, color: C.hz, opacity: 0.4, seed: 9, shape: 'rectangle', x: 0, y: 252, width: W, height: HOR - 252 });
  add(K.plane({ name: 'far', points: K.ridge({ y: 282, amp: 6, seed: 2, width: W, bottom: HOR + 6, step: 12 }), top: mix(C.hzS, C.haze, 0.35), bottom: mix(C.hz, C.haze, 0.5), blur: 1.5, budget: b }));
  add(K.mist({ name: 'far-mist', y: 262, h: 52, color: mix(C.hz, C.haze, 0.4), opacity: 0.6, w: W, seed: 14, budget: b }));
  wetFlat(k, { y0: HOR, top: mix(C.hz, C.sk, 0.3), mid: mix(C.sk, C.skS, 0.5), bot: mix(C.skS, C.rub, 0.65), seed: 4, streaks: 110, streakColor: mix(C.hz, C.haze, 0.5), streakOp: 0.4 });
  // the causeway: perspective strip to the vanishing point, the road behind Tern torn away
  const ex = (y, x0) => VP[0] + (x0 - VP[0]) * ((y - HOR) / (H - HOR));
  const roadL = -210, roadR = 470;
  const road = [[ex(HOR + 1, roadL), HOR + 1], [ex(H + 6, roadL), H + 6], [ex(H + 6, roadR), H + 6], [ex(HOR + 1, roadR), HOR + 1]];
  add(L('road'), K.vGradient({ layer: 'road', y0: HOR, y1: H, points: [[VP[0] - 4, HOR], [VP[0] + 4, HOR], [roadR + 120, H + 6], [roadL - 40, H + 6]], stops: [{ offset: 0, color: mix(C.hz, C.haze, 0.55) }, { offset: 0.2, color: mix(C.haze, C.sand, 0.45) }, { offset: 0.6, color: mix(C.sand, C.haze, 0.2) }, { offset: 1, color: mix(C.sand, C.sandS, 0.45) }] }));
  add(K.paintTexture({ layer: 'road-tex', region: [[VP[0] - 4, HOR], [VP[0] + 4, HOR], [roadR + 120, H + 6], [roadL - 40, H + 6]], strokes: 80, seed: 8, sizes: [8, 18], angle: -0.5, wobble: 0.2, len: [60, 180], budget: b }));
  add(b.layer('road-detail'));
  add(stroke('road-detail', [[ex(HOR + 1, roadL), HOR + 1], [ex(H, roadL), H]], mix(C.hz, C.haze, 0.5), 2.5, { opacity: 0.5 }), stroke('road-detail', [[ex(HOR + 1, roadR), HOR + 1], [ex(H, roadR), H]], C.rub, 3, { opacity: 0.6 }));
  { // rust guard rail and posts along the right edge
    const rx = (y) => ex(y, roadR + 20), rl = (y, h) => y - h * ((y - HOR) / (H - HOR));
    add(stroke('road-detail', [[rx(HOR + 4), rl(HOR + 4, 40)], [rx(H), rl(H, 40)]], mix(C.rust, C.rustS, 0.3), 3, { opacity: 0.9 }), stroke('road-detail', [[rx(HOR + 4), rl(HOR + 4, 20)], [rx(H), rl(H, 20)]], mix(C.rust, C.rustS, 0.5), 2, { opacity: 0.75 }));
    for (let i = 0; i < 10; i++) { const t = 0.03 + Math.pow(i / 10, 1.6) * 0.95, y = HOR + (H - HOR) * t;
      add(stroke('road-detail', [[rx(y), y], [rx(y), rl(y, 46)]], C.rub, Math.max(1, 4 * t + 1), { opacity: 0.9 }), stroke('road-detail', [[rx(y) - 1, y], [rx(y) - 1, rl(y, 46)]], mix(C.hz, C.rust, 0.5), Math.max(0.6, 1.4 * t), { opacity: 0.5 })); } }
  { const cl = (y) => ex(y, 130); for (let i = 0; i < 6; i++) { const t = 0.05 + Math.pow(i / 6, 1.5) * 0.85, y = HOR + (H - HOR) * t, s = 0.2 + t * 2; add(fill('road-detail', poly([[cl(y) - 1.2 * s, y], [cl(y) + 1.2 * s, y], [cl(y) + 5 * s, y + 7 * s], [cl(y) + 2 * s, y + 7 * s]]), C.haze, { opacity: 0.4 })); } }
  // the torn gap in the road, in front of Tern: dark water with a pale sky reflection at the far lip
  const gap = [[300, 424], [400, 410], [520, 407], [600, 414], [646, 430], [ex(540, roadR) + 40, 546], [200, 546], [250, 478], [286, 446]];
  add(b.layer('hole'), K.vGradient({ layer: 'hole', y0: 400, y1: 520, points: gap, stops: [{ offset: 0, color: mix(C.hz, C.sk, 0.45) }, { offset: 0.3, color: mix(C.sk, C.skS, 0.6) }, { offset: 1, color: mix(C.rub, C.skS, 0.35) }] }));
  add(K.occlusion({ points: gap.map(([x, y]) => [x, y - 2]), blur: 4, color: C.rub, opacity: 0.8, name: 'hole-edge', budget: b }));
  add(b.flatten());
  // Tern, mid distance on the road, driving right, away from the Dredger
  add(K.castShadow({ points: K.shadowHull([[482, 397], [640, 397], [640, 402], [482, 402]], [-110, 26]), color: C.rub, contact: [560, 399], name: 'tern-cast', budget: b }));
  add(img('../out/tern-side.png', 'tern', 475, 288, 170, 112));
  add(L('tern-grade', { blendMode: 'multiply', clipToBelow: true }), K.vGradient({ layer: 'tern-grade', y0: 288, y1: 402, points: rectPts(470, 284, 650, 404), stops: [{ offset: 0, color: mix(C.haze, C.hz, 0.4) }, { offset: 1, color: mix(C.sk, C.rub, 0.4) }] }));
  add(L('tern-rim', { blendMode: 'screen', clipToBelow: true }), { tool: 'draw_gradient', layer: 'tern-rim', type: 'radial', cx: 700, cy: 300, r: 150, ...poly(rectPts(470, 284, 650, 404)), stops: [{ offset: 0, color: rgba(C.hz, 255) }, { offset: 1, color: rgba(C.hz, 0) }], opacity: 0.8 });
  add(L('tern-cold', { blendMode: 'screen', clipToBelow: true }), { tool: 'draw_gradient', layer: 'tern-cold', type: 'radial', cx: 500, cy: 350, r: 120, ...poly(rectPts(470, 284, 650, 404)), stops: [{ offset: 0, color: rgba(C.lamp, 220) }, { offset: 1, color: rgba(C.lamp, 0) }], opacity: 0.35 });
  add(b.flatten());
  // the Dredger: huge, near, left; front view graded dark, cold lamps blazing
  const DX = 28, DY = 52, DW = 366, DH = 457;
  add(img('../out/dredger-front.png', 'dredger', DX, DY, DW, DH));
  add(L('dred-grade', { blendMode: 'multiply', clipToBelow: true }), K.vGradient({ layer: 'dred-grade', y0: DY, y1: DY + DH, points: rectPts(DX - 5, DY - 5, DX + DW + 5, DY + DH + 5), stops: [{ offset: 0, color: mix(C.hz, C.sand, 0.5) }, { offset: 0.5, color: mix(C.sk, C.skS, 0.6) }, { offset: 1, color: mix(C.skS, C.rub, 0.5) }] }));
  add(L('dred-rim', { blendMode: 'screen', clipToBelow: true }), { tool: 'draw_gradient', layer: 'dred-rim', type: 'radial', cx: 900, cy: 250, r: 620, ...poly(rectPts(DX - 5, DY - 5, DX + DW + 5, DY + DH + 5)), stops: [{ offset: 0, color: rgba(C.hz, 230) }, { offset: 0.5, color: rgba(C.hzS, 90) }, { offset: 1, color: rgba(C.hzS, 0) }], opacity: 0.5 });
  const LAMP = [DX + DW * 0.5, DY + DH * 0.5];
  add(L('lamp-glow', { blendMode: 'screen' }), pool('lamp-glow', LAMP[0] + 2, LAMP[1] - 6, 130, C.lamp, 1.0, { core: C.paper, inner: 10, falloff: 1.8 }));
  // spray of wet sand: an arc of flung strokes and grit from the scoop (bucket teeth at the Dredger's base) toward and past Tern
  const SC = [DX + DW * 0.52, DY + DH * 0.93];
  add(L('spray'));
  // plume body: dense and dark where the bucket bites, thinning and arcing toward Tern. Body is wet sand grey (shadow side),
  // the sun-struck right edges are painted separately so the cloud has one clear light direction (sun low at the right).
  const PL = []; { const R = rnd(77); for (let i = 0; i < 90; i++) {
      const t = Math.pow(R(), 0.9), x = SC[0] - 24 + t * 290 + (R() - 0.5) * 40 * (1 - t * 0.4), y = SC[1] - 4 - Math.sin(t * Math.PI * 0.85) * 135 * (0.5 + 0.5 * R()) + t * 26, r = (15 + R() * 26) * (1 - t * 0.5);
      PL.push([x, y, r]); add(fill('spray', { shape: 'ellipse', cx: x, cy: y, rx: r * 1.15, ry: r * 0.85 }, R() > 0.3 ? mix(C.sandS, C.skS, 0.45) : mix(C.sand, C.rustS, 0.35), { opacity: 0.34 + R() * 0.2 })); } }
  add(blur('spray', 4));
  // sun side: a crescent highlight on the right and upper right of each puff
  add(L('spray-lit', { blendMode: 'screen' }));
  for (const [x, y, r] of PL) add(fill('spray-lit', { shape: 'ellipse', cx: x + r * 0.5, cy: y - r * 0.38, rx: r * 0.6, ry: r * 0.42 }, mix(C.hz, C.haze, 0.35), { opacity: 0.3 }));
  add(blur('spray-lit', 2.2));
  // shadow side: cool core under each puff (down-left, away from the sun)
  add(L('spray-core', { blendMode: 'multiply' }));
  for (const [x, y, r] of PL) add(fill('spray-core', { shape: 'ellipse', cx: x - r * 0.45, cy: y + r * 0.4, rx: r * 0.7, ry: r * 0.45 }, mix(C.skS, C.ink, 0.45), { opacity: 0.22 }));
  add(blur('spray-core', 3));
  // torn slabs thrown from the cut: hard-edged dark chunks, a hard sun-lit edge on the upper right
  add(L('chunks')); add(L('chunks-lit', { blendMode: 'screen' }));
  { const R = rnd(91); for (let i = 0; i < 15; i++) {
      const t = 0.1 + R() * 0.8, cx = SC[0] + 10 + t * 230 + (R() - 0.5) * 30, cy = SC[1] - Math.sin(t * Math.PI * 0.85) * 120 - 18 - R() * 40 + t * 22, w = 5 + R() * 13 * (1 - t * 0.4), h = w * (0.45 + R() * 0.4);
      const pts = [[cx - w, cy + h * 0.3], [cx - w * 0.3, cy - h], [cx + w * 0.9, cy - h * 0.7], [cx + w, cy + h * 0.6], [cx - w * 0.2, cy + h]];
      add(fill('chunks', poly(pts), mix(C.sandS, C.ink, 0.6)));
      add(stroke('chunks-lit', [pts[1], pts[2]], mix(C.hz, C.paper, 0.45), Math.max(1.2, w * 0.18), { opacity: 0.9 })); } }
  add(L('spray-cold', { blendMode: 'screen' }), { tool: 'draw_gradient', layer: 'spray-cold', type: 'radial', cx: SC[0] + 40, cy: SC[1] - 30, r: 190, ...poly([[220, 520], [260, 420], [400, 370], [560, 380], [520, 520]]), stops: [{ offset: 0, color: rgba(C.lamp, 210) }, { offset: 1, color: rgba(C.lamp, 0) }], opacity: 0.2 });
  add(K.shafts({ name: 'cold-shaft', from: [LAMP[0] + 6, LAMP[1] - 6], to: [[540, 330], [560, 410]], color: C.lamp, intensity: 0.5, radius: [70, 60], opacity: 0.85, blur: 8, budget: b }));
  add(b.flatten());
  add(K.grain({ opacity: 0.12, budget: b }), K.vignette({ opacity: 0.55, w: W, h: H, budget: b }));
  add(notes(b, [
    { t: 'dim', x: 412, y0: 82, y1: 478, label: '9 m', plate: true },
    { t: 'dim', x: 668, y0: 288, y1: 392, label: 'Tern 2.4 m', plate: true },
    { t: 'call', from: [205, 270], to: [90, 40], text: 'search lamp: cold LED', plate: true },
  ]));
  k.finish(C.skS);
}

// =============================================================================================== p08 (3.1, WS)
// From the lamp room windows: seven beacons burn along the dark coast. Ironwork frames the view; the keeper is a
// clean silhouette. Value plan: brightest = the beacon lamps and horizon band, darkest = the window frame.
function p08() {
  const k = kit('p08'), { b, add, L } = k;
  const HOR = 274;
  add(K.sky({ y1: HOR, budget: b, stops: [{ offset: 0, color: mix(C.skS, C.sk, 0.2) }, { offset: 0.6, color: mix(C.skS, C.sk, 0.4) }, { offset: 0.9, color: mix(C.sk, C.hzS, 0.3) }, { offset: 0.96, color: mix(C.hzS, C.hz, 0.6) }, { offset: 1, color: mix(C.hz, C.paper, 0.2) }], glow: { at: [300, HOR + 6], r: 330, intensity: 0.7, color: C.hz, core: mix(C.hz, C.paper, 0.4) } }));
  add(L('clouds'), { tool: 'draw_texture', layer: 'clouds', kind: 'clouds', scale: 140, octaves: 5, threshold: 0.5, contrast: 1.5, color: mix(C.skS, C.rub, 0.4), opacity: 0.12, seed: 4, shape: 'rectangle', x: 0, y: 0, width: W, height: HOR });
  add(L('cloud-lit', { blendMode: 'screen' }), { tool: 'draw_texture', layer: 'cloud-lit', kind: 'clouds', scale: 90, octaves: 5, threshold: 0.64, contrast: 1.8, color: C.hzS, opacity: 0.4, seed: 4, shape: 'rectangle', x: 0, y: 248, width: W, height: HOR - 248 });
  // sea: dark, with the horizon glow fading into it
  add(L('sea'), K.vGradient({ layer: 'sea', y0: HOR, y1: H, points: rectPts(-5, HOR, W + 5, H), stops: [{ offset: 0, color: mix(C.hz, C.hzS, 0.5) }, { offset: 0.07, color: mix(C.hzS, C.sk, 0.55) }, { offset: 0.3, color: mix(C.skS, C.rub, 0.35) }, { offset: 1, color: mix(C.rub, C.skS, 0.25) }] }));
  add(K.paintTexture({ layer: 'sea-tex', region: rectPts(0, HOR, W, H), strokes: 120, seed: 3, sizes: [3, 8], angle: 0, wobble: 0.02, len: [50, 160], opacity: 0.5, budget: b }));
  // seven beacons along a curving coast, small far left to large near right (beacon 7 is ours, at the window)
  const B = [[96, 274, 0.32], [196, 280, 0.42], [300, 286, 0.54], [412, 292, 0.68], [534, 300, 0.84], [668, 310, 1.04], [812, 326, 1.3]];
  // coast planes: low dark land under the beacons, far ones hazed
  const coastFar = K.ridge({ y: 275, amp: 3, seed: 3, width: W, bottom: HOR + 5, step: 10 });
  add(K.plane({ name: 'coast-far', points: coastFar, top: mix(C.skS, C.hzS, 0.35), bottom: mix(C.hzS, C.skS, 0.4), blur: 1.2, budget: b }));
  add(K.mist({ name: 'coast-mist', y: 268, h: 36, color: mix(C.hz, C.haze, 0.35), opacity: 0.45, w: W, seed: 17, budget: b }));
  const baseLine = (x) => { for (let q = 0; q < B.length - 1; q++) if (x <= B[q + 1][0]) { const t = (x - B[q][0]) / (B[q + 1][0] - B[q][0]); return B[q][1] + (B[q + 1][1] - B[q][1]) * t; } return B[B.length - 1][1] + (x - B[B.length - 1][0]) * 0.12; };
  const spitTop = [], spitBot = [];
  for (let x = -10; x <= W + 10; x += 30) { const y = baseLine(Math.max(x, B[0][0])) - 2 + (x < B[0][0] ? 0 : 0); spitTop.push([x, y]); spitBot.push([x, y + 3 + (y - HOR) * 0.28]); }
  const spit = [...spitTop, ...spitBot.reverse()];
  add(K.plane({ name: 'coast-near', points: spit, top: mix(C.skS, C.rub, 0.5), bottom: mix(C.rub, C.skS, 0.2), blur: 0.6, budget: b }));
  add(K.mist({ name: 'coast-mist2', y: 296, h: 34, color: mix(C.hz, C.haze, 0.3), opacity: 0.25, w: W, seed: 18, budget: b }));
  // sea reflections: gold streaks under each beacon
  add(L('refl', { blendMode: 'screen' }));
  { const R = rnd(8); for (const [bx, by, s] of B) for (let i = 0; i < 26; i++) { const y = by + 14 + R() * 160 * s * 1.2, x = bx + (R() - 0.5) * 30 * s, len = 4 + R() * 26 * s;
    add(stroke('refl', [[x - len / 2, y], [x + len / 2, y + R()]], R() > 0.4 ? C.gold : mix(C.gold, C.paper, 0.5), 1 + R() * 1.6 * s, { opacity: 0.2 + R() * 0.5 * (1 - (y - by) / (210 * s)) })); } }
  add(b.flatten());
  // beacon towers: tapered silhouette with a lit lamp room; gold glow, a low beam each
  for (let i = 0; i < B.length; i++) {
    const [bx, by, s] = B[i], hgt = 74 * s, wb = 15 * s, wt = 9 * s;
    const tw = [[bx - wb / 2, by], [bx + wb / 2, by], [bx + wt / 2, by - hgt], [bx - wt / 2, by - hgt]];
    add(b.layer(`bc${i}`), K.hGradient({ layer: `bc${i}`, x0: bx - wb / 2, x1: bx + wb / 2, y: by - hgt / 2, points: tw, stops: [{ offset: 0, color: mix(C.skS, C.rub, 0.35) }, { offset: 0.6, color: mix(C.rub, C.skS, 0.3) }, { offset: 1, color: mix(C.rub, C.hzS, 0.25) }] }));
    add(fill(`bc${i}`, poly([[bx - 7 * s, by - hgt], [bx + 7 * s, by - hgt], [bx + 6 * s, by - hgt - 3 * s], [bx - 6 * s, by - hgt - 3 * s]]), C.rub));
    add(fill(`bc${i}`, poly([[bx - 4.5 * s, by - hgt - 3 * s], [bx + 4.5 * s, by - hgt - 3 * s], [bx, by - hgt - 12 * s]]), C.rub));
    add(fill(`bc${i}`, { shape: 'rectangle', x: bx - 4.5 * s, y: by - hgt - 9 * s, width: 9 * s, height: 6 * s }, mix(C.gold, C.paper, 0.35)));
    add(stroke(`bc${i}`, [[bx + wb / 2 - 0.5, by], [bx + wt / 2 - 0.5, by - hgt]], mix(C.hz, C.gold, 0.4), Math.max(1, 1.2 * s), { opacity: 0.6 }));
    add(b.layer(`bg${i}`, { blendMode: 'screen' }), pool(`bg${i}`, bx, by - hgt - 6 * s, 52 * s + 20, C.gold, 1.0, { core: C.paper, inner: 2, falloff: 2 }));
    add(b.flatten());
  }
  // light beams from the lamps: low sweeping shafts
  add(L('beams', { blendMode: 'screen', opacity: 0.7 }));
  for (const [bx, by, s] of B) { const ly = by - 74 * s - 6 * s;
    add({ tool: 'draw_light', layer: 'beams', kind: 'beam', x0: bx, y0: ly, x1: bx - 190 * s, y1: ly - 8 * s, radius: 16 * s + 6, coreWidth: 2 * s, color: C.gold, intensity: 0.65, blend: 'screen', taper: 0.7 });
    add({ tool: 'draw_light', layer: 'beams', kind: 'beam', x0: bx, y0: ly, x1: bx + 190 * s, y1: ly - 4 * s, radius: 16 * s + 6, coreWidth: 2 * s, color: C.gold, intensity: 0.65, blend: 'screen', taper: 0.7 }); }
  add(blur('beams', 3));
  add(b.flatten());
  // inside the lamp room: the window frame (dark iron with warm rim from the great lens behind us), sill, keeper
  const IRON = mix(C.skS, C.rub, 0.3), IRON_L = mix(C.skS, C.sk, 0.5);
  const pillarL = rectPts(-10, -10, 74, H + 10), pillarR = rectPts(884, -10, W + 10, H + 10), head = rectPts(-10, -10, W + 10, 50), sill = [[-10, 452], [W + 10, 452], [W + 10, H + 10], [-10, H + 10]];
  for (const [n, pts] of [['pillar-l', pillarL], ['pillar-r', pillarR], ['head', head]]) add(L(n), K.hGradient({ layer: n, x0: pts[0][0], x1: pts[1][0], y: 100, points: pts, stops: [{ offset: 0, color: IRON }, { offset: 1, color: mix(IRON, C.rub, 0.55) }] }));
  const mullions = [[318, 10], [602, 10]];
  add(L('mullion'));
  for (const [mx, mw] of mullions) add(K.hGradient({ layer: 'mullion', x0: mx - mw / 2, x1: mx + mw / 2, y: 200, points: rectPts(mx - mw / 2, 46, mx + mw / 2, 456), stops: [{ offset: 0, color: mix(IRON_L, C.hz, 0.15) }, { offset: 0.3, color: mix(IRON, C.sk, 0.3) }, { offset: 1, color: mix(IRON, C.skS, 0.4) }] }));
  add(L('rails'), K.vGradient({ layer: 'rails', y0: 446, y1: 462, points: rectPts(-5, 446, W + 5, 462), stops: [{ offset: 0, color: IRON_L }, { offset: 1, color: IRON }] }));
  add(L('sill'), K.vGradient({ layer: 'sill', y0: 452, y1: H, points: sill, stops: [{ offset: 0, color: mix(C.rust, C.hz, 0.35) }, { offset: 0.3, color: mix(C.rust, C.rustS, 0.4) }, { offset: 1, color: mix(C.rustS, C.rub, 0.45) }] }));
  add(K.paintTexture({ layer: 'sill-tex', region: sill, strokes: 60, seed: 3, sizes: [4, 9], angle: 0, len: [60, 180], strokeOpacity: 0.3, opacity: 0.6, budget: b }));
  // sill planks and bolts: hard detail in the near band
  add(L('sill-detail'));
  for (let i = 0; i < 5; i++) { const y = 470 + i * 17; add(stroke('sill-detail', [[0, y], [W, y]], C.ink, 5, { opacity: 1 }), stroke('sill-detail', [[0, y + 4.5], [W, y + 4.5]], mix(C.gold, C.paper, 0.5), 2.5, { opacity: 0.9 })); }
  for (let i = 0; i < 16; i++) for (let r = 0; r < 2; r++) { const x = 30 + i * 60 + r * 30, y = 478 + r * 34; add(fill('sill-detail', { shape: 'ellipse', cx: x, cy: y, rx: 5.5, ry: 3.4 }, C.ink, { opacity: 1 }), fill('sill-detail', { shape: 'ellipse', cx: x - 1.5, cy: y - 1.6, rx: 2.8, ry: 1.3 }, mix(C.gold, C.paper, 0.5), { opacity: 0.95 })); }
  add(L('warm-rim', { blendMode: 'screen' }));
  add(stroke('warm-rim', [[74, 56], [74, 450]], C.gold, 2.5, { opacity: 0.35 }), stroke('warm-rim', [[884, 56], [884, 450]], C.hz, 2, { opacity: 0.25 }));
  for (const [mx, mw] of mullions) add(stroke('warm-rim', [[mx - mw / 2 + 1, 50], [mx - mw / 2 + 1, 448]], C.gold, 1.5, { opacity: 0.4 }));
  add(stroke('warm-rim', [[-5, 454], [W + 5, 454]], mix(C.gold, C.hz, 0.4), 2.5, { opacity: 0.55 }));
  // a warm wash from the great lens behind the viewer, on the sill and left pillar
  add(L('lens-wash', { blendMode: 'screen' }), { tool: 'draw_gradient', layer: 'lens-wash', type: 'radial', cx: 40, cy: 470, r: 520, ...poly(FULL), stops: [{ offset: 0, color: rgba(C.gold, 230) }, { offset: 0.5, color: rgba(C.hz, 110) }, { offset: 1, color: rgba(C.hz, 0) }], opacity: 0.7 });
  add(b.flatten());
  // the keeper: a clean back silhouette at the sill, head lamp off, looking out
  add(K.human({ cx: 205, floorY: 470, height_px: 196, pose: 'stand', hood: true, light: [480, 262], key: C.gold, fill: C.skS, palette: { coat: mix(C.oilS, C.rub, 0.55), trousers: mix(C.rub, C.skS, 0.2), skin: mix(C.oilS, C.rub, 0.6), boots: C.rub }, shadow: { dir: [-0.9, 0.3], len: 0.5, color: C.rub }, budget: b }));
  add(b.flatten());
  add(K.dust({ name: 'dust', area: { x: 80, y: 80, width: 800, height: 380 }, count: 60, color: C.gold, size: [1, 2.5], opacity: 0.45, budget: b }));
  add(b.flatten(), K.grain({ opacity: 0.12, budget: b }), K.vignette({ opacity: 0.5, w: W, h: H, budget: b }));
  add(notes(b, [
    { t: 'dim', x: 150, y0: 270, y1: 468, label: '1.75 m', side: 'l' },
    { t: 'hdim', x0: 75, x1: 883, y: 36, label: 'window 7 m' },
    { t: 'call', from: [700, 500], to: [560, 520], text: 'sill: riveted iron', align: 'right' },
  ]));
  k.finish(C.skS);
}

const which = process.argv.slice(2);
const all = { p05, p06, p07, p08 };
for (const [n, f] of Object.entries(all)) if (!which.length || which.includes(n)) f();
