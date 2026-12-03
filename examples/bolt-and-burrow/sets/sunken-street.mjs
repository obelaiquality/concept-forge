// Set 1: Lowlamp Street (night 70 / violet 20 / lantern 10). Light top-left.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { K, C, E, PL, fill, stroke, ink, L, part } from '../lib.mjs';
const HERE = dirname(fileURLToPath(import.meta.url));
const { rrect, Scene } = K;
const s = new Scene(1280, 720, { name: 'set-sunken-street', background: C.night, save: '../out/set-sunken-street.png' });
const VP = [640, 470];
const top = (x) => 40 + ((x + 10) / 650) * 430, bot = (x) => 640 - ((x + 10) / 650) * 170;
const wall = (x0, x1, f0, f1, mirror = false) => { const m = (x) => (mirror ? 1280 - x : x); const p = (x, f) => [m(x), top(x) + f * (bot(x) - top(x))]; return PL([p(x0, f0), p(x1, f0 + (f1 - f0) * 0), p(x1, f1), p(x0, f1)]); };
const win = (x0, x1, f0, f1, mirror) => { const m = (x) => (mirror ? 1280 - x : x); const p = (x, f) => [m(x), top(x) + f * (bot(x) - top(x))]; return PL([p(x0, f0), p(x1, f0), p(x1, f1), p(x0, f1)]); };

// sky: two flat bands
s.layer('sky');
s.fill('sky', PL([[0, 0], [1280, 0], [1280, 240], [0, 240]]), C.night_shade);
// ceiling rock with stalactites
s.push(...part('ceiling', [PL([[0, 0], [1280, 0], [1280, 70], [1210, 86], [1180, 140], [1140, 92], [1060, 100], [1030, 176], [998, 106], [900, 94], [860, 132], [830, 90], [700, 80], [660, 160], [624, 84], [520, 92], [480, 120], [450, 90], [360, 100], [316, 188], [284, 104], [180, 96], [140, 150], [110, 98], [0, 120]])], C.violet_shade, C.night_shade, { ow: 6, off: [-18, -14] }));
// far plane: flat skyline, no outline, low contrast with sky
s.layer('far');
s.fill('far', PL([[0, 470], [0, 330], [60, 330], [60, 300], [120, 300], [120, 350], [190, 350], [190, 280], [250, 250], [310, 280], [310, 370], [380, 370], [380, 330], [450, 330], [450, 380], [520, 380], [520, 410], [600, 410], [600, 470]]), C.violet_shade);
s.fill('far', PL([[680, 470], [680, 400], [740, 400], [740, 360], [800, 360], [800, 470]]), C.violet_shade);
s.fill('far', PL([[920, 470], [920, 380], [980, 380], [980, 330], [1040, 300], [1100, 330], [1100, 370], [1170, 370], [1170, 320], [1230, 320], [1230, 360], [1280, 360], [1280, 470]]), C.violet_shade);
// landmark: the Great Lantern tower (dead, crystal-scabbed), centred on the street
const TX = -200;
s.push(...part('tower', [PL([[834+TX, 480], [846+TX, 240], [874+TX, 240], [886+TX, 480]]), rrect(822+TX, 226, 76, 26, 8), rrect(826+TX, 120, 68, 104, 18), PL([[816+TX, 126], [816+TX, 126], [860+TX, 78], [904+TX, 126], [904+TX, 126]]), rrect(846+TX, 56, 28, 24, 8)], C.violet, C.violet_shade, { ow: 6, off: [-14, -8] }));
s.fill('tower', rrect(838+TX, 138, 44, 70, 12), C.night_shade);
s.fill('tower', PL([[846+TX, 208], [860+TX, 164], [872+TX, 208]]), C.gloom); s.fill('tower', PL([[868+TX, 208], [882+TX, 178], [884+TX, 208]]), C.gloom_shade);
// ground
s.push(...part('ground', [PL([[0, 470], [1280, 470], [1280, 720], [0, 720]])], C.night, C.night_shade, { ow: 4, off: [0, -30] }));
s.fill('ground', PL([[596, 470], [684, 470], [1560, 720], [-280, 720]]), C.violet_shade);
for (let i = 0; i < 9; i++) { const y = 480 + i * i * 3.4 + i * 6, k = (y - 470) / 250; s.push(stroke('ground', [[640 - 44 - 920 * k, y], [640 + 44 + 920 * k, y]], C.night_shade, 3 + k * 3, { smooth: false })); }
for (let x = -4; x <= 4; x++) s.push(stroke('ground', [[640 + x * 11, 470], [640 + x * 330, 720]], C.night_shade, 3, { smooth: false }));
// mid plane: wall of buildings on both sides, converging on the vanishing point
const wallsL = [wall(-10, 330, 0, 1), wall(330, 470, 0.0, 1)], wallsR = [wall(-10, 330, 0, 1, true), wall(330, 470, 0, 1, true)];
s.push(...part('mid', [...wallsL, ...wallsR], C.violet, C.violet_shade, { ow: 6, off: [0, 0] }));
// shade the building bases: one hard band along the street (a flat crescent of the shade colour)
s.layer('windows');
const wins = [[10, 70, 0.14, 0.34], [10, 70, 0.52, 0.72], [110, 170, 0.14, 0.34], [110, 170, 0.52, 0.72], [210, 270, 0.14, 0.34], [210, 270, 0.52, 0.72], [350, 400, 0.18, 0.4], [350, 400, 0.56, 0.76], [420, 455, 0.2, 0.42], [420, 455, 0.58, 0.78]];
for (const m of [false, true]) wins.forEach((w, i) => s.fill('windows', win(...w, m), (i === 6 && !m) || (i === 8 && !m) || (i === 7 && m) ? C.lantern : C.night_shade));
// shadows
s.layer('shadow', { opacity: 0.4 });
const posts = [[606, 478, 34], [570, 490, 52], [500, 515, 84], [380, 570, 140], [120, 690, 200]];
const postsR = [[674, 478, 34], [710, 490, 52], [780, 515, 84], [1170, 690, 200]];
const all = [...posts, ...postsR.map(([x, y, h]) => [x, y, h])];
for (const [x, y, h] of all) s.fill('shadow', E(x + h * 0.12, y + 2, h * 0.34, h * 0.05), C.ink);
s.fill('shadow', E(1010, 614, 110, 14), C.ink);
// lamp posts and dead lanterns
const lamps = [];
for (const [x, y, h] of all) { const pw = Math.max(2, h * 0.03), hw = h * 0.26, hh = h * 0.3; lamps.push(rrect(x - pw, y - h, pw * 2, h, 1.5), rrect(x - hw / 2, y - h - hh * 0.55, hw, hh, hw * 0.2), PL([[x - hw * 0.62, y - h - hh * 0.5], [x, y - h - hh * 1.05], [x + hw * 0.62, y - h - hh * 0.5]]), rrect(x - hw * 0.7, y - 3, hw * 1.4, 4 + h * 0.03, 2)); }
s.push(...part('lamps', lamps, C.steel_shade, C.night_shade, { ow: 5, off: [-6, -4] }));
for (const [x, y, h] of all) { const hw = h * 0.26, hh = h * 0.3; s.fill('lamps', rrect(x - hw * 0.34, y - h - hh * 0.4, hw * 0.68, hh * 0.64, hw * 0.1), C.night_shade); }
// crystal scabs on the glass and creeping across the street
const cluster = (x, y, sc, n = 3) => Array.from({ length: n }, (_, i) => { const dx = (i - (n - 1) / 2) * 12 * sc, hgt = (22 + ((i * 7) % 5) * 5) * sc; return PL([[x + dx - 6 * sc, y], [x + dx + (i % 2 ? 4 : -4) * sc, y - hgt], [x + dx + 6 * sc, y]]); });
const crystals = [];
for (const [x, y, h] of all) if (h > 50) { const hh = h * 0.3; crystals.push(...cluster(x - h * 0.1, y - h - hh * 0.2, h / 150, 3), ...cluster(x + h * 0.09, y - h + hh * 0.2, h / 190, 2)); }
crystals.push(...cluster(40, 706, 1.6, 3), ...cluster(1240, 710, 1.4, 3), ...cluster(430, 540, 0.9, 3), ...cluster(860, 520, 0.6, 3));
s.push(...part('crystal', crystals, C.gloom, C.gloom_shade, { ow: 4, off: [-5, -3] }));
// mine cart barricade
s.push(...part('cart', [PL([[930, 556], [1092, 556], [1074, 608], [948, 608]]), E(970, 616, 22, 22), E(1052, 616, 22, 22), rrect(920, 548, 182, 14, 5)], C.sand, C.clay_shade, { ow: 6, off: [-12, -8] }));
s.layer('chairs');
const chair = (x, y, rot, k = 1) => { const a = (rot * Math.PI) / 180, R = ([px, py]) => [x + (px * Math.cos(a) - py * Math.sin(a)) * k, y + (px * Math.sin(a) + py * Math.cos(a)) * k]; const L_ = (pts, sz) => stroke('chairs', pts.map(R), C.clay_shade, sz * k, { brush: 'ink', taper: 0, outline: C.ink, outlineWidth: 3, join: true, smooth: false });
  return [L_([[-26, 0], [26, 0]], 9), L_([[-24, 0], [-28, -54]], 8), L_([[-28, -54], [10, -54]], 7), L_([[-22, 2], [-26, 40]], 7), L_([[22, 2], [26, 40]], 7)]; };
for (const c of [chair(960, 520, -10), chair(1020, 508, 168), chair(1066, 520, 14, 0.9), chair(990, 470, 80, 0.8)]) s.push(...c);
s.layer('wedge', { opacity: 0.08 });
s.fill('wedge', PL([[0, 0], [200, 0], [760, 720], [480, 720]]), C.steel);
s.layer('mote');
for (const [x, y] of [[300, 300], [420, 360], [560, 560], [200, 420]]) s.push(...K.star('mote', x, y, 7, C.steel, { size: 2 }));
s.writeScene(join(HERE, 'sunken-street.scene.json'));
