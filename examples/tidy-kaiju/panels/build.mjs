// Regenerates the eight storyboard panels (p01..p08.scene.json). Run: node build.mjs   (then forge build)
// Panels are 960x540. They load set and character PNGs from ../out. Palette: tidy-kaiju concept.json.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Scene, ellipse, rrect, poly, smoothPoly, curve, fill, erase, stroke, addLayer as L, inkOutline, part, star, ribbon, groundShadow, place, round1 } from '../../../scripts/lib/kit.mjs';
import { P } from '../characters/lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const S = '../out/';
const INK = P.ink;
const ell = (layer, cx, cy, rx, ry, color, extra = {}) => fill(layer, ellipse(cx, cy, rx, ry), color, extra);
const pl = (layer, pts, color, extra = {}) => fill(layer, poly(pts), color, extra);
const img = (path, layer, x, y, w, h) => ({ tool: 'load_image', path, layer, x, y, width: w, height: h });
const setImg = (name, scale, x, y) => img(S + name, 'set', x, y, 1280 * scale, 720 * scale);
const save = (name, steps) => new Scene(960, 540, { name, save: `${S}${name}.png` }).push(steps).writeScene(join(HERE, name + '.scene.json'));
const ring = (cx, cy, rx, ry, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n; return [round1(cx + rx * Math.cos(a)), round1(cy + ry * Math.sin(a))]; });
const shadowE = (name, cx, cy, rx, ry = rx * 0.12) => groundShadow(name, { cx, cy, rx, ry, color: P.ink, opacity: 0.22 });

// dashed curved arrow through control points, ink, with an arrowhead
function dashedArrow(layer, ctrl, { size = 5, color = INK, head = 18 } = {}) {
  const pts = curve(ctrl, { n: 60 }), st = [];
  for (let i = 0; i + 2 < pts.length - 4; i += 5) st.push(stroke(layer, [pts[i], pts[i + 1], pts[i + 2]], color, size));
  const a = pts[pts.length - 1], b = pts[pts.length - 6], dx = a[0] - b[0], dy = a[1] - b[1], m = Math.hypot(dx, dy) || 1, ux = dx / m, uy = dy / m;
  const hp = [[a[0] + ux * head, a[1] + uy * head], [a[0] - uy * head * 0.7, a[1] + ux * head * 0.7], [a[0] + uy * head * 0.7, a[1] - ux * head * 0.7]];
  st.push(pl(layer, hp, color));
  return st;
}
// teardrop drop with ink outline
function drop(n, cx, cy, s, color = P.sea_shade) {
  const pts = [[cx, cy - s * 1.5], [cx + s * 0.55, cy - s * 0.3], [cx + s * 0.75, cy + s * 0.35], [cx + s * 0.4, cy + s * 0.85], [cx, cy + s], [cx - s * 0.4, cy + s * 0.85], [cx - s * 0.75, cy + s * 0.35], [cx - s * 0.55, cy - s * 0.3]];
  return [L(n), fill(n, smoothPoly(pts, { per: 6 }), color), ...inkOutline(n, 3)];
}

// ---- lighthouse: one layer stack, optionally tilted. rot degrees clockwise from upright. base centre (bx,by), length h.
function lighthouse(p, { bx, by, h, wb, wt, rot = 0, holes = [] }) {
  const r = rot * Math.PI / 180, U = [Math.sin(r), -Math.cos(r)], V = [Math.cos(r), Math.sin(r)];
  const pt = (u, v) => [round1(bx + u * U[0] + v * V[0]), round1(by + u * U[1] + v * V[1])];
  const tl = 0.74 * h, hw = (u) => wb / 2 + (wt / 2 - wb / 2) * u / tl;
  const lay = p + 'lh', sh = lay + '-shade', st = [L(lay)], strips = [];
  const quad = (u0, u1, w0, w1, v0 = -1, v1 = 1) => [pt(u0, v0 * w0), pt(u0, v1 * w0), pt(u1, v1 * w1), pt(u1, v0 * w1)];
  const N = 5;
  for (let i = 0; i < N; i++) {
    const u0 = tl * i / N, u1 = tl * (i + 1) / N, coral = i % 2 === 0;
    st.push(pl(lay, quad(u0, u1, hw(u0), hw(u1)).concat([]), coral ? P.coral : P.paper));
    strips.push([pl(sh, [pt(u0, hw(u0) * 0.35), pt(u0, hw(u0)), pt(u1, hw(u1)), pt(u1, hw(u1) * 0.35)], coral ? P.coral_shade : P.sand)]);
  }
  // gallery slab, lamp room, cap
  st.push(pl(lay, quad(tl, tl + 0.04 * h, wt / 2 * 1.5, wt / 2 * 1.5), P.coral_shade));
  const lu0 = tl + 0.04 * h, lu1 = tl + 0.2 * h;
  st.push(pl(lay, quad(lu0, lu1, wt / 2 * 0.85, wt / 2 * 0.85), P.gold));
  strips.push([pl(sh, [pt(lu0, wt / 2 * 0.3), pt(lu0, wt / 2 * 0.85), pt(lu1, wt / 2 * 0.85), pt(lu1, wt / 2 * 0.3)], P.gold_shade)]);
  st.push(pl(lay, [pt(lu1, -wt / 2 * 1.05), pt(lu1, wt / 2 * 1.05), pt(lu1 + 0.1 * h, 0)], P.coral));
  for (const [hx, hy, hrx, hry] of holes) st.push(erase(lay, ellipse(hx, hy, hrx, hry)));
  st.push(...inkOutline(lay, 6), L(sh, { clipToBelow: true, above: lay }), ...strips.flat());
  return { steps: st, pt, hw, lampU: (lu0 + lu1) / 2 };
}

// ---- boat: hull with crescent shade, mast and sail on one more layer
function boat(n, cx, cy, s, hull, shade, sail, rot = 0) {
  const c = Math.cos(rot * Math.PI / 180), si = Math.sin(rot * Math.PI / 180);
  const R = ([x, y]) => [round1(cx + (x - cx) * c - (y - cy) * si), round1(cy + (x - cx) * si + (y - cy) * c)];
  const hp = [[cx - 52 * s, cy - 10 * s], [cx + 52 * s, cy - 10 * s], [cx + 46 * s, cy + 6 * s], [cx + 28 * s, cy + 22 * s], [cx - 28 * s, cy + 22 * s], [cx - 46 * s, cy + 6 * s]].map(R);
  const sp = [[cx - 4 * s, cy - 62 * s], [cx - 4 * s, cy - 14 * s], [cx + 40 * s, cy - 14 * s]].map(R);
  return [L(n), pl(n, sp, sail), fill(n, smoothPoly(hp, { per: 5 }), hull), pl(n, [[cx - 52 * s, cy - 6 * s], [cx + 52 * s, cy - 6 * s], [cx + 48 * s, cy + 2 * s], [cx - 48 * s, cy + 2 * s]].map(R), P.coral),
    stroke(n, [R([cx - 4 * s, cy - 10 * s]), R([cx - 4 * s, cy - 66 * s])], INK, 4), ...inkOutline(n, 4),
    L(n + '-shade', { clipToBelow: true, above: n }), fill(n + '-shade', smoothPoly(hp, { per: 5 }), shade), erase(n + '-shade', smoothPoly(hp.map(([x, y]) => [x - 7 * s, y - 8 * s]), { per: 5 }))];
}
const tapeLines = (layer, lines, color = INK, size = 4) => lines.map(([x, y, len]) => stroke(layer, [[x, y], [x + len, y]], color, size));

// ================= p01 WS: Pom's eyes rise over the sea wall =================
{
  const cx = 640, sc = 0.72, top = 118; // sprite y offset so eyes sit just above the wall
  const st = [L('set'), setImg('set-harbour.png', 0.78, -20, -10), L('cast'), img(S + 'pom-front.png', 'cast', cx - 256 * sc, top, 512 * sc, 640 * sc),
    L('wall'), pl('wall', [[-10, 438], [970, 438], [970, 550], [-10, 550]], P.sand), fill('wall', rrect(-20, 430, 1000, 24, 10), P.sand), ...inkOutline('wall', 6),
    L('wall-shade', { clipToBelow: true, above: 'wall' }), pl('wall-shade', [[-10, 470], [970, 470], [970, 550], [-10, 550]], P.sand_shade), L('fx')];
  for (const [y, xs] of [[470, [60, 230, 400, 570, 740, 910]], [505, [140, 310, 480, 650, 820]]]) for (const x of xs) st.push(stroke('fx', [[x, y - 32], [x, y]], P.sand_shade, 4));
  for (const y of [470, 505]) st.push(stroke('fx', [[0, y], [960, y]], P.sand_shade, 4));
  st.push(...dashedArrow('fx', [[cx + 175, 400], [cx + 178, 340], [cx + 172, 270]], { size: 6 }), ...star('fx', cx + 215, 300, 16));
  save('p01', st.filter(Boolean));
}

// ================= p02 MS: Pom lifts the boat in both paws =================
{
  const cx = 480, sc = 1.3, fy = 730;
  const st = [L('set'), setImg('set-harbour.png', 1.5, -760, -230), L('cast'), place(S + 'pom-lift.png', { cx, floorY: fy, scale: sc }), L('fx')];
  const tx = cx - 256 * sc, ty = fy - 600 * sc; // sprite -> panel
  st.push(...star('fx', 140, 120, 24), ...star('fx', 820, 210, 17), ...dashedArrow('fx', [[tx + 66 * sc, ty + 300 * sc], [tx + 58 * sc, ty + 230 * sc], [tx + 70 * sc, ty + 160 * sc]], { size: 6 }));
  st.push(...drop('d1', tx + 215 * sc, ty + 275 * sc, 11), ...drop('d2', tx + 300 * sc, ty + 300 * sc, 8));
  save('p02', st);
}

// ================= p03 FS high: Pom tiptoes around tiny Pip =================
{
  const sc = 0.88;
  const st = [L('set'), setImg('set-hilltop-lane.png', 1, -250, -130), ...shadowE('shadow', 190, 506, 80), ...shadowE('shadow2', 440, 498, 34, 5), L('cast'),
    place(S + 'pom-tiptoe.png', { cx: 190, floorY: 502, scale: sc }), place(S + 'pip-bossy.png', { cx: 440, floorY: 494, scale: sc }), L('fx')];
  st.push(...dashedArrow('fx', [[270, 512], [350, 530], [470, 530], [580, 506]], { size: 6 }));
  for (const [x, y] of [[620, 480], [655, 500]]) st.push(ell('fx', x, y, 11, 6, P.coral_shade), ell('fx', x, y, 6, 3, P.coral));
  st.push(...star('fx', 520, 410, 15));
  save('p03', st);
}

// ================= p04 WS: boats float back onto the water, one by one =================
{
  const st = [L('set'), setImg('set-harbour.png', 1, -330, -120), ...shadowE('shadow', 190, 520, 78), L('cast'), place(S + 'pom-happy.png', { cx: 190, floorY: 516, scale: 0.55 }), L('fx')];
  const boats = [[470, 300, P.coral, P.coral_shade, P.paper], [650, 305, P.gold, P.gold_shade, P.paper], [830, 215, P.sea_shade, P.storm_shade, P.gold]];
  st.splice(2, 0, ...[0, 1].flatMap((i) => [L('rip' + i), ...[[1, 52], [0.7, 36]].map(([k, rx]) => ell('rip' + i, boats[i][0], boats[i][1] + 34, rx * 1.9 * 0.9, rx * 0.35, P.paper))]));
  boats.forEach(([x, y, h, s, sl], i) => st.push(...boat('b' + i, x, y, 1.15, h, s, sl, i === 2 ? -12 : 0)));
  st.push(...dashedArrow('fx', [[300, 410], [390, 250], [470, 220]], { size: 5 }), ...dashedArrow('fx', [[520, 215], [600, 190], [650, 205]], { size: 5 }), ...dashedArrow('fx', [[720, 330], [780, 250], [830, 190]], { size: 5 }));
  st.push(...tapeLines('fx', [[780, 300, 30], [770, 320, 36]], P.paper, 5), ...star('fx', 900, 150, 14), ...star('fx', 410, 330, 12));
  save('p04', st);
}

// ================= p05 MS low: Zig puffs up and aims a gust =================
{
  const cx = 320, sc = 1.5, fy = 655;
  const st = [L('set'), setImg('set-hilltop-lane.png', 1.5, -250, -140), { tool: 'adjust_layer', layer: 'set', temperature: -45, brightness: -14 }, L('cast'), place(S + 'zig-huffy.png', { cx, floorY: fy, scale: sc }), L('fx')];
  // gust: three curling streaks from Zig toward the harbour, then a tumbling boat
  const swirl = (y, len, amp, w) => { const pts = []; for (let k = 0; k <= 30; k++) { const t = k / 30; pts.push([round1(540 + len * t), round1(y - amp * Math.sin(t * Math.PI * 1.1) - (t > 0.8 ? 26 * Math.sin((t - 0.8) * 5 * Math.PI) : 0)), Math.max(0.55, Math.sin(Math.PI * t))]); } return stroke('fx', pts, P.paper, w, { brush: 'ink', smooth: true, taper: 0, outline: INK, outlineWidth: 4, join: true }); };
  st.push(swirl(450, 360, 40, 44), swirl(380, 330, 26, 34), swirl(515, 300, 24, 30));
  st.push(...boat('bt', 850, 120, 0.8, P.sea_shade, P.storm_shade, P.paper, 28));
  save('p05', st);
}

// ================= p06 CU: Pom lifts the lighthouse, Pip waves from the window =================
{
  const cx = 380, sc = 1.0, fy = 560, ox = cx - 256 * sc, oy = fy - 600 * sc;
  const sp = (x, y) => [round1(ox + x * sc), round1(oy + y * sc)];
  // warm sunburst backdrop
  const st = [L('set'), fill('set', rrect(0, 0, 960, 540, 0), P.sand)];
  const C = [480, 330];
  for (let i = 0; i < 16; i++) { const a0 = i * Math.PI / 8, a1 = a0 + Math.PI / 16; st.push(pl('set', [C, [C[0] + 1400 * Math.cos(a0), C[1] + 1400 * Math.sin(a0)], [C[0] + 1400 * Math.cos(a1), C[1] + 1400 * Math.sin(a1)]], P.paper)); }
  st.push(...shadowE('shadow', cx, fy + 4, 160, 14), L('cast'), place(S + 'pom-lift.png', { cx, floorY: fy, scale: sc }));
  const lh = lighthouse('', { bx: 650, by: 195, h: 540, wb: 190, wt: 124, rot: -80, holes: [[...sp(128, 232), 36 * sc, 38 * sc], [...sp(386, 228), 36 * sc, 38 * sc]] });
  st.push(...lh.steps);
  const [wx, wy] = lh.pt(0.43 * 540, 0);
  st.push(L('win'), ell('win', wx, wy, 62, 66, P.gold), ell('win', wx, wy, 54, 58, P.sky), ...inkOutline('win', 5));
  st.push(place(S + 'pip-cheer.png', { cx: wx, floorY: wy + 52, scale: 0.78, layer: 'win' }));
  // worried face patch on Pom (blush patch over the smile and flat brows, then new strokes)
  st.push(L('face'), ell('face', ...sp(255, 432), 26 * sc, 14 * sc, P.blush), ell('face', ...sp(220, 347), 22 * sc, 8 * sc, P.blush), ell('face', ...sp(302, 347), 24 * sc, 8 * sc, P.blush),
    stroke('face', [[...sp(196, 362), 0.4], [...sp(218, 348), 1], [...sp(242, 336), 0.5]].map(([a, b, c]) => [a, b, c]), INK, 7, { brush: 'ink', smooth: true }),
    stroke('face', [[...sp(318, 362), 0.4], [...sp(296, 348), 1], [...sp(270, 336), 0.5]].map(([a, b, c]) => [a, b, c]), INK, 7, { brush: 'ink', smooth: true }),
    stroke('face', [sp(232, 436), sp(244, 428), sp(256, 436), sp(268, 428), sp(280, 436)], INK, 4, { smooth: true }));
  const [lamx, lamy] = lh.pt(lh.lampU, 0);
  st.push(...drop('sw', ...sp(372, 300), 11, P.sea), L('fx'), ...[[-1.0, -0.55], [-1.0, 0.1], [-0.7, 0.8]].map(([dx, dy]) => stroke('fx', [[lamx + dx * 70, lamy + dy * 70 - 20], [lamx + dx * 115, lamy + dy * 115 - 20]], P.gold_shade, 6)), ...star('fx', 830, 420, 18), ...star('fx', 110, 470, 14));
  save('p06', st);
}

// ================= p07 WS side-on: the lighthouse stands, its beam pushes Zig away =================
{
  const BX = 770, BY = 495;
  const lh = lighthouse('', { bx: BX, by: BY, h: 390, wb: 120, wt: 76 });
  const [lx, ly] = lh.pt(lh.lampU, 0);
  const st = [L('set'), setImg('set-harbour.png', 1.2, -576, -100), L('isle'), fill('isle', smoothPoly([[430, 540], [520, 500], [660, 478], [800, 470], [940, 482], [1000, 510], [1000, 560], [430, 560]], { per: 6 }), P.sand), ...inkOutline('isle', 6),
    L('isle-shade', { clipToBelow: true, above: 'isle' }), pl('isle-shade', [[430, 520], [1000, 520], [1000, 560], [430, 560]], P.sand_shade),
    L('beam', { opacity: 0.6 }), pl('beam', [[lx, ly - 10], [lx, ly + 10], [60, 330], [60, 110]], P.paper), 
    ...shadowE('shadow', 560, 498, 40, 6), L('cast'), place(S + 'pom-happy.png', { cx: 565, floorY: 496, scale: 0.46 })];
  st.push(...lh.steps, L('zig'), place(S + 'zig-startled.png', { cx: 190, floorY: 440, scale: 0.85, layer: 'zig' }), L('fx'));
  st.push(...tapeLines('fx', [[290, 232, 80], [310, 262, 90], [300, 292, 70]], INK, 5), ...star('fx', lx - 45, ly - 38, 20), ...star('fx', 500, 140, 13));
  save('p07', st);
}

// ================= p08 FS: Pom waves paw-free at the cheering town =================
{
  const st = [L('set'), setImg('set-harbour.png', 1, -320, -110), L('deck'), fill('deck', rrect(-20, 400, 1000, 160, 14), P.sand), ...inkOutline('deck', 6)];
  const lh = lighthouse('', { bx: 880, by: 408, h: 330, wb: 100, wt: 64 });
  st.splice(2, 0, ...lh.steps);
  st.push(L('planks'));
  for (const y of [440, 478, 516]) st.push(stroke('planks', [[0, y], [960, y]], P.sand_shade, 5));
  for (const [x, y0] of [[120, 400], [310, 440], [500, 478], [700, 400], [860, 440], [60, 478], [420, 400], [610, 440]]) st.push(stroke('planks', [[x, y0], [x, y0 + 38]], P.sand_shade, 4));
  st.push(...shadowE('shadow', 580, 506, 90, 10), ...shadowE('shadow2', 250, 500, 150, 8), L('cast'), place(S + 'pom-happy.png', { cx: 580, floorY: 504, scale: 0.82 }),
    place(S + 'pip-cheer.png', { cx: 130, floorY: 478, scale: 0.8 }), place(S + 'pip-cheer.png', { cx: 250, floorY: 500, scale: 0.8 }), place(S + 'pip-cheer.png', { cx: 370, floorY: 480, scale: 0.8 }), L('bunting'));
  const cols = [P.coral, P.gold, P.mint, P.sky_shade];
  const pts = curve([[0, 40], [240, 90], [480, 50], [720, 100], [960, 50]], { n: 60 });
  st.push(stroke('bunting', pts, INK, 4));
  for (let i = 3; i < 58; i += 6) { const [x, y] = pts[i]; st.push(pl('bunting', [[x - 16, y], [x + 16, y], [x, y + 36]], cols[(i / 6 | 0) % 4])); }
  st.push(...inkOutline('bunting', 3), L('fx'));
  [[420, 190, P.coral], [790, 210, P.gold], [330, 260, P.coral], [470, 330, P.gold]].forEach(([x, y, c]) => st.push(...star('fx', x, y, 13, c)));
  save('p08', st);
}
