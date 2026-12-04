// Saltline set "causeway": The Causeway at Low Tide. Realism key art, 1920x1080, kit-real helpers only.
// Run: node causeway.mjs && node ../../../scripts/forge.mjs run causeway.scene.json --force
//
// LIGHT SETUP
//   Key:    low dusk sun on the horizon at the right (gold-orange, hard). The beacon tower sits just left of it, so
//           the tower is a near-black silhouette with a thin warm rim on its right edge.
//   Fill:   cool dusk-sky blue (dusk_sky) from the upper left.
//   Bounce: wet-sand grey-blue from the causeway; warm sun streaks in the puddles.
//   Shadows run away from the sun: down and to the left, converging on the sun point.
// VALUE PLAN
//   brightest = horizon glow behind the tower, darkest = the tower silhouette, near band = dark wet flats with
//   bright puddles and rusted foreground metal, far band = hazed refinery towers pulled to the sky colour.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { poly, fill, stroke, ellipse } from '../../../scripts/lib/kit.mjs';
import * as K from '../../../scripts/lib/kit-real.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const W = 1920, H = 1080, HOR = 518;
const SUN = [1500, 508];
const KEY = '#ffb14a', FILL = '#4d6a8f';
// concept palette
const C = { hz: '#f0a35e', hzS: '#c9654a', sk: '#4d6a8f', skS: '#2f405f', sand: '#6f7d84', sandS: '#3f4d5a', rust: '#b3562f', rustS: '#7a3524',
  sig: '#5a8a86', sigS: '#3a625f', rub: '#2b2d30', oil: '#55603f', oilS: '#35412c', gold: '#ffb14a', lamp: '#bff3f2', haze: '#c7b8a8', ink: '#2a2320', paper: '#efe6d2' };
const { mix } = K;
const b = new K.LayerBudget();
const S = [];
const add = (...s) => S.push(...s.flat());
const L = (name, o) => b.layer(name, o);
const rnd = K.rand;
const lerp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
const rgba = (c, a) => { const h = c.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(a); };
const blur = (layer, v) => ({ tool: 'adjust_layer', layer, blur: v });
const vg = (layer, pts, stops, y0, y1) => { const bb = K.bbox(pts); return K.vGradient({ layer, y0: y0 ?? bb.y0, y1: y1 ?? bb.y1, stops, points: pts }); };
const hg = (layer, pts, stops, x0, x1, y) => { const bb = K.bbox(pts); return K.hGradient({ layer, x0: x0 ?? bb.x0, x1: x1 ?? bb.x1, y: y ?? bb.cy, stops, points: pts }); };
const line = (layer, pts, color, size, o = {}) => stroke(layer, pts, color, size, o);

// ground geometry: a straight road running to a vanishing point on the horizon, camera 4.5 m up
const VP = [1330, HOR];
const kx = 1.748, hw = 0.644;                       // centre-line slope and half road width per px below the horizon
const xC = (y) => VP[0] - kx * (y - HOR);
const xL = (y) => xC(y) - hw * (y - HOR);
const xR = (y) => xC(y) + hw * (y - HOR);
const lat = (y, u) => xC(y) + u * hw * (y - HOR);   // u -1 left edge .. +1 right edge
const ppm = (y) => (y - HOR) / 4.5;                 // pixels per metre at ground row y
const zy = (z) => HOR + 4500 / z;                   // ground row of depth z (m)
// world <-> screen on the ground plane (camera 4.5 m up, focal 1000 px, principal x 960), so shadows follow one sun
const wp = (X, Z) => [960 + 1000 * X / Z, HOR + 4500 / Z];
const unp = ([x, y]) => { const Z = 4500 / (y - HOR); return [(x - 960) * Z / 1000, Z]; };
const SHD = [-0.475, -0.88];                         // ground direction away from the sun (the sun sits at screen (1500, 508))
const SHL = 1.7;                                     // shadow length per metre of height (low dusk sun)
const shp = (X, Z, h) => wp(X + SHD[0] * SHL * h, Z + SHD[1] * SHL * h);   // where the top of a post of height h lands on the ground

// =============================================================== STAGE A1: sky, sea, far planes
add(K.sky({ y1: HOR, budget: b, stops: [
  { offset: 0, color: mix(C.skS, C.sk, 0.85) }, { offset: 0.17, color: mix(C.sk, C.haze, 0.42) }, { offset: 0.36, color: mix(C.haze, C.hzS, 0.5) },
  { offset: 0.62, color: mix(C.hzS, C.hz, 0.7) }, { offset: 1, color: mix(C.hz, C.paper, 0.32) }],
  glow: { at: SUN, r: 1100, intensity: 0.85, color: '#f7b46e', core: '#fff0d2' } }));
add({ tool: 'draw_light', layer: 'sky', kind: 'pool', cx: 1370, cy: 470, radius: 430, innerRadius: 20, color: '#ffd9a0', coreColor: '#fff0d2', intensity: 1.0, blend: 'add', falloff: 2 });
if (Number(process.env.GLOW ?? 0.8)) add({ tool: 'draw_light', layer: 'sky', kind: 'pool', cx: 1385, cy: 440, radius: 300, innerRadius: 10, color: '#ffe0b0', coreColor: '#fff0d2', intensity: Number(process.env.GLOW ?? 0.8), blend: 'add', falloff: 2 });
add({ tool: 'draw_gradient', layer: 'sky', type: 'radial', cx: 160, cy: 0, r: 420, shape: 'rectangle', x: 0, y: 0, width: W, height: HOR, stops: [{ offset: 0, color: rgba('#2f405f', 170) }, { offset: 1, color: rgba('#4d6a8f', 0) }], opacity: 0.5 });
add({ tool: 'draw_light', layer: 'sky', kind: 'pool', cx: 520, cy: 490, radius: 900, innerRadius: 20, color: '#f0a35e', coreColor: '#ffd9a0', intensity: 0.95, blend: 'add', falloff: 2 });
add(L('clouds'), { tool: 'draw_texture', layer: 'clouds', kind: 'clouds', scale: 170, octaves: 5, threshold: 0.52, contrast: 1.5, color: mix(C.hzS, C.sk, 0.4), opacity: 0.34, seed: 3, shape: 'rectangle', x: 0, y: 0, width: W, height: 500 });
add(L('cloud-lit', { blendMode: 'screen' }), { tool: 'draw_texture', layer: 'cloud-lit', kind: 'clouds', scale: 120, octaves: 5, threshold: 0.64, contrast: 1.8, color: '#ffc58a', opacity: 0.55, seed: 3, shape: 'rectangle', x: 0, y: 0, width: W, height: 500 });
// stratus bands: soft elongated bars lit warm from below on the sun side
add(L('bands'));
{
  const R = rnd(11);
  for (let i = 0; i < 16; i++) {
    const y = 120 + R() * 340, cx = R() * W, rx = 160 + R() * 380, ry = 5 + R() * 11;
    const near = Math.max(0, 1 - Math.abs(cx - 1400) / 900);
    add(fill('bands', ellipse(cx, y, rx, ry), mix(C.hzS, C.sk, 0.55 - near * 0.5), { opacity: 0.22 + 0.2 * (y / 500) }));
  }
}
add(blur('bands', 7));
add(L('bands-lit', { blendMode: 'screen' }));
{
  const R = rnd(12);
  for (let i = 0; i < 12; i++) {
    const y = 250 + R() * 235, cx = 900 + R() * 1000, rx = 130 + R() * 300, ry = 3 + R() * 6;
    add(fill('bands-lit', ellipse(cx, y, rx, ry), mix(C.hz, C.gold, R() * 0.6), { opacity: 0.2 + 0.4 * (1 - Math.abs(cx - 1450) / 900) * (y / 480) }));
  }
}
add(blur('bands-lit', 4));
// low dusk stratus: ragged dark streaks lit along their undersides by the sun
const streaks = [[1100, 1590, 178, 13], [1290, 1780, 206, 12], [1060, 1250, 240, 7], [1500, 1890, 236, 8], [1470, 1920, 252, 8], [1560, 1900, 310, 7], [640, 940, 204, 7], [160, 520, 236, 6]];
add(L('cbar'));
{
  const R = rnd(14);
  for (const [x0, x1, y, th] of streaks) {
    const dark = x0 > 1000 ? 0.3 : 0.05, n = Math.round((x1 - x0) / 26);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), env = Math.sin(Math.PI * t) ** 0.7, cx = x0 + (x1 - x0) * t + (R() - 0.5) * 14;
      add(fill('cbar', ellipse(cx, y + (R() - 0.5) * th * 0.7, 20 + R() * 34, (th * (0.5 + R() * 0.8)) * (0.4 + env)), mix(C.skS, C.ink, dark), { opacity: (x0 > 1000 ? 0.8 : 0.4) * (0.5 + 0.5 * env) }));
    }
  }
}
add(blur('cbar', 4.5));
add(L('cbar-lit', { blendMode: 'screen' }));
for (const [x0, x1, y, th] of streaks.filter((q) => q[0] > 1000)) add(line('cbar-lit', [[x0 + 30, y + th * 0.8], [(x0 + x1) / 2, y + th * 0.9], [x1 - 30, y + th * 0.8]], '#ffb36a', 3, { opacity: 0.45, smooth: true }));
add(blur('cbar-lit', 3));

// tidal flats and shallow water: they reflect the sky, bright at the horizon and dark close to camera
const seaPts = [[0, HOR], [W, HOR], [W, H], [0, H]];
add(L('sea'), vg('sea', seaPts, [
  { offset: 0, color: mix(C.hz, C.paper, 0.4) }, { offset: 0.045, color: mix(C.hz, C.hzS, 0.35) }, { offset: 0.13, color: mix(C.hzS, C.sk, 0.55) },
  { offset: 0.3, color: mix(C.sand, C.sk, 0.4) }, { offset: 0.58, color: mix(C.sandS, C.ink, 0.12) }, { offset: 1, color: mix(C.sandS, C.ink, 0.9) }], HOR, H));
// sand brightens toward the sun side (sheen of the wet surface)
add(L('sea-sheen', { blendMode: 'screen' }), K.vGradient({ layer: 'sea-sheen', y0: HOR, y1: 930, points: seaPts, stops: [{ offset: 0, color: rgba('#ffc58a', 200) }, { offset: 0.5, color: rgba('#c9654a', 70) }, { offset: 1, color: rgba('#4d6a8f', 0) }], opacity: 0.55 }));
add({ tool: 'draw_gradient', layer: 'sea-sheen', type: 'radial', cx: 1450, cy: 560, r: 700, shape: 'polygon', points: seaPts, stops: [{ offset: 0, color: rgba('#ffd9a0', 150) }, { offset: 1, color: rgba('#f0a35e', 0) }], opacity: 0.5 });

// exposed wet sand: dark mottled bars and lighter wet sheen patches below the horizon
add(L('sand-bars'));
{
  const R = rnd(19);
  for (let i = 0; i < 22; i++) {
    const y = 640 + Math.pow(R(), 0.8) * 420, s = (y - HOR) / 560, rx = (120 + R() * 280) * (0.5 + s), ry = 4 + 14 * s, cx = R() * W;
    add(fill('sand-bars', ellipse(cx, y, rx, ry), mix(C.sandS, C.ink, 0.7), { opacity: 0.6 }));
    add(line('sand-bars', [[cx - rx * 0.85, y - ry * 0.55], [cx + rx * 0.85, y - ry * 0.55]], mix(C.sand, C.haze, 0.4), 1 + 2 * s, { opacity: 0.4 }));
  }
}
add(blur('sand-bars', 1.5));

// ---- far plane 1: pale refinery skyline (hazed to the sky colour)
const WL = 528; // waterline of the refinery plane
const solid = (layer, pts, top, bot, stainY, stain) => {
  const bb = K.bbox(pts);
  const stops = stainY ? [{ offset: 0, color: top }, { offset: Math.min(0.98, (stainY - bb.y0) / (bb.y1 - bb.y0)), color: mix(top, bot, 0.5) }, { offset: Math.min(0.99, (stainY - bb.y0) / (bb.y1 - bb.y0) + 0.02), color: stain }, { offset: 1, color: bot }]
    : [{ offset: 0, color: top }, { offset: 1, color: bot }];
  return K.vGradient({ layer, y0: bb.y0, y1: bb.y1, points: pts, stops });
};
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const column = (x, w, top, yb = WL) => { const r = Math.min(w / 2, 12); return [[x, yb], [x, top + r], [x + w * 0.1, top + r * 0.3], [x + w / 2, top], [x + w * 0.9, top + r * 0.3], [x + w, top + r], [x + w, yb]]; };
const tank = (cx, cy, r) => K.circlePts(cx, cy, r, 40);
const lattice = (layer, x0, x1, y0, y1, nx, color, size, op) => {
  const out = [];
  for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx; out.push(line(layer, [[x, y0], [x, y1]], color, size, { opacity: op })); if (i < nx) { const xn = x0 + (x1 - x0) * (i + 1) / nx; out.push(line(layer, [[x, y0], [xn, y1]], color, size * 0.8, { opacity: op * 0.8 }), line(layer, [[xn, y0], [x, y1]], color, size * 0.8, { opacity: op * 0.8 })); } }
  return out;
};
const farTop = '#d9baa6', farBot = '#e4b99d', farStain = '#c4a69b';
add(L('ref-far'));
{
  const lay = 'ref-far';
  add(solid(lay, column(60, 44, 352), farTop, farBot, 470, farStain));
  add(solid(lay, [[300, WL], [304, 318], [312, 318], [318, WL]], farTop, farBot, 470, farStain));
  add(solid(lay, column(396, 30, 392), farTop, farBot, 470, farStain));
  add(solid(lay, column(440, 24, 410), farTop, farBot, 470, farStain));
  add(solid(lay, tank(524, 486, 32), farTop, farBot));
  add(solid(lay, tank(588, 494, 26), farTop, farBot));
  add(solid(lay, rect(100, 468, 520, 8), farTop, farBot));
  for (let x = 120; x < 620; x += 46) add(solid(lay, rect(x, 476, 4, WL - 476), farTop, farBot));
  add(solid(lay, [[690, WL], [704, 478], [716, 440], [720, 410], [790, 410], [794, 440], [806, 478], [820, WL]], farTop, farBot, 470, farStain));
  add(solid(lay, [[190, WL], [194, 372], [198, 372], [202, WL]], farTop, farBot));
  add(line(lay, [[196, 372], [196, 330]], farTop, 2.5));
  add(...lattice(lay, 100, 620, 468, 476, 18, farTop, 1.4, 0.8));
  add(blur(lay, 2.6));
}
add(K.mist({ name: 'ref-far-mist', y: 440, h: 130, color: mix(C.hz, C.haze, 0.5), opacity: 0.5, w: W, seed: 24, budget: b }));

// ---- far plane 2: nearer refinery group, darker, more detail, tide stain
const midTop = '#bb9c92', midBot = '#d4a28d', midStain = '#9a8580';
add(L('ref-mid'));
{
  const lay = 'ref-mid';
  const sy = 456;
  add(solid(lay, column(6, 62, 326), midTop, midBot, sy, midStain));
  add(solid(lay, column(86, 38, 372), midTop, midBot, sy, midStain));
  add(solid(lay, [[150, WL], [153, 340], [160, 340], [163, WL]], midTop, midBot, sy, midStain));
  add(solid(lay, rect(176, 442, 258, 10), midTop, midBot));
  for (let x = 184; x < 430; x += 36) add(solid(lay, rect(x, 452, 5, WL - 452), midTop, midBot, sy, midStain));
  add(...lattice(lay, 176, 430, 442, 452, 12, midTop, 1.6, 0.9));
  add(solid(lay, tank(250, 470, 30), midTop, midBot, sy, midStain));
  add(solid(lay, tank(330, 476, 24), midTop, midBot, sy, midStain));
  add(solid(lay, column(366, 34, 396), midTop, midBot, sy, midStain));
  add(solid(lay, [[444, WL], [452, 440], [460, 410], [464, 388], [520, 388], [524, 410], [532, 440], [540, WL]], midTop, midBot, sy, midStain));
  // platform rings and ladders on the columns
  for (const [x0, w, top] of [[6, 62, 326], [86, 38, 372], [366, 34, 396]]) {
    for (let y = top + 24; y < sy - 6; y += 30) add(line(lay, [[x0 - 4, y], [x0 + w + 4, y]], mix(midTop, C.ink, 0.35), 2.2, { opacity: 0.8 }));
    add(line(lay, [[x0 + w * 0.7, top + 12], [x0 + w * 0.7, sy + 6]], mix(midTop, C.ink, 0.45), 1.3, { opacity: 0.6 }));
  }
  // faint rust blush lower down
  add(blur(lay, 1.6));
}
add(L('ref-mid-rim', { blendMode: 'screen' }));
for (const [x0, w, top] of [[6, 62, 326], [86, 38, 372], [366, 34, 396]]) add(line('ref-mid-rim', [[x0 + w - 1, top + 8], [x0 + w - 1, 452]], '#ffd0a0', 2, { opacity: 0.4 }));
add(blur('ref-mid-rim', 1.2));
add(K.mist({ name: 'ref-mid-mist', y: 468, h: 90, color: mix(C.hz, C.haze, 0.4), opacity: 0.42, w: W, seed: 26, budget: b }));

// reflections of the refinery and of the tower island on the wet flats
add(L('reflect'));
for (const [x, w, hgt, o] of [[60, 44, 150, 0.32], [20, 62, 170, 0.34], [90, 36, 120, 0.3], [300, 20, 100, 0.2], [396, 30, 100, 0.25], [524, 66, 80, 0.25], [700, 110, 90, 0.18], [176, 258, 60, 0.28]]) {
  add(K.vGradient({ layer: 'reflect', y0: WL, y1: WL + hgt, points: rect(x, WL, w, hgt), stops: [{ offset: 0, color: rgba('#7a6678', 190) }, { offset: 1, color: rgba('#a08088', 0) }], opacity: o * 1.6 }));
}
add(K.vGradient({ layer: 'reflect', y0: 548, y1: 760, points: [[1328, 548], [1362, 548], [1372, 760], [1318, 760]], stops: [{ offset: 0, color: rgba('#14161d', 235) }, { offset: 0.5, color: rgba('#2a3347', 120) }, { offset: 1, color: rgba('#3f4d5a', 0) }] }));
add(blur('reflect', 3.5));
// ripple marks, glints and sun glitter
add(L('sea-ripple'));
{
  const R = rnd(21);
  for (let i = 0; i < 340; i++) {
    const t = Math.pow(R(), 1.35), y = HOR + 4 + t * (H - HOR - 4), s = (y - HOR) / 560;
    const x = R() * W, len = 30 + 340 * s * (0.4 + R()), thick = 0.8 + 3.2 * s;
    const warmZone = Math.max(0, 1 - Math.abs(x - 1480) / (260 + 600 * s));
    const lightOne = R() < 0.35 + warmZone * 0.4;
    const col = lightOne ? mix('#6f7d84', warmZone > 0.3 ? '#f0a35e' : '#c7b8a8', 0.3 + warmZone * 0.5 + R() * 0.2) : mix(C.sandS, C.ink, 0.55);
    add(line('sea-ripple', [[x, y], [x + len, y + (R() - 0.5) * 1.6]], col, thick, { opacity: lightOne ? 0.22 + 0.4 * warmZone + 0.1 * R() : 0.18 + 0.2 * R() }));
  }
}
add(L('glitter', { blendMode: 'screen' }));
{
  const R = rnd(5);
  for (let i = 0; i < 300; i++) {
    const y = HOR + 6 + Math.pow(R(), 1.6) * 470, spread = 40 + (y - HOR) * 0.75, x = SUN[0] + (R() - 0.5) * 2 * spread * (1 - (y - HOR) / 700), len = 10 + R() * 44 * (0.3 + (y - HOR) / 260);
    add(line('glitter', [[x, y], [x + len, y + R() * 1.4]], R() > 0.3 ? '#ffd9a0' : '#fff0d2', 1 + (y - HOR) / 110, { opacity: 0.25 + R() * 0.45 }));
  }
}
add(b.flatten());

// =============================================================== STAGE A2: islet, causeway, puddles, shafts
// tower islet (rubble and sea-wall) at the end of the road
add(L('islet'));
{
  const top = K.ridge({ y: 541, amp: 4, seed: 7, width: 600, bottom: 566, step: 14 }).map(([x, y]) => [x + 1100, y]);
  const pts = top.filter((p) => p[0] > 1190 && p[0] < 1500).map(([x, y]) => [x, y + Math.max(0, 1 - (x - 1190) / 90) ** 2 * 18 + Math.max(0, (x - 1420) / 80) ** 2 * 16]);
  const isl = [[1170, 566], ...pts, [1520, 566]];
  add(vg('islet', isl, [{ offset: 0, color: '#6a5e66' }, { offset: 0.45, color: C.sandS }, { offset: 1, color: '#1e1f26' }]));
  add(line('islet', pts.slice(1, -1), '#ffb072', 2.4, { opacity: 0.8 }));
  const R = rnd(9);
  for (let i = 0; i < 26; i++) { // riprap blocks, lit on the right
    const x = 1210 + R() * 280, y = 546 + R() * 14, w = 8 + R() * 16, h = 4 + R() * 8;
    add(fill('islet', poly([[x, y + h], [x + 2, y], [x + w * 0.7, y - 1], [x + w, y + h * 0.4], [x + w, y + h]]), mix(C.sandS, C.ink, 0.5), { opacity: 0.8 }));
    add(line('islet', [[x + 2, y], [x + w * 0.7, y - 1], [x + w, y + h * 0.4]], '#e29a62', 1.2, { opacity: 0.55 }));
  }
  add(blur('islet', 0.6));
}
// causeway: raised concrete road, wet, with seams, kerbs, rails and dead light posts
const roadTopY = 548, roadBotY = 1088;
const road = [[xL(roadTopY), roadTopY], [xR(roadTopY), roadTopY], [xR(roadBotY), roadBotY], [xL(roadBotY), roadBotY]];
add(L('road'), vg('road', road, [{ offset: 0, color: '#d6a088' }, { offset: 0.05, color: '#a58a92' }, { offset: 0.16, color: '#6a6e84' }, { offset: 0.45, color: '#4f5568' }, { offset: 1, color: '#2e333e' }], roadTopY, roadBotY));
add(K.paintTexture({ layer: 'road-tex', region: road, strokes: 170, seed: 8, sizes: [8, 20], angle: -0.52, wobble: 0.14, len: [80, 280], opacity: 0.9, budget: b }));
add(L('road-wet', { blendMode: 'screen', clipToBelow: true }));
add(K.vGradient({ layer: 'road-wet', y0: 556, y1: 1090, points: road, stops: [{ offset: 0, color: rgba('#ffd09a', 200) }, { offset: 0.3, color: rgba('#d79a8a', 70) }, { offset: 1, color: rgba('#7a86a0', 0) }], opacity: 0.9 }));
for (const [u0, u1, op] of [[-0.75, 0.5, 0.5], [-0.35, 0.05, 0.35], [0.3, 0.42, 0.38], [-0.82, -0.7, 0.28], [0.7, 0.8, 0.3]]) {
  add(K.vGradient({ layer: 'road-wet', y0: 556, y1: 1080, points: [[lat(556, u0), 556], [lat(556, u1), 556], [lat(1080, u1), 1080], [lat(1080, u0), 1080]], stops: [{ offset: 0, color: rgba('#ffd9a8', 230) }, { offset: 0.5, color: rgba('#e0a080', 90) }, { offset: 1, color: rgba('#a0a0b8', 0) }], opacity: op }));
}
add(L('road-detail'));
{
  const R = rnd(31);
  // expansion joints every 3 m with a warm lip below each
  for (const z of [8, 9, 10, 11, 12, 13, 14.5, 16, 18, 20, 22.5, 25.5, 29, 34, 40, 48, 60, 80, 110, 160, 240]) {
    const y = zy(z), s = (y - HOR) / 460;
    if (y > 1086) continue;
    add(line('road-detail', [[lat(y, -1), y], [lat(y, 1), y]], '#0b0d12', 0.9 + 2.6 * s, { opacity: 0.78 }));
    add(line('road-detail', [[lat(y, -1), y + 1.2 + 2 * s], [lat(y, 1), y + 1.2 + 2 * s]], '#e5b48a', 0.7 + 1.1 * s, { opacity: 0.32 }));
  }
  // worn centre dashes
  for (let z = 7.5; z < 200; z *= 1.34) {
    const y1 = zy(z), y2 = zy(z * 1.18), h1 = 0.07 * ppm(y1), h2 = 0.07 * ppm(y2);
    if (y1 > 1086) continue;
    add(fill('road-detail', poly([[xC(y1) - h1, y1], [xC(y1) + h1, y1], [xC(y2) + h2, y2], [xC(y2) - h2, y2]]), mix(C.paper, C.haze, 0.5), { opacity: 0.34 }));
  }
  // cracks and repair patches
  for (let i = 0; i < 16; i++) {
    const y0 = 600 + Math.pow(R(), 0.8) * 470, u = R() * 1.8 - 0.9, x0 = lat(y0, u), s = ppm(y0);
    const pts = [[x0, y0]];
    for (let k = 1; k < 6; k++) pts.push([pts[k - 1][0] + (R() - 0.35) * 24 * s / 40, pts[k - 1][1] + (R() - 0.3) * 22 * s / 40 + 3]);
    add(line('road-detail', pts, '#0b0d12', 0.8 + s / 60, { opacity: 0.6 }));
    if (R() > 0.6) add(line('road-detail', pts.map(([x, y]) => [x + 1.2, y + 1.4]), '#e5b48a', 0.7, { opacity: 0.25 }));
  }
  for (const [z, u, wm, dm] of [[10.5, 0.35, 1.4, 0.9], [14, -0.45, 1.1, 0.8], [19, 0.1, 1.5, 0.6], [26, -0.2, 1.8, 0.8]]) { // patched slabs, darker and glossier
    const y1 = zy(z + dm), y2 = zy(z), x1 = lat(y1, u), x2 = lat(y2, u);
    add(fill('road-detail', poly([[x1 - wm * ppm(y1), y1], [x1 + wm * ppm(y1), y1], [x2 + wm * ppm(y2), y2], [x2 - wm * ppm(y2), y2]]), '#15171d', { opacity: 0.35 }));
  }
  // kerbs: lit concrete tops with a bright warm rim on the sun side
  for (const [sd, col] of [[-1, '#8a8590'], [1, '#c8a090']]) {
    const k0 = sd === -1 ? -1.0 : 0.94, k1 = sd === -1 ? -0.94 : 1.0;
    add(fill('road-detail', poly([[lat(roadTopY, k0), roadTopY], [lat(roadTopY, k1), roadTopY], [lat(roadBotY, k1), roadBotY], [lat(roadBotY, k0), roadBotY]]), col, { opacity: 0.55 }));
  }
  add(line('road-detail', [[lat(roadTopY, 1.0), roadTopY], [lat(roadBotY, 1.0), roadBotY]], '#ffb577', 2.4, { opacity: 0.75 }));
  add(line('road-detail', [[lat(roadTopY, -1.0), roadTopY], [lat(roadBotY, -1.0), roadBotY]], '#0b0d12', 3, { opacity: 0.6 }));
  add(line('road-detail', [[lat(roadTopY, -0.94), roadTopY], [lat(roadBotY, -0.94), roadBotY]], '#d9a98a', 1.4, { opacity: 0.4 }));
}
add(L('rails'));
{
  // guard-rail posts and rails along both edges (rusted steel, sun rim on the right edges)
  for (const sd of [-1, 1]) {
    const tops = [];
    for (const z of [8.2, 10, 12, 14, 16.5, 19.5, 23, 27, 32, 38, 46, 56, 70, 90, 120, 160]) {
      const y = zy(z); if (y > 1086) continue;
      const x = lat(y, sd * 1.03), h = 0.95 * ppm(y), w = Math.max(1.2, 0.09 * ppm(y));
      add(line('rails', [[x, y], [x, y - h]], mix(C.rustS, C.ink, 0.4), w, { opacity: 0.95 }));
      add(line('rails', [[x + w * 0.38, y], [x + w * 0.38, y - h]], '#e98f55', Math.max(0.8, w * 0.28), { opacity: sd === 1 ? 0.8 : 0.35 }));
      add(fill('rails', ellipse(x, y, w * 1.4, w * 0.5), '#0b0d12', { opacity: 0.4 }));
      tops.push([x, y - h * 0.95, x, y - h * 0.5, w]);
    }
    for (let i = 0; i < tops.length - 1; i++) {
      const a = tops[i], c = tops[i + 1];
      add(line('rails', [[a[0], a[1]], [c[0], c[1]]], mix(C.rustS, C.rust, 0.4), Math.max(0.9, a[4] * 0.7), { opacity: 0.9 }));
      add(line('rails', [[a[2], a[3]], [c[2], c[3]]], mix(C.rustS, C.ink, 0.3), Math.max(0.8, a[4] * 0.55), { opacity: 0.85 }));
    }
  }
  // dead light posts leading to the tower (lamps long dark)
  for (const [z, sd, op] of [[26, -1, 0.9], [30, 1, 0.9], [44, -1, 0.85], [52, 1, 0.82], [90, -1, 0.75], [110, 1, 0.7], [200, -1, 0.6]]) {
    const y = zy(z), x = lat(y, sd * 1.06), s = ppm(y), h = 5.2 * s, col = mix('#1a1c24', C.hz, (1 - op) * 0.9), wd = Math.max(1.2, 0.14 * s);
    add(line('rails', [[x, y], [x, y - h]], col, wd, { opacity: 0.95 }));
    add(line('rails', [[x, y - h], [x - sd * 1.6 * s, y - h - 0.25 * s]], col, wd * 0.8, { opacity: 0.95 }));
    add(fill('rails', ellipse(x - sd * 1.6 * s, y - h - 0.22 * s, 0.32 * s, 0.14 * s), col, { opacity: 0.95 }));
    add(line('rails', [[x + wd * 0.4, y], [x + wd * 0.4, y - h]], '#ff9a52', Math.max(0.7, wd * 0.28), { opacity: sd === 1 ? 0.5 * op : 0.2 * op }));
  }
}
// sea-wall faces under the kerbs, scour and wet streaks on the flats beside the road
add(L('road-edge'));
{
  const R = rnd(41);
  for (let i = 0; i < 55; i++) {
    const y = 570 + Math.pow(R(), 1.1) * 510, sd = R() > 0.5 ? 1 : -1, x = lat(y, sd * (1.04 + R() * 0.25)), s = ppm(y);
    add(line('road-edge', [[x, y], [x + sd * (6 + R() * 28) * s / 40, y + R() * 3]], mix(C.sandS, C.ink, 0.6), 0.8 + s / 50, { opacity: 0.4 }));
  }
}
// hard cast shadows of every rail post and dead lamp post, all running away from the sun point: ticks across the deck
add(L('post-cast', { blendMode: 'multiply' }));
{
  const cast = (x, y, h, wpx, arm) => {
    const [X, Z] = unp([x, y]), tip = shp(X, Z, h), f = wp(X, Z);
    add(line('post-cast', [f, tip], '#0b0a14', Math.max(1.3, wpx), { opacity: 0.8 }));
    if (arm) { const a = shp(X - arm, Z, h + 0.2); add(line('post-cast', [tip, a], '#0b0a14', Math.max(1.1, wpx * 0.8), { opacity: 0.8 }), fill('post-cast', ellipse(a[0], a[1], Math.max(2, wpx * 2.2), Math.max(1.2, wpx * 0.9)), '#0b0a14', { opacity: 0.8 })); }
  };
  for (const sd of [-1, 1]) for (const z of [8.2, 10, 12, 14, 16.5, 19.5, 23, 27, 32, 38, 46, 56, 70]) { const y = zy(z); if (y < 1086) cast(lat(y, sd * 1.03), y, 0.95, 0.09 * ppm(y), 0); }
  for (const [z, sd] of [[26, -1], [30, 1], [44, -1], [52, 1], [90, -1], [110, 1]]) { const y = zy(z); cast(lat(y, sd * 1.06), y, 5.2, 0.14 * ppm(y), sd * 1.6); }
}
add(blur('post-cast', 1.2));
// puddles on the flats and on the road: sharp-edged mirrors of the dusk sky
add(L('puddle-halo'));
add(L('puddles'));
{
  const R = rnd(51);
  const pud = [[300, 1004, 210, 24], [1500, 944, 260, 24], [1180, 1030, 230, 20], [1760, 1034, 190, 18], [820, 975, 150, 12], [130, 925, 120, 10], [1050, 800, 110, 7], [1640, 806, 150, 8], [560, 1066, 150, 12], [1330, 880, 140, 10], [1850, 880, 105, 7], [740, 740, 80, 5], [1480, 705, 100, 5], [230, 790, 100, 6], [960, 700, 80, 4], [1900, 770, 90, 5], [640, 1034, 150, 13], [1000, 1062, 140, 10], [1440, 1064, 170, 12], [40, 1040, 100, 8]];
  for (const q of pud) if (q[1] > 900) { q[2] *= 1.25; q[3] *= 1.2; }
  for (const [cx, cy, rx, ry] of pud) {
    const f1 = R() * 6, f2 = R() * 6, f3 = R() * 6, ph = (t) => 1 + 0.17 * Math.sin(2 * t + f1) + 0.11 * Math.sin(3 * t + f2) + 0.07 * Math.sin(5 * t + f3);
    const shape = (k) => Array.from({ length: 56 }, (_, i) => { const t = (i / 56) * Math.PI * 2, r = ph(t) * k; return [cx + Math.cos(t) * rx * r, cy + Math.sin(t) * ry * r]; });
    const pts = shape(1), warm = Math.max(0, 1 - Math.abs(cx - 1450) / 1100);
    add(fill('puddle-halo', poly(shape(1.14)), mix(C.sandS, C.ink, 0.8), { opacity: 0.7 }));
    add(vg('puddles', pts, [{ offset: 0, color: mix(C.hz, C.paper, 0.55 + 0.25 * warm + (cy > 900 ? 0.18 : 0)) }, { offset: 0.3, color: mix(C.hzS, C.haze, 0.4 + 0.2 * (1 - warm)) }, { offset: 0.7, color: mix(C.sk, C.haze, 0.12) }, { offset: 1, color: mix(C.skS, C.sk, 0.25) }]));
    add(line('puddles', pts.filter((p) => p[1] > cy + ry * 0.35), mix(C.skS, C.ink, 0.5), Math.max(1.5, ry * 0.16), { opacity: 0.55 })); // dark near rim: the mirror sinks into the wet sand
    add(line('puddles', [[cx - rx * 0.55, cy - ry * 0.05], [cx + rx * 0.2, cy - ry * 0.05]], mix(C.skS, C.ink, 0.5), Math.max(1.2, ry * 0.22), { opacity: 0.45 })); // reflected dusk cloud bar
    add(line('puddles', pts.filter((p) => p[1] < cy - ry * 0.2), '#ffe2b8', Math.max(1, ry * 0.14), { opacity: cy > 900 ? 0.85 : 0.55 }));
    for (let k = 0; k < 5; k++) { const yy = cy - ry * (0.45 - k * 0.22); add(line('puddles', [[cx - rx * (0.7 - k * 0.08), yy], [cx + rx * (0.5 + k * 0.1), yy]], k % 2 ? '#fff0d2' : '#4d6a8f', 0.9 + ry * 0.04, { opacity: 0.16 + 0.1 * (k % 2) })); }
  }
}
add(blur('puddle-halo', 3));
add(blur('puddles', 0.5));
// crepuscular shafts from the sun, behind everything that follows
add(K.shafts({ from: [SUN[0] + 10, 500], to: [[1000, 0], [1280, 0], [560, 260], [260, 640], [760, 1080], [1150, 1080]], intensity: 0.3, radius: [150, 120, 160, 130, 170, 110], blur: 16, opacity: 0.55, budget: b }));
add(b.flatten());

// =============================================================== STAGE B: beacon tower (silhouette, hard edges)
const TX = 1344, TB = 548, TT = 344, TS = 1.42;
// pale-gold halo of the horizon glow right behind the tower: the tower silhouette reads darker against it
add(L('tower-halo', { blendMode: 'screen' }));
add({ tool: 'draw_light', layer: 'tower-halo', kind: 'pool', cx: TX + 40, cy: 420, radius: 270, innerRadius: 30, color: '#ffd08a', coreColor: '#fff6dc', intensity: 1.0, blend: 'add', falloff: 1.8 });
add(b.flatten());
const towerStart = S.length;
const tw = (y) => 22 - 8 * ((TB - y) / (TB - TT));
{
  // plinth
  add(L('tower'));
  add(hg('tower', rect(TX - 31, 534, 62, 16), [{ offset: 0, color: '#2a3347' }, { offset: 0.7, color: '#14161d' }, { offset: 0.92, color: '#8a4a30' }, { offset: 1, color: '#ffb577' }]));
  const body = [[TX - tw(TB), 536], [TX + tw(TB), 536], [TX + tw(TT), TT], [TX - tw(TT), TT]];
  add(hg('tower', body, [{ offset: 0, color: '#37466a' }, { offset: 0.22, color: '#252e45' }, { offset: 0.58, color: '#14171f' }, { offset: 0.82, color: '#181a21' }, { offset: 0.9, color: '#5c2e24' }, { offset: 0.955, color: '#e8903e' }, { offset: 1, color: '#ffd9a0' }], TX - 22, TX + 22));
  // plate seams and rivet rows
  for (let y = 524; y > TT + 6; y -= 15) {
    const w = tw(y);
    add(line('tower', [[TX - w, y], [TX + w, y]], '#07080c', 1.8, { opacity: 0.85 }));
    add(line('tower', [[TX - w, y + 1.5], [TX + w - 3, y + 1.5]], '#6d7f9c', 0.9, { opacity: 0.38 }));
    for (let x = -w + 3; x < w - 2; x += 4.6) add(line('tower', [[TX + x, y - 3.4], [TX + x + 0.4, y - 3.4]], x > w * 0.45 ? '#ffa860' : '#8a9ab8', 1.4, { opacity: x > w * 0.45 ? 0.75 : 0.4 }));
  }
  // vertical seam on the shaded side and salt stains
  add(line('tower', [[TX - 8, 536], [TX - 5, TT + 4]], '#07080c', 1, { opacity: 0.55 }));
  const R = rnd(61);
  for (let i = 0; i < 28; i++) {
    const y = TT + 14 + R() * 170, w = tw(y), x = TX - w + 3 + R() * (w * 1.4);
    add(line('tower', [[x, y], [x + (R() - 0.5) * 1.5, y + 12 + R() * 40]], C.haze, 0.8 + R() * 1.6, { opacity: 0.1 + R() * 0.16 }));
  }
  for (let i = 0; i < 9; i++) { // rust drips under the gallery
    const x = TX - 20 + R() * 40, y = TT + 6;
    add(line('tower', [[x, y], [x + (R() - 0.5), y + 10 + R() * 52]], C.rust, 1 + R() * 1.4, { opacity: 0.45 + R() * 0.3 }));
  }
  // slit windows and the door
  for (const y of [500, 452, 404]) { add(fill('tower', poly(rect(TX - 2, y, 5, 11)), '#050609')); add(line('tower', [[TX + 3, y], [TX + 3, y + 11]], '#c78a5a', 0.8, { opacity: 0.4 })); }
  add(fill('tower', poly(rect(TX - 6, 520, 11, 17)), '#050609'));
  // gallery: floor, brackets, rails
  add(fill('tower', poly([[TX - 36, TT - 1], [TX + 36, TT - 1], [TX + 32, TT + 8], [TX - 32, TT + 8]]), '#10121a'));
  add(line('tower', [[TX - 36, TT - 1], [TX + 36, TT - 1]], '#ffbd7e', 1.4, { opacity: 0.85 }));
  for (const sd of [-1, 1]) for (const k of [0.3, 0.7]) add(line('tower', [[TX + sd * (14 + k * 4), TT + 36 + k * 4], [TX + sd * (28 + k * 3), TT + 8]], '#0a0b10', 1.6, { opacity: 0.9 }));
  add(line('tower', [[TX - 34, TT - 14], [TX + 34, TT - 14]], '#0a0b10', 1.6));
  add(line('tower', [[TX - 34, TT - 7], [TX + 34, TT - 7]], '#0a0b10', 1.2));
  for (let x = -34; x <= 34; x += 5.7) add(line('tower', [[TX + x, TT - 14], [TX + x, TT - 1]], '#0a0b10', 1.3));
  add(line('tower', [[TX + 34, TT - 14], [TX + 34, TT]], '#ffa860', 0.9, { opacity: 0.8 }));
  // lamp room: glass, mullions, dark lens under a salt-stained tarp
  const LT = TT - 40;
  add(hg('tower', rect(TX - 17, LT, 34, 40), [{ offset: 0, color: '#2a3550' }, { offset: 0.5, color: '#10131b' }, { offset: 0.9, color: '#2a2320' }, { offset: 1, color: '#ffb577' }]));
  for (const x of [-17, -8.5, 0, 8.5, 17]) add(line('tower', [[TX + x, LT], [TX + x, TT - 1]], '#05060a', 1.5));
  for (let y = LT + 7; y < TT - 6; y += 6.5) add(line('tower', [[TX - 15, y], [TX + 15, y]], '#46547a', 0.7, { opacity: 0.45 }));
  // tarp over the lens
  add(fill('tower', poly([[TX - 14, LT + 2], [TX + 15, LT + 2], [TX + 15, LT + 28], [TX + 9, LT + 33], [TX + 4, LT + 29], [TX - 3, LT + 36], [TX - 9, LT + 28], [TX - 14, LT + 31]]), mix(C.sand, C.ink, 0.35)));
  add(hg('tower', [[TX - 14, LT + 2], [TX + 15, LT + 2], [TX + 15, LT + 28], [TX + 9, LT + 33], [TX + 4, LT + 29], [TX - 3, LT + 36], [TX - 9, LT + 28], [TX - 14, LT + 31]], [{ offset: 0, color: '#4a5870' }, { offset: 0.6, color: '#3a4352' }, { offset: 0.9, color: '#7a5a4a' }, { offset: 1, color: '#ffb577' }], TX - 14, TX + 15));
  for (const [x1, y1, x2, y2] of [[-10, 3, -6, 30], [-3, 3, -1, 34], [4, 3, 6, 30], [10, 3, 11, 27]]) add(line('tower', [[TX + x1, LT + y1], [TX + x2, LT + y2]], '#10131b', 1.3, { opacity: 0.8 }));
  for (const [x1, y1, x2, y2] of [[-8, 5, -5, 24], [6, 6, 8, 22]]) add(line('tower', [[TX + x1, LT + y1], [TX + x2, LT + y2]], C.haze, 1.1, { opacity: 0.35 })); // salt crust
  add(line('tower', [[TX - 15, LT + 12], [TX + 15, LT + 14]], '#1a1d26', 1.3, { opacity: 0.9 }));
  add(line('tower', [[TX - 15, LT + 22], [TX + 15, LT + 21]], '#1a1d26', 1.3, { opacity: 0.9 }));
  // roof, finial and lightning rod
  add(fill('tower', poly([[TX - 22, LT + 1], [TX + 22, LT + 1], [TX + 3, LT - 22], [TX - 3, LT - 22]]), '#0b0d13'));
  add(hg('tower', [[TX - 22, LT + 1], [TX + 22, LT + 1], [TX + 3, LT - 22], [TX - 3, LT - 22]], [{ offset: 0, color: '#2a3550' }, { offset: 0.55, color: '#0d0f16' }, { offset: 0.88, color: '#3a2a2a' }, { offset: 1, color: '#ffa860' }], TX - 22, TX + 22));
  add(line('tower', [[TX + 22, LT + 1], [TX + 3, LT - 22]], '#ffc58a', 1.6, { opacity: 0.95 }));
  add(fill('tower', ellipse(TX, LT - 24, 3.4, 3.4), '#0b0d13'));
  add(line('tower', [[TX, LT - 26], [TX, LT - 62]], '#0b0d13', 1.4));
  add(line('tower', [[TX + 0.8, LT - 26], [TX + 0.8, LT - 60]], '#ffc58a', 0.7, { opacity: 0.7 }));
  // eaves lip
  add(line('tower', [[TX - 24, LT + 2], [TX + 24, LT + 2]], '#0b0d13', 2.6));
  add(line('tower', [[TX + 24, LT + 2], [TX + 12, LT + 2]], '#ffb577', 1.2, { opacity: 0.9 }));
  // a few gulls against the glow
  for (const [gx, gy, gs] of [[1262, 296, 7], [1286, 276, 5], [1238, 318, 6], [1460, 258, 5], [1486, 280, 4]]) {
    add(line('tower', [[gx - gs, gy + 1], [gx - gs * 0.4, gy - gs * 0.45], [gx, gy]], '#0b0d13', 1.5, { smooth: true }));
    add(line('tower', [[gx, gy], [gx + gs * 0.4, gy - gs * 0.5], [gx + gs, gy + 1]], '#0b0d13', 1.5, { smooth: true }));
  }
  // lamp-room bloom on the sky behind, keeping the silhouette dark
}
// widen the tower about its axis (x only): heavier silhouette, same heights
for (let i = towerStart; i < S.length; i++) {
  const st = S[i], X = (x) => Math.round((TX + (x - TX) * TS) * 10) / 10;
  if (st.layer !== 'tower') continue;
  if (Array.isArray(st.points)) st.points = st.points.map(([x, y]) => [X(x), y]);
  if (st.cx != null) st.cx = X(st.cx);
  if (st.rx != null) st.rx = Math.round(st.rx * TS * 10) / 10;
  if (st.x0 != null && st.type) { st.x0 = X(st.x0); st.x1 = X(st.x1); }
  if (st.shape === 'rectangle') { const x1 = X(st.x + st.width); st.x = X(st.x); st.width = Math.round((x1 - st.x) * 10) / 10; }
}
add(b.flatten());

// =============================================================== STAGE C: Tern, the cargo crawler
const vx = 590, vy = 915;
const D = [121, 70];
const TERN_L = [SUN[0], SUN[1]];
const part = (f) => ({ x: 0, ...f });
const tr = (f) => [D[0] * f, D[1] * f];
const trackW = 34, trackH = 56;
const trackL = { x: vx, baseY: vy, w: trackW, h: trackH, d: D };
const trackR = { x: vx + 124, baseY: vy, w: trackW, h: trackH, d: D };
const bodyY = vy - 62;
// cast sheet: a low flat cargo slab (about 1.1 m) with the cab raised at the front end (1.45 m), mast to 2.4 m
const cargo = { x: vx + 6 + D[0] * 0.38, baseY: bodyY - D[1] * 0.38, w: 146, h: 34, d: [D[0] * 0.62, D[1] * 0.62], taper: 0 };
const cab = { x: vx + 8, baseY: bodyY, w: 142, h: 68, d: [D[0] * 0.4, D[1] * 0.4], taper: 5 };
const CF = K.extrudedBox(cargo), AF = K.extrudedBox(cab), TRR = K.extrudedBox(trackR), TRL = K.extrudedBox(trackL);
const keyD = [-0.92, 0.39];
// light logic made explicit: faces turned from the sun take the cool dusk fill, faces toward it take warm sun
const shadeFaces = (name, F, o = {}) => [
  L(name + '-shade', { blendMode: 'multiply' }), fill(name + '-shade', poly(F.front), mix(C.skS, C.ink, 0.25), { opacity: o.cool ?? 0.5 }),
  L(name + '-warm', { blendMode: 'screen' }), fill(name + '-warm', poly(F.side), '#d9733a', { opacity: o.warm ?? 0.3 }),
  ...(F.top ? [fill(name + '-warm', poly(F.top), '#ffb06a', { opacity: o.top ?? 0.22 })] : []),
];

// -- shadows, occlusion, wet reflection
// every cast shadow is projected from world coordinates along the one sun direction (away from the sun point), so
// the Tern, the keeper, the mast and the posts all point the same way and the deck reads the key light.
const foot = [[vx, vy], [vx + 158, vy], [vx + 158 + D[0], vy - D[1]], [vx + D[0], vy - D[1]]];
const [fFL, fFR, fBR, fBL] = foot.map(unp);
const along = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
const ternShadowPts = [];
for (const [t, h] of [[0, 1.45], [0.42, 1.45], [0.45, 1.12], [1, 1.12]]) for (const [a, c] of [[fFL, fBL], [fFR, fBR]]) { const p = along(a, c, t); ternShadowPts.push(shp(p[0], p[1], h)); }
for (const q of foot) ternShadowPts.push(q);
const ternShadow = K.shadowHull(ternShadowPts, [0, 0]);
add(K.castShadow({ points: ternShadow, color: '#2c2a40', contact: [vx + 80, vy], name: 'tern-cast', far: { blur: 9, opacity: 0.8 }, near: { blur: 4, scale: 0.55, opacity: 0.9 }, budget: b }));
add(K.occlusion({ points: K.shadowHull(foot.map(([x, y]) => [x, y]), [-14, 6]), blur: 5, name: 'tern-occl', budget: b }));
// mast and work-lamp shadow: a thin hard wedge from the mast foot
const mastGnd = [vx + 22 + D[0] * 0.28, vy - D[1] * 0.28 - 4], [mX, mZ] = unp(mastGnd), mTip = shp(mX, mZ, 2.4);
add(L('mast-shadow', { blendMode: 'multiply' }));
add(line('mast-shadow', [mastGnd, mTip], '#0b0a14', 3.2, { opacity: 0.8 }));
add(line('mast-shadow', [shp(mX - 0.25, mZ, 1.9), shp(mX + 0.25, mZ, 1.9)], '#0b0a14', 2, { opacity: 0.8 }));
add(blur('mast-shadow', 1.6));
// the keeper's shadow (the keeper stands at KX, KF, declared with the figure below): drawn here so it lies under the Tern layers
const KX = 806, KF = 920, KH = 1.75 * ppm(KF);
{
  const [kX, kZ] = unp([KX, KF]), P = [];
  for (const [h, w] of [[0, 0.3], [0.9, 0.2], [1.5, 0.27], [1.78, 0.13]]) for (const sg of [-1, 1]) P.push(shp(kX + sg * w, kZ, h));
  P.push(...K.ellipsePts(KX, KF, 0.3 * KH / 7.5 * 1.3, 4, 16));
  add(L('keeper-cast', { blendMode: 'multiply' }), fill('keeper-cast', poly(K.shadowHull(P, [0, 0])), '#0b0a14', { opacity: 0.8 }));
  add(blur('keeper-cast', 1.6));
}
// reflections in the wet road
add(L('tern-refl'));
{
  const gl = [{ offset: 0, color: rgba('#1a2a30', 200) }, { offset: 1, color: rgba('#3a4a5a', 0) }];
  add(K.vGradient({ layer: 'tern-refl', y0: vy, y1: vy + 105, points: rect(vx + 6, vy, 150, 105), stops: [{ offset: 0, color: rgba(mix(C.sigS, C.ink, 0.5), 215) }, { offset: 0.5, color: rgba(mix(C.sig, C.skS, 0.5), 110) }, { offset: 1, color: rgba('#3a4a5a', 0) }] }));
  add(K.vGradient({ layer: 'tern-refl', y0: vy, y1: vy + 80, points: rect(vx - 2, vy, 38, 80), stops: gl }));
  add(K.vGradient({ layer: 'tern-refl', y0: vy, y1: vy + 80, points: rect(vx + 122, vy, 38, 80), stops: gl }));
  add(K.vGradient({ layer: 'tern-refl', y0: vy, y1: vy + 130, points: rect(vx + 40, vy + 4, 7, 130), stops: [{ offset: 0, color: rgba('#9aa7b0', 120) }, { offset: 1, color: rgba('#9aa7b0', 0) }] }));
  add(K.vGradient({ layer: 'tern-refl', y0: vy, y1: vy + 60, points: rect(vx + 14, vy + 14, 28, 60), stops: [{ offset: 0, color: rgba('#ffb14a', 190) }, { offset: 1, color: rgba('#ffb14a', 0) }] })); // headlamp streak
  add(blur('tern-refl', 3));
  const R = rnd(71);
  for (let i = 0; i < 26; i++) { const y = vy + 4 + i * 4, x = vx + R() * 120; add(line('tern-refl', [[x, y], [x + 60 + R() * 90, y + (R() - 0.5)]], '#c7b8a8', 1 + R() * 1.4, { opacity: 0.1 + R() * 0.14 })); }
}
add(b.flatten());

// -- tracks (rubber), undercarriage
add(L('under'));
add(fill('under', poly([[vx + 18, vy - 6], [vx + 140, vy - 6], [vx + 140 + D[0] * 0.8, vy - 6 - D[1] * 0.8], [vx + 18 + D[0] * 0.5, vy - 6 - D[1] * 0.5]]), '#0b0d12'));
add(K.litBox({ layer: 'trk-l', box: trackL, light: TERN_L, base: '#2f3238', key: KEY, fill: FILL, bevel: false, budget: b }));
add(K.litBox({ layer: 'trk-r', box: trackR, light: TERN_L, base: '#383b43', key: KEY, fill: FILL, bevel: true, budget: b }));
add(shadeFaces('trkr', TRR, { cool: 0.4, warm: 0.25 }));
add(L('trk-detail'));
{
  // tread cleats on the right track's outer face and on the front faces
  const Sd = TRR.side;
  for (let i = 0; i <= 26; i++) {
    const f = i / 26, a = lerp(Sd[0], Sd[1], f), c2 = lerp(Sd[3], Sd[2], f);
    add(line('trk-detail', [a, c2], '#08090c', 1.7, { opacity: 0.75 }));
    add(line('trk-detail', [[a[0] + 1.6, a[1] - 0.5], [c2[0] + 1.6, c2[1] - 0.5]], '#9a8f8a', 0.9, { opacity: 0.33 }));
  }
  // road wheels, idler and sprocket as sheared ellipses on the side face
  const wheel = (c, rho, base) => {
    const ax = [50.4 * rho, -29.2 * rho], ay = [0, -88 * rho];
    const pts = Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return [c[0] + Math.cos(t) * ax[0] + Math.sin(t) * ay[0], c[1] + Math.cos(t) * ax[1] + Math.sin(t) * ay[1]]; });
    return { pts, c };
  };
  for (let i = 0; i < 6; i++) {
    const f = 0.1 + 0.16 * i, c = lerp(lerp(Sd[0], Sd[1], f), lerp(Sd[3], Sd[2], f), 0.45), w = wheel(c, i === 0 || i === 5 ? 0.25 : 0.22);
    add(K.litForm({ layer: 'trk-detail', points: w.pts, light: SUN, base: '#4e525d', key: KEY, fill: FILL, create: false, mode: 'radial' }));
    add(fill('trk-detail', poly(K.scalePts(w.pts, 0.38, w.c)), '#14161c'));
    add(line('trk-detail', K.scalePts(w.pts, 1.02, w.c).filter((p) => p[0] > w.c[0] + 2 && p[1] < w.c[1] + 4), '#ffb577', 1.1, { opacity: 0.7 }));
  }
  // front-face cleat lines (track end)
  for (const T of [TRL, TRR]) for (let k = 1; k < 5; k++) { const y = T.front[0][1] - k * 9; add(line('trk-detail', [[T.front[0][0] + 2, y], [T.front[1][0] - 2, y]], '#08090c', 1.5, { opacity: 0.7 })); }
  add(line('trk-detail', [TRR.front[1], TRR.front[2]], '#ffb577', 1.3, { opacity: 0.6 }));
}
// salt-rusted track guards (fenders)
add(L('guards'));
{
  const g = (T, col) => {
    const f = T.top;
    return [f[0], f[1], f[2], f[3]];
  };
  const fenderR = { x: vx + 122, baseY: vy - trackH + 6, w: 38, h: 9, d: D };
  const fenderL = { x: vx - 4, baseY: vy - trackH + 6, w: 38, h: 9, d: D };
  add(K.litBox({ layer: 'fender-l', box: fenderL, light: TERN_L, base: mix(C.rust, C.rustS, 0.3), key: KEY, fill: FILL, bevel: false, budget: b }));
  add(K.litBox({ layer: 'fender-r', box: fenderR, light: TERN_L, base: mix(C.rust, C.rustS, 0.2), key: KEY, fill: FILL, bevel: true, streaks: 40, seed: 5, budget: b }));
}
add(b.flatten());

// -- cargo block (tarp bundle on a steel bed), then cab
add(L('hull-bg'));
add(fill('hull-bg', poly([[vx + 4, bodyY + 2], [vx + 152, bodyY + 2], [vx + 152 + 6, bodyY - 6], [vx + 4, bodyY - 6]]), '#0b0d12', { opacity: 0.6 }));
add(K.litBox({ layer: 'cargo', box: cargo, light: TERN_L, base: mix(mix(C.sig, C.sk, 0.2), C.sigS, 0.4), key: KEY, fill: FILL, streaks: 24, seed: 14, bounce: { at: [vx + 100, bodyY + 6], r: 140, color: '#7a8a96', opacity: 0.4 }, budget: b }));
// weathering on the cargo faces: rust bloom, chipped paint, grime
add(L('cargo-wear', { blendMode: 'normal', clipToBelow: true }));
{
  const R = rnd(81);
  for (const f of [CF.side, CF.front, CF.top]) {
    const bb = K.bbox(f);
    for (let i = 0; i < 75; i++) {
      const x = bb.x0 + R() * bb.w, y = bb.y0 + (0.35 + R() * 0.65) * bb.h;
      if (!K.pointInPoly([x, y], f)) continue;
      add(fill('cargo-wear', ellipse(x, y, 4 + R() * 12, 2.5 + R() * 6), R() > 0.2 ? mix(C.rust, C.rustS, R()) : mix(C.sigS, C.haze, 0.55), { opacity: 0.35 + R() * 0.4 }));
    }
    for (let i = 0; i < 16; i++) { // rust drips from seams
      const x = bb.x0 + R() * bb.w, y = bb.y0 + R() * bb.h * 0.5;
      if (!K.pointInPoly([x, y], f)) continue;
      add(line('cargo-wear', [[x, y], [x + (R() - 0.5) * 2, y + 10 + R() * 26]], mix(C.rust, C.rustS, 0.4), 1 + R() * 1.6, { opacity: 0.4 + R() * 0.3 }));
    }
  }
  add(blur('cargo-wear', 0.6));
}
add(shadeFaces('cargo', CF, { cool: 0.55, warm: 0.16, top: 0.1 }));
add(L('cargo-detail'));
{
  const S2 = CF.side, F2 = CF.front, T2 = CF.top;
  // panel seams and rivets on the side face
  for (let i = 1; i < 4; i++) { const f = i / 4; add(line('cargo-detail', [lerp(S2[0], S2[1], f), lerp(S2[3], S2[2], f)], '#0b1417', 1.3, { opacity: 0.7 })); add(line('cargo-detail', [lerp(S2[0], S2[1], f + 0.012), lerp(S2[3], S2[2], f + 0.012)], '#ffd0a0', 0.8, { opacity: 0.3 })); }
  for (let i = 0; i < 26; i++) { const f = (i + 0.5) / 26, a = lerp(lerp(S2[3], S2[2], f), lerp(S2[0], S2[1], f), 0.08); add(line('cargo-detail', [a, [a[0] + 0.5, a[1]]], '#e8c9a4', 1.7, { opacity: 0.6 })); }
  // straps: two dark nylon bands wrapped across the side face with grey buckles (cast sheet), flat steel deck on top
  for (const f of [0.34, 0.62]) {
    const a0 = lerp(S2[3], S2[0], f), a1 = lerp(S2[2], S2[1], f);
    add(line('cargo-detail', [a0, a1], mix(C.oilS, C.ink, 0.45), 5, { opacity: 0.9 }));
    add(line('cargo-detail', [[a0[0], a0[1] - 2.4], [a1[0], a1[1] - 2.4]], '#7b8a55', 0.8, { opacity: 0.35 }));
    const bk = lerp(a0, a1, 0.3 + f * 0.2);
    add(fill('cargo-detail', poly(rect(bk[0] - 5, bk[1] - 4, 10, 8)), '#8a8e96', { opacity: 0.9 }));
  }
  // deck lip: a thin raised rail around the cargo roof, no load on it
  add(line('cargo-detail', [CF.top[0], CF.top[1], CF.top[2], CF.top[3], CF.top[0]], '#10161e', 1.6, { opacity: 0.8 }));
  add(line('cargo-detail', [lerp(CF.top[3], CF.top[0], 0.06), lerp(CF.top[2], CF.top[1], 0.06)], '#9fb2b8', 1, { opacity: 0.4 }));
}
add(b.flatten());

// cab with windshield, headlamps and work lamp
add(K.litBox({ layer: 'cab', box: cab, light: TERN_L, base: mix(mix(C.sig, C.sk, 0.2), C.sigS, 0.05), key: KEY, fill: FILL, streaks: 70, seed: 33, bounce: { at: [vx + 80, bodyY + 4], r: 120, color: '#7a8a96', opacity: 0.35 }, budget: b }));
add(shadeFaces('cab', AF, { cool: 0.5 }));
add(L('cab-detail'));
{
  const F = AF.front, S3 = AF.side, T3 = AF.top;
  // windshield on the front face: dark glass reflecting the horizon glow
  const gl = [lerp(F[3], F[2], 0.08), lerp(F[2], F[3], 0.08)];
  const wx0 = F[3][0] + 10, wx1 = F[2][0] - 10, wy0 = F[3][1] + 7, wy1 = F[3][1] + 36;
  const glass = [[wx0 + 3, wy0 + 2], [wx1 - 3, wy0 + 2], [wx1, wy1], [wx0, wy1]];
  add(vg('cab-detail', glass, [{ offset: 0, color: '#d98c5a' }, { offset: 0.4, color: '#7a6670' }, { offset: 1, color: '#15202a' }]));
  add(line('cab-detail', [[wx0 + 3, wy0 + 2], [wx1 - 3, wy0 + 2], [wx1, wy1], [wx0, wy1], [wx0 + 3, wy0 + 2]], '#0b0d12', 2.2));
  add(line('cab-detail', [[(wx0 + wx1) / 2, wy0 + 2], [(wx0 + wx1) / 2, wy1]], '#0b0d12', 1.6));
  add(line('cab-detail', [[wx0 + 12, wy1 - 1], [wx0 + 50, wy0 + 6]], '#ffe3bc', 1, { opacity: 0.5 }));
  // grille / bumper
  add(fill('cab-detail', poly(rect(F[0][0] + 34, F[0][1] - 28, F[1][0] - F[0][0] - 68, 17)), '#0b0d12'));
  for (let x = F[0][0] + 38; x < F[1][0] - 36; x += 5) add(line('cab-detail', [[x, F[0][1] - 27], [x, F[0][1] - 12]], '#4c5a66', 1.1, { opacity: 0.8 }));
  add(fill('cab-detail', poly(rect(F[0][0] + 4, F[0][1] - 8, F[1][0] - F[0][0] - 8, 7)), mix(C.rustS, C.ink, 0.3)));
  add(line('cab-detail', [[F[0][0] + 4, F[0][1] - 8], [F[1][0] - 4, F[0][1] - 8]], '#e8904a', 1.1, { opacity: 0.6 }));
  // headlamps: round glass with gold-warm filament, set in dark bezels
  for (const hx of [F[0][0] + 16, F[1][0] - 16]) {
    add(fill('cab-detail', ellipse(hx, F[0][1] - 20, 7, 7), '#0b0d12'));
    add(fill('cab-detail', ellipse(hx, F[0][1] - 20, 5, 5), '#d9b078'));
    add(fill('cab-detail', ellipse(hx, F[0][1] - 20, 2.4, 2.4), '#f3dcae'));
  }
  // cab side window and door seam on the lit side
  const sw = [lerp(S3[3], S3[2], 0.2), lerp(S3[3], S3[2], 0.78)];
  add(fill('cab-detail', poly([[sw[0][0], sw[0][1] + 7], [sw[1][0], sw[1][1] + 7], [sw[1][0], sw[1][1] + 32], [sw[0][0], sw[0][1] + 32]]), '#10161e'));
  add(line('cab-detail', [[sw[0][0], sw[0][1] + 5], [sw[1][0], sw[1][1] + 5]], '#ffb577', 1.1, { opacity: 0.55 }));
  add(line('cab-detail', [lerp(S3[0], S3[1], 0.5), lerp(S3[3], S3[2], 0.5)], '#0b1417', 1.3, { opacity: 0.7 }));
  // roof rack and work lamp bar
  add(line('cab-detail', [lerp(T3[3], T3[2], 0.1), lerp(T3[0], T3[1], 0.1)], '#10131a', 1.6));
  add(line('cab-detail', [T3[3], T3[0]], '#ffc58a', 1.2, { opacity: 0.7 }));
  // wear on the cab: rust from the lower edge and paint chips
  const R = rnd(91);
  for (let i = 0; i < 22; i++) {
    const f = F, x = f[0][0] + R() * (f[1][0] - f[0][0]), y = f[0][1] - 18 - R() * 40;
    add(fill('cab-detail', ellipse(x, y, 2 + R() * 4, 1 + R() * 2), mix(C.rust, C.rustS, R()), { opacity: 0.25 + R() * 0.3 }));
  }
}
// round 3 form pass: the machine is back-lit, so the front faces fall into core shadow, the roof of the cab is
// shaded by the cargo block, and a thin warm rim runs along the sun-side edges
add(L('tern-core', { blendMode: 'multiply' }));
{
  const cool = [{ offset: 0, color: rgba('#3a4a72', 40) }, { offset: 0.55, color: rgba('#1c2440', 150) }, { offset: 1, color: rgba('#0e1226', 235) }];
  for (const F of [AF.front, CF.front]) {
    add(K.vGradient({ layer: 'tern-core', y0: F[3][1], y1: F[0][1], points: F, stops: cool, opacity: 0.55 }));
    add(K.hGradient({ layer: 'tern-core', x0: F[0][0], x1: F[1][0], y: F[0][1], points: F, stops: [{ offset: 0, color: rgba('#0e1226', 200) }, { offset: 0.6, color: rgba('#1c2440', 40) }, { offset: 1, color: rgba('#1c2440', 0) }], opacity: 0.8 }));
  }
  // side faces: darkest where they turn away from the sun at the near edge, opening up toward the far end
  for (const F of [AF.side, CF.side]) {
    add(K.hGradient({ layer: 'tern-core', x0: F[0][0], x1: F[1][0], y: F[0][1], points: F, stops: [{ offset: 0, color: rgba('#161c34', 170) }, { offset: 0.5, color: rgba('#2a3350', 40) }, { offset: 1, color: rgba('#2a3350', 0) }], opacity: 0.8 }));
  }
  // the cab roof is the highest plane and gets the open sky: a cool gradient, darker on the far side, so it reads as a lit plane
  add(K.vGradient({ layer: 'tern-core', y0: AF.top[3][1], y1: AF.top[0][1], points: AF.top, stops: [{ offset: 0, color: rgba('#1c2440', 150) }, { offset: 1, color: rgba('#3a4a72', 10) }], opacity: 0.7 }));
  // side faces also darken toward the deck (occlusion under the body), the front faces most of all
  for (const F of [AF.front, AF.side, CF.side]) add(K.vGradient({ layer: 'tern-core', y0: F[3][1], y1: F[0][1], points: F, stops: [{ offset: 0, color: rgba('#0e1226', 0) }, { offset: 0.65, color: rgba('#0e1226', 40) }, { offset: 1, color: rgba('#0a0c18', 190) }], opacity: 0.75 }));
  // cargo roof faces the open sky but is salt-dulled: pull it down so the deck is not a pale slab
  add(fill('tern-core', poly(CF.top), '#1c2a44', { opacity: 0.58 }));
  // cargo cast onto its own bed rail and a dark seam where cab meets cargo
  add(line('tern-core', [CF.front[0], CF.front[1]], '#0a0c16', 3, { opacity: 0.8 }));
}
add(blur('tern-core', 1.2));
// bounce: the pale wet deck throws a cool grey-lilac light up under the lower edge of every face
add(L('tern-bounce', { blendMode: 'screen' }));
for (const [F, o] of [[AF.front, 0.5], [AF.side, 0.55], [CF.side, 0.5]]) { const bb = K.bbox(F); add(K.vGradient({ layer: 'tern-bounce', y0: bb.y1 - 16, y1: bb.y1, points: F, stops: [{ offset: 0, color: rgba('#9aa4c0', 0) }, { offset: 1, color: rgba('#a8b0c8', 150) }], opacity: o })); }
add(blur('tern-bounce', 1));
add(L('tern-rim', { blendMode: 'screen' }));
{
  const rim = (a, c, w, o) => add(line('tern-rim', [a, c], '#ffc27a', w, { opacity: o }));
  rim(CF.top[1], CF.top[2], 2.2, 0.95); rim(CF.side[1], CF.side[2], 2.2, 0.9); rim(CF.top[2], CF.top[3], 1.6, 0.8);
  rim(AF.top[1], AF.top[2], 2, 0.9); rim(AF.side[1], AF.side[2], 2, 0.9); rim(AF.top[0], AF.top[1], 1.4, 0.6);
  rim(AF.front[1], AF.front[2], 1.8, 0.85); rim(CF.front[1], CF.front[2], 1.6, 0.7);
  // warm sun wash on the lit side faces
  add(K.hGradient({ layer: 'tern-rim', x0: AF.side[0][0], x1: AF.side[1][0], y: AF.side[0][1], points: AF.side, stops: [{ offset: 0, color: rgba('#f08a3c', 0) }, { offset: 1, color: rgba('#ff9d4a', 150) }], opacity: 0.6 }));
  add(K.hGradient({ layer: 'tern-rim', x0: CF.side[0][0], x1: CF.side[1][0], y: CF.side[0][1], points: CF.side, stops: [{ offset: 0, color: rgba('#f08a3c', 0) }, { offset: 1, color: rgba('#ff9d4a', 150) }], opacity: 0.6 }));
}
add(blur('tern-rim', 0.8));
add(b.flatten());

// antenna mast (cab roof, rear-left, as on the cast sheet) and the work lamp, a cylinder on the cab roof facing forward
const rf = (T, u, v) => lerp(lerp(T[0], T[1], u), lerp(T[3], T[2], u), v);   // point on the cab roof: u across, v back
const mastBase = rf(AF.top, 0.2, 0.62);
const mastTop = [mastBase[0] - 1, mastBase[1] - 0.95 * ppm(mastBase[1] + 100)];
add(L('mast'));
{
  const pts = K.capsulePts(mastBase, mastTop, 3, 2, 8);
  add(K.metal({ layer: 'mast', points: pts, axis: 'h', bands: ['#2c3138', '#6a737f', '#b5ad9f', '#8a929c', '#4a535e', '#262b32'], streaks: 30, seed: 3, spec: false, create: false }));
  add(line('mast', [[mastBase[0] + 2.4, mastBase[1]], [mastTop[0] + 1.6, mastTop[1]]], '#ffb577', 1, { opacity: 0.8 }));
  for (const [t, hw2] of [[0.45, 20], [0.66, 14]]) { const y = mastBase[1] + (mastTop[1] - mastBase[1]) * t, x = mastBase[0] + (mastTop[0] - mastBase[0]) * t; add(line('mast', [[x - hw2, y], [x + hw2, y]], '#10131a', 1.6)); add(line('mast', [[x + 1, y - 0.6], [x + hw2, y - 0.6]], '#ffb577', 0.8, { opacity: 0.6 })); }
  add(line('mast', [[mastTop[0], mastTop[1]], [mastTop[0] - 2, mastTop[1] - 22]], '#10161e', 1.2));
  // guy wires from the cross-bar down to the cargo roof corners (cast sheet)
  const gy = mastBase[1] + (mastTop[1] - mastBase[1]) * 0.66, gx = mastBase[0] + (mastTop[0] - mastBase[0]) * 0.66;
  add(line('mast', [[gx - 9, gy], [CF.top[3][0] + 10, CF.top[3][1] + 2]], '#10131a', 0.9, { opacity: 0.75 }));
  add(line('mast', [[gx + 9, gy], [CF.top[2][0] - 10, CF.top[2][1] + 2]], '#10131a', 0.9, { opacity: 0.75 }));
  // work lamp: a short metal cylinder with its axis along the vehicle, lens toward the camera, on a post at the front of the cab roof
  const lc = rf(AF.top, 0.56, 0.24), lens = [lc[0] - 2, lc[1] - 11], back = [lens[0] + 22, lens[1] - 11];
  var lampAt = lens;
  add(fill('mast', poly(rect(lc[0] - 4, lc[1] - 11, 8, 11)), '#15171c'));
  const cyl = K.capsulePts(back, lens, 9, 9, 10);
  add(K.metal({ layer: 'lampcyl', points: cyl, axis: 'v', bands: ['#1c1f26', '#7c8590', '#4e5660', '#23272e'], streaks: 20, seed: 9, spec: false }));
  add(line('mast', [[back[0] + 6, back[1] - 8], [lens[0] + 6, lens[1] - 8]], '#ffb577', 1.2, { opacity: 0.8 }));
  add(L('lamplens'));
  add(fill('lamplens', ellipse(lens[0], lens[1], 8.5, 9.5), '#1a1c21'));
  add(fill('lamplens', ellipse(lens[0] - 0.5, lens[1], 6.4, 7.4), '#e0a24e'));
  add(fill('lamplens', ellipse(lens[0] - 1, lens[1] - 0.5, 3.2, 3.8), '#ffeec0'));
}
add(b.flatten());

// =============================================================== STAGE D: the keeper, foreground metal, rubble
add(K.human({ cx: KX, floorY: KF, height_px: KH, pose: 'stand', hood: true, light: SUN, key: KEY, fill: FILL, palette: { coat: '#2e3524', trousers: '#1c1d20', skin: '#8a6a58', hair: '#2a2320' }, budget: b }));
// form pass: the keeper is back-lit, so the whole left (camera-left, away from the sun) falls into a cool core shadow and only
// the sun-side edge keeps warm light; a grey-blue bounce from the wet deck lifts the hem and boots
{
  const u = KH / 7.5, X = (d) => KX + d * u, Y = (hs) => KF - hs * u;
  const torso = [[0.26, 6.12], [0.95, 5.92], [1.05, 5.5], [0.86, 4.95], [0.7, 4.3], [0.88, 2.4], [-0.88, 2.4], [-0.7, 4.3], [-0.86, 4.95], [-1.05, 5.5], [-0.95, 5.92], [-0.26, 6.12]].map(([dx, hs]) => [X(dx), Y(hs)]);
  const legs = [[X(-0.62), Y(2.6)], [X(0.62), Y(2.6)], [X(0.5), KF + 1], [X(-0.55), KF + 1]];
  const hood = K.ellipsePts(KX, Y(7.0), 0.6 * u, 0.68 * u, 40);
  const core = [{ offset: 0, color: rgba('#0f1628', 235) }, { offset: 0.5, color: rgba('#26345a', 150) }, { offset: 0.82, color: rgba('#5a6488', 45) }, { offset: 1, color: rgba('#ffffff', 0) }];
  add(L('keeper-form', { blendMode: 'multiply' }));
  for (const pts of [torso, legs, hood]) add(K.hGradient({ layer: 'keeper-form', x0: X(-1.15), x1: X(1.15), y: Y(4), points: pts, stops: core }));
  add(L('keeper-bounce', { blendMode: 'screen' }));
  add(K.vGradient({ layer: 'keeper-bounce', y0: Y(3.0), y1: KF, points: [[X(-0.88), Y(3.0)], [X(0.88), Y(3.0)], [X(0.6), KF], [X(-0.6), KF]], stops: [{ offset: 0, color: rgba('#8a98a8', 0) }, { offset: 1, color: rgba('#8a98a8', 50) }] }));
}
add(b.flatten());
add(L('keeper-detail'));
{
  const u = KH / 7.5, y = (hs) => KF - hs * u;
  // satchel on the hip (rust canvas), strap, belt hooks, head lamp
  const sat = K.roundedBoxPts(KX + 0.5 * u, y(4.4), 0.95 * u, 0.9 * u, 3);
  add(K.litForm({ layer: 'keeper-detail', points: sat, light: SUN, base: mix(C.rustS, C.ink, 0.25), key: KEY, fill: FILL, create: false }));
  add(line('keeper-detail', [[KX - 0.8 * u, y(5.9)], [KX + 0.9 * u, y(4.3)]], '#1a1914', 1.8, { opacity: 0.8 }));
  add(line('keeper-detail', [[KX - 0.8 * u, y(3.7)], [KX + 0.8 * u, y(3.7)]], '#16140f', 2, { opacity: 0.8 }));
  add(line('keeper-detail', [[KX + 0.82 * u, y(5.5)], [KX + 0.82 * u, y(2.6)]], '#ffc07a', 1.3, { opacity: 0.75 })); // sun rim on the coat edge
  add(line('keeper-detail', [[KX + 0.39 * u, y(7.5)], [KX + 0.5 * u, y(6.8)]], '#ffc07a', 1.2, { opacity: 0.7 }));
  add(fill('keeper-detail', ellipse(KX + 0.24 * u, y(7.62), 0.075 * u, 0.065 * u), '#ffe9b0')); // head lamp on the hood brow
  // readable silhouette: hard sun rim down the whole right side (hood, shoulder, arm, coat, leg) and a pale sky edge on the left shoulder
  add(line('keeper-detail', [[KX + 0.5 * u, y(7.45)], [KX + 0.6 * u, y(7.0)], [KX + 0.5 * u, y(6.6)]], '#ffd596', 2.2, { smooth: true, opacity: 0.95 }));
  add(line('keeper-detail', [[KX + 0.95 * u, y(5.95)], [KX + 1.08 * u, y(5.4)], [KX + 1.14 * u, y(4.5)], [KX + 1.08 * u, y(3.6)]], '#ffcf8c', 2.4, { smooth: true, opacity: 0.9 }));
  add(line('keeper-detail', [[KX + 0.86 * u, y(3.9)], [KX + 0.88 * u, y(2.5)]], '#ffbf78', 2, { opacity: 0.7 }));
  add(line('keeper-detail', [[KX - 0.55 * u, y(7.3)], [KX - 0.62 * u, y(6.9)]], '#9db7d0', 1.6, { opacity: 0.7 }));
  add(line('keeper-detail', [[KX - 0.95 * u, y(5.9)], [KX - 1.06 * u, y(5.3)], [KX - 1.1 * u, y(4.4)]], '#7f9fc0', 1.8, { smooth: true, opacity: 0.75 }));
  add(line('keeper-detail', [[KX + 0.58 * u, y(2.2)], [KX + 0.52 * u, y(0.4)]], '#ffb870', 1.6, { opacity: 0.65 })); // leg rim
  // ranging pole, 2.0 m, banded every 0.5 m (rust / paper), planted beside him: a diegetic scale rule
  const ppmK = KH / 1.75, pxp = KX - 46, pTop = KF - 2.0 * ppmK;
  for (let i = 0; i < 4; i++) {
    const y0 = KF - (i + 1) * 0.5 * ppmK, y1 = KF - i * 0.5 * ppmK;
    add(fill('keeper-detail', poly([[pxp - 3, y0], [pxp + 3, y0], [pxp + 3, y1], [pxp - 3, y1]]), i % 2 === 0 ? C.rust : C.paper));
  }
  add(line('keeper-detail', [[pxp + 3, pTop], [pxp + 3, KF]], '#ffcf8c', 1.4, { opacity: 0.85 }));
  add(line('keeper-detail', [[pxp - 3, pTop], [pxp - 3, KF]], '#1a1a1e', 1.2, { opacity: 0.6 }));
  add(fill('keeper-detail', ellipse(pxp, KF, 9, 3), '#14161c', { opacity: 0.55 }));
}
// keeper reflection in the wet road
add(L('keeper-refl'));
add(K.vGradient({ layer: 'keeper-refl', y0: KF, y1: KF + KH * 0.7, points: rect(KX - 28, KF, 56, KH * 0.7), stops: [{ offset: 0, color: rgba('#23291e', 190) }, { offset: 1, color: rgba('#3a4a5a', 0) }], opacity: 0.8 }));
add(blur('keeper-refl', 3));

// drowned steel piles of an old jetty, lit rust on the sun side
{
  add(K.castShadow({ points: K.shadowHull([[1640, 1008], [1670, 1008], [1670, 1016], [1640, 1016]], [-180, 70]), color: '#2a2634', contact: [1655, 1010], name: 'pile-cast', far: { blur: 10 }, near: { blur: 4 }, budget: b }));
  const piles = [[1655, 1006, 190, 7, 30], [1724, 1022, 276, -9, 32], [1812, 1002, 148, 4, 28]];
  const R = rnd(131);
  piles.forEach(([x, yb, h, lean, w], i) => {
    const pts = [[x - w / 2, yb], [x + w / 2, yb], [x + w / 2 - 2 + lean, yb - h], [x - w / 2 + 2 + lean, yb - h + (i === 1 ? 14 : 0)]];
    add(K.metal({ layer: 'pile' + i, points: pts, axis: 'h', bands: [[0, '#140d0d'], [0.18, '#2d1714'], [0.4, '#582a20'], [0.58, '#44221d'], [0.8, '#8a4528'], [0.94, '#e08a50'], [1, '#1a100e']], streaks: 60, seed: 10 + i, spec: false, budget: b }));
    add(L('pile-det' + i));
    for (let k = 0; k < 7; k++) { const y = yb - 20 - R() * (h - 30), xx = x - w / 2 + R() * w; add(line('pile-det' + i, [[xx, y], [xx + (R() - 0.5) * 2, y + 14 + R() * 40]], R() > 0.5 ? '#d6733a' : '#1a0d0b', 1 + R() * 2, { opacity: 0.4 + R() * 0.3 })); }
    add(fill('pile-det' + i, poly([[x - w / 2, yb - 22], [x + w / 2, yb - 22], [x + w / 2 + 1, yb], [x - w / 2 - 1, yb]]), '#cfc3b0', { opacity: 0.45 })); // barnacle band
    for (let k = 0; k < 22; k++) add(fill('pile-det' + i, ellipse(x - w / 2 + R() * w, yb - 3 - R() * 20, 1 + R() * 1.4, 1 + R() * 1), '#e6dccb', { opacity: 0.6 }));
    add(line('pile-det' + i, [[x + w / 2 - 1 + lean, yb - h], [x + w / 2, yb - 22]], '#ffc07a', 2.4, { opacity: 0.8 })); // sun rim
    add(line('pile-det' + i, [[x - w / 2 + 2 + lean, yb - h + 1], [x + w / 2 - 2 + lean, yb - h]], '#0b0709', 3)); // broken top edge
    add(line('pile-det' + i, [[x - w / 2 + 2, yb - h * 0.55], [x + w / 2, yb - h * 0.55 - 2]], '#0b0709', 2.4, { opacity: 0.8 })); // weld band
  });
  // a gull on the tallest pile, a clean silhouette
  add(L('gull'));
  add(fill('gull', poly([[1716, 746], [1722, 738], [1732, 737], [1737, 741], [1747, 744], [1736, 748], [1730, 752], [1722, 752]]), '#0b0d13'));
  add(fill('gull', ellipse(1719, 739, 3.3, 3.2), '#0b0d13'));
  add(line('gull', [[1716, 740], [1710, 741]], '#2a2320', 1.2));
  add(line('gull', [[1731, 737], [1738, 740]], '#ffb577', 0.9, { opacity: 0.7 }));
}

// foreground: broken concrete slab with rebar and barnacles (lower right)
const slab = { x: 1480, baseY: 1068, w: 330, h: 46, d: [86, 30], taper: 0 };
const SF = K.extrudedBox(slab);
add(K.castShadow({ points: K.shadowHull([[slab.x, slab.baseY], [slab.x + slab.w, slab.baseY], [slab.x + slab.w + 86, slab.baseY - 30], [slab.x + 86, slab.baseY - 30]], [-150, 56]), color: '#2a2634', contact: [slab.x + 160, slab.baseY], name: 'slab-cast', far: { blur: 12 }, near: { blur: 4 }, budget: b }));
add(K.litBox({ layer: 'slab', box: slab, light: SUN, base: '#6d747a', key: KEY, fill: FILL, bevel: true, bevelW: 3, budget: b }));
add(K.paintTexture({ layer: 'slab-tex', region: K.roundedBoxPts(slab.x, slab.baseY - slab.h - 30, slab.w + 86, slab.h + 30, 2), strokes: 90, seed: 3, sizes: [5, 12], angle: -0.12, wobble: 0.5, len: [20, 70], opacity: 0.85, budget: b }));
add(L('slab-detail'));
{
  const R = rnd(101);
  add(K.vGradient({ layer: 'slab-detail', y0: 1010, y1: 1070, points: SF.front, stops: [{ offset: 0, color: rgba('#14161d', 20) }, { offset: 1, color: rgba('#14161d', 130) }] }));
  for (let i = 0; i < 70; i++) { // pits and aggregate
    const f = R() > 0.5 ? SF.front : SF.top; const bb = K.bbox(f);
    const x = bb.x0 + R() * bb.w, y = bb.y0 + R() * bb.h;
    if (!K.pointInPoly([x, y], f)) continue;
    add(fill('slab-detail', ellipse(x, y, 1 + R() * 2.6, 0.8 + R() * 1.5), R() > 0.4 ? '#161820' : '#c0b6a8', { opacity: 0.4 + R() * 0.3 }));
  }
  for (let i = 0; i < 80; i++) { // barnacles near the foot
    const x = slab.x + R() * slab.w, y = slab.baseY - R() * 18;
    add(fill('slab-detail', ellipse(x, y, 1.2 + R() * 1.8, 1 + R() * 1.3), '#cfc3b0', { opacity: 0.5 + R() * 0.4 }));
  }
  // cracks and spalled corner
  add(line('slab-detail', [[slab.x + 80, slab.baseY - 46], [slab.x + 92, slab.baseY - 30], [slab.x + 84, slab.baseY - 14], [slab.x + 100, slab.baseY]], '#0b0d12', 1.6, { opacity: 0.8 }));
  // rebar sticking out of the broken left end, rust-lit
  for (const [dy, bend] of [[-36, -10], [-22, 4], [-10, -16]]) {
    const x0 = slab.x + 2, y0 = slab.baseY + dy;
    add(line('slab-detail', [[x0, y0], [x0 - 26, y0 + bend * 0.4], [x0 - 54, y0 + bend]], '#2a1410', 5, { smooth: true }));
    add(line('slab-detail', [[x0, y0 - 1.2], [x0 - 26, y0 + bend * 0.4 - 1.2], [x0 - 54, y0 + bend - 1.2]], '#d6733a', 1.8, { smooth: true, opacity: 0.9 }));
    add(line('slab-detail', [[x0 - 4, y0 + 1.8], [x0 - 52, y0 + bend + 1.6]], '#7a3524', 1.2, { opacity: 0.8 }));
    for (let k = 0; k < 4; k++) add(line('slab-detail', [[x0 - 8 - k * 11, y0 - 3 + bend * 0.1 * k], [x0 - 8 - k * 11, y0 + 3 + bend * 0.1 * k]], '#7a3524', 1.4, { opacity: 0.7 }));
  }
  add(line('slab-detail', [[slab.x + 4, slab.baseY - 44], [slab.x + 4, slab.baseY - 2]], '#ffb577', 1.3, { opacity: 0.4 }));
  // kelp draped over the slab
  for (let i = 0; i < 8; i++) {
    const x = slab.x + 120 + i * 24 + R() * 14, y = slab.baseY - 44 - 20 * (i % 3);
    const pts = [[x, y], [x - 8 - R() * 10, y + 20 + R() * 12], [x - 3 - R() * 12, y + 42 + R() * 20], [x - 18 - R() * 12, y + 62]];
    add(line('slab-detail', pts, mix(C.oilS, C.ink, 0.45), 3 + R() * 2.5, { smooth: true, opacity: 0.95 }));
    add(line('slab-detail', pts.map(([a, c]) => [a + 1.6, c]), '#ffb36a', 1.1, { smooth: true, opacity: 0.4 }));
  }
}
add(b.flatten());

// foreground: rusted drum (lower left), banded rust metal with ribs and dents
{
  const dx = 84, dw = 168, top = 884, bot = 1062, ry = 17;
  const bodyP = [[dx, top], ...K.ellipsePts(dx + dw / 2, top, dw / 2, ry, 40).filter((p) => p[1] >= top).reverse().map((p) => p), [dx + dw, top], [dx + dw, bot], ...K.ellipsePts(dx + dw / 2, bot, dw / 2, ry, 40).filter((p) => p[1] >= bot), [dx, bot]];
  const bodyOutline = [[dx, top], [dx + dw, top], [dx + dw, bot], ...K.ellipsePts(dx + dw / 2, bot, dw / 2, ry, 40).filter((p) => p[1] >= bot).sort((a, c) => c[0] - a[0]), [dx, bot]];
  add(K.castShadow({ points: K.shadowHull([[dx, bot], [dx + dw, bot], [dx + dw, bot + 14], [dx, bot + 14]], [-90, 40]), color: '#2a2634', contact: [dx + 80, bot], name: 'drum-cast', far: { blur: 12 }, near: { blur: 4 }, budget: b }));
  add(K.metal({ layer: 'drum', points: bodyOutline, axis: 'h', bands: [[0, '#120b0d'], [0.16, '#2a1513'], [0.34, '#552820'], [0.5, '#693726'], [0.66, '#46231f'], [0.8, '#84432a'], [0.93, '#cf7a46'], [1, '#180f0e']], streaks: 140, seed: 6, spec: false, budget: b }));
  add(L('drum-wear', { blendMode: 'normal', clipToBelow: true }), { tool: 'draw_texture', layer: 'drum-wear', kind: 'clouds', scale: 38, octaves: 4, threshold: 0.42, contrast: 1.6, color: '#b3562f', opacity: 0.5, seed: 4, shape: 'rectangle', x: dx, y: top, width: dw, height: bot - top + ry });
  add(L('drum-detail'));
  const R = rnd(111);
  for (const y of [top + 30, top + 88, bot - 36]) { // ribs
    add(line('drum-detail', [[dx, y], [dx + dw / 2, y + ry * 1.0], [dx + dw, y]], '#0b0709', 5, { smooth: true, opacity: 0.85 }));
    add(line('drum-detail', [[dx + 6, y + 4], [dx + dw / 2, y + ry * 1.0 + 4], [dx + dw - 4, y + 4]], '#e08a50', 1.6, { smooth: true, opacity: 0.55 }));
  }
  for (let i = 0; i < 14; i++) { // rust streaks running down
    const x = dx + 6 + R() * (dw - 12), y = top + 4 + R() * 90;
    add(line('drum-detail', [[x, y], [x + (R() - 0.5) * 3, y + 20 + R() * 60]], R() > 0.5 ? '#d6733a' : '#3a1a14', 1.2 + R() * 2, { opacity: 0.35 + R() * 0.3 }));
  }
  for (let i = 0; i < 34; i++) { // flaked teal paint
    const x = dx + 8 + R() * (dw - 16), y = top + 8 + R() * 80;
    add(fill('drum-detail', ellipse(x, y, 3 + R() * 9, 2 + R() * 4), mix(C.sig, C.haze, 0.15), { opacity: 0.3 + R() * 0.45 }));
  }
  // the open top: dark oily water with a sky glint
  const topE = K.ellipsePts(dx + dw / 2, top, dw / 2, ry, 40);
  add(vg('drum-detail', topE, [{ offset: 0, color: '#6a4a44' }, { offset: 1, color: '#0b0d12' }]));
  add(line('drum-detail', topE, '#2a1410', 3, { opacity: 0.9 }));
  add(line('drum-detail', topE.filter((p) => p[1] < top + 2 && p[0] > dx + dw / 2), '#ffc58a', 2, { opacity: 0.85 }));
  add(line('drum-detail', [[dx + dw / 2 - 30, top + 2], [dx + dw / 2 + 30, top - 2]], '#f0a35e', 1.2, { opacity: 0.6 }));
  add(line('drum-detail', [[dx + dw - 1, top], [dx + dw - 1, bot]], '#ffb577', 2.2, { opacity: 0.7 })); // sun rim
  // dent
  add(fill('drum-detail', ellipse(dx + 54, top + 66, 20, 10), '#0b0709', { opacity: 0.35 }));
  add(line('drum-detail', [[dx + 36, top + 66], [dx + 74, top + 70]], '#d6733a', 1, { opacity: 0.4 }));
  // the drum is back-lit like everything else: dark and cool on the camera side, a hard warm rim only on the sun side (right)
  add(L('drum-form', { blendMode: 'multiply' }));
  add(K.hGradient({ layer: 'drum-form', x0: dx, x1: dx + dw, y: top, points: bodyOutline, stops: [{ offset: 0, color: rgba('#0a0d1a', 240) }, { offset: 0.38, color: rgba('#1a2340', 190) }, { offset: 0.72, color: rgba('#3e4768', 110) }, { offset: 0.92, color: rgba('#ffffff', 0) }, { offset: 1, color: rgba('#ffffff', 0) }] }));
  add(K.vGradient({ layer: 'drum-form', y0: top, y1: bot + ry, points: bodyOutline, stops: [{ offset: 0, color: rgba('#ffffff', 0) }, { offset: 1, color: rgba('#10121e', 170) }] }));
  add(L('drum-rim', { blendMode: 'screen' }));
  add(line('drum-rim', [[dx + dw - 2, top + 2], [dx + dw - 2, bot]], '#ffb86c', 3.4, { opacity: 0.9 }));
  add(line('drum-rim', [[dx + dw - 12, top + 4], [dx + dw - 11, bot - 4]], '#d9783a', 5, { opacity: 0.35 }));
  add(blur('drum-rim', 0.8));
}
add(b.flatten());

// =============================================================== STAGE E: light, atmosphere, grade
// glow of the work lamp and the headlamps (gold accent), faint
add(L('lamp-glow', { blendMode: 'screen' }));
add({ tool: 'draw_light', layer: 'lamp-glow', kind: 'pool', cx: lampAt[0], cy: lampAt[1], radius: 30, innerRadius: 2, color: '#ffb14a', coreColor: '#fff0c0', intensity: 0.7, blend: 'add', falloff: 2.4 });
for (const hx of [vx + 24, vx + 142]) add({ tool: 'draw_light', layer: 'lamp-glow', kind: 'pool', cx: hx, cy: bodyY - 20, radius: 20, innerRadius: 2, color: '#ffc87a', coreColor: '#fff0c0', intensity: 0.4, blend: 'add', falloff: 2.4 });
add({ tool: 'draw_light', layer: 'lamp-glow', kind: 'pool', cx: KX + 0.24 * KH / 7.5, cy: KF - 7.62 * KH / 7.5, radius: 16, innerRadius: 1, color: '#ffb14a', coreColor: '#fff0c0', intensity: 0.7, blend: 'add', falloff: 2.4 });
add(L('dust', { blendMode: 'screen' }), { tool: 'draw_scatter', layer: 'dust', kind: 'dust', count: 90, seed: 4, size: [1.2, 3], color: '#ffe0b0', opacity: 0.6, area: { x: 300, y: 560, width: 1300, height: 480 } });
// the sun itself: a hard, half-sunk disc to the right of the tower, so the key source is visible in the frame
add(L('sun'));
add(fill('sun', poly(Array.from({ length: 41 }, (_, i) => { const a = Math.PI + (i / 40) * Math.PI; return [SUN[0] + Math.cos(a) * 38, HOR + 1 + Math.sin(a) * 38]; })), '#fff3da', { opacity: 0.96 }));
add(blur('sun', 1.2));
add(b.flatten());
// lift the dark wet flats a touch (sand bounce) so the tower window carries the strongest value contrast in the frame
add(L('flats-lift', { blendMode: 'screen' }));
add(K.vGradient({ layer: 'flats-lift', y0: 600, y1: 1080, points: rect(0, 600, W, 480), stops: [{ offset: 0, color: rgba('#6f7d84', 0) }, { offset: 0.5, color: rgba('#6f7d84', 70) }, { offset: 1, color: rgba('#7c8a92', 110) }], opacity: 0.3 }));
add(b.flatten());
add(K.grain({ opacity: Number(process.env.GRAIN ?? 0.14), budget: b }), K.vignette({ opacity: 0.1, w: W, h: H, budget: b }));
// =============================================================== STAGE F: production annotation (metres, materials, block-out)
// Drawn on top of the graded image so a modeller can read dimensions and materials straight off the page.
// Kept lean on purpose: every text stroke adds edge energy outside the focal window (focal_edges, focal_contrast gates),
// so the panels are a dark translucent ink (low contrast against the dusk sky) and the legend is one column.
// Off by default (tool v2): key art is a picture, not a hand-off sheet. Scale, materials and the light setup belong
// on the set sheet and the cast sheets. ANNOTATE=1 node causeway.mjs draws the overlay for a separate review copy.
if (process.env.ANNOTATE) {
add(b.flatten());
const INKC = C.ink, PAP = C.paper;
add(L('ann-panel'), L('ann'));
const tx = (t, x, y, size, color = INKC, o = {}) => add({ tool: 'draw_text', layer: 'ann', text: t, x, y, size, font: o.font || 'mono', color, ...(o.align ? { align: o.align } : {}), ...(o.halo ? { outlineColor: o.halo, outlineWidth: o.hw ?? 4 } : {}) });
const panel = (x, y, w, h, op = 0.74) => add(fill('ann-panel', poly(K.roundedBoxPts(x, y, w, h, 8)), mix(C.haze, C.paper, 0.35), { opacity: op }), line('ann-panel', [...K.roundedBoxPts(x, y, w, h, 8), K.roundedBoxPts(x, y, w, h, 8)[0]], INKC, 1.4, { opacity: 0.7 }));
// dimension line with end ticks; over the art an ink halo sits under a paper line, on a panel the line is paper
const dimLine = (a, c, label, o = {}) => {
  const onP = !!o.onPanel, col = onP ? INKC : PAP, halo = !onP;
  const horiz = Math.abs(c[0] - a[0]) > Math.abs(c[1] - a[1]);
  const nx = horiz ? 0 : 1, ny = horiz ? 1 : 0, t = 5, sz = o.size || 16;
  const segs = [[a, c], [[a[0] - nx * t, a[1] - ny * t], [a[0] + nx * t, a[1] + ny * t]], [[c[0] - nx * t, c[1] - ny * t], [c[0] + nx * t, c[1] + ny * t]]];
  if (halo) for (const s of segs) add(line('ann', s, INKC, 4.2, { opacity: 0.7 }));
  for (const s of segs) add(line('ann', s, col, onP ? 1.3 : 1.7, { opacity: 0.98 }));
  if (label) {
    const mx = (a[0] + c[0]) / 2, my = a[1] + (c[1] - a[1]) * (o.at ?? 0.5);
    if (horiz) tx(label, mx, my + (o.below ? 7 : -sz - 7), sz, col, { font: 'bold', align: 'center', halo: halo ? INKC : null, hw: 4 });
    else tx(label, mx + (o.left ? -(o.dx || 10) : (o.dx || 10)), my - sz / 2, sz, col, { font: 'bold', align: o.left ? 'right' : 'left', halo: halo ? INKC : null, hw: 4 });
  }
};
const marker = (n, at, to) => {
  add(line('ann', [at, to], INKC, 3.6, { opacity: 0.7 }), line('ann', [at, to], PAP, 1.4));
  add(fill('ann', ellipse(to[0], to[1], 3.4, 3.4), PAP), fill('ann', ellipse(to[0], to[1], 1.6, 1.6), INKC));
  add(fill('ann', ellipse(at[0], at[1], 12, 12), INKC), line('ann', K.circlePts(at[0], at[1], 12, 28).concat([K.circlePts(at[0], at[1], 12, 28)[0]]), PAP, 1.6));
  tx(String(n), at[0], at[1] - 8, 15, PAP, { font: 'bold', align: 'center' });
};
// -- on the art: the keeper, Tern, the deck (placed on the ground rows the drawing uses)
dimLine([KX + 46, KF], [KX + 46, KF - KH], '1.75 m', { dx: 10 });
dimLine([vx - 40, vy], [vx - 40, 700], '2.4 m', { left: true, dx: 10 });
dimLine([vx, vy + 28], [vx + 158, vy + 28], '1.8 m', { below: true });
dimLine([lat(640, -1), 640], [lat(640, 1), 640], '5.8 m');
// -- material markers (numbers key to the legend)
marker(1, [705, 700], [790, 790]);
marker(2, [850, 1010], [790, 895]);
marker(3, [585, 828], [650, 868]);
marker(4, [915, 690], [800, 745]);
marker(5, [300, 940], [215, 960]);
marker(6, [1450, 940], [1560, 1040]);
marker(7, [1580, 880], [1650, 960]);
marker(8, [1010, 800], [1060, 724]);
marker(9, [1290, 690], [1234, 590]);
// -- legend (upper left): one column, number, part and material
const LX = 28, LY = 28, PHt = 244;
panel(LX, LY, 350, PHt);
tx('MATERIALS', LX + 14, LY + 9, 17, INKC, { font: 'bold' });
const mats = ['painted steel: cab, cargo', 'segmented rubber: tracks', 'salt-rusted steel: guards', 'oilskin, nylon: tarp, straps', 'flaked rusted steel: drum', 'poured concrete: slab', 'corroded steel: jetty piles', 'wet concrete: deck', 'rusted steel tube: rail 0.95 m'];
mats.forEach((m, i) => {
  const y = LY + 38 + i * 22;
  add(fill('ann-panel', ellipse(LX + 24, y + 8, 9, 9), INKC));
  tx(String(i + 1), LX + 24, y + 1, 13, PAP, { font: 'bold', align: 'center' });
  tx(m, LX + 42, y, 15, INKC, {});
});
// -- block-out (next to the legend): orthographic Tern, side and front, with the keeper at the same scale
{
  const PX = 392, PY = 28, PW = 440, s = 46, gy = PY + 168; // 46 px per metre
  panel(PX, PY, PW, PHt);
  tx('TERN BLOCK-OUT, orthographic, metres', PX + 12, PY + 9, 16, INKC, { font: 'bold' });
  add(line('ann', [[PX + 10, gy], [PX + PW - 10, gy]], INKC, 1.3));
  const x0 = PX + 40;
  const R = (x, y0, y1, w, col, o = {}) => { const pts = K.roundedBoxPts(x, gy - y1 * s, w, (y1 - y0) * s, o.r ?? 2); add(fill('ann', poly(pts), col), line('ann', [...pts, pts[0]], INKC, 1.3)); };
  const st = (c) => mix(c, PAP, 0.12);
  // side elevation, cab to the left
  R(x0, 0, 0.52, 3.4 * s, st(C.rub), { r: 8 });
  R(x0 + 0.1 * s, 0.34, 1.05, 1.35 * s, st(C.sig));
  R(x0 + 1.45 * s, 0.34, 1.32, 1.85 * s, st(C.sig));
  R(x0 + 1.55 * s, 1.32, 1.67, 1.6 * s, st(C.oil));
  add(line('ann', [[x0 + 1.3 * s, gy - 1.05 * s], [x0 + 1.3 * s, gy - 2.35 * s]], INKC, 1.8));
  R(x0 + 1.22 * s, 2.3, 2.45, 0.16 * s, C.gold);
  for (let k = 0; k < 6; k++) add(fill('ann', ellipse(x0 + 0.3 * s + k * 0.55 * s, gy - 0.2 * s, 0.1 * s, 0.1 * s), PAP, { opacity: 0.6 }));
  // front elevation
  const fx = PX + 270;
  R(fx - 0.9 * s, 0, 0.52, 0.55 * s, st(C.rub), { r: 5 });
  R(fx + 0.35 * s, 0, 0.52, 0.55 * s, st(C.rub), { r: 5 });
  R(fx - 0.85 * s, 0.34, 1.32, 1.7 * s, st(C.sig));
  R(fx - 0.9 * s, 0.34, 1.05, 1.8 * s, mix(C.sig, PAP, 0.1));
  R(fx - 0.7 * s, 0.7, 0.95, 1.4 * s, C.sigS);
  add(line('ann', [[fx + 0.15 * s, gy - 1.05 * s], [fx + 0.15 * s, gy - 2.4 * s]], INKC, 1.8));
  for (const hx of [-0.74, 0.78]) add(fill('ann', ellipse(fx + hx * s, gy - 0.45 * s, 0.07 * s, 0.07 * s), C.gold));
  // keeper at the same scale
  const kx = PX + 372, kh = 1.75 * s;
  const kp = (u, v) => [kx + u * s, gy - v * s];
  const body = [kp(-0.13, 0), kp(-0.02, 0), kp(-0.02, 0.85), kp(0.02, 0.85), kp(0.02, 0), kp(0.13, 0), kp(0.18, 1.0), kp(0.26, 1.3), kp(0.2, 1.52), kp(0.1, 1.56), kp(-0.1, 1.56), kp(-0.2, 1.52), kp(-0.26, 1.3), kp(-0.18, 1.0)];
  add(fill('ann', poly(body), C.oilS), line('ann', [...body, body[0]], INKC, 1.3));
  const hd = K.circlePts(kx, gy - 1.66 * s, 0.1 * s, 20);
  add(fill('ann', poly(hd), mix(C.oil, PAP, 0.1)), line('ann', [...hd, hd[0]], INKC, 1.3));
  // dimensions in metres
  const D2 = { onPanel: true, size: 14 };
  dimLine([x0, gy + 16], [x0 + 3.4 * s, gy + 16], 'L 3.4', { ...D2, below: true });
  dimLine([PX + 22, gy], [PX + 22, gy - 2.45 * s], 'H 2.4', { ...D2, at: 0.86, dx: 7 });
  dimLine([fx - 0.9 * s, gy + 16], [fx + 0.9 * s, gy + 16], 'W 1.8', { ...D2, below: true });
  dimLine([kx + 0.36 * s, gy], [kx + 0.36 * s, gy - kh], '1.75', { ...D2, dx: 7 });
  for (const [t, x] of [['side', x0 + 1.7 * s], ['front', fx], ['keeper', kx]]) tx(t, x, gy - 2.62 * s - 12, 13, INKC, { font: 'bold', align: 'center' });
  // scale bar 0-1-2 m
  for (let i = 0; i < 2; i++) { const a = x0 + i * s; add(fill('ann', poly([[a, gy + 42], [a + s, gy + 42], [a + s, gy + 49], [a, gy + 49]]), i % 2 ? PAP : INKC), line('ann', [[a, gy + 42], [a + s, gy + 42], [a + s, gy + 49], [a, gy + 49], [a, gy + 42]], INKC, 1.1)); }
  for (const [t, x] of [['0', x0], ['1', x0 + s], ['2 m', x0 + 2 * s + 6]]) tx(t, x, gy + 49, 12, INKC, { font: 'bold', align: 'center' });
}

} // ANNOTATE
const sc = K.realScene(W, H, { background: '#0e1220', save: '../out/set-causeway.png' });
sc.push(S);
sc.writeScene(join(here, 'causeway.scene.json'));
console.log('steps', S.length);
console.log(JSON.stringify(K.sidecar({ focal: [1190, 151, 346, 367], depth_bands: { far: [367, 540], near: [842, 1080], sky: [0, 367] }, w: W, h: H })));
