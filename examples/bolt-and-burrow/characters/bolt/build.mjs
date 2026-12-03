// Bolt: square repair robot. Regenerates every *.scene.json here. Run: node build.mjs, then forge build.
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { K, C, E, PL, fill, erase, stroke, ink, tap, L, names, scene, part, dot, halfEll, cutEll, shiftPts } from '../../lib.mjs';
const HERE = dirname(fileURLToPath(import.meta.url));
const { rrect, star, motionLines, lean } = K;
const mir = (x) => 512 - x;

// ---------- pieces ----------
// head group origin = front pose; hx/hy move it (kneel, bounce)
function antenna(kind, hx, hy, lit = true) {
  const pts = {
    up: [[246, 372], [246, 340], [264, 320], [286, 322]], droop: [[246, 372], [246, 344], [226, 324], [204, 332]],
    back: [[246, 372], [236, 346], [214, 328], [190, 332]], side: [[240, 372], [236, 340], [258, 322], [280, 324]],
    back_view: [[266, 372], [266, 340], [248, 320], [226, 322]],
  }[kind];
  const p = shiftPts(pts, hx, hy), end = p[p.length - 1];
  const bx = end[0] + (kind === 'back' ? -8 : kind === 'back_view' ? -10 : kind === 'droop' ? -10 : 10), by = end[1] + (kind === 'droop' ? 6 : 0);
  return [
    ...(lit ? [L('glow', { opacity: 0.5 }), fill('glow', E(bx, by, 38, 38), C.gold)] : []),
    L('antenna'), stroke('antenna', p.map(([x, y]) => [x, y, 1]), C.steel_shade, 12, { brush: 'ink', taper: 0, outline: C.ink, outlineWidth: 4, join: true, smooth: true }),
    ...part('bulb', [E(bx, by, 22, 22)], lit ? C.lantern : C.lantern_shade, lit ? C.lantern_shade : C.night_shade, { ow: 5, off: [-8, -8] }),
  ];
}
const treads = (kind = 'std') => part('treads', {
  std: [K.rrect(168, 566, 70, 34, 14), K.rrect(274, 566, 70, 34, 14)], wide: [K.rrect(146, 568, 72, 32, 14), K.rrect(296, 568, 72, 32, 14)],
  stride: [K.rrect(160, 560, 70, 32, 14, -6), K.rrect(280, 568, 72, 32, 14, 3)], side: [K.rrect(186, 566, 140, 34, 14)],
  kneel: [K.rrect(116, 568, 130, 32, 14), K.rrect(290, 546, 74, 54, 20)],
}[kind], C.steel_shade, null, { ow: 5 });
const torso = (ty = 0, th = 72, x = 184, w = 144) => [
  ...part('torso', [K.rrect(x, 512 + ty, w, th, 24)], C.steel, C.steel_shade, { off: [-14, -10] }),
  L('detail'), ...dot('detail', x + w / 2, 512 + ty + th / 2 + 4, 11, C.lantern, 3), fill('detail', E(x + w / 2 - 3, 512 + ty + th / 2, 3, 3), C.gold),
  ...[x + 18, x + w - 18].map((cx) => fill('detail', E(cx, 512 + ty + 16, 4, 4), C.steel_shade)),
];
const ears = (hx, hy, side = false) => part('ears', side ? [E(206 + hx, 454 + hy, 24, 24)] : [E(132 + hx, 452 + hy, 16, 30), E(380 + hx, 452 + hy, 16, 30)], C.steel_shade, null, { ow: 5 });
const head = (hx, hy, view = 'front') => {
  const hd = view === 'side' ? [K.rrect(164 + hx, 366 + hy, 184, 170, 44)] : [K.rrect(140 + hx, 366 + hy, 232, 170, 44)];
  const hi = view === 'side' ? [E(196 + hx, 398 + hy, 22, 10, -30)] : [E(184 + hx, 398 + hy, 30, 12, -22)];
  return [...part('head', hd, C.steel, C.steel_shade, { off: [-16, -14], ow: 6, hi: { shapes: hi, color: C.paper } }),
    ...(view === 'back' ? [] : [L('face-eyes'), ...(view === 'side' ? [[232, 388, 112, 126, 36, 4], [236, 392, 104, 118, 32, 0]] : [[162, 388, 188, 126, 38, 4], [166, 392, 180, 118, 34, 0]]).map(([x, y, w, h, r, ring]) => fill('face-eyes', K.rrect(x + hx, y + hy, w, h, r), ring ? C.ink : C.night_shade))])];
};
const backDetail = (hx, hy) => [L('back'), fill('back', K.rrect(176 + hx, 396 + hy, 160, 112, 30), C.steel_shade),
  ...[418, 436, 454, 472].map((y) => stroke('back', [[200 + hx, y + hy], [250 + hx, y + hy]], C.night_shade, 6, { smooth: false })),
  ...dot('back', 292 + hx, 452 + hy, 22, C.gold, 4), fill('back', K.rrect(286 + hx, 430 + hy, 12, 44, 5), C.ink), fill('back', E(292 + hx, 452 + hy, 7, 7), C.lantern)];
// arms: pts from shoulder to wrist; hand at the last point
const arm = (layer, pts) => stroke(layer, pts.map(([x, y]) => [x, y, 1]), C.steel, 24, { brush: 'ink', taper: 0, outline: C.ink, outlineWidth: 5, join: true, smooth: true });
function limbs({ rArm, lArm, lamp, blaze = false, T = (x) => x, spark = 1 }) {
  const tp = (pts) => pts.map(([x, y]) => [T(x), y]);
  const st = [L('arms'), arm('arms', tp(rArm)), ...(lArm ? [arm('arms', tp(lArm))] : [])];
  const hands = [E(T(rArm[rArm.length - 1][0]), rArm[rArm.length - 1][1] + 4, 17, 17), ...(lArm ? [E(T(lArm[lArm.length - 1][0]), lArm[lArm.length - 1][1] + 4, 17, 17)] : [])];
  const [lx, ly] = [T(lamp[0]), lamp[1]];
  st.push(...part('hands', [...hands, K.rrect(lx - 16, ly - 42, 32, 14, 6)], C.steel_shade, null, { ow: 4 }));
  if (blaze) st.push(L('lamp-glow', { opacity: 0.4 }), fill('lamp-glow', E(lx, ly, 52, 52), C.gold));
  st.push(...part('lamp', [K.rrect(lx - 24, ly - 28, 48, 56, 22)], C.lantern, C.lantern_shade, { ow: 4, off: [-9, -9] }),
    L('spark'), fill('spark', E(lx, ly + 2, 14 * spark, 18 * spark), C.gold), fill('spark', E(lx - 5, ly - 5, 4, 5), C.paper));
  return st;
}
// ---------- faces (head-local coordinates, shifted by hx,hy) ----------
const eye = (x, y, rx, ry, hx, hy, glint = true) => [fill('face-eyes', E(x + hx, y + hy, rx, ry), C.gold), ...(glint ? [fill('face-eyes', E(x + hx - rx * 0.3, y + hy - ry * 0.35, rx * 0.3, ry * 0.28), C.paper)] : [])];
const FL = (pts, size, hx, hy, extra = {}) => ink('face-lines', shiftPts(pts, hx, hy), size, C.gold, extra);
const FACES = {
  neutral: (hx, hy) => [...eye(218, 440, 16, 20, hx, hy), ...eye(294, 440, 16, 20, hx, hy), L('face-lines'), FL([[236, 486], [256, 490], [276, 486]], 6, hx, hy)],
  happy: (hx, hy) => [L('face-lines'), fill('face-lines', E(184 + hx, 478 + hy, 14, 8), C.lantern), fill('face-lines', E(328 + hx, 478 + hy, 14, 8), C.lantern),
    FL([[196, 452], [218, 424], [240, 452]], 9, hx, hy), FL([[272, 452], [294, 424], [316, 452]], 9, hx, hy), fill('face-lines', halfEll(256 + hx, 466 + hy, 26, 24), C.gold), fill('face-lines', halfEll(256 + hx, 480 + hy, 14, 9), C.lantern)],
  worried: (hx, hy) => [...eye(220, 456, 14, 22, hx, hy), ...eye(292, 456, 14, 22, hx, hy), L('face-lines'),
    tap('face-lines', [194 + hx, 422 + hy], [240 + hx, 404 + hy], 7, C.gold), tap('face-lines', [272 + hx, 404 + hy], [318 + hx, 422 + hy], 7, C.gold),
    FL([[232, 494], [244, 487], [256, 494], [268, 487], [280, 494]], 5, hx, hy)],
  determined: (hx, hy) => [fill('face-eyes', cutEll(218 + hx, 442 + hy, 19, 22, (x) => 426 + hy + (x - 200 - hx) * 0.32), C.gold), fill('face-eyes', cutEll(294 + hx, 442 + hy, 19, 22, (x) => 426 + hy + (312 + hx - x) * 0.32), C.gold),
    L('face-lines'), tap('face-lines', [188 + hx, 408 + hy], [244 + hx, 432 + hy], 9, C.gold), tap('face-lines', [268 + hx, 432 + hy], [324 + hx, 408 + hy], 9, C.gold), FL([[238, 488], [270, 488], [282, 494]], 6, hx, hy)],
  handoff: (hx, hy) => [...eye(234, 448, 15, 19, hx, hy), ...eye(312, 448, 15, 19, hx, hy), L('face-lines'), fill('face-lines', E(190 + hx, 480 + hy, 13, 8), C.lantern), fill('face-lines', E(334 + hx, 480 + hy, 13, 8), C.lantern),
    FL([[246, 484], [268, 492], [292, 482]], 6, hx, hy), tap('face-lines', [214 + hx, 420 + hy], [250 + hx, 418 + hy], 6, C.gold), tap('face-lines', [292 + hx, 418 + hy], [330 + hx, 420 + hy], 6, C.gold)],
  relight: (hx, hy) => [...eye(228, 424, 16, 21, hx, hy), ...eye(304, 424, 16, 21, hx, hy), L('face-lines'), fill('face-lines', E(268 + hx, 480 + hy, 9, 12), C.gold)],
  side: (hx, hy) => [...eye(298, 440, 16, 20, hx, hy), L('face-lines'), FL([[286, 486], [304, 490], [322, 486]], 6, hx, hy)],
};
// ---------- assembly ----------
const std = { rArm: [[322, 542], [366, 556], [396, 568]], lArm: [[190, 542], [152, 566], [124, 582]], lamp: [402, 538] };
function build(o) {
  const { view = 'front', hx = 0, hy = 0, ty = 0, th = 72, tread = 'std', ant = 'up', lit = true, face, limb = std, blaze = false, spark = 1 } = o;
  const side = view === 'side', back = view === 'back';
  let st = [...treads(side ? 'side' : tread)];
  st.push(...antenna(back ? 'back_view' : side ? 'side' : ant, hx, hy, lit));
  if (!side) st.push(...ears(hx, hy));
  st.push(...torso(ty, th, side ? 204 : 184, side ? 104 : 144));
  st.push(...head(hx, hy, view));
  if (side) st.push(...ears(hx, hy, true));
  if (back) st.push(...backDetail(hx, hy));
  st.push(...limbs({ ...limb, blaze, spark, T: back ? mir : (x) => x }));
  if (!back) st.push(...FACES[face](hx, hy));
  return st;
}
const lean_ = (st, deg, dy = 0) => lean(names(st).filter((n) => !n.startsWith('treads')), deg, [256, 590], dy ? { dy } : {});
const sc = (file, png, st) => scene(HERE, file, 'bolt-' + png, st);

sc('front.scene.json', 'front', build({ face: 'neutral' }));
sc('side.scene.json', 'side', build({ view: 'side', face: 'side', limb: { rArm: [[256, 542], [296, 558], [332, 568]], lamp: [338, 538] } }));
sc('back.scene.json', 'back', build({ view: 'back', limb: std }));

// expressions: one body cue each
{ const st = build({ face: 'neutral', limb: { rArm: [[322, 542], [376, 540], [398, 510]], lArm: [[190, 542], [140, 520], [118, 472]], lamp: [404, 474] } }); sc('expr-neutral.scene.json', 'neutral', st); }
{ const l = { rArm: [[322, 542], [392, 500], [420, 436]], lArm: [[190, 542], [120, 500], [96, 440]], lamp: [426, 394] };
  const st = build({ face: 'happy', hy: -14, ty: -14, tread: 'wide', limb: l }); st.push(L('fx'), ...star('fx', 70, 340, 26, C.gold), ...star('fx', 448, 250, 22, C.gold), ...star('fx', 84, 250, 13, C.gold));
  sc('expr-happy.scene.json', 'happy', st); }
{ const l = { rArm: [[322, 544], [340, 560], [350, 566]], lArm: [[190, 544], [216, 560], [236, 566]], lamp: [352, 534] };
  const st = build({ face: 'worried', ant: 'droop', lit: false, limb: l, spark: 0.7 });
  st.push(lean_(st, -6), L('fx'), ...K.speechBubble ? [] : [], fill('fx', K.teardrop(412, 400, 20, 0), C.steel), ...ink('fx', [[404, 408], [404, 408]], 1, C.ink) ? [] : []);
  sc('expr-worried.scene.json', 'worried', st); }
{ const l = { rArm: [[322, 540], [380, 524], [408, 490]], lArm: [[190, 542], [140, 556], [104, 590]], lamp: [412, 452] };
  const st = build({ face: 'determined', ant: 'back', tread: 'stride', limb: l });
  st.push(lean_(st, 8, -4), L('fx'), ...motionLines('fx', [[96, 440, 40], [76, 484, 54], [100, 528, 36]], { size: 5, color: C.ink }));
  sc('expr-determined.scene.json', 'determined', st); }
// poses
{ const l = { rArm: [[326, 540], [392, 492], [412, 416]], lArm: [[190, 542], [152, 566], [124, 582]], lamp: [416, 372] };
  const st = build({ face: 'relight', limb: l, blaze: true });
  st.push(lean_(st, -5), L('fx'), ...star('fx', 340, 300, 22, C.gold), ...star('fx', 474, 330, 16, C.gold), ...star('fx', 430, 290, 12, C.gold));
  sc('pose-relight.scene.json', 'relight', st); }
{ const l = { rArm: [[330, 566], [384, 570], [434, 556]], lArm: [[192, 568], [168, 586], [146, 590]], lamp: [446, 516] };
  const st = build({ face: 'handoff', hy: 30, ty: 28, th: 46, tread: 'kneel', limb: l, blaze: true });
  st.push(lean_(st, 6), L('fx'), ...star('fx', 452, 440, 18, C.gold), ...star('fx', 486, 480, 11, C.gold));
  sc('pose-handoff.scene.json', 'handoff', st); }
console.log('bolt scenes written');
