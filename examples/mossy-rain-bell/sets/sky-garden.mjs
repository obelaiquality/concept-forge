import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { P as P0, Scene, ellipse, poly, rrect as rr, fill as f, stroke as kstroke, star } from '../../../scripts/lib/kit.mjs';
const P = { ...P0, terracotta_shade: '#b8583a' }; // partner shade for terracotta (also in concept.json)
const s = new Scene(1280, 720, { name: 'set-sky-garden', background: P.paper, save: '../out/set-sky-garden.png' });
const ell = (cx, cy, rx, ry, { rotation } = {}) => ellipse(cx, cy, rx, ry, rotation);
const stroke = (layer, points, size, color, o = {}) => kstroke(layer, points, color, size, { brush: 'ink', smooth: true, taper: 0, ...o });
const MUL = {}; // crescent shades are normal-blend palette *_shade layers
const HZ = 486;

// VALUE PLAN (3 groups by plane): FAR = light (sky, paper horizon strip, clouds, floating cones, pale ruins),
// MIDDLE = mid (floor sand_shade, wall and fountain terracotta), NEAR = dark (front lip, bushes, cast shadows),
// and the LANDMARK tower is the darkest mass (terracotta_shade/thistle_shade) against the lightest sky.
// 1 sky: flat bands, all light. A hard paper beam from the sun corner sits under the far plane.
s.layer('sky');
s.push(f('sky', poly([[0,0],[1280,0],[1280,400],[0,400]]), P.sky));
s.push(f('sky', poly([[0,400],[1280,400],[1280,HZ],[0,HZ]]), P.paper));
s.push(f('sky', poly([[0,0],[170,0],[578,HZ],[408,HZ]]), P.paper));

// 2 far plane: flat clouds and floating islands, thin pale outlines, no blur, no shade
const cloud = (x, y, k) => [ell(x, y, 70*k, 22*k), ell(x - 46*k, y + 6*k, 40*k, 16*k), ell(x + 52*k, y + 8*k, 44*k, 16*k), ell(x + 8*k, y - 18*k, 40*k, 24*k)];
const islandShapes = (x, y, k) => [
  poly([[x-110*k,y],[x+110*k,y],[x+70*k,y+40*k],[x+26*k,y+88*k],[x,y+110*k],[x-26*k,y+88*k],[x-70*k,y+40*k]], true), ell(x, y, 110*k, 16*k)];
s.part('far', [...cloud(190, 100, 1), ...cloud(520, 190, 0.7), ...cloud(1130, 130, 0.9), ...cloud(780, 70, 0.6)], { color: P.paper, ow: 2, ink: P.sky_shade });
s.push(...[[170, 300, 1], [470, 262, 0.7], [1130, 330, 0.9], [700, 340, 0.6]].flatMap(([x, y, k]) => islandShapes(x, y, k).map((sh) => f('far', sh, P.sky))));
s.push(...[[170, 300, 1], [470, 262, 0.7], [1130, 330, 0.9], [700, 340, 0.6]].map(([x, y, k]) => f('far', ell(x, y, 110*k, 16*k), P.sand)));
// scale cue on the cones: a tiny arched doorway ruin standing on each big island (a door is human-sized)
for (const [x, y, k] of [[170, 300, 1], [1130, 330, 0.9]]) {
  s.push(f('far', rr(x + 20*k, y - 34*k, 26*k, 30*k, 3*k), P.sand_shade), f('far', ell(x + 33*k, y - 34*k, 13*k, 11*k), P.sand_shade));
  s.push(f('far', rr(x + 27*k, y - 28*k, 12*k, 26*k, 2*k), P.ink), f('far', ell(x + 33*k, y - 28*k, 6*k, 6*k), P.ink));
}
s.push({ tool: 'layer_effect', effect: 'outline', layer: 'far', targetLayer: 'far-ink', replace: true, size: 2, color: P.sky_shade });

// 3 ground (terrace top face + front lip)
const topFace = [[0,486],[120,478],[300,488],[520,478],[760,486],[1000,480],[1180,488],[1280,476],[1280,640],[1000,658],[640,668],[300,660],[0,644]];
const lip = [[0,644],[300,660],[640,668],[1000,658],[1280,640],[1280,720],[0,720]];
s.part('ground', [poly(topFace, true)], { color: P.sand_shade, shade: P.terracotta_shade, ow: 6, off: [0, -26], under: [f('ground', poly(lip), P.terracotta_shade)], ...MUL });
s.push(stroke('ground', [[0,644],[300,660],[640,668],[1000,658],[1280,640]], 6, P.ink));
// stone seams on terrace edge
for (const y of [524, 566, 614]) s.push(stroke('ground', [[0, y],[320, y+6],[640, y+8],[960, y+6],[1280, y]], 3, P.terracotta));
for (const x of [60, 210, 380, 560, 740, 930, 1080, 1220]) s.push(stroke('ground', [[640 + (x-640)*0.25, 492],[x, 650]], 3, P.terracotta, { smooth: false }));
for (const x of [150, 330, 520, 700, 860, 1000, 1140]) s.push(stroke('ground', [[x, 668 + (x%3)*4],[x+4, 716]], 3, P.thistle_shade, { smooth: false }));

// cast shadows on ground (light top-left -> shadows go right)
s.push({ tool: 'draw_gradient', layer: 'ground', color: P.terracotta, ...poly([[850,512],[1010,512],[1220,556],[1060,568],[900,540]]) });
s.push({ tool: 'draw_gradient', layer: 'ground', color: P.terracotta_shade, ...ell(330, 590, 150, 24) });
s.push({ tool: 'draw_gradient', layer: 'ground', color: P.terracotta_shade, ...ell(78, 590, 70, 14) });
s.push({ tool: 'draw_gradient', layer: 'ground', color: P.terracotta_shade, ...ell(1190, 586, 70, 14) });

// bushes (dry, round, low) on the edges
s.part('bushes', [ell(70, 566, 62, 34), ell(34, 580, 38, 26), ell(1190, 562, 66, 36), ell(1236, 578, 40, 26), ell(614, 480, 24, 22), ell(414, 488, 16, 15), ell(642, 486, 14, 13)], { color: P.moss_shade, shade: P.ink, off: [-12, -10], ow: 4 });
s.push({ tool: 'draw_scatter', layer: 'bushes', kind: 'leaves', colors: [P.leaf], count: 5, size: [8, 12], seed: 3, area: { x: 30, y: 544, width: 90, height: 40 } });
s.push({ tool: 'draw_scatter', layer: 'bushes', kind: 'leaves', colors: [P.leaf], count: 5, size: [8, 12], seed: 7, area: { x: 1150, y: 540, width: 100, height: 40 } });

// middle plane: crumbling garden wall, broken pillars and round dry topiary behind the floor space
s.part('mid', [
  poly([[428,494],[428,456],[466,452],[466,438],[516,438],[516,458],[588,458],[588,494]]),
  poly([[640,494],[640,462],[688,458],[688,444],[736,444],[736,466],[792,466],[792,494]]),
  rr(596, 412, 34, 84, 6), rr(804, 440, 30, 54, 6),
  // stone bench (scale cue beside the tower)
  rr(690, 528, 108, 16, 5), rr(700, 542, 16, 26, 3), rr(772, 542, 16, 26, 3), rr(698, 508, 92, 12, 5),
], { color: P.terracotta, shade: P.terracotta_shade, ow: 4, off: [-14, -8] });
// 4 landmark: vine tower with bell frame
const L = (y) => 892 - (y - 160) * (42 / 352), R = (y) => 968 + (y - 160) * (42 / 352);
s.part('tower', [
  poly([[L(160),160],[R(160),160],[R(512),512],[L(512),512]]),
  rr(820, 146, 220, 30, 10),
  rr(832, 52, 16, 100, 6), rr(1012, 52, 16, 100, 6), rr(824, 30, 204, 26, 10),
  rr(832, 500, 196, 30, 12), rr(808, 522, 244, 26, 10), rr(788, 544, 284, 26, 10),
], { color: P.terracotta_shade, shade: P.ink, ow: 6, off: [-40, -6], ...MUL });
// vines wrapping the tower + cut rope
s.layer('strokes');
const vine = [[846,508],[1000,452],[868,396],[990,340],[884,282],[972,226],[900,170]];
s.push(stroke('strokes', vine, 15, P.moss, { outline: P.ink, outlineWidth: 4, brush: 'ink' }));
s.push(stroke('strokes', [[1010,500],[900,440],[1000,380],[900,318]], 9, P.moss_shade, { outline: P.ink, outlineWidth: 3 }));
s.push(stroke('strokes', [[860,170],[846,215],[850,262]], 8, P.moss, { outline: P.ink, outlineWidth: 3 }));
s.push(stroke('strokes', [[1000,170],[1012,222],[1006,276]], 8, P.moss, { outline: P.ink, outlineWidth: 3 }));
// cut rope hanging from the clapper, frayed end, plus the dropped coil at the tower foot
s.push(stroke('strokes', [[930,166],[938,198],[926,230],[934,256]], 8, P.sand_shade, { outline: P.ink, outlineWidth: 3 }));
for (const [dx, dy] of [[-7, 14], [0, 18], [7, 14]]) s.push(stroke('strokes', [[934,256],[934+dx, 256+dy]], 3, P.sand_shade, { outline: P.ink, outlineWidth: 2, smooth: false }));
s.push({ tool: 'stroke', layer: 'strokes', shape: 'ellipse', cx: 1060, cy: 592, rx: 36, ry: 11, brush: 'ink', size: 9, color: P.sand_shade, outline: P.ink, outlineWidth: 3 });
s.push({ tool: 'stroke', layer: 'strokes', shape: 'ellipse', cx: 1060, cy: 590, rx: 22, ry: 6, brush: 'ink', size: 8, color: P.sand_shade, outline: P.ink, outlineWidth: 3 });
s.push(stroke('strokes', [[1096,596],[1130,602],[1160,596],[1180,604]], 8, P.sand_shade, { outline: P.ink, outlineWidth: 3 }));

// leaves on the vines and a gold clapper
const leafAt = (x, y, rot) => ell(x, y, 14, 7, { rotation: rot });
s.part('leaves', [leafAt(860,384,-30),leafAt(986,330,40),leafAt(880,272,-35),leafAt(972,236,30),leafAt(848,456,-20),leafAt(1004,444,30),leafAt(860,200,60),leafAt(1004,196,-60),leafAt(902,166,-20)], { color: P.leaf, ow: 3 });
s.push({ tool: 'draw_gradient', layer: 'leaves', color: P.gold, ...ell(930, 160, 11, 11) });

// bell
s.part('bell', [poly([[930, 50], [930, 50], [959, 52], [972, 86], [990, 117], [1005, 134], [1005, 139], [855, 139], [855, 134], [870, 117], [888, 86], [901, 52], [930, 50]], true)], { color: P.moss, shade: P.moss_shade, ow: 6, off: [-24, -10] });
s.hi('bell', [ell(896, 92, 10, 30, { rotation: 14 })], P.leaf, { blend: 'screen', opacity: 0.9 });
s.push({ tool: 'draw_gradient', layer: 'bell-hi', color: P.gold, ...rr(866, 128, 128, 10, 5) });

// fountain (cracked, dry, ring of dried moss)
s.part('fountain', [
  rr(96, 506, 308, 74, 30), ell(250, 510, 152, 40),
  rr(222, 338, 56, 176, 12), rr(206, 430, 88, 26, 10), ell(250, 346, 96, 26), poly([[158,348],[342,348],[314,396],[250,414],[186,396]], true),
  ell(250, 312, 16, 26),
], { color: P.terracotta, shade: P.terracotta_shade, ow: 6, off: [-22, -10], ...MUL });
s.push({ tool: 'draw_gradient', layer: 'fountain-shade', color: P.terracotta_shade, ...ell(250, 514, 128, 30) });
s.push({ tool: 'draw_gradient', layer: 'fountain-shade', color: P.terracotta_shade, ...ell(250, 350, 66, 14) });
s.layer('mossring');
s.push({ tool: 'add_layer', name: 'mossring-ink', below: 'mossring' });
s.push({ tool: 'stroke', layer: 'mossring', shape: 'arc', cx: 250, cy: 512, rx: 140, ry: 35, startAngle: 0, endAngle: 360, brush: 'ink', size: 11, color: P.leaf });
for (const [x, y, r] of [[130,538,-20],[190,552,10],[300,552,-10],[370,536,20],[110,518,-60],[390,516,60]]) s.push({ tool: 'draw_gradient', layer: 'mossring', color: P.leaf, ...ell(x, y, 14, 7, { rotation: r }) });
s.push({ tool: 'layer_effect', effect: 'outline', layer: 'mossring', targetLayer: 'mossring-ink', size: 3, color: P.ink });
// small hopeful sprout at the fountain foot
s.push({ tool: 'draw_gradient', layer: 'leaves', color: P.moss, ...ell(150, 612, 12, 7, { rotation: -35 }) });
s.push({ tool: 'draw_gradient', layer: 'leaves', color: P.moss, ...ell(172, 610, 12, 7, { rotation: 35 }) });
s.push({ tool: 'layer_effect', effect: 'outline', layer: 'leaves', targetLayer: 'leaves-ink', replace: true, size: 3, color: P.ink });

// ink lines: cracks, brick seams
s.layer('lines');
s.push(stroke('lines', [[610,430],[620,452],[610,470]], 3, P.ink, { smooth: false }));
for (let y = 214; y < 430; y += 52) s.push(stroke('lines', [[L(y) + 10, y],[(L(y) + R(y)) / 2, y + 3],[R(y) - 10, y]], 3, P.terracotta));
for (let y = 240; y < 430; y += 52) s.push(stroke('lines', [[(L(y)+R(y))/2 - 16, y - 26],[(L(y)+R(y))/2 - 16, y]], 3, P.terracotta, { smooth: false }));
s.push(stroke('lines', [[300,516],[292,536],[306,550],[296,574]], 4, P.ink, { smooth: false, taper: 0.5 }));
s.push(stroke('lines', [[246,356],[256,376],[246,396],[254,412]], 3, P.ink, { smooth: false }));
s.push(stroke('lines', [[190,520],[204,534],[196,548]], 3, P.ink, { smooth: false }));
s.push(stroke('lines', [[470,560],[500,572],[492,590],[524,600]], 3, P.ink, { smooth: false }));
s.push(stroke('lines', [[760,600],[790,592],[802,610],[836,604]], 3, P.ink, { smooth: false }));
s.push(stroke('lines', [[640,640],[660,628],[690,636]], 3, P.ink, { smooth: false }));
// dust motes + warm light on the bell, beam from the sun corner
for (const [x, y, r] of [[420,330,9],[640,300,7],[760,430,8]]) s.push(...star('lines', x, y, r, P.paper));
// scale cues near the landmark: a gold lit doorway at the tower foot and a stone bench beside it
s.part('door', [rr(906, 446, 48, 56, 0), ell(930, 448, 24, 22)], { color: P.gold, ow: 5 });
s.writeScene(join(dirname(fileURLToPath(import.meta.url)), 'sky-garden.scene.json'));
