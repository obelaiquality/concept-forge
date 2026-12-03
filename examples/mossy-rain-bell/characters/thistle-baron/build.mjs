// Regenerates the Thistle Baron's parts and scenes. Run: node build.mjs   (then forge build)
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { P, Scene, part, ellipse as E, poly, rrect as RR, fill, stroke, addLayer, groundShadow } from '../../../../scripts/lib/kit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ink = (layer, pts, size = 4, color = P.ink, extra = {}) => stroke(layer, pts, color, size, { brush: 'ink', taper: 0, ...extra });

// spiky thistle crown ring: 36 points alternating outer and inner
const mkSpikes = (cx = 256, kx = 1) => { const sp = [];
  for (let i = 0; i < 36; i++) {
    const a = Math.PI * 2 * i / 36 - Math.PI / 2, outer = i % 2 === 0;
    sp.push([cx + Math.cos(a) * (outer ? 118 : 84) * kx, 296 + Math.sin(a) * (outer ? 86 : 60)]);
  }
  return sp; };
const spikes = mkSpikes();
const tagPos = [[226, 436, -16], [292, 452, 14], [196, 506, 8], [318, 516, -12], [256, 486, -4]];
const tags = tagPos.map(([x, y, r]) => RR(x - 15, y - 11, 30, 22, 4, r));
const B = 'bf-bits';
// stance: feet planted wide apart, big boots, short coat so the legs show
const boot = (cx, dir) => poly([[cx - dir * 34, 596], [cx - dir * 34, 596], [cx - dir * 30, 566], [cx + dir * 4, 556], [cx + dir * 40, 574], [cx + dir * 58, 590], [cx + dir * 58, 598], [cx + dir * 58, 598]], true);
const leg = (x0, x1) => poly([[x0 - 12, 520], [x0 + 12, 520], [x1 + 13, 572], [x1 - 13, 572]]);
const arm = (pts, w = 24) => ink('bf-arms', pts.map(([x, y]) => [x, y, 1]), w, P.thistle_shade, { outline: P.ink, outlineWidth: 4, join: true, smooth: true });
const jarAt = (jx, jy) => [
  ...part('bf-jar', [E(jx, jy + 32, 36, 42), RR(jx - 18, jy - 20, 36, 22, 5)], { color: P.sky, shade: P.sky_shade, off: [-8, -8], ow: 5 })];
const jarBits = (jx, jy) => [
  fill(B, RR(jx - 21, jy - 23, 42, 28, 6), P.ink), fill(B, RR(jx - 18, jy - 20, 36, 22, 5), P.gold),
  fill(B, E(jx + 10, jy + 48, 20, 12), P.white), fill(B, E(jx - 10, jy + 52, 16, 11), P.white), fill(B, E(jx + 2, jy + 36, 15, 12), P.white),
  ink(B, [[jx - 12, jy + 66, .8], [jx + 14, jy + 66, .8]], 3, P.sky_shade)];
const chain = (x0, y0, x1, y1) => ink(B, [[x0, y0, 1], [(x0 + x1) / 2 + 10, (y0 + y1) / 2 + 14, 1], [x1, y1, 1]], 5, P.gold, { outline: P.ink, outlineWidth: 2.5 });
// pose = { lArm, rArm, lHand, rHand, jar:[x,y], chain:[x0,y0], fx(): steps }
const POSES = {
  stand: { lArm: [[214, 396], [150, 444], [190, 490]], lHand: [196, 490], rArm: [[300, 396], [368, 436], [392, 480]], rHand: [396, 484], jar: [444, 508], chainFrom: [404, 490] },
  smug: { lArm: [[214, 396], [150, 444], [190, 490]], lHand: [196, 490], rArm: [[300, 396], [372, 380], [404, 330]], rHand: [408, 322], jar: [446, 372], chainFrom: [410, 336] },
  furious: { lArm: [[214, 396], [150, 380], [132, 322]], lHand: [130, 312], rArm: [[300, 396], [364, 380], [384, 322]], rHand: [386, 312], jar: [446, 500], chainFrom: [330, 470] },
  shocked: { lArm: [[214, 396], [150, 360], [112, 326]], lHand: [108, 316], rArm: [[300, 396], [366, 360], [402, 326]], rHand: [406, 316], jar: [450, 520], chainFrom: [330, 470] },
};
function bodySteps(pose, view = 'front') {
  if (view === 'side') return sideSteps();
  if (view === 'back') return backSteps();
  const p = POSES[pose];
  return [
    ...part('bf-legs', [leg(222, 190), leg(290, 322), boot(190, -1), boot(322, 1)], { color: P.terracotta, shade: P.ink, off: [-8, -6], ow: 5 }),
    ...part('bf-coat', [poly([[212, 386], [256, 374], [300, 386], [396, 524], [396, 524], [256, 540], [116, 524], [116, 524]], true)], { color: P.thistle, shade: P.thistle_shade, off: [-18, -14], ow: 6 }),
    ...jarAt(...p.jar),
    addLayer('bf-arms'), arm(p.lArm), arm(p.rArm),
    ...part('bf-hands', [E(...p.lHand, 17, 17), E(...p.rHand, 17, 17)], { color: P.paper, ow: 4 }),
    ...part('bf-tags', tags, { color: P.gold, ow: 3 }),
    ...part('bf-hair', [poly(spikes)], { color: P.thistle, shade: P.thistle_shade, off: [-10, -8], ow: 5 }),
    ...part('bf-face', [E(256, 324, 76, 64), poly([[242, 320], [270, 320], [282, 350], [256, 364], [230, 350]], true)], { color: P.sand, shade: P.sand_shade, off: [-9, -9], ow: 5 }),
    ...part('bf-stache', [poly([[256, 358], [234, 352], [210, 358], [194, 342], [192, 366], [220, 374], [256, 366]], true), poly([[256, 358], [278, 352], [302, 358], [318, 342], [320, 366], [292, 374], [256, 366]], true)], { color: P.thistle, ow: 4 }),
    ...part('bf-hat', [RR(212, 180, 88, 90, 10), E(256, 270, 68, 12)], { color: P.thistle_shade, shade: P.ink, off: [-14, -8], ow: 6 }),
    addLayer(B),
    fill(B, RR(214, 236, 84, 20, 2), P.terracotta),
    ink(B, [[214, 236, 1], [298, 236, 1]], 3), ink(B, [[214, 256, 1], [298, 256, 1]], 3),
    fill(B, RR(242, 232, 28, 28, 4), P.gold), fill(B, RR(249, 240, 14, 12, 2), P.terracotta),
    chain(...p.chainFrom, p.jar[0], p.jar[1] - 14), ...jarBits(...p.jar),
    ...tagPos.flatMap(([x, y]) => [fill(B, E(x - 6, y - 1, 2.5, 2.5), P.ink), ink(B, [[x + 1, y - 3, 1], [x + 8, y - 3, 1]], 2), ink(B, [[x + 1, y + 3, 1], [x + 8, y + 3, 1]], 2)]),
  ];
}
// ---- side view (faces right): narrow coat, boots point right, one arm forward with the jar, profile face ----
function sideSteps() {
  const jx = 408, jy = 506;
  const sBoot = (cx) => poly([[cx - 30, 596], [cx - 30, 596], [cx - 26, 566], [cx + 6, 556], [cx + 40, 574], [cx + 60, 590], [cx + 60, 598], [cx + 60, 598]], true);
  const sLeg = (x0, x1) => poly([[x0 - 12, 520], [x0 + 12, 520], [x1 + 13, 572], [x1 - 13, 572]]);
  const sTags = [[300, 440, 10], [286, 490, -8]].map(([x, y, r]) => RR(x - 13, y - 10, 26, 20, 4, r));
  return [
    ...part('bf-legs', [sLeg(240, 230), sLeg(276, 282), sBoot(230), sBoot(282)], { color: P.terracotta, shade: P.ink, off: [-8, -6], ow: 5 }),
    ...part('bf-coat', [poly([[226, 386], [262, 374], [298, 386], [352, 524], [352, 524], [262, 540], [170, 524], [170, 524]], true)], { color: P.thistle, shade: P.thistle_shade, off: [-18, -14], ow: 6 }),
    ...jarAt(jx, jy),
    addLayer('bf-arms'), arm([[268, 400], [322, 436], [372, 470]]),
    ...part('bf-hands', [E(378, 476, 17, 17)], { color: P.paper, ow: 4 }),
    ...part('bf-tags', sTags, { color: P.gold, ow: 3 }),
    ...part('bf-hair', [poly(mkSpikes(250, 0.78))], { color: P.thistle, shade: P.thistle_shade, off: [-10, -8], ow: 5 }),
    ...part('bf-face', [E(264, 324, 58, 64), poly([[300, 318], [338, 346], [334, 356], [298, 354]], true)], { color: P.sand, shade: P.sand_shade, off: [-9, -9], ow: 5 }),
    ...part('bf-stache', [poly([[304, 358], [278, 356], [260, 364], [278, 370], [306, 368], [322, 362]], true)], { color: P.thistle, ow: 4 }),
    ...part('bf-hat', [RR(214, 180, 84, 90, 10), E(256, 270, 62, 12)], { color: P.thistle_shade, shade: P.ink, off: [-14, -8], ow: 6 }),
    addLayer(B),
    fill(B, RR(216, 236, 80, 20, 2), P.terracotta),
    ink(B, [[216, 236, 1], [296, 236, 1]], 3), ink(B, [[216, 256, 1], [296, 256, 1]], 3),
    fill(B, RR(246, 232, 26, 28, 4), P.gold), fill(B, RR(252, 240, 14, 12, 2), P.terracotta),
    chain(382, 486, jx, jy - 14), ...jarBits(jx, jy),
    ...sTags.length ? [[300, 440], [286, 490]].flatMap(([x, y]) => [fill(B, E(x - 5, y - 1, 2.5, 2.5), P.ink), ink(B, [[x + 1, y - 3, 1], [x + 7, y - 3, 1]], 2), ink(B, [[x + 1, y + 3, 1], [x + 7, y + 3, 1]], 2)]) : [],
    addLayer(F),
    ...eyeBase(292, 322, 18, 17, null, [4, 2, 7], true), ink(F, [[268, 294, .5], [292, 288, 1], [318, 292, .5]], 7, P.thistle_shade, { outline: P.ink, outlineWidth: 2 }),
    ink(F, [[286, 382, .8], [302, 384, 1], [316, 378, .8]], 4),
  ];
}
// ---- back view: crown from behind, hat, plain coat with a centre seam, jar chain swinging at the side ----
function backSteps() {
  const p = POSES.stand;
  return [
    ...part('bf-legs', [leg(222, 190), leg(290, 322), boot(190, -1), boot(322, 1)], { color: P.terracotta, shade: P.ink, off: [-8, -6], ow: 5 }),
    ...part('bf-coat', [poly([[212, 386], [256, 374], [300, 386], [396, 524], [396, 524], [256, 540], [116, 524], [116, 524]], true)], { color: P.thistle, shade: P.thistle_shade, off: [-18, -14], ow: 6 }),
    ...jarAt(...p.jar),
    addLayer('bf-arms'), arm(p.lArm), arm(p.rArm),
    ...part('bf-hands', [E(...p.lHand, 17, 17), E(...p.rHand, 17, 17)], { color: P.paper, ow: 4 }),
    ...part('bf-hair', [poly(spikes)], { color: P.thistle, shade: P.thistle_shade, off: [-10, -8], ow: 5 }),
    ...part('bf-face', [E(256, 326, 70, 58)], { color: P.thistle, shade: P.thistle_shade, off: [-12, -10], ow: 5 }),
    ...part('bf-hat', [RR(212, 180, 88, 90, 10), E(256, 270, 68, 12)], { color: P.thistle_shade, shade: P.ink, off: [-14, -8], ow: 6 }),
    addLayer(B),
    fill(B, RR(214, 236, 84, 20, 2), P.terracotta),
    ink(B, [[214, 236, 1], [298, 236, 1]], 3), ink(B, [[214, 256, 1], [298, 256, 1]], 3),
    fill(B, RR(242, 232, 28, 28, 4), P.gold), fill(B, RR(249, 240, 14, 12, 2), P.terracotta),
    ink(B, [[256, 392, 1], [256, 536, 1]], 3), ink(B, [[256, 470, 1], [224, 486, 1]], 2.5), ink(B, [[256, 470, 1], [288, 486, 1]], 2.5),
    fill(B, E(240, 430, 5, 5), P.gold), fill(B, E(272, 430, 5, 5), P.gold),
    chain(...p.chainFrom, p.jar[0], p.jar[1] - 14), ...jarBits(...p.jar),
    ink(B, [[230, 320, .7], [256, 330, 1], [282, 320, .7]], 3, P.thistle),
  ];
}
const BASE = ['bf-coat-ink', 'bf-coat', 'bf-coat-shade', 'bf-arms', 'bf-hands-ink', 'bf-hands', 'bf-tags-ink', 'bf-tags', 'bf-hair-ink', 'bf-hair', 'bf-hair-shade', 'bf-face-ink', 'bf-face', 'bf-face-shade', 'bf-stache-ink', 'bf-stache', 'bf-hat-ink', 'bf-hat', 'bf-hat-shade', 'bf-bits', 'bf-lines', 'bf-jar-ink', 'bf-jar', 'bf-jar-shade'];
const leanB = (deg) => ({ tool: 'transform_layer', updates: BASE.map((layer) => ({ layer, rotate: deg, anchor: [256, 590] })) });

// ---- faces ----
const F = 'bf-lines';
const eyeBase = (sx, y, rx, ry, lid, pup = [0, 2, 7], mono = false) => {
  const s = [];
  if (mono) s.push(fill(F, E(sx, y, rx + 8, ry + 8), P.ink), fill(F, E(sx, y, rx + 5, ry + 5), P.gold));
  else s.push(fill(F, E(sx, y, rx + 3, ry + 3), P.ink));
  s.push(fill(F, E(sx, y, rx, ry), P.white), fill(F, E(sx + pup[0], y + pup[1], pup[2], pup[2] * 1.1), P.ink), fill(F, E(sx + pup[0] - 2.5, y + pup[1] - 3, 2.5, 2.5), P.white));
  if (lid) { // skin-coloured lid cut over the top of the eye, with a lash line
    s.push(fill(F, poly([[sx - rx - 3, y - ry - 4], [sx + rx + 3, y - ry - 4 - lid.t], [sx + rx + 3, y - ry + lid.h + lid.t], [sx - rx - 3, y - ry + lid.h]]), P.sand));
    s.push(ink(F, [[sx - rx - 3, y - ry + lid.h, .9], [sx + rx + 3, y - ry + lid.h + lid.t, .9]], 4));
  }
  return s;
};
const brow = (x1, y1, x2, y2, w = 7) => ink(F, [[x1, y1, .5], [(x1 + x2) / 2, (y1 + y2) / 2 - 2, 1], [x2, y2, .5]], w, P.thistle_shade, { outline: P.ink, outlineWidth: 2 });
const faces = {
  neutral: [addLayer(F), ...eyeBase(222, 322, 19, 17, null, [0, 2, 7]), ...eyeBase(290, 322, 19, 17, null, [0, 2, 7], true),
    brow(198, 292, 246, 292), brow(268, 292, 318, 292), ink(F, [[236, 380, .8], [256, 382, 1], [278, 380, .8]], 4)],
  smug: [addLayer(F), ...eyeBase(222, 322, 19, 17, { h: 17, t: -3 }, [3, 5, 8]), ...eyeBase(290, 322, 19, 17, { h: 17, t: 3 }, [3, 5, 8], true),
    brow(198, 296, 246, 288), brow(268, 282, 318, 292),
    ink(F, [[234, 380, .8], [256, 384, 1], [284, 378, 1], [296, 370, .7]], 4),
    fill(F, E(178, 340, 0.1, 0.1), P.sand)], // a stray 0.1 px dot kept from the pilot so the render stays byte-identical
  furious: [addLayer(F), ...eyeBase(222, 322, 18, 16, { h: 12, t: -9 }, [2, 3, 7]), ...eyeBase(290, 322, 18, 16, { h: 12, t: 9 }, [-2, 3, 7], true),
    brow(198, 284, 244, 304, 9), brow(270, 304, 318, 284, 9),
    fill(F, poly([[226, 366], [256, 362], [286, 366], [282, 384], [256, 388], [230, 384]], true), P.ink),
    ink(F, [[232, 374, 1], [280, 374, 1]], 2, P.white), ink(F, [[244, 364, 1], [244, 386, 1]], 2, P.white), ink(F, [[256, 363, 1], [256, 388, 1]], 2, P.white), ink(F, [[268, 364, 1], [268, 386, 1]], 2, P.white)],
  shocked: [addLayer(F), ...eyeBase(222, 320, 22, 23, null, [0, 0, 4]), ...eyeBase(290, 320, 22, 23, null, [0, 0, 4], true),
    brow(198, 282, 246, 270, 7), brow(268, 270, 318, 282, 7),
    fill(F, E(256, 376, 13, 16), P.ink), fill(F, E(256, 382, 7, 6), P.terracotta)],
};
const parts = (file, steps) => new Scene(0, 0, { name: file }).push(steps).writeSteps(join(HERE, 'parts', file + '.steps.json'));
for (const [k, v] of Object.entries(faces)) parts('face-' + k, v);
const sceneOf = (file, pose, face, png, lean = 0, extra = [], view = 'front') => {
  const st = [...bodySteps(pose, view), ...(face ? [{ use: `parts/face-${face}.steps.json` }] : [])];
  if (lean) st.push(leanB(lean));
  new Scene(512, 640, { name: file, save: `../../out/${png}.png` }).push([...st, ...extra]).writeScene(join(HERE, file));
};
const angry = [addLayer('bf-fx'), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => stroke('bf-fx', [[330 + a * 4, 262 + b * 4], [330 + a * 18, 262 + b * 18]], P.terracotta, 6, { brush: 'ink', taper: 0, smooth: false }))];
const sweat = [addLayer('bf-fx'), ...[[120, 268], [396, 256]].flatMap(([x, y]) => [fill('bf-fx', poly([[x, y - 26], [x, y - 26], [x + 12, y - 4], [x, y + 8], [x - 12, y - 4]], true), P.rain), stroke('bf-fx', [[x, y - 26], [x + 12, y - 4], [x, y + 8], [x - 12, y - 4], [x, y - 26]], P.ink, 3, { smooth: false })]),
  ...[[96, 340], [78, 372], [418, 340], [436, 372]].map(([x, y]) => stroke('bf-fx', [[x, y], [x + (x < 256 ? -14 : 14), y + 10]], P.ink, 4, { smooth: false }))];
sceneOf('front.scene.json', 'stand', 'neutral', 'baron-front');
sceneOf('expr-smug.scene.json', 'smug', 'smug', 'baron-smug', -4);
sceneOf('expr-furious.scene.json', 'furious', 'furious', 'baron-furious', 6, angry);
sceneOf('expr-shocked.scene.json', 'shocked', 'shocked', 'baron-shocked', -8, sweat);
sceneOf('side.scene.json', 'stand', null, 'baron-side', 0, [], 'side');
sceneOf('back.scene.json', 'stand', null, 'baron-back', 0, [], 'back');
