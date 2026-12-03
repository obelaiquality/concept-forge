// Beat chart + pacing graph for the whole concept: gen/beats.scene.json -> ../out/beats.png
// Interface: generate(concept, dir) -> [{ file, scene }].
import { wrapLines, roleColor, stepColors } from './board.mjs';
import * as K from '../lib/kit-real.mjs';
const W = 1920, FONT = 'round';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };

const GLOSS = {
  ki: ['KI', 'intro', 'rain', '#5cc8f2'], sho: ['SHO', 'develop', 'gold', '#f2c14e'], ten: ['TEN', 'twist', 'thistle', '#9a62b3'], ketsu: ['KETSU', 'conclude', 'moss', '#7bbf5a'],
  act1: ['ACT 1', 'setup', 'rain', '#5cc8f2'], act2: ['ACT 2', 'confront', 'gold', '#f2c14e'], act3: ['ACT 3', 'resolve', 'moss', '#7bbf5a'],
};
const CIRCLE_COLS = ['rain', 'sky', 'gold', 'sand', 'thistle', 'terracotta', 'moss', 'leaf'];

export function generate(concept) {
  const scene = chart(concept);
  return scene ? [{ file: 'gen/beats.scene.json', scene }] : [];
}

function chart(concept) {
  const H = concept.style === 'realism' ? 1200 : 1080; // realism: a taller page so the colour-script frames and text can breathe
  const pal = concept.palette, INK = pal.ink, PAPER = pal.paper;
  const PANEL = mix(PAPER, '#ffffff', 0.55);
  const beats = concept.beats || [];
  const N = beats.length;
  if (!N) return null; // no story section (scope without "story")
  const steps = [];
  const layers = new Set();
  const L = (n, o = {}) => { if (!layers.has(n)) { layers.add(n); steps.push({ tool: 'add_layer', name: n, ...o }); } };
  const text = (layer, t, x, y, size, color, extra = {}) => {
    const { prose, ...rest } = extra;
    let s = String(t);
    const font = rest.font || FONT;
    steps.push({ tool: 'draw_text', layer, text: s, x, y, size, ...rest, font, color });
  };
  const rrect = (layer, x, y, w, h, r, color, extra = {}) => steps.push({ tool: 'draw_gradient', layer, shape: 'rounded_rectangle', x, y, width: w, height: h, radius: r, color, ...extra });
  const rect = (layer, x, y, w, h, color, extra = {}) => steps.push({ tool: 'draw_gradient', layer, shape: 'rectangle', x, y, width: w, height: h, color, ...extra });
  const ell = (layer, x, y, r, color, extra = {}) => steps.push({ tool: 'draw_gradient', layer, shape: 'ellipse', cx: x, cy: y, rx: r, ry: r, color, ...extra });
  const frame = (layer, shape, geo, color, size, extra = {}) => steps.push({ tool: 'stroke', layer, brush: 'pen', size, color, shape, ...geo, ...extra });
  const col = (name) => pal[name] || roleColor(concept, name);

  // ---- realism track: one light (concept.light, top-right), soft cast shadows, lit gradients ----
  const R = concept.style === 'realism';
  const KEY = pal.dusk_horizon || '#f0a35e', FILLC = pal.dusk_sky || '#4d6a8f', FILLS = pal.dusk_sky_shade || '#2f405f', HAZE = pal.haze || '#c7b8a8';
  const LIGHT = [W, 0];
  const SRC = [W - 66, 56], LV = [-0.8, 0.6]; // the named key: a low dusk sun at the top-right; every cast shadow runs along LV
  const off = (k) => [LV[0] * k, LV[1] * k];
  const rgba = (c, a) => [...hex(c), a];
  const rpts = (x, y, w, h, r) => K.roundedBoxPts(x, y, w, h, r, 8);
  const lin = (layer, x0, y0, x1, y1, pts, stops, extra = {}) => steps.push({ tool: 'draw_gradient', layer, type: 'linear', x0, y0, x1, y1, shape: 'polygon', points: pts, stops, ...extra });
  const polyFill = (layer, pts, color, extra = {}) => steps.push({ tool: 'draw_gradient', layer, shape: 'polygon', points: pts, color, ...extra });
  const blurs = [];
  // a lit slab: soft two-layer cast shadow down-left, gradient fill lit from the top-right, bevel on the lit edges
  const slab = (layer, x, y, w, h, r, top, bot, sh = 1) => {
    if (sh) {
      polyFill('sh-far', rpts(x + off(32 * sh)[0], y + off(32 * sh)[1], w, h, r), '#7d7890');
      polyFill('sh-near', rpts(x + off(9 * sh)[0], y + off(9 * sh)[1], w, h, r), '#3c3648', { opacity: 0.75 });
    }
    lin(layer, x + w, y, x, y + h, rpts(x, y, w, h, r), [{ offset: 0, color: top }, { offset: 1, color: bot }]);
    const lit = mix('#ffffff', KEY, 0.3), dk = mix(INK, FILLS, 0.45);
    steps.push({ tool: 'stroke', layer: 'bevel', brush: 'pen', size: 3, color: lit, opacity: 0.85, points: [[x + r, y + 1.5], [x + w - r, y + 1.5]] });
    steps.push({ tool: 'stroke', layer: 'bevel', brush: 'pen', size: 3, color: lit, opacity: 0.7, points: [[x + w - 1.5, y + r], [x + w - 1.5, y + h - r]] });
    steps.push({ tool: 'stroke', layer: 'bevel', brush: 'pen', size: 2, color: dk, opacity: 0.55, points: [[x + r, y + h - 1], [x + w - r, y + h - 1]] });
    steps.push({ tool: 'stroke', layer: 'bevel', brush: 'pen', size: 2, color: dk, opacity: 0.45, points: [[x + 1, y + r], [x + 1, y + h - r]] });
  };
  const texLayers = [];

  ['panels', 'bands', 'grid', 'line', 'dots', 'chips', 'ui', 'uitext'].forEach((n) => L(n));
  steps.find((s) => s.name === 'bands').opacity = 1;
  if (R) { // rebuild the layer stack with shadow, texture and light layers in order
    steps.length = 0; layers.clear();
    L('sh-far', { blendMode: 'multiply' }); L('sh-near', { blendMode: 'multiply' });
    L('panels'); L('tex-panel', { blendMode: 'soft_light', clipToBelow: true, opacity: 0.8 });
    L('bands'); L('tex-band', { blendMode: 'soft_light', clipToBelow: true, opacity: 0.8 });
    L('bsh', { blendMode: 'multiply' }); L('blit', { blendMode: 'screen', opacity: 0.6 });
    ['grid', 'nsh', 'nsh-hard'].forEach((n) => L(n, n.startsWith('nsh') ? { blendMode: 'multiply' } : {}));
    ['line', 'dots', 'chips', 'bevel', 'ui', 'uitext'].forEach((n) => L(n));
    L('glow', { blendMode: 'screen' }); L('cool', { blendMode: 'multiply' }); L('grain', { blendMode: 'overlay', opacity: 0.14 });
  }

  // ---- header ----
  if (R) slab('ui', 40, 20, W - 80, 148, 22, mix(INK, FILLC, 0.3), mix(INK, FILLS, 0.4), 0.6);
  else { rrect('ui', 45, 26, W - 80, 148, 22, INK, { opacity: 0.25 });
  rrect('ui', 40, 20, W - 80, 148, 22, INK); }
  text('uitext', concept.title, 72, 30, 46, PAPER, { font: 'bold', prose: true });
  text('uitext', concept.logline, 74, 100, 20, mix(PAPER, INK, 0.1), { maxWidth: 1000, lineHeight: 1.3, prose: true });
  const loopParts = String(concept.core_loop || '').split('->').map((s) => s.trim()).filter(Boolean);
  if (!R) text('uitext', 'CORE LOOP', W - 90, 34, 18, mix(PAPER, INK, 0.2), { align: 'right', font: 'bold' });
  let lx = W - 80 - 20 - (R ? 92 : 0);
  const loopY = 68;
  // realism: box widths follow the text length, so the longest step is not clipped
  const loopAvail = (W - 100 - (R ? 92 : 0)) - 1080 - 28 * Math.max(0, loopParts.length - 1);
  if (R) { // named key light: a low dusk sun with rays, and the direction every shadow on the page follows
    text('uitext', 'CORE LOOP', 1090, 34, 18, mix(PAPER, INK, 0.2), { font: 'bold' });
    text('uitext', 'KEY LIGHT', W - 58, 108, 13, mix(PAPER, INK, 0.2), { align: 'right', font: 'bold' });
    text('uitext', 'low dusk sun', W - 58, 126, 13, mix(PAPER, INK, 0.2), { align: 'right' });
    steps.push({ tool: 'draw_gradient', layer: 'ui', type: 'radial', cx: SRC[0], cy: SRC[1], r: 40, r0: 0, stops: [{ offset: 0, color: rgba('#fff1d4', 255) }, { offset: 0.4, color: rgba(KEY, 200) }, { offset: 1, color: rgba(KEY, 0) }] });
    steps.push(...K.litForm({ layer: 'ui', points: K.circlePts(SRC[0], SRC[1], 13, 40), light: [SRC[0], SRC[1] - 40], base: mix(KEY, '#ffffff', 0.35), key: '#fffaf0', fill: KEY, create: false }));
    for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4 + 0.2; steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 2, color: mix(KEY, '#ffffff', 0.5), opacity: 0.85, points: [[SRC[0] + Math.cos(t) * 19, SRC[1] + Math.sin(t) * 19], [SRC[0] + Math.cos(t) * 28, SRC[1] + Math.sin(t) * 28]] }); }
  }
  const wts = loopParts.map((l) => l.length + 14), wsum = wts.reduce((a, b) => a + b, 0) || 1;
  for (let i = loopParts.length - 1; i >= 0; i--) {
    const lab = loopParts[i];
    const w = R ? Math.round(loopAvail * wts[i] / wsum) : Math.round(Math.min(240, lab.length * 10 + 28));
    lx -= w;
    if (R) {
      lin('ui', lx + w, loopY, lx, loopY + 78, rpts(lx, loopY, w, 78, 14), [{ offset: 0, color: mix(PAPER, '#ffffff', 0.45) }, { offset: 1, color: mix(PAPER, FILLC, 0.22) }]);
      steps.push({ tool: 'stroke', layer: 'bevel', brush: 'pen', size: 2, color: '#ffffff', opacity: 0.8, points: [[lx + 14, loopY + 1.5], [lx + w - 14, loopY + 1.5]] });
      const nl = wrapLines(lab, 17, (w - 28) * 0.9, 'round');
      text('uitext', lab, lx + w / 2, loopY + (78 - nl * 17 * 1.2) / 2 - 1, 17, INK, { align: 'center', maxWidth: w - 24, lineHeight: 1.15, prose: true });
    } else {
      rrect('ui', lx, loopY, w, 78, 14, PAPER);
      text('uitext', lab, lx + w / 2, loopY + 8, 18, INK, { align: 'center', maxWidth: w - 14, lineHeight: 1.15, prose: true });
    }
    if (i > 0) { text('uitext', '>', lx - 14, loopY + 24, 30, PAPER, { align: 'center', font: 'bold' }); lx -= 28; }
  }

  // ---- chart geometry ----
  // colour-script strip is sized from its text; the plot takes the remaining height
  const cx0 = R ? 170 : 200, cx1 = W - 50;
  const cw = (cx1 - cx0) / N;
  const titleSize = R ? 24 : cw >= 190 ? 24 : cw >= 150 ? 22 : 18;
  const bodySize = R ? 19 : cw >= 190 ? 20 : cw >= 150 ? 19 : 18;
  const PAD = R ? 11 : 2; // realism: text sits inside the card, clear of the column edges
  const tw2 = cw - 16;
  const lines = (t, sz, f) => Math.max(1, ...beats.map((b) => wrapLines(b[t] || '', sz, (tw2 - 6 - (PAD - 2) * 2) * 0.86, f)));
  const tL = lines('title', titleSize, 'bold'), pL = lines('player_does', bodySize, 'round'), fL = lines('learns_feels', bodySize, 'round');
  const tH = Math.ceil(tL * titleSize * 1.3), pH = Math.ceil(pL * bodySize * 1.32), fH = Math.ceil(fL * bodySize * 1.32);
  const TH = R ? 156 : 84; // realism: each card carries a rendered colour-script frame
  // realism: each column flows its own text (title, action, feel), so a short beat leaves no floating gap; the strip is as tall as the longest column
  const colTxt = (b) => { const wr = (t, sz, f) => wrapLines(t || '', sz, (tw2 - 6 - (PAD - 2) * 2) * 0.86, f); const a = Math.ceil(wr(b.title, titleSize, 'bold') * titleSize * 1.3), p2 = Math.ceil(wr(b.player_does, bodySize, 'round') * bodySize * 1.32), f2 = Math.ceil(wr(b.learns_feels, bodySize, 'round') * bodySize * 1.32); return { a, p2, f2, tot: a + 8 + p2 + 14 + 18 + f2 }; };
  const colH = beats.map(colTxt), colMax = Math.max(...colH.map((q) => q.tot));
  const BARH = 40; // duration bar under every column: the time scale cue
  const stripInner = R ? 44 + 8 + TH + 10 + colMax + 12 + BARH : 44 + 8 + tH + 10 + pH + 12 + fH + 14;
  const stripH = stripInner + (R ? 18 : 40); // + footer
  const stripTop = H - 30 - stripH;
  const chipY = stripTop + 14;
  const cy1 = stripTop - 70, cy0 = 258; // plot area (y0 top = intensity 5)
  const bx = (i) => cx0 + (i + 0.5) * cw;
  const iy = (v) => cy1 - ((v - 1) / 4) * (cy1 - cy0 - 40) - 10;
  const PTOP = mix(PANEL, '#fff1d4', 0.5), PBOT = mix(PANEL, FILLC, 0.1);
  if (R) {
    slab('panels', cx0 - 96, cy0 - 62, cx1 - cx0 + 106, cy1 - cy0 + 92, 18, PTOP, PBOT);
    frame('panels', 'rounded_rectangle', { x: cx0 - 96, y: cy0 - 62, width: cx1 - cx0 + 106, height: cy1 - cy0 + 92, radius: 18 }, INK, 1.5, { opacity: 0.4 });
    texLayers.push(['tex-panel', rpts(cx0 - 96, cy0 - 62, cx1 - cx0 + 106, cy1 - cy0 + 92, 18)]);
  } else {
  rrect('panels', cx0 - 96, cy0 - 62, cx1 - cx0 + 106, cy1 - cy0 + 92, 18, PANEL);
  frame('panels', 'rounded_rectangle', { x: cx0 - 96, y: cy0 - 62, width: cx1 - cx0 + 106, height: cy1 - cy0 + 92, radius: 18 }, INK, 3);
  }

  // step bands
  const groups = [];
  beats.forEach((b, i) => { const g = groups[groups.length - 1]; if (g && g.step === b.step) g.to = i; else groups.push({ step: b.step, from: i, to: i }); });
  // Step colours come from this concept's palette (the pilot keeps its named hues; see stepColors).
  const uniq = [...new Set(groups.map((g) => g.step))];
  const sc = stepColors(concept, uniq.length, uniq.map((st) => (GLOSS[st] ? [GLOSS[st][2]] : [])));
  const stepCol = Object.fromEntries(uniq.map((st, i) => [st, sc[i]]));
  groups.forEach((g) => {
    const d = GLOSS[g.step] || [String(g.step).toUpperCase(), ''];
    const color = stepCol[g.step];
    const x = cx0 + g.from * cw, w = (g.to - g.from + 1) * cw;
    if (R) {
      // value falls off act by act (near act strong, far act hazed), and each band darkens from top to bottom
      const gi = groups.indexOf(g), sat = R ? [0.54, 0.46, 0.4][Math.min(gi, 2)] : [0.5, 0.36, 0.26, 0.2][Math.min(gi, 3)];
      const base = mix(mix(PANEL, color, sat), FILLS, [0.12, 0.08, 0.04][Math.min(gi, 2)]), bx0 = x + 2, by0 = cy0 - 36, bw = w - 4, bh = cy1 - cy0 + 56;
      lin('bands', bx0, by0, bx0, by0 + bh, [[bx0, by0], [bx0 + bw, by0], [bx0 + bw, by0 + bh], [bx0, by0 + bh]],
        [{ offset: 0, color: mix(mix(base, '#fff1d4', 0.4), HAZE, 0.12 * gi) }, { offset: 0.55, color: base }, { offset: 1, color: mix(base, FILLS, 0.16 - 0.03 * gi) }]);
      if (gi > 0) steps.push({ tool: 'stroke', layer: 'bevel', brush: 'pen', size: 3, color: mix(INK, FILLS, 0.4), opacity: 0.25, points: [[bx0 - 1, by0 + 6], [bx0 - 1, by0 + bh - 6]] });
      texLayers.push(['tex-band', [[bx0, by0], [bx0 + bw, by0], [bx0 + bw, by0 + bh], [bx0, by0 + bh]]]);
      // each act is a recessed tray: the walls nearest the key (top, right) shade the floor, the far lip (left, bottom) catches light
      const dk = mix(INK, FILLS, 0.5), box = (a, b, c2, d) => [[a, b], [c2, b], [c2, d], [a, d]];
      lin('bsh', bx0, by0, bx0, by0 + 46, box(bx0, by0, bx0 + bw, by0 + 46), [{ offset: 0, color: rgba(dk, 110) }, { offset: 1, color: rgba(dk, 0) }]);
      lin('bsh', bx0 + bw, by0, bx0 + bw - 26, by0, box(bx0 + bw - 26, by0, bx0 + bw, by0 + bh), [{ offset: 0, color: rgba(dk, 90) }, { offset: 1, color: rgba(dk, 0) }]);
      lin('blit', bx0, by0 + bh, bx0, by0 + bh - 16, box(bx0, by0 + bh - 16, bx0 + bw, by0 + bh), [{ offset: 0, color: rgba('#fff1d4', 190) }, { offset: 1, color: rgba('#fff1d4', 0) }]);
      lin('blit', bx0, by0, bx0 + 14, by0, box(bx0, by0, bx0 + 14, by0 + bh), [{ offset: 0, color: rgba('#fff1d4', 150) }, { offset: 1, color: rgba('#fff1d4', 0) }]);
    } else rect('bands', x + 2, cy0 - 36, w - 4, cy1 - cy0 + 56, mix(PANEL, color, 0.32));
    if (R) {
      lin('ui', x + w - 8, cy0 - 56, x + 8, cy0 - 22, rpts(x + 8, cy0 - 56, w - 16, 34, 17), [{ offset: 0, color: mix(color, '#ffffff', 0.22) }, { offset: 1, color: mix(color, FILLS, 0.22) }]);
      frame('ui', 'rounded_rectangle', { x: x + 8, y: cy0 - 56, width: w - 16, height: 34, radius: 17 }, INK, 1.5, { opacity: 0.55 });
    } else {
    rrect('ui', x + 8, cy0 - 56, w - 16, 34, 17, color);
    frame('ui', 'rounded_rectangle', { x: x + 8, y: cy0 - 56, width: w - 16, height: 34, radius: 17 }, INK, 2);
    }
    const label = d[1] ? `${d[0]}  ${d[1]}` : d[0];
    const lumOf = (h) => { const [r, gg, b] = hex(h); return 0.2126 * r + 0.7152 * gg + 0.0722 * b; };
    text('uitext', label, x + w / 2, cy0 - 51, 20, lumOf(color) < 110 ? PAPER : INK, { align: 'center', font: 'bold' });
  });

  // y grid and axis labels
  for (let v = 1; v <= 5; v++) {
    steps.push({ tool: 'stroke', layer: 'grid', brush: v === 1 || v === 5 ? 'pen' : 'dashed', size: v === 1 || v === 5 ? 2 : 1.5, color: INK, opacity: 0.35, points: [[cx0, iy(v)], [cx1, iy(v)]] });
    text('uitext', String(v), cx0 - 22, iy(v) - 13, 24, INK, { align: 'center', font: 'bold' });
  }
  const gx = R ? cx0 - 82 : cx0 - 90, gs = R ? 16 : 18;
  text('uitext', 'PACE', gx, cy0 - 44, gs, INK, { font: 'bold' });
  text('uitext', 'calm', gx, R ? iy(1) - 8 : iy(1) + 12, gs, mix(INK, PAPER, 0.35));
  text('uitext', 'peak', gx, iy(5) - 42, gs, mix(INK, PAPER, 0.35));
  // vertical guides + beat numbers on x axis
  beats.forEach((b, i) => {
    steps.push({ tool: 'stroke', layer: 'grid', brush: 'dotted', size: 3, color: INK, opacity: 0.35, points: [[bx(i), iy(b.intensity) + 14], [bx(i), cy1 + 6]] });
  });
  if (R) { // time scale: the minute each beat starts, under the axis
    let t0 = 0;
    beats.forEach((b, i) => { text('uitext', `${t0} min`, bx(i), cy1 + 9, 14, mix(INK, PAPER, 0.15), { align: 'center' }); t0 += b.minutes || 0; });
    text('uitext', 'starts at', gx, cy1 + 9, 14, mix(INK, PAPER, 0.35));
  }

  // intensity line (smooth) + dots
  const pts = beats.map((b, i) => [bx(i), iy(b.intensity)]);
  if (R && N > 1) { // the curve and its nodes cast a soft shadow down-left (light top-right)
    steps.push({ tool: 'stroke', layer: 'nsh', brush: 'pen', size: 9, color: '#6a6678', smooth: true, opacity: 0.8, points: pts.map(([x, y]) => [x + off(13)[0], y + off(13)[1]]) });
  }
  if (N > 1) {
    steps.push({ tool: 'stroke', layer: 'line', brush: 'pen', size: 11, color: '#ffffff', opacity: 0.9, smooth: true, points: pts });
    steps.push({ tool: 'stroke', layer: 'line', brush: 'pen', size: 6, color: INK, smooth: true, points: pts });
  }
  const maxI = Math.max(...beats.map((b) => b.intensity));
  const peakI = beats.findIndex((b) => b.intensity === maxI);
  beats.forEach((b, i) => {
    const [x, y] = pts[i];
    if (R) { // lit sphere: highlight toward the light, core shadow away, shadow and specular
      const rN = 17, pk = i === peakI;
      // cast shadow runs along the key vector: hard and tight at the peak (the focus), longer and softer elsewhere
      polyFill(pk ? 'nsh-hard' : 'nsh', K.shadowHull(K.circlePts(x, y, rN * 0.95, 32), off(pk ? 24 : 34)), '#3c3648', { opacity: pk ? 0.9 : 0.6 });
      steps.push(...K.litForm({ layer: 'dots', points: K.circlePts(x, y, rN, 48), light: [x - LV[0] * 600, y - LV[1] * 600], base: col(b.color), key: '#fff1d4', fill: FILLC, mode: 'radial', create: false }));
      frame('dots', 'ellipse', { cx: x, cy: y, rx: rN, ry: rN }, INK, pk ? 3 : 1.2, { opacity: pk ? 1 : 0.4 });
      steps.push({ tool: 'draw_gradient', layer: 'dots', shape: 'ellipse', cx: x - LV[0] * 9, cy: y - LV[1] * 9, rx: 4.5, ry: 2.4, rotation: -37, color: '#fffaf0', opacity: 0.75 });
      text('uitext', String(b.n), x, y - 9, 18, (0.2126 * hex(col(b.color))[0] + 0.7152 * hex(col(b.color))[1] + 0.0722 * hex(col(b.color))[2]) < 120 ? PAPER : INK, { align: 'center', font: 'bold' });
    } else {
    ell('dots', x, y, 19, INK);
    ell('dots', x, y, 15, col(b.color));
    text('dots', String(b.n), x, y - 9, 18, INK, { align: 'center', font: 'bold' });
    }
  });
  { // peak marker: ring and tag
    const [x, y] = pts[peakI];
    if (R) steps.push({ tool: 'draw_gradient', layer: 'glow', type: 'radial', cx: x, cy: y, r: 120, r0: 36, stops: [{ offset: 0, color: rgba(KEY, 0) }, { offset: 0.3, color: rgba(KEY, 120) }, { offset: 1, color: rgba(KEY, 0) }], opacity: 0.35 });
    if (R) { frame('dots', 'ellipse', { cx: x, cy: y, rx: 24, ry: 24 }, mix('#ffffff', KEY, 0.4), 3); frame('dots', 'ellipse', { cx: x, cy: y, rx: 28, ry: 28 }, INK, 4); }
    else frame('dots', 'ellipse', { cx: x, cy: y, rx: 26, ry: 26 }, col('terracotta') === '#cccccc' ? '#d9774b' : col('terracotta'), 4);
    const tw = 84, tx = Math.max(cx0 + 4, Math.min(x - tw / 2, cx1 - tw - 4)), ty = y - 66 < cy0 - 30 ? y + 34 : y - 64;
    rrect('ui', tx, ty, tw, 32, 16, INK);
    text('uitext', 'PEAK', tx + tw / 2, ty + 3, 20, PAPER, { align: 'center', font: 'bold' });
  }

  // ---- colour-script strip + beat text ----
  if (R) {
    slab('panels', cx0 - 96, stripTop, cx1 - cx0 + 106, stripH, 18, PTOP, PBOT);
    frame('panels', 'rounded_rectangle', { x: cx0 - 96, y: stripTop, width: cx1 - cx0 + 106, height: stripH, radius: 18 }, INK, 1.5, { opacity: 0.4 });
    texLayers.push(['tex-panel', rpts(cx0 - 96, stripTop, cx1 - cx0 + 106, stripH, 18)]);
  } else {
  rrect('panels', cx0 - 96, stripTop, cx1 - cx0 + 106, stripH, 18, PANEL);
  frame('panels', 'rounded_rectangle', { x: cx0 - 96, y: stripTop, width: cx1 - cx0 + 106, height: stripH, radius: 18 }, INK, 3);
  }
  text('uitext', 'COLOUR', R ? gx : cx0 - 90, chipY + 2, R ? 16 : 18, INK, { font: 'bold' });
  text('uitext', 'SCRIPT', R ? gx : cx0 - 90, chipY + 22, R ? 16 : 18, INK, { font: 'bold' });
  beats.forEach((b, i) => {
    const x = cx0 + i * cw + 8;
    if (R) { // paint swatch: lit from the top-right, soft shadow, thin edge
      polyFill('nsh', rpts(x - 4, chipY + 5, tw2, 40, 12), '#3c3648', { opacity: 0.7 });
      lin('chips', x + tw2, chipY, x, chipY + 40, rpts(x, chipY, tw2, 40, 12), [{ offset: 0, color: mix(col(b.color), '#fff1d4', 0.3) }, { offset: 0.5, color: col(b.color) }, { offset: 1, color: mix(col(b.color), FILLS, 0.28) }]);
      frame('chips', 'rounded_rectangle', { x, y: chipY, width: tw2, height: 40, radius: 12 }, INK, 1.5, { opacity: 0.6 });
    } else {
    rrect('chips', x, chipY, tw2, 40, 12, col(b.color));
    frame('chips', 'rounded_rectangle', { x, y: chipY, width: tw2, height: 40, radius: 12 }, INK, 2.5);
    }
    text('uitext', `#${b.n}`, x + 12, chipY + 9, 20, INK, { font: 'bold' });
    text('uitext', `${b.minutes} min`, x + tw2 - 10, chipY + 9, 20, INK, { align: 'right' });
    if (R) { // a rendered frame per beat: dusk sky, sea, the causeway running to the beacon; the beacon is lit once the story relights it
      const c0 = col(b.color), fy0 = chipY + 46, fh = TH, fw = tw2, hzf = ({ 1: 0.6, 2: 0.5, 3: 0.56, 4: 0.7, 5: 0.52, 6: 0.5, 7: 0.62, 8: 0.58 })[b.n] ?? 0.56, hz = fy0 + fh * hzf, vx = x + fw * (0.6 + 0.04 * Math.sin(b.n * 2.1));
      const lit = /relight|lit /i.test(b.player_does || ''), pk = b.n === beats[peakI].n;
      polyFill('nsh', rpts(x + off(7)[0], fy0 + off(7)[1], fw, fh, 8), '#3c3648', { opacity: 0.6 });
      lin('chips', x, fy0, x, fy0 + fh, rpts(x, fy0, fw, fh, 8), [
        { offset: 0, color: mix(FILLS, c0, 0.22) }, { offset: hzf, color: mix(mix(c0, '#fff1d4', 0.3), HAZE, 0.15) },
        { offset: hzf + 0.005, color: mix(FILLC, c0, 0.25) }, { offset: 1, color: mix(FILLS, INK, 0.4) }]);
      // sun glare on the water, lit from the top-right
      steps.push({ tool: 'draw_gradient', layer: 'chips', type: 'radial', cx: x + fw * 0.9, cy: hz + 2, r: fw * 0.55, r0: 0, stops: [{ offset: 0, color: rgba('#fff1d4', 150) }, { offset: 1, color: rgba('#fff1d4', 0) }] });
      // one drawn landmark per beat, so the eight frames read apart by silhouette; every tall form casts its shadow down-left along the key vector
      const X = (u) => x + fw * u, Y = (v) => fy0 + fh * v, SIL = mix(INK, FILLS, 0.22), SILH = mix(SIL, KEY, 0.28);
      const clampP = (p) => [Math.max(x + 3, Math.min(x + fw - 3, p[0])), Math.max(fy0 + 3, Math.min(fy0 + fh - 3, p[1]))];
      const cast = (pts, k) => polyFill('chips', K.shadowHull(pts, off(k)).map(clampP), mix(INK, FILLS, 0.5), { opacity: 0.5 });
      const bx4 = (u0, v0, u1, v1) => [[X(u0), Y(v0)], [X(u1), Y(v0)], [X(u1), Y(v1)], [X(u0), Y(v1)]];
      const litEdge = (u0, v0, u1, v1) => steps.push({ tool: 'stroke', layer: 'chips', brush: 'pen', size: 1.5, color: mix('#fff1d4', KEY, 0.3), opacity: 0.9, points: [[X(u0), Y(v0)], [X(u1), Y(v1)]] });
      const glow = (cx0, cy0, r, col, a = 220) => steps.push({ tool: 'draw_gradient', layer: 'chips', type: 'radial', cx: cx0, cy: cy0, r, r0: 0, stops: [{ offset: 0, color: rgba('#fffaf0', 255) }, { offset: 0.22, color: rgba(col, a) }, { offset: 1, color: rgba(col, 0) }] });
      // depth in three value steps: a hazed far shoreline (pale, low contrast), the mid-plane landmark (dark), a near rock (darkest)
      const FARC = mix(mix(SIL, HAZE, 0.74), c0, 0.1), NEARC = mix(INK, '#000000', 0.3);
      { let ux = 0.02 + ((b.n * 37) % 11) / 100; const far = [[x + 3, hz + 1]];
        for (let q = 0; q < 8 && ux < 0.9; q++) { const w0 = 0.06 + ((b.n + q) % 3) * 0.03, h0 = (0.05 + ((b.n * 5 + q * 3) % 5) * 0.022) * (b.n === 4 ? 0.55 : 1), hh = hz - fh * h0 * (q % 2 ? 1 : 0.72); far.push([X(ux), hz + 1], [X(ux), hz - fh * h0], [X(ux + w0), hh], [X(ux + w0), hz + 1]); ux += w0 + 0.05 + ((b.n + q) % 3) * 0.04; }
        far.push([x + fw - 3, hz + 1]); polyFill('chips', far.map(clampP), FARC);
        lin('chips', x, hz - fh * 0.14, x, hz + fh * 0.05, [[x + 3, hz - fh * 0.14], [x + fw - 3, hz - fh * 0.14], [x + fw - 3, hz + fh * 0.05], [x + 3, hz + fh * 0.05]], [{ offset: 0, color: rgba(HAZE, 0) }, { offset: 0.7, color: rgba(HAZE, 175) }, { offset: 1, color: rgba(HAZE, 0) }]); }
      // causeway in perspective to the vanishing beacon, with its lit right-hand kerb (a cut road for the gap and scoop beats)
      const road = [[x + fw * 0.2, fy0 + fh - 3], [x + fw * 0.46, fy0 + fh - 3], [vx + 2, hz + 1], [vx - 2, hz + 1]];
      lin('chips', x, fy0 + fh, x, hz, road, [{ offset: 0, color: mix(INK, FILLS, 0.35) }, { offset: 1, color: mix(FILLS, c0, 0.3) }]);
      steps.push({ tool: 'stroke', layer: 'chips', brush: 'pen', size: 1.5, color: mix('#fff1d4', KEY, 0.4), opacity: 0.8, points: [[x + fw * 0.46, fy0 + fh - 3], [vx + 2, hz + 1]] });
      const th = 22 + (pk ? 4 : 0), tw = 4, fin = (b.n === 7 || b.n === 8) ? 0 : 1;
      if (fin) { // the distant beacon: dark until relit
        polyFill('chips', [[vx - tw * 0.7, hz + 1], [vx + tw * 0.7, hz + 1], [vx + 1, hz - th * 0.8], [vx - 1, hz - th * 0.8]], SIL);
        if (lit) glow(vx, hz - th * 0.8, 20, KEY, 210); else polyFill('chips', K.circlePts(vx, hz - th * 0.8 - 1, 2, 10), mix(FILLC, '#ffffff', 0.25));
      }
      if (b.n === 1) { // shed and launch ramp, the crawler on top
        const shed = [[X(0.05), Y(0.7)], [X(0.05), Y(0.34)], [X(0.2), Y(0.22)], [X(0.35), Y(0.34)], [X(0.35), Y(0.7)]];
        cast(shed, 20); polyFill('chips', shed, SIL); litEdge(0.2, 0.22, 0.35, 0.34);
        const ramp = [[X(0.35), Y(0.7)], [X(0.62), Y(0.92)], [X(0.35), Y(0.92)]]; polyFill('chips', ramp, SILH); litEdge(0.35, 0.7, 0.62, 0.92);
        const cr = [[X(0.38), Y(0.7)], [X(0.38), Y(0.58)], [X(0.46), Y(0.54)], [X(0.54), Y(0.58)], [X(0.54), Y(0.7)]];
        cast(cr, 8); polyFill('chips', cr, mix(SIL, pal.rust || KEY, 0.35)); glow(X(0.55), Y(0.62), 10, KEY, 200);
      } else if (b.n === 2) { // the washed-out gap and the jump ramp
        polyFill('chips', [[X(0.3), Y(0.74)], [X(0.52), Y(0.74)], [X(0.5), Y(0.84)], [X(0.28), Y(0.84)]], mix(FILLS, INK, 0.55));
        steps.push({ tool: 'stroke', layer: 'chips', brush: 'pen', size: 1.5, color: mix('#fff1d4', FILLC, 0.4), opacity: 0.7, points: [[X(0.3), Y(0.84)], [X(0.5), Y(0.84)]] });
        const ramp = [[X(0.04), Y(0.95)], [X(0.4), Y(0.95)], [X(0.4), Y(0.66)]]; cast(ramp, 16); polyFill('chips', ramp, SILH); litEdge(0.04, 0.95, 0.4, 0.66);
        for (const u of [0.58, 0.8]) { const p = [[X(u), Y(0.7)], [X(u), Y(0.5)], [X(u + 0.025), Y(0.5)], [X(u + 0.025), Y(0.7)]]; cast(p, 8); polyFill('chips', p, SIL); }
      } else if (b.n === 3) { // the pump house, its window lit warm
        const ph = bx4(0.08, 0.34, 0.4, 0.72), ch = bx4(0.3, 0.16, 0.36, 0.34);
        cast([...ph, ...ch], 24); polyFill('chips', ph, SIL); polyFill('chips', ch, SIL); litEdge(0.08, 0.34, 0.4, 0.34); litEdge(0.4, 0.34, 0.4, 0.72);
        glow(X(0.2), Y(0.52), 20, KEY, 190); polyFill('chips', bx4(0.16, 0.46, 0.26, 0.58), mix('#fff1d4', KEY, 0.35));
      } else if (b.n === 4) { // the long road across the flats: bollards run to the beacon, tide pools mirror the sky
        for (const [v, u0, u1] of [[0.66, 0.05, 0.4], [0.74, 0.0, 0.3], [0.84, 0.02, 0.2], [0.7, 0.72, 0.97], [0.8, 0.66, 0.97], [0.9, 0.78, 0.97]]) steps.push({ tool: 'stroke', layer: 'chips', brush: 'pen', size: 2.4, color: mix('#fff1d4', FILLC, 0.45), opacity: 0.6, points: [[X(u0), Y(v)], [X(u1), Y(v)]] });
        [[0.46, 0.84, 1], [0.5, 0.72, 0.78], [0.535, 0.66, 0.6], [0.555, 0.61, 0.45]].forEach(([u, v, s]) => { const p = [[X(u) - 1.6 * s, Y(v)], [X(u) - 1.2 * s, Y(v) - 16 * s], [X(u) + 1.2 * s, Y(v) - 16 * s], [X(u) + 1.6 * s, Y(v)]]; cast(p, 8 * s); polyFill('chips', p, SIL); });
      } else if (b.n === 5) { // the Dredger against the dusk, its cold search lamp sweeping the road; cover blocks in front
        const hull = [[X(0.6), Y(0.62)], [X(0.6), Y(0.34)], [X(0.8), Y(0.3)], [X(0.8), Y(0.16)], [X(0.86), Y(0.16)], [X(0.86), Y(0.3)], [X(0.97), Y(0.34)], [X(0.97), Y(0.62)]];
        cast(hull, 22);
        const beam = [[X(0.62), Y(0.36)], [X(0.04), Y(0.74)], [X(0.4), Y(0.94)]];
        polyFill('chips', beam, pal.dredger_lamp || '#bff3f2', { opacity: 0.4 });
        polyFill('chips', hull, SIL); litEdge(0.8, 0.3, 0.97, 0.34); litEdge(0.8, 0.16, 0.86, 0.16);
        glow(X(0.62), Y(0.36), 12, pal.dredger_lamp || '#bff3f2', 230);
        for (const [u0, u1, v0] of [[0.06, 0.2, 0.74], [0.24, 0.34, 0.82]]) { const p = bx4(u0, v0, u1, 0.95); cast(p, 10); polyFill('chips', p, SILH); litEdge(u0, v0, u1, v0); }
      } else if (b.n === 6) { // the scoop: the boom arcs over the road and the bucket bites it away; rust light from the key
        const hull = [[X(0.66), Y(0.7)], [X(0.66), Y(0.4)], [X(0.9), Y(0.36)], [X(0.97), Y(0.5)], [X(0.97), Y(0.7)]];
        const boom = [[X(0.7), Y(0.4)], [X(0.46), Y(0.1)], [X(0.5), Y(0.08)], [X(0.76), Y(0.38)]];
        const bucket = [[X(0.36), Y(0.5)], [X(0.52), Y(0.2)], [X(0.58), Y(0.24)], [X(0.54), Y(0.58)], [X(0.4), Y(0.62)]];
        cast([...hull, ...boom, ...bucket], 24);
        polyFill('chips', [[X(0.28), Y(0.74)], [X(0.54), Y(0.74)], [X(0.5), Y(0.86)], [X(0.24), Y(0.86)]], mix(FILLS, INK, 0.55));
        polyFill('chips', boom, SIL); polyFill('chips', hull, SIL); polyFill('chips', bucket, mix(SIL, pal.rust || KEY, 0.4));
        litEdge(0.46, 0.1, 0.5, 0.08); litEdge(0.52, 0.2, 0.58, 0.24); litEdge(0.66, 0.4, 0.9, 0.36); glow(X(0.9), Y(0.36), 14, pal.rust || KEY, 160);
      } else if (b.n === 7) { // the great beacon, filling the frame: lit lens, two shafts across the sea
        const tw0 = [[X(0.5), Y(0.98)], [X(0.74), Y(0.98)], [X(0.66), Y(0.3)], [X(0.58), Y(0.3)]];
        cast(tw0, 30);
        for (const dir of [-1, 1]) polyFill('chips', [[X(0.62), Y(0.2)], [X(0.62 + dir * 0.6), Y(0.08)], [X(0.62 + dir * 0.6), Y(0.34)]], mix('#fff1d4', KEY, 0.4), { opacity: 0.32 });
        polyFill('chips', tw0, SIL); litEdge(0.74, 0.98, 0.66, 0.3);
        polyFill('chips', bx4(0.55, 0.3, 0.69, 0.35), SIL); polyFill('chips', [[X(0.57), Y(0.3)], [X(0.57), Y(0.14)], [X(0.62), Y(0.08)], [X(0.67), Y(0.14)], [X(0.67), Y(0.3)]], mix(SIL, KEY, 0.5));
        glow(X(0.62), Y(0.2), 30, KEY, 255);
        for (const v of [0.5, 0.64, 0.78]) steps.push({ tool: 'stroke', layer: 'chips', brush: 'pen', size: 1.2, color: mix(SIL, '#ffffff', 0.3), opacity: 0.6, points: [[X(0.54 + (0.98 - v) * 0.1), Y(v)], [X(0.7 - (0.98 - v) * 0.1), Y(v)]] });
      } else if (b.n === 8) { // from the lamp room: dark window frame, a chain of relit beacons along the coast
        for (const u of [0.22, 0.4, 0.74]) { polyFill('chips', [[X(u) - 1, hz + 1], [X(u) + 1, hz + 1], [X(u) + 0.6, hz - 8], [X(u) - 0.6, hz - 8]], SIL); glow(X(u), hz - 8, 9, KEY, 220); steps.push({ tool: 'stroke', layer: 'chips', brush: 'pen', size: 1.5, color: mix('#fff1d4', KEY, 0.4), opacity: 0.55, points: [[X(u), hz + 3], [X(u), hz + 12]] }); }
        const fr = mix(INK, FILLS, 0.18);
        polyFill('chips', [[x + 3, fy0 + 3], [x + fw - 3, fy0 + 3], [x + fw - 3, Y(0.12)], [x + 3, Y(0.12)]], fr);
        polyFill('chips', [[x + 3, fy0 + 3], [X(0.1), Y(0.12)], [X(0.1), Y(0.76)], [x + 3, fy0 + fh - 3]], fr);
        polyFill('chips', [[x + fw - 3, fy0 + 3], [X(0.9), Y(0.12)], [X(0.9), Y(0.76)], [x + fw - 3, fy0 + fh - 3]], fr);
        polyFill('chips', [[x + 3, Y(0.76)], [x + fw - 3, Y(0.76)], [x + fw - 3, fy0 + fh - 3], [x + 3, fy0 + fh - 3]], fr);
        polyFill('chips', bx4(0.485, 0.12, 0.515, 0.76), fr);
        litEdge(0.1, 0.76, 0.9, 0.76); litEdge(0.515, 0.12, 0.515, 0.76);
      }
      // near plane: dark rock in the lower corners (not on the open flats of beat 4, nor in the framed beats 7 and 8)
      if (![4, 7, 8].includes(b.n)) {
        const left = [1, 3, 5].includes(b.n), o = (b.n % 3) * 0.02;
        const rock = left
          ? [[x + 3, fy0 + fh - 3], [x + 3, Y(0.84 - o)], [X(0.05), Y(0.8 - o)], [X(0.1), Y(0.84 - o)], [X(0.14), Y(0.91)], [X(0.21), Y(0.93)], [X(0.27), fy0 + fh - 3]]
          : [[x + fw - 3, fy0 + fh - 3], [x + fw - 3, Y(0.82 - o)], [X(0.96), Y(0.79 - o)], [X(0.91), Y(0.84 - o)], [X(0.87), Y(0.91)], [X(0.8), Y(0.94)], [X(0.74), fy0 + fh - 3]];
        polyFill('chips', rock, NEARC); litEdge(left ? 0.05 : 0.96, left ? 0.8 - o : 0.79 - o, left ? 0.1 : 0.91, left ? 0.84 - o : 0.84 - o);
      }
      // scale cue: the 1.75 m keeper, standing where the beat puts the player
      const person = (u, v, hf) => { const hh = fh * hf, px0 = X(u), py0 = Y(v); cast([[px0 - hh * 0.16, py0], [px0 - hh * 0.2, py0 - hh * 0.62], [px0 + hh * 0.2, py0 - hh * 0.62], [px0 + hh * 0.16, py0]], 7); polyFill('chips', [[px0 - hh * 0.17, py0], [px0 - hh * 0.22, py0 - hh * 0.62], [px0 - hh * 0.11, py0 - hh * 0.84], [px0 + hh * 0.11, py0 - hh * 0.84], [px0 + hh * 0.22, py0 - hh * 0.62], [px0 + hh * 0.17, py0]], NEARC); polyFill('chips', K.circlePts(px0, py0 - hh * 0.93, hh * 0.1, 12), NEARC); };
      ({ 1: [0.66, 0.74, 0.1], 3: [0.47, 0.74, 0.1], 4: [0.36, 0.92, 0.1], 7: [0.4, 0.97, 0.1] })[b.n] && person(...({ 1: [0.66, 0.74, 0.1], 3: [0.47, 0.74, 0.1], 4: [0.36, 0.92, 0.1], 7: [0.4, 0.97, 0.1] })[b.n]);
      if (b.n === 8) steps.push({ tool: 'stroke', layer: 'chips', brush: 'pen', size: 1.5, color: '#ffffff', opacity: 0.25, points: [[x + 9, fy0 + 1.5], [x + fw - 9, fy0 + 1.5]] });
      steps.push({ tool: 'stroke', layer: 'chips', brush: 'pen', size: 1.5, color: '#ffffff', opacity: 0.55, points: [[x + 9, fy0 + 1.5], [x + fw - 9, fy0 + 1.5]] });
      frame('chips', 'rounded_rectangle', { x, y: fy0, width: fw, height: fh, radius: 8 }, INK, 1.5, { opacity: 0.6 });
    }
    const ty = chipY + 52 + (R ? TH + 6 : 0), ch = colH[i] || { a: tH, p2: pH };
    const by = R ? ty + ch.a + 8 : ty + tH + 10, fy = R ? by + ch.p2 + 14 : by + pH + 12;
    text('uitext', b.title, x + PAD, ty, titleSize, INK, { font: 'bold', maxWidth: tw2 - (R ? PAD * 2 : 2), lineHeight: 1.25, prose: true });
    text('uitext', b.player_does, x + PAD, by, bodySize, mix(INK, PAPER, 0.15), { maxWidth: tw2 - (R ? PAD * 2 : 2), lineHeight: 1.3, prose: true });
    if (R) { // the feel line gets a rule and a small label, so it reads as its own block
      steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 1.5, color: INK, opacity: 0.25, points: [[x + PAD, fy - 8], [x + tw2 - PAD, fy - 8]] });
      text('uitext', 'FEELS', x + PAD, fy, 13, mix(INK, PAPER, 0.3), { font: 'bold' });
      text('uitext', b.learns_feels || '', x + PAD, fy + 18, bodySize, mix(pal.thistle_shade || INK, INK, 0.2), { maxWidth: tw2 - PAD * 2, lineHeight: 1.3, prose: true });
      // duration bar: length is the beat's share of the longest beat, so the pacing reads as time
      const barY = stripTop + stripH - 18 - 30, bwid = tw2 - PAD * 2, maxMin = Math.max(...beats.map((q) => q.minutes || 1));
      text('uitext', `${b.minutes} of ${beats.reduce((a, q) => a + (q.minutes || 0), 0)} min`, x + PAD, barY, 13, mix(INK, PAPER, 0.15));
      rrect('ui', x + PAD, barY + 20, bwid, 8, 4, INK, { opacity: 0.14 });
      rrect('ui', x + PAD, barY + 20, Math.max(8, bwid * (b.minutes || 1) / maxMin), 8, 4, mix(col(b.color), INK, 0.25));
    } else text('uitext', b.learns_feels || '', x + PAD, fy, bodySize, mix(pal.thistle_shade || INK, INK, 0.2), { maxWidth: tw2 - (R ? PAD * 2 : 2), lineHeight: 1.3, prose: true });
  });
  const total = beats.reduce((a, b) => a + (b.minutes || 0), 0);
  if (R) { text('uitext', `${N} beats`, gx, chipY + 62, 16, INK); text('uitext', `${total} min`, gx, chipY + 84, 16, INK); ['figure is', 'a 1.75 m', 'keeper'].forEach((t, q) => text('uitext', t, gx, chipY + 118 + q * 16, 13, mix(INK, PAPER, 0.25))); }
  else text('uitext', `${N} beats  |  about ${total} min`, W - 66, H - 30 - 34, 18, INK, { align: 'right' });

  if (R) {
    steps.push({ tool: 'adjust_layer', layer: 'sh-far', blur: 22 }, { tool: 'adjust_layer', layer: 'sh-near', blur: 6 }, { tool: 'adjust_layer', layer: 'nsh', blur: 5 }, { tool: 'adjust_layer', layer: 'nsh-hard', blur: 1 }, { tool: 'adjust_layer', layer: 'bsh', blur: 5 }, { tool: 'adjust_layer', layer: 'blit', blur: 2 });
    // paint texture inside the panels and bands (soft_light, values kept), then the light: warm key glow top-right, cool fill bottom-left
    texLayers.forEach(([lyr, reg], k) => steps.push(...K.paintTexture({ layer: lyr, region: reg, strokes: 70, seed: 11 + k, sizes: [8, 16], angle: -0.12, wobble: 0.2, len: [60, 160], strokeOpacity: 0.3, budget: null }).slice(1)));
    steps.push({ tool: 'draw_gradient', layer: 'glow', type: 'radial', cx: W, cy: 0, r: 1300, r0: 0, stops: [{ offset: 0, color: rgba(KEY, 255) }, { offset: 0.5, color: rgba(KEY, 70) }, { offset: 1, color: rgba(KEY, 0) }], opacity: 0.6 });
    // three soft shafts from the named key across the chart, along the shadow vector
    for (const [tx, ty, rad] of [[1200, 560, 90], [820, 330, 70], [1560, 880, 80]]) steps.push({ tool: 'draw_light', layer: 'glow', kind: 'beam', x0: SRC[0], y0: SRC[1], x1: tx, y1: ty, radius: rad, coreWidth: rad * 0.35, color: '#ffd49c', intensity: 0.16, blend: 'add', taper: 0.2 });
    steps.push({ tool: 'draw_gradient', layer: 'cool', type: 'radial', cx: 0, cy: H, r: 1500, r0: 200, stops: [{ offset: 0, color: mix('#ffffff', FILLC, 0.5) }, { offset: 1, color: '#ffffff' }], opacity: 0.8 });
    steps.push({ tool: 'draw_texture', layer: 'grain', kind: 'grain', scale: 2, contrast: 1, color: '#000000', opacity: 0.5, seed: 2 });
  }

  return { canvas: { width: W, height: H, subject: 'beat chart and pacing graph', background: PAPER }, steps, save: { png: '../out/beats.png', svg: '../out/beats.svg' } };
}
