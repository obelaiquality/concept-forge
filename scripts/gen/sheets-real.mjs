// Realism-track pages: cast turnaround sheet and set sheet (imported by sheets.mjs for style "realism").
// No generate() export on purpose: gen.mjs only runs modules that export generate().
//
//   cast: header, turnaround (front/side/back, one scale, one baseline, shared guides, metres ruler),
//         1.8 m human silhouette at the same px-per-metre, numbered callouts, silhouette test at 3 sizes.
//   set:  key art, 3-value study, focal/band overlay, palette split bar, gates table, light notes.
// Helpers (text metrics, chip, fit, value cuts) come from sheets.mjs as an argument, so there is no import cycle.
import { resolve, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { pngBBox } from '../lib/pngbbox.mjs';
import { Kit, baseCanvas } from './board.mjs';

const W = 1920, M = 40, IW = W - 2 * M;
const IN = 24;
const ORDER = ['front', 'side', 'back'];

function rsprite(dir, relPath, guessH, aspect) {
  const bb = pngBBox(resolve(dir, relPath), 96); // body only: soft glows and contact shadows do not count
  if (bb) return { path: relPath, real: true, ...bb };
  const gh = Math.round(guessH), gw = Math.round(guessH * aspect);
  return { path: relPath, real: false, x: 0, y: 0, w: gw, h: gh, width: gw, height: gh };
}
// load_image that puts the sprite's opaque box centred on cx with its bottom on baseY, at scale sc.
// Returns the canvas position of the PNG's top-left and the scale (for mapping PNG pixels to the canvas).
function put(k, layer, sp, sc, cx, baseY) {
  const w = Math.round(sp.width * sc), h = Math.round(sp.height * sc), s = w / sp.width;
  const x = Math.round(cx - (sp.x + sp.w / 2) * s), y = Math.round(baseY - (sp.y + sp.h) * s);
  k.steps.push({ tool: 'load_image', path: '../' + sp.path, layer, x, y, width: w, height: h, placeholder: true });
  return { x, y, s };
}
const fmtM = (v) => String(Math.round(v * 100) / 100); // 1.75 stays 1.75, 2.4 stays 2.4

// flat human figure, H px tall, centred on cx, feet on baseY
function human(k, layer, cx, baseY, H, color) {
  const top = baseY - H;
  const P = (fx, fy) => [cx + fx * H, top + fy * H];
  const half = [[0.022, 0.115], [0.105, 0.158], [0.098, 0.30], [0.085, 0.46], [0.095, 0.50], [0.098, 0.52], [0.085, 0.76], [0.075, 0.95], [0.100, 0.985], [0.100, 1.0], [0.012, 1.0], [0.012, 0.52]];
  const pts = [...half.slice(0, 11).map(([a, b]) => P(a, b)), ...half.slice(0, 11).reverse().map(([a, b]) => P(-a, b))];
  // crotch notch: the two inner leg lines meet at 0.52
  const body = [...half.map(([a, b]) => P(a, b)), ...half.slice().reverse().map(([a, b]) => P(-a, b))];
  k.fillPoly(layer, body, color);
  const arm = (sg) => [[0.108, 0.16], [0.150, 0.19], [0.158, 0.47], [0.128, 0.48], [0.118, 0.27]].map(([a, b]) => P(sg * a, b));
  k.fillPoly(layer, arm(1), color);
  k.fillPoly(layer, arm(-1), color);
  k.fillEllipse(layer, cx, top + 0.064 * H, 0.047 * H, 0.062 * H, color);
  void pts;
}

// ---------- cast sheet ----------
export function realCast(concept, dir, cast, h) {
  const { tw, th, chip, title } = h;
  const k = new Kit(concept);
  const { ink, paper } = k;
  const gold = k.col('gold'), muted = k.col('sand');
  k.layer('cards');
  k.layer('cards2');

  const heightM = cast.height_m || 1.8;
  const hc = cast.head_count || 1;
  const isHuman = hc >= 4;
  const hookTxt = 'Hook: ' + cast.hook;

  // --- header band
  const hookH = th(hookTxt, 18, 'round', IW - 56);
  const headH = 24 + 56 + 12 + hookH + 22;
  const headTop = M;
  k.fillRect('cards', M, headTop, IW, headH, ink, 18);
  let y = headTop + headH + 18;

  // --- views, sorted front, side, back
  const views = Object.entries(cast.views || {}).sort((a, b) => (ORDER.indexOf(a[0]) + 1 || 9) - (ORDER.indexOf(b[0]) + 1 || 9));
  const asp = (n) => (isHuman ? (n === 'side' ? 0.3 : 0.4) : (n === 'side' ? 1.0 : 0.6));
  const vs = views.map(([n, p]) => rsprite(dir, p, cast.height_px || 560, asp(n)));
  const fi = Math.max(0, views.findIndex(([n]) => n === 'front'));
  const front = vs[fi] || { w: 300, h: cast.height_px || 560, x: 0, y: 0, width: 300, height: cast.height_px || 560 };
  const nV = vs.length;
  const withAt = (cast.callouts || []).some((c) => Array.isArray(c.at));

  // --- layout: the turnaround takes the full width (three views of a wide machine need it);
  // the callouts (two columns) and the silhouette test sit below it, side by side.
  const SW = 600, Wt = IW, CW = IW - SW - 18, Rx = M, SX = M + CW + 18;
  const calls = cast.callouts || [];
  const FIN = (f) => String(f || '').toUpperCase();
  const chipSize = 13;
  const Rw = Math.floor((CW - 2 * IN - 16) / 2) + 2 * IN; // one callout column, padded like a card
  const rowGeo = calls.map((c) => {
    const cw = Math.ceil(tw(FIN(c.finish), chipSize, 'bold') + 22);
    const textW = Rw - 2 * IN - 48 - (cw + 12) - 12 - 56 - 10;
    const pH = th(c.part, 17, 'bold', textW), mH = th(c.material, 15, 'sans', textW);
    return { cw, textW, pH, mH, rh: Math.max(60, Math.ceil(pH + mH + 22)) };
  });
  const half = Math.ceil(calls.length / 2);
  const colH = (rows) => rows.reduce((a, r) => a + r.rh + 8, 0);
  const callH = 56 + Math.max(colH(rowGeo.slice(0, half)), colH(rowGeo.slice(half))) + (calls.length ? 0 : 40) + IN - 8;
  const silSizes = [256, 128, 64];
  const silH = 48 + 256 + 38 + IN;
  const bottomH = Math.max(callH, silH);

  // --- turnaround card geometry and one shared scale
  const turnTop = y;
  const Hmax = 640;
  const avail = Wt - 2 * IN;
  const GV = withAt ? 72 : 44;
  const LP = withAt ? 104 : 64;
  const B = LP + GV * (nV - 1) + 78 + 24 + 72;
  const A = vs.reduce((a, v) => a + v.w, 0) + 0.576 * front.h / heightM;
  const maxVH = Math.max(1, ...vs.map((v) => v.h));
  const sc = Math.max(0.05, Math.min(2, Hmax / maxVH, (avail - B) / A, Hmax * heightM / (1.8 * front.h)));
  const ppm = sc * front.h / heightM; // px per metre
  // the card is as tall as the tallest thing in it (views, ruler, 1.8 m figure) plus the title and labels
  const turnH = Math.round(Math.max(maxVH * sc, Math.max(heightM, 1.8) * ppm) + 58 + 96);
  const baseY = turnTop + turnH - 58;
  const humanH = 1.8 * ppm, humW = 0.32 * humanH;
  const total = A * sc + B;
  const x0 = M + IN + Math.max(0, (avail - total) / 2);
  const rulerX = x0 + 44;
  let vx = x0 + LP;
  const cxs = vs.map((v) => { const c = vx + (v.w * sc) / 2; vx += v.w * sc + GV; return c; });
  const endViews = vx - GV;
  const labX = endViews + 16;
  const humCx = labX + 78 + 24 + humW / 2;
  const callTop = turnTop + turnH + 18, silTop = callTop;
  const H = callTop + bottomH + M;
  // callout row positions: first half in the left column, the rest in the right column
  const rowPos = []; { let ya = callTop + 56, yb = callTop + 56; rowGeo.forEach((g, i) => { if (i < half) { rowPos.push({ x: Rx, y: ya }); ya += g.rh + 8; } else { rowPos.push({ x: Rx + Rw - 2 * IN + 16, y: yb }); yb += g.rh + 8; } }); }

  // cards
  k.fillRect('cards', M, turnTop, Wt, turnH, '#ffffff', 16, 0.55);
  k.fillRect('cards', Rx, callTop, CW, bottomH, '#ffffff', 16, 0.55);
  k.fillRect('cards', SX, silTop, SW, bottomH, '#ffffff', 16, 0.55);
  // flat human, swatches, row backgrounds (all below the sprites)
  const hum = human; hum(k, 'cards2', humCx, baseY, humanH, ink);
  calls.forEach((c, i) => {
    const g = rowGeo[i], { x: cx0, y: ry } = rowPos[i];
    k.fillRect('cards2', cx0 + IN, ry, Rw - 2 * IN, g.rh, paper, 12);
    k.fillRect('cards2', cx0 + Rw - IN - 56 + 4, ry + 8, 48, 28, k.col(c.color), 6);
  });

  // --- sprites: turnaround, then the silhouette test (all loads before ink and text layers)
  const placed = vs.map((v, i) => put(k, 'turnaround', v, sc, cxs[i], baseY));
  const silW = silSizes.map((s) => Math.round((front.w / front.h) * s));
  const silGap = 40;
  const silTotal = silW.reduce((a, b) => a + b, 0) + silGap * 2;
  const silX0 = SX + (SW - silTotal) / 2;
  const silBase = silTop + 48 + 256;
  let sx = silX0;
  const silCx = silSizes.map((s, i) => { const c = sx + silW[i] / 2; sx += silW[i] + silGap; return c; });
  if (front.real) {
    silSizes.forEach((s, i) => put(k, 'silhouette', front, s / front.h, silCx[i], silBase));
    k.steps.push({ tool: 'adjust_layer', layer: 'silhouette', brightness: -100, lightness: -100 });
  }

  k.layer('guides');
  k.layer('ink');
  k.layer('text');

  // --- header content
  let ns = 48;
  const maxNameW = IW - 56 - 260 - 220;
  while (ns > 30 && tw(cast.name, ns, 'round') > maxNameW) ns -= 2;
  const nameW = tw(cast.name, ns, 'round');
  k.text('text', cast.name, M + 28, headTop + 20 + (48 - ns) / 2, ns, { font: 'round', color: paper });
  chip(k, String(cast.role).toUpperCase(), M + 28 + nameW + 24, headTop + 20 + 24 - 13, { size: 15, fill: gold, textColor: ink });
  k.text('text', `${fmtM(heightM)} m`, M + IW - 28, headTop + 14, 44, { font: 'bold', color: gold, align: 'right' });
  k.text('text', `${hc} heads tall`, M + IW - 28, headTop + 76, 17, { font: 'sans', color: paper, align: 'right' });
  k.text('text', hookTxt, M + 28, headTop + 24 + 56 + 12, 18, { font: 'round', color: paper, maxWidth: IW - 56 });

  // --- turnaround: title, ruler, guides, labels
  title(k, 'TURNAROUND', M + IN, turnTop + 14);
  k.text('text', 'one baseline, one scale, shared guide lines', M + IN + tw('TURNAROUND', 18, 'bold') + 20, turnTop + 18, 13, { font: 'mono', opacity: 0.6 });
  const figH = front.h * sc, topY = baseY - figH;
  // guides: heads for a human, top / mid / floor for a machine
  const hu = figH / hc;
  let guides;
  if (isHuman) {
    guides = [[0, 'head top'], [hu / figH, 'chin'], [Math.min(1.4 * hu / figH, 0.2), 'shoulder'], [2 * hu / figH, 'chest'], [Math.min(3 * hu / figH, 0.44), 'waist'], [0.5, 'crotch'], [0.72, 'knee'], [1, 'floor']];
  } else guides = [[0, 'top'], [0.5, 'mid'], [1, 'floor']];
  let lastY = -99;
  guides = guides.filter(([f], i, a) => { const gy = topY + f * figH; const keep = i === 0 || i === a.length - 1 || (gy - lastY >= 18 && topY + a[a.length - 1][0] * figH - gy >= 18); if (keep) lastY = gy; return keep; });
  for (const [f, name] of guides) {
    const gy = topY + f * figH, edge = f === 0 || f === 1;
    k.line('guides', [[rulerX, gy], [endViews + 8, gy]], { size: edge ? 3 : 2, color: edge ? ink : muted, brush: edge ? 'pen' : 'dashed', opacity: edge ? 0.6 : 0.8 });
    k.text('text', name, labX, gy - 8, 12, { font: 'mono', opacity: 0.7 });
  }
  // metres ruler
  const topM = Math.max(heightM, 1.8);
  const labelStep = ppm * 0.5 >= 30 ? 0.5 : ppm >= 30 ? 1 : 2;
  k.line('ink', [[rulerX, baseY], [rulerX, baseY - topM * ppm]], { size: 2, opacity: 0.8 });
  for (let m = 0; m <= topM + 1e-6; m += 0.5) {
    const ty = baseY - m * ppm, whole = Math.abs(m - Math.round(m)) < 1e-6;
    k.line('ink', [[rulerX - (whole ? 14 : 8), ty], [rulerX, ty]], { size: 2, opacity: 0.8 });
    const lab = Math.abs(m / labelStep - Math.round(m / labelStep)) < 1e-6;
    if (lab) k.text('text', fmtM(m), rulerX - 18, ty - 8, 13, { opacity: 0.75, align: 'right' });
  }
  // exact height mark
  const hy = baseY - heightM * ppm;
  k.line('ink', [[rulerX, hy], [rulerX + 10, hy]], { size: 3 });
  k.text('text', 'METRES', rulerX - 4, baseY - topM * ppm - 30, 12, { font: 'mono', opacity: 0.7, align: 'center' });
  // ground line under everything
  k.line('ink', [[rulerX, baseY], [humCx + humW / 2 + 40, baseY]], { size: 3, opacity: 0.55 });
  views.forEach(([n], i) => k.text('text', n.toUpperCase(), cxs[i], baseY + 12, 15, { font: 'bold', align: 'center' }));
  // scale figure label and dimension
  k.text('text', 'SCALE 1.8 m', humCx, baseY + 12, 15, { font: 'bold', align: 'center' });
  const dx = humCx + humW / 2 + 22;
  k.line('ink', [[dx, baseY - humanH], [dx, baseY]], { size: 2, opacity: 0.8 });
  k.line('ink', [[dx - 6, baseY - humanH], [dx + 6, baseY - humanH]], { size: 2 });
  k.line('ink', [[dx - 6, baseY], [dx + 6, baseY]], { size: 2 });
  k.text('text', '1.8 m', dx + 8, baseY - humanH / 2 - 8, 13, { opacity: 0.8 });
  const ratio = heightM / 1.8;
  k.text('text', ratio >= 1.05 ? `this one is ${fmtM(Math.round(ratio * 10) / 10)}x taller` : ratio <= 0.95 ? `this one is ${fmtM(Math.round(ratio * 100) / 100)}x as tall` : 'about the same height', humCx, baseY + 34, 12, { font: 'mono', opacity: 0.6, align: 'center' });

  // --- numbered leaders onto the front view
  const frontPl = placed[fi];
  if (frontPl && withAt) {
    const fcx = cxs[fi], fl = fcx - (front.w * sc) / 2, fr = fcx + (front.w * sc) / 2;
    const items = calls.map((c, i) => ({ i, c })).filter((o) => Array.isArray(o.c.at)).map((o) => {
      const px = frontPl.x + o.c.at[0] * frontPl.s, py = frontPl.y + o.c.at[1] * frontPl.s;
      return { i: o.i, px, py, left: px < fcx };
    });
    for (const side of [true, false]) {
      const g = items.filter((o) => o.left === side).sort((a, b) => a.py - b.py);
      let prev = -99;
      for (const o of g) { o.dy = Math.max(o.py, prev + 30); prev = o.dy; o.dx = side ? fl - 36 : fr + 36; }
    }
    for (const o of items) {
      k.line('ink', [[o.px, o.py], [o.dx, o.dy]], { size: 5, color: paper, opacity: 0.9 });
      k.line('ink', [[o.px, o.py], [o.dx, o.dy]], { size: 2 });
      k.fillEllipse('ink', o.px, o.py, 5, 5, paper);
      k.steps.push({ tool: 'stroke', layer: 'ink', brush: 'pen', size: 2, color: ink, shape: 'ellipse', cx: Math.round(o.px), cy: Math.round(o.py), rx: 5, ry: 5 });
      k.fillEllipse('ink', o.dx, o.dy, 13, 13, paper);
      k.steps.push({ tool: 'stroke', layer: 'ink', brush: 'pen', size: 2, color: ink, shape: 'ellipse', cx: Math.round(o.dx), cy: Math.round(o.dy), rx: 13, ry: 13 });
      k.text('text', String(o.i + 1), o.dx, o.dy - 8, 14, { font: 'bold', align: 'center' });
    }
  }

  // --- callouts list
  title(k, 'CALLOUTS', Rx + IN, callTop + 14);
  k.text('text', 'part, material, finish, colour', Rx + IN + tw('CALLOUTS', 18, 'bold') + 18, callTop + 18, 13, { font: 'mono', opacity: 0.6 });
  calls.forEach((c, i) => {
    const g = rowGeo[i], { x: cx0, y: ry } = rowPos[i];
    k.frame('ink', cx0 + IN, ry, Rw - 2 * IN, g.rh, { radius: 12, size: 2, opacity: 0.5 });
    k.fillEllipse('ink', cx0 + IN + 24, ry + 30, 14, 14, gold);
    k.steps.push({ tool: 'stroke', layer: 'ink', brush: 'pen', size: 2, color: ink, shape: 'ellipse', cx: cx0 + IN + 24, cy: Math.round(ry + 30), rx: 14, ry: 14 });
    k.text('text', String(i + 1), cx0 + IN + 24, ry + 22, 15, { font: 'bold', align: 'center' });
    const tx = cx0 + IN + 48;
    k.text('text', c.part, tx, ry + 9, 17, { font: 'bold', maxWidth: g.textW });
    k.text('text', c.material, tx, ry + 9 + g.pH + 4, 15, { font: 'sans', maxWidth: g.textW, opacity: 0.85 });
    const swX = cx0 + Rw - IN - 56 + 4;
    k.frame('ink', swX, ry + 8, 48, 28, { radius: 6, size: 2 });
    k.text('text', c.color, cx0 + Rw - IN - 6, ry + 39, 11, { font: 'mono', align: 'right', opacity: 0.8 });
    chip(k, FIN(c.finish), swX - 12 - g.cw, ry + 10, { size: chipSize, fill: muted, textColor: paper, padX: 11 });
  });
  if (!calls.length) k.text('text', 'No callouts declared.', Rx + IN, callTop + 64, 16, { opacity: 0.6 });

  // --- silhouette test
  title(k, 'SILHOUETTE TEST', SX + IN, silTop + 14);
  k.text('text', 'front view as solid ink', SX + IN + tw('SILHOUETTE TEST', 18, 'bold') + 18, silTop + 18, 13, { font: 'mono', opacity: 0.6 });
  k.line('ink', [[SX + IN, silBase], [SX + SW - IN, silBase]], { size: 2, opacity: 0.4 });
  if (!front.real) silSizes.forEach((s, i) => {
    k.frame('ink', silCx[i] - silW[i] / 2, silBase - s, silW[i], s, { radius: 4, size: 2, brush: 'dashed', opacity: 0.6 });
    if (s >= 256) k.text('text', 'no art yet', silCx[i], silBase - s / 2 - 8, 14, { font: 'mono', opacity: 0.6, align: 'center' });
  });
  silSizes.forEach((s, i) => k.text('text', `${s} px`, silCx[i], silBase + 12, 14, { font: 'mono', align: 'center' }));

  return { file: `gen/sheet-${cast.id}.scene.json`, scene: { canvas: baseCanvas(k, W, H, `${cast.name} character sheet`), steps: k.steps, save: { png: `../out/sheet-${cast.id}.png` } } };
}

// ---------- set sheet ----------
function readGates(dir, file) {
  const p = join(dir, 'out', 'metrics.json');
  if (!existsSync(p)) return { state: 'nofile' };
  try {
    const m = JSON.parse(readFileSync(p, 'utf8'));
    const r = (m.results || []).find((x) => x.file === file);
    return r ? { state: 'ok', r } : { state: 'norow' };
  } catch { return { state: 'nofile' }; }
}

export function realSet(concept, dir, set, h) {
  const { tw, th, chip, fit, valueCuts, cutBrightness, lum, title } = h;
  const k = new Kit(concept);
  const { ink, paper } = k;
  const gold = k.col('gold'), muted = k.col('sand');
  k.layer('cards');
  k.layer('cards2');
  const sp = set.palette_split || {};

  // header band
  const moods = set.mood || [];
  const chipSize = 16, chipPad = 14;
  const chipWs = moods.map((m) => Math.ceil(tw(m, chipSize, 'bold') + chipPad * 2));
  const chipsW = chipWs.reduce((a, b) => a + b, 0) + 10 * Math.max(0, moods.length - 1);
  let nameSize = 46;
  while (nameSize > 30 && tw(set.name, nameSize, 'round') > IW - 56 - chipsW - 40) nameSize -= 2;
  const bandH = 112;

  // row A: key art left, value study and overlay right (stacked)
  const Lw = 1250, Rw = IW - Lw - 18, Rx = M + Lw + 18;
  const aw = Lw - 2 * 20, ah = Math.round(aw * 9 / 16);
  const bw = Rw - 2 * 20, bh = Math.round(bw * 9 / 16);
  const fA = fit(dir, set.image, aw, ah, 16 / 9), fB = fit(dir, set.image, bw, bh, 16 / 9);
  const cardA = 44 + ah + 20, cardB = 44 + bh + 20;
  const rowA = Math.max(cardA, 2 * cardB + 18);
  // palette split bar, full width
  const barH = 96, barCardH = 40 + barH + 20;
  // row B: gates (left) and light notes (right)
  const gres = readGates(dir, `set-${set.id}.png`);
  const gates = gres.state === 'ok' ? gres.r.gates : [];
  const GR = 32;
  const gatesH = 52 + 28 + (gres.state === 'ok' ? Math.max(1, gates.length) * GR : 44) + 20;
  const paras = String(set.notes || '').split(/(?<=[.!?])\s+(?=[A-Z][a-z]+:)/).map((p) => { const m = /^([A-Za-z ]+):\s*([\s\S]*)$/.exec(p); return m ? { lab: m[1], body: m[2] } : { lab: '', body: p }; });
  const NW = Rw - 2 * IN;
  const paraH = paras.map((p) => (p.lab ? 18 : 0) + th(p.body, 16, 'sans', NW) + 12);
  const notesH = 56 + (set.notes ? paraH.reduce((a, b) => a + b, 0) : 30) + 14;
  const rowB = Math.max(gatesH, notesH);

  let y = M;
  const bandTop = y; y += bandH + 18;
  const artTop = y; y += rowA + 18;
  const barTop = y; y += barCardH + 18;
  const rowBTop = y; y += rowB + M;
  const H = y;

  k.fillRect('cards', M, bandTop, IW, bandH, ink, 18);
  k.fillRect('cards', M, artTop, Lw, rowA, '#ffffff', 16, 0.55);
  k.fillRect('cards', Rx, artTop, Rw, cardB, '#ffffff', 16, 0.55);
  const ovTop = artTop + cardB + 18;
  k.fillRect('cards', Rx, ovTop, Rw, rowA - cardB - 18, '#ffffff', 16, 0.55);
  k.fillRect('cards', M, barTop, IW, barCardH, '#ffffff', 16, 0.55);
  k.fillRect('cards', M, rowBTop, Lw, rowB, '#ffffff', 16, 0.55);
  k.fillRect('cards', Rx, rowBTop, Rw, rowB, '#ffffff', 16, 0.55);

  const ax = M + 20, ay = artTop + 44;
  const bx = Rx + 20, by1 = artTop + 44, by2 = ovTop + 44;
  const ld = (layer, f, x, yy, opacity = 1) => k.steps.push({ tool: 'load_image', path: '../' + set.image, layer, x: Math.round(x + f.x), y: Math.round(yy + f.y), width: f.w, height: f.h, placeholder: true, ...(opacity < 1 && { opacity }) });
  ld('keyart', fA, ax, ay);
  const [cut1, cut2] = valueCuts(resolve(dir, set.image), Object.values(concept.palette || {}));
  ld('value', fB, bx, by1);
  ld('value2', fB, bx, by1, 0.5);
  [['value', cut1], ['value2', cut2]].forEach(([layer, cut]) => {
    k.steps.push({ tool: 'adjust_layer', layer, grayscale: true });
    k.steps.push({ tool: 'adjust_layer', layer, brightness: cutBrightness(cut), contrast: 100 });
  });
  ld('overlay', fB, bx, by2);

  // palette bar swatch fills go below the text layers
  const segs = [['dominant', 0.7, sp.dominant], ['secondary', 0.2, sp.secondary], ['accent', 0.1, sp.accent]];
  const bwTot = IW - 48, barY = barTop + 40;
  let sx = M + 24;
  const segGeo = segs.map(([role, frac, name]) => { const w = Math.round(bwTot * frac); const g = { role, frac, name, x: sx, w }; sx += w; return g; });
  for (const s of segGeo) k.fillRect('cards2', s.x, barY, s.w, barH, k.col(s.name), 0);

  k.layer('ink'); k.layer('text');
  k.text('text', set.name, M + 28, bandTop + 16, nameSize, { font: 'round', color: paper });
  k.text('text', 'TIME OF DAY', M + 30, bandTop + 82, 13, { font: 'mono', color: gold });
  k.text('text', set.time, M + 30 + tw('TIME OF DAY', 13, 'mono') + 16, bandTop + 79, 18, { font: 'bold', color: paper });
  if (concept.light) k.text('text', `KEY LIGHT ${String(concept.light).toUpperCase()}`, M + 30 + tw('TIME OF DAY', 13, 'mono') + 16 + tw(String(set.time), 18, 'bold') + 40, bandTop + 82, 13, { font: 'mono', color: gold });
  let mx = M + IW - 28 - chipsW;
  k.text('text', 'MOOD', mx, bandTop + 26, 13, { font: 'mono', color: gold });
  moods.forEach((m, i) => { chip(k, m, mx, bandTop + 50, { size: chipSize, fill: gold, textColor: ink, padX: chipPad }); mx += chipWs[i] + 10; });

  title(k, 'KEY ART', ax + 4, artTop + 12);
  title(k, 'VALUE STUDY', bx + 4, artTop + 12);
  k.text('text', '3 levels, no colour', bx + 4 + tw('VALUE STUDY', 18, 'bold') + 16, artTop + 15, 13, { font: 'mono', opacity: 0.6 });
  title(k, 'FOCUS AND DEPTH BANDS', bx + 4, ovTop + 12);
  k.frame('ink', ax + fA.x, ay + fA.y, fA.w, fA.h, { radius: 6, size: 4 });
  k.frame('ink', bx + fB.x, by1 + fB.y, fB.w, fB.h, { radius: 6, size: 4 });
  k.frame('ink', bx + fB.x, by2 + fB.y, fB.w, fB.h, { radius: 6, size: 4 });

  // overlay: bands as labelled outlines, focal as a gold box
  const ox = bx + fB.x, oy = by2 + fB.y;
  const pct = (a) => Math.round(a * 100);
  const outline = (rx, ry, rw, rh, label, hot) => {
    k.frame('ink', rx, ry, rw, rh, { radius: 0, size: hot ? 7 : 5, color: ink, opacity: 0.75 });
    k.frame('ink', rx, ry, rw, rh, { radius: 0, size: hot ? 4 : 2, color: hot ? gold : paper });
    chip(k, label, rx + 6, ry + 6, { size: 12, fill: hot ? gold : paper, textColor: ink, padX: 8 });
  };
  const bands = set.depth_bands || {};
  for (const [name, rng] of Object.entries(bands)) {
    if (!Array.isArray(rng) || rng.length < 2) continue;
    outline(ox + 3, oy + rng[0] * fB.h + 3, fB.w - 6, Math.max(6, (rng[1] - rng[0]) * fB.h - 6), `${name.toUpperCase()} ${pct(rng[0])}-${pct(rng[1])}%`, false);
  }
  const fo = set.focal;
  if (fo) outline(ox + fo.x * fB.w, oy + fo.y * fB.h, fo.w * fB.w, fo.h * fB.h, 'FOCAL', true);
  else k.text('text', 'no focal box declared', bx + fB.x + 8, by2 + fB.y + fB.h + 4, 12, { font: 'mono', opacity: 0.6 });

  // palette split bar
  title(k, 'PALETTE SPLIT  70 / 20 / 10', M + 24, barTop + 12);
  for (const s of segGeo) {
    const hex = k.col(s.name), dark = lum(hex) < 0.55, tc = dark ? paper : ink;
    k.text('text', s.role.toUpperCase(), s.x + 14, barY + 10, 13, { font: 'mono', color: tc, opacity: 0.85 });
    let ns2 = 20; const nm = String(s.name);
    while (ns2 > 11 && tw(nm, ns2, 'bold') > s.w - 28) ns2 -= 1;
    k.text('text', nm, s.x + 14, barY + 30, ns2, { font: 'bold', color: tc });
    const t3 = `${Math.round(s.frac * 100)}%  ${hex}`;
    let s3 = 14; while (s3 > 10 && tw(t3, s3) > s.w - 28) s3 -= 1;
    k.text('text', t3, s.x + 14, barY + 60, s3, { color: tc });
  }
  k.frame('ink', M + 24, barY, bwTot, barH, { radius: 0, size: 4 });
  k.line('ink', [[M + 24 + Math.round(bwTot * 0.7), barY], [M + 24 + Math.round(bwTot * 0.7), barY + barH]], { size: 3 });
  k.line('ink', [[M + 24 + Math.round(bwTot * 0.9), barY], [M + 24 + Math.round(bwTot * 0.9), barY + barH]], { size: 3 });

  // gates table
  title(k, 'GATES', M + 24, rowBTop + 14);
  const gx = M + 24, c1 = gx, c2 = gx + 400, c3 = gx + 640, c4 = gx + Lw - 48 - 100;
  if (gres.state === 'ok') {
    const pass = gres.r.pass;
    chip(k, pass ? 'ALL PASS' : 'FAILS', gx + tw('GATES', 18, 'bold') + 16, rowBTop + 11, { size: 13, fill: pass ? muted : ink, textColor: paper, padX: 11 });
    const hy2 = rowBTop + 52;
    [['Gate', c1], ['Value', c2], ['Want', c3], ['Result', c4]].forEach(([t, x]) => k.text('text', t.toUpperCase(), x, hy2, 13, { font: 'mono', opacity: 0.7 }));
    let gy = hy2 + 28;
    for (const g of gates) {
      const state = !g.ok ? 'FAIL' : g.warn ? 'WARN' : 'PASS';
      if (state !== 'PASS') k.fillRect('cards2', M + 16, gy - 4, Lw - 32, GR - 2, state === 'FAIL' ? k.col('sand') : paper, 8, state === 'FAIL' ? 0.35 : 1);
      k.text('text', String(g.name), c1, gy, 16, { font: 'bold' });
      k.text('text', String(g.got), c2, gy, 16, { font: 'mono' });
      k.text('text', String(g.want), c3, gy, 16, { font: 'mono', opacity: 0.8 });
      chip(k, state, c4, gy - 3, { size: 12, fill: state === 'PASS' ? paper : state === 'WARN' ? gold : ink, textColor: state === 'FAIL' ? paper : ink, padX: 10 });
      if (state === 'PASS') k.frame('ink', c4, gy - 3, Math.ceil(tw(state, 12, 'bold') + 20), Math.ceil(12 * 1.7), { radius: 10, size: 2, opacity: 0.5 });
      gy += GR;
    }
    if (!gates.length) k.text('text', 'No gates recorded for this file.', gx, gy, 16, { opacity: 0.6 });
  } else {
    const msg = gres.state === 'nofile' ? 'run metrics.mjs concept <dir> then gen again' : `no metrics row for set-${set.id}.png: run metrics.mjs concept <dir> then gen again`;
    k.text('text', msg, gx, rowBTop + 60, 17, { font: 'mono', opacity: 0.75, maxWidth: Lw - 48 });
  }

  // light notes
  title(k, 'LIGHT SETUP', Rx + 24, rowBTop + 14);
  let ny = rowBTop + 56;
  if (set.notes) {
    paras.forEach((p, i) => {
      if (p.lab) { k.text('text', p.lab.toUpperCase(), Rx + 24, ny, 13, { font: 'mono', color: gold === ink ? ink : ink, opacity: 0.7 }); ny += 18; }
      k.text('text', p.body, Rx + 24, ny, 16, { font: 'sans', maxWidth: NW });
      ny += th(p.body, 16, 'sans', NW) + 12;
    });
  } else k.text('text', 'No notes written for this set yet.', Rx + 24, ny, 16, { opacity: 0.6 });

  return { file: `gen/set-${set.id}.scene.json`, scene: { canvas: baseCanvas(k, W, H, `${set.name} set sheet`), steps: k.steps, save: { png: `../out/setsheet-${set.id}.png` } } };
}
