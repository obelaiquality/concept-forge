// Pastel Harbour key art (1280x720): sea dominant, sand secondary, coral accent. Run: node harbour.mjs, then forge build.
import { join } from 'node:path';
const ring = (cx, cy, rx, ry, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n; return [Math.round(cx + rx * Math.cos(a)), Math.round(cy + ry * Math.sin(a))]; });
import { P, Scene, part, E, poly, smoothPoly, fill, L, ink, limb, outlinePoly, HERE_DIR } from './lib.mjs';
const s = new Scene(1280, 720, { name: 'set-harbour', background: P.paper, save: '../out/set-harbour.png' });
const lerp = (a, b, t) => a + (b - a) * t;

// 1 sky: flat bands, pale haze at the horizon
s.push(L('sky'), fill('sky', poly([[0, 0], [1280, 0], [1280, 120], [0, 120]]), P.sky), fill('sky', poly([[0, 120], [1280, 120], [1280, 206], [0, 206]]), P.paper));
// 2 clouds: flat, no outline
const cloud = (x, y, k) => [E(x, y, 74 * k, 20 * k), E(x - 46 * k, y + 6 * k, 40 * k, 15 * k), E(x + 52 * k, y + 8 * k, 44 * k, 15 * k), E(x + 6 * k, y - 16 * k, 40 * k, 22 * k)];
s.part('clouds', [...cloud(230, 78, 1), ...cloud(640, 56, .7), ...cloud(1040, 100, .95)], { color: P.paper, outline: false });
// 3 far plane: low-contrast island, tiny sails; no outline, no shade
s.part('far', [E(860, 212, 150, 28), E(930, 200, 70, 22), poly([[1100, 212], [1124, 176], [1148, 212]])], { color: P.sky_shade, outline: false });
s.push(fill('far', poly([[1090, 212], [1090, 212], [1108, 190], [1128, 212]]), P.sky_shade));
s.push(...[[460, 236], [610, 228]].flatMap(([x, y]) => [fill('far', poly([[x, y - 20], [x + 16, y], [x, y]]), P.paper), fill('far', poly([[x - 12, y + 1], [x + 20, y + 1], [x + 12, y + 8], [x - 8, y + 8]]), P.paper)]));
// 4 sea: flat bands, sea_shade swells, sparkle dashes
s.push(L('sea'), fill('sea', poly([[0, 206], [1280, 206], [1280, 720], [0, 720]]), P.sea), fill('sea', poly([[0, 206], [1280, 206], [1280, 232], [0, 232]]), P.sea_shade));
for (const [x, y, w] of [[540, 270, 120], [760, 292, 150], [980, 270, 110], [620, 340, 160], [900, 352, 190], [1100, 330, 120], [700, 410, 130], [1010, 420, 140], [820, 476, 150], [1120, 470, 110]]) s.push(ink('sea', [[x, y], [x + w * .5, y + 5], [x + w, y]], 6, P.sea_shade, { opacity: .9 }));
for (const [x, y] of [[580, 290], [840, 320], [1030, 300], [700, 380], [960, 390], [900, 500]]) s.push(ink('sea', [[x, y], [x + 26, y]], 5, P.paper));

// 5 town on the left shore: sand walls with crescent shade, stub of the lighthouse base on the right
const houses = [[40, 292, 78, 74], [132, 304, 66, 62], [224, 284, 84, 82], [326, 300, 72, 66], [412, 310, 60, 56]];
s.part('houses', [
  ...houses.map(([x, y, w, h]) => ({ shape: 'rounded_rectangle', x, y, width: w, height: h, radius: 6 })),
  { shape: 'rounded_rectangle', x: 0, y: 360, width: 520, height: 30, radius: 8 }, // sea wall
  { shape: 'rounded_rectangle', x: 1130, y: 470, width: 150, height: 74, radius: 28 }, // lighthouse stump
], { color: P.sand, shade: P.sand_shade, ow: 5, off: [-14, -8] });
// 6 roofs (coral accent): gables
const roofs = houses.map(([x, y, w]) => poly([[x - 8, y + 4], [x + w / 2, y - 40], [x + w + 8, y + 4]]));
s.part('roofs', roofs, { color: P.coral_shade, ow: 5 });
s.push(L('details'));
for (const [x, y, w] of houses) { s.push(fill('details', E(x + w * .3, y + 30, 6, 8), P.gold), fill('details', E(x + w * .7, y + 30, 6, 8), P.gold)); }
s.push(fill('details', E(1205, 500, 24, 16), P.sand_shade));
// 7 the stranded boat, wedged across the third roof (tilted), blue hull
{ const [x, y, w] = houses[2], cx = x + w / 2, cy = y - 46;
  const rot = (px, py, a = -18) => { const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180); return [Math.round(cx + (px - cx) * c - (py - cy) * n), Math.round(cy + (px - cx) * n + (py - cy) * c)]; };
  const hull = smoothPoly([[cx - 52, cy - 10], [cx + 52, cy - 10], [cx + 46, cy + 6], [cx + 28, cy + 22], [cx - 28, cy + 22], [cx - 46, cy + 6]].map(([a, b]) => rot(a, b)), { per: 5 });
  s.part('boat', [hull], { color: P.storm_shade, shade: P.ink, ow: 4, off: [-8, -6] });
  s.push(fill('details', poly([[cx - 52, cy - 6], [cx + 52, cy - 6], [cx + 48, cy + 2], [cx - 48, cy + 2]].map(([a, b]) => rot(a, b))), P.coral), ink('details', [rot(cx - 4, cy - 8), rot(cx - 4, cy - 62)], 4, P.ink, { smooth: false }),
    fill('details', poly([rot(cx - 4, cy - 60), rot(cx - 4, cy - 12), rot(cx + 36, cy - 12)]), P.paper), outlinePoly('details', [rot(cx - 4, cy - 60), rot(cx - 4, cy - 12), rot(cx + 36, cy - 12)], 3)); }

// 8 ground: sand beach
const beach = [[0, 392], [180, 390], [380, 398], [470, 440], [540, 508], [640, 540], [900, 546], [1130, 540], [1280, 536], [1280, 720], [0, 720]];
s.part('ground', [poly(beach, true)], { color: P.sand, shade: P.sand_shade, ow: 6, off: [0, -34] });
// foam line along the water edge
s.push(L('foam'), ink('foam', [[400, 408], [470, 424], [520, 470], [570, 516], [660, 540], [800, 546]], 6, P.paper), ink('foam', [[420, 402], [470, 412], [500, 440]], 4, P.paper));
// 9 cast shadows (light top-left: shadows fall right and down)
s.push(L('cast', { opacity: .55 }), fill('cast', poly([[1100, 640], [1280, 600], [1280, 700], [1110, 700]]), P.sand_shade), fill('cast', E(940, 668, 260, 22), P.sand_shade), fill('cast', E(120, 410, 120, 14), P.sand_shade), fill('cast', E(330, 408, 140, 12), P.sand_shade));

// 10 the toppled lighthouse, lying on the beach (landmark): base end right, lamp room left. Tapers to the lamp end.
const XL = 760, XR = 1140, top = (x) => lerp(548, 572, (XR - x) / (XR - XL)), bot = (x) => lerp(660, 622, (XR - x) / (XR - XL));
s.part('tower', [poly([[XR, top(XR)], [XL, top(XL)], [XL, bot(XL)], [XR, bot(XR)]])], { color: P.coral_shade, shade: P.storm_shade, ow: 6, off: [-4, -22] });
// 11 lamp room at the left end: gold glass, glowing
s.part('lamp', [{ shape: 'rounded_rectangle', x: XL - 72, y: 554, width: 72, height: 80, radius: 12 }], { color: P.gold, shade: P.gold_shade, ow: 5, off: [-8, -8] });
// 12 beam: hard-edged pale wedge across the sand, leading to the floor area
s.push(L('beam', { opacity: .38 }), fill('beam', poly([[XL - 72, 580], [250, 500], [240, 700], [XL - 72, 612]]), P.gold));
// 13 accents: coral stripes, cap, gallery rail, porthole with a tiny hat in the window, lifebuoy, planks
s.push(L('accents'));
for (const [a, b] of [[1060, 1010], [930, 880], [820, 780]]) s.push(fill('accents', poly([[a, top(a)], [b, top(b)], [b, bot(b)], [a, bot(a)]]), P.paper));
const cap = [[XL - 70, 556], [XL - 70, 632], [XL - 130, 594]];
s.push(fill('accents', poly(cap), P.storm_shade), outlinePoly('accents', cap, 5));
s.push(fill('accents', poly([[XL - 6, 546], [XL + 8, 546], [XL + 8, 636], [XL - 6, 636]]), P.coral), outlinePoly('accents', [[XL - 6, 546], [XL + 8, 546], [XL + 8, 636], [XL - 6, 636]], 4));
for (const x of [XL - 56, XL - 38, XL - 20]) s.push(ink('accents', [[x, 562], [x, 626]], 3, P.gold_shade, { smooth: false }));
s.push(fill('accents', E(XL - 38, 594, 16, 24), P.paper, { opacity: .9 }));
const px = 940, py = 604;
s.push(fill('accents', E(px, py, 21, 21), P.sea), ink('accents', ring(px, py, 21, 21), 5, P.ink, { smooth: false }), fill('accents', E(px, py + 6, 11, 8), P.gold), fill('accents', E(px, py - 4, 6, 9), P.sand));
// door arch on the tower side
s.push(fill('accents', poly([[1040, 640], [1040, 596], [1052, 584], [1076, 584], [1088, 596], [1088, 640]]), P.storm_shade), outlinePoly('accents', [[1040, 640], [1040, 596], [1052, 584], [1076, 584], [1088, 596], [1088, 640]], 4));
// lifebuoy bottom-left
s.push(fill('accents', E(150, 646, 52, 34), P.coral), fill('accents', E(150, 646, 22, 14), P.sand), fill('accents', E(124, 634, 14, 9), P.paper), fill('accents', E(178, 658, 14, 9), P.paper));
s.push(ink('accents', Array.from({ length: 37 }, (_, i) => { const a = 2 * Math.PI * i / 36; return [Math.round(150 + 52 * Math.cos(a)), Math.round(646 + 34 * Math.sin(a))]; }), 5, P.ink, { smooth: false }), ink('accents', Array.from({ length: 25 }, (_, i) => { const a = 2 * Math.PI * i / 24; return [Math.round(150 + 22 * Math.cos(a)), Math.round(646 + 14 * Math.sin(a))]; }), 4, P.ink, { smooth: false }));
// debris planks and a bollard on the sand
s.part('planks', [poly([[300, 600], [380, 580], [388, 594], [308, 616]]), poly([[330, 630], [420, 620], [424, 634], [334, 646]])], { color: P.sand_shade, ow: 4 });
// rope coil
s.push(ink('details', [[560, 664], [600, 672], [640, 662]], 8, P.sand_shade, { outline: P.ink, outlineWidth: 3 }));
s.writeScene(join(HERE_DIR, 'harbour.scene.json'));
console.log('harbour layers', s.layers);
