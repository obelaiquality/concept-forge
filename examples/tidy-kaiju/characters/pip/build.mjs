// Pip: square lighthouse-keeper kid, oversized round yellow rain hat, hand lantern. Run: node build.mjs, then forge build.
// Pip is 110 px tall (baseline 600, hat top 490), so every shape here is small: outlines 3-4 px, details 2 px.
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { P, part, E, poly, smoothPoly, fill, stroke, L, ink, limb, brow, layerNames, shiftLayers, lean, writeAll, drop, round1, halfEll } from '../lib.mjs';
const rr = (x, y, w, h, r) => ({ shape: 'rounded_rectangle', x, y, width: w, height: h, radius: r });
const HERE = dirname(fileURLToPath(import.meta.url));
const { scene } = writeAll(HERE);
const CX = 256;

// ---------- parts ----------
const boots = (kind = 'flat') => part('boots', kind === 'wide' ? [rr(226, 590, 22, 11, 4), rr(264, 590, 22, 11, 4)] : [rr(231, 588, 22, 12, 4), rr(259, 588, 22, 12, 4)], { color: P.sea, shade: P.sea_shade, ow: 3, off: [-3, -3] });
const coat = () => part('coat', [rr(224, 554, 64, 38, 10)], { color: P.coral, shade: P.coral_shade, ow: 4, off: [-8, -5] });
const buttons = () => [L('buttons'), ...[564, 575, 586].map((y) => fill('buttons', E(CX, y, 3.2, 3.2), P.gold)), ink('buttons', [[CX, 556], [CX, 590]], 2, P.coral_shade, { smooth: false, opacity: .8 })];
const head = (dy = 0) => part('head', [rr(228, 518 + dy, 56, 48, 14)], { color: P.sand, shade: P.sand_shade, ow: 3, off: [-6, -5] });
// hat: round dome, wide round brim, coral band; sag lowers the brim at the sides (worried)
const hat = (dy = 0, tilt = 0, sag = 0) => [...part('hat', [smoothPoly([[214, 526], [216, 506], [232, 492], [256, 489], [280, 492], [296, 506], [298, 526]].map(([x, y]) => [x, y + dy]), { per: 6 }), E(CX, 526 + dy, 62, 10)].map((s) => s), { color: P.gold, shade: P.gold_shade, ow: 4, off: [-8, -6],
  hi: { shapes: [E(236, 500 + dy, 9, 4, -35)], color: P.paper, opacity: .8 } }),
  L('hat-band'), fill('hat-band', poly([[216, 514 + dy], [296, 514 + dy], [298, 522 + dy], [214, 522 + dy]]), P.coral)];
const face = (dy = 0) => ({ y: 546 + dy });
const lantern = (x, y, glow = true) => [...part('lantern', [rr(x - 8, y - 5, 16, 20, 4)], { color: P.gold, shade: P.gold_shade, ow: 3, off: [-3, -3] }),
  L('lantern-fx'), fill('lantern-fx', E(x, y + 5, 4, 6), P.paper), ink('lantern-fx', [[x - 4, y - 5], [x - 4, y - 12], [x + 4, y - 12], [x + 4, y - 5]], 2.5, P.ink),
  ...(glow ? [ink('lantern-fx', [[x - 14, y + 2], [x - 18, y + 0]], 2, P.gold_shade, { smooth: false }), ink('lantern-fx', [[x + 14, y + 2], [x + 18, y + 0]], 2, P.gold_shade, { smooth: false })] : [])];
const arm = (pts) => limb('arms', pts, 9, P.coral, 3);
const hand = (x, y) => fill('hands', E(x, y, 5.5, 5.5), P.sand);
const hands = (hs) => part('hands', hs.map(([x, y]) => E(x, y, 6, 6)), { color: P.sand, ow: 3 });

// ---------- faces (under the hat brim, eyes at y 546) ----------
const eye = (x, y, rx = 4.2, ry = 5.4, look = [0, 0]) => [fill('face', E(x, y, rx, ry), P.ink), fill('face', E(x - rx * .35 + look[0] * .3, y - ry * .35 + look[1] * .3, rx * .4, ry * .32), P.paper)];
const cheeks = (y = 556) => [fill('face', E(236, y, 5, 3), P.coral, { opacity: .8 }), fill('face', E(276, y, 5, 3), P.coral, { opacity: .8 })];
const faces = {
  front: [L('face'), ...cheeks(), ...eye(244, 546), ...eye(268, 546), L('face-lines'), ink('face-lines', [[250, 558], [256, 561], [262, 558]], 2)],
  cheer: [L('face'), ...cheeks(), L('face-lines'), ink('face-lines', [[239, 548], [244, 541], [249, 548]], 2.5), ink('face-lines', [[263, 548], [268, 541], [273, 548]], 2.5), fill('face-lines', halfEll(256, 555, 8, 7), P.ink), fill('face-lines', halfEll(256, 560, 4.5, 3), P.coral)],
  bossy: [L('face'), ...cheeks(), ...eye(244, 547, 4, 4.4, [2, 0]), ...eye(268, 547, 4, 4.4, [-2, 0]), L('face-lines'), brow('face-lines', [237, 538], [250, 543], 3.2), brow('face-lines', [262, 543], [275, 538], 3.2),
    fill('face-lines', E(256, 558, 6, 4.5), P.ink), fill('face-lines', E(256, 560, 3.5, 2), P.coral)],
  worried: [L('face'), ...cheeks(), ...eye(244, 549, 4, 5.6, [0, 3]), ...eye(268, 549, 4, 5.6, [0, 3]), L('face-lines'), brow('face-lines', [237, 541], [250, 535], 3), brow('face-lines', [262, 535], [275, 541], 3),
    ink('face-lines', [[249, 561], [253, 558], [257, 561], [261, 558], [264, 561]], 2)],
};

// ---------- scenes ----------
const base = (o = {}) => [...boots(o.boots), ...coat(), ...buttons(), ...head(o.hdy), ...hat(o.hdy ?? 0)];

// front: lantern held low in the right hand, left hand on hip
scene('front.scene.json', 'pip-front', [...base(), ...faces.front, L('arms'), arm([[226, 566], [214, 576], [222, 586]]), arm([[286, 566], [298, 574], [298, 580]]), ...lantern(300, 584, false), ...hands([[222, 588], [299, 580]])].flat());

// cheer: hops, both arms up, lantern raised, big grin
{ const st = [...base(), ...faces.cheer, L('arms'), arm([[226, 566], [208, 548], [204, 526]]), arm([[286, 566], [304, 548], [308, 520]]), ...lantern(308, 500, true), ...hands([[204, 520], [308, 516]])];
  const hop = layerNames(st).filter((n) => !/^boots/.test(n));
  st.push(shiftLayers(hop, -12), L('fx'), ...[[[196, 484], [190, 476]], [[322, 484], [330, 476]], [[258, 474], [258, 464]]].map((pts) => ink('fx', pts, 3, P.gold_shade, { smooth: false })));
  scene('expr-cheer.scene.json', 'pip-cheer', st); }

// bossy: leans in, pointing finger out, lantern jutting forward, shouting
{ const st = [...base({ boots: 'wide' }), ...faces.bossy, L('arms'), arm([[226, 566], [204, 560], [180, 548]]), arm([[286, 568], [300, 574], [306, 566]]), ...lantern(310, 556, true), ...hands([[300, 574], [177, 546]]),
    L('fx'), poly([[170, 540], [162, 538], [170, 546]]) && fill('fx', poly([[176, 540], [162, 536], [172, 548]]), P.sand), ...[[[150, 530], [138, 524]], [[148, 548], [134, 550]]].map((pts) => ink('fx', pts, 3, P.ink, { smooth: false }))];
  const lean_ = layerNames(st).filter((n) => !/^(boots|fx)/.test(n));
  st.splice(st.findIndex((s) => s.tool === 'add_layer' && s.name === 'fx'), 0, lean(lean_, -5, [256, 598]));
  scene('expr-bossy.scene.json', 'pip-bossy', st); }

// worried: hat sags over her eyes, lantern clutched to chest with both hands, sweat drop
{ const st = [...base({ hdy: 3 }), ...faces.worried, L('arms'), arm([[226, 568], [236, 580], [248, 578]]), arm([[286, 568], [276, 580], [264, 578]]), ...lantern(256, 574, false), ...hands([[247, 580], [265, 580]]),
    ...part('sweat', [drop(292, 530, 9)], { color: P.sea, shade: P.sea_shade, ow: 2.5, off: [-2, -2] })];
  scene('expr-worried.scene.json', 'pip-worried', st); }
console.log('pip ok');
