// Regenerates the eight storyboard panels (p01..p08.scene.json). Run: node build.mjs   (then forge build)
// Panels are 960x540. They load the set and character PNGs from ../out, so forge builds those first.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { P, Scene, ellipse, rrect, poly, fill, erase, stroke, addLayer as L, inkOutline, part, teardrop, teardropPoints, star, ribbon, vine, cloudPuff, place, pyRandom, pyRound } from '../../../scripts/lib/kit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const S = '../out/';
const INK = P.ink, TS = '#b8583a'; // terracotta_shade from concept.json
// short forms: layer first, colour after the geometry, extra step keys last
const ell = (layer, cx, cy, rx, ry, color, extra = {}) => fill(layer, ellipse(cx, cy, rx, ry), color, extra);
const rr = (layer, x, y, w, h, r, color, extra = {}) => fill(layer, rrect(x, y, w, h, r), color, extra);
const pl = (layer, pts, color, smooth = false, extra = {}) => fill(layer, poly(pts, smooth), color, extra);
const img = (path, layer, x, y, width, height) => ({ tool: 'load_image', path, layer, x, y, width, height });
const sparkle = (layer, cx, cy, size) => ({ tool: 'draw_light', layer, kind: 'sparkle', cx, cy, size, color: P.white, blend: 'add', intensity: 1 });
const poolLight = (layer, cx, cy, radius, color, intensity, extra = {}) => ({ tool: 'draw_light', layer, kind: 'pool', cx, cy, radius, color, ...extra, intensity, blend: 'screen' });
const outlined = (layer, pts, color, smooth = false) => [pl(layer, pts, color, smooth), stroke(layer, [...pts, pts[0]], INK, 3)]; // shard with ink edge
const save = (name, steps) => new Scene(960, 540, { name, save: `${S}${name}.png` }).push(steps).writeScene(join(HERE, name + '.scene.json'));

// A falling raindrop: smooth teardrop with ink outline, crescent shade and a highlight.
function drop(n, cx, cy, s, rot = 0, ow = 4) {
  return part(n, [teardrop(cx, cy, s, rot)], { color: P.rain, shade: P.sky_shade, ow, shapeShade: true,
    eraseShapes: [poly(teardropPoints(cx, cy, s, rot, -s * 0.16, -s * 0.1), true)],
    hi: { shapes: [ellipse(cx - s * 0.22, cy + s * 0.1, s * 0.09, s * 0.25, rot + 8)], color: P.white } });
}
// wavy rising line (heat shimmer, steam) with pressure that fades at both ends
function wavy(x, y0, y1, amp, wl, ph = 0, n = 36) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, y = y0 + (y1 - y0) * t, pr = pyRound(0.3 + 0.7 * Math.sin(Math.PI * t), 2);
    return [pyRound(x + amp * Math.sin(2 * Math.PI * t * (y1 - y0) / wl + ph)), pyRound(y), Math.max(0.15, pr)];
  });
}
// glass jar with gold lid, a trapped cloud and a face. Light top-left. Layers are prefixed p.
function jar(p, cx, cy, rx, ry, mood = 'angry') {
  const g = p + 'jar', c = p + 'cloud', f = p + 'cface', lid = p + 'lid', neckw = rx * 0.62, lw = neckw * 1.25;
  const s = [L(g), rr(g, cx - neckw / 2, cy - ry - ry * 0.36, neckw, ry * 0.5, 10, P.sky), ell(g, cx, cy, rx, ry, P.sky), ...inkOutline(g, 6),
    L(g + '-shade', { clipToBelow: true, blendMode: 'multiply' }), ell(g + '-shade', cx, cy, rx, ry, P.sky_shade),
    erase(g + '-shade', ellipse(cx - rx * 0.13, cy - ry * 0.11, rx, ry)),
    L(c), ell(c, cx - rx * 0.3, cy + ry * 0.15, rx * 0.34, ry * 0.26, P.white), ell(c, cx + rx * 0.12, cy + ry * 0.02, rx * 0.42, ry * 0.34, P.white),
    ell(c, cx + rx * 0.42, cy + ry * 0.2, rx * 0.26, ry * 0.22, P.white), rr(c, cx - rx * 0.6, cy + ry * 0.2, rx * 1.2, ry * 0.3, ry * 0.15, P.white), ...inkOutline(c, 4),
    L(c + '-shade', { clipToBelow: true, blendMode: 'multiply' }), rr(c + '-shade', cx - rx * 0.7, cy + ry * 0.3, rx * 1.4, ry * 0.5, ry * 0.2, P.sky), L(f)];
  if (mood === 'angry') s.push(ell(f, cx - rx * 0.12, cy + ry * 0.12, rx * 0.045, ry * 0.07, INK), ell(f, cx + rx * 0.22, cy + ry * 0.12, rx * 0.045, ry * 0.07, INK),
    stroke(f, [[cx - rx * 0.06, cy + ry * 0.34], [cx + rx * 0.05, cy + ry * 0.28], [cx + rx * 0.16, cy + ry * 0.34]], INK, 3),
    stroke(f, [[cx - rx * 0.2, cy + ry * 0.02], [cx - rx * 0.06, cy + ry * 0.06]], INK, 3), stroke(f, [[cx + rx * 0.3, cy + ry * 0.02], [cx + rx * 0.16, cy + ry * 0.06]], INK, 3));
  else s.push(ell(f, cx - rx * 0.12, cy + ry * 0.1, rx * 0.07, ry * 0.1, INK), ell(f, cx + rx * 0.22, cy + ry * 0.1, rx * 0.07, ry * 0.1, INK),
    ell(f, cx - rx * 0.14, cy + ry * 0.07, rx * 0.025, ry * 0.035, P.white), ell(f, cx + rx * 0.2, cy + ry * 0.07, rx * 0.025, ry * 0.035, P.white),
    ell(f, cx + rx * 0.05, cy + ry * 0.33, rx * 0.06, ry * 0.075, INK),
    stroke(f, [[cx - rx * 0.22, cy - ry * 0.04], [cx - rx * 0.1, cy - ry * 0.07]], INK, 3), stroke(f, [[cx + rx * 0.32, cy - ry * 0.04], [cx + rx * 0.2, cy - ry * 0.07]], INK, 3));
  s.push(L(lid), rr(lid, cx - lw / 2, cy - ry - ry * 0.5, lw, ry * 0.2, 8, P.gold), ...inkOutline(lid, 5),
    L(lid + '-shade', { clipToBelow: true, blendMode: 'multiply' }), rr(lid + '-shade', cx - lw / 2, cy - ry - ry * 0.34, lw, ry * 0.1, 6, P.terracotta),
    L(p + 'hi'), ell(p + 'hi', cx - rx * 0.55, cy - ry * 0.35, rx * 0.07, ry * 0.28, P.white, { rotation: 20 }));
  return s;
}
// spiky thistle bloom, ink outlined, with a dark centre
function thistleHead(layer, cx, cy, r, rot = 0) {
  const pts = Array.from({ length: 18 }, (_, i) => { const a = (rot + i * 20 - 90) * Math.PI / 180, rad = i % 2 === 0 ? r : r * 0.55; return [pyRound(cx + Math.cos(a) * rad, 1), pyRound(cy + Math.sin(a) * rad, 1)]; });
  const k = r * 0.4;
  return [pl(layer, pts, P.thistle), stroke(layer, [...pts, pts[0]], INK, 4), ell(layer, cx, cy, r * 0.42, r * 0.42, P.thistle_shade),
    stroke(layer, [[cx - k, cy], [cx, cy - k], [cx + k, cy], [cx, cy + k], [cx - k, cy]], INK, 3)];
}

const arc = (cx, cy, r, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [pyRound(cx + r * Math.cos(a), 1), pyRound(cy + r * Math.sin(a), 1)]; });
const shadowE = (name, cx, cy, rx, ry, color = P.sand_shade) => [L(name), ell(name, cx, cy, rx, ry, color)]; // flat ground contact shadow

// ---------------- p01: the drop falls toward Mossy's raised hands ----------------
{
  const cx = 420, fy = 480, sc = 0.6, hx = [cx + (140 - 256) * sc, cx + (372 - 256) * sc];
  const st = [L('set'), img(S + 'set-sky-garden.png', 'set', -60, -40, 1088, 612), ...shadowE('shadow', cx, fy + 4, 70, 9), L('cast'), place(S + 'mossy-reach.png', { cx, floorY: fy, scale: sc }), L('fx')];
  for (const [dx, y0, y1, sz] of [[0, 40, 120, 5], [-14, 20, 90, 3], [14, 10, 80, 3]]) st.push(stroke('fx', [[cx + dx, y0, .1], [cx + dx, (y0 + y1) / 2, .8], [cx + dx, y1, 1]], P.white, sz));
  st.push(...drop('d1', cx, 170, 36, 0, 5), ...star('fx', cx + 52, 150, 16));
  for (let i = 0; i < 3; i++) st.push(ell('fx', cx, 225 + i * 16, 3.2, 3.2, INK)); // dotted fall path to the hands
  save('p01', st);
}

// ---------------- p02: Mossy catches it, whole figure in frame ----------------
{
  const cx = 480, fy = 520;
  const st = [L('set'), img(S + 'set-sky-garden.png', 'set', -120, -90, 1800, 1013), ...shadowE('shadow', cx, fy + 4, 150, 16), L('cast'), place(S + 'mossy-carry.png', { cx, floorY: fy, scale: 1.3 }), L('fx')];
  [[210, 250, 18, -35], [250, 130, 13, -18], [170, 360, 12, -50], [760, 250, 18, 35], [725, 130, 13, 18], [800, 360, 12, 50]].forEach(([x, y, s, r], i) => st.push(...drop(`s${i}`, x, y, s, r, 3)));
  st.push(...star('fx', 700, 70, 26), ...star('fx', 250, 70, 20), ...star('fx', 840, 200, 14));
  save('p02', st);
}

// ---------------- p03: Drizzle meets Mossy (Drizzle whole, sprite bbox x65-478 y320-580 incl. sparkles) ----------------
{
  const ds = 0.66, DX = 330, DY = -178, tipx = DX + 455 * ds, tipy = DY + 565 * ds; // tipx,tipy = Drizzle's dripping hand
  const MXc = 660, MFy = 510, MSc = 0.85, sprout = MFy - 300 * MSc;
  const st = [L('set'), img(S + 'set-sky-garden.png', 'set', -60, -120, 1280, 720), ...shadowE('shadow', MXc, MFy + 4, 100, 11), L('cast'), place(S + 'mossy-neutral.png', { cx: MXc, floorY: MFy, scale: MSc }),
    img(S + 'drizzle-happy.png', 'cast', DX, DY, 512 * ds, 640 * ds), L('fx'), ...drop('dd', tipx + 4, tipy + 62, 14, 0, 3)];
  for (const dx of [-26, -14, 14, 26]) // splash crown on the sprout
    st.push(stroke('fx', [[tipx + dx * .45, sprout - 4 - Math.abs(dx) * .2, .3], [tipx + dx, sprout - 16 - Math.abs(dx) * .6, 1], [tipx + dx * 1.25, sprout - 10 - Math.abs(dx) * .2, .3]], P.rain, 4));
  st.push(...star('fx', 330, 250, 16), ...star('fx', tipx + 20, sprout - 28, 14));
  save('p03', st);
}


// ---------------- p04: the dry run across the tiles ----------------
{
  const st = [L('ground'), { tool: 'draw_gradient', layer: 'ground', color: TS }];
  const vx = 480, vy = -700, rows = [40, 118, 215, 330, 465, 625], cols = [-900, -640, -380, -120, 140, 400, 660, 920, 1180]; // cols: x at y = 625
  const xat = (c625, y) => pyRound(vx + (c625 - vx) * ((y - vy) / (625 - vy)));
  st.push(L('tiles'));
  for (let ri = 0; ri < rows.length - 1; ri++) for (let ci = 0; ci < cols.length - 1; ci++) if ((ri + ci) % 2 === 0) {
    const y0 = rows[ri], y1 = rows[ri + 1];
    st.push(pl('tiles', [[xat(cols[ci], y0), y0], [xat(cols[ci + 1], y0), y0], [xat(cols[ci + 1], y1), y1], [xat(cols[ci], y1), y1]], P.terracotta));
  }
  st.push(L('grid'));
  for (const y of rows) st.push(stroke('grid', [[0, y], [960, y]], INK, 4));
  for (const c of cols) st.push(stroke('grid', [[xat(c, 0), 0], [xat(c, 540), 540]], INK, 4));
  for (const pts of [[[120, 300], [150, 320], [140, 345], [175, 360]], [[760, 140], [790, 160], [775, 185]], [[640, 420], [680, 430], [700, 460], [735, 468]], [[250, 70], [280, 86], [270, 104]]])
    st.push(stroke('grid', pts, P.sand, 3, { smooth: false }));
  st.push(...shadowE('shadow', 450, 520, 90, 12, INK), L('cast'), img(S + 'mossy-side.png', 'cast', 255, 28, 400, 500), L('fx'), L('dust-ink'), L('dust'), ...[[285, 470, 30, 20], [250, 478, 22, 15], [318, 482, 20, 14], [262, 452, 16, 12]].map(([x, y, rx, ry]) => ell('dust', x, y, rx, ry, P.paper)));
  st.push({ tool: 'move_layer', layer: 'dust-ink', below: 'dust' }, // dust cloud: ink layer below, outlined
    { tool: 'layer_effect', effect: 'outline', layer: 'dust', targetLayer: 'dust-ink', size: 4, color: INK });
  for (const [y, x0, x1] of [[330, 170, 235], [375, 135, 225], [420, 185, 240]]) st.push(stroke('fx', [[x0, y, .2], [(x0 + x1) / 2, y, 1], [x1, y, .4]], P.paper, 3)); // speed lines
  st.push(L('sun-ink'), L('sun')); // the sun with rays
  for (let k = 0; k < 7; k++) {
    const a = (k * 18 + 2) * Math.PI / 180, at = (r, da) => [pyRound(40 + r * Math.cos(a + da)), pyRound(30 + r * Math.sin(a + da))];
    st.push(pl('sun', [at(60, -.09), at(150, 0), at(60, .09)], P.gold));
  }
  st.push(ell('sun', 40, 30, 78, 78, P.gold), { tool: 'move_layer', layer: 'sun-ink', below: 'sun' }, { tool: 'layer_effect', effect: 'outline', layer: 'sun', targetLayer: 'sun-ink', size: 5, color: INK }, L('shimmer'));
  // heat marks: dark terracotta, thick, so they read on the pale tiles
  [[70, 520, 330], [190, 540, 260], [420, 200, 40], [560, 230, 30], [700, 500, 200], [820, 520, 290], [880, 330, 120], [330, 120, 10], [630, 540, 350]]
    .forEach(([x, y0, y1], i) => st.push(stroke('shimmer', wavy(x, y0, y1, 9, 70, i), P.sand_shade, 6, { smooth: true })));
  [[574, 445, 360], [594, 430, 350]].forEach(([x, y0, y1], i) => st.push(stroke('shimmer', wavy(x, y0, y1, 7, 60, i * 2 + 1, 24), P.paper, 6, { smooth: true }))); // steam off the drop
  st.push(...drop('m1', 760, 290, 20, 0, 3), ...drop('m2', 790, 330, 12, 0, 2), ...drop('m3', 812, 360, 6, 0, 2));
  save('p04', st);
}

// ---------------- p05: the Baron taps the jar (both figures whole) ----------------
{
  const JX = 330, JY = 345, JRX = 105, JRY = 130, BX = 580, BY = 520, BS = 1.1;
  const st = [L('set'), rr('set', 0, 0, 960, 540, 0, P.paper), pl('set', [[0, 478], [960, 478], [960, 540], [0, 540]], P.sand), stroke('set', [[0, 478], [960, 478]], INK, 4), // flat pale backdrop: wall and floor
    L('shelf'), rr('shelf', 0, 392, 960, 14, 4, P.terracotta), ...inkOutline('shelf', 4), L('bgjars')];
  for (const x of [40, 110, 600, 700, 800, 890]) st.push(rr('bgjars', x - 22, 335, 44, 57, 18, P.sky), rr('bgjars', x - 12, 322, 24, 16, 4, P.gold));
  st.push(...inkOutline('bgjars', 4));
  st.push(
    L('plinth'), rr('plinth', 190, 475, 280, 140, 14, P.terracotta), ...inkOutline('plinth', 6),
    L('plinth-shade', { clipToBelow: true }), rr('plinth-shade', 190, 475, 280, 140, 14, TS), erase('plinth-shade', rrect(180, 467, 275, 140, 14)),
    ...jar('j_', JX, JY, JRX, JRY),
    L('tag'), stroke('tag', [[JX - 20, JY - JRY - 20], [JX + 40, JY - JRY + 30]], INK, 3), rr('tag', JX + 30, JY - JRY + 22, 46, 58, 8, P.gold, { rotation: -10 }), ...inkOutline('tag', 4),
    L('tag-lines'), ell('tag-lines', JX + 54, JY - JRY + 42, 7, 7, INK), stroke('tag-lines', [[JX + 42, JY - JRY + 62], [JX + 66, JY - JRY + 58]], INK, 3), stroke('tag-lines', [[JX + 43, JY - JRY + 70], [JX + 64, JY - JRY + 66]], INK, 3),
    L('shadow'), ell('shadow', BX, BY + 6, 150, 18, P.sand_shade), L('cast'), place(S + 'baron-smug.png', { cx: BX, floorY: BY, scale: BS }), L('fx'));
  for (const [a, b] of [[[462, 392], [446, 372]], [[480, 404], [474, 376]], [[498, 412], [508, 388]]]) // tap burst at the glove
    st.push(stroke('fx', [a, b], P.gold, 7, { brush: 'ink' }), stroke('fx', [a, b], INK, 2));
  st.push({ tool: 'draw_text', layer: 'fx', text: 'tink!', x: 380, y: 44, size: 44, font: 'round', color: P.gold, outlineColor: INK, outlineWidth: 6, angle: -10 });
  save('p05', st);
}

// ---------------- p06: Mossy pours the drop onto the lid (she stands on a step, so the water falls from the drop's lip) ----------------
{
  const JX = 640, RX = 62, RY = 62, JY = 505 - RY, lidy = JY - RY - RY * 0.4, MX = 235, MS = 0.9, LY = 312, lipx = MX + 165 * MS, lipy = LY - 46 * MS;
  const st = [L('set'), rr('set', 0, 0, 960, 540, 0, P.terracotta), pl('set', [[0, 505], [960, 505], [960, 540], [0, 540]], P.sand), stroke('set', [[0, 505], [960, 505]], INK, 4), // flat backdrop: wall and floor
    L('step'), rr('step', 50, LY, 380, 300, 14, P.sand), ...inkOutline('step', 6),
    L('step-shade', { clipToBelow: true }), rr('step-shade', 50, LY, 380, 300, 14, P.sand_shade), erase('step-shade', rrect(40, LY - 12, 380, 300, 14)),
    ...shadowE('shadow', MX + 20, LY + 3, 130, 11, P.sand_shade), ...shadowE('shadow2', JX, 505 + 6, 100, 10, TS), ...jar('j_', JX, JY, RX, RY, 'wow'),
    L('cracks'), stroke('cracks', [[JX - 4, JY - RY + 6], [JX - 14, JY - RY + 24], [JX - 2, JY - RY + 38], [JX - 14, JY - RY + 56]], INK, 3),
    stroke('cracks', [[JX - 2, JY - RY + 38], [JX + 14, JY - RY + 48], [JX + 10, JY - RY + 64]], INK, 3),
    L('cast'), place(S + 'mossy-pour.png', { cx: MX, floorY: LY, scale: MS }), L('fx'),
    ...ribbon('fx', [[lipx, lipy], [JX - 70, lipy + 8], [JX - 4, lidy - 14]], 14, 10, P.rain)]; // a pour: it leaves the lip and only falls
  for (const [dx, dy, r] of [[-18, 30, 5], [20, 60, 4]]) st.push(...drop('pd' + dx, lipx + dx + 40, lipy + dy + 40, r + 3, 0, 3));
  st.push(...outlined('fx', [[JX - 40, lidy + 4], [JX - 48, lidy - 16], [JX - 28, lidy - 6], [JX - 18, lidy - 26], [JX - 6, lidy - 8], [JX + 7, lidy - 30], [JX + 19, lidy - 7], [JX + 36, lidy - 22], [JX + 37, lidy - 1], [JX + 52, lidy - 11], [JX + 42, lidy + 5]], P.rain));
  for (const [x, y] of [[JX + 100, lidy - 40], [JX - 40, lidy - 90]]) st.push(...star('fx', x, y, 18));
  save('p06', st);
}

// ---------------- p07: the chase (hero, thorns, rain only; rain is drawn after the hero so it is never hidden) ----------------
{
  const GY = 495, rnd = pyRandom(3), HX = 650, HY = 330, HR = 150; // hero body circle: keep rain off her face
  const st = [L('set'), rr('set', 0, 0, 960, 540, 0, P.terracotta), pl('set', [[0, 330], [960, 330], [960, 540], [0, 540]], P.sand), stroke('set', [[0, 330], [960, 330]], INK, 4),
    L('vines'), ...vine('vines', [[-60, 450], [40, 400], [150, 440], [250, 390], [330, 420]], { size: 42 }),
    L('vines2'), ...vine('vines2', [[-60, 250], [60, 200], [170, 250], [260, 215]], { size: 34 }),
    ...cloudPuff('cl1', 600, 70, 190), ...cloudPuff('cl2', 850, 60, 150),
    ...shadowE('shadow', 650, GY + 4, 150, 14, P.sand_shade), L('cast'), place(S + 'mossy-run.png', { cx: 650, floorY: GY, scale: 1.15 }), L('rain')];
  let n = 0;
  while (n < 12) { // streaks fall from the clouds on both sides of the hero and over her shoulders, ink edge under a rain core
    const x = rnd.randint(480, 950), y0 = rnd.randint(120, 300), ln = rnd.randint(46, 64);
    if (Math.hypot(x - HX, y0 + ln / 2 - HY) < HR + 10) continue;
    st.push(stroke('rain', [[x, y0], [x - 8, y0 + ln]], INK, 10, { brush: 'ink' }), stroke('rain', [[x, y0], [x - 8, y0 + ln]], P.rain, 6, { brush: 'ink' })); n++;
  }
  save('p07', st);
}

// ---------------- p08: the bell rings, everything greens ----------------
{
  const GY = 455, BCX = 684, BCY = 56;
  const st = [L('set'), img(S + 'set-sky-garden.png', 'set', -60, -20, 1024, 576), L('green'),
    pl('green', [[-10, 372], [120, 360], [300, 366], [480, 356], [596, 358], [606, 414], [764, 414], [766, 356], [880, 352], [970, 364], [970, 545], [-10, 545]], P.leaf),
    L('green-tex'), pl('green-tex', [[-10, 490], [300, 500], [600, 490], [970, 502], [970, 545], [-10, 545]], P.moss), L('grass')];
  let rnd = pyRandom(5);
  for (let i = 0; i < 30; i++) { const x = rnd.randint(0, 950), y = rnd.randint(385, 525); if (x > 300 && x < 740 && y < 470) continue; for (const dx of [-8, 0, 8]) st.push(stroke('grass', [[x + dx, y], [x + dx * 1.8, y - rnd.randint(14, 24)]], i % 2 ? P.moss : P.moss_shade, 5, { brush: 'ink' })); }
  st.push(L('sky-tint', { blendMode: 'multiply' }), { tool: 'draw_gradient', layer: 'sky-tint', shape: 'rectangle', x: 0, y: 0, width: 960, height: 350, color: P.sky_shade, opacity: 0.35 }, L('rain'));
  rnd = pyRandom(11);
  for (let i = 0; i < 60; i++) {
    const x = rnd.randint(0, 960), y0 = rnd.randint(150, 330), ln = rnd.randint(26, 40);
    st.push(stroke('rain', [[x + 8, y0], [x, y0 + ln]], P.rain, 4, { brush: 'ink' }));
  }
  st.push(...cloudPuff('cl1', 150, 70, 170), ...cloudPuff('cl2', 380, 50, 130), ...cloudPuff('cl3', 915, 90, 120), L('flowers')); rnd = pyRandom(9);
  for (let i = 0; i < 14; i++) { const x = rnd.randint(20, 940), y = rnd.randint(430, 520); if (x > 290 && x < 740 && y < 480) continue; st.push(stroke('flowers', [[x, y], [x, y + 14]], P.moss_shade, 3), ell('flowers', x, y, 7, 7, i % 2 ? P.gold : P.terracotta), ell('flowers', x, y, 3, 3, P.paper)); }
  st.push(L('shadow'), ell('shadow', 410, GY + 4, 120, 13, P.moss_shade), ell('shadow', 610, GY + 4, 85, 11, P.moss_shade),
    L('cast'), place(S + 'mossy-happy.png', { cx: 410, floorY: GY, scale: 0.62 }), img(S + 'drizzle-happy.png', 'cast', 610 - 119, GY - 286, 238, 298), L('ringfx'));
  for (let k = 0; k < 10; k++) { // gold ray spikes round the bell, ink outlined
    const a = (k * 36 + 90) * Math.PI / 180, at = (r, da) => [pyRound(BCX + r * Math.cos(a + da)), pyRound(BCY + r * 0.9 * Math.sin(a + da))];
    if (Math.sin(a) > 0.5) continue; // skip the rays that would point down into the tower
    st.push(...outlined('ringfx', [at(88, -.12), at(150, 0), at(88, .12)], P.gold));
  }
  for (const r of [96, 128]) for (const [a0, a1] of [[150, 210], [-30, 30]]) { // ring arcs: ink under, gold over
    const pts = arc(BCX, BCY + 20, r, a0, a1);
    st.push(stroke('ringfx', pts, INK, 11, { smooth: true }), stroke('ringfx', pts, P.gold, 5, { smooth: true }));
  }
  save('p08', st);
}
