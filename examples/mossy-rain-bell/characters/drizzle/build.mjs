// Regenerates Drizzle's parts and scenes. Run: node build.mjs   (then forge build)
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { P, Scene, part, ellipse as E, poly, fill, stroke, addLayer, star } from '../../../../scripts/lib/kit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ink = (layer, pts, size = 4, color = P.ink, extra = {}) => stroke(layer, pts, color, size, { brush: 'ink', taper: 0, ...extra });
// raindrop: smooth polygon, tip up
const drop = (cx, top, w, h) => poly([[cx, top], [cx, top], [cx + w * .45, top + h * .62], [cx + w * .5, top + h * .8], [cx, top + h], [cx - w * .5, top + h * .8], [cx - w * .45, top + h * .62]], true);

const mir = (pts) => pts.map(([x, y]) => [512 - x, y]);
const earL = poly([[170, 438], [140, 430], [98, 452], [72, 506], [74, 566], [102, 590], [132, 570], [148, 514], [178, 474]], true);
const earR = poly(mir([[170, 438], [140, 430], [98, 452], [72, 506], [74, 566], [102, 590], [132, 570], [148, 514], [178, 474]]), true);
const puffs = [E(256, 514, 150, 66), E(150, 494, 54, 44), E(206, 468, 50, 42), E(262, 462, 52, 40), E(318, 468, 50, 42), E(366, 494, 54, 44), E(168, 556, 46, 32), E(256, 564, 52, 28), E(346, 556, 46, 32)];
const tailUp = (x, y) => [E(x, y, 30, 26), E(x + 18, y - 30, 24, 22), E(x + 32, y - 56, 15, 16)];
const dropsAt = (x, y) => [drop(x, y, 30, 44), drop(x + 10, y + 52, 20, 28)];
const tail = (x, y) => [...part('dz-drops', dropsAt(x + 44, y - 36), { color: P.rain, shade: P.sky_shade, off: [-5, -5], ow: 5 }),
  ...part('dz-tail', tailUp(x, y), { color: P.sky, shade: P.sky_shade, off: [-12, -12], ow: 7 })];
const earPart = (shapes) => part('dz-ears', shapes, { color: P.sky_shade, ow: 7 });
const body = [
  ...tail(436, 474),
  ...part('dz-legs', [E(205, 592, 34, 11), E(307, 592, 34, 11)], { color: P.sky, shade: P.sky_shade, off: [-9, -9], ow: 7 }),
  ...part('dz-body', puffs, { color: P.sky, shade: P.sky_shade, off: [-24, -26], ow: 8 }),
  ...earPart([earL, earR]),
];
// side view: facing right, one floppy ear on the near side, tail curling behind (left), snout nose past the outline
const sidePuffs = [E(256, 514, 108, 66), E(190, 496, 50, 42), E(240, 468, 46, 40), E(294, 470, 46, 40), E(330, 498, 44, 42), E(214, 556, 40, 30), E(300, 556, 40, 30)];
const earSide = poly([[236, 440], [270, 438], [290, 476], [292, 540], [272, 566], [248, 540], [236, 490]], true);
const bodySide = [
  ...part('dz-drops', [drop(96, 464, 30, 44), drop(86, 516, 20, 28)], { color: P.rain, shade: P.sky_shade, off: [-5, -5], ow: 5 }),
  ...part('dz-tail', [E(150, 512, 30, 26), E(132, 482, 24, 22), E(120, 456, 15, 16)], { color: P.sky, shade: P.sky_shade, off: [-12, -12], ow: 7 }),
  ...part('dz-farear', [E(308, 436, 18, 28, 24)], { color: P.sky_shade, ow: 7 }),
  ...part('dz-legs', [E(232, 592, 34, 11), E(296, 592, 34, 11)], { color: P.sky, shade: P.sky_shade, off: [-9, -9], ow: 7 }),
  ...part('dz-body', sidePuffs, { color: P.sky, shade: P.sky_shade, off: [-22, -24], ow: 8 }),
  ...part('dz-ears', [earSide], { color: P.sky_shade, ow: 7 }),
];
// back view: both ears hang over the shoulders, tail rises from the middle of the back with drops falling beside it
const swirl = (layer) => [addLayer(layer),
  ink(layer, [[200, 500, .6], [226, 516, 1], [252, 502, .6]], 4, P.sky_shade), ink(layer, [[276, 530, .6], [304, 542, 1], [330, 526, .6]], 4, P.sky_shade)];
const bodyBack = [
  ...part('dz-legs', [E(205, 592, 34, 11), E(307, 592, 34, 11)], { color: P.sky, shade: P.sky_shade, off: [-9, -9], ow: 7 }),
  ...part('dz-body', puffs, { color: P.sky, shade: P.sky_shade, off: [-24, -26], ow: 8 }),
  ...swirl('dz-lines'),
  ...part('dz-drops', dropsAt(298, 486), { color: P.rain, shade: P.sky_shade, off: [-5, -5], ow: 5 }),
  ...part('dz-tail', tailUp(248, 538).map((e) => e), { color: P.sky, shade: P.sky_shade, off: [-12, -12], ow: 7 }),
  ...earPart([earL, earR]),
];
const F = 'dz-face';
const eye = (x, y, rx = 16, ry = 22) => [fill(F, E(x, y, rx, ry), P.ink),
  fill(F, E(x - rx * .3, y - ry * .35, rx * .38, ry * .3), P.white),
  fill(F, E(x + rx * .3, y + ry * .4, rx * .16, ry * .12), P.white)];
const face = (extra) => [addLayer(F),
  fill(F, E(178, 536, 17, 10), P.terracotta, { opacity: 0.85 }), fill(F, E(334, 536, 17, 10), P.terracotta, { opacity: 0.85 }),
  ...extra,
  fill(F, E(256, 520, 15, 11), P.ink), fill(F, E(251, 516, 5, 3), P.white)];
const faces = {
  neutral: face([...eye(214, 490), ...eye(298, 490),
    ink(F, [[232, 543, .8], [244, 552, 1], [256, 540, 1], [268, 552, 1], [280, 543, .8]], 3.5)]),
  happy: face([ // arched happy eyes, open mouth with tongue
    ink(F, [[192, 496, .5], [214, 474, 1], [236, 496, .5]], 6), ink(F, [[276, 496, .5], [298, 474, 1], [320, 496, .5]], 6),
    fill(F, poly([[226, 538], [256, 536], [286, 538], [280, 566], [256, 574], [232, 566]], true), P.ink),
    fill(F, E(256, 566, 15, 8), P.terracotta),
    ink(F, [[190, 462, .4], [212, 454, 1], [234, 460, .4]], 4), ink(F, [[278, 460, .4], [300, 454, 1], [322, 462, .4]], 4)]),
  scared: face([...eye(214, 490, 13, 25), ...eye(298, 490, 13, 25),
    ink(F, [[190, 462, .4], [212, 452, 1], [234, 446, .6]], 4), ink(F, [[278, 446, .6], [300, 452, 1], [322, 462, .4]], 4),
    ink(F, [[238, 556, .8], [247, 548, 1], [256, 556, 1], [265, 548, 1], [274, 556, .8]], 3.5),
    fill(F, poly([[348, 452], [348, 452], [356, 466], [348, 476], [340, 466]], true), P.rain)]),
  sleepy: face([
    ink(F, [[194, 490, .5], [214, 502, 1], [234, 490, .5]], 6), ink(F, [[278, 490, .5], [298, 502, 1], [318, 490, .5]], 6),
    fill(F, E(256, 556, 9, 7), P.ink),
    fill(F, poly([[283, 552], [283, 552], [292, 566], [283, 576], [274, 566]], true), P.rain)]),
};
faces.side = [addLayer(F), fill(F, E(300, 536, 15, 9), P.terracotta, { opacity: 0.85 }), ...eye(318, 488, 15, 21),
  fill(F, E(362, 514, 15, 11), P.ink), fill(F, E(366, 510, 4, 3), P.white),
  ink(F, [[334, 548, .8], [348, 556, 1], [362, 546, .8]], 3.5)];
const parts = (file, steps) => new Scene(0, 0, { name: file }).push(steps).writeSteps(join(HERE, 'parts', file + '.steps.json'));
parts('body', body);
parts('body-side', bodySide);
parts('body-back', bodyBack);
for (const [k, s] of Object.entries(faces)) parts('face-' + k, s);
const scene = (file, face, png, use = {}, extra = []) => new Scene(512, 640, { name: file, save: `../../out/${png}.png` })
  .use('parts/body.steps.json', use).use(`parts/face-${face}.steps.json`, use).push(extra).writeScene(join(HERE, file));
const Zs = [addLayer('zz'), ...[[372, 400, 34], [414, 350, 26], [446, 310, 20]].map(([x, y, h]) => stroke('zz', [[x, y], [x + h, y], [x, y + h], [x + h, y + h]], P.ink, 6, { brush: 'ink', taper: 0, smooth: false, join: true }))];
const spark = [addLayer('fxs'), ...star('fxs', 90, 380, 24, P.gold), ...star('fxs', 430, 340, 20, P.gold), ...star('fxs', 450, 420, 12, P.gold)];
const shiver = [addLayer('fxv'), ...[[96, 470, 26], [74, 520, 34]].map(([x, y, l]) => stroke('fxv', [[x, y], [x - l, y + 8]], P.ink, 5, { smooth: false })), ...[[416, 470, 26], [438, 520, 34]].map(([x, y, l]) => stroke('fxv', [[x, y], [x + l, y + 8]], P.ink, 5, { smooth: false }))];
scene('front.scene.json', 'neutral', 'drizzle-front');
scene('expr-happy.scene.json', 'happy', 'drizzle-happy', { dy: -26 }, spark);   // bounces up
scene('expr-scared.scene.json', 'scared', 'drizzle-scared', { s: 0.8, dx: 51.2, dy: 120 }, shiver); // shrinks and shakes
scene('expr-sleepy.scene.json', 'sleepy', 'drizzle-sleepy', { dy: 22 }, Zs);   // sagged low, snoring Zs
new Scene(512, 640, { name: 'side', save: '../../out/drizzle-side.png' }).use('parts/body-side.steps.json', {}).use('parts/face-side.steps.json', {}).writeScene(join(HERE, 'side.scene.json'));
new Scene(512, 640, { name: 'back', save: '../../out/drizzle-back.png' }).use('parts/body-back.steps.json', {}).writeScene(join(HERE, 'back.scene.json'));
