// Regenerates the eight storyboard panels p01..p08.scene.json. Run: node build.mjs   (then forge build)
// Panels are 960x540 and load the set and sprite PNGs from ../out.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { P, K, E, fill, erase, stroke, addLayer as L, PL, ROOT } from '../lib.mjs';

const { Scene, ellipse, poly, place, star, inkOutline, teardrop } = K;
const HERE = dirname(fileURLToPath(import.meta.url));
const S = '../out/', INK = P.ink;
const img = (path, layer, x, y, w, h) => ({ tool: 'load_image', path, layer, x, y, width: w, height: h });
const setImg = (name, k, ox, oy) => img(S + name + '.png', 'set', ox, oy, 1280 * k, 720 * k);
const ell = (l, cx, cy, rx, ry, c, o = {}) => fill(l, ellipse(cx, cy, rx, ry), c, o);
const pl = (l, pts, c, o = {}) => fill(l, poly(pts), c, o);
const shadow = (name, cx, cy, rx, ry = rx * 0.12) => [L(name, { opacity: 0.45 }), ell(name, cx, cy, rx, ry, INK)];
const pool = (layer, cx, cy, radius, color, intensity = 1) => ({ tool: 'draw_light', layer, kind: 'pool', cx, cy, radius, color, intensity, blend: 'screen' });
const glow = (layer, cx, cy, radius, intensity = 1, color = P.lantern) => pool(layer, cx, cy, radius, color, intensity);
const sparkle = (layer, cx, cy, size, color = P.gold) => ({ tool: 'draw_light', layer, kind: 'sparkle', cx, cy, size, color, blend: 'add', intensity: 1 });
const arrow = (layer, a, b, color = P.gold, size = 9) => {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), h = 26, w = 0.5;
  const t = (d) => [b[0] - Math.cos(ang + d) * h, b[1] - Math.sin(ang + d) * h];
  return [stroke(layer, [a, b], INK, size + 6, { smooth: false }), pl(layer, [[b[0] + Math.cos(ang) * 8, b[1] + Math.sin(ang) * 8], t(w), t(-w)], INK, {}),
    stroke(layer, [a, b], color, size, { smooth: false }), pl(layer, [b, t(w * 0.8), t(-w * 0.8)], color)];
};
// a lit flame: ink-outlined teardrop, orange rim, gold core
function flame(name, cx, cy, s) {
  return [L(name), fill(name, teardrop(cx, cy, s, 0), P.lantern), ...inkOutline(name, Math.max(3, s * 0.12)),
    L(name + '-core'), fill(name + '-core', teardrop(cx, cy + s * 0.12, s * 0.58, 0), P.gold)];
}
// one-layer flame (ink rim drawn as a stroke), for panels that need many
const flat = (layer, cx, cy, s) => { const pts = K.teardropPoints(cx, cy, s, 0); return [fill(layer, poly(pts, true), P.lantern), stroke(layer, [...pts, pts[0]], INK, Math.max(2, s * 0.14), { smooth: false }), fill(layer, teardrop(cx, cy + s * 0.12, s * 0.58, 0), P.gold)]; };
const save = (name, steps) => new Scene(960, 540, { name, save: `${S}${name}.png` }).push(steps).writeScene(join(HERE, name + '.scene.json'));
// spiky crystal shard (gloom), ink outlined, for debris and creep
function shard(layer, cx, cy, h, tilt = 0, color = P.gloom) {
  const w = h * 0.38, a = tilt * Math.PI / 180, rot = ([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];
  const pts = [[cx - w, cy], [cx - w * 0.2, cy - h * 0.6], [cx, cy - h], [cx + w * 0.4, cy - h * 0.5], [cx + w, cy]].map(rot);
  return [pl(layer, pts, color), stroke(layer, [...pts, pts[0]], INK, 4, { smooth: false }), pl(layer, [pts[0], pts[1], pts[2], [cx, cy]].map((p, i) => i === 3 ? [cx, cy] : p), P.gloom_shade)];
}

// lamp positions in the street set (1280x720)
const LAMPS = [[120, 470], [380, 410], [498, 425], [568, 432], [605, 445], [672, 445], [710, 432], [780, 420], [1170, 470]];

// ---------------- p01 WS: the pair at the mouth of the street ----------------
{
  const st = [L('set'), setImg('set-sunken-street', 0.78, -20, -12), ...shadow('shadow', 190, 486, 80), ...shadow('shadow2', 300, 486, 60), L('cast'),
    place(S + 'bolt-neutral.png', { cx: 190, floorY: 484, scale: 0.46 }), place(S + 'mull-neutral.png', { cx: 300, floorY: 484, scale: 0.52 }), L('fx'),
    ...arrow('fx', [20, 360], [100, 360], P.lantern, 7)];
  save('p01', st);
}

// ---------------- p02 MS low: Bolt lights the first lantern ----------------
{
  // zoom 2x on the left-middle lamp; Bolt sits low and big, lamp high at the upper right of the hand-lamp
  const k = 2.2, ox = 780 - 380 * k, oy = 150 - 410 * k;
  const lx = ox + 380 * k, ly = oy + 410 * k;
  const st = [L('set'), setImg('set-sunken-street', k, ox, oy), L('cast'), ...shadow('shadow', 400, 562, 230, 20),
    place(S + 'bolt-relight.png', { cx: 394, floorY: 560, scale: 1.5 }), L('fx'),
    glow('fx', lx, ly, 200, 0.9), ...flame('fl', lx + 6, ly - 28, 30), sparkle('fx', lx + 6, ly - 28, 80, P.gold)];
  for (const [dx, dy] of [[-70, -40], [80, -50], [60, 30], [-60, 40]]) st.push(sparkle('fx', lx + dx, ly + dy, 26, P.gold));
  save('p02', st);
}

// ---------------- p03 FS: a Gloom shard creeps toward the new flame ----------------
{
  const k = 1.15, ox = -330, oy = -190; // lamp (380,410) -> (107,281)... use a clear lamp spot
  const lx = ox + 380 * k, ly = oy + 410 * k;
  const gx = 640, gy = 500;
  const st = [L('set'), setImg('set-sunken-street', k, ox, oy), glow('set', lx, 470, 150, 0.6), L('creep'), ...[0, 1, 2, 3, 4].map((i) => ell('creep', 540 - i * 70, 486 + (i % 2) * 6, 30 - i * 3, 5, P.gloom_shade)),
    ...shadow('shadow', gx, gy + 6, 190, 16), L('cast'), place(S + 'gloom-hungry.png', { cx: gx, floorY: gy, scale: 0.8 }), L('fx'),
    glow('fx', lx, ly, 150, 0.9), ...flame('fl', lx + 4, ly - 18, 22), ...arrow('fx', [860, 505], [800, 505], P.mint, 6)];
  save('p03', st);
}

// ---------------- p04 CU: Mull sniffs the stone ----------------
{
  const st = [L('set'), setImg('set-sunken-street', 2.6, -1250, -1180), L('cast'), ...shadow('shadow', 470, 535, 190),
    place(S + 'mull-sniff.png', { cx: 440, floorY: 640, scale: 1.7 }), L('fx')];
  // a faint gloom scent trail rising from the stone ahead of the nose
  for (const [x, y, r] of [[790, 470, 22], [832, 420, 16], [812, 365, 12]]) st.push(ell('fx', x, y, r, r, P.gloom), stroke('fx', [[x - r, y], [x, y - r], [x + r, y], [x, y + r], [x - r, y]], INK, 3, { smooth: false }));
  st.push(...shard('fx', 800, 520, 70, 8));
  save('p04', st);
}

// ---------------- p05 MS high: Bolt kneels and offers the spark ----------------
{
  const st = [L('set'), setImg('set-lamp-hall', 1.5, -540, -520), { tool: 'adjust_layer', layer: 'set', temperature: -25 }, ...shadow('shadow', 300, 500, 170, 16), ...shadow('shadow2', 700, 500, 100, 12), L('cast'),
    place(S + 'bolt-handoff.png', { cx: 300, floorY: 500, scale: 1.3 }), place(S + 'mull-neutral.png', { cx: 760, floorY: 500, scale: 1.15 }), L('fx')];
  st.push(glow('fx', 480, 440, 90, 1, P.gold), sparkle('fx', 520, 380, 40));
  save('p05', st);
}

// ---------------- p06 CU low: the beam holds, the Gloom recoils ----------------
{
  const gx = 610, gy = 600, sc = 1.5;
  const st = [L('set'), setImg('set-lamp-hall', 1.5, -600, -420), { tool: 'adjust_layer', layer: 'set', hue: 30, saturation: -10 }, L('beam', { opacity: 0.55 }),
    pl('beam', [[0, 380], [0, 560], [600, 470], [600, 330]], P.gold), glow('beam', 120, 470, 260, 1), L('cast'), ...shadow('shadow', gx, gy - 20, 280),
    place(S + 'gloom-recoil.png', { cx: gx, floorY: gy, scale: sc }), L('fx'), pool('fx', 560, 360, 160, P.mint, 0.9)];
  for (const [x, y, h, t] of [[850, 240, 40, 25], [900, 330, 30, -20], [830, 120, 26, 50], [930, 190, 22, 0]]) st.push(...shard('fx', x, y, h, t));
  for (const [a, b] of [[[790, 330], [880, 300]], [[800, 380], [900, 380]], [[790, 430], [880, 470]]]) st.push(stroke('fx', [a, b], INK, 7, { smooth: false }), stroke('fx', [a, b], P.mint, 3, { smooth: false }));
  save('p06', st);
}

// ---------------- p07 MS: both robots haul the crank ----------------
{
  const k = 1.6, ox = -240, oy = -330; // gear at (830,420) -> (1088,342)
  const st = [L('set'), setImg('set-lamp-hall', k, ox, oy), ...shadow('shadow', 270, 522, 140, 14), ...shadow('shadow2', 610, 522, 190, 14), L('cast'),
    place(S + 'bolt-side.png', { cx: 270, floorY: 520, scale: 1.3 }), place(S + 'mull-front.png', { cx: 610, floorY: 520, scale: 1.2 }), L('fx'),
    ...flame('fl', 700, 70, 34), glow('fx', 700, 80, 260, 1, P.gold), glow('fx', 450, 400, 120, 1, P.gold), sparkle('fx', 450, 400, 70)];
  save('p07', st);
}

// ---------------- p08 WS high: every lantern blazes ----------------
{
  const k = 0.75, ox = 0, oy = -10, T = ([x, y]) => [ox + x * k, oy + y * k];
  const st = [L('set'), setImg('set-sunken-street', k, ox, oy), { tool: 'adjust_layer', layer: 'set', temperature: 45, brightness: 8 }, L('glow')];
  for (const p of LAMPS) { const [x, y] = T(p); st.push(glow('glow', x, y + 14, 120 * (p[1] > 450 ? 1.2 : 0.8), 1)); }
  st.push(glow('glow', 495, 130, 220, 1, P.gold), glow('glow', 480, 440, 300, 0.5, P.gold));
  st.push(L('flames'));
  for (const p of LAMPS) { const [x, y] = T(p); st.push(...flat('flames', x + 2, y - 4, 12 * (p[1] > 450 ? 1.5 : 1))); }
  st.push(...flat('flames', 492, 140, 30), ...shadow('shadow', 470, 478, 70), ...shadow('shadow2', 520, 478, 50), L('cast'),
    place(S + 'bolt-back.png', { cx: 470, floorY: 478, scale: 0.3 }), place(S + 'mull-front.png', { cx: 535, floorY: 482, scale: 0.32 }), L('fx'));
  for (const [x, y, s] of [[300, 300, 20], [660, 280, 20], [140, 380, 14], [820, 380, 14], [480, 60, 22]]) st.push(sparkle('fx', x, y, s * 2));
  save('p08', st);
}
