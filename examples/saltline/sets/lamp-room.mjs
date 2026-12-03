// Saltline set "lamp-room": Beacon Seven Lamp Room, storm dusk key art, 1920x1080, realism track.
// Run: node lamp-room.mjs && node ../../../scripts/forge.mjs run lamp-room.scene.json
// Light: the great lens is the key (warm sodium, from the centre-right); cold storm blue fill through the tall
// glazing on the left and back wall; bounce from the rust iron floor. Cast shadows run away from the lens.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { poly, fill, stroke, erase } from '../../../scripts/lib/kit.mjs';
import * as K from '../../../scripts/lib/kit-real.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const C = JSON.parse(readFileSync(join(here, '..', 'concept.json'), 'utf8')).palette;
const W = 1920, H = 1080;

// ---- palette shortcuts (only concept colours and mixes of them) ----
const mx = K.mix;
const INK = C.ink, SKY = C.dusk_sky, SKYS = C.dusk_sky_shade, RUST = C.rust, RUSTS = C.rust_shade, GOLD = C.gold,
  HAZE = C.haze, PAPER = C.paper, HOR = C.dusk_horizon, HORS = C.dusk_horizon_shade, RUB = C.rubber, OIL = C.oilskin,
  OILS = C.oilskin_shade, SIG = C.signal, SIGS = C.signal_shade, SAND = C.sand, SANDS = C.sand_shade;
const IRON = mx(INK, SKYS, 0.55), IRON_D = mx(INK, SKYS, 0.3), IRON_L = mx(SKYS, SKY, 0.35);
const KEY = mx(GOLD, HAZE, 0.25), FILL = SKYS;

// ---- projection: horizon y=400, eye 3 m up, vanishing x=1010, back wall at 12 m, side walls at X=+-6.5 m ----
const VPX = 1010, HY = 400, WALLX = 6.5;
const sc = (d) => 1200 / d;
const px = (X, d) => VPX + X * sc(d);
const py = (h, d) => HY + (3 - h) * sc(d); // h = height above floor in metres
const LENS = [1018, 464];

const floorLineL = (x) => 700 + ((360 - x) * (py(0, 7.72) - 700)) / 360;
const floorLineR = (x) => 700 + ((x - 1660) * (py(0, 8.57) - 700)) / 260;
const floorPolyAll = [[0, floorLineL(0)], [360, 700], [1660, 700], [W, floorLineR(W)], [W, H], [0, H]];
const b = new K.LayerBudget();
const S = [];
const add = (...s) => S.push(...s.flat());
const R = K.rand(7);
const lerp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
const len = (a, c) => Math.hypot(c[0] - a[0], c[1] - a[1]);
const lerpP = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
const toward = (p, to, k) => { const L = len(p, to) || 1; return [(to[0] - p[0]) / L * k, (to[1] - p[1]) / L * k]; };
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const dot = (layer, x, y, r, color, o = {}) => fill(layer, { shape: 'ellipse', cx: x, cy: y, rx: r, ry: o.ry ?? r }, color, o.opacity != null ? { opacity: o.opacity } : {});
const line = (layer, pts, color, w, o = {}) => stroke(layer, pts, color, w, o);
// rivet: dark dome + a hard highlight on the side facing the lens
const rivet = (layer, x, y, r, base, hi, o = {}) => {
  const t = toward([x, y], LENS, r * 0.45);
  return [dot(layer, x, y + r * 0.25, r * 1.05, mx(base, INK, 0.7), { opacity: 0.55 }), dot(layer, x, y, r, base, o), dot(layer, x + t[0], y + t[1], r * 0.45, hi, { opacity: 0.85 })];
};

const STAGE = process.env.STAGE || 'all';
const SCR = process.env.SCR; // scratch dir for staged dev renders (STAGE=A|B|C|D), unused for the full scene
if (STAGE !== 'all' && !SCR) throw new Error('staged render needs SCR=<scratch dir>');
const want = (s) => STAGE === 'all' || STAGE === s;
const prevPng = { B: 'stageA.png', C: 'stageB.png', D: 'stageC.png', E: 'base.png' };
if (STAGE !== 'all' && STAGE !== 'A') { b.count = 2; add({ tool: 'load_image', path: join(SCR, prevPng[STAGE]), layer: 'base', x: 0, y: 0 }); }
// =====================================================================================================
// STAGE A: the room shell. sky and sea through the glazing, wall with window holes, piers, floor, mist.
// =====================================================================================================
if (want('A')) {
const skyTop = mx(INK, SKYS, 0.7);
add(K.sky({ name: 'sky', y0: 0, y1: HY, budget: b, stops: [
  { offset: 0, color: skyTop }, { offset: 0.38, color: SKYS }, { offset: 0.72, color: mx(SKYS, SKY, 0.55) },
  { offset: 0.9, color: mx(SKY, HAZE, 0.38) }, { offset: 1, color: mx(HORS, HAZE, 0.35) }] }));
// storm cloud mass: dark clouds, with a thin torn gap at the horizon where the dusk shows through
add(b.layer('clouds'), { tool: 'draw_texture', layer: 'clouds', kind: 'clouds', scale: 210, octaves: 5, threshold: 0.46, contrast: 1.7, color: mx(INK, SKYS, 0.45), opacity: 0.75, seed: 11, shape: 'rectangle', x: 0, y: 0, width: W, height: HY });
add(b.layer('cloud-lit', { blendMode: 'screen' }), { tool: 'draw_texture', layer: 'cloud-lit', kind: 'clouds', scale: 160, octaves: 5, threshold: 0.55, contrast: 1.6, color: mx(SKY, HAZE, 0.3), opacity: 0.38, seed: 12, shape: 'rectangle', x: 0, y: 0, width: W, height: HY });
add(b.layer('dusk-band', { blendMode: 'screen', opacity: 0.5 }), K.vGradient({ layer: 'dusk-band', y0: 362, y1: HY + 6, stops: [{ offset: 0, color: [217, 132, 85, 0] }, { offset: 0.55, color: [217, 132, 85, 200] }, { offset: 1, color: [201, 101, 74, 0] }] }));
// sea: slate, darker toward the viewer, white caps in the near swell
add(b.layer('sea'), K.vGradient({ layer: 'sea', y0: HY, y1: 640, stops: [{ offset: 0, color: mx(SKYS, HORS, 0.25) }, { offset: 0.1, color: mx(SKYS, SKY, 0.4) }, { offset: 0.45, color: mx(SKYS, INK, 0.4) }, { offset: 1, color: mx(SKYS, INK, 0.7) }], points: rect(0, HY, W, 320) }));
add(b.layer('waves'));
for (let i = 0; i < 700; i++) {
  const t = Math.pow(R(), 1.5), y = HY + 3 + t * 215, depth = (y - HY) / 215, x = R() * W;
  const l = 10 + depth * 46 * (0.3 + R()), thick = 1 + depth * 2.4;
  const col = R() > 0.5 ? mx(HAZE, SKY, 0.4) : mx(SKYS, INK, 0.6);
  add(stroke('waves', [[x, y], [x + l, y + (R() - 0.3) * 3]], col, thick, { brush: 'dry_brush', opacity: 0.1 + depth * 0.2 + R() * 0.1, seed: i }));
}
add({ tool: 'adjust_layer', layer: 'waves', blur: 2.4 });
add(b.layer('sea-glow', { blendMode: 'screen' }), { tool: 'draw_light', layer: 'sea-glow', kind: 'pool', cx: 1000, cy: 408, radius: 520, innerRadius: 4, color: mx(HOR, HAZE, 0.2), coreColor: HAZE, intensity: 0.14, blend: 'add', falloff: 3 });
// rain streaking the glass and a cool haze on it: lifts the sky band toward the atmosphere colour
add(b.layer('rain', { blendMode: 'screen', opacity: 0.4 }), { tool: 'draw_scatter', layer: 'rain', kind: 'rain', count: 90, seed: 9, color: mx(SKY, HAZE, 0.5), size: [10, 26], opacity: 0.55, angle: 80, area: { x: 330, y: 20, width: 1400, height: 640 } });
add(b.layer('glass-haze', { blendMode: 'screen', opacity: 0.55 }), K.vGradient({ layer: 'glass-haze', y0: 0, y1: 640, stops: [{ offset: 0, color: [77, 106, 143, 40] }, { offset: 0.55, color: [120, 140, 170, 140] }, { offset: 1, color: [77, 106, 143, 40] }] }));
add({ tool: 'adjust_layer', layer: 'clouds', blur: 2 }, { tool: 'adjust_layer', layer: 'sea', blur: 1.5 });

// ---- walls: one solid sheet, then the glazing is erased out of it ----
const wallPoly = [[0, 0], [W, 0], [W, floorLineR(W)], [1660, 700], [360, 700], [0, floorLineL(0)]];
add(b.layer('wall'), K.vGradient({ layer: 'wall', y0: 0, y1: 720, points: wallPoly, stops: [{ offset: 0, color: mx(IRON, INK, 0.45) }, { offset: 0.5, color: IRON }, { offset: 1, color: mx(IRON, RUSTS, 0.25) }] }));
// side walls turn away: darker and cooler toward the camera
add(K.hGradient({ layer: 'wall', x0: 0, x1: 360, y: 300, points: [[0, 0], [360, 0], [360, 700], [0, floorLineL(0)]], stops: [{ offset: 0, color: [20, 24, 34, 235] }, { offset: 1, color: [20, 24, 34, 40] }] }));
add(K.hGradient({ layer: 'wall', x0: 1660, x1: W, y: 300, points: [[1660, 0], [W, 0], [W, floorLineR(W)], [1660, 700]], stops: [{ offset: 0, color: [20, 24, 34, 40] }, { offset: 1, color: [20, 24, 34, 235] }] }));
// glazing holes: five back panes between iron piers, plus perspective panes on both side walls
const PIERS = [360, 620, 880, 1140, 1400, 1660];
const PIERW = 46, SILL = 600, HEAD = 62;
for (let i = 0; i < 5; i++) add(erase('wall', poly(rect(PIERS[i] + PIERW / 2, HEAD, PIERS[i + 1] - PIERS[i] - PIERW, SILL - HEAD))));
const sideWin = [[11.7, 10.2], [9.9, 8.5], [8.2, 7.1]];
const winQuad = (side, da, db) => [[px(side * WALLX, da), py(6.4, da)], [px(side * WALLX, db), py(6.4, db)], [px(side * WALLX, db), py(1, db)], [px(side * WALLX, da), py(1, da)]];
for (const [da, db] of sideWin) { add(erase('wall', poly(winQuad(-1, da, db)))); add(erase('wall', poly(winQuad(1, da, db)))); }
// texture first, in soft light, to break the smooth gradient
add(K.paintTexture({ layer: 'wall-tex', region: wallPoly, strokes: 260, seed: 3, sizes: [14, 30], angle: 1.5708, wobble: 0.1, len: [60, 220], opacity: 0.4, budget: b }));
add(b.layer('wall-detail'));
// lower dado: riveted iron plates between the sill and the floor
const dadoTop = SILL, dadoBot = 700;
add(fill('wall-detail', poly(rect(360, dadoTop, 1300, dadoBot - dadoTop)), mx(IRON_D, RUSTS, 0.3), { opacity: 0.9 }));
add(fill('wall-detail', poly(rect(360, dadoTop, 1300, 7)), mx(IRON_L, SANDS, 0.4), { opacity: 0.75 })); // sill ledge, catches light
add(fill('wall-detail', poly(rect(360, dadoTop + 7, 1300, 6)), INK, { opacity: 0.6 }));
for (let x = 360; x <= 1660; x += 130) {
  add(line('wall-detail', [[x, dadoTop + 13], [x, dadoBot]], INK, 4, { opacity: 0.7 }));
  add(line('wall-detail', [[x + 4, dadoTop + 13], [x + 4, dadoBot]], mx(SANDS, HAZE, 0.3), 1.5, { opacity: 0.22 }));
  for (let y = dadoTop + 24; y < dadoBot - 6; y += 28) { add(rivet('wall-detail', x - 12, y, 3.1, mx(IRON_L, SANDS, 0.3), mx(HAZE, GOLD, 0.4))); add(rivet('wall-detail', x + 16, y, 3.1, mx(IRON_L, SANDS, 0.3), mx(HAZE, GOLD, 0.4))); }
}
add(line('wall-detail', [[360, 650], [1660, 650]], INK, 3, { opacity: 0.5 }));
// side wall plate seams in perspective
for (const side of [-1, 1]) for (let d = 7.4; d <= 12; d += 0.9) {
  add(line('wall-detail', [[px(side * WALLX, d), py(0, d)], [px(side * WALLX, d), py(1, d)]], INK, 3, { opacity: 0.55 }));
}
add(line('wall-detail', [[0, py(1, 7.72)], [360, py(1, 12)]], INK, 4, { opacity: 0.5 }), line('wall-detail', [[W, py(1, 8.57)], [1660, py(1, 12)]], INK, 4, { opacity: 0.5 }));
// cornice at the top of the back wall: deep brackets
add(fill('wall-detail', poly(rect(360, 0, 1300, 56)), mx(INK, SKYS, 0.35)));
add(fill('wall-detail', poly(rect(360, 52, 1300, 8)), mx(IRON_L, SANDS, 0.3), { opacity: 0.8 }));
for (let x = 380; x < 1660; x += 87) add(fill('wall-detail', poly([[x, 56], [x + 26, 56], [x + 18, 78], [x + 8, 78]]), mx(INK, SKYS, 0.3), { opacity: 0.9 }));
// rust and salt streaks running down from the seams and sills
add(b.layer('streaks', { blendMode: 'multiply', opacity: 0.85 }));
for (let i = 0; i < 60; i++) { // pier streaks only, so the glass stays clean
  const pier = PIERS[Math.floor(R() * PIERS.length)], x = pier + (R() - 0.5) * 34, y0 = 70 + R() * 520, L = 40 + R() * 150;
  add(stroke('streaks', [[x, y0], [x + (R() - 0.5) * 4, y0 + L]], mx(RUSTS, SKYS, 0.4), 3 + R() * 6, { brush: 'dry_brush', opacity: 0.12 + R() * 0.2, seed: i }));
}
for (let i = 0; i < 40; i++) {
  const x = 360 + R() * 1300, y0 = SILL + 14 + R() * 30, L = 30 + R() * 70;
  add(stroke('streaks', [[x, y0], [x + (R() - 0.5) * 4, y0 + L]], RUSTS, 3 + R() * 8, { brush: 'dry_brush', opacity: 0.25 + R() * 0.25, seed: 200 + i }));
}
add({ tool: 'adjust_layer', layer: 'wall', blur: 0.8 });

// ---- piers and glazing bars (cool iron, a warm edge toward the lens) ----
add(b.layer('piers'));
for (const x of PIERS) {
  const x0 = x - PIERW / 2, toLens = LENS[0] > x ? 1 : -1, lo = mx(IRON_D, INK, 0.3), mid = mx(IRON, IRON_L, 0.2), wk = Math.max(0.12, 1 - Math.abs(x - LENS[0]) / 700), edgeWarm = mx(mid, mx(GOLD, HAZE, 0.2), wk);
  add(K.hGradient({ layer: 'piers', x0, x1: x0 + PIERW, y: 300, points: rect(x0, HEAD - 6, PIERW, 700 - HEAD + 6), stops: toLens > 0
    ? [{ offset: 0, color: mx(lo, SKYS, 0.5) }, { offset: 0.55, color: mid }, { offset: 0.86, color: mx(mid, edgeWarm, 0.4) }, { offset: 0.92, color: mx(mid, edgeWarm, 0.7) }, { offset: 1, color: lo }]
    : [{ offset: 0, color: lo }, { offset: 0.08, color: mx(mid, edgeWarm, 0.7) }, { offset: 0.14, color: mx(mid, edgeWarm, 0.4) }, { offset: 0.45, color: mid }, { offset: 1, color: mx(lo, SKYS, 0.5) }] }));
  for (let y = HEAD + 16; y < SILL; y += 34) add(rivet('piers', x - 15, y, 2.6, mx(IRON_L, SANDS, 0.2), HAZE), rivet('piers', x + 15, y, 2.6, mx(IRON_L, SANDS, 0.2), HAZE));
}
add(fill('piers', poly(rect(360, 292, 1300, 7)), mx(IRON_D, SKYS, 0.3), { opacity: 0.8 })); // transom bar
for (let i = 0; i < 5; i++) { const cx = (PIERS[i] + PIERS[i + 1]) / 2; add(line('piers', [[cx, HEAD], [cx, SILL]], mx(IRON_D, SKYS, 0.35), 5, { opacity: 0.85 })); add(line('piers', [[cx + 3, HEAD], [cx + 3, SILL]], mx(SKY, HAZE, 0.4), 1.4, { opacity: 0.3 })); }
// side wall frames
for (const side of [-1, 1]) for (const [da, db] of sideWin) {
  const q = winQuad(side, da, db);
  add(line('piers', [...q, q[0]], mx(IRON_D, SKYS, 0.3), 6, { opacity: 0.9 }));
  add(line('piers', [lerp(q[0], q[1], 0.5), lerp(q[3], q[2], 0.5)], mx(IRON_D, SKYS, 0.3), 4, { opacity: 0.85 }));
  add(line('piers', [lerp(q[0], q[3], 0.42), lerp(q[1], q[2], 0.42)], mx(IRON_D, SKYS, 0.3), 4, { opacity: 0.85 }));
}
// gallery rail across the sill: thin and dark so the far plane stays quiet
add(line('piers', [[360, 596], [1660, 596]], mx(INK, SKYS, 0.4), 4, { opacity: 0.8 }));
add({ tool: 'adjust_layer', layer: 'piers', blur: 0.6 });

// ---- floor: iron deck plates in perspective ----
const floorPoly = [[0, floorLineL(0)], [360, 700], [1660, 700], [W, floorLineR(W)], [W, H], [0, H]];
add(b.layer('floor'), K.vGradient({ layer: 'floor', y0: 700, y1: H, points: floorPoly, stops: [{ offset: 0, color: mx(INK, SKYS, 0.5) }, { offset: 0.3, color: mx(INK, RUSTS, 0.3) }, { offset: 1, color: mx(INK, RUSTS, 0.12) }] }));
const rows = [12, 11, 10, 9, 8, 7, 6, 5, 4.2];
add(b.layer('plates'));
for (let r = 0; r < rows.length - 1; r++) for (let X = -6; X < 6; X++) {
  const d0 = rows[r], d1 = rows[r + 1];
  const q = [[px(X, d0), py(0, d0)], [px(X + 1, d0), py(0, d0)], [px(X + 1, d1), py(0, d1)], [px(X, d1), py(0, d1)]];
  const v = R();
  const col = v > 0.82 ? mx(RUSTS, RUST, 0.3 + R() * 0.2) : v > 0.45 ? mx(RUSTS, IRON, 0.5) : mx(INK, SKYS, 0.35);
  add(fill('plates', poly(q), col, { opacity: 0.22 + R() * 0.26 }));
}
add(K.paintTexture({ layer: 'floor-tex', region: floorPoly, strokes: 280, seed: 21, sizes: [14, 36], angle: 0, wobble: 0.08, len: [80, 280], opacity: 0.8, budget: b }));
add(b.layer('seams'));
for (let r = 0; r < rows.length; r++) {
  const d = rows[r], t = Math.max(1.6, 20 / d);
  add(line('seams', [[px(-6.5, d), py(0, d)], [px(6.5, d), py(0, d)]], INK, t, { opacity: 0.7 }));
  add(line('seams', [[px(-6.5, d), py(0, d) + t], [px(6.5, d), py(0, d) + t]], mx(SANDS, HAZE, 0.3), Math.max(1, t * 0.35), { opacity: 0.22 }));
}
for (let X = -6; X <= 6; X++) {
  add(line('seams', [[px(X, 12), py(0, 12)], [px(X, 4.2), py(0, 4.2)]], INK, 3, { opacity: 0.7 }));
  add(line('seams', [[px(X, 12) + 2, py(0, 12)], [px(X, 4.2) + 3, py(0, 4.2)]], mx(SANDS, HAZE, 0.3), 1.2, { opacity: 0.2 }));
}
// bolts at the plate corners, with a lit edge facing the lens
for (let r = 0; r < rows.length - 1; r++) for (let X = -6; X <= 6; X++) {
  const d = rows[r], x = px(X, d) + sc(d) * 0.12, y = py(0, d) + (py(0, rows[r + 1]) - py(0, d)) * 0.1, rr = 1.8 + (12 - d) * 0.5;
  add(rivet('seams', x, y, rr, mx(RUSTS, SANDS, 0.35), mx(HAZE, GOLD, 0.35)));
}
add({ tool: 'adjust_layer', layer: 'plates', blur: 0.6 });

// ---- wet deck: the cool glazing reflected in smeared vertical streaks, a dusk line at the horizon reflection ----
add(b.layer('floor-refl', { blendMode: 'screen', opacity: 0.6 }));
for (let i = 0; i < 5; i++) {
  const x0 = PIERS[i] + PIERW / 2, x1 = PIERS[i + 1] - PIERW / 2;
  add(K.vGradient({ layer: 'floor-refl', y0: 700, y1: 905, points: [[x0, 700], [x1, 700], [x1 + (x1 - 1010) * 0.28, 905], [x0 + (x0 - 1010) * 0.28, 905]], stops: [{ offset: 0, color: [100, 125, 160, 210] }, { offset: 0.35, color: [77, 106, 143, 120] }, { offset: 1, color: [47, 64, 95, 0] }] }));
}
add({ tool: 'adjust_layer', layer: 'floor-refl', blur: 7 });
add(b.layer('floor-glints', { blendMode: 'screen', opacity: 0.7 }));
for (let i = 0; i < 45; i++) {
  const y = 704 + Math.pow(R(), 1.6) * 330, x = 380 + R() * 1160, l = 14 + (y - 700) * (0.1 + R() * 0.5);
  add(stroke('floor-glints', [[x, y], [x + l, y + 0.6]], mx(SKY, HAZE, 0.35), 1 + (y - 700) / 140, { opacity: 0.12 + R() * 0.25 }));
}
add({ tool: 'adjust_layer', layer: 'floor-glints', blur: 1.2 });
// ---- mist across the far room, pulled toward the atmosphere colour ----
add(K.mist({ name: 'room-mist', y: 120, h: 560, color: mx(SKY, HAZE, 0.35), opacity: 0.32, w: W, seed: 41, clouds: false, budget: b }));
add(K.mist({ name: 'floor-mist', y: 640, h: 150, color: mx(SKYS, HAZE, 0.3), opacity: 0.22, w: W, seed: 43, clouds: false, budget: b }));
add(b.flatten());
}

// ---- shared helpers for the lit stages ----
const rgbOf = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const glow = (layer, at, r, color, aC, pts, o = {}) => ({ tool: 'draw_gradient', layer, type: 'radial', cx: at[0], cy: at[1], r, r0: 0, ...poly(pts), stops: [{ offset: 0, color: [...rgbOf(color), aC] }, { offset: o.mid ?? 0.45, color: [...rgbOf(color), Math.round(aC * (o.midK ?? 0.38))] }, { offset: 1, color: [...rgbOf(color), 0] }] });
const arc = (cx, cy, rx, ry, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const BRASS = mx(GOLD, RUSTS, 0.42), BRASS_L = mx(GOLD, HAZE, 0.35);

// =====================================================================================================
// STAGE B: the great lens on its turntable: the key light. Floor pool and wet reflection first.
// =====================================================================================================
if (want('B')) {
  const [CX, CY] = LENS;
  // the room is dark: the lens is the only real light, so dim everything away from it first
  add(b.layer('room-dim', { blendMode: 'multiply' }), { tool: 'draw_gradient', layer: 'room-dim', type: 'radial', cx: CX + 30, cy: CY + 60, r: 1180, r0: 140, ...poly(rect(0, 0, W, H)), stops: [{ offset: 0, color: '#ffffff' }, { offset: 0.4, color: mx('#ffffff', SKYS, 0.4) }, { offset: 0.72, color: mx(SKYS, INK, 0.2) }, { offset: 1, color: mx(INK, SKYS, 0.72) }] });
  add(b.layer('far-haze', { blendMode: 'screen', opacity: 0.7 }), K.vGradient({ layer: 'far-haze', y0: 40, y1: 520, stops: [{ offset: 0, color: [126, 137, 153, 0] }, { offset: 0.3, color: [126, 137, 153, 175] }, { offset: 0.62, color: [126, 137, 153, 175] }, { offset: 1, color: [126, 137, 153, 0] }] }));
  // warm halo on the wall and glass behind the lens, then a tighter hot one
  add(b.layer('lens-halo', { blendMode: 'screen', opacity: 0.85 }), glow('lens-halo', [CX + 12, CY - 8], 820, mx(GOLD, RUSTS, 0.4), 190, rect(0, 0, W, H)));
  add(b.layer('lens-halo2', { blendMode: 'screen', opacity: 0.7 }), glow('lens-halo2', [CX + 8, CY - 4], 400, mx(GOLD, HAZE, 0.25), 200, rect(0, 0, W, H), { midK: 0.3 }));
  // warm pool on the iron deck and the long wet reflection of the lens
  add(b.layer('floor-pool', { blendMode: 'screen', opacity: 0.85 }), glow('floor-pool', [CX, 830], 780, mx(GOLD, RUSTS, 0.35), 205, floorPolyAll, { mid: 0.35, midK: 0.3 }));
  add(b.layer('floor-refl2', { blendMode: 'screen', opacity: 1 }), K.vGradient({ layer: 'floor-refl2', y0: 798, y1: 1080, points: [[900, 798], [1136, 798], [1300, 1080], [740, 1080]], stops: [{ offset: 0, color: [255, 226, 170, 250] }, { offset: 0.3, color: [255, 177, 74, 190] }, { offset: 1, color: [179, 86, 47, 50] }] }));
  for (let i = 0; i < 70; i++) {
    const y = 806 + Math.pow(R(), 1.4) * 270, half = 120 + (y - 798) * 0.5, x = CX + (R() - 0.5) * 2 * half * (0.35 + R() * 0.6), l = 20 + R() * 120 * ((y - 790) / 280 + 0.2);
    add(stroke('floor-refl2', [[x, y], [x + l, y + 0.8]], R() > 0.4 ? HAZE : mx(GOLD, HAZE, 0.4), 1.5 + (y - 800) / 90, { opacity: 0.2 + R() * 0.35 }));
  }
  add({ tool: 'adjust_layer', layer: 'floor-refl2', blur: 4 });
  // the deck plates cut the reflection: dark seams and bolts drawn over the lit floor
  add(b.layer('seams-lit'));
  for (const d of [9, 8, 7, 6, 5, 4.2]) { const t = Math.max(2, 22 / d); add(line('seams-lit', [[px(-4, d), py(0, d)], [px(4, d), py(0, d)]], INK, t, { opacity: 0.5 }), line('seams-lit', [[px(-4, d), py(0, d) + t], [px(4, d), py(0, d) + t]], mx(GOLD, HAZE, 0.3), Math.max(1, t * 0.3), { opacity: 0.3 })); }
  for (let X = -4; X <= 4; X++) add(line('seams-lit', [[px(X, 9), py(0, 9)], [px(X, 4.2), py(0, 4.2)]], INK, 3.2, { opacity: 0.48 }), line('seams-lit', [[px(X, 9) + 2, py(0, 9)], [px(X, 4.2) + 3, py(0, 4.2)]], mx(GOLD, HAZE, 0.3), 1.2, { opacity: 0.28 }));
  // plinth: contact shadow, flange, cast iron column, turntable
  const PL = { cx: CX, topY: 716, rx: 250, ry: 26, th: 24 };
  add(K.castShadow({ points: K.ellipsePts(CX, 822, 330, 40, 64), color: INK, near: { color: INK, blur: 8 }, far: { color: INK, opacity: 0.85, blur: 24 }, contact: [CX, 808], name: 'plat-cast', budget: b }));
  add(K.occlusion({ points: K.ellipsePts(CX, 806, 300, 34, 48), blur: 11, color: INK, name: 'plinth-occl', budget: b }));
  add(K.litForm({ layer: 'flange', points: K.ellipsePts(CX, 801, 152, 15, 60), light: [CX, 500], local: false, base: mx(IRON_L, RUSTS, 0.5), key: KEY, fill: FILL, mode: 'radial', budget: b }));
  add(K.metal({ layer: 'ped', points: K.roundedBoxPts(944, 726, 148, 76, 8), axis: 'h', base: mx(SANDS, RUSTS, 0.4), streaks: 110, seed: 5, spec: false, budget: b }));
  add(b.layer('ped-detail'));
  add(line('ped-detail', [[944, 760], [1092, 760]], INK, 3, { opacity: 0.7 }), line('ped-detail', [[944, 763], [1092, 763]], mx(GOLD, HAZE, 0.4), 1.5, { opacity: 0.45 }));
  for (const x of [960, 1076]) for (const y of [742, 782]) add(rivet('ped-detail', x, y, 3.4, mx(SANDS, GOLD, 0.3), HAZE));
  add(stroke('ped-detail', [[1004, 728], [1004, 800]], INK, 2.5, { opacity: 0.35 }), stroke('ped-detail', [[1062, 728], [1062, 800]], INK, 2.5, { opacity: 0.3 }));
  const body = [[PL.cx - PL.rx, PL.topY], ...arc(PL.cx, PL.topY + PL.th, PL.rx, PL.ry, Math.PI, 0), [PL.cx + PL.rx, PL.topY]];
  add(K.metal({ layer: 'plat-body', points: body, axis: 'h', base: mx(SANDS, RUSTS, 0.45), streaks: 150, seed: 6, spec: false, budget: b }));
  add(b.layer('plat-teeth'));
  for (let i = 1; i < 90; i++) {
    const a = (Math.PI * i) / 90, x = PL.cx - Math.cos(a) * PL.rx, yt = PL.topY + Math.sin(a) * PL.ry;
    add(line('plat-teeth', [[x, yt + 3], [x, yt + PL.th - 3]], INK, 2.2, { opacity: 0.55 }), line('plat-teeth', [[x + 1.8, yt + 3], [x + 1.8, yt + PL.th - 3]], mx(GOLD, HAZE, 0.3), 1, { opacity: 0.22 }));
  }
  add(K.litForm({ layer: 'plat-top', points: K.ellipsePts(PL.cx, PL.topY, PL.rx, PL.ry, 80), light: [CX, 430], local: false, base: mx(RUST, GOLD, 0.3), highlight: mx(GOLD, HAZE, 0.5), key: KEY, fill: FILL, mode: 'radial', budget: b }));
  add(b.layer('plat-ring'));
  add(line('plat-ring', [...K.ellipsePts(PL.cx, PL.topY, 232, 21, 80), K.ellipsePts(PL.cx, PL.topY, 232, 21, 80)[0]], mx(GOLD, RUSTS, 0.3), 3, { opacity: 0.85 }));
  add(line('plat-ring', [...K.ellipsePts(PL.cx, PL.topY + 1, 232, 21, 80), K.ellipsePts(PL.cx, PL.topY + 1, 232, 21, 80)[0]], INK, 1.5, { opacity: 0.6 }));
  add(line('plat-ring', arc(PL.cx, PL.topY, PL.rx - 3, PL.ry - 1.5, Math.PI * 1.08, Math.PI * 1.9, 40), mx(GOLD, HAZE, 0.5), 2, { opacity: 0.8 }));
  add(b.flatten());

  // ---- the lens: square Fresnel panel in a brass frame, concentric prism rings from the lamp ----
  const FRAME = K.roundedBoxPts(780, 228, 476, 472, 20), GLASS = K.roundedBoxPts(800, 248, 436, 432, 12);
  // two legs to the turntable, two hanging rods to the dome above
  add(b.layer('lens-legs'));
  for (const x of [832, 1204]) {
    add(line('lens-legs', [[x, 690], [x, 722]], INK, 11, { opacity: 0.95 }), line('lens-legs', [[x - 2, 690], [x - 2, 720]], mx(BRASS, HAZE, 0.2), 7), line('lens-legs', [[x + 1, 690], [x + 1, 720]], BRASS_L, 2, { opacity: 0.8 }));
    add(line('lens-legs', [[x, 232], [x, 64]], INK, 9, { opacity: 0.9 }), line('lens-legs', [[x - 1, 232], [x - 1, 64]], mx(IRON_L, BRASS, 0.3), 5), line('lens-legs', [[x + 2, 232], [x + 2, 64]], BRASS_L, 1.4, { opacity: 0.7 }));
  }
  add(K.metal({ layer: 'lens-frame', points: FRAME, axis: 'h', base: BRASS, streaks: 200, seed: 8, spec: false, budget: b }));
  const RMAX = 330, DOME = 88;
  const CTRL = [[0, mx('#ffffff', GOLD, 0.06)], [0.12, mx(PAPER, GOLD, 0.1)], [0.26, mx(PAPER, GOLD, 0.32)], [0.42, mx(GOLD, PAPER, 0.4)], [0.54, GOLD], [0.64, mx(GOLD, RUSTS, 0.55)], [0.72, mx(RUSTS, INK, 0.4)], [0.9, mx(RUSTS, INK, 0.62)], [1, mx(RUSTS, INK, 0.75)]];
  const sampleCtrl = (t) => { for (let i = 1; i < CTRL.length; i++) if (t <= CTRL[i][0]) return mx(CTRL[i - 1][1], CTRL[i][1], (t - CTRL[i - 1][0]) / (CTRL[i][0] - CTRL[i - 1][0])); return CTRL[CTRL.length - 1][1]; };
  const ringCol = (r, bright) => { const base = sampleCtrl(Math.min(1, r / RMAX)); return bright ? base : mx(base, INK, 0.85); };
  const stops = [{ offset: 0, color: mx(PAPER, HAZE, 0.3) }, { offset: (DOME - 6) / RMAX, color: mx(PAPER, GOLD, 0.3) }, { offset: (DOME - 0.5) / RMAX, color: mx(GOLD, RUSTS, 0.4) }];
  for (let r = DOME, k = 0; r < RMAX - 8; k++) {
    const p = 11.5 - Math.min(4, (r - DOME) / 60);
    stops.push({ offset: r / RMAX, color: ringCol(r, false) }, { offset: (r + 1.1) / RMAX, color: ringCol(r + 1, true) }, { offset: (r + p * 0.5) / RMAX, color: mx(ringCol(r + p * 0.5, true), ringCol(r + p * 0.5, false), 0.3) }, { offset: (r + p - 1.4) / RMAX, color: mx(ringCol(r + p, true), ringCol(r + p, false), 0.68) });
    r += p;
  }
  stops.push({ offset: 1, color: ringCol(RMAX, false) });
  add(b.layer('lens-glass'), { tool: 'draw_gradient', layer: 'lens-glass', type: 'radial', cx: CX + 8, cy: CY - 4, r: RMAX, r0: 0, ...poly(GLASS), stops });
  // the lamp dome at the centre: the brightest point of the picture
  add(b.layer('lens-dome', { clipToBelow: true }), { tool: 'draw_gradient', layer: 'lens-dome', type: 'radial', cx: CX + 6, cy: CY - 3, r: DOME, r0: 0, ...poly(K.circlePts(CX + 8, CY - 4, DOME, 72)), stops: [{ offset: 0, color: '#ffffff' }, { offset: 0.3, color: mx(PAPER, '#ffffff', 0.45) }, { offset: 0.6, color: mx(PAPER, GOLD, 0.3) }, { offset: 0.86, color: mx(GOLD, RUSTS, 0.15) }, { offset: 1, color: mx(RUSTS, INK, 0.35) }] });
  add(stroke('lens-dome', [...K.circlePts(CX + 8, CY - 4, DOME + 1, 72), K.circlePts(CX + 8, CY - 4, DOME + 1, 72)[0]], mx(RUSTS, INK, 0.5), 5, { opacity: 0.9 }));
  add(b.layer('lens-spokes', { clipToBelow: true }));
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    add(line('lens-spokes', [[CX + 8 + c * (DOME + 3), CY - 4 + s * (DOME + 3)], [CX + 8 + c * 330, CY - 4 + s * 330]], INK, 1.5, { opacity: k % 3 === 0 ? 0.3 : 0.14 }));
  }
  // cool reflection of the storm windows across the upper glass, and a dark dome cap that keeps the upper lens quiet
  add(b.layer('lens-reflect', { blendMode: 'screen', clipToBelow: true, opacity: 0.55 }));
  add(fill('lens-reflect', poly([[830, 250], [915, 250], [1090, 680], [1010, 680]]), mx(SKY, HAZE, 0.35), { opacity: 0.55 }), fill('lens-reflect', poly([[935, 250], [952, 250], [1124, 680], [1108, 680]]), mx(SKY, HAZE, 0.5), { opacity: 0.7 }));
  add({ tool: 'adjust_layer', layer: 'lens-reflect', blur: 3 });
  add(b.layer('lens-cap', { blendMode: 'multiply', clipToBelow: true }), K.vGradient({ layer: 'lens-cap', y0: 248, y1: 440, stops: [{ offset: 0, color: [...rgbOf(mx(INK, SKYS, 0.5)), 250] }, { offset: 0.55, color: [...rgbOf(mx(INK, SKYS, 0.5)), 205] }, { offset: 1, color: [255, 255, 255, 0] }] }));
  // frame hardware: two vertical brass bars, bolts, corner brackets, lit edges
  add(b.layer('lens-hw'));
  for (const x of [890, 1146]) {
    add(line('lens-hw', [[x, 248], [x, 680]], INK, 15, { opacity: 0.9 }), line('lens-hw', [[x - 1, 248], [x - 1, 680]], mx(BRASS, INK, 0.25), 11), line('lens-hw', [[x + 3.5, 248], [x + 3.5, 680]], BRASS_L, 2.2, { opacity: 0.85 }), line('lens-hw', [[x - 4.5, 248], [x - 4.5, 680]], INK, 2, { opacity: 0.4 }));
    for (let y = 262; y < 680; y += 42) add(rivet('lens-hw', x - 1, y, 3, BRASS, PAPER));
  }
  for (let x = 806; x <= 1230; x += 34) { add(rivet('lens-hw', x, 238, 3.6, BRASS, PAPER), rivet('lens-hw', x, 690, 3.6, BRASS, PAPER)); }
  for (let y = 264; y <= 670; y += 34) { add(rivet('lens-hw', 790, y, 3.6, BRASS, PAPER), rivet('lens-hw', 1246, y, 3.6, BRASS, PAPER)); }
  add(line('lens-hw', [[800, 247], [1236, 247]], INK, 3, { opacity: 0.7 }), line('lens-hw', [[800, 681], [1236, 681]], INK, 3, { opacity: 0.7 }), line('lens-hw', [[799, 248], [799, 680]], INK, 3, { opacity: 0.7 }), line('lens-hw', [[1237, 248], [1237, 680]], INK, 3, { opacity: 0.7 }));
  add(line('lens-hw', [[790, 229], [1246, 229]], PAPER, 2.5, { opacity: 0.85 }), line('lens-hw', [[1255, 244], [1255, 690]], mx(PAPER, GOLD, 0.35), 2.5, { opacity: 0.85 }), line('lens-hw', [[781, 244], [781, 690]], mx(GOLD, SKYS, 0.5), 2, { opacity: 0.5 }));
  for (const [x, y, sx, sy] of [[780, 228, 1, 1], [1256, 228, -1, 1], [780, 700, 1, -1], [1256, 700, -1, -1]]) {
    add(fill('lens-hw', poly([[x, y], [x + sx * 52, y], [x, y + sy * 52]]), mx(BRASS, INK, 0.2), { opacity: 0.95 }));
    add(line('lens-hw', [[x + sx * 6, y + sy * 46], [x + sx * 46, y + sy * 6]], mx(BRASS_L, HAZE, 0.2), 2, { opacity: 0.75 }));
    add(rivet('lens-hw', x + sx * 14, y + sy * 14, 4.4, BRASS, PAPER));
  }
  add(K.specular({ layer: 'lens-spec', at: [1176, 232], rx: 40, ry: 2.6, rot: 0, color: PAPER, blur: 1.4, budget: b }));
  // bloom: the lens lights its own air
  add(b.layer('lens-bloom', { blendMode: 'screen', opacity: 0.8 }), { tool: 'draw_light', layer: 'lens-bloom', kind: 'pool', cx: CX + 8, cy: CY - 4, radius: 330, innerRadius: 6, color: mx(GOLD, HAZE, 0.2), coreColor: mx(PAPER, GOLD, 0.2), intensity: 0.5, blend: 'add', falloff: 2.4 });
  add(b.flatten());
}

// =====================================================================================================
// STAGE C: foreground props. Power panel (lower left), tide-log lectern (right), the cable between.
// =====================================================================================================
if (want('C')) {
  const [CX, CY] = LENS;
  // the deck falls away to dark at both sides (before the props, so they are not cut by it)
  add(b.layer('floor-dim', { blendMode: 'multiply' }), K.hGradient({ layer: 'floor-dim', x0: 0, x1: W, y: 900, points: floorPolyAll, stops: [{ offset: 0, color: mx(INK, SKYS, 0.3) }, { offset: 0.22, color: mx('#ffffff', SKYS, 0.35) }, { offset: 0.4, color: mx('#ffffff', SKYS, 0.08) }, { offset: 0.62, color: mx('#ffffff', SKYS, 0.08) }, { offset: 0.8, color: mx('#ffffff', SKYS, 0.35) }, { offset: 1, color: mx(INK, SKYS, 0.3) }] }));
  // separation: a cool window glow on the wall behind the panel, a warm one behind the lectern, so both read against the dark
  add(b.layer('back-cool', { blendMode: 'screen', opacity: 0.8 }), glow('back-cool', [250, 700], 300, mx(SKY, HAZE, 0.35), 170, rect(0, 0, W, H), { mid: 0.5, midK: 0.45 }));
  add(b.layer('back-warm', { blendMode: 'screen', opacity: 0.8 }), glow('back-warm', [1600, 860], 280, mx(GOLD, RUSTS, 0.45), 190, rect(0, 0, W, H), { mid: 0.5, midK: 0.45 }));
  // ---- power panel: faded teal switchgear cabinet, its right face turned to the lens ----
  add(b.layer('prop-floor', { blendMode: 'screen', opacity: 0.8 }), glow('prop-floor', [340, 1010], 340, mx(GOLD, RUSTS, 0.5), 215, floorPolyAll, { mid: 0.4, midK: 0.35 }), glow('prop-floor', [1600, 1010], 340, mx(GOLD, RUSTS, 0.5), 215, floorPolyAll, { mid: 0.4, midK: 0.35 }));
  const PB = { x: 96, baseY: 965, w: 236, h: 372, d: [48, 28] };
  const PF = K.extrudedBox(PB);
  add(K.castShadow({ points: K.shadowHull([[96, 965], [332, 965], [380, 937], [144, 937]], [-130, 62]), color: INK, near: { color: INK, blur: 6 }, far: { color: INK, opacity: 0.8, blur: 22 }, contact: [200, 958], name: 'panel-cast', budget: b }));
  add(K.occlusion({ points: K.shadowHull([[96, 965], [332, 965], [380, 937], [144, 937]], [6, 5]), blur: 8, color: INK, name: 'panel-occl', budget: b }));
  add(K.litBox({ layer: 'panel', box: PB, light: [CX, CY], base: mx(SIGS, INK, 0.42), key: KEY, fill: FILL, streaks: 170, seed: 12, bounce: { at: [260, 962], r: 230, color: mx(RUST, GOLD, 0.2), opacity: 0.5 }, budget: b }));
  add(b.layer('panel-detail'));
  const L = 'panel-detail';
  // label plate and header louvre
  add(fill(L, poly(rect(110, 604, 150, 20)), mx(HAZE, PAPER, 0.3), { opacity: 0.9 }), line(L, [[116, 610], [210, 610]], INK, 2, { opacity: 0.75 }), line(L, [[116, 617], [180, 617]], INK, 2, { opacity: 0.6 }));
  for (let i = 0; i < 4; i++) add(line(L, [[112, 636 + i * 8], [316, 636 + i * 8]], INK, 3, { opacity: 0.55 }), line(L, [[112, 639 + i * 8], [316, 639 + i * 8]], mx(SIGS, HAZE, 0.35), 1.2, { opacity: 0.3 }));
  // three gauges
  [[152, 706, 2.2], [214, 706, 3.1], [276, 706, 4.4]].forEach(([x, y, ang], i) => {
    const r = 25;
    add(dot(L, x, y, r + 6, mx(INK, BRASS, 0.2)), dot(L, x, y, r + 3.5, BRASS), dot(L, x, y, r + 1.2, INK), dot(L, x, y, r, mx(HAZE, SIGS, 0.18)));
    for (let k = 0; k <= 10; k++) { const a = Math.PI * 0.8 + (k / 10) * Math.PI * 1.4, c = Math.cos(a), s = Math.sin(a); add(line(L, [[x + c * r * 0.76, y + s * r * 0.76], [x + c * r * 0.92, y + s * r * 0.92]], INK, 1.6, { opacity: 0.85 })); }
    const na = Math.PI * 0.8 + (ang / 4.6) * Math.PI * 1.4;
    add(line(L, [[x, y], [x + Math.cos(na) * r * 0.82, y + Math.sin(na) * r * 0.82]], i === 2 ? RUST : INK, 2.4), dot(L, x, y, 3.6, BRASS));
    add(line(L, arc(x, y, r * 0.72, r * 0.72, -1.25, -0.25, 12), PAPER, 2, { opacity: 0.55 }));
  });
  // indicator lamps (lit) and breaker bank
  add(b.layer('panel-lamps', { blendMode: 'screen' }));
  [[118, SIG, 1], [152, GOLD, 1], [186, RUST, 0.5], [220, SIG, 1], [254, GOLD, 0.45], [288, SIG, 0.5], [314, GOLD, 1]].forEach(([x, c, k]) => {
    add(dot('panel-lamps', x, 752, 6, mx(INK, c, k)), { tool: 'draw_light', layer: 'panel-lamps', kind: 'pool', cx: x, cy: 752, radius: 22 + 10 * k, innerRadius: 2, color: c, coreColor: HAZE, intensity: 0.7 * k, blend: 'add', falloff: 2.5 });
  });
  add(b.layer('panel-detail2'));
  const L2 = 'panel-detail2';
  for (let i = 0; i < 8; i++) {
    const x = 114 + i * 26, up = i % 3 !== 1;
    add(fill(L2, poly(rect(x, 786, 17, 36)), RUB), fill(L2, poly(rect(x + 1, 787, 15, 4)), mx(SIGS, HAZE, 0.3), { opacity: 0.4 }));
    add(line(L2, [[x + 8.5, 804], [x + 8.5, up ? 790 : 818]], mx(HAZE, SIGS, 0.35), 5), line(L2, [[x + 10.5, 804], [x + 10.5, up ? 790 : 818]], PAPER, 1.4, { opacity: 0.6 }));
  }
  add(line(L2, [[214, 850], [214, 940]], INK, 3, { opacity: 0.85 }), line(L2, [[217, 850], [217, 940]], mx(SIGS, HAZE, 0.35), 1.3, { opacity: 0.3 }), line(L2, [[104, 846], [324, 846]], INK, 3, { opacity: 0.7 }));
  add(fill(L2, poly(rect(222, 886, 12, 44)), INK), fill(L2, poly(rect(224, 888, 8, 40)), BRASS), line(L2, [[231, 890], [231, 926]], BRASS_L, 1.6, { opacity: 0.8 }));
  add(fill(L2, poly(rect(98, 940, 232, 18)), INK));
  for (let x = 98; x < 326; x += 24) add(line(L2, [[x, 958], [x + 14, 940]], GOLD, 7, { opacity: 0.8 }));
  for (let x = 106; x <= 326; x += 24) add(rivet(L2, x, 600, 3, mx(SIGS, HAZE, 0.3), PAPER), rivet(L2, x, 960, 3, mx(SIGS, HAZE, 0.3), PAPER));
  for (let y = 622; y <= 946; y += 26) add(rivet(L2, 103, y, 3, mx(SIGS, HAZE, 0.3), PAPER), rivet(L2, 325, y, 3, mx(SIGS, HAZE, 0.3), PAPER));
  // side louvres facing the lens
  for (let i = 0; i < 12; i++) {
    const f = 0.46 + i * 0.038, a = lerpP(PF.side[0], PF.side[3], f), c2 = lerpP(PF.side[1], PF.side[2], f);
    add(line(L2, [a, c2], INK, 2.6, { opacity: 0.7 }), line(L2, [[a[0], a[1] + 2.4], [c2[0], c2[1] + 2.4]], mx(GOLD, HAZE, 0.4), 1.2, { opacity: 0.55 }));
  }
  add(b.layer('panel-rim', { blendMode: 'screen' }), line('panel-rim', [[332, 600], [332, 962]], mx(GOLD, HAZE, 0.3), 3, { opacity: 0.8 }), line('panel-rim', [[380, 568], [380, 934]], mx(GOLD, RUST, 0.3), 2.4, { opacity: 0.6 }), line('panel-rim', [[332, 600], [380, 568]], mx(GOLD, HAZE, 0.3), 2.4, { opacity: 0.7 }), line('panel-rim', [[96, 600], [332, 600]], mx(GOLD, HAZE, 0.2), 1.8, { opacity: 0.45 }));
  // rust bleeding from the rivets and the foot
  add(b.layer('panel-rust', { blendMode: 'multiply', opacity: 0.9 }));
  for (let i = 0; i < 34; i++) { const x = 104 + R() * 224, y0 = 640 + R() * 300; add(stroke('panel-rust', [[x, y0], [x + (R() - 0.5) * 5, y0 + 26 + R() * 90]], mx(RUSTS, RUST, 0.2), 3 + R() * 7, { brush: 'dry_brush', opacity: 0.16 + R() * 0.2, seed: 300 + i })); }
  // conduit up the wall, with clamps
  add(b.layer('conduit'));
  for (const [x, w] of [[342, 10], [358, 8]]) {
    add(line('conduit', [[x, 566], [x, 70]], INK, w + 4, { opacity: 0.95 }), line('conduit', [[x - 0.5, 566], [x - 0.5, 70]], mx(IRON_L, SIGS, 0.35), w), line('conduit', [[x + w * 0.28, 566], [x + w * 0.28, 70]], mx(HAZE, GOLD, 0.3), 1.6, { opacity: 0.6 }));
  }
  for (let y = 120; y < 560; y += 96) add(fill('conduit', poly(rect(335, y, 31, 9)), mx(BRASS, INK, 0.3)), line('conduit', [[336, y + 1.5], [365, y + 1.5]], BRASS_L, 1.2, { opacity: 0.7 }), rivet('conduit', 339, y + 4.5, 1.8, BRASS, PAPER), rivet('conduit', 362, y + 4.5, 1.8, BRASS, PAPER));
  // power cable to the turntable, sagging across the deck
  add(b.layer('cable'));
  const cab = [[352, 958, 0.95], [430, 1006, 1], [560, 1034, 1], [700, 1004, 0.78], [820, 930, 0.5], [935, 822, 0.32]];
  add(stroke('cable', cab, INK, 21, { brush: 'pen', smooth: true, opacity: 0.9 }), stroke('cable', cab, RUB, 17, { brush: 'pen', smooth: true }), stroke('cable', cab.map(([x, y, p]) => [x + 3, y - 4, p]), mx(HAZE, SKYS, 0.35), 3.5, { brush: 'pen', smooth: true, opacity: 0.4 }));
  add(stroke('cable', cab.map(([x, y, p]) => [x + 4, y - 5, p]), mx(GOLD, HAZE, 0.3), 1.8, { brush: 'pen', smooth: true, opacity: 0.45 }));
  add(b.flatten());

  // ---- tide-log lectern: oak desk with the ledger open, lit from the lens side ----
  const LB = { x: 1500, baseY: 994, w: 214, h: 130, d: [-48, 30] };
  const LF = K.extrudedBox(LB), top = LF.top, oak = mx(RUSTS, INK, 0.5), RISE = 58;
  const deskQ = [top[0], top[1], [top[2][0], top[2][1] - RISE], [top[3][0], top[3][1] - RISE]];
  const Q = (u, v) => lerpP(lerpP(deskQ[0], deskQ[1], u), lerpP(deskQ[3], deskQ[2], u), v);
  const FP = [[1500, 994], [1714, 994], [1666, 964], [1452, 964]];
  add(K.castShadow({ points: K.shadowHull(FP, [150, 62]), color: INK, near: { color: INK, blur: 6 }, far: { color: INK, opacity: 0.8, blur: 22 }, contact: [1700, 990], name: 'lect-cast', budget: b }));
  add(K.occlusion({ points: K.shadowHull(FP, [6, 4]), blur: 7, color: INK, name: 'lect-occl', budget: b }));
  add(K.litBox({ layer: 'lect', box: LB, light: [CX, CY], base: oak, key: KEY, fill: FILL, streaks: 90, seed: 31, bounce: { at: [1600, 990], r: 190, color: mx(RUST, GOLD, 0.2), opacity: 0.45 }, budget: b }));
  add(b.layer('lect-detail'));
  const L3 = 'lect-detail';
  // slanted reading desk on the cabinet: lit left wedge, wood top, brass ledge
  add(fill(L3, poly([top[0], top[3], deskQ[3]]), mx(oak, GOLD, 0.3)), line(L3, [top[0], deskQ[3]], mx(GOLD, HAZE, 0.35), 2, { opacity: 0.7 }));
  add({ tool: 'draw_gradient', layer: L3, type: 'linear', x0: deskQ[0][0], y0: deskQ[0][1], x1: deskQ[1][0], y1: deskQ[1][1], ...poly(deskQ), stops: [{ offset: 0, color: mx(oak, GOLD, 0.38) }, { offset: 0.6, color: mx(oak, GOLD, 0.12) }, { offset: 1, color: oak }] });
  for (let i = 0; i < 26; i++) { const v = R(), a = Q(0.01, v), c = Q(0.99, v); add(stroke(L3, [a, c], INK, 1.2 + R() * 1.4, { brush: 'dry_brush', opacity: 0.12 + R() * 0.18, seed: 400 + i })); }
  add(line(L3, [deskQ[0], deskQ[1]], mx(INK, BRASS, 0.3), 7), line(L3, [[deskQ[0][0], deskQ[0][1] - 1.5], [deskQ[1][0], deskQ[1][1] - 1.5]], BRASS_L, 2, { opacity: 0.85 }));
  // drawer and panel mouldings on the front face, plank lines on the lit left face
  add(line(L3, [...K.roundedBoxPts(1518, 886, 178, 96, 3), K.roundedBoxPts(1518, 886, 178, 96, 3)[0]], INK, 3, { opacity: 0.75 }));
  add(line(L3, [[1520, 982], [1694, 982]], mx(GOLD, HAZE, 0.3), 1.4, { opacity: 0.4 }), line(L3, [[1518, 934], [1696, 934]], INK, 2.4, { opacity: 0.6 }));
  add(dot(L3, 1607, 910, 7, mx(INK, BRASS, 0.2)), dot(L3, 1607, 909, 5.6, BRASS), dot(L3, 1605, 907, 2.2, PAPER, { opacity: 0.8 }), fill(L3, poly(rect(1604, 950, 6, 12)), INK, { opacity: 0.8 }), dot(L3, 1607, 950, 4, BRASS));
  for (let i = 1; i < 4; i++) add(line(L3, [lerpP(LF.side[0], LF.side[1], i / 4), lerpP(LF.side[3], LF.side[2], i / 4)], INK, 2.2, { opacity: 0.55 }));
  // the tide log: an open ledger, lit from the lens side
  const pageL = [Q(0.06, 0.1), Q(0.495, 0.1), Q(0.495, 0.9), Q(0.06, 0.9)], pageR = [Q(0.505, 0.1), Q(0.94, 0.1), Q(0.94, 0.9), Q(0.505, 0.9)];
  const pageFill = (pts, c0, c1) => ({ tool: 'draw_gradient', layer: L3, type: 'linear', x0: pts[0][0], y0: pts[0][1], x1: pts[1][0], y1: pts[1][1], ...poly(pts), stops: [{ offset: 0, color: c0 }, { offset: 1, color: c1 }] });
  add(fill(L3, poly([Q(0.04, 0.07), Q(0.96, 0.07), Q(0.96, 0.93), Q(0.04, 0.93)]), mx(RUSTS, INK, 0.65)));
  add(pageFill(pageL, mx(PAPER, GOLD, 0.2), mx(PAPER, SANDS, 0.3)), pageFill(pageR, mx(PAPER, SANDS, 0.25), mx(PAPER, SANDS, 0.5)));
  for (let i = 0; i < 11; i++) {
    const v = 0.17 + i * 0.066, e = 0.44 - (i % 3) * 0.05;
    add(line(L3, [Q(0.1, v), Q(e, v)], INK, 1.3, { opacity: 0.6 }));
    if (i < 8) add(line(L3, [Q(0.55, v), Q(0.55 + 0.1 + (i % 2) * 0.05, v)], INK, 1.3, { opacity: 0.55 }), line(L3, [Q(0.74, v), Q(0.74 + 0.12, v)], INK, 1.3, { opacity: 0.45 }));
  }
  add(line(L3, Array.from({ length: 12 }, (_, k) => Q(0.56 + k * 0.032, 0.74 - 0.07 - 0.1 * Math.sin(k * 0.62 + 0.3))), RUST, 2.4, { smooth: true, opacity: 0.95 }));
  add(line(L3, [Q(0.5, 0.1), Q(0.5, 0.9)], INK, 3, { opacity: 0.55 }), line(L3, [Q(0.49, 0.1), Q(0.49, 0.9)], INK, 6, { opacity: 0.16 }));
  add(line(L3, [Q(0.07, 0.9), Q(0.495, 0.9)], mx(PAPER, HAZE, 0.2), 2, { opacity: 0.8 }), line(L3, [Q(0.505, 0.9), Q(0.94, 0.9)], mx(PAPER, HAZE, 0.2), 2, { opacity: 0.6 }));
  add(line(L3, [Q(0.53, 0.92), [Q(0.53, 0.92)[0] + 3, Q(0.53, 0.92)[1] + 28]], RUST, 3.2, { opacity: 0.95 }));
  add(b.layer('lect-rim', { blendMode: 'screen' }), line('lect-rim', [[1452, 840], [1452, 964]], mx(GOLD, HAZE, 0.3), 3, { opacity: 0.85 }), line('lect-rim', [[1452, 840], [1500, 994]].slice(0, 1).concat([[1500, 870]]), mx(GOLD, HAZE, 0.3), 2.2, { opacity: 0.6 }), line('lect-rim', [[1500, 994], [1714, 994]], mx(GOLD, RUST, 0.3), 2, { opacity: 0.45 }));
  // foreground props sit in the dark: dim toward both edges
  add(b.layer('fg-dim', { blendMode: 'multiply' }), K.hGradient({ layer: 'fg-dim', x0: 40, x1: 640, y: 500, stops: [{ offset: 0, color: mx('#ffffff', INK, 0.58) }, { offset: 1, color: '#ffffff' }] }), K.hGradient({ layer: 'fg-dim', x0: 1900, x1: 1380, y: 500, stops: [{ offset: 0, color: mx('#ffffff', INK, 0.55) }, { offset: 1, color: '#ffffff' }] }));
  add(b.flatten());
}

// =====================================================================================================
// STAGE D: the keeper at mid distance (1.75 m), shafts, dust, finish.
// =====================================================================================================
if (want('D')) {
  const [CX, CY] = LENS;
  const KX = 1338, KF = 905, KH = 330; // d = 6.4 m: 188 px/m, 1.75 m = 330 px
  const u = KH / 7.5, ky = (hs) => KF - hs * u;
  // the keeper: hooded oilskin coat, drawn as a clean lit silhouette (facing the lens, so lit from the left)
  const P = (pts) => pts.map(([dx, hs]) => [Math.round((KX + dx * u) * 10) / 10, Math.round(ky(hs) * 10) / 10]);
  const coat = P([[-0.98, 2.3], [-0.9, 3.4], [-0.92, 4.5], [-1.16, 5.55], [-0.95, 5.95], [-0.6, 6.1], [-0.62, 6.55], [-0.4, 7.2], [0.08, 7.5], [0.55, 7.25], [0.7, 6.6], [0.72, 6.05], [1.15, 5.7], [1.02, 4.5], [1.0, 3.4], [1.08, 2.3], [0.2, 2.18], [-0.5, 2.2]]);
  const legL = P([[-0.62, 2.4], [-0.58, 1.2], [-0.52, 0.3], [-0.05, 0.3], [-0.06, 1.2], [-0.04, 2.4]]), legR = P([[0.04, 2.4], [0.06, 1.2], [0.1, 0.3], [0.6, 0.3], [0.56, 1.2], [0.64, 2.4]]);
  const bootL = P([[-1.0, 0.05], [-0.98, 0.3], [-0.55, 0.42], [-0.05, 0.38], [-0.04, 0.05]]), bootR = P([[-0.3, 0.05], [-0.28, 0.3], [0.15, 0.42], [0.62, 0.38], [0.64, 0.05]]);
  add(b.layer('keeper-floor', { blendMode: 'screen', opacity: 0.8 }), glow('keeper-floor', [KX + 100, KF + 30], 380, mx(GOLD, RUSTS, 0.45), 215, floorPolyAll, { mid: 0.4, midK: 0.35 }));
  add(K.castShadow({ points: K.capsulePts([KX, KF], [KX + 8.2 * u, KF + 1.7 * u], 0.5 * u, 0.2 * u, 8), color: INK, near: { color: INK, blur: 5 }, far: { color: INK, opacity: 0.8 }, contact: [KX, KF], name: 'keeper-cast', budget: b }));
  add(K.occlusion({ points: K.ellipsePts(KX, KF, 0.9 * u, 0.12 * u, 24), blur: 4, color: INK, name: 'keeper-occl', budget: b }));
  add(b.layer('keeper-legs'));
  for (const [pts, base] of [[legR, mx(RUB, SKYS, 0.1)], [legL, mx(RUB, SKYS, 0.2)]]) add(K.litForm({ layer: 'keeper-legs', points: pts, light: [CX, CY], base, key: KEY, fill: FILL, mode: 'linear', create: false }));
  for (const pts of [bootR, bootL]) add(K.litForm({ layer: 'keeper-legs', points: pts, light: [CX, CY], base: mx(RUB, INK, 0.3), key: KEY, fill: FILL, mode: 'linear', create: false }));
  add(K.litForm({ layer: 'keeper-coat', points: coat, light: [CX - 600, CY - 100], local: false, base: mx(OIL, INK, 0.4), shade: mx(OILS, INK, 0.3), core: mx(OILS, INK, 0.65), highlight: mx(OIL, GOLD, 0.3), key: KEY, fill: FILL, mode: 'linear', pad: 0.05, budget: b }));
  add(b.layer('keeper-detail'));
  // sleeve seams, belt, hood opening, satchel
  add(line('keeper-detail', P([[-1.0, 5.4], [-0.95, 4.0], [-0.9, 3.0]]), mx(OILS, INK, 0.5), 2.2, { smooth: true, opacity: 0.8 }), line('keeper-detail', P([[0.92, 5.5], [1.0, 4.0], [1.0, 3.0]]), mx(OILS, INK, 0.6), 2.2, { smooth: true, opacity: 0.8 }));
  add(line('keeper-detail', P([[-0.92, 4.0], [1.0, 4.0]]), INK, u * 0.13, { opacity: 0.85 }), dot('keeper-detail', KX - 0.15 * u, ky(4.0), u * 0.11, BRASS, { opacity: 0.9 }));
  add(line('keeper-detail', P([[-0.25, 5.9], [-0.15, 4.2], [0.0, 2.4]]), mx(OILS, INK, 0.55), 1.8, { smooth: true, opacity: 0.7 }), line('keeper-detail', P([[0.4, 5.5], [0.5, 3.8], [0.45, 2.4]]), mx(OILS, INK, 0.55), 1.6, { smooth: true, opacity: 0.6 }));
  add(fill('keeper-detail', { shape: 'ellipse', cx: KX - 0.3 * u, cy: ky(6.78), rx: 0.3 * u, ry: 0.42 * u }, mx(INK, RUSTS, 0.25), { opacity: 0.95 }));
  add(fill('keeper-detail', poly(P([[-1.3, 3.55], [-0.92, 3.5], [-0.9, 4.2], [-1.28, 4.25]])), mx(RUST, INK, 0.35)), line('keeper-detail', P([[-1.28, 4.25], [-0.9, 4.2]]), mx(RUST, GOLD, 0.4), 1.6, { opacity: 0.8 }));
  add(K.rimLight({ layer: 'keeper-rim', points: coat, side: [-1, -0.2], color: mx(GOLD, HAZE, 0.3), width: 3.6, opacity: 0.95, clip: false, budget: b }));
  add(K.rimLight({ layer: 'keeper-rim2', points: [...legL], side: 'left', color: mx(GOLD, HAZE, 0.2), width: 1.8, opacity: 0.7, clip: false, budget: b }));
  // head lamp: sodium pool and a short beam toward the lens
  add(b.layer('keeper-lamp', { blendMode: 'screen' }), { tool: 'draw_light', layer: 'keeper-lamp', kind: 'pool', cx: KX - 0.55 * u, cy: ky(6.95), radius: 95, innerRadius: 3, color: GOLD, coreColor: PAPER, intensity: 1, blend: 'add', falloff: 2.2 });
  add(b.flatten());
  // shafts from the lens through the haze, and drifting dust
  add(K.shafts({ from: [CX + 8, CY - 4], to: [[300, 1070], [1660, 1070], [1600, 650], [880, 1080]], color: mx(GOLD, HAZE, 0.3), intensity: 0.26, radius: [130, 120, 70, 90], blur: 18, opacity: 0.8, budget: b }));
  add(K.dust({ area: { x: 500, y: 150, width: 1000, height: 650 }, count: 45, color: mx(GOLD, HAZE, 0.4), budget: b }));
  add(b.flatten());
  add(b.layer('near-dim', { blendMode: 'multiply' }), { tool: 'draw_gradient', layer: 'near-dim', type: 'radial', cx: 1020, cy: 980, r: 1250, r0: 540, ...poly(rect(0, 0, W, H)), stops: [{ offset: 0, color: '#ffffff' }, { offset: 0.5, color: mx('#ffffff', SKYS, 0.35) }, { offset: 1, color: mx(INK, SKYS, 0.5) }] });
  add(b.layer('lift', { blendMode: 'screen', opacity: 0.5 }), { tool: 'draw_gradient', layer: 'lift', type: 'radial', cx: 960, cy: 540, r: 1250, r0: 420, ...poly(rect(0, 0, W, H)), stops: [{ offset: 0, color: [47, 64, 95, 0] }, { offset: 1, color: [47, 64, 95, 170] }] });
  add(K.grain({ opacity: 0.05, budget: b }), K.vignette({ opacity: 0.6, w: W, h: H, color: mx(INK, SKYS, 0.5), budget: b }));
}


// =====================================================================================================
// STAGE E: production notes drawn on the plate. Metre dimensions (true to the projection: lens 135 px/m,
// panel 188 px/m, keeper 106 px/m), a 3 m scale bar on the deck, numbered material callouts with a key,
// and a small plan view. All in concept colours (paper and ink), on top of the finished picture.
// =====================================================================================================
// Off by default (tool v2): key art is a picture, not a hand-off sheet. ANNOTATE=1 draws it for a review copy.
if ((STAGE === 'all' && process.env.ANNOTATE) || STAGE === 'E') {
  add(b.flatten());
  add(b.layer('ann-halo'), b.layer('ann'));
  const T = (t, x, y, size, o = {}) => {
    add({ tool: 'draw_text', layer: 'ann-halo', text: t, x: x + 1.5, y: y + 1.5, size, font: o.font || 'bold', align: o.align || 'left', color: INK });
    add({ tool: 'draw_text', layer: 'ann', text: t, x, y, size, font: o.font || 'bold', align: o.align || 'left', color: o.color || PAPER });
  };
  const L2 = (pts, w = 2, c = PAPER) => { add(line('ann-halo', pts, INK, w + 3, { opacity: 0.8 }), line('ann', pts, c, w, { opacity: 0.95 })); };
  // dimension: line with end ticks, label centred on a dark chip
  const dimH = (x0, x1, y, label) => { L2([[x0, y], [(x0 + x1) / 2 - 42, y]]); L2([[(x0 + x1) / 2 + 42, y], [x1, y]]); L2([[x0, y - 9], [x0, y + 9]]); L2([[x1, y - 9], [x1, y + 9]]);
    const mid = (x0 + x1) / 2; add(fill('ann-halo', poly(rect(mid - 40, y - 15, 80, 30)), INK, { opacity: 0.85 })); T(label, mid, y - 12, 22, { align: 'center' }); };
  const dimV = (x, y0, y1, label) => { L2([[x, y0], [x, (y0 + y1) / 2 - 17]]); L2([[x, (y0 + y1) / 2 + 17], [x, y1]]); L2([[x - 9, y0], [x + 9, y0]]); L2([[x - 9, y1], [x + 9, y1]]);
    const mid = (y0 + y1) / 2; add(fill('ann-halo', poly(rect(x - 40, mid - 15, 80, 30)), INK, { opacity: 0.85 })); T(label, x, mid - 12, 22, { align: 'center' }); };
  // scale bar on the deck at 214 px/m (depth 5.6 m): 0 to 3 m, alternating blocks
  const SBX = 1090, SBY = 1034, PPM = 214;
  for (let i = 0; i < 3; i++) add(fill('ann', poly(rect(SBX + i * PPM, SBY, PPM, 12)), i % 2 ? RUST : PAPER), line('ann-halo', [...rect(SBX + i * PPM, SBY, PPM, 12), [SBX + i * PPM, SBY]], INK, 2, { opacity: 0.9 }));
    // numbered callouts: marker on the part, leader, key at top left
  const mk = (n, x, y) => { add(fill('ann-halo', { shape: 'ellipse', cx: x, cy: y, rx: 26, ry: 26 }, INK, { opacity: 0.9 }), dot('ann', x, y, 22, GOLD)); T(String(n), x, y - 16, 30, { align: 'center', color: INK }); };
  // leaders from each marker to a feature on the part
  const feats = { 1: [1120, 540], 2: [830, 730], 3: [250, 705], 4: [1560, 900], 5: [1343, 760], 6: [560, 640] };
  const anchor = { 1: [1330, 470], 2: [790, 770], 3: [380, 770], 4: [1420, 950], 5: [1480, 640], 6: [500, 662] };
  for (const n of [1, 2, 3, 4, 5, 6]) { L2([anchor[n], feats[n]], 1.8, GOLD); add(dot('ann', feats[n][0], feats[n][1], 3.5, GOLD)); mk(n, anchor[n][0], anchor[n][1]); }
  add(b.flatten());
}


// =====================================================================================================
const staged = STAGE !== 'all';
const out = staged ? join(SCR, `stage${STAGE}.scene.json`) : join(here, 'lamp-room.scene.json');
const sc2 = K.realScene(W, H, { background: INK, save: staged ? `stage${STAGE}.png` : '../out/set-lamp-room.png' });
sc2.push(S);
sc2.writeScene(out);
console.log('steps', S.length, out);
console.log(JSON.stringify(K.sidecar({ focal: [806, 238, 576, 367], depth_bands: { far: [216, 432], near: [842, 1080], sky: [54, 238] }, w: W, h: H })));
