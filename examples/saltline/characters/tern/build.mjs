// Tern: small cargo crawler, 2.4 m tall. Orthographic front / side / back sprites on shared guide lines.
// Run: node build.mjs   then: node ../../../../scripts/forge.mjs run <view>.scene.json
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { poly, fill, stroke } from '../../../../scripts/lib/kit.mjs';
import * as K from '../../../../scripts/lib/kit-real.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
// ---- shared guide lines: same canvas, same ground line, same scale in every view ----
const W = 1000, H = 660, CX = 500, GY = 612, HEIGHT_PX = 560, HEIGHT_M = 2.4, k = HEIGHT_PX / HEIGHT_M;
const X = (m) => CX + m * k, Y = (m) => GY - m * k;
const LIGHT = [X(9), Y(9)];                       // key from the top right
const KEY = '#ffc48a', FILL = '#4d6a8f', BOUNCE = '#c9654a';
const C = { signal: K.mix('#5a8a86', '#c7b8a8', 0.2), signalS: '#3a625f', rust: '#b3562f', rustS: '#7a3524', rubber: '#2b2d30', gold: '#ffb14a',
  lamp: '#bff3f2', sand: '#6f7d84', sandS: '#3f4d5a', strap: '#35412c', ink: '#2a2320', haze: '#c7b8a8', skyS: '#2f405f' };
const gal = '#9aa6aa'; // galvanised: sand lifted toward haze

const box = (x0, y0, x1, y1, r = 0.03) => K.roundedBoxPts(X(x0), Y(y1), (x1 - x0) * k, (y1 - y0) * k, r * k);
const P = (pts) => pts.map(([x, y]) => [K.round1 ? K.round1(x) : x, y]);
const mpoly = (arr) => arr.map(([x, y]) => [Math.round(X(x) * 10) / 10, Math.round(Y(y) * 10) / 10]);
const circ = (x, y, r, n = 40) => K.circlePts(X(x), Y(y), r * k, n);
const ln = (layer, a, color, w, op = 0.8, extra = {}) => stroke(layer, a.map(([x, y]) => [X(x), Y(y)]), color, w, { opacity: op, ...extra });

function build(view) {
  const b = new K.LayerBudget();
  const S = [];
  const add = (...s) => S.push(...s.flat());
  let seed = 10;

  // one hard-surface part: lit form, painted texture, rust, rim light; flattened after
  function part(name, pts, base, o = {}) {
    seed += 3;
    const bb = K.bbox(pts);
    add(K.litForm({ layer: name, points: pts, light: LIGHT, base, key: KEY, fill: FILL, mode: o.mode || 'linear', local: o.local ?? false, pad: o.pad ?? 0.1, shade: o.shade, core: o.core, highlight: o.highlight, budget: b }));
    if (o.bounce !== false) add(K.bounce({ layer: name + '-bn', points: pts, at: [bb.x0 + bb.w * 0.3, bb.y1], r: Math.max(bb.w, bb.h) * 0.55, color: BOUNCE, opacity: o.bounceOp ?? 0.28, budget: b }));
    if (o.streaks) add(K.paintTexture({ layer: name + '-t', region: pts, strokes: o.streaks, seed, sizes: [5, 12], angle: o.angle ?? 0, len: [30, 100], opacity: 0.8, strokeOpacity: 0.3, budget: b }));
    if (o.rust) {
      const R = o.rust, y0 = bb.y0 + bb.h * (R.from ?? 0.35), hh = bb.y1 - y0;
      add(b.layer(name + '-rust', { opacity: R.amt ?? 0.6, clipToBelow: true }));
      add({ tool: 'draw_texture', layer: name + '-rust', kind: 'clouds', scale: R.scale ?? 34, octaves: 4, threshold: (R.th ?? 0.6) + 0.07, contrast: 2.6, color: C.rust, opacity: 1, seed, shape: 'rectangle', x: bb.x0, y: y0, width: bb.w, height: hh });
      add(b.layer(name + '-pit', { opacity: 0.6, clipToBelow: true }));
      add({ tool: 'draw_texture', layer: name + '-pit', kind: 'clouds', scale: 12, octaves: 3, threshold: 0.68, contrast: 2.4, color: C.rustS, opacity: 1, seed: seed + 5, shape: 'rectangle', x: bb.x0, y: y0, width: bb.w, height: hh });
      add(b.layer(name + '-salt', { opacity: R.salt ?? 0.3, clipToBelow: true }));
      add({ tool: 'draw_texture', layer: name + '-salt', kind: 'clouds', scale: 50, octaves: 3, threshold: 0.55, contrast: 1.6, color: C.haze, opacity: 1, seed: seed + 9, shape: 'rectangle', x: bb.x0, y: bb.y0 + bb.h * 0.55, width: bb.w, height: bb.h * 0.45 });
    }
    if (o.rust && o.wear !== false) { // rust gathers at the bottom edge and runs down from seams: a few hard strokes, not an even scatter
      const R = K.rand(seed + 21), wl = name + '-wear';
      add(b.layer(wl, { opacity: 0.85, clipToBelow: true }));
      for (let i = 0; i < Math.max(5, Math.round(bb.w / 28)); i++) { const x = bb.x0 + R() * bb.w, w = 6 + R() * 26;
        add(stroke(wl, [[x, bb.y1 - 1], [x + w, bb.y1 - 1]], C.rustS, 5 + R() * 4, { opacity: 0.7 }), stroke(wl, [[x, bb.y1 - 6], [x + w * 0.8, bb.y1 - 6]], C.rust, 3, { opacity: 0.8 }));
        if (R() < 0.55) add(stroke(wl, [[x + w * 0.5, bb.y1 - 6], [x + w * 0.5 + 1, bb.y1 - 10 - R() * bb.h * 0.35]], C.rust, 1.6, { opacity: 0.6 })); }
    }
    if (o.rim !== false) add(K.rimLight({ layer: name + '-rim', points: pts, side: [1, -0.8], color: '#ffd9a8', width: o.rimW ?? 2.5, opacity: o.rimOp ?? 0.75, budget: b }));
    if (o.extra) add(o.extra(b));
    add(b.flatten());
  }
  const detail = (name, fn) => { add(b.layer(name)); add(fn()); add(b.flatten()); };
  const metalPart = (name, pts, base, o = {}) => { add(K.metal({ layer: name, points: pts, axis: o.axis || 'h', base, streaks: o.streaks ?? 120, seed: ++seed, spec: o.spec ?? true, budget: b })); if (o.rim !== false) add(K.rimLight({ layer: name + '-rim', points: pts, side: [1, -0.8], color: '#fff0d0', width: 2, opacity: 0.8, budget: b })); add(b.flatten()); };
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  // soft alpha bloom (no hard disc edge): warm core fading to nothing; secondary lights stay small and dim so the work lamp is the one focus
  const glow = (layer, x, y, r, color = C.gold, inten = 0.8) => { const [cr, cg, cb] = rgb(color), a = Math.min(1, inten);
    return { tool: 'draw_gradient', layer, type: 'radial', cx: X(x), cy: Y(y), r: r * 0.8, r0: 0, stops: [{ offset: 0, color: [cr, cg, cb, Math.round(255 * a * 0.7)] }, { offset: 0.3, color: [cr, cg, cb, Math.round(255 * a * 0.28)] }, { offset: 1, color: [cr, cg, cb, 0] }] }; };
  const rivets = (layer, pts, r = 1.6) => pts.flatMap(([x, y]) => [fill(layer, { shape: 'ellipse', cx: X(x) + 0.8, cy: Y(y) + 1, rx: r, ry: r }, '#16181c', { opacity: 0.45 }), fill(layer, { shape: 'ellipse', cx: X(x), cy: Y(y), rx: r, ry: r }, '#e8d2b0', { opacity: 0.55 })]);

  // ---- ground: hard cast shadow from the top-right key, tight at the contact, wide and soft away from it ----
  // The sprite stays inside its own width (side +-1.55 m, ends +-1.1 m), so the sheet scale does not change.
  const sx = view === 'side' ? 1.38 : 1.0, sxr = view === 'side' ? 1.38 : 0.95;
  const gp = (pts) => pts.map(([x, y]) => [X(x), GY - y * k]);
  add(b.layer('cast-far', { opacity: 0.55 }));
  add(fill('cast-far', poly(gp([[-sx, 0.0], [sxr, 0.0], [sxr - 0.1, -0.09], [-sx, -0.2], [-sx + 0.02, -0.1]])), '#1b1a26'));
  add({ tool: 'adjust_layer', layer: 'cast-far', blur: 14 });
  add(b.layer('cast-near', { opacity: 0.9 }));
  add(fill('cast-near', poly(gp([[-sx + 0.06, 0.0], [sxr, 0.0], [sxr - 0.04, -0.035], [-sx + 0.1, -0.06]])), '#0d0c14'));
  add({ tool: 'adjust_layer', layer: 'cast-near', blur: 4 });
  add(b.flatten());

  if (view === 'side') sideView(); else if (view === 'front') endView(true); else endView(false);

  // ============ SIDE (facing right; the near side is the machine's right) ============
  function sideView() {
    // cargo body
    const cargo = box(-1.4, 0.7, 0.35, 1.32, 0.035);
    part('cargo', cargo, C.signal, { streaks: 70, angle: 0, rust: { from: 0.45, amt: 0.7, th: 0.56, salt: 0.35 } });
    const lid = box(-1.44, 1.31, 0.38, 1.4, 0.03);
    part('lid', lid, C.signal, { streaks: 12, rust: { from: 0.0, amt: 0.55, th: 0.6 } });
    detail('cargo-d', () => [
      // panel ribs, strap channels, rivets, dents
      ...[-1.1, -0.78, -0.46, -0.14].map((x) => ln('cargo-d', [[x, 0.72], [x, 1.3]], C.signalS, 3, 0.5)),
      ...[-1.1, -0.78, -0.46, -0.14].map((x) => ln('cargo-d', [[x + 0.012, 0.72], [x + 0.012, 1.3]], '#d6f0ea', 1.2, 0.3)),
      ln('cargo-d', [[-1.4, 0.74], [0.35, 0.74]], '#15181c', 2.2, 0.6), ln('cargo-d', [[-1.4, 1.29], [0.35, 1.29]], '#15181c', 2, 0.45),
      ...rivets('cargo-d', [-1.36, -1.1, -0.78, -0.46, -0.14, 0.31].flatMap((x) => [[x, 0.78], [x, 1.25]])),
    ]);
    // cargo straps (woven nylon) with chrome buckles
    for (const [i, y] of [[0, 0.9], [1, 1.14]]) {
      part('strap' + i, box(-1.4, y - 0.035, 0.35, y + 0.035, 0.01), C.strap, { streaks: 30, angle: 0, bounce: false, wear: false, rust: { from: 0.0, amt: 0.2, th: 0.62, salt: 0.15 }, rim: false,
        extra: () => [b.layer('weave' + i, { blendMode: 'overlay', clipToBelow: true, opacity: 0.6 }), ...Array.from({ length: 62 }, (_, j) => stroke('weave' + i, [[X(-1.4) + j * 7, Y(y - 0.035)], [X(-1.4) + j * 7 + 2, Y(y + 0.035)]], j % 2 ? '#ffffff' : '#000000', 1.4, { opacity: 0.35 }))] });
    }
    metalPart('buckle0', box(-0.62, 0.86, -0.5, 0.94, 0.012), '#aab4b8', { axis: 'v', streaks: 20 });
    metalPart('buckle1', box(-0.98, 1.1, -0.86, 1.18, 0.012), '#aab4b8', { axis: 'v', streaks: 20 });
    // tail lamp
    part('tail', box(-1.43, 0.8, -1.38, 0.95, 0.01), C.rust, { bounce: false, rim: false, extra: () => [glow('tail', -1.42, 0.88, 16, '#ff7a4a', 0.3)] });

    // cab
    const cab = mpoly([[0.35, 0.72], [1.4, 0.72], [1.44, 0.98], [1.34, 1.14], [1.0, 1.55], [0.35, 1.55]]);
    part('cab', cab, C.signal, { mode: 'linear', streaks: 60, angle: -0.4, rust: { from: 0.55, amt: 0.65, th: 0.58, salt: 0.3 } });
    const visor = mpoly([[0.33, 1.55], [1.06, 1.55], [1.12, 1.6], [0.33, 1.6]]);
    part('visor', visor, C.signal, { bounce: false, rust: { from: 0.0, amt: 0.4, th: 0.62 } });
    const glass = mpoly([[0.47, 1.17], [0.47, 1.47], [0.94, 1.47], [1.22, 1.16]]);
    part('glass', glass, C.skyS, { shade: '#1a2438', core: '#141b2b', highlight: C.lamp, bounce: false, rim: false, extra: () => [
      b.layer('glint', { blendMode: 'screen', clipToBelow: true, opacity: 0.55 }),
      fill('glint', poly(mpoly([[0.47, 1.47], [0.94, 1.47], [1.06, 1.33], [0.47, 1.33]])), '#7ea0cc', { opacity: 0.4 }), stroke('glint', [[X(0.47), Y(1.33)], [X(1.06), Y(1.33)]], '#e9f4ff', 1.5, { opacity: 0.8 }), stroke('glint', [[X(0.6), Y(1.45)], [X(0.9), Y(1.2)]], C.lamp, 16, { opacity: 0.45 }), stroke('glint', [[X(0.98), Y(1.44)], [X(1.18), Y(1.25)]], C.lamp, 7, { opacity: 0.4 })] });
    detail('cab-d', () => [
      ln('cab-d', [[0.47, 1.17], [0.47, 1.47], [0.94, 1.47], [1.22, 1.16], [0.47, 1.17]], '#14161a', 3.5, 0.85),
      ln('cab-d', [[0.47, 1.2], [1.2, 1.2]], '#d6f0ea', 1.2, 0.3),
      // door seam and handle
      ln('cab-d', [[0.62, 1.15], [0.62, 0.74]], '#15181c', 2.2, 0.7), ln('cab-d', [[1.02, 1.1], [1.02, 0.74]], '#15181c', 2.2, 0.7), ln('cab-d', [[0.62, 0.74], [1.02, 0.74]], '#15181c', 1.8, 0.5),
      ln('cab-d', [[0.7, 1.05], [0.82, 1.05]], '#e8d2b0', 3.5, 0.8), ln('cab-d', [[0.7, 1.04], [0.82, 1.04]], '#15181c', 1.2, 0.7),
      ln('cab-d', [[1.12, 0.78], [1.4, 0.78]], '#15181c', 2, 0.4), ln('cab-d', [[1.12, 0.84], [1.42, 0.84]], '#15181c', 2, 0.4),
      ...rivets('cab-d', [[0.4, 0.78], [0.4, 1.5], [1.34, 0.78]]),
    ]);
    // headlamp on the nose (side view: a small bump)
    metalPart('nose-lamp', box(1.38, 0.86, 1.47, 1.0, 0.03), '#b8c2c4', { axis: 'v', streaks: 20 });
    detail('nose-glow', () => [fill('nose-glow', { shape: 'ellipse', cx: X(1.465), cy: Y(0.93), rx: 3, ry: 8 }, C.lamp), glow('nose-glow', 1.47, 0.93, 16, C.gold, 0.35)]);

    // mast (behind the lamp bracket, in front of the cargo): galvanised tube, bracket, crossbars, guy wires
    detail('guy', () => [ln('guy', [[0.16, 1.95], [-0.5, 1.4]], '#15181c', 1.4, 0.7), ln('guy', [[0.16, 1.95], [0.6, 1.57]], '#15181c', 1.4, 0.7)]);
    part('mast-plate', box(0.04, 1.3, 0.28, 1.4, 0.015), C.sandS, { bounce: false, streaks: 10, rust: { from: 0.2, amt: 0.5, th: 0.6 } });
    metalPart('mast', box(0.13, 1.38, 0.19, 2.2, 0.025), gal, { axis: 'h', streaks: 80 });
    metalPart('mast-top', box(0.15, 2.2, 0.17, 2.4, 0.01), gal, { axis: 'h', streaks: 10, spec: false });
    metalPart('mast-bar1', box(-0.08, 1.9, 0.4, 1.94, 0.015), gal, { axis: 'v', streaks: 30 });
    metalPart('mast-bar2', box(0.0, 2.1, 0.32, 2.13, 0.012), gal, { axis: 'v', streaks: 20 });
    detail('mast-d', () => [...[1.9, 2.1].flatMap((y) => [-0.06, 0.38].map((x) => fill('mast-d', { shape: 'ellipse', cx: X(y === 1.9 ? x : (x < 0 ? 0.0 : 0.32)), cy: Y(y + 0.02), rx: 3, ry: 4 }, C.lamp, { opacity: 0.8 }))), glow('mast-d', 0.16, 2.4, 12, '#ff7a4a', 0.3)]);

    // lamp: roof bracket, chrome housing, glass lens, warm glow
    part('lamp-br', box(0.86, 1.6, 1.02, 1.66, 0.01), C.sandS, { bounce: false, rim: false });
    metalPart('lamp', box(0.84, 1.64, 1.2, 1.8, 0.06), '#b8c2c4', { axis: 'v', streaks: 80 });
    detail('lamp-d', () => [glow('lamp-d', 1.24, 1.72, 55, C.gold, 0.55), fill('lamp-d', { shape: 'ellipse', cx: X(1.2), cy: Y(1.72), rx: 5, ry: 0.065 * k }, '#8fd2cf'), fill('lamp-d', { shape: 'ellipse', cx: X(1.2), cy: Y(1.72), rx: 2.5, ry: 0.04 * k }, C.lamp)]);

    // track guard (salt-rusted steel) with lip
    const guard = mpoly([[-1.5, 0.6], [-1.5, 0.72], [-1.38, 0.78], [1.25, 0.78], [1.46, 0.73], [1.53, 0.6]]);
    part('guard', guard, C.rust, { streaks: 40, rust: { from: 0.0, amt: 0.5, th: 0.5, scale: 22, salt: 0.5 }, rimOp: 0.9 });
    detail('guard-d', () => [ln('guard-d', [[-1.46, 0.62], [1.5, 0.62]], '#1a1210', 3, 0.6), ...rivets('guard-d', [-1.3, -0.7, 0, 0.7, 1.3].map((x) => [x, 0.7]), 2),
      ...[-1.0, 0.2, 0.9].map((x) => stroke('guard-d', [[X(x), Y(0.62)], [X(x + 0.01), Y(0.46)]], C.rustS, 2.5, { opacity: 0.4 }))]);

    // track: rubber band, frame, road wheels, sprockets, cleats
    track(-1.45, 1.45);
  }

  function track(xl, xr) { // side-view crawler track
    const yb = 0, yt = 0.62, r = (yt - yb) / 2, cy = (yb + yt) / 2;
    const band = K.capsulePts([X(xl + r), Y(cy)], [X(xr - r), Y(cy)], r * k, r * k, 14);
    part('trk', band, C.rubber, { streaks: 50, bounce: false, rim: true, rimOp: 0.5, shade: '#202226', core: '#121316', mode: 'linear', rust: { from: 0.4, amt: 0.2, th: 0.62, salt: 0.5 } });
    // cleats around the perimeter
    detail('trk-cleats', () => {
      const out = [], ro = r * k, ri = (r - 0.075) * k, cx0 = X(xl + r), cx1 = X(xr - r), cyp = Y(cy);
      const pushC = (px, py, nx, ny, lit) => { out.push(stroke('trk-cleats', [[px, py], [px - nx * (ro - ri), py - ny * (ro - ri)]], '#0c0d0f', 3, { opacity: 0.8 })); out.push(stroke('trk-cleats', [[px + ny * 1.6, py - nx * 1.6], [px - nx * (ro - ri) * 0.6 + ny * 1.6, py - ny * (ro - ri) * 0.6 - nx * 1.6]], lit, 1.4, { opacity: 0.35 })); };
      const step = 0.085 * k;
      for (let x = cx0; x <= cx1; x += step) { pushC(x, cyp - ro, 0, -1, '#e6d3b8'); pushC(x, cyp + ro, 0, 1, '#8a8f98'); }
      const na = 11;
      for (let i = 1; i < na; i++) { const a = -Math.PI / 2 + (i / na) * Math.PI; pushC(cx1 + Math.cos(a) * ro, cyp + Math.sin(a) * ro, Math.cos(a), Math.sin(a), '#e6d3b8'); pushC(cx0 - Math.cos(a) * ro, cyp + Math.sin(a) * ro, -Math.cos(a), Math.sin(a), '#8a8f98'); }
      return out;
    });
    // inner frame + wheels
    const inner = K.capsulePts([X(xl + r), Y(cy)], [X(xr - r), Y(cy)], (r - 0.08) * k, (r - 0.08) * k, 14);
    part('trk-frame', inner, C.sandS, { shade: '#262c34', core: '#13171c', bounce: false, rim: false, streaks: 30, mode: 'linear', rust: { from: 0.2, amt: 0.35, th: 0.6, salt: 0.1 } });
    const wx = [xl + r, -0.85, -0.45, -0.05, 0.35, 0.75, xr - r];
    for (let i = 0; i < wx.length; i++) {
      const big = i === 0 || i === wx.length - 1, rr = big ? 0.19 : 0.105;
      part('wheel' + i, circ(wx[i], cy, rr), big ? '#7e8a8d' : C.sand, { mode: 'radial', local: true, bounce: false, rimOp: 0.6, rust: i % 2 ? { from: 0, amt: 0.5, th: 0.55, salt: 0.1 } : undefined });
    }
    detail('wheel-d', () => wx.flatMap((x, i) => { const big = i === 0 || i === wx.length - 1; return [fill('wheel-d', { shape: 'ellipse', cx: X(x), cy: Y(cy), rx: (big ? 0.075 : 0.04) * k, ry: (big ? 0.075 : 0.04) * k }, '#15171a', { opacity: 0.9 }), fill('wheel-d', { shape: 'ellipse', cx: X(x) + 1, cy: Y(cy) - 1, rx: (big ? 0.035 : 0.017) * k, ry: (big ? 0.035 : 0.017) * k }, '#d8c8aa', { opacity: 0.6 })]; }));
  }

  // ============ FRONT / BACK (orthographic, the machine centred on the guide) ============
  function endView(front) {
    // belly between the tracks
    part('belly', box(-0.64, 0.14, 0.64, 0.74, 0.02), C.sandS, { shade: '#232a32', core: '#0e1217', highlight: '#7a8a92', bounce: false, rim: false, mode: 'linear', streaks: 40, rust: { from: 0.3, amt: 0.5, th: 0.58, salt: 0.2 } });
    detail('belly-d', () => [
      ...[0.3, 0.42, 0.54, 0.66].map((y) => ln('belly-d', [[-0.62, y], [0.62, y]], '#0a0c0f', 3, 0.7)),
      ...[0.3, 0.42, 0.54, 0.66].map((y) => ln('belly-d', [[-0.62, y + 0.012], [0.62, y + 0.012]], '#9fb0b4', 1.2, 0.25)),
      // axle hubs, a drive shaft boss and tow shackles
      ...[-0.5, 0.5].flatMap((x) => [fill('belly-d', { shape: 'ellipse', cx: X(x), cy: Y(0.36), rx: 0.075 * k, ry: 0.075 * k }, '#0e1013', { opacity: 0.9 }), fill('belly-d', { shape: 'ellipse', cx: X(x), cy: Y(0.36), rx: 0.04 * k, ry: 0.04 * k }, '#8a969a', { opacity: 0.85 })]),
      fill('belly-d', { shape: 'ellipse', cx: X(0), cy: Y(0.42), rx: 0.11 * k, ry: 0.11 * k }, '#0e1013', { opacity: 0.85 }), fill('belly-d', { shape: 'ellipse', cx: X(0), cy: Y(0.42), rx: 0.065 * k, ry: 0.065 * k }, '#59676d', { opacity: 0.9 }),
      ...[-0.3, 0.3].map((x) => ln('belly-d', [[x, 0.2], [x, 0.3], [x + 0.05, 0.3]], C.rust, 5, 0.9)),
    ]);
    // cargo body (wider than the cab, behind it)
    const sign = front ? 1 : 1;
    void sign;
    part('cargo', box(-0.86, 0.7, 0.86, 1.32, 0.035), C.signal, { streaks: 60, rust: { from: 0.45, amt: 0.7, th: 0.56, salt: 0.35 } });
    part('lid', box(-0.9, 1.31, 0.9, 1.4, 0.03), C.signal, { streaks: 10, rust: { from: 0.0, amt: 0.55, th: 0.6 } });
    if (!front) rearDoor();
    // straps run round the cargo (horizontal bands)
    for (const [i, y] of [[0, 0.9], [1, 1.14]]) part('strap' + i, box(-0.86, y - 0.035, 0.86, y + 0.035, 0.01), C.strap, { wear: false, streaks: 20, bounce: false, rim: false, rust: { from: 0, amt: 0.2, th: 0.62, salt: 0.15 } });
    detail('cargo-d', () => [ln('cargo-d', [[-0.86, 0.74], [0.86, 0.74]], '#15181c', 2.2, 0.55), ln('cargo-d', [[-0.86, 1.29], [0.86, 1.29]], '#15181c', 2, 0.4), ...rivets('cargo-d', [-0.82, 0.82].flatMap((x) => [[x, 0.78], [x, 1.25]]))]);
    for (const [i, x] of [[0, -0.5], [1, 0.5]]) metalPart('buckle' + i, box(x - 0.06, 0.86, x + 0.06, 0.94, 0.012), '#aab4b8', { axis: 'v', streaks: 20 });
    // cab
    if (front) frontCab(); else backCab();
    // mast, on the machine's right: viewer's left from the front, right from the back
    const mx = front ? -0.7 : 0.7;
    detail('guy', () => [ln('guy', [[mx, 1.95], [mx + (front ? 0.2 : -0.2), 1.42]], '#15181c', 1.4, 0.6)]);
    part('mast-plate', box(mx - 0.1, 1.4, mx + 0.1, 1.45, 0.012), C.sandS, { bounce: false, streaks: 10, rust: { from: 0.1, amt: 0.5, th: 0.6 } });
    metalPart('mast', box(mx - 0.03, 1.44, mx + 0.03, 2.2, 0.025), gal, { axis: 'h', streaks: 70 });
    metalPart('mast-top', box(mx - 0.01, 2.2, mx + 0.01, 2.4, 0.01), gal, { axis: 'h', streaks: 6, spec: false });
    metalPart('mast-bar1', box(mx - 0.22, 1.9, mx + 0.22, 1.94, 0.015), gal, { axis: 'v', streaks: 30 });
    metalPart('mast-bar2', box(mx - 0.15, 2.1, mx + 0.15, 2.13, 0.012), gal, { axis: 'v', streaks: 20 });
    detail('mast-d', () => [mx - 0.2, mx + 0.2].map((x) => fill('mast-d', { shape: 'ellipse', cx: X(x), cy: Y(1.94), rx: 3, ry: 4 }, C.lamp, { opacity: 0.8 })).concat([glow('mast-d', mx, 2.4, 12, '#ff7a4a', 0.3)]));
    // roof lamp, centred
    lampEnd(front);
    // track guards and tracks on each side
    for (const s of [-1, 1]) {
      part('guard' + s, box(s > 0 ? 0.56 : -1.14, 0.6, s > 0 ? 1.14 : -0.56, 0.78, 0.04), C.rust, { streaks: 30, rust: { from: 0, amt: 0.5, th: 0.5, scale: 22, salt: 0.5 }, rimOp: 0.9 });
      endTrack(s);
    }
    detail('guard-d', () => [-1, 1].flatMap((s) => [ln('guard-d', [[s * 0.58, 0.62], [s * 1.12, 0.62]], '#1a1210', 3, 0.6), ...rivets('guard-d', [[s * 0.64, 0.72], [s * 1.06, 0.72]], 2)]));
  }

  function endTrack(s) {
    const x0 = s > 0 ? 0.62 : -1.07, x1 = s > 0 ? 1.07 : -0.62, pts = box(x0, 0, x1, 0.62, 0.07);
    part('trk' + s, pts, C.rubber, { streaks: 40, bounce: false, rimOp: 0.5, shade: '#202226', core: '#121316', rust: { from: 0.4, amt: 0.2, th: 0.62, salt: 0.5 } });
    detail('trk-d' + s, () => {
      const o = [];
      for (let y = 0.03; y < 0.6; y += 0.062) { o.push(ln('trk-d' + s, [[x0 + 0.02, y], [x1 - 0.02, y]], '#0c0d0f', 3.2, 0.8)); o.push(ln('trk-d' + s, [[x0 + 0.03, y + 0.012], [x1 - 0.03, y + 0.012]], '#e6d3b8', 1.2, 0.28)); }
      o.push(ln('trk-d' + s, [[x0 + 0.05, 0.05], [x0 + 0.05, 0.58]], '#0c0d0f', 2, 0.5), ln('trk-d' + s, [[x1 - 0.05, 0.05], [x1 - 0.05, 0.58]], '#0c0d0f', 2, 0.5));
      return o;
    });
  }

  function frontCab() {
    part('cab', mpoly([[-0.58, 0.72], [0.58, 0.72], [0.58, 1.4], [0.5, 1.55], [-0.5, 1.55], [-0.58, 1.4]]), C.signal, { streaks: 50, angle: 1.4, rust: { from: 0.55, amt: 0.65, th: 0.58, salt: 0.3 } });
    part('visor', box(-0.63, 1.53, 0.63, 1.6, 0.025), C.signal, { bounce: false, rust: { from: 0.0, amt: 0.4, th: 0.62 } });
    part('glass', mpoly([[-0.46, 1.1], [0.46, 1.1], [0.42, 1.46], [-0.42, 1.46]]), C.skyS, { shade: '#1a2438', core: '#141b2b', highlight: C.lamp, bounce: false, rim: false, extra: () => [
      b.layer('glint', { blendMode: 'screen', clipToBelow: true, opacity: 0.55 }),
      fill('glint', poly(mpoly([[-0.42, 1.46], [0.42, 1.46], [0.44, 1.3], [-0.45, 1.3]])), '#7ea0cc', { opacity: 0.4 }), stroke('glint', [[X(-0.45), Y(1.3)], [X(0.44), Y(1.3)]], '#e9f4ff', 1.5, { opacity: 0.8 }), stroke('glint', [[X(0.1), Y(1.45)], [X(0.4), Y(1.14)]], C.lamp, 18, { opacity: 0.45 }), stroke('glint', [[X(-0.2), Y(1.45)], [X(0.0), Y(1.2)]], C.lamp, 7, { opacity: 0.35 })] });
    // bumper bar
    part('bumper', box(-0.66, 0.72, 0.66, 0.8, 0.03), C.rustS, { bounce: false, streaks: 20, rust: { from: 0, amt: 0.6, th: 0.5, salt: 0.4 } });
    // headlamps
    for (const x of [-0.4, 0.4]) metalPart('hl' + x, circ(x, 0.93, 0.075, 28), '#b8c2c4', { axis: 'v', streaks: 40, spec: false });
    detail('cab-d', () => [
      ln('cab-d', [[-0.46, 1.1], [0.46, 1.1], [0.42, 1.46], [-0.42, 1.46], [-0.46, 1.1]], '#14161a', 3.5, 0.85), ln('cab-d', [[0, 1.1], [0, 1.46]], '#14161a', 3, 0.8),
      ...[0.82, 0.87, 0.92, 0.97, 1.02].map((y) => ln('cab-d', [[-0.26, y], [0.26, y]], '#101214', 3, 0.8)), ...[0.82, 0.87, 0.92, 0.97, 1.02].map((y) => ln('cab-d', [[-0.26, y - 0.012], [0.26, y - 0.012]], '#d6f0ea', 1, 0.25)),
      ...[-0.4, 0.4].flatMap((x) => [glow('cab-d', x, 0.93, 26, C.gold, 0.45), fill('cab-d', { shape: 'ellipse', cx: X(x), cy: Y(0.93), rx: 0.052 * k, ry: 0.052 * k }, '#8fd2cf'), fill('cab-d', { shape: 'ellipse', cx: X(x - 0.01), cy: Y(0.945), rx: 0.03 * k, ry: 0.03 * k }, C.lamp)]),
      ...rivets('cab-d', [[-0.54, 0.78], [0.54, 0.78], [-0.54, 1.5], [0.54, 1.5]]),
    ]);
  }

  function backCab() { // only the cab's rear and roof show above the cargo
    part('cab', mpoly([[-0.58, 1.3], [0.58, 1.3], [0.58, 1.4], [0.5, 1.55], [-0.5, 1.55], [-0.58, 1.4]]), C.signal, { streaks: 30, angle: 0, rust: { from: 0.1, amt: 0.6, th: 0.58, salt: 0.3 } });
    part('visor', box(-0.63, 1.53, 0.63, 1.6, 0.025), C.signal, { bounce: false, rust: { from: 0.0, amt: 0.4, th: 0.62 } });
    detail('cab-d', () => [ln('cab-d', [[-0.4, 1.42], [0.4, 1.42]], '#14161a', 2, 0.5), ...rivets('cab-d', [[-0.54, 1.5], [0.54, 1.5]])]);
  }

  function rearDoor() {
    detail('door-d', () => [
      ln('door-d', [[0, 0.72], [0, 1.3]], '#101214', 4, 0.8), ln('door-d', [[0.012, 0.72], [0.012, 1.3]], '#d6f0ea', 1.4, 0.3),
      ln('door-d', [[-0.8, 0.76], [-0.8, 1.27], [0.8, 1.27], [0.8, 0.76], [-0.8, 0.76]], '#15181c', 2, 0.45),
      ...[-0.8, 0.8].flatMap((x) => [0.84, 1.22].map((y) => ln('door-d', [[x - 0.04 * Math.sign(x), y], [x - 0.12 * Math.sign(x), y]], '#15181c', 5, 0.8))),
    ]);
    for (const [i, x] of [[0, -0.12], [1, 0.12]]) metalPart('latch' + i, box(x - 0.025, 0.95, x + 0.025, 1.12, 0.012), '#aab4b8', { axis: 'h', streaks: 20, spec: false });
    for (const [i, x] of [[0, -0.72], [1, 0.72]]) { part('tail' + i, box(x - 0.06, 0.78, x + 0.06, 0.88, 0.02), C.rust, { bounce: false, rim: false }); }
    detail('tail-g', () => [-0.72, 0.72].flatMap((x) => [fill('tail-g', { shape: 'ellipse', cx: X(x), cy: Y(0.83), rx: 5, ry: 5 }, '#ffb08a', { opacity: 0.9 }), glow('tail-g', x, 0.83, 26, '#ff7a4a', 0.4)]));
  }

  function lampEnd(front) {
    part('lamp-br', box(-0.07, 1.58, 0.07, 1.64, 0.01), C.sandS, { bounce: false, rim: false });
    metalPart('lamp', front ? circ(0, 1.72, 0.115, 36) : box(-0.115, 1.64, 0.115, 1.8, 0.05), '#b8c2c4', { axis: front ? 'v' : 'h', streaks: 60, spec: false });
    if (front) detail('lamp-d', () => [glow('lamp-d', 0, 1.72, 62, C.gold, 0.6), fill('lamp-d', { shape: 'ellipse', cx: X(0), cy: Y(1.72), rx: 0.085 * k, ry: 0.085 * k }, '#16181c'), fill('lamp-d', { shape: 'ellipse', cx: X(0), cy: Y(1.72), rx: 0.07 * k, ry: 0.07 * k }, '#8fd2cf'), fill('lamp-d', { shape: 'ellipse', cx: X(-0.012), cy: Y(1.735), rx: 0.04 * k, ry: 0.04 * k }, C.lamp), fill('lamp-d', { shape: 'ellipse', cx: X(-0.02), cy: Y(1.745), rx: 0.016 * k, ry: 0.016 * k }, '#f4fffd')]);
    else detail('lamp-d', () => [ln('lamp-d', [[-0.06, 1.72], [0.06, 1.72]], '#16181c', 2, 0.5), ...rivets('lamp-d', [[0, 1.72]], 2.5)]);
  }

  // ---- finish (all clipped to the sprite, so the ground stays transparent) ----
  const LAMP = view === 'side' ? [1.24, 1.72] : [0, 1.72];
  add({ tool: 'adjust_layer', blur: 0.9 }); // every edge a touch soft; the lamp is redrawn hard on top at the end
  // 0 cast shadows ON the body: the key is top right, so every overhang throws a hard wedge down and to the left
  {
    const wedge = (x0, x1, yTop, drop) => [[x0, yTop], [x1, yTop], [x1 - drop * 0.9, yTop - drop], [x0 - drop * 0.9, yTop - drop]];
    const sh = view === 'side'
      ? [wedge(-1.4, 0.35, 1.31, 0.1), wedge(0.35, 1.06, 1.55, 0.09), wedge(-1.5, 1.4, 0.6, 0.15), wedge(0.04, 0.28, 1.3, 0.07), wedge(0.84, 1.2, 1.6, 0.05)]
      : [wedge(-0.9, 0.9, 1.31, 0.1), wedge(-0.63, 0.63, 1.53, 0.09), wedge(-1.14, -0.56, 0.6, 0.14), wedge(0.56, 1.14, 0.6, 0.14), wedge(-0.86, 0.86, 0.9 + 0.035, 0.03), wedge(-0.115, 0.115, 1.58, 0.05)];
    add(b.layer('body-cast', { blendMode: 'multiply', opacity: 0.8, clipToBelow: true }));
    for (const p of sh) add(fill('body-cast', poly(mpoly(p)), '#2a3350', { opacity: 0.85 }));
    add({ tool: 'adjust_layer', layer: 'body-cast', blur: 3 });
  }
  // 0b depth: salt haze lifts and cools what is far or low (tail end in the side view, the tracks in the end views)
  add(b.layer('haze', { blendMode: 'normal', opacity: 0.8, clipToBelow: true }));
  if (view === 'side') add({ tool: 'draw_gradient', layer: 'haze', type: 'linear', x0: X(-1.55), y0: GY, x1: X(0.9), y1: GY,
    stops: [{ offset: 0, color: [190, 182, 176, 120] }, { offset: 0.5, color: [190, 182, 176, 50] }, { offset: 1, color: [190, 182, 176, 0] }] });
  else add({ tool: 'draw_gradient', layer: 'haze', type: 'linear', x0: X(0), y0: GY, x1: X(0), y1: Y(1.1),
    stops: [{ offset: 0, color: [199, 184, 168, 130] }, { offset: 0.5, color: [199, 184, 168, 40] }, { offset: 1, color: [199, 184, 168, 0] }] });
  // 1 core shadow: key from the top right, so the body turns away to the lower left. A terminator band (not a soft blur), cool fill inside it.
  const KX = view === 'side' ? 1.3 : 1.0;
  add(b.layer('core-shadow', { blendMode: 'multiply', opacity: 0.9, clipToBelow: true }));
  add({ tool: 'draw_gradient', layer: 'core-shadow', type: 'linear', x0: X(KX), y0: Y(2.0), x1: X(-KX), y1: Y(0.25),
    stops: [{ offset: 0, color: '#ffffff' }, { offset: 0.4, color: '#ffffff' }, { offset: 0.52, color: '#a4b0cc' }, { offset: 0.8, color: '#6c7ca4' }, { offset: 1, color: '#46567e' }] });
  // 2 key light: warm screen from the top right, strongest on the roof and the right-facing faces
  add(b.layer('key-wash', { blendMode: 'screen', opacity: 0.85, clipToBelow: true }));
  add({ tool: 'draw_gradient', layer: 'key-wash', type: 'linear', x0: X(KX), y0: Y(1.9), x1: X(-0.2 * KX), y1: Y(0.9),
    stops: [{ offset: 0, color: [255, 200, 140, 235] }, { offset: 0.45, color: [240, 150, 100, 100] }, { offset: 1, color: [201, 101, 74, 0] }] });
  // 3 the work lamp lights the cab: a hot spill that dies fast with distance (roof, visor, glass top, cargo lid beside it)
  add(b.layer('lamp-spill', { blendMode: 'screen', opacity: 0.9, clipToBelow: true }));
  add({ tool: 'draw_gradient', layer: 'lamp-spill', type: 'radial', cx: X(LAMP[0]), cy: Y(LAMP[1]) + 6, r: 0.95 * k, r0: 0,
    stops: [{ offset: 0, color: [255, 224, 170, 255] }, { offset: 0.22, color: [255, 190, 110, 190] }, { offset: 0.55, color: [255, 150, 80, 60] }, { offset: 1, color: [255, 140, 80, 0] }] });
  // 4 value falloff: the far, low end sits back, but the body stays lighter than the tracks
  add(b.layer('falloff', { blendMode: 'multiply', opacity: 0.8, clipToBelow: true }));
  add({ tool: 'draw_gradient', layer: 'falloff', type: 'radial', cx: X(LAMP[0]), cy: Y(LAMP[1]), r: 700, r0: 90,
    stops: [{ offset: 0, color: '#ffffff' }, { offset: 0.5, color: '#e6e9f0' }, { offset: 1, color: '#aab4cf' }] });
  // 5 rubber and tracks drop to near-black under their own multiply so they never read as the same mass as the teal body
  add(b.layer('rubber-down', { blendMode: 'multiply', opacity: 0.75, clipToBelow: true }));
  add(fill('rubber-down', poly([[0, Y(0.62)], [W, Y(0.62)], [W, GY + 4], [0, GY + 4]]), '#6a6f80'));
  add(b.layer('grain', { blendMode: 'overlay', opacity: 0.1, clipToBelow: true }), { tool: 'draw_texture', layer: 'grain', kind: 'grain', scale: 2, contrast: 1, color: '#000000', opacity: 0.5, seed: 2 });
  // 3b ground dust: a low band of salt haze across the contact, so the machine sits in air, not on a cut-out
  add(b.layer('ground-dust', { blendMode: 'normal', opacity: 0.5 }));
  add({ tool: 'draw_gradient', layer: 'ground-dust', type: 'linear', x0: 0, y0: GY + 14, x1: 0, y1: GY - 70,
    ...poly(K.ellipsePts(CX, GY - 22, (view === 'side' ? 1.3 : 0.92) * k, 46, 40)),
    stops: [{ offset: 0, color: [199, 184, 168, 0] }, { offset: 0.3, color: [199, 184, 168, 150] }, { offset: 1, color: [199, 184, 168, 0] }] });
  add({ tool: 'adjust_layer', layer: 'ground-dust', blur: 18 });
  // 4 the lamp: the one hot spot, with a crisp bright lens and a warm bloom (drawn last, unclipped)
  add(b.layer('lamp-hot', { blendMode: 'screen' }));
  add({ tool: 'draw_gradient', layer: 'lamp-hot', type: 'radial', cx: X(LAMP[0]), cy: Y(LAMP[1]), r: 70, r0: 0,
    stops: [{ offset: 0, color: [255, 244, 216, 255] }, { offset: 0.15, color: [255, 200, 120, 190] }, { offset: 0.5, color: [255, 177, 74, 45] }, { offset: 1, color: [255, 177, 74, 0] }] });
  // the beam spills warm onto the ground ahead of the lamp (kept inside the sprite width so the sheet scale holds)
  if (view !== 'back') {
    add(b.layer('lamp-pool', { blendMode: 'screen', opacity: 0.55 }));
    const pc = view === 'side' ? [X(1.05), GY - 8] : [X(0), GY - 6], prx = view === 'side' ? 0.46 * k : 0.7 * k;
    add({ tool: 'draw_gradient', layer: 'lamp-pool', type: 'radial', cx: pc[0], cy: pc[1], r: prx, r0: 0, ...poly(K.ellipsePts(pc[0], pc[1], prx, 16, 40)),
      stops: [{ offset: 0, color: [255, 190, 110, 230] }, { offset: 1, color: [255, 150, 80, 0] }] });
    add({ tool: 'adjust_layer', layer: 'lamp-pool', blur: 6 });
  }
  if (view !== 'back') add(fill('lamp-hot', { shape: 'ellipse', cx: X(LAMP[0]) - (view === 'side' ? 0 : 0), cy: Y(LAMP[1]), rx: view === 'side' ? 4 : 0.05 * k, ry: view === 'side' ? 0.05 * k : 0.05 * k }, '#fffbe8'));
  // 5 the focus is the one hard edge: dark bezel, hard chrome lip, hard lens and specular, drawn over the softened body
  if (view !== 'back') {
    const lx = X(view === 'side' ? 1.2 : LAMP[0]), ly = Y(LAMP[1]);
    add(b.layer('lamp-crisp'));
    if (view === 'side') {
      add(fill('lamp-crisp', poly(K.roundedBoxPts(X(0.84), Y(1.8), 0.36 * k, 0.16 * k, 0.05 * k)), '#2a2d33', { opacity: 0.0 }),
        stroke('lamp-crisp', [[X(0.86), Y(1.8)], [X(1.17), Y(1.8)]], '#f4f6f4', 2.2, { opacity: 0.95 }),
        stroke('lamp-crisp', [[X(0.86), Y(1.655)], [X(1.17), Y(1.655)]], '#14161a', 2, { opacity: 0.8 }),
        fill('lamp-crisp', { shape: 'ellipse', cx: lx, cy: ly, rx: 7, ry: 0.082 * k }, '#14161a'),
        fill('lamp-crisp', { shape: 'ellipse', cx: lx + 0.5, cy: ly, rx: 5, ry: 0.066 * k }, '#fffbe8'));
    } else {
      add(stroke('lamp-crisp', K.circlePts(lx, ly, 0.118 * k, 40).concat([K.circlePts(lx, ly, 0.118 * k, 40)[0]]), '#14161a', 3, { opacity: 0.95 }),
        fill('lamp-crisp', { shape: 'ellipse', cx: lx, cy: ly, rx: 0.07 * k, ry: 0.07 * k }, '#fffbe8'),
        stroke('lamp-crisp', K.circlePts(lx, ly, 0.092 * k, 40).concat([K.circlePts(lx, ly, 0.092 * k, 40)[0]]), '#f4f6f4', 1.6, { opacity: 0.9 }));
    }
  }
  return S;
}

for (const view of ['front', 'side', 'back']) {
  const sc = K.realScene(W, H, { save: `../../out/tern-${view}.png` });
  sc.push(build(view));
  sc.writeScene(join(HERE, `${view}.scene.json`));
}
console.log('scenes written');
