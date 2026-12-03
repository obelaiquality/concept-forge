// The Gloom: crystal shard cluster with one mint core. Run: node build.mjs, then forge build.
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { K, C, E, PL, fill, stroke, ink, L, scene, part } from '../../lib.mjs';
const HERE = dirname(fileURLToPath(import.meta.url));

// shard = [baseX, baseY, tipX, tipY, halfWidth]; faceted crystal: a bent edge on each side
const shard = ([bx, by, tx, ty, w], T) => {
  const [b, t] = [T([bx, by]), T([tx, ty])], dx = t[0] - b[0], dy = t[1] - b[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  const at = (f, o) => [b[0] + dx * f + nx * o, b[1] + dy * f + ny * o];
  return PL([at(0, -w), at(0.55, -w * 1.08), t, at(0.62, w * 0.92), at(0, w)]);
};
const BACK = [[226, 590, 204, 290, 46], [290, 590, 322, 318, 46], [168, 590, 108, 392, 38], [348, 590, 412, 366, 40], [256, 590, 262, 250, 40]];
const MAIN = [[256, 596, 256, 262, 66], [196, 596, 148, 330, 50], [318, 596, 372, 298, 54], [130, 596, 70, 470, 38], [384, 596, 456, 448, 40], [226, 598, 186, 516, 30], [292, 598, 336, 508, 30]];
const EXTRA = [[110, 596, 92, 372, 28], [402, 596, 430, 380, 30], [160, 598, 120, 556, 22], [350, 598, 396, 544, 22], [256, 600, 214, 440, 22], [256, 600, 306, 430, 24]];
function build({ sx0 = 0.9, sx = 1, sy = 1, spread = 0, mound = 1, extra = false, core = 1, pupil = 1, mouth = 'hungry', flare = false, dim = false, lean = 0, back = false }) {
  const T = ([x, y]) => [256 + (x - 256) * sx0 * sx * (1 + spread * Math.abs(x - 256) / 200), 600 - (600 - y) * sy];
  const mk = (list) => list.map((s) => shard(s, T));
  const cy = T([256, 470])[1];
  const st = [];
  st.push(...part('mound', [E(256, 590, 146 * mound * sx * sx0, 30 * mound), E(140, 588, 52 * mound, 24 * mound), E(372, 588, 52 * mound, 24 * mound), ...(extra ? [E(256, 560, 150 * sx * sx0, 60)] : [])], C.violet_shade, C.night_shade, { ow: 5, off: [-14, -10] }));
  st.push(...part('back', mk(BACK), C.violet_shade, C.night_shade, { ow: 5, off: [-12, -10] }));
  st.push(...part('main', mk([...MAIN, ...(extra ? EXTRA : [])]), C.gloom, C.gloom_shade, { ow: 6, off: [-16, -8], hi: { shapes: [K.lens([T([232, 540])[0], T([232, 540])[1]], [T([252, 300])[0], T([252, 300])[1]], 6), K.lens([T([176, 480])[0], T([176, 480])[1]], [T([156, 360])[0], T([156, 360])[1]], 4)], color: C.paper } }));
  const cr = [56 * core, 66 * core];
  st.push(...(flare ? [L('rays'), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI, r1 = 66 * core, r2 = (i % 2 ? 94 : 112) * core; return fill('rays', PL([[256 + Math.cos(a - 0.12) * r1, cy + Math.sin(a - 0.12) * r1 * 1.05], [256 + Math.cos(a) * r2, cy + Math.sin(a) * r2 * 1.05], [256 + Math.cos(a + 0.12) * r1, cy + Math.sin(a + 0.12) * r1 * 1.05]]), C.mint); })] : []));
  if (back) { st.push(...part('ridge', [shard([256, 600, 256, 240, 36], T), shard([200, 600, 170, 330, 26], T), shard([312, 600, 346, 322, 26], T)], C.gloom_shade, C.violet_shade, { ow: 5, off: [-10, -8] }), L('scar'), fill('scar', PL([[250, 520], [262, 520], [256, 400]].map(T)), C.violet_shade)); return st; }
  st.push(...part('core', [E(256, cy, cr[0], cr[1])], dim ? C.steel_shade : C.mint, dim ? C.violet : C.steel, { ow: 6, off: [-14, -14], hi: { shapes: [E(236, cy - 24 * core, 12 * core, 8 * core, -35)], color: C.paper } }));
  st.push(L('face'), fill('face', E(256, cy + 4, 13 * pupil, 42 * pupil), C.ink), fill('face', E(250, cy - 14 * pupil, 5, 7), C.paper));
  st.push(L('lines'));
  const my = T([256, 560])[1];
  if (mouth === 'hungry') { const w = 60 * sx * sx0;
    st.push(fill('lines', PL([[256 - w, my - 14], [256 - w * 0.5, my + 2], [256, my - 14], [256 + w * 0.5, my + 2], [256 + w, my - 14], [256 + w * 0.7, my + 24], [256, my + 34], [256 - w * 0.7, my + 24]]), C.ink));
    for (const k of [-0.65, 0, 0.65]) st.push(fill('lines', PL([[256 + k * w - 9, my - 13], [256 + k * w + 9, my - 13], [256 + k * w, my + 5]]), C.paper));
    for (const k of [-0.35, 0.35]) st.push(fill('lines', PL([[256 + k * w - 8, my + 31], [256 + k * w + 8, my + 31], [256 + k * w, my + 16]]), C.paper)); }
  else if (mouth === 'grimace') st.push(ink('lines', [[212, my + 6], [234, my - 4], [256, my + 8], [278, my - 4], [300, my + 6]], 6, C.ink, { smooth: false }));
  else if (mouth === 'full') { const w = 70 * sx * sx0; st.push(fill('lines', PL([[256 - w, my - 8], [256, my + 22], [256 + w, my - 8], [256 + w * 0.6, my + 30], [256, my + 44], [256 - w * 0.6, my + 30]]), C.ink), ...[-0.55, 0, 0.55].map((k) => fill('lines', PL([[256 + k * w - 10, my - 4 + Math.abs(k) * -6], [256 + k * w + 10, my - 4 + Math.abs(k) * -6], [256 + k * w, my + 14]]), C.paper))); }
  return st;
}
const names_ = (st) => st.filter((x) => x.tool === 'add_layer').map((x) => x.name);
const sc = (file, png, st) => scene(HERE, file, 'gloom-' + png, st);
sc('front.scene.json', 'front', build({ mouth: 'grimace', pupil: 0.8 }));
{ const st = build({ mouth: 'hungry', pupil: 1.2, sx: 1.08, spread: -0.1 }); st.push(K.lean(names_(st), 7, [256, 590]));
  sc('expr-hungry.scene.json', 'hungry', st); }
sc('expr-recoil.scene.json', 'recoil', build({ sx: 0.9, sy: 0.84, spread: 0.35, core: 1.18, pupil: 0.45, flare: true, mouth: 'grimace', mound: 0.85 }));
sc('expr-swollen.scene.json', 'swollen', build({ sx: 1.14, sy: 1.08, extra: true, mound: 1.2, core: 0.7, pupil: 0.8, dim: true, mouth: 'full' }));
sc('back.scene.json', 'back', build({ back: true, mound: 1.05 }));
