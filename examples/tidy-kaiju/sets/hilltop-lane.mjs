// Hilltop Lane key art (1280x720): mint dominant, sky secondary, gold accent. Windswept, quiet, breezy.
import { join } from 'node:path';
import { P, Scene, part, E, poly, smoothPoly, fill, L, ink, limb, outlinePoly, HERE_DIR } from './lib.mjs';
const s = new Scene(1280, 720, { name: 'set-hilltop-lane', background: P.paper, save: '../out/set-hilltop-lane.png' });
const ring = (cx, cy, rx, ry, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n; return [Math.round(cx + rx * Math.cos(a)), Math.round(cy + ry * Math.sin(a))]; });

// 1 sky: flat bands
s.push(L('sky'), fill('sky', poly([[0, 0], [1280, 0], [1280, 150], [0, 150]]), P.sky), fill('sky', poly([[0, 150], [1280, 150], [1280, 270], [0, 270]]), P.paper));
// 2 clouds (flat, streaming right with the wind)
const cl = (x, y, k) => [E(x, y, 90 * k, 16 * k), E(x - 40 * k, y - 10 * k, 40 * k, 14 * k), E(x + 70 * k, y + 2 * k, 60 * k, 11 * k)];
s.part('clouds', [...cl(260, 96, 1), ...cl(680, 62, .8), ...cl(1020, 140, .9)], { color: P.paper, outline: false });
// 3 far plane: pale hills and tiny cottages, no outline, no shade
s.part('far', [E(180, 330, 300, 70), E(620, 340, 340, 60), E(1080, 322, 300, 80)], { color: P.mint, outline: false });
for (const [x, y] of [[90, 282], [250, 292], [940, 276]]) s.push(fill('far', { shape: 'rounded_rectangle', x, y, width: 40, height: 30, radius: 3 }, P.sand), fill('far', poly([[x - 5, y + 2], [x + 20, y - 18], [x + 45, y + 2]]), P.sky_shade));
// 4 mid hill (round and low), outlined, crescent shade
s.part('hill', [E(330, 470, 520, 160), E(1000, 480, 520, 150)], { color: P.mint_shade, shade: P.sea_shade, ow: 5, off: [-26, -18] });
// 5 the lane: a winding pale ribbon climbing the hill, leaving open floor at the bottom centre
s.part('lane', [poly([[440, 720], [500, 652], [540, 592], [568, 528], [596, 478], [630, 446], [676, 440], [708, 462], [716, 520], [744, 590], [790, 652], [840, 720]], true)], { color: P.sand, shade: P.sand_shade, ow: 4, off: [-24, -10], outline: false });
// 6 near ground: mint grass slopes framing the sides
s.part('ground', [poly([[0, 560], [140, 548], [330, 580], [470, 640], [470, 720], [0, 720]], true), poly([[1280, 540], [1140, 540], [960, 572], [800, 640], [800, 720], [1280, 720]], true)], { color: P.mint_shade, shade: P.sea_shade, ow: 6, off: [-18, -22] });
// grass tufts leaning right with the wind
s.push(L('grass'));
for (const [x, y] of [[60, 640], [160, 600], [260, 664], [380, 690], [980, 640], [1090, 600], [1190, 664], [880, 696], [40, 700]]) for (const d of [-8, 0, 8]) s.push(ink('grass', [[x + d, y], [x + d + 14, y - 16 - Math.abs(d)], [x + d + 30, y - 20]], 4, P.mint));

// 7 windswept tree on the left hill: bent trunk, leaning foliage
s.push(L('details'), limb('details', [[200, 560], [206, 500], [236, 450], [290, 420]], 18, P.sand_shade, 4));
s.part('foliage', [E(300, 396, 54, 36), E(344, 410, 44, 30), E(264, 410, 40, 28), E(322, 372, 34, 24)], { color: P.storm_shade, ow: 4 });
// 8 knocked washing line: rope sagging to the grass, posts toppled, washing strewn along the lane
s.push(limb('details', [[900, 600], [940, 540], [1010, 500]], 9, P.sand_shade, 3), limb('details', [[1100, 620], [1160, 600]], 9, P.sand_shade, 3));
s.push(ink('details', [[1010, 504], [1050, 556], [1090, 606]], 4, P.ink));
const shirt = (x, y, rot = 0, k = 1) => { const c = Math.cos(rot * Math.PI / 180), n = Math.sin(rot * Math.PI / 180);
  return [[-14, 0], [0, 9], [14, 0], [34, 8], [48, 30], [34, 38], [26, 26], [26, 66], [-26, 66], [-26, 26], [-34, 38], [-48, 30], [-34, 8]].map(([px, py]) => [Math.round(x + (px * c - py * n) * k), Math.round(y + (px * n + py * c) * k)]); };
const shirts = [shirt(440, 628, -14, 1.1), shirt(880, 650, 16, 1.15), shirt(1060, 570, -24, 1), shirt(330, 664, 10, .9)];
s.part('washing', shirts.map((p) => poly(p)), { color: P.paper, ow: 4 });
s.push(L('cloth'));
for (const [x, y, rot, k] of [[440, 628, -14, 1.1], [880, 650, 16, 1.15], [1060, 570, -24, 1], [330, 664, 10, .9]]) { const c = Math.cos(rot * Math.PI / 180), n = Math.sin(rot * Math.PI / 180); const T = (px, py) => [Math.round(x + (px * c - py * n) * k), Math.round(y + (px * n + py * c) * k)];
  for (const yy of [38, 54]) s.push(fill('cloth', poly([T(-26, yy), T(26, yy), T(26, yy + 7), T(-26, yy + 7)]), P.sky_shade)); }
s.push(fill('cloth', E(520, 690, 9, 14, 20), P.gold), fill('cloth', E(540, 696, 9, 14, 20), P.gold), fill('cloth', E(780, 700, 9, 14, -20), P.gold), fill('cloth', E(800, 696, 9, 14, -20), P.gold));

// 9 lamp post (landmark) at the lane's edge, tiny hat caught on the lamp
s.push(limb('details', [[690, 600], [690, 352]], 14, P.storm_shade, 4), limb('details', [[690, 372], [724, 352], [748, 352]], 10, P.storm_shade, 4), limb('details', [[690, 600], [690, 590]], 40, P.storm_shade, 4));
s.part('lamp', [{ shape: 'rounded_rectangle', x: 738, y: 354, width: 36, height: 46, radius: 10 }], { color: P.gold, shade: P.gold_shade, ow: 4, off: [-6, -6] });
s.push(L('hat'), fill('hat', E(756, 380, 9, 14), P.paper));
// the tiny yellow rain hat, caught on the lamp arm
const hp = (pts) => pts.map(([x, y]) => [Math.round(790 + (x - 790) * 1.5), Math.round(352 + (y - 352) * 1.5)]);
const dome = hp([[772, 350], [776, 330], [790, 322], [806, 330], [810, 350]]);
s.push(fill('hat', poly(dome), P.gold), fill('hat', E(790, 353, 42, 12, -12), P.gold), fill('hat', poly(hp([[774, 340], [808, 340], [809, 346], [773, 346]])), P.coral),
  ink('hat', dome, 4, P.ink, { smooth: false }), ink('hat', ring(790, 353, 42, 12), 4, P.ink, { smooth: false }));
// 10 the squall cloud over the hill: small, dark, zigzag tail, sulking
s.part('squall', [E(1000, 188, 74, 40), E(942, 204, 44, 30), E(1060, 206, 46, 30), E(986, 170, 44, 34), E(1036, 176, 36, 28)], { color: P.storm, shade: P.storm_shade, ow: 5, off: [-14, -12] });
s.push(L('squallfx'), fill('squallfx', poly([[984, 232], [1018, 232], [1002, 262], [1030, 262], [972, 322], [992, 276], [966, 276]]), P.gold), ...[[[984, 232], [1018, 232], [1002, 262], [1030, 262], [972, 322], [992, 276], [966, 276], [984, 232]]].map((pts) => ink('squallfx', pts, 4, P.ink, { smooth: false })),
  fill('squallfx', E(978, 196, 11, 13), P.paper), fill('squallfx', E(1022, 196, 11, 13), P.paper), fill('squallfx', E(980, 200, 5, 7), P.ink), fill('squallfx', E(1020, 200, 5, 7), P.ink),
  ink('squallfx', [[966, 178], [992, 188]], 4), ink('squallfx', [[1034, 178], [1008, 188]], 4), ink('squallfx', [[990, 222], [1000, 216], [1012, 222]], 4));
// wind streaks (paper, curled)
s.push(L('wind'), ...[[[120, 250], [260, 240], [330, 262], [300, 276]], [[820, 130], [950, 122], [1010, 140]], [[430, 210], [560, 200], [610, 220]], [[900, 440], [1020, 430], [1090, 452], [1060, 468]], [[60, 420], [160, 410], [210, 430]]].map((pts) => ink('wind', pts, 5, P.paper)));
// 11 cast shadows (light top-left)
s.push(L('cast', { opacity: .5 }), fill('cast', E(740, 604, 70, 12), P.mint_shade), fill('cast', E(250, 570, 90, 12), P.mint_shade), fill('cast', E(470, 668, 60, 10), P.sand_shade));
s.writeScene(join(HERE_DIR, 'hilltop-lane.scene.json'));
console.log('hilltop layers', s.layers);
