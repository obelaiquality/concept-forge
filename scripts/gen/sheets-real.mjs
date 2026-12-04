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

// Hooded, knee-length coat figure: the 1.8 m scale reference for a coated human cast (the Keeper wears
// an oilskin coat, so a bare flat man read as the wrong person).
function humanCoat(k, layer, cx, baseY, H, color) {
  const top = baseY - H;
  const P = (fx, fy) => [cx + fx * H, top + fy * H];
  const half = [[0.030, 0.118], [0.118, 0.150], [0.124, 0.30], [0.112, 0.46], [0.150, 0.66]];
  const coat = [...half.map(([a, b]) => P(a, b)), ...half.slice().reverse().map(([a, b]) => P(-a, b))];
  k.fillPoly(layer, coat, color);
  const arm = (sg) => [[0.118, 0.150], [0.152, 0.19], [0.168, 0.47], [0.136, 0.485], [0.122, 0.27]].map(([a, b]) => P(sg * a, b));
  k.fillPoly(layer, arm(1), color);
  k.fillPoly(layer, arm(-1), color);
  const leg = (sg) => [[0.012, 0.62], [0.092, 0.62], [0.088, 0.95], [0.118, 0.985], [0.118, 1.0], [0.012, 1.0]].map(([a, b]) => P(sg * a, b));
  k.fillPoly(layer, leg(1), color);
  k.fillPoly(layer, leg(-1), color);
  k.fillEllipse(layer, cx, top + 0.066 * H, 0.056 * H, 0.068 * H, color); // hood
  k.fillPoly(layer, [P(-0.05, 0.075), P(0, -0.004), P(0.05, 0.075)], color); // hood peak
}

// Where each callout sits on the side and back views (PNG pixels of the view image), for sheets whose
// concept only carries the front mark. A callout may carry its own at_side / at_back / at_front
// (null = not visible in that view); those win. null here = the part is not visible from that view.
// A cast with no entry falls back to the body centre at the front mark's height.
const VIEW_AT = {
  keeper: {
    side: [[308, 271], [352, 441], [276, 116], [323, 589], [314, 392]],
    back: [[364, 304], [243, 348], [320, 135], [320, 572], [342, 397]],
  },
  tern: {
    front: [undefined, undefined, undefined, undefined, undefined, null], // the straps are not visible from the front
    side: [[690, 360], [485, 545], [262, 450], [737, 210], [537, 150], [450, 345]],
    back: [[600, 290], [308, 545], [294, 448], [497, 210], [664, 200], [420, 342]],
  },
  dredger: {
    side: [[330, 320], [395, 206], [460, 591], [189, 445], [189, 531]],
    back: [null, null, null, [183, 434], [86, 553]],
  },
};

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
  const ratio = heightM / 1.8;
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
  const calls = cast.callouts || [];
  const withAt = calls.some((c) => Array.isArray(c.at));

  // --- per-view anchors for every callout (front from the concept, side and back from the callout or VIEW_AT)
  const tbl = VIEW_AT[cast.id] || {};
  const anchor = (c, i, view) => {
    const key = 'at_' + view;
    if (key in c) return Array.isArray(c[key]) ? c[key] : null;
    if (view === 'front') {
      if (tbl.front && tbl.front[i] === null) return null;
      return Array.isArray(c.at) ? c.at : null;
    }
    if (tbl[view] && tbl[view][i] !== undefined) return tbl[view][i];
    if (!Array.isArray(c.at)) return null;
    const vi = views.findIndex(([n]) => n === view);
    const v = vs[vi];
    return v ? [v.x + v.w / 2, c.at[1]] : null;
  };
  const anchors = calls.map((c, i) => Object.fromEntries(views.map(([n]) => [n, withAt ? anchor(c, i, n) : null])));
  const markedOn = (i) => views.filter(([n]) => anchors[i][n]).map(([n]) => n).join(' ');

  // --- layout. Human casts: turnaround, then callouts (two columns) beside the silhouette test.
  // Machines: turnaround, then plan and size beside the silhouette test, then the callouts across the full width.
  const SW = 600, Wt = IW;
  const FIN = (f) => String(f || '').toUpperCase();
  const chipSize = 13;
  const nCol = isHuman ? 2 : 3;
  const CW = isHuman ? IW - SW - 18 : IW;
  const Rw = Math.floor((CW - 2 * IN - (nCol - 1) * 16) / nCol) + 2 * IN; // one callout column, padded like a card
  const rowGeo = calls.map((c) => {
    const cw = Math.ceil(tw(FIN(c.finish), chipSize, 'bold') + 22);
    const textW = Rw - 2 * IN - 48 - (cw + 12) - 12 - 56 - 10;
    const pH = th(c.part, 18, 'bold', textW), mH = th(c.material, 16, 'sans', textW);
    return { cw, textW, pH, mH, rh: Math.max(80, Math.ceil(10 + pH + 4 + mH + 8 + 14 + 12)) };
  });
  const cells = calls.length + (calls.length % nCol ? 1 : 0); // an odd cell holds the finish key
  const nRows = Math.max(1, Math.ceil(cells / nCol));
  const rowH = Array.from({ length: nRows }, (_, r) => Math.max(80, ...rowGeo.slice(r * nCol, r * nCol + nCol).map((g) => g.rh)));
  const silSizes = [256, 128, 64];
  const silH = 48 + 256 + 38 + IN;
  const planNeeded = !isHuman;
  const callBase = 56 + rowH.reduce((a, b) => a + b + 8, 0) + IN - 8;
  const bottomH = isHuman ? Math.max(callBase, silH) : silH;
  // human: stretch the rows so the callouts card is as tall as the silhouette card
  if (isHuman && callBase < bottomH) { const add = Math.floor((bottomH - callBase) / nRows); for (let r = 0; r < nRows; r++) rowH[r] += add; }
  const callH = isHuman ? bottomH : callBase;

  // --- turnaround card geometry and one shared scale
  const turnTop = y;
  const Hmax = 640;
  const avail = Wt - 2 * IN;
  const GV = withAt ? 96 : 44;
  const LP = withAt ? 104 : 64;
  const B = LP + GV * (nV - 1) + 78 + 24 + 120;
  const A = vs.reduce((a, v) => a + v.w, 0) + 0.576 * front.h / heightM;
  const maxVH = Math.max(1, ...vs.map((v) => v.h));
  const sc = Math.max(0.05, Math.min(2, Hmax / maxVH, (avail - B) / A, Hmax * heightM / (1.8 * front.h)));
  const ppm = sc * front.h / heightM; // px per metre
  // the card is as tall as the tallest thing in it (views, ruler, 1.8 m figure) plus the title and labels
  const turnH = Math.round(Math.max(maxVH * sc, Math.max(heightM, 1.8) * ppm) + 58 + 110);
  const baseY = turnTop + turnH - 72;
  const humanH = 1.8 * ppm, humW = 0.32 * humanH;
  const total = A * sc + B;
  const x0 = M + IN + Math.max(0, (avail - total) / 2);
  const rulerX = x0 + 44;
  let vx = x0 + LP;
  const cxs = vs.map((v) => { const c = vx + (v.w * sc) / 2; vx += v.w * sc + GV; return c; });
  const endViews = vx - GV;
  const labX = endViews + 18;
  const humCx = labX + 78 + 24 + humW / 2;
  const rowTop = turnTop + turnH + 18;          // second row: callouts (human) or plan (machine), and the silhouette test
  const callTop = isHuman ? rowTop : rowTop + bottomH + 18;
  const silTop = rowTop;
  const H = callTop + callH + M;
  const SX = M + IW - SW;
  const Rx = M;
  // callout cell positions, row-major
  const cellX = (col) => Rx + col * (Rw - 2 * IN + 16);
  const rowPos = []; { let ya = callTop + 56; const ys = rowH.map((rh) => { const v = ya; ya += rh + 8; return v; }); calls.forEach((c, i) => rowPos.push({ x: cellX(i % nCol), y: ys[Math.floor(i / nCol)], rh: rowH[Math.floor(i / nCol)] })); rowPos.keyCell = { x: cellX(calls.length % nCol), y: ys[Math.floor(calls.length / nCol)], rh: rowH[Math.floor(calls.length / nCol)] }; }

  // cards
  k.fillRect('cards', M, turnTop, Wt, turnH, '#ffffff', 16, 0.55);
  if (isHuman) { k.fillRect('cards', Rx, callTop, CW, callH, '#ffffff', 16, 0.55); k.fillRect('cards', SX, silTop, SW, bottomH, '#ffffff', 16, 0.55); }
  else {
    k.fillRect('cards', M, rowTop, IW - SW - 18, bottomH, '#ffffff', 16, 0.55);
    k.fillRect('cards', SX, silTop, SW, bottomH, '#ffffff', 16, 0.55);
    k.fillRect('cards', Rx, callTop, CW, callH, '#ffffff', 16, 0.55);
  }
  // scale figure, swatches, row backgrounds (all below the sprites)
  if (isHuman) humanCoat(k, 'cards2', humCx, baseY, humanH, ink); else human(k, 'cards2', humCx, baseY, humanH, ink);
  calls.forEach((c, i) => {
    const { x: cx0, y: ry, rh } = rowPos[i];
    k.fillRect('cards2', cx0 + IN, ry, Rw - 2 * IN, rh, paper, 12);
    k.fillRect('cards2', cx0 + Rw - IN - 56 + 4, ry + 8, 48, 28, k.col(c.color), 6);
  });
  if (calls.length % nCol) { const kc = rowPos.keyCell; k.fillRect('cards2', kc.x + IN, kc.y, Rw - 2 * IN, kc.rh, paper, 12); }

  // --- plan view geometry (machines): the envelope from the opaque extents of the views, at the sheet scale
  const bodyOf = (name) => { const i = views.findIndex(([n]) => n === name); if (i < 0) return null; const b = pngBBox(resolve(dir, views[i][1]), 250); return b ? { ...b, sc: sc } : null; };
  const bF = bodyOf('front') || bodyOf('back'), bS = bodyOf('side');
  const dimW = bF && front.real ? (bF.w * sc) / ppm : null;
  const dimL = bS && vs.every((v) => v.real) ? (bS.w * sc) / ppm : null;
  const havePlan = planNeeded && dimW && dimL;

  // --- sprites: turnaround, then the silhouette test (all loads before ink and text layers)
  const placed = vs.map((v, i) => put(k, 'turnaround', v, sc, cxs[i], baseY));
  const silW = silSizes.map((s) => Math.round((front.w / front.h) * s));
  const silGap = 36;
  const silTotal = silW.reduce((a, b) => a + b, 0) + silGap * 2;
  const silX0 = SX + IN + 12;
  const silBase = silTop + 48 + 256;
  // 256 px on the left; the 128 px and 64 px stand to its right, so the top right is free for the "what must survive" note
  const silCx = [silX0 + silW[0] / 2, silX0 + silW[0] + silGap + silW[1] / 2, silX0 + silW[0] + silGap + silW[1] + silGap + silW[2] / 2];
  void silTotal;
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
  const people = Math.round(ratio * 10) / 10;
  const sizeTxt = isHuman ? `${hc} heads tall` : ratio >= 1.05 ? `${fmtM(people)} people tall` : ratio <= 0.95 ? `${fmtM(Math.round(ratio * 100))}% of a person` : 'about one person tall';
  k.text('text', sizeTxt, M + IW - 28, headTop + 76, 17, { font: 'sans', color: paper, align: 'right' });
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
    k.line('guides', [[rulerX, gy], [endViews + 4, gy]], { size: edge ? 3 : 2, color: edge ? ink : muted, brush: edge ? 'pen' : 'dashed', opacity: edge ? 0.6 : 0.8 });
    // the label sits above its line, clear of the line end and of the baseline
    k.text('text', name, labX, gy - 18, 13, { font: 'mono', opacity: 0.75 });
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
  const dx = humCx + humW / 2 + 24;
  k.line('ink', [[dx, baseY - humanH], [dx, baseY]], { size: 2, opacity: 0.8 });
  k.line('ink', [[dx - 6, baseY - humanH], [dx + 6, baseY - humanH]], { size: 2 });
  k.line('ink', [[dx - 6, baseY], [dx + 6, baseY]], { size: 2 });
  k.text('text', '1.8 m', dx + 10, baseY - humanH / 2 - 8, 13, { opacity: 0.8 });
  k.text('text', 'a 1.8 m person', humCx, baseY + 34, 12, { font: 'mono', opacity: 0.65, align: 'center' });
  k.text('text', 'for scale', humCx, baseY + 50, 12, { font: 'mono', opacity: 0.65, align: 'center' });

  // --- numbered leaders onto every view
  if (withAt) {
    views.forEach(([vn], vi) => {
      const pl = placed[vi], v = vs[vi];
      if (!pl) return;
      const vcx = cxs[vi], vl = vcx - (v.w * sc) / 2, vr = vcx + (v.w * sc) / 2;
      const last = vi === nV - 1;
      const items = calls.map((c, i) => ({ i, a: anchors[i][vn] })).filter((o) => o.a).map((o) => {
        const px = pl.x + o.a[0] * pl.s, py = pl.y + o.a[1] * pl.s;
        return { i: o.i, px, py, left: last ? true : px < vcx };
      });
      for (const side of [true, false]) {
        const g = items.filter((o) => o.left === side).sort((a, b) => a.py - b.py);
        let prev = -99;
        for (const o of g) { o.dy = Math.max(o.py, prev + 30); prev = o.dy; o.dx = side ? vl - 24 : vr + 24; }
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
    });
  }

  // --- plan view and size (machines)
  if (planNeeded) {
    const PW = IW - SW - 18, px0 = M;
    title(k, 'PLAN VIEW AND SIZE', px0 + IN, rowTop + 14);
    k.text('text', 'seen from above, front to the right', px0 + IN + tw('PLAN VIEW AND SIZE', 18, 'bold') + 18, rowTop + 18, 13, { font: 'mono', opacity: 0.6 });
    if (havePlan) {
      const L = dimL, Wd = dimW;
      const areaW = PW * 0.58, areaH = bottomH - 48 - 70;
      const ps = Math.min((areaW - 70) / L, areaH / Wd); // px per metre in the plan
      const pw = L * ps, ph = Wd * ps;
      const ox = px0 + IN + 60 + (areaW - 70 - pw) / 2, oy = rowTop + 48 + 20 + (areaH - ph) / 2;
      // envelope and centre lines
      k.fillRect('cards2', ox, oy, pw, ph, paper, 10);
      k.frame('ink', ox, oy, pw, ph, { radius: 10, size: 3 });
      k.line('guides', [[ox, oy + ph / 2], [ox + pw, oy + ph / 2]], { size: 2, color: muted, brush: 'dashed' });
      k.line('guides', [[ox + pw / 2, oy], [ox + pw / 2, oy + ph]], { size: 2, color: muted, brush: 'dashed' });
      // each callout placed from its side-view position (along the length) and its front or back position (across)
      calls.forEach((c, i) => {
        const aS = anchors[i].side, aF = anchors[i].front, aB = anchors[i].back;
        if (!aS || !(aF || aB) || !bS || !bF) return;
        const along = Math.max(0.04, Math.min(0.96, (aS[0] - bS.x) / bS.w));
        let across;
        if (aF) across = 1 - Math.max(0.06, Math.min(0.94, (aF[0] - bF.x) / bF.w)); // front view: the vehicle's left is on the viewer's right
        else across = Math.max(0.06, Math.min(0.94, (aB[0] - bF.x) / bF.w)); // back view: the vehicle's left is on the viewer's left
        const cx1 = ox + along * pw, cy1 = oy + across * ph;
        k.fillEllipse('ink', cx1, cy1, 11, 11, paper);
        k.steps.push({ tool: 'stroke', layer: 'ink', brush: 'pen', size: 2, color: ink, shape: 'ellipse', cx: Math.round(cx1), cy: Math.round(cy1), rx: 11, ry: 11 });
        k.text('text', String(i + 1), cx1, cy1 - 7, 12, { font: 'bold', align: 'center' });
      });
      // front arrow
      k.arrow('ink', [ox + pw + 12, oy + ph / 2], [ox + pw + 46, oy + ph / 2], { size: 3, head: 11 });
      k.text('text', 'FRONT', ox + pw + 52, oy + ph / 2 - 8, 13, { font: 'bold' });
      // dimensions
      const dyL = oy + ph + 24, dxW = ox - 26;
      k.arrow('ink', [ox, dyL], [ox + pw, dyL], { size: 2, head: 8, both: true });
      k.text('text', `LENGTH ${fmtM(Math.round(L * 10) / 10)} m`, ox + pw / 2, dyL + 8, 14, { font: 'bold', align: 'center' });
      k.arrow('ink', [dxW, oy], [dxW, oy + ph], { size: 2, head: 8, both: true });
      k.text('text', `WIDTH ${fmtM(Math.round(Wd * 10) / 10)} m`, dxW - 10, oy + ph / 2 - 8, 14, { font: 'bold', align: 'right' });
      // size table on the right
      const tx = px0 + IN + areaW + 30, ty = rowTop + 66, colw = PW - areaW - IN - 30 - IN;
      const rows = [['HEIGHT', `${fmtM(heightM)} m`], ['LENGTH', `${fmtM(Math.round(L * 10) / 10)} m`], ['WIDTH', `${fmtM(Math.round(Wd * 10) / 10)} m`], ['VS A PERSON', `${fmtM(people)} x 1.8 m`]];
      rows.forEach(([a, b], r) => {
        const ry = ty + r * 52;
        k.fillRect('cards2', tx, ry, colw, 42, paper, 10);
        k.text('text', a, tx + 14, ry + 14, 13, { font: 'mono', opacity: 0.7 });
        k.text('text', b, tx + colw - 14, ry + 8, 24, { font: 'bold', align: 'right' });
        k.frame('ink', tx, ry, colw, 42, { radius: 10, size: 2, opacity: 0.45 });
      });
      k.text('text', 'Length and width are the opaque extents of the side and front views at the sheet scale. Numbered dots are the callouts seen from above.', tx, ty + rows.length * 52 + 6, 13, { font: 'sans', opacity: 0.75, maxWidth: colw, lineHeight: 1.4 });
    } else k.text('text', 'plan view needs the front and side art', px0 + IN, rowTop + 70, 16, { font: 'mono', opacity: 0.6 });
  }

  // --- callouts list
  title(k, 'CALLOUTS', Rx + IN, callTop + 14);
  k.text('text', 'part, material, finish, colour, and the views it is marked on', Rx + IN + tw('CALLOUTS', 18, 'bold') + 18, callTop + 18, 13, { font: 'mono', opacity: 0.6 });
  calls.forEach((c, i) => {
    const g = rowGeo[i], { x: cx0, y: ry, rh } = rowPos[i];
    k.frame('ink', cx0 + IN, ry, Rw - 2 * IN, rh, { radius: 12, size: 2, opacity: 0.5 });
    k.fillEllipse('ink', cx0 + IN + 24, ry + 32, 14, 14, gold);
    k.steps.push({ tool: 'stroke', layer: 'ink', brush: 'pen', size: 2, color: ink, shape: 'ellipse', cx: cx0 + IN + 24, cy: Math.round(ry + 32), rx: 14, ry: 14 });
    k.text('text', String(i + 1), cx0 + IN + 24, ry + 24, 15, { font: 'bold', align: 'center' });
    const tx = cx0 + IN + 48;
    k.text('text', c.part, tx, ry + 10, 18, { font: 'bold', maxWidth: g.textW });
    k.text('text', c.material, tx, ry + 10 + g.pH + 4, 16, { font: 'sans', maxWidth: g.textW, opacity: 0.85 });
    if (withAt) k.text('text', 'marked: ' + (markedOn(i) || 'none'), tx, ry + 10 + g.pH + 4 + g.mH + 8, 12, { font: 'mono', opacity: 0.6 });
    const swX = cx0 + Rw - IN - 56 + 4;
    k.frame('ink', swX, ry + 8, 48, 28, { radius: 6, size: 2 });
    k.text('text', c.color, cx0 + Rw - IN - 6, ry + 39, 11, { font: 'mono', align: 'right', opacity: 0.8 });
    chip(k, FIN(c.finish), swX - 12 - g.cw, ry + 10, { size: chipSize, fill: muted, textColor: paper, padX: 11 });
  });
  if (calls.length % nCol) {
    // the empty cell holds the finish key, so the chips on the rows above are explained
    const kc = rowPos.keyCell;
    k.frame('ink', kc.x + IN, kc.y, Rw - 2 * IN, kc.rh, { radius: 12, size: 2, opacity: 0.35, brush: 'dashed' });
    k.text('text', 'FINISH KEY', kc.x + IN + 16, kc.y + 10, 13, { font: 'mono', opacity: 0.7 });
    const key = [['SATIN', 'soft sheen'], ['MATTE', 'no sheen'], ['METAL', 'bright edge, brushed'], ['GLOSS', 'sharp reflections']];
    key.forEach(([a, b], r) => {
      const col = r % 2, row = Math.floor(r / 2);
      const kx = kc.x + IN + 16 + col * ((Rw - 2 * IN - 32) / 2), ky = kc.y + 32 + row * Math.max(22, (kc.rh - 44) / 2);
      chip(k, a, kx, ky, { size: 11, fill: muted, textColor: paper, padX: 9 });
      k.text('text', b, kx + tw(a, 11, 'bold') + 30, ky + 2, 13, { font: 'sans', opacity: 0.8 });
    });
  }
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
  // what must still read at 64 px: the first three callout parts, then the verdict line
  {
    const noteX = silX0 + silW[0] + silGap, noteW = SX + SW - IN - noteX;
    const noteTop = silTop + 56, noteBot = silBase - silSizes[1] - 30;
    const parts = calls.slice(0, 3).map((c) => c.part);
    const txt = parts.length ? `Still separate at 64 px: ${parts.join(', ')}.` : 'Read the outline at 64 px.';
    let fs = 17; while (fs > 12 && th(txt, fs, 'sans', noteW) * 1.15 > noteBot - noteTop - 24) fs -= 1;
    k.text('text', 'MUST SURVIVE', noteX, noteTop, 13, { font: 'mono', opacity: 0.7 });
    k.text('text', txt, noteX, noteTop + 22, fs, { font: 'sans', maxWidth: noteW, lineHeight: 1.4, opacity: 0.9 });
  }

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

// Plain colour word for a hex: the palette key may be a poetic name ("sand") that disagrees with the colour.
function colourWord(hex) {
  const n = parseInt(hex.slice(1, 7), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let hue = 0;
  if (d) hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hue = (hue * 60 + 360) % 360;
  const hn = hue < 15 || hue >= 345 ? 'red' : hue < 40 ? 'orange' : hue < 65 ? 'yellow' : hue < 165 ? 'green' : hue < 195 ? 'teal' : hue < 255 ? 'blue' : hue < 300 ? 'purple' : 'pink';
  const tone = l < 0.25 ? 'dark ' : l > 0.7 ? 'light ' : '';
  if (sat < 0.05) return tone + 'grey';
  if (sat < 0.22) return `${tone}grey-${hn}`;
  if (hn === 'orange') return sat >= 0.95 ? 'amber' : l > 0.55 ? 'soft orange' : tone + 'orange';
  return tone + hn;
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

  // row A: key art and the palette bar in the left card; value study and the focus overlay stacked on the right
  const Lw = 1180, Rw = IW - Lw - 18, Rx = M + Lw + 18;
  const aw = Lw - 2 * 20, ah = Math.round(aw * 9 / 16);
  const bw = Rw - 2 * 20, bh = Math.round(bw * 9 / 16);
  const fA = fit(dir, set.image, aw, ah, 16 / 9), fB = fit(dir, set.image, bw, bh, 16 / 9);
  const LEG = 40; // legend strip under the overlay image
  const cardB1 = 44 + bh + 20, cardB2 = 44 + bh + 20 + LEG;
  const rowA = Math.max(44 + ah + 16 + 34 + 90 + 18, cardB1 + 18 + cardB2);
  const barH = rowA - 44 - ah - 16 - 34 - 18;
  // row B: gates (left) and light notes (right)
  const gres = readGates(dir, `set-${set.id}.png`);
  const gates = gres.state === 'ok' ? gres.r.gates : [];
  const GW = 860, NW0 = IW - GW - 18, NX = M + GW + 18;
  const paras = String(set.notes || '').split(/(?<=[.!?])\s+(?=[A-Z][a-z]+:)/).map((p) => { const m = /^([A-Za-z ]+):\s*([\s\S]*)$/.exec(p); return m ? { lab: m[1], body: m[2] } : { lab: '', body: p }; });
  const NW = NW0 - 2 * IN;
  const NS = 18, NLH = 1.55;
  const bodyH = (t) => Math.ceil(th(t, NS, 'sans', NW) * NLH / 1.28);
  const paraH = paras.map((p) => (p.lab ? 24 : 0) + bodyH(p.body) + 20);
  const notesH = 56 + (set.notes ? paraH.reduce((a, b) => a + b, 0) : 30) + 10;
  const gatesBase = 52 + 28 + (gres.state === 'ok' ? Math.max(1, gates.length) * 32 : 44) + 20;
  const rowB = Math.max(gatesBase, notesH);
  // spread the gate rows so the table fills its card
  const GR = gres.state === 'ok' && gates.length ? Math.max(32, Math.min(44, Math.floor((rowB - 52 - 28 - 20) / gates.length))) : 32;

  let y = M;
  const bandTop = y; y += bandH + 18;
  const artTop = y; y += rowA + 18;
  const rowBTop = y; y += rowB + M;
  const H = y;

  k.fillRect('cards', M, bandTop, IW, bandH, ink, 18);
  k.fillRect('cards', M, artTop, Lw, rowA, '#ffffff', 16, 0.55);
  const stretch = rowA - cardB1 - 18 - cardB2; // right cards share the row height
  const cardB1h = cardB1 + Math.floor(stretch / 2), cardB2h = rowA - cardB1h - 18;
  k.fillRect('cards', Rx, artTop, Rw, cardB1h, '#ffffff', 16, 0.55);
  const ovTop = artTop + cardB1h + 18;
  k.fillRect('cards', Rx, ovTop, Rw, cardB2h, '#ffffff', 16, 0.55);
  k.fillRect('cards', M, rowBTop, GW, rowB, '#ffffff', 16, 0.55);
  k.fillRect('cards', NX, rowBTop, NW0, rowB, '#ffffff', 16, 0.55);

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

  // palette bar swatch fills go below the text layers (the bar sits under the key art, inside its card)
  const barTop = ay + ah + 16;
  const segs = [['dominant', 0.7, sp.dominant], ['secondary', 0.2, sp.secondary], ['accent', 0.1, sp.accent]];
  const bwTot = Lw - 40, barY = barTop + 34;
  let sx = M + 20;
  const segGeo = segs.map(([role, frac, name]) => { const w = Math.round(bwTot * frac); const g = { role, frac, name, x: sx, w }; sx += w; return g; });
  for (const s of segGeo) k.fillRect('cards2', s.x, barY, s.w, barH, k.col(s.name), 0);

  k.layer('ink'); k.layer('text');
  k.text('text', set.name, M + 28, bandTop + 16, nameSize, { font: 'round', color: paper });
  const todX = M + 30, todW = tw('TIME OF DAY', 13, 'mono');
  k.text('text', 'TIME OF DAY', todX, bandTop + 82, 13, { font: 'mono', color: gold });
  k.text('text', set.time, todX + todW + 16, bandTop + 79, 18, { font: 'bold', color: paper });
  // key light sits in its own column, clear of the glow on the title side
  if (concept.light) k.text('text', `KEY LIGHT ${String(concept.light).toUpperCase()}`, todX + todW + 16 + tw(String(set.time), 18, 'bold') + 56, bandTop + 82, 13, { font: 'mono', color: gold });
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

  // overlay: bands as thin outlines with a one-letter tag, focal as a gold box; the legend sits under the image
  const ox = bx + fB.x, oy = by2 + fB.y;
  const pct = (a) => Math.round(a * 100);
  const outline = (rx, ry, rw, rh, tag, hot) => {
    k.frame('ink', rx, ry, rw, rh, { radius: 0, size: hot ? 7 : 5, color: ink, opacity: 0.75 });
    k.frame('ink', rx, ry, rw, rh, { radius: 0, size: hot ? 4 : 2, color: hot ? gold : paper });
    if (tag) chip(k, tag, rx + 6, ry + 6, { size: 12, fill: paper, textColor: ink, padX: 7 });
  };
  const bands = Object.entries(set.depth_bands || {}).filter(([, rng]) => Array.isArray(rng) && rng.length >= 2);
  const tagOf = (name, i) => { const t = String(name)[0].toUpperCase(); return bands.slice(0, i).some(([n]) => String(n)[0].toUpperCase() === t) ? String(i + 1) : t; };
  bands.forEach(([name, rng], i) => outline(ox + 3, oy + rng[0] * fB.h + 3, fB.w - 6, Math.max(6, (rng[1] - rng[0]) * fB.h - 6), tagOf(name, i), false));
  const fo = set.focal;
  if (fo) outline(ox + fo.x * fB.w, oy + fo.y * fB.h, fo.w * fB.w, fo.h * fB.h, '', true);
  else k.text('text', 'no focal box declared', bx + fB.x + 8, by2 + fB.y + fB.h + 4, 12, { font: 'mono', opacity: 0.6 });
  // legend strip
  {
    let lx = ox, ly = by2 + fB.h + 14;
    const items = bands.map(([name, rng], i) => ({ tag: tagOf(name, i), txt: `${String(name).toUpperCase()} ${pct(rng[0])}-${pct(rng[1])}%` }));
    for (const it of items) {
      chip(k, it.tag, lx, ly - 2, { size: 12, fill: paper, textColor: ink, padX: 7 });
      k.frame('ink', lx, ly - 2, Math.ceil(tw(it.tag, 12, 'bold') + 14), Math.ceil(12 * 1.7), { radius: 10, size: 2, opacity: 0.6 });
      const t0 = lx + Math.ceil(tw(it.tag, 12, 'bold') + 14) + 6;
      k.text('text', it.txt, t0, ly, 13, { font: 'mono', opacity: 0.85 });
      lx = t0 + tw(it.txt, 13, 'mono') + 16;
    }
    if (fo) {
      k.fillRect('ink', lx, ly + 1, 22, 14, gold, 2);
      k.frame('ink', lx, ly + 1, 22, 14, { radius: 2, size: 2 });
      k.text('text', 'FOCAL', lx + 28, ly, 13, { font: 'mono', opacity: 0.85 });
    }
  }

  // palette split bar: the big word is the colour itself, the palette key is shown small
  title(k, 'PALETTE SPLIT  70 / 20 / 10', M + 24, barTop + 6);
  for (const s of segGeo) {
    const hex = k.col(s.name), dark = lum(hex) < 0.55, tc = dark ? paper : ink;
    k.text('text', s.role.toUpperCase(), s.x + 14, barY + 8, 13, { font: 'mono', color: tc, opacity: 0.85 });
    const cw0 = colourWord(hex);
    let ns2 = 22;
    while (ns2 > 11 && tw(cw0, ns2, 'bold') > s.w - 28) ns2 -= 1;
    k.text('text', cw0, s.x + 14, barY + 28, ns2, { font: 'bold', color: tc });
    const t3 = `${Math.round(s.frac * 100)}%  ${hex}`;
    let s3 = 14; while (s3 > 9 && tw(t3, s3) > s.w - 28) s3 -= 1;
    k.text('text', t3, s.x + 14, barY + 28 + ns2 + 8, s3, { color: tc });
    const t4 = `palette key: ${s.name}`;
    let s4 = 12; while (s4 > 8 && tw(t4, s4, 'mono') > s.w - 28) s4 -= 1;
    k.text('text', t4, s.x + 14, barY + 28 + ns2 + 8 + s3 + 6, s4, { font: 'mono', color: tc, opacity: 0.8 });
  }
  k.frame('ink', M + 20, barY, bwTot, barH, { radius: 0, size: 4 });
  k.line('ink', [[M + 20 + Math.round(bwTot * 0.7), barY], [M + 20 + Math.round(bwTot * 0.7), barY + barH]], { size: 3 });
  k.line('ink', [[M + 20 + Math.round(bwTot * 0.9), barY], [M + 20 + Math.round(bwTot * 0.9), barY + barH]], { size: 3 });

  // gates table
  title(k, 'GATES', M + 24, rowBTop + 14);
  const gx = M + 24, c1 = gx, c2 = gx + 300, c3 = gx + 470, c4 = gx + 660;
  if (gres.state === 'ok') {
    const pass = gres.r.pass;
    chip(k, pass ? 'ALL PASS' : 'FAILS', gx + tw('GATES', 18, 'bold') + 16, rowBTop + 11, { size: 13, fill: pass ? muted : ink, textColor: paper, padX: 11 });
    const hy2 = rowBTop + 52;
    [['Gate', c1], ['Value', c2], ['Want', c3], ['Result', c4]].forEach(([t, x]) => k.text('text', t.toUpperCase(), x, hy2, 13, { font: 'mono', opacity: 0.7 }));
    let gy = hy2 + 28;
    for (const g of gates) {
      const state = !g.ok ? 'FAIL' : g.warn ? 'WARN' : 'PASS';
      if (state !== 'PASS') k.fillRect('cards2', M + 16, gy - 4, GW - 32, GR - 2, state === 'FAIL' ? k.col('sand') : paper, 8, state === 'FAIL' ? 0.35 : 1);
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
    k.text('text', msg, gx, rowBTop + 60, 17, { font: 'mono', opacity: 0.75, maxWidth: GW - 48 });
  }

  // light notes
  title(k, 'LIGHT SETUP', NX + 24, rowBTop + 14);
  let ny = rowBTop + 56;
  if (set.notes) {
    paras.forEach((p) => {
      if (p.lab) { k.text('text', p.lab.toUpperCase(), NX + 24, ny, 13, { font: 'mono', opacity: 0.7 }); ny += 24; }
      k.text('text', p.body, NX + 24, ny, NS, { font: 'sans', maxWidth: NW, lineHeight: NLH });
      ny += bodyH(p.body) + 20;
    });
  } else k.text('text', 'No notes written for this set yet.', NX + 24, ny, 16, { opacity: 0.6 });

  return { file: `gen/set-${set.id}.scene.json`, scene: { canvas: baseCanvas(k, W, H, `${set.name} set sheet`), steps: k.steps, save: { png: `../out/setsheet-${set.id}.png` } } };
}
