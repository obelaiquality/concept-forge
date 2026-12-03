// Mull: near-sighted mole. Run: node build.mjs, then forge build.
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { K, C, E, PL, fill, stroke, ink, tap, L, names, scene, part, dot, halfEll, shiftPts } from '../../lib.mjs';
const HERE = dirname(fileURLToPath(import.meta.url));
const { lean, star } = K;

const feet = () => part('feet', [E(204, 590, 34, 14), E(308, 590, 34, 14)], C.clay_shade, null, { ow: 5 });
const body = (dy = 0) => part('body', [E(256, 502 + dy, 112, 98)], C.clay, C.clay_shade, { ow: 6, off: [-16, -14], hi: { shapes: [E(196, 450 + dy, 24, 10, -35)], color: C.paper } });
const scarf = (dy = 0) => part('scarf', [E(256, 538 + dy, 84, 20), PL([[262, 546 + dy], [300, 548 + dy], [286, 592 + dy], [270, 576 + dy]])], C.violet, C.violet_shade, { ow: 4, off: [-8, -8] });
const head = (rot = 0, dx = 0, dy = 0) => {
  const sh = (s) => K.shiftShape(s, dx, dy);
  return part('head', [E(256, 458, 106, 80), E(160, 410, 15, 15), E(352, 410, 15, 15), PL([[212, 392], [226, 368], [242, 390]]), PL([[246, 386], [262, 368], [278, 388]]), PL([[272, 390], [292, 372], [300, 396]])].map(sh), C.clay, C.clay_shade, { ow: 6, off: [-14, -12], hi: { shapes: [E(206 + dx, 414 + dy, 24, 10, -35)], color: C.paper } });
};
const muzzle = () => [L('muzzle'), fill('muzzle', E(256, 486, 52, 36), C.sand)];
const starNose = (dx = 0, dy = 0, r = 1) => {
  const cx = 256 + dx, cy = 478 + dy, tent = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; tent.push(K.lens([cx + Math.cos(a) * 8, cy + Math.sin(a) * 8], [cx + Math.cos(a) * 30 * r, cy + Math.sin(a) * 28 * r], 6.5)); }
  return part('nose', [...tent, E(cx, cy, 14, 13)], C.lantern_shade, C.violet_shade, { ow: 4, off: [-6, -6], hi: { shapes: [E(cx - 4, cy - 4, 4, 3)], color: C.gold } });
};
const glasses = (dx = 0, dy = 0, closed = null) => {
  const xs = [216, 296], y = 432, st = [...part('rims', [E(xs[0] + dx, y + dy, 36, 36), E(xs[1] + dx, y + dy, 36, 36), K.rrect(246 + dx, y - 6 + dy, 20, 12, 5)], C.gold, C.lantern_shade, { ow: 5, off: [-6, -6] }), L('lens')];
  for (const x of xs) st.push(fill('lens', E(x + dx, y + dy, 29, 29), C.ink), fill('lens', E(x + dx, y + dy, 27, 27), C.paper));
  return st;
};
const pupils = (dx, dy, o = {}) => { const { r = 15, gx = 0, gy = 0 } = o; const st = [L('face')]; for (const x of [216, 296]) st.push(fill('face', E(x + dx + gx, 432 + dy + gy, r, r), C.ink), fill('face', E(x + dx + gx - 5, 432 + dy + gy - 6, 5, 5), C.paper)); return st; };
const glare = (dx = 0, dy = 0) => [216, 296].map((x) => stroke('face', [[x - 18 + dx, 420 + dy], [x - 12 + dx, 410 + dy], [x - 2 + dx, 405 + dy]], C.steel, 4, { smooth: true, brush: 'ink' }));
const arm = (pts) => stroke('arms', pts.map(([x, y]) => [x, y, 1]), C.clay, 26, { brush: 'ink', taper: 0, outline: C.ink, outlineWidth: 5, join: true, smooth: true });
function limbs(kind) {
  const cfg = {
    down: { h: [[146, 534], [366, 534]], dir: [Math.PI * 0.55, Math.PI * 0.45], arms: [[[170, 520], [150, 528]], [[342, 520], [362, 528]]] },
    chest: { h: [[200, 546], [312, 546]], dir: [-Math.PI * 0.55, -Math.PI * 0.45], arms: [[[164, 524], [190, 540]], [[348, 524], [322, 540]]] },
    up: { h: [[110, 440], [402, 440]], dir: [-Math.PI * 0.6, -Math.PI * 0.4], arms: [[[158, 512], [124, 470], [112, 450]], [[354, 512], [388, 470], [400, 450]]] },
    dig: { h: [[130, 548], [382, 548]], dir: [Math.PI * 0.6, Math.PI * 0.4], arms: [[[164, 526], [136, 540]], [[348, 526], [376, 540]]] },
  }[kind];
  const st = [L('arms'), ...cfg.arms.map(arm), L('claws')];
  cfg.h.forEach(([hx, hy], i) => { for (const da of [-0.6, 0, 0.6]) { const a = cfg.dir[i] + da, ux = Math.cos(a), uy = Math.sin(a), bx = hx + ux * 28, by = hy + uy * 26, px = -uy * 11, py = ux * 11;
    const tri = PL([[bx + px, by + py], [bx - px, by - py], [hx + ux * 66, hy + uy * 62]]); st.push(fill('claws', tri, C.sand), stroke('claws', [[bx + px, by + py], [hx + ux * 66, hy + uy * 62], [bx - px, by - py]], C.ink, 3, { smooth: false, join: true })); } });
  st.push(...part('hands', cfg.h.map(([x, y]) => E(x, y, 30, 26)), C.clay, C.clay_shade, { ow: 4, off: [-8, -7] }));
  return st;
}
const mouth = { flat: [[238, 512], [256, 516], [274, 512]], tiny: [[246, 516], [256, 520], [266, 516]] };
const FACE = {
  neutral: () => [...pupils(0, 2, { gy: 2 }), ...glare(), L('lines'), tap('lines', [188, 396], [236, 390], 5), tap('lines', [276, 390], [324, 396], 5), ink('lines', mouth.flat, 4)],
  sniff: () => [L('face'), ...[216, 296].map((x) => ink('face', [[x - 16, 436], [x, 446], [x + 16, 436]], 5)), L('lines'), tap('lines', [188, 404], [236, 398], 5), tap('lines', [276, 398], [324, 404], 5), ink('lines', mouth.tiny, 4)],
  happy: () => [L('face'), ...[216, 296].map((x) => ink('face', [[x - 18, 442], [x, 420], [x + 18, 442]], 6)), L('lines'), fill('lines', E(172, 490, 14, 8), C.lantern, { opacity: 0.85 }), fill('lines', E(340, 490, 14, 8), C.lantern, { opacity: 0.85 }),
    tap('lines', [190, 392], [236, 384], 5), tap('lines', [276, 384], [322, 392], 5), fill('lines', halfEll(256, 508, 24, 20), C.ink), fill('lines', halfEll(256, 522, 12, 8), C.lantern_shade)],
};
function build({ face, limb, headRot = 0, dy = 0, nose = [0, 0, 1], gl = [0, 0] }) {
  return [...feet(), ...body(dy), ...scarf(dy), ...head(), ...muzzle(), ...glasses(), ...FACE[face](), ...starNose(nose[0], nose[1], nose[2]), ...limbs(limb)];
}
const sc = (file, png, st) => scene(HERE, file, 'mull-' + png, st);
const nonFeet = (st) => names(st).filter((n) => !n.startsWith('feet'));
sc('front.scene.json', 'front', build({ face: 'neutral', limb: 'down' }));
sc('expr-neutral.scene.json', 'neutral', build({ face: 'neutral', limb: 'chest' }));
{ const st = build({ face: 'sniff', limb: 'dig', nose: [0, 0, 1.15] });
  const headLayers = ['muzzle', 'rims-ink', 'rims', 'rims-shade', 'lens', 'face', 'lines', 'nose-ink', 'nose', 'nose-shade', 'nose-hi', 'head-ink', 'head', 'head-shade', 'head-hi'];
  st.push(lean(headLayers, -9, [256, 520]), lean(nonFeet(st), 5, [256, 590]), L('fx'), ...[[302, 392], [330, 372], [352, 348]].map(([x, y]) => ink('fx', [[x, y], [x + 10, y - 8], [x + 4, y - 18], [x + 16, y - 26]], 4, C.ink)));
  sc('expr-sniff.scene.json', 'sniff', st); }
{ const st = build({ face: 'happy', limb: 'up', dy: 0 });
  st.push({ tool: 'transform_layer', updates: nonFeet(st).map((layer) => ({ layer, rotate: 0, anchor: [256, 590], dy: -14 })) }, L('fx'), ...star('fx', 64, 330, 24, C.gold), ...star('fx', 450, 320, 20, C.gold), ...star('fx', 96, 250, 12, C.gold));
  sc('expr-happy.scene.json', 'happy', st); }
// back view: no face, scarf knot behind, tail nub, claws down
{ const tail = part('tail', [E(256, 590, 22, 16)], C.clay_shade, null, { ow: 5 });
  const knot = part('knot', [PL([[240, 520], [272, 520], [284, 566], [256, 552], [228, 566]])], C.violet, C.violet_shade, { ow: 4, off: [-6, -6] });
  const st = [...feet(), ...tail, ...body(), ...scarf(), ...head(), ...knot, ...limbs('down')];
  st.push(L('back-lines'), ink('back-lines', [[256, 400], [256, 470]], 4, C.clay_shade), tap('back-lines', [200, 404], [244, 398], 4, C.clay_shade), tap('back-lines', [268, 398], [312, 404], 4, C.clay_shade));
  sc('back.scene.json', 'back', st); }
