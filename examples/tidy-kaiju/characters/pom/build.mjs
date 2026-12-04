// Pom: round shy kaiju, mint tail-fin, paws raised before her face. Run: node build.mjs, then forge build.
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { P, Scene, part, E, poly, smoothPoly, fill, stroke, L, ink, limb, brow, halfEll, shiftShape, round1, layerNames, shiftLayers, lean, writeAll, drop } from '../lib.mjs';
const HERE = dirname(fileURLToPath(import.meta.url));
const { scene } = writeAll(HERE);
const FY = 388; // eye line

// ---------- parts ----------
// ears: two round tufts (droop: lowered and splayed)
const ears = (droop = 0, cx = 256, side = false) => {
  const d = droop;
  const shapes = side ? [E(236, 298 + d, 36, 36 - d * .1)] : [E(166 - d * 1.2, 298 + d * 1.4, 36, 36), E(346 + d * 1.2, 298 + d * 1.4, 36, 36)];
  const inner = side ? [E(238, 302 + d, 19, 21)] : [E(168 - d * 1.2, 302 + d * 1.4, 19, 21), E(344 + d * 1.2, 302 + d * 1.4, 19, 21)];
  return [...part('ears', shapes, { color: P.blush, shade: P.blush_shade, ow: 5, off: [-9, -9] }),
    L('ear-in'), ...inner.map((s) => fill('ear-in', s, P.blush_shade))];
};
const earFar = () => part('ear-far', [E(300, 296, 32, 33)], { color: P.blush_shade, ow: 5 });
// tail-fin: a mint stalk ending in sharp triangles (mirror m=-1 for the side view)
const tailShapes = (up = 0, m = 1) => {
  const X = (x) => (m < 0 ? 512 - x : x);
  const tri = (pts) => poly(pts.map(([x, y]) => [X(x), y]));
  const stalk = smoothPoly([[346, 584], [372, 556], [412, 548], [436, 566], [424, 592], [392, 600], [352, 600]].map(([x, y]) => [X(x), y]), { per: 6 });
  return [stalk, tri([[382, 562], [454, 442 + up], [452, 574]]), tri([[438, 556], [502, 508 + up * .6], [454, 598]])];
};
const tail = (shapes) => part('tail', shapes, { color: P.mint, shade: P.mint_shade, ow: 5, off: [-12, -10] });
const tailFront = (up = 0) => tail(tailShapes(up));
const tailSide = () => tail(tailShapes(0, -1));
const tailRidges = () => [];
const tailBack = () => tail([E(256, 580, 62, 24), poly([[216, 580], [256, 446], [296, 580]]), poly([[196, 586], [174, 520], [230, 560]]), poly([[316, 586], [338, 520], [282, 560]])]);
const plates = (cx = 256) => part('plates', [poly([[cx - 52, 296], [cx - 34, 258], [cx - 16, 296]]), poly([[cx - 18, 290], [cx, 250], [cx + 18, 290]]), poly([[cx + 16, 296], [cx + 34, 258], [cx + 52, 296]])], { color: P.mint, shade: P.mint_shade, ow: 4, off: [-8, -6] });
// head and body in one fluffy mass: head, puffy cheeks, body
const bodyShapes = (wide = 126) => [E(256, 388, wide, 112), E(256 - wide * .9, 436, 32, 36), E(256 + wide * .9, 436, 32, 36), E(256, 506, wide * .86, 96)];
const body = (wide = 126) => part('body', bodyShapes(wide), { color: P.blush, shade: P.blush_shade, ow: 6, off: [-16, -13],
  hi: { shapes: [E(178, 330, 34, 14, -34)], color: P.paper, opacity: .65 } });
const belly = (cx = 256, rx = 62) => [L('belly'), fill('belly', E(cx, 528, rx, 56), P.gold), fill('belly', E(cx - rx * .15, 508, rx * .55, 8, -6), P.paper, { opacity: .7 })];
const feet = (kind = 'flat') => {
  const sh = kind === 'tiptoe' ? [E(210, 588, 24, 24, 0), poly([[290, 566], [340, 556], [348, 574], [318, 590], [300, 586]], true)]
    : kind === 'side' ? [E(232, 588, 38, 17), E(296, 588, 36, 16)] : [E(200, 586, 42, 17), E(312, 586, 42, 17)];
  return part('feet', sh, { color: P.mint, ow: 5 });
};
// toe beans on a paw
const paw = (x, y, rx = 34, ry = 30) => [E(x, y, rx, ry), E(x - rx * .62, y - ry * .62, rx * .34, ry * .34), E(x - rx * .05, y - ry * .88, rx * .34, ry * .34), E(x + rx * .55, y - ry * .66, rx * .34, ry * .34)];
const arms = (spec) => [...part('arms', spec.paws.flatMap(([x, y, r]) => paw(x, y, 34, 30).map((s) => r ? s : s)), { color: P.blush, shade: P.blush_shade, ow: 4, off: [-8, -8] }),
  ...spec.limbs.map((pts) => limb('arms-arm', pts, 34, P.blush, 4))];
// arms: limbs (outlined strokes) on a layer below the paws
const armSet = ({ limbs, paws, elbows = false, extra = [] }) => [
  ...(limbs.length ? [L('arm')] : []), ...limbs.map((pts) => limb('arm', pts, 36, P.blush, 5)),
  ...part('paws', paws.flatMap(([x, y]) => [E(x, y, 36, 31), ...(elbows ? [E(x < 256 ? x - 40 : x + 40, y + 34, 26, 24)] : [])]).concat(extra), { color: P.blush, shade: P.blush_shade, ow: 5, off: [-9, -9] }),
  L('paws-lines'), ...paws.flatMap(([x, y]) => [ink('paws-lines', [[x - 14, y - 4], [x - 12, y + 10]], 3, P.blush_shade), ink('paws-lines', [[x, y - 2], [x, y + 12]], 3, P.blush_shade), ink('paws-lines', [[x + 14, y - 4], [x + 12, y + 10]], 3, P.blush_shade)])];

// ---------- faces ----------
const eye = (x, y, rx = 17, ry = 25, look = [0, 0]) => [fill('face-eyes', E(x, y, rx, ry), P.ink),
  fill('face-eyes', E(x - rx * .38 + look[0] * .4, y - ry * .38 + look[1] * .4, rx * .42, ry * .3), P.paper),
  fill('face-eyes', E(x + rx * .36 + look[0] * .4, y + ry * .42 + look[1] * .4, rx * .17, ry * .12), P.paper)];
const cheeks = (xs, y = FY + 40, big = 1) => [L('face-eyes'), ...xs.map((x) => fill('face-eyes', E(x, y, 24 * big, 14 * big), P.coral, { opacity: .7 }))];
const faceBase = (xs, y, rx, ry, look) => [...xs.flatMap((x) => eye(x, y, rx, ry, look))];
const X = [214, 298];
const faces = {
  front: [...cheeks([164, 348]), ...faceBase(X, FY, 17, 25, [0, 0]), L('face-lines'), brow('face-lines', [196, FY - 40], [232, FY - 44], 5), brow('face-lines', [280, FY - 44], [316, FY - 40], 5)],
  shy: [...cheeks([162, 350], FY + 42, 1.15), ...faceBase([218, 302], FY + 6, 14, 21, [-10, 6]), L('face-lines'),
    brow('face-lines', [200, FY - 24], [236, FY - 38], 5), brow('face-lines', [282, FY - 38], [318, FY - 26], 5)],
  happy: [...cheeks([160, 352], FY + 44), L('face-lines'),
    ink('face-lines', [[192, FY + 10], [214, FY - 14], [236, FY + 10]], 8), ink('face-lines', [[276, FY + 10], [298, FY - 14], [320, FY + 10]], 8),
    brow('face-lines', [194, FY - 44], [234, FY - 52], 5), brow('face-lines', [278, FY - 52], [318, FY - 44], 5),
    fill('face-lines', halfEll(256, FY + 38, 26, 24), P.ink), fill('face-lines', halfEll(256, FY + 56, 15, 8), P.coral)],
  worried: [...cheeks([166, 346], FY + 42, .9), ...faceBase(X, FY + 8, 16, 24, [0, 10]), L('face-lines'),
    brow('face-lines', [190, FY - 16], [234, FY - 46], 6), brow('face-lines', [278, FY - 46], [322, FY - 16], 6),
    ink('face-lines', [[236, FY + 56], [246, FY + 48], [256, FY + 56], [266, FY + 48], [276, FY + 56]], 4)],
  side: [...cheeks([300], FY + 42), ...faceBase([326], FY, 17, 25, [4, 0]), L('face-lines'), brow('face-lines', [304, FY - 38], [338, FY - 36], 5)],
  back: [],
  lift: [...cheeks([162, 350], FY + 44), ...faceBase([218, 302], FY - 6, 16, 25, [0, -12]), L('face-lines'),
    brow('face-lines', [198, FY - 40], [236, FY - 42], 5), brow('face-lines', [282, FY - 42], [320, FY - 40], 5),
    ink('face-lines', [[236, FY + 38], [256, FY + 50], [276, FY + 38]], 5)],
  tiptoe: [...cheeks([164, 348], FY + 42, 1.1), ...faceBase([218, 302], FY + 2, 19, 27, [-6, 14]), L('face-lines'),
    brow('face-lines', [196, FY - 38], [234, FY - 50], 5), brow('face-lines', [280, FY - 50], [318, FY - 38], 5)],
};

// ---------- scenes ----------
const sweat = (x, y) => [L('fx'), fill('fx', drop(x, y, 18), P.sea), fill('fx', drop(x, y, 18), P.sea), ink('fx', [[x - 6, y + 2], [x - 6, y + 10]], 3, P.paper)];
const sweatDrop = (x, y) => part('sweat', [drop(x, y, 20)], { color: P.sea, shade: P.sea_shade, ow: 4, off: [-5, -5] });
const sparkle = (layer, cx, cy, r) => { const k = r * .3; const pts = [[cx, cy - r], [cx + k, cy - k], [cx + r, cy], [cx + k, cy + k], [cx, cy + r], [cx - k, cy + k], [cx - r, cy], [cx - k, cy - k]];
  return [fill(layer, poly(pts), P.gold), stroke(layer, [...pts, pts[0]], P.ink, 3)]; };

// front: paws raised before the face (the hook), eyes peeking above
scene('front.scene.json', 'pom-front', [...ears(), ...tailFront(), ...tailRidges([[[396, 560], [418, 524], [438, 494]], [[420, 574], [440, 540], [452, 512]]]), ...plates(), ...feet(), ...body(), ...belly(),
  ...faces.front, ...armSet({ limbs: [], elbows: true, paws: [[206, 458], [306, 458]] })]);

// side: faces right, one ear and a far ear, paw up at the muzzle, tail-fin trails behind (left)
scene('side.scene.json', 'pom-side', [...earFar(), ...ears(0, 256, true), ...tailSide(), ...tailRidges([[[132, 560], [100, 524], [78, 494]], [[108, 574], [84, 540], [72, 512]]]), ...plates(262), ...feet('side'),
  ...part('body', [E(262, 388, 112, 112), E(366, 428, 34, 34), E(256, 456, 108, 58), E(252, 506, 110, 96)], { color: P.blush, shade: P.blush_shade, ow: 6, off: [-16, -13], hi: { shapes: [E(206, 330, 30, 13, -30)], color: P.paper, opacity: .65 } }),
  ...belly(302, 38), ...faces.side,
  ...armSet({ limbs: [], extra: [E(296, 484, 34, 26, -10)], paws: [[336, 462]] })]);

// back: tail-fin rising up the back, elbows, ears, no face
scene('back.scene.json', 'pom-back', [...ears(), ...part('elbows', [E(130, 492, 24, 26), E(382, 492, 24, 26)], { color: P.blush, shade: P.blush_shade, ow: 4, off: [-6, -6] }), ...plates(), ...feet(), ...body(),
  L('fluff'), fill('fluff', E(196, 340, 22, 10, -20), P.blush_shade), fill('fluff', E(318, 352, 18, 9, 25), P.blush_shade), fill('fluff', E(214, 420, 16, 8, 10), P.blush_shade), fill('fluff', E(300, 430, 20, 9, -15), P.blush_shade),
  ...tailBack(), ...tailRidges([[[236, 580], [246, 540], [256, 500]], [[276, 580], [266, 540], [256, 500]]])]);

// expressions
scene('expr-shy.scene.json', 'pom-shy', [...ears(6), ...tailFront(-18), ...plates(), ...feet(), ...body(), ...belly(),
  ...faces.shy, ...armSet({ limbs: [], elbows: true, paws: [[214, 424], [298, 424]] })].flat());
{ const st = [...ears(), ...tailFront(14), ...tailRidges([[[396, 560], [420, 520], [442, 486]], [[420, 574], [442, 536], [458, 508]]]), ...plates(), ...feet(), ...body(), ...belly(), ...faces.happy,
    ...armSet({ limbs: [[[150, 470], [96, 430], [76, 360]], [[362, 470], [416, 430], [436, 360]]], paws: [[74, 346], [438, 346]] })];
  const bounce = layerNames(st).filter((n) => !/^feet/.test(n));
  st.push(shiftLayers(bounce, -16), L('fx'), ...sparkle('fx', 54, 250, 24), ...sparkle('fx', 462, 240, 20), ...sparkle('fx', 100, 168, 13));
  scene('expr-happy.scene.json', 'pom-happy', st); }
{ const st = [...ears(26), ...tailFront(-30), ...plates(), ...feet(), ...body(), ...belly(), ...faces.worried,
    ...armSet({ limbs: [], paws: [[240, 474], [272, 474]] }), ...sweatDrop(374, 340)];
  const sq = layerNames(st).filter((n) => !/^feet/.test(n));
  st.splice(st.findIndex((s) => s.tool === 'add_layer' && s.name === 'sweat'), 0, lean(sq.filter((n) => !/^sweat/.test(n)), -6, [256, 590], { dy: 6 }));
  scene('expr-worried.scene.json', 'pom-worried', st); }

// pose lift: both paws under a small blue boat held above her head
const boat = (cx, cy, k = 1) => [
  ...part('boat', [smoothPoly([[cx - 100 * k, cy - 14 * k], [cx + 100 * k, cy - 14 * k], [cx + 94 * k, cy + 6 * k], [cx + 64 * k, cy + 44 * k], [cx - 64 * k, cy + 44 * k], [cx - 94 * k, cy + 6 * k]], { per: 5 })], { color: P.sea_shade, shade: P.storm_shade, ow: 5, off: [-10, -8] }),
  L('boat-trim'), fill('boat-trim', poly([[cx - 96 * k, cy - 8 * k], [cx + 96 * k, cy - 8 * k], [cx + 90 * k, cy + 4 * k], [cx - 90 * k, cy + 4 * k]]), P.coral),
  fill('boat-trim', poly([[cx - 6 * k, cy - 18 * k], [cx - 6 * k, cy - 96 * k], [cx + 66 * k, cy - 18 * k]]), P.gold),
  ink('boat-trim', [[cx - 6 * k, cy - 18 * k], [cx - 6 * k, cy - 96 * k], [cx + 66 * k, cy - 18 * k], [cx - 6 * k, cy - 18 * k]], 4, P.ink, { smooth: false }),
  ink('boat-trim', [[cx - 6 * k, cy - 14 * k], [cx - 6 * k, cy - 100 * k]], 5, P.ink, { smooth: false })];
{ const st = [...ears(), ...tailFront(0), ...tailRidges([[[396, 560], [418, 524], [438, 494]], [[420, 574], [440, 540], [452, 512]]]), ...plates(), ...feet('side'), ...body(), ...belly(), ...faces.lift,
    ...armSet({ limbs: [[[148, 480], [88, 400], [112, 262]], [[364, 480], [424, 400], [400, 262]]], paws: [[130, 226], [382, 226]] }), ...boat(256, 206, 1.05)];
  scene('pose-lift.scene.json', 'pom-lift', st); }

// pose tiptoe: up on her toes, one foot lifted, paws pressed to her mouth, eyes down on tiny Pip
{ const st = [...ears(4), ...tailFront(10), ...tailRidges([[[396, 548], [418, 512], [438, 482]], [[420, 562], [440, 528], [452, 500]]]), ...plates(), ...feet('tiptoe'), ...body(), ...belly(), ...faces.tiptoe,
    ...armSet({ limbs: [], elbows: true, paws: [[212, 436], [300, 436]] }),
    L('fx'), ...[[[150, 596], [120, 604]], [[148, 580], [112, 582]]].map((pts) => ink('fx', pts, 4, P.sand_shade, { smooth: false }))];
  const up = layerNames(st).filter((n) => !/^(feet|fx)/.test(n));
  st.splice(st.findIndex((s) => s.tool === 'add_layer' && s.name === 'fx'), 0, shiftLayers(up, -26), lean(up, -5, [256, 590]));
  scene('pose-tiptoe.scene.json', 'pom-tiptoe', st); }
console.log('pom ok');
