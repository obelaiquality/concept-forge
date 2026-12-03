// Set 2: The Lamp Hall (violet 70 / night 20 / lantern 10). Light top-left.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { K, C, E, PL, fill, stroke, ink, L, part } from '../lib.mjs';
const HERE = dirname(fileURLToPath(import.meta.url));
const { rrect, Scene } = K;
const s = new Scene(1280, 720, { name: 'set-lamp-hall', background: C.violet, save: '../out/set-lamp-hall.png' });
const cluster = (x, y, sc, n = 3, up = 1) => Array.from({ length: n }, (_, i) => { const dx = (i - (n - 1) / 2) * 12 * sc, hgt = (22 + ((i * 7) % 5) * 5) * sc; return PL([[x + dx - 6 * sc, y], [x + dx + (i % 2 ? 4 : -4) * sc, y - hgt * up], [x + dx + 6 * sc, y]]); });
// back wall: violet, vault dark above (flat, no outline: far plane)
s.layer('sky'); s.fill('sky', PL([[0, 0], [1280, 0], [1280, 720], [0, 720]]), C.violet_shade);
s.layer('wall');
s.fill('wall', PL([[0, 96], [180, 96], [260, 60], [380, 60], [460, 96], [820, 96], [900, 60], [1020, 60], [1100, 96], [1280, 96], [1280, 520], [0, 520]]), C.violet);
for (const x of [470, 810, 1010, 1140]) s.fill('wall', rrect(x - 52, 170, 104, 350, 52), C.violet_shade);
for (const x of [470, 810, 1010, 1140]) s.fill('wall', rrect(x - 36, 190, 72, 330, 36), C.violet);
// floor
s.push(...part('floor', [PL([[0, 520], [1280, 520], [1280, 720], [0, 720]])], C.violet_shade, C.night_shade, { ow: 4, off: [0, -34] }));
for (let i = 0; i < 6; i++) { const y = 530 + i * i * 4.2 + i * 6; s.push(stroke('floor', [[0, y], [1280, y]], C.night_shade, 3 + i * 0.6, { smooth: false })); }
for (let k = -6; k <= 6; k++) s.push(stroke('floor', [[640 + k * 46, 520], [640 + k * 340, 720]], C.night_shade, 3, { smooth: false }));
// painting of a mole, with the keeper tunnel opening behind it, and two round tunnel mouths
s.layer('paint');
const hole = (x, y, rx, ry) => { s.fill('paint', E(x, y, rx + 6, ry + 6), C.ink); s.fill('paint', E(x, y, rx, ry), C.night_shade); s.fill('paint', E(x - rx * 0.2, y + ry * 0.2, rx * 0.7, ry * 0.7), C.ink); };
hole(318, 446, 96, 30); hole(196, 498, 30, 26); hole(452, 500, 34, 28);
s.fill('paint', rrect(236, 244, 164, 206, 12), C.ink); s.fill('paint', rrect(240, 248, 156, 198, 10), C.sand); s.fill('paint', rrect(252, 260, 132, 174, 6), C.ink); s.fill('paint', rrect(255, 263, 126, 168, 5), C.night_shade);
s.fill('paint', E(318, 424, 52, 30), C.clay_shade); s.fill('paint', E(318, 356, 42, 36), C.clay); s.fill('paint', E(318, 378, 20, 14), C.sand);
s.fill('paint', E(304, 350, 11, 11), C.ink); s.fill('paint', E(304, 350, 8, 8), C.gold); s.fill('paint', E(332, 350, 11, 11), C.ink); s.fill('paint', E(332, 350, 8, 8), C.gold);
s.fill('paint', E(318, 370, 7, 6), C.lantern_shade); s.fill('paint', PL([[302, 330], [312, 312], [320, 330]]), C.clay_shade);
s.fill('paint', E(456, 506, 15, 13), C.lantern); s.fill('paint', E(456, 506, 8, 7), C.gold); s.fill('paint', E(196, 500, 8, 7), C.lantern_shade); // somebody left a lamp deep in the tunnel
// the Great Lantern: dead, cranks seized with crystal
s.push(...part('tower', [rrect(500, 500, 280, 38, 10), rrect(540, 466, 200, 40, 10), PL([[586, 470], [602, 230], [678, 230], [694, 470]]), rrect(574, 212, 132, 30, 8), rrect(566, 92, 148, 128, 26), PL([[554, 98], [554, 98], [640, 32], [726, 98], [726, 98]]), rrect(628, 12, 24, 24, 8), rrect(470, 412, 170, 16, 6), rrect(640, 412, 170, 16, 6)], C.steel_shade, C.night_shade, { ow: 7, off: [-16, -10], hi: { shapes: [rrect(604, 250, 12, 190, 5)], color: C.steel } }));
s.fill('tower', rrect(580, 108, 120, 96, 18), C.ink); s.fill('tower', rrect(586, 114, 108, 84, 14), C.night_shade); s.fill('tower', E(612, 186, 16, 12), C.lantern_shade); s.fill('tower', E(612, 184, 8, 6), C.lantern); // one cold ember left in the glass
const gear = (cx, cy, r) => { const sh = [E(cx, cy, r, r)]; for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), p = (rr, o) => [cx + c * rr - sn * o, cy + sn * rr + c * o]; sh.push(PL([p(r - 6, -11), p(r + 15, -7), p(r + 15, 7), p(r - 6, 11)])); } return sh; };
s.push(...part('gears', gear(450, 420, 58).concat(gear(830, 420, 58)), C.steel, C.steel_shade, { ow: 6, off: [-12, -10] }));
s.fill('gears', E(450, 420, 18, 18), C.night_shade); s.fill('gears', E(830, 420, 18, 18), C.night_shade); s.fill('gears', E(450, 420, 7, 7), C.gold); s.fill('gears', E(830, 420, 7, 7), C.gold);
s.push(...part('crystal', [...cluster(662, 198, 2.0, 3), ...cluster(612, 198, 1.2, 2), ...cluster(420, 470, 1.6, 3), ...cluster(860, 470, 1.5, 3), ...cluster(520, 536, 1.4, 3), ...cluster(760, 536, 1.5, 3), ...cluster(640, 304, 1.4, 3), ...cluster(40, 716, 1.6, 3), ...cluster(1240, 712, 1.5, 3)], C.gloom, C.gloom_shade, { ow: 4, off: [-5, -3] }));
// hanging dead lanterns
s.push(...part('hang', [rrect(330 - 22, 150, 44, 52, 10), rrect(950 - 22, 140, 44, 52, 10), PL([[304, 154], [330, 126], [356, 154]]), PL([[924, 144], [950, 116], [976, 144]]), rrect(1090 - 14, 160, 28, 34, 8), PL([[1072, 164], [1090, 142], [1108, 164]])], C.steel_shade, C.night_shade, { ow: 5, off: [-5, -4] }));
for (const [x, y] of [[330, 126], [950, 116], [1090, 142]]) s.push(stroke('hang', [[x, 0], [x, y]], C.steel_shade, 5, { smooth: false, outline: C.ink, outlineWidth: 2 }));
for (const [x, y] of [[330, 176], [950, 166], [1090, 177]]) s.fill('hang', E(x, y, 11, 15), C.night_shade);
// near plane: columns frame the hall
const col = (x0, w) => [rrect(x0, -20, w, 760, 4), rrect(x0 - 24, 140, w + 48, 46, 10), rrect(x0 - 24, 640, w + 48, 90, 10)];
s.push(...part('columns', [...col(0, 112), ...col(1170, 112)], C.night, C.night_shade, { ow: 7, off: [-18, 0] }));
s.layer('shadow', { opacity: 0.35 });
s.fill('shadow', E(640, 538, 190, 14), C.ink);
s.layer('wedge', { opacity: 0.08 });
s.fill('wedge', PL([[0, 0], [240, 0], [800, 720], [500, 720]]), C.steel);
s.layer('mote');
for (const [x, y] of [[200, 200], [540, 340], [740, 600], [380, 560]]) s.push(...K.star('mote', x, y, 7, C.steel, { size: 2 }));
s.writeScene(join(HERE, 'lamp-hall.scene.json'));
