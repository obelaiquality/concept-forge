// Regenerates Mossy's parts and scenes. Run: node build.mjs   (then forge build)
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { P, Scene, part, ellipse as E, polyRaw, lens, fill, stroke, star, brow as kitBrow, addLayer as L, groundShadow, motionLines, lean, round1 } from '../../../../scripts/lib/kit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const C = { moss: P.moss, mshade: P.moss_shade, leaf: P.leaf, rain: P.rain, skysh: P.sky_shade, terra: P.terracotta, w: P.white };
const pts = (a) => a.map(([x, y]) => [round1(x), round1(y)]);
const PL = (points) => polyRaw(pts(points));
const ink = (layer, points, size, color = P.ink, extra = {}) => stroke(layer, points, color, size, { brush: 'ink', smooth: true, ...extra });
const brow = (layer, a, b, size = 6) => kitBrow(layer, a, b, size);
const halfEll = (cx, cy, rx, ry, lower = true, n = 16) => PL(Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n * (lower ? 1 : -1); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; }));
const cutEll = (cx, cy, rx, ry, line) => PL(Array.from({ length: 28 }, (_, i) => { const a = 2 * Math.PI * i / 28; const x = cx + rx * Math.cos(a); return [x, Math.max(cy + ry * Math.sin(a), line(x))]; }));
// a raindrop: circle plus a pointed tip
const drop = (cx, cy, r, tipY) => { const d = cy - tipY, th = Math.acos(r / d), tx = r * Math.sin(th), ty = cy - r * Math.cos(th); return [E(cx, cy, r, r), PL([[cx, tipY], [cx + tx, ty], [cx, cy], [cx - tx, ty]])]; };
const shadow = (cx = 256, rx = 128) => groundShadow('ground', { cx, cy: 595, rx, ry: 8, color: P.sand_shade, opacity: 0.35 });
const FY = 406; // eye line

const parts = (file, steps) => new Scene(0, 0, { name: file }).push(steps).writeSteps(join(HERE, 'parts', file + '.steps.json'), { bare: true });
const P_ = (name, shapes, color, shade, hi, hiColor, ow = 5, off = [-14, -12]) => part(name, shapes, { color, shade, ow, off, hi: hi && { shapes: hi, color: hiColor } });

// ---- body parts ----
function bodyFront(stride = false) {
  const feetShapes = stride ? [E(204, 570, 32, 17, -12), E(306, 583, 34, 18, 6)] : [E(206, 583, 34, 18), E(306, 583, 34, 18)];
  const arms = [E(176, 504, 44, 21, 42), E(336, 504, 44, 21, -42), E(210, 530, 18, 17), E(302, 530, 18, 17)];
  return [...P_('feet', feetShapes, C.mshade, null, null, null, 5),
    ...P_('body', [E(256, 462, 130, 112)], C.moss, C.mshade, [E(172, 392, 30, 14, -38)], C.leaf, 6),
    ...P_('drop', drop(256, 540, 60, 460), C.rain, C.skysh, [E(226, 564, 8, 18, 18), E(236, 540, 4, 4)], C.w, 5, [-12, -10]),
    ...P_('arms', arms, C.moss, C.mshade, null, null, 3, [-8, -7])];
}
parts('body', bodyFront());
parts('body-pose', bodyFront(true));
parts('body-side', [
  ...P_('feet', [E(236, 583, 32, 17), E(292, 583, 34, 18)], C.mshade, null, null, null, 5),
  ...P_('body', [E(256, 462, 112, 112)], C.moss, C.mshade, [E(190, 392, 26, 13, -38)], C.leaf, 6),
  ...P_('drop', drop(392, 544, 56, 466), C.rain, C.skysh, [E(364, 566, 8, 17, 18), E(374, 544, 4, 4)], C.w, 5, [-12, -10]),
  ...P_('arms', [E(318, 492, 70, 18, 12), E(380, 508, 17, 17)], C.moss, C.mshade, null, null, 3, [-8, -7])]);
// back view: drop peeks under the body, shoulders at the sides, moss dapples
parts('body-back', [
  ...P_('drop', drop(256, 540, 60, 460), C.rain, C.skysh, [E(228, 580, 8, 10, 18)], C.w, 5, [-12, -10]),
  ...P_('feet', [E(206, 583, 34, 18), E(306, 583, 34, 18)], C.mshade, null, null, null, 5),
  ...P_('elbows', [E(132, 500, 22, 24), E(380, 500, 22, 24)], C.moss, C.mshade, null, null, 4, [-8, -7]),
  ...P_('body', [E(256, 462, 130, 112)], C.moss, C.mshade, [E(172, 392, 30, 14, -38)], C.leaf, 6),
  L('dapple'), fill('dapple', E(214, 450, 20, 12, -20), C.mshade), fill('dapple', E(300, 500, 16, 10, 25), C.mshade), fill('dapple', E(262, 520, 11, 7, 0), C.mshade), fill('dapple', E(318, 430, 11, 7, 30), C.leaf), fill('dapple', E(196, 508, 10, 6, -10), C.leaf)]);

// ---- sprouts ----
function sprout(bx, up) {
  const stem = up ? [[bx, 362], [bx - 1, 340], [bx + 1, 322]] : [[bx, 362], [bx, 346], [bx + 1, 336]];
  const leaves = up ? [lens([bx + 1, 328], [bx - 46, 308], 21), lens([bx + 1, 324], [bx + 52, 304], 23)]
                    : [lens([bx, 338], [bx - 70, 366], 20), lens([bx + 1, 336], [bx + 72, 370], 21)];
  return part('sprout', leaves, { color: C.leaf, shade: C.moss, off: [-5, -6], ow: 4, under: [ink('sprout', stem.map(([x, y]) => [x, y, 1]), 16, C.moss)] });
}
parts('sprout-up', sprout(256, true));
parts('sprout-droop', sprout(256, false));
parts('sprout-side', sprout(250, true));
parts('sprout-back', sprout(256, true));

// ---- faces ----
const eyes = (xs, y = FY, rx = 17, ry = 25) => [L('face-eyes'), ...xs.map((x) => fill('face-eyes', E(x, y, rx, ry), P.ink))];
const glints = (xs, y = FY, dy = 0) => [L('face-glint'), ...xs.flatMap((x) => [fill('face-glint', E(x - 8, y - 10 + dy, 7, 8), C.w), fill('face-glint', E(x + 6, y + 10 + dy, 3.5, 3.5), C.w)])];
const cheeks = (xs, y = FY + 30) => [L('face-cheeks', { opacity: 0.3 }), ...xs.map((x) => fill('face-cheeks', E(x, y, 17, 10), C.terra))];
const X = [216, 296];
const faces = {
  neutral: [...cheeks([180, 332]), ...eyes(X), ...glints(X), L('face-lines'), brow('face-lines', [200, FY - 36], [232, FY - 38]), brow('face-lines', [280, FY - 38], [312, FY - 36]), ink('face-lines', [[240, FY + 38], [256, FY + 46], [272, FY + 38]], 5)],
  happy: [...cheeks([180, 332]), L('face-lines'),
    ink('face-lines', [[196, FY + 12], [216, FY - 14], [236, FY + 12]], 7), ink('face-lines', [[276, FY + 12], [296, FY - 14], [316, FY + 12]], 7),
    brow('face-lines', [198, FY - 42], [234, FY - 44]), brow('face-lines', [278, FY - 44], [314, FY - 42]),
    fill('face-lines', halfEll(256, FY + 30, 22, 20), P.ink), fill('face-lines', halfEll(256, FY + 42, 12, 8), C.terra)],
  worried: [...cheeks([180, 332]), ...eyes(X, FY + 4, 17, 24), ...glints(X, FY + 4, 8), L('face-lines'),
    brow('face-lines', [192, FY - 20], [234, FY - 44]), brow('face-lines', [278, FY - 44], [320, FY - 20]),
    ink('face-lines', [[236, FY + 42], [246, FY + 36], [256, FY + 42], [266, FY + 36], [276, FY + 42]], 4),
    ink('face-lines', [[200, FY + 30], [216, FY + 34], [232, FY + 30]], 3), ink('face-lines', [[280, FY + 30], [296, FY + 34], [312, FY + 30]], 3)],
  determined: [...cheeks([180, 332]), L('face-eyes'),
    fill('face-eyes', cutEll(216, FY, 18, 25, (x) => FY - 16 + (x - 198) * 0.5), P.ink), fill('face-eyes', cutEll(296, FY, 18, 25, (x) => FY - 16 + (314 - x) * 0.5), P.ink),
    L('face-glint'), fill('face-glint', E(210, FY + 2, 6.5, 7), C.w), fill('face-glint', E(290, FY + 2, 6.5, 7), C.w), fill('face-glint', E(224, FY + 16, 3.5, 3.5), C.w), fill('face-glint', E(304, FY + 16, 3.5, 3.5), C.w),
    L('face-lines'), brow('face-lines', [190, FY - 38], [238, FY - 18], 8), brow('face-lines', [274, FY - 18], [322, FY - 38], 8),
    ink('face-lines', [[238, FY + 40], [256, FY + 40], [272, FY + 40], [280, FY + 46]], 4.5)],
  // side view (one eye, looks right)
  side: [...cheeks([296], FY + 30), ...eyes([322]), ...glints([322]), L('face-lines'), brow('face-lines', [300, FY - 36], [326, FY - 34]), ink('face-lines', [[326, FY + 38], [342, FY + 44], [356, FY + 36]], 4)],
  // carry pose: determined-happy, looks right
  carry: [...cheeks([196, 346]), ...eyes([232, 312]), ...glints([232, 312]), L('face-lines'), brow('face-lines', [214, FY - 38], [248, FY - 32], 6), brow('face-lines', [296, FY - 32], [330, FY - 38], 6), ink('face-lines', [[250, FY + 34], [274, FY + 42], [292, FY + 34]], 4.5)],
};
for (const [k, v] of Object.entries(faces)) parts('face-' + k, v);

// ---- scenes (512 x 640) ----
const u = (f) => ({ use: `parts/${f}.steps.json`, ...(f.startsWith('sprout') && { dy: 6 }) });
const scene = (file, png, steps) => new Scene(512, 640, { name: file, save: `../../out/${png}.png` }).push(steps).writeScene(join(HERE, file));
scene('front.scene.json', 'mossy-front', [u('body'), u('sprout-up'), u('face-neutral')]);
scene('side.scene.json', 'mossy-side', [u('body-side'), u('sprout-side'), u('face-side')]);
scene('back.scene.json', 'mossy-back', [u('body-back'), u('sprout-back')]);

// ---- variants built inline: body cue per expression, drop as its own part ----
const addedLayers = (steps) => steps.filter((x) => x.tool === 'add_layer').map((x) => x.name);
const shiftAll = (steps, dy, skip = []) => ({ tool: 'transform_layer', updates: addedLayers(steps).filter((n) => !skip.includes(n)).map((layer) => ({ layer, rotate: 0, anchor: [256, 590], dy })) });
const dropRot = (cx, cy, r, len, ang) => { // raindrop whose tip points at ang degrees clockwise from up
  const a = ang * Math.PI / 180, th = Math.acos(r / len), d = [Math.sin(a), -Math.cos(a)];
  const rot = (t) => [d[0] * Math.cos(t) - d[1] * Math.sin(t), d[0] * Math.sin(t) + d[1] * Math.cos(t)];
  const p1 = rot(th), p2 = rot(-th);
  return [E(cx, cy, r, r), PL([[cx + d[0] * len, cy + d[1] * len], [cx + p1[0] * r, cy + p1[1] * r], [cx, cy], [cx + p2[0] * r, cy + p2[1] * r]])];
};
const dropPart = (cx, cy, r = 60, up = 80, ang = 0) => P_('drop', ang ? dropRot(cx, cy, r, up, ang) : drop(cx, cy, r, cy - up), C.rain, C.skysh, [E(cx - 30, cy + 24, 8, 18, 18), E(cx - 20, cy, 4, 4)], C.w, 5, [-12, -10]);
const feetPart = (kind) => P_('feet', kind === 'stride' ? [E(204, 570, 32, 17, -12), E(306, 583, 34, 18, 6)] : kind === 'wide' ? [E(190, 583, 34, 18, -8), E(322, 583, 34, 18, 8)] : [E(206, 583, 34, 18), E(306, 583, 34, 18)], C.mshade, null, null, null, 5);
const bodyPart = (rx = 130) => P_('body', [E(256, 462, rx, 112)], C.moss, C.mshade, [E(172, 392, 30, 14, -38)], C.leaf, 6);
const armBlobs = (list) => P_('arms', list, C.moss, C.mshade, null, null, 3, [-8, -7]);
const sproutSteps = (kind, dy = 6) => [{ use: `parts/sprout-${kind}.steps.json`, dy }];
const fx = (steps) => steps;
const sweat = (x, y, s = 1) => P_('sweat', drop(x, y, 13 * s, y - 40 * s), C.rain, C.skysh, [E(x - 5 * s, y + 3 * s, 3 * s, 5 * s, 15)], C.w, 4, [-4, -4]);
const sparkle = (layer, x, y, r) => star(layer, x, y, r, P.gold);
const sc = (file, png, steps) => scene(file, png, steps);
const BODY_LEAN = ['body-ink', 'body', 'body-shade', 'body-hi', 'drop-ink', 'drop', 'drop-shade', 'drop-hi', 'arms-ink', 'arms', 'arms-shade', 'hands-ink', 'hands', 'hands-shade', 'sprout-ink', 'sprout', 'sprout-shade', 'face-cheeks', 'face-eyes', 'face-glint', 'face-lines'];
const leanOf = (steps, deg, dy = 0) => lean(addedLayers(steps).filter((n) => BODY_LEAN.includes(n)), deg, [256, 590], dy ? { dy } : {});

// neutral: calm, one hand hugging the drop low, the other arm hanging at her side
{ const st = [...feetPart(), ...bodyPart(), ...dropPart(236, 546, 56, 76),
    ...armBlobs([E(170, 512, 42, 20, 38), E(206, 536, 17, 16), E(388, 482, 19, 40, -12), E(392, 524, 17, 16)]), ...sproutSteps('up'), { use: 'parts/face-neutral.steps.json' }];
  sc('expr-neutral.scene.json', 'mossy-neutral', st); }
// happy: bounces, drop lifted, arms up, sparkles
{ const st = [...feetPart('wide'), ...bodyPart(), ...dropPart(256, 528, 58, 78), ...armBlobs([E(150, 470, 46, 21, -30), E(362, 470, 46, 21, 30), E(190, 500, 17, 16), E(322, 500, 17, 16)]),
    ...sproutSteps('up'), { use: 'parts/face-happy.steps.json' }];
  st.push(shiftAll(st, -14, ['feet', 'feet-ink']), L('fx'), ...sparkle('fx', 78, 330, 26), ...sparkle('fx', 442, 300, 22), ...sparkle('fx', 420, 410, 13));
  sc('expr-happy.scene.json', 'mossy-happy', st); }
// worried: leans away, drop clutched high under the chin, sprout droops, sweat drop
{ const st = [...feetPart(), ...bodyPart(), ...dropPart(256, 516, 54, 70), ...armBlobs([E(184, 494, 42, 20, 28), E(328, 494, 42, 20, -28), E(214, 516, 17, 16), E(298, 516, 17, 16)]),
    ...sproutSteps('droop'), { use: 'parts/face-worried.steps.json' }];
  st.push(leanOf(st, -7), ...sweat(398, 352), ...motionLines('fx', [], {}));
  sc('expr-worried.scene.json', 'mossy-worried', st.filter((x) => !(x.tool === 'stroke' && !x.points))); }
// determined: strides forward, leans in, speed ticks behind
{ const st = [...feetPart('stride'), ...bodyPart(), ...dropPart(256, 540, 60, 80), ...armBlobs([E(176, 504, 44, 21, 42), E(336, 504, 44, 21, -42), E(210, 530, 18, 17), E(302, 530, 18, 17)]),
    ...sproutSteps('up'), { use: 'parts/face-determined.steps.json' }];
  st.push(leanOf(st, 9, -4), L('fx'), ...motionLines('fx', [[96, 430, 38], [78, 470, 50], [100, 510, 34]], { size: 5 }));
  sc('expr-determined.scene.json', 'mossy-determined', st); }

// reach pose: no drop, both arms stretched up to catch (storyboard 1.1/1.2)
const eyesUp = [L('face-cheeks', { opacity: 0.3 }), ...[180, 332].map((x) => fill('face-cheeks', E(x, FY + 30, 17, 10), C.terra)), ...eyes(X, FY - 4, 17, 26), L('face-glint'), ...X.flatMap((x) => [fill('face-glint', E(x - 6, FY - 22, 7, 8), C.w), fill('face-glint', E(x + 6, FY - 4, 3.5, 3.5), C.w)]),
  L('face-lines'), brow('face-lines', [196, FY - 44], [234, FY - 54]), brow('face-lines', [278, FY - 54], [316, FY - 44]), fill('face-lines', E(256, FY + 42, 11, 14), P.ink), fill('face-lines', E(256, FY + 47, 6, 6), C.terra)];
parts('face-reach', eyesUp.filter((x) => x.tool !== 'noop'));
{ const arm = (pts) => ink('arms', pts.map(([x, y]) => [x, y, 1]), 32, C.moss, { outline: P.ink, outlineWidth: 4, join: true });
  const st = [...feetPart(), ...bodyPart(), L('arms'), arm([[168, 480], [128, 400], [140, 306]]), arm([[344, 480], [384, 400], [372, 306]]),
    ...P_('hands', [E(140, 292, 25, 25), E(372, 292, 25, 25)], C.moss, C.mshade, null, null, 4, [-8, -7]),
    ...sproutSteps('up'), { use: 'parts/face-reach.steps.json' }];
  st.push(shiftAll(st, -10, ['feet', 'feet-ink']));
  sc('pose-reach.scene.json', 'mossy-reach', st); }

// pour pose: drop tipped forward over the jar, small stream falling from the tip, soft resolved face
const pourFace = [L('face-cheeks', { opacity: 0.3 }), ...[196, 346].map((x) => fill('face-cheeks', E(x, FY + 30, 17, 10), C.terra)), ...eyes([232, 312], FY + 6, 17, 24), L('face-glint'),
  ...[232, 312].flatMap((x) => [fill('face-glint', E(x - 3, FY + 6, 7, 8), C.w), fill('face-glint', E(x + 8, FY + 26, 3.5, 3.5), C.w)]),
  L('face-lines'), brow('face-lines', [212, FY - 28], [248, FY - 36]), brow('face-lines', [296, FY - 36], [332, FY - 26]), ink('face-lines', [[256, FY + 42], [276, FY + 48], [296, FY + 40]], 4.5)];
parts('face-pour', pourFace);
{ const st = [...feetPart(), ...bodyPart(), ...dropPart(352, 508, 54, 70, 118),
    ...armBlobs([E(250, 490, 56, 20, 8), E(298, 530, 18, 16), E(410, 440, 20, 38, 38), E(420, 470, 17, 16)]),
    ...sproutSteps('up'), { use: 'parts/face-pour.steps.json' }];
  st.push(leanOf(st, 11, -2), L('fx'),
    ...[[452, 568, 11, 18], [458, 596, 8, 12]].flatMap(([x, y, w, h]) => [fill('fx', E(x, y, w, h), C.rain), stroke('fx', [[x - w, y], [x - w, y]], P.ink, 1)]));
  sc('pose-pour.scene.json', 'mossy-pour', st); }

// run pose (side-on, facing right): no drop, arms pumping, one foot lifted
const runFace = [L('face-cheeks', { opacity: 0.3 }), fill('face-cheeks', E(296, FY + 30, 17, 10), C.terra), ...eyes([322], FY, 18, 26), L('face-glint'), fill('face-glint', E(316, FY - 10, 7, 8), C.w), fill('face-glint', E(328, FY + 10, 3.5, 3.5), C.w),
  L('face-lines'), brow('face-lines', [298, FY - 30], [330, FY - 42], 7), fill('face-lines', E(340, FY + 40, 13, 15), P.ink), fill('face-lines', E(340, FY + 46, 8, 7), C.terra)];
parts('face-run', runFace);
{ const arm = (pts) => ink('arms', pts.map(([x, y]) => [x, y, 1]), 28, C.moss, { outline: P.ink, outlineWidth: 4, join: true });
  const st = [...P_('feet', [E(196, 588, 34, 17, -6), E(392, 552, 34, 17, -28)], C.mshade, null, null, null, 5), ...P_('body', [E(256, 462, 112, 112)], C.moss, C.mshade, [E(190, 392, 26, 13, -38)], C.leaf, 6),
    L('arms'), arm([[210, 500], [150, 524], [104, 480]]), arm([[320, 480], [390, 470], [420, 414]]),
    ...P_('hands', [E(100, 472, 23, 23), E(424, 404, 23, 23)], C.moss, C.mshade, null, null, 4, [-8, -7]),
    ...sproutSteps('side'), { use: 'parts/face-run.steps.json' }];
  st.push(leanOf(st, 14), L('fx'), ...motionLines('fx', [[84, 430, 56], [60, 486, 70], [88, 540, 48]], { size: 5 }));
  sc('pose-run.scene.json', 'mossy-run', st); }

// carry pose: lean forward 8 deg (everything but feet), plus motion lines
const leaners = BODY_LEAN.filter((n) => !n.startsWith('hands'));
scene('pose-carry.scene.json', 'mossy-carry', [u('body-pose'), u('sprout-up'), u('face-carry'),
  lean(leaners, 8, [256, 590], { dy: -8 }),
  L('motion'), ...motionLines('motion', [[104, 470, 40], [90, 512, 52], [112, 552, 36]])]);
