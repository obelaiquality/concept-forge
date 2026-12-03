// Character sheets and set sheets.
//   cast member  -> gen/sheet-<id>.scene.json    -> ../out/sheet-<id>.png
//   set          -> gen/set-<id>.scene.json      -> ../out/setsheet-<id>.png
//
// Sprites are 512x640 canvases whose figure fills only part of the frame, and load_image cannot
// crop. So each sprite is framed by its opaque bounding box (lib/pngbbox.mjs): the scale and the
// offset are chosen so the box fills its cell. Nothing opaque lies outside the box, so the empty
// margins that spill into neighbour cells draw nothing. One scale is shared by every view of the
// turnaround (heights compare) and one by the expression/pose row. A missing PNG falls back to the
// labelled placeholder at a guessed size.
import { resolve } from 'node:path';
import { Kit, baseCanvas, pngSize, textHeight } from './board.mjs';
import { pngBBox } from '../lib/pngbbox.mjs';
import { layoutText } from '../../vendor/drawing-mcp/src/text.js';
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { realCast, realSet } from './sheets-real.mjs';

const { decodePNG } = await import(pathToFileURL(resolve(import.meta.dirname, '..', '..', 'vendor', 'drawing-mcp', 'src', 'png.js')).href);
const lum709 = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b; // the weights adjust_layer grayscale uses

// Two cut points (0..255) for a 3-level value study: multi-Otsu on a 256-bin luminance histogram,
// which picks the two cuts that best separate the image into three value groups. The histogram comes
// from the set's real PNG when it exists (so the cuts suit the image); before the first render it
// falls back to the palette's own lightness values (equal weight each). Fixed cuts (the old
// posterize 3) put most palette colours in one group and left the study as two flat greys.
export function valueCuts(imgPath, paletteHex) {
  const hist = new Float64Array(256);
  if (imgPath && existsSync(imgPath)) {
    try {
      const { data } = decodePNG(readFileSync(imgPath));
      for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 8) hist[Math.min(255, Math.round(lum709(data[i], data[i + 1], data[i + 2])))]++;
    } catch { /* fall through to the palette */ }
  }
  if (!hist.some((v) => v > 0)) for (const h of paletteHex) { const n = parseInt(h.slice(1, 7), 16); hist[Math.round(lum709(n >> 16, (n >> 8) & 255, n & 255))]++; }
  const P = new Float64Array(257), S = new Float64Array(257);
  for (let i = 0; i < 256; i++) { P[i + 1] = P[i] + hist[i]; S[i + 1] = S[i] + hist[i] * i; }
  const cls = (a, b) => { const w = P[b] - P[a]; return w ? (S[b] - S[a]) ** 2 / w : 0; }; // between-class term for bins [a,b)
  let best = -1, c1 = 85, c2 = 170;
  for (let a = 1; a < 255; a++) for (let b = a + 1; b < 256; b++) {
    const v = cls(0, a) + cls(a, b) + cls(b, 256);
    if (v > best) { best = v; c1 = a; c2 = b; }
  }
  return [c1, c2];
}
// brightness percent that moves luminance `cut` to 128; after contrast 100 that is a hard threshold
const cutBrightness = (cut) => Math.max(-100, Math.min(100, Math.round(((128 - cut) / 2.55) * 10) / 10));

const W = 1600, M = 40, IW = W - 2 * M;
const lum = (hex) => { const n = parseInt(hex.slice(1, 7), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const label = (k, layer, t, x, y) => k.text(layer, t.toUpperCase(), x, y, 14, { font: 'mono', opacity: 0.7 });
const title = (k, t, x, y) => k.text('text', t, x, y, 18, { font: 'bold' });

// Real text metrics from the same vector engine the runner uses.
const tw = (t, size, font = 'sans') => layoutText({ text: String(t), size, font }).blockW;
const th = (t, size, font = 'sans', maxW = 0) => layoutText({ text: String(t), size, font, maxWidth: maxW }).blockH;
// A chip sized from the measured label (Kit.chip estimates, and under-measures wide fonts).
function chip(k, label, x, y, { size = 15, fill, textColor, font = 'bold', padX = 12 } = {}) {
  const w = Math.ceil(tw(label, size, font) + padX * 2), h = Math.ceil(size * 1.7);
  k.fillRect('ink', x, y, w, h, fill, h / 2);
  k.text('text', label, x + w / 2, y + (h - size) / 2, size, { font, color: textColor, align: 'center' });
  return { w, h };
}

// Fit an image (real dimensions when the file exists) into a box; align 'bottom' or 'middle'.
function fit(dir, relPath, bw, bh, fallbackAspect = 1, align = 'middle') {
  const sz = pngSize(resolve(dir, relPath)) || { w: Math.round(1000 * fallbackAspect), h: 1000 };
  const sc = Math.min(bw / sz.w, bh / sz.h);
  const w = Math.round(sz.w * sc), h = Math.round(sz.h * sc);
  return { w, h, x: 0, y: align === 'bottom' ? bh - h : (bh - h) / 2 };
}

// Opaque box of a sprite, or a guessed full-frame box (the placeholder path) when the PNG is missing.
function sprite(dir, relPath, guessH) {
  const abs = resolve(dir, relPath);
  const bb = pngBBox(abs);
  if (bb) return { path: relPath, real: true, ...bb };
  const gh = Math.round(guessH), gw = Math.round(guessH * 0.85);
  return { path: relPath, real: false, x: 0, y: 0, w: gw, h: gh, width: gw, height: gh };
}
// load_image step that puts the sprite's box at (bx, by) with its bottom-centre inside a cell:
// the box is centred on cx and its bottom edge sits on baseY, at scale sc.
function place(k, layer, sp, sc, cx, baseY) {
  const w = Math.round(sp.width * sc), h = Math.round(sp.height * sc), s = w / sp.width;
  const x = Math.round(cx - (sp.x + sp.w / 2) * s), y = Math.round(baseY - (sp.y + sp.h) * s);
  k.steps.push({ tool: 'load_image', path: '../' + sp.path, layer, x, y, width: w, height: h, placeholder: true });
}
// Largest scale in [lo, hi] for which fits(sc) holds (fits is monotone: true for small scales).
function solveScale(fits, hi, lo = 0.05) {
  if (fits(hi)) return hi;
  let a = lo, b = hi;
  for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (fits(m)) a = m; else b = m; }
  return a;
}

export function generate(concept, dir) {
  return [...(concept.cast || []).map((c) => sheet(concept, dir, c)), ...(concept.sets || []).map((s) => setSheet(concept, dir, s))];
}

// ---------- character sheet ----------
function sheet(concept, dir, cast) {
  if (concept.style === 'realism') return realCast(concept, dir, cast, { tw, th, chip, title });
  const k = new Kit(concept);
  const { ink, paper } = k;
  const gold = k.col('gold');
  k.layer('cards');
  k.layer('cards2');
  let y = M;
  const IN = 24; // card inner padding
  const card = (h) => { const top = y; k.fillRect('cards', M, top, IW, h, '#ffffff', 16, 0.55); y += h + 18; return top; };

  // --- header band (measured)
  const rightW = 300;
  const colW = (IW - 56 - 2 * 28 - rightW - 28) / 3;
  const fields = [['Wants', cast.want], ['Needs', cast.need], ['Flaw', cast.flaw]];
  const fH = Math.max(...fields.map(([, t]) => th(t, 17, 'sans', colW)));
  const hookTxt = 'Hook: ' + cast.hook;
  const hookH = th(hookTxt, 17, 'round', IW - 56);
  const nameSize = 48;
  const headH = Math.max(24 + 60 + 14 + 18 + fH + 16 + hookH + 20, 150);
  const headTop = y; k.fillRect('cards', M, headTop, IW, headH, ink, 18); y += headH + 18;

  // --- palette: a full-width swatch bar
  const pal = cast.colors || [];
  const chipH = 44, chipGap = 16;
  const chipW = pal.length ? Math.floor((IW - 2 * IN - chipGap * (pal.length - 1)) / pal.length) : 0;
  const palTop = card(14 + 18 + 14 + chipH + 10 + 18 + 14);

  // --- turnaround: equal columns, one shared scale, bottoms on one baseline
  const views = Object.entries(cast.views || {});
  const guessH = (cast.height_px || 300) * 1.15;
  const vs = views.map(([, p]) => sprite(dir, p, guessH));
  const nV = Math.max(1, views.length);
  const colWt = (IW - 2 * IN) / nV;
  const maxBH = Math.max(1, ...vs.map((s) => s.h)), maxBW = Math.max(1, ...vs.map((s) => s.w));
  const sc = Math.min(1.8, 470 / maxBH, (colWt - 28) / maxBW); // sprites are 512 px: past ~1.8x they blur
  const vh = Math.ceil(maxBH * sc);
  const turnTop = card(48 + 14 + vh + 12 + 22 + 14);
  const baseY = turnTop + 48 + 14 + vh;
  const colCx = (i) => M + IN + colWt * (i + 0.5);

  // --- silhouette: same columns, at least 60% of the turnaround height
  const ssc = sc * 0.66;
  const sVh = Math.ceil(maxBH * ssc);
  const silTop = card(48 + 8 + sVh + 18);
  const silBase = silTop + 48 + 8 + sVh;

  // --- expressions and poses: one row when the figures stay big enough, else a row each
  const items = [
    ...Object.entries(cast.expressions || {}).map(([n, p]) => ({ group: 'EXPRESSIONS', name: n, sp: sprite(dir, p, guessH) })),
    ...Object.entries(cast.poses || {}).map(([n, p]) => ({ group: 'POSES', name: n, sp: sprite(dir, p, guessH) })),
  ];
  const PAD = 14, CG = 14, GG = 34, LW = 14;
  const cellW = (it, s) => Math.max(it.sp.w * s + 2 * PAD, tw(it.name.toUpperCase(), 14, 'bold') + 14);
  const rowW = (its, s) => its.reduce((a, it) => a + cellW(it, s), 0) + CG * (its.length - 1);
  const groups = [...new Set(items.map((i) => i.group))].map((g) => items.filter((i) => i.group === g));
  const AW = IW - 2 * IN;
  const solveRow = (its, ngroups) => {
    const mh = Math.max(1, ...its.map((i) => i.sp.h));
    return solveScale((s) => rowW(its, s) + GG * (ngroups - 1) <= AW, Math.min(1.8, 300 / mh));
  };
  const rows = []; // { groups: [items], sc }
  if (groups.length) {
    const one = solveRow(items, groups.length), mh1 = Math.max(...items.map((i) => i.sp.h));
    if (groups.length === 1 || one * mh1 >= 210) rows.push({ groups, sc: one });
    else for (const g of groups) rows.push({ groups: [g], sc: solveRow(g, 1) });
  }
  const rowLayout = rows.map((r) => {
    const its = r.groups.flat(), mh = Math.max(...its.map((i) => i.sp.h));
    const ch = Math.ceil(mh * r.sc) + 2 * PAD;
    const top = card(48 + ch + 8 + 14 + 18);
    return { ...r, ch, top, cy: top + 48 };
  });
  const H = y - 18 + M;

  // --- sprites (all loads first, then ink/text layers above them)
  const L = { turn: 'turnaround', sil: 'silhouette', ex: 'expressions', po: 'poses' };
  vs.forEach((sp, i) => place(k, L.turn, sp, sc, colCx(i), baseY));
  vs.forEach((sp, i) => place(k, L.sil, sp, ssc, colCx(i), silBase));
  if (views.length) k.steps.push({ tool: 'adjust_layer', layer: L.sil, brightness: -100, lightness: -100 });
  // cell geometry for the expression/pose rows
  const cells = [];
  for (const r of rowLayout) {
    const total = rowW(r.groups.flat(), r.sc) + GG * (r.groups.length - 1);
    const n = r.groups.flat().length;
    const grow = Math.min(60, Math.max(0, (AW - total) / n));
    let x = M + IN + Math.max(0, (AW - (total + grow * n)) / 2);
    r.groups.forEach((g, gi) => {
      const gx0 = x;
      g.forEach((it) => {
        const w = cellW(it, r.sc) + grow;
        cells.push({ it, x, y: r.cy, w, h: r.ch, r });
        x += w + CG;
      });
      r.gx = r.gx || []; r.gx.push({ name: g[0].group, x: gx0, end: x - CG });
      x += GG - CG;
    });
  }
  for (const c of cells) k.fillRect('cards2', c.x, c.y, c.w, c.h, paper, 10);
  for (const c of cells) place(k, c.it.group === 'POSES' ? L.po : L.ex, c.it.sp, c.r.sc, c.x + c.w / 2, c.y + c.h - PAD);

  k.layer('guides');
  k.layer('ink');
  k.layer('text');

  // header content: name, then the role chip after its measured width
  const nameFont = 'round';
  let ns = nameSize;
  const maxNameW = IW - 56 - rightW - 160;
  while (ns > 30 && tw(cast.name, ns, nameFont) > maxNameW) ns -= 2;
  const nameW = tw(cast.name, ns, nameFont);
  k.text('text', cast.name, M + 28, headTop + 20 + (nameSize - ns) / 2, ns, { font: nameFont, color: paper });
  chip(k, String(cast.role).toUpperCase(), M + 28 + nameW + 24, headTop + 20 + nameSize * 0.5 - 13, { size: 15, fill: gold, textColor: ink });
  // shape language block, right edge inside the band
  const sx = M + IW - 28 - rightW;
  k.text('text', 'SHAPE  VS  CONTRAST', sx, headTop + 16, 13, { font: 'mono', color: k.col('sand'), opacity: 0.9 });
  k.shapeIcon('ink', cast.shape, sx + 24, headTop + 64, 20, k.col(cast.colors?.[0] || 'moss'), ink);
  k.text('text', 'vs', sx + 76, headTop + 52, 20, { font: 'round', color: paper });
  k.shapeIcon('ink', cast.contrast_shape, sx + 134, headTop + 64, 20, k.col(cast.colors?.[1] || 'sand'), ink);
  let ss = 17; const shapeTxt = `${cast.shape} / ${cast.contrast_shape}`;
  while (ss > 11 && tw(shapeTxt, ss) > rightW) ss -= 1;
  k.text('text', shapeTxt, sx, headTop + 96, ss, { font: 'sans', color: paper });
  k.text('text', `${cast.head_count} heads tall`, sx, headTop + 96 + ss * 1.5, 15, { color: paper });
  const fy = headTop + 24 + 60 + 14;
  fields.forEach(([lab, t], i) => {
    const fx = M + 28 + i * (colW + 28);
    k.text('text', lab.toUpperCase(), fx, fy, 14, { font: 'mono', color: gold });
    k.text('text', t, fx, fy + 22, 17, { font: 'sans', color: paper, maxWidth: colW });
  });
  k.text('text', hookTxt, M + 28, fy + 22 + fH + 16, 17, { font: 'round', color: paper, maxWidth: IW - 56 });

  // palette
  title(k, 'PALETTE', M + IN, palTop + 14);
  pal.forEach((n, i) => {
    const hex = k.col(n), cx = M + IN + i * (chipW + chipGap), cy = palTop + 46;
    k.fillRect('cards2', cx, cy, chipW, chipH, hex, 12);
    k.frame('ink', cx, cy, chipW, chipH, { radius: 12, size: 3 });
    k.text('text', n, cx + 2, cy + chipH + 8, 15, { font: 'sans' });
    k.text('text', hex, cx + chipW - 2, cy + chipH + 9, 13, { opacity: 0.8, align: 'right' });
  });
  // turnaround: ruler from the front view's real figure height
  title(k, 'TURNAROUND', M + IN, turnTop + 14);
  k.text('text', 'one shared baseline, one scale, head-count ruler', M + IN + tw('TURNAROUND', 18, 'bold') + 20, turnTop + 18, 13, { font: 'mono', opacity: 0.6 });
  const heads = cast.head_count || 1;
  const front = vs[Math.max(0, views.findIndex(([n]) => n === 'front'))] || vs[0];
  const hp = (front ? front.h : guessH) * sc, unit = hp / heads;
  const marks = []; for (let j = 0; j * unit <= hp + 1; j++) marks.push(j);
  if (Math.abs(marks[marks.length - 1] * unit - hp) > 2) marks.push(heads);
  for (const j of marks) {
    const ly = baseY - j * unit;
    k.line('guides', [[M + 20, ly], [M + IW - 20, ly]], { size: j === 0 ? 3 : 2, color: j === 0 ? ink : k.col(cast.colors?.[1] || 'sand_shade'), brush: j === 0 ? 'pen' : 'dashed', opacity: j === 0 ? 0.55 : 0.5 });
    if (j > 0) k.text('text', String(Math.round(j * 100) / 100), M + 26, ly - 16, 13, { opacity: 0.6 });
  }
  views.forEach(([name], i) => k.text('text', name.toUpperCase(), colCx(i), baseY + 12, 15, { font: 'bold', align: 'center' }));
  // silhouette
  title(k, 'SILHOUETTE TEST', M + IN, silTop + 14);
  k.text('text', 'can you tell it from the other cast at a glance?', M + IN + tw('SILHOUETTE TEST', 18, 'bold') + 20, silTop + 18, 13, { font: 'mono', opacity: 0.6 });
  // expressions and poses
  for (const r of rowLayout) {
    r.gx.forEach((g, gi) => {
      title(k, g.name, g.x, r.top + 14);
      if (gi > 0) k.line('ink', [[g.x - GG / 2, r.cy], [g.x - GG / 2, r.cy + r.ch]], { size: 2, opacity: 0.25 });
    });
  }
  for (const c of cells) {
    k.frame('ink', c.x, c.y, c.w, c.h, { radius: 10, size: 2, opacity: 0.35 });
    k.text('text', c.it.name.toUpperCase(), c.x + c.w / 2, c.y + c.h + 8, 14, { font: 'bold', align: 'center' });
  }
  return { file: `gen/sheet-${cast.id}.scene.json`, scene: { canvas: baseCanvas(k, W, H, `${cast.name} character sheet`), steps: k.steps, save: { png: `../out/sheet-${cast.id}.png` } } };
}

// ---------- set sheet ----------
function setSheet(concept, dir, set) {
  if (concept.style === 'realism') return realSet(concept, dir, set, { tw, th, chip, fit, valueCuts, cutBrightness, lum, title });
  const k = new Kit(concept);
  const { ink, paper } = k;
  const gold = k.col('gold');
  k.layer('cards');
  k.layer('cards2');
  const IN = 20, gap = 24;
  const props = (concept.story_props || []).filter((p) => p.set === set.id);
  const sp = set.palette_split || {};

  // header band: name and time of day left, mood chips right (all measured)
  const moods = set.mood || [];
  const chipSize = 16, chipPad = 14, chipH = Math.ceil(chipSize * 1.7);
  const chipWs = moods.map((m) => Math.ceil(tw(m, chipSize, 'bold') + chipPad * 2));
  const chipsW = chipWs.reduce((a, b) => a + b, 0) + 10 * Math.max(0, moods.length - 1);
  let nameSize = 46;
  while (nameSize > 30 && tw(set.name, nameSize, 'round') > IW - 56 - chipsW - 40) nameSize -= 2;
  const bandH = 112;

  // key art and value study, as large as the row allows
  const aw = Math.floor((IW - 2 * IN - gap) / 2);
  const f = fit(dir, set.image, aw, Math.round(aw * 9 / 16), 16 / 9);
  const artCardH = 44 + f.h + IN;
  // palette split bar
  const barH = 96, barCardH = 40 + barH + 20;
  // story props table: columns share the width, row heights are measured
  const innerW = IW - 48;
  const colX = [M + 24 + 48], colWd = [];
  const avail = innerW - 48 - 2 * 36 - 12;
  colWd[0] = Math.round(avail * 0.28); colWd[1] = Math.round(avail * 0.36); colWd[2] = avail - colWd[0] - colWd[1];
  colX[1] = colX[0] + colWd[0] + 36; colX[2] = colX[1] + colWd[1] + 36;
  const PT = 12;
  const rowH = props.map((p) => Math.max(th(p.prop, 17, 'round', colWd[0]), th(p.implied_past, 16, 'sans', colWd[1]), th(p.player_infers, 16, 'sans', colWd[2])) + 2 * PT);
  const propsH = 50 + 24 + (rowH.length ? rowH.reduce((a, b) => a + b + 10, 0) : 44) + 6;

  let y = M;
  const bandTop = y; y += bandH + 18;
  const artTop = y; y += artCardH + 18;
  const barTop = y; y += barCardH + 18;
  const propTop = y; y += propsH + M;
  const H = y;

  k.fillRect('cards', M, bandTop, IW, bandH, ink, 18);
  k.fillRect('cards', M, artTop, IW, artCardH, '#ffffff', 16, 0.55);
  k.fillRect('cards', M, barTop, IW, barCardH, '#ffffff', 16, 0.55);
  k.fillRect('cards', M, propTop, IW, propsH, '#ffffff', 16, 0.55);

  const ax = M + IN, bx2 = ax + aw + gap, ay = artTop + 44;
  const place2 = (layer, x, opacity = 1) => k.steps.push({ tool: 'load_image', path: '../' + set.image, layer, x: Math.round(x + f.x), y: Math.round(ay + f.y), width: f.w, height: f.h, placeholder: true, ...(opacity < 1 && { opacity }) });
  place2('keyart', ax);
  // value study: two hard thresholds of the grayscale image (cuts from valueCuts), stacked 50/50, give
  // exactly three flat values: below cut 1 = black, between = mid grey, above cut 2 = white.
  const [cut1, cut2] = valueCuts(resolve(dir, set.image), Object.values(concept.palette || {}));
  place2('value', bx2);
  place2('value2', bx2, 0.5);
  [['value', cut1], ['value2', cut2]].forEach(([layer, cut]) => {
    k.steps.push({ tool: 'adjust_layer', layer, grayscale: true });
    k.steps.push({ tool: 'adjust_layer', layer, brightness: cutBrightness(cut), contrast: 100 });
  });

  k.layer('ink'); k.layer('text');
  k.text('text', set.name, M + 28, bandTop + 16, nameSize, { font: 'round', color: paper });
  k.text('text', 'TIME OF DAY', M + 30, bandTop + 82, 13, { font: 'mono', color: gold });
  k.text('text', set.time, M + 30 + tw('TIME OF DAY', 13, 'mono') + 16, bandTop + 79, 18, { font: 'bold', color: paper });
  let mx = M + IW - 28 - chipsW;
  k.text('text', 'MOOD', mx, bandTop + 26, 13, { font: 'mono', color: gold });
  moods.forEach((m, i) => { chip(k, m, mx, bandTop + 50, { size: chipSize, fill: gold, textColor: ink, padX: chipPad }); mx += chipWs[i] + 10; });

  title(k, 'KEY ART', ax + 4, artTop + 12);
  title(k, 'VALUE STUDY', bx2 + 4, artTop + 12);
  k.text('text', 'grayscale, 3 levels: does the read hold without colour?', bx2 + 4 + tw('VALUE STUDY', 18, 'bold') + 18, artTop + 15, 13, { font: 'mono', opacity: 0.6 });
  k.frame('ink', ax + f.x, ay + f.y, f.w, f.h, { radius: 6, size: 4 });
  k.frame('ink', bx2 + f.x, ay + f.y, f.w, f.h, { radius: 6, size: 4 });

  title(k, 'PALETTE SPLIT  70 / 20 / 10', M + 24, barTop + 12);
  const segs = [['dominant', 0.7, sp.dominant], ['secondary', 0.2, sp.secondary], ['accent', 0.1, sp.accent]];
  let sx = M + 24; const bwTot = IW - 48, by = barTop + 40;
  segs.forEach(([role, frac, name]) => {
    const w = Math.round(bwTot * frac), hex = k.col(name), dark = lum(hex) < 0.55, tc = dark ? paper : ink;
    k.fillRect('cards2', sx, by, w, barH, hex, 0);
    k.text('text', role.toUpperCase(), sx + 14, by + 10, 13, { font: 'mono', color: tc, opacity: 0.85 });
    k.text('text', String(name), sx + 14, by + 30, 20, { font: 'bold', color: tc });
    k.text('text', `${Math.round(frac * 100)}%  ${hex}`, sx + 14, by + 60, 14, { color: tc });
    sx += w;
  });
  k.frame('ink', M + 24, by, bwTot, barH, { radius: 0, size: 4 });
  k.line('ink', [[M + 24 + Math.round(bwTot * 0.7), by], [M + 24 + Math.round(bwTot * 0.7), by + barH]], { size: 3 });
  k.line('ink', [[M + 24 + Math.round(bwTot * 0.9), by], [M + 24 + Math.round(bwTot * 0.9), by + barH]], { size: 3 });

  // story props
  title(k, 'STORY PROPS  -  what the set says without words', M + 24, propTop + 14);
  const hy = propTop + 46;
  ['Prop', 'Implied past', 'Player infers'].forEach((h, i) => k.text('text', h.toUpperCase(), colX[i], hy, 13, { font: 'mono', opacity: 0.7 }));
  let ry = hy + 24;
  props.forEach((p, i) => {
    const h = rowH[i];
    k.fillRect('cards2', M + 24, ry, IW - 48, h, paper, 12);
    k.frame('ink', M + 24, ry, IW - 48, h, { radius: 12, size: 2, opacity: 0.5 });
    k.fillEllipse('cards2', M + 24 + 24, ry + h / 2, 13, 13, k.col(sp.accent || 'gold'));
    k.text('text', String(i + 1), M + 24 + 24, ry + h / 2 - 8, 15, { align: 'center' });
    k.text('text', p.prop, colX[0], ry + PT, 17, { font: 'round', maxWidth: colWd[0] });
    k.text('text', p.implied_past, colX[1], ry + PT, 16, { font: 'sans', maxWidth: colWd[1] });
    k.text('text', p.player_infers, colX[2], ry + PT, 16, { font: 'sans', maxWidth: colWd[2] });
    k.line('ink', [[colX[1] - 18, ry + 10], [colX[1] - 18, ry + h - 10]], { size: 2, opacity: 0.25 });
    k.line('ink', [[colX[2] - 18, ry + 10], [colX[2] - 18, ry + h - 10]], { size: 2, opacity: 0.25 });
    ry += h + 10;
  });
  if (!props.length) k.text('text', 'No story props placed in this set yet.', M + 24, hy + 28, 16, { opacity: 0.6 });
  return { file: `gen/set-${set.id}.scene.json`, scene: { canvas: baseCanvas(k, W, H, `${set.name} set sheet`), steps: k.steps, save: { png: `../out/setsheet-${set.id}.png` } } };
}
