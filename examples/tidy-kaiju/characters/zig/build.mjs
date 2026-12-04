// Zig the Squall Imp: triangle imp, zigzag lightning antenna, puffed rain-cloud cape. Run: node build.mjs, then forge build.
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { P, part, E, poly, smoothPoly, fill, stroke, L, ink, limb, brow, halfEll, cutEll, layerNames, shiftLayers, lean, writeAll, drop, round1 } from '../lib.mjs';
const HERE = dirname(fileURLToPath(import.meta.url));
const { scene } = writeAll(HERE);
const EY = 436; // eye line

// ---------- parts ----------
// rain-cloud cape behind the shoulders; k = puff size, sag = droop in px
const cape = (k = 1, sag = 0) => {
  const c = (x, y, rx, ry) => E(256 + (x - 256) * k, 500 + (y - 500) * k + sag * (y > 520 ? 1 : .4), rx * k, ry * k);
  const shapes = [c(256, 472, 58, 36), c(196, 480, 42, 34), c(316, 480, 42, 34), c(164, 512, 32, 30), c(348, 512, 32, 30), c(176, 552, 28, 22), c(336, 552, 28, 22)];
  return part('cape', shapes, { color: P.sky, shade: P.sky_shade, ow: 5, off: [-14, -12], hi: { shapes: [E(176, 456, 22, 9, -30)], color: P.paper, opacity: .7 } });
};
// raindrops falling off the cape
const rain = (dy = 0) => part('rain', [drop(136, 572 + dy, 15), drop(378, 578 + dy, 13)].map((s) => s), { color: P.sea, shade: P.sea_shade, ow: 3, off: [-4, -4] });
const antenna = (kind = 'normal') => {
  const b = kind === 'frizz' ? [[256, 332], [284, 346], [268, 362], [292, 378], [256, 410], [262, 384], [240, 378], [256, 360], [236, 346]]
    : kind === 'big' ? [[250, 342], [282, 342], [268, 368], [290, 368], [246, 408], [258, 380], [236, 380]]
    : [[252, 350], [280, 350], [266, 372], [284, 372], [248, 404], [258, 380], [238, 380]];
  return [...part('antenna', [poly(b.map(([x, y]) => [x + 2, y]))], { color: P.gold, shade: P.gold_shade, ow: 4, off: [-6, -5] })];
};
const headShape = smoothPoly([[176, 410], [210, 398], [256, 394], [302, 398], [336, 410], [322, 458], [256, 494], [190, 458]], { per: 6 });
const earsShapes = [poly([[196, 424], [118, 392], [164, 458]]), poly([[316, 424], [394, 392], [348, 458]])];
const ears = (spread = 0, down = 0) => part('ears', earsShapes.map((s) => ({ ...s, points: s.points.map(([x, y], i) => [x + (x < 256 ? -spread : spread) * (i === 1 ? 1 : 0), y + down * (i === 1 ? 1 : 0)]) })), { color: P.storm, shade: P.storm_shade, ow: 5, off: [-8, -4] });
const earIn = (spread = 0, down = 0) => [L('ear-in'), fill('ear-in', poly([[188, 428], [140, 406], [166, 448]].map(([x, y], i) => [x + (i === 1 ? -spread * .6 : 0), y + (i === 1 ? down * .6 : 0)])), P.storm_shade), fill('ear-in', poly([[324, 428], [372, 406], [346, 448]].map(([x, y], i) => [x + (i === 1 ? spread * .6 : 0), y + (i === 1 ? down * .6 : 0)])), P.storm_shade)];
const body = () => part('body', [smoothPoly([[240, 478], [240, 478], [272, 478], [272, 478], [350, 590], [338, 598], [174, 598], [162, 590]], { per: 6 })], { color: P.storm, shade: P.storm_shade, ow: 6, off: [-20, -12] });
const head = () => part('head', [headShape], { color: P.storm, shade: P.storm_shade, ow: 6, off: [-16, -12], hi: { shapes: [E(206, 414, 20, 7, -18)], color: P.paper, opacity: .6 } });
// zigzag belt/trim: gold lightning stripe across the robe
const trim = () => [L('trim'), fill('trim', poly([[212, 540], [232, 530], [248, 544], [264, 530], [282, 544], [300, 530], [316, 540], [322, 556], [304, 546], [282, 560], [264, 546], [248, 560], [232, 546], [208, 556]]), P.gold), ink('trim', [[212, 540], [232, 530], [248, 544], [264, 530], [282, 544], [300, 530], [316, 540]], 3, P.gold_shade, { smooth: false })];
const feet = (kind = 'flat') => {
  const l = kind === 'stomp' ? poly([[206, 560], [150, 566], [190, 586], [224, 584]]) : poly([[226, 580], [150, 594], [158, 600], [232, 600]]);
  return part('feet', [l, poly([[286, 580], [362, 594], [354, 600], [280, 600]])], { color: P.gold_shade, ow: 4 });
};
const glove = (x, y, r = 0) => [E(x, y, 14, 14)];
// arms: each a limb (outlined stroke); hands are gold gloves
const arms = (a, b) => [L('arms'), limb('arms', a, 12, P.storm, 4), limb('arms', b, 12, P.storm, 4)];
const hands = (hs) => part('hands', hs.map(([x, y]) => E(x, y, 12, 11)), { color: P.gold, shade: P.gold_shade, ow: 4, off: [-5, -5] });

// ---------- faces ----------
const eyeW = (x, y, rx, ry, pup, look = [0, 0]) => [fill('face', E(x, y, rx, ry), P.paper), fill('face', E(x + look[0], y + look[1], rx * pup, ry * pup * 1.05), P.ink), fill('face', E(x + look[0] - rx * pup * .3, y + look[1] - ry * pup * .35, rx * pup * .28, ry * pup * .26), P.paper)];
const ring = (x, y, rx, ry) => ink('face-lines', [...Array.from({ length: 21 }, (_, i) => { const a = 2 * Math.PI * i / 20; return [round1(x + rx * Math.cos(a)), round1(y + ry * Math.sin(a))]; })], 3, P.ink, { smooth: false });
const cheeks = (y = EY + 34) => [fill('face', E(206, y, 15, 9), P.coral, { opacity: .75 }), fill('face', E(306, y, 15, 9), P.coral, { opacity: .75 })];
const LX = 222, RX = 290;
const faces = {
  front: [L('face'), ...cheeks(), ...eyeW(LX, EY, 20, 21, .55, [0, 4]), ...eyeW(RX, EY, 20, 21, .55, [0, 4]), L('face-lines'), ring(LX, EY, 20, 21), ring(RX, EY, 20, 21),
    brow('face-lines', [198, EY - 30], [244, EY - 24], 6), brow('face-lines', [268, EY - 24], [314, EY - 30], 6),
    ink('face-lines', [[238, EY + 40], [256, EY + 36], [274, EY + 40]], 4)],
  smug: [L('face'), ...cheeks(), ...eyeW(LX, EY + 4, 20, 20, .6, [8, 2]), ...eyeW(RX, EY + 4, 20, 20, .6, [8, 2]),
    fill('face', cutEll(LX, EY + 4, 22, 22, (x) => EY - 4, false), P.storm), fill('face', cutEll(RX, EY + 4, 22, 22, (x) => EY - 4, false), P.storm),
    L('face-lines'), ink('face-lines', [[LX - 22, EY - 4], [LX + 22, EY - 4]], 5, P.ink, { smooth: false }), ink('face-lines', [[RX - 22, EY - 4], [RX + 22, EY - 4]], 5, P.ink, { smooth: false }),
    ring(LX, EY + 4, 20, 20), ring(RX, EY + 4, 20, 20),
    brow('face-lines', [196, EY - 32], [244, EY - 38], 6), brow('face-lines', [268, EY - 26], [316, EY - 26], 6),
    ink('face-lines', [[226, EY + 40], [256, EY + 44], [286, EY + 38], [298, EY + 26]], 4.5), fill('face-lines', poly([[290, EY + 38], [302, EY + 36], [298, EY + 46]]), P.paper)],
  huffy: [L('face'), ...cheeks(EY + 34), ...eyeW(LX, EY + 4, 20, 19, .6, [6, 6]), ...eyeW(RX, EY + 4, 20, 19, .6, [-6, 6]),
    fill('face', cutEll(LX, EY + 4, 22, 21, (x) => EY - 22 + (x - (LX - 22)) * .72, false), P.storm), fill('face', cutEll(RX, EY + 4, 22, 21, (x) => EY - 22 + ((RX + 22) - x) * .72, false), P.storm),
    L('face-lines'), brow('face-lines', [194, EY - 32], [246, EY - 8], 8), brow('face-lines', [266, EY - 8], [318, EY - 32], 8),
    ink('face-lines', [[LX - 22, EY - 22], [LX + 22, EY - 6]], 4, P.ink, { smooth: false }), ink('face-lines', [[RX + 22, EY - 22], [RX - 22, EY - 6]], 4, P.ink, { smooth: false }),
    ring(LX, EY + 4, 20, 19), ring(RX, EY + 4, 20, 19),
    fill('face-lines', halfEll(256, EY + 42, 28, 16, false), P.ink), ink('face-lines', [[236, EY + 42], [246, EY + 36], [256, EY + 42], [266, EY + 36], [276, EY + 42]], 3, P.paper, { smooth: false })],
  startled: [L('face'), ...cheeks(EY + 36), ...eyeW(LX, EY - 2, 22, 25, .32), ...eyeW(RX, EY - 2, 22, 25, .32), L('face-lines'), ring(LX, EY - 2, 22, 25), ring(RX, EY - 2, 22, 25),
    brow('face-lines', [196, EY - 40], [240, EY - 48], 6), brow('face-lines', [272, EY - 48], [316, EY - 40], 6),
    fill('face-lines', E(256, EY + 44, 11, 15), P.ink), fill('face-lines', E(256, EY + 50, 6, 7), P.coral)],
};

// ---------- scenes ----------
const base = (o = {}) => [...rain(o.rainDy), ...cape(o.capeK ?? 1, o.sag ?? 0), ...antenna(o.antenna), ...ears(o.spread, o.down), ...feet(o.feet), ...body(), ...trim(), ...head(), ...earIn(o.spread, o.down)];
const puff = (layer, x, y, r) => [fill(layer, E(x, y, r, r * .8), P.paper), fill(layer, E(x + r * .7, y + r * .2, r * .7, r * .55), P.paper), fill(layer, E(x - r * .7, y + r * .2, r * .6, r * .5), P.paper)];
const steamPuff = (x, y, r) => [...[[0, 0, r], [r * .8, r * .3, r * .7], [-r * .8, r * .3, r * .65]].map(([dx, dy, rr]) => fill('fx', E(x + dx, y + dy, rr, rr * .8), P.paper)),
  ...[[0, 0, r], [r * .8, r * .3, r * .7], [-r * .8, r * .3, r * .65]].map(([dx, dy, rr]) => stroke('fx', Array.from({ length: 25 }, (_, i) => { const a = 2 * Math.PI * i / 24; return [round1(x + dx + rr * Math.cos(a)), round1(y + dy + rr * .8 * Math.sin(a))]; }), P.sky_shade, 3, { smooth: false }))];

// front: arms folded behind the cape, hands on hips
scene('front.scene.json', 'zig-front', [...base(), ...faces.front, ...arms([[226, 500], [190, 520], [214, 548]], [[286, 500], [322, 520], [298, 548]]), ...hands([[216, 552], [296, 552]])]);

// smug: arms folded across chest, cape tidy, head tilted up
scene('expr-smug.scene.json', 'zig-smug', [...base(), ...faces.smug, ...arms([[222, 504], [262, 530], [300, 508]], [[290, 504], [250, 538], [212, 512]]), ...hands([[302, 506], [210, 510]])]);

// huffy: cape puffed big, steam from the ears, fists down, one foot stomping
{ const st = [...base({ capeK: 1.14, antenna: 'big', feet: 'stomp', spread: 8, down: -6 }), ...faces.huffy, ...arms([[224, 500], [180, 520], [170, 560]], [[288, 500], [334, 520], [344, 560]]), ...hands([[168, 566], [346, 566]]), L('fx'), ...steamPuff(96, 358, 20), ...steamPuff(420, 350, 22), ...steamPuff(74, 316, 12)];
  scene('expr-huffy.scene.json', 'zig-huffy', st); }

// startled: hops up, antenna frizzed straight up, cape deflated, arms flung up
{ const st = [...base({ capeK: .86, sag: 12, antenna: 'frizz', spread: -10, down: 12, feet: 'flat' }), ...faces.startled, ...arms([[226, 500], [176, 470], [160, 420]], [[286, 500], [336, 470], [352, 420]]), ...hands([[158, 406], [354, 406]])];
  const hop = layerNames(st).filter((n) => !/^(feet|rain)/.test(n));
  st.push(shiftLayers(hop, -22), L('fx'), ...[[[104, 330], [88, 304]], [[408, 324], [424, 298]], [[256, 306], [256, 280]]].map((pts) => ink('fx', pts, 5, P.gold_shade, { smooth: false })), ...[[[120, 590], [96, 600]], [[390, 590], [420, 600]]].map((pts) => ink('fx', pts, 4, P.sand_shade, { smooth: false })));
  scene('expr-startled.scene.json', 'zig-startled', st); }
console.log('zig ok');
