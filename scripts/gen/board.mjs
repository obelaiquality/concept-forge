// Storyboard board generator: concept.storyboard -> gen/board.scene.json (out/board.png).
// Also exports a small scene "kit" that sheets.mjs reuses (no scene content of its own there).
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// ---------- kit ----------
const CHAR_W = { sans: 0.54, round: 0.56, bold: 0.6, serif: 0.52, mono: 0.62, pixel: 0.6 };

export function wrapLines(text, size, maxW, font = 'sans') {
  const cw = size * (CHAR_W[font] || 0.56);
  const words = String(text).split(/\s+/).filter(Boolean);
  let lines = 1, cur = 0;
  for (const w of words) {
    const len = w.length * cw;
    if (cur === 0) cur = len;
    else if (cur + cw + len <= maxW) cur += cw + len;
    else { lines++; cur = len; }
  }
  return lines;
}
export const textHeight = (text, size, maxW, font = 'sans', lh = 1.28) => wrapLines(text, size, maxW, font) * size * lh;
export const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '...' : s);

// PNG size from the IHDR, or null when the file is absent.
export function pngSize(path) {
  try {
    if (!existsSync(path)) return null;
    const b = readFileSync(path);
    if (b.length < 24 || b.readUInt32BE(12) !== 0x49484452) return null;
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  } catch { return null; }
}

const hexMix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

// Role colours for generator chrome: accent (chips, stars) and muted (sub-labels, guides).
// accent: the first set's palette_split accent, else the most saturated palette colour.
// muted: a mix of paper and ink. Anything else falls back to ink.
export function roleColor(concept, name) {
  const p = concept.palette || {}, paper = p.paper || '#ffffff', ink = p.ink || '#222222';
  if (['gold', 'accent'].includes(name)) {
    const a = concept.sets?.[0]?.palette_split?.accent;
    if (a && p[a]) return p[a];
    const sat = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
    return Object.entries(p).filter(([k]) => !['paper', 'ink'].includes(k)).map(([, v]) => v).sort((x, y) => sat(y) - sat(x))[0] || ink;
  }
  if (['sand', 'muted'].includes(name)) return hexMix(paper, ink, 0.45);
  if (['sand_shade', 'muted_shade'].includes(name)) return hexMix(paper, ink, 0.6);
  return ink;
}

// n distinct palette hues for story steps (beat chart bands, level zones). A concept that has the
// preferred names keeps them (the pilot's look); otherwise the most saturated palette colours are
// chosen greedily, each as far in hue as possible from those already chosen.
export function stepColors(concept, n, preferred = []) {
  const p = concept.palette || {};
  const out = preferred.map((names) => names.map((k) => p[k]).find(Boolean)).slice(0, n);
  if (out.length === n && out.every(Boolean)) return out;
  const hsv = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let hue = 0; if (d) hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: (hue * 60 + 360) % 360, s: mx ? d / mx : 0 }; };
  const pool = Object.entries(p).filter(([k]) => !['paper', 'ink'].includes(k) && !k.endsWith('_shade')).map(([, v]) => ({ v, ...hsv(v) })).filter((c) => c.s > 0.2).sort((a, b) => b.s - a.s);
  const pick = [];
  while (pick.length < n && pool.length) {
    let best = 0, bestD = -1;
    pool.forEach((c, i) => { const d = pick.length ? Math.min(...pick.map((q) => Math.min(Math.abs(q.h - c.h), 360 - Math.abs(q.h - c.h)))) : c.s; if (d > bestD) { bestD = d; best = i; } });
    pick.push(pool.splice(best, 1)[0]);
  }
  const res = pick.map((c) => c.v);
  while (res.length < n) res.push(roleColor(concept, 'accent'));
  return res;
}

export class Kit {
  constructor(concept) {
    this.c = concept;
    this.p = concept.palette;
    this.paper = this.p.paper; this.ink = this.p.ink;
    this.steps = [];
  }
  // A palette name, a hex value, or a role name the generators use for chrome (labels, chips, guides).
  // The roles map to this concept's own palette, so a concept does not need names such as "gold" or "sand".
  col(name) {
    if (this.p[name]) return this.p[name];
    if (/^#[0-9a-f]{6}$/i.test(name)) return name;
    return roleColor(this.c, name);
  }
  layer(name, extra = {}) { this.steps.push({ tool: 'add_layer', name, ...extra }); return this; }
  fillRect(layer, x, y, w, h, color, radius = 0, opacity) {
    this.steps.push({ tool: 'draw_gradient', layer, shape: radius ? 'rounded_rectangle' : 'rectangle', x: r(x), y: r(y), width: r(w), height: r(h), ...(radius && { radius }), color, ...(opacity !== undefined && { opacity }) });
    return this;
  }
  fillEllipse(layer, cx, cy, rx, ry, color) { this.steps.push({ tool: 'draw_gradient', layer, shape: 'ellipse', cx: r(cx), cy: r(cy), rx: r(rx), ry: r(ry), color }); return this; }
  fillPoly(layer, points, color) { this.steps.push({ tool: 'draw_gradient', layer, shape: 'polygon', points: points.map((p) => [r(p[0]), r(p[1])]), color }); return this; }
  frame(layer, x, y, w, h, { radius = 8, size = 4, color = this.ink, brush = 'pen', opacity } = {}) {
    this.steps.push({ tool: 'stroke', layer, brush, size, color, shape: radius ? 'rounded_rectangle' : 'rectangle', x: r(x), y: r(y), width: r(w), height: r(h), ...(radius && { radius }), ...(opacity !== undefined && { opacity }) });
    return this;
  }
  line(layer, pts, { size = 2, color = this.ink, brush = 'pen', opacity } = {}) {
    this.steps.push({ tool: 'stroke', layer, brush, size, color, points: pts.map((p) => [r(p[0]), r(p[1])]), ...(opacity !== undefined && { opacity }) });
    return this;
  }
  arrow(layer, from, to, { size = 3, head = 10, color = this.ink, both = false } = {}) {
    const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L;
    const a = from.slice(), b = to.slice();
    // shorten the shaft so it does not poke through the heads
    const s0 = both ? head * 0.7 : 0, s1 = head * 0.7;
    a[0] += ux * s0; a[1] += uy * s0; b[0] -= ux * s1; b[1] -= uy * s1;
    this.line(layer, [a, b], { size, color });
    const tri = (tip, sx, sy) => this.fillPoly(layer, [tip, [tip[0] - sx * head - sy * head * 0.55, tip[1] - sy * head + sx * head * 0.55], [tip[0] - sx * head + sy * head * 0.55, tip[1] - sy * head - sx * head * 0.55]], color);
    tri(to, ux, uy);
    if (both) tri(from, -ux, -uy);
    return this;
  }
  text(layer, text, x, y, size, { font = 'sans', color = this.ink, align = 'left', maxWidth, lineHeight, opacity } = {}) {
    this.steps.push({ tool: 'draw_text', layer, text, x: r(x), y: r(y), size, font, align, color, ...(maxWidth && { maxWidth: r(maxWidth) }), ...(lineHeight && { lineHeight }), ...(opacity !== undefined && { opacity }) });
    return this;
  }
  // text with wrapping; returns the height used so callers can stack blocks
  para(layer, text, x, y, size, opts = {}) {
    const mw = opts.maxWidth;
    this.text(layer, text, x, y, size, opts);
    return mw ? textHeight(text, size, mw, opts.font || 'sans', opts.lineHeight || 1.28) : size * 1.28;
  }
  chip(layer, textLayer, label, x, y, { size = 15, fill = this.ink, textColor = this.paper, padX = 12, h, font = 'bold', outline } = {}) {
    const w = Math.ceil(label.length * size * (CHAR_W[font] || 0.56) + padX * 2);
    const hh = h || Math.ceil(size * 1.7);
    this.fillRect(layer, x, y, w, hh, fill, hh / 2);
    if (outline) this.frame(layer, x, y, w, hh, { radius: hh / 2, size: 2, color: outline });
    this.text(textLayer, label, x + w / 2, y + (hh - size * 1.1) / 2, size, { font, color: textColor, align: 'center' });
    return { w, h: hh };
  }
  shapeIcon(layer, shape, cx, cy, s, color, ink = this.ink) {
    if (shape === 'circle') { this.fillEllipse(layer, cx, cy, s, s, color); this.steps.push({ tool: 'stroke', layer, brush: 'pen', size: 3, color: ink, shape: 'ellipse', cx: r(cx), cy: r(cy), rx: s, ry: s }); }
    else if (shape === 'square') { this.fillRect(layer, cx - s, cy - s, s * 2, s * 2, color, 3); this.frame(layer, cx - s, cy - s, s * 2, s * 2, { radius: 3, size: 3, color: ink }); }
    else { const pts = [[cx, cy - s], [cx + s * 1.1, cy + s * 0.85], [cx - s * 1.1, cy + s * 0.85]]; this.fillPoly(layer, pts, color); this.line(layer, [...pts, pts[0]], { size: 3, color: ink }); }
    return this;
  }
}
const r = (n) => Math.round(n * 10) / 10;

export const baseCanvas = (kit, width, height, subject) => ({ width: Math.round(width), height: Math.round(height), subject, background: kit.paper });

// ---------- board ----------
const MOVE_LABEL = { none: '', pan_left: 'PAN LEFT', pan_right: 'PAN RIGHT', tilt_up: 'TILT UP', tilt_down: 'TILT DOWN', zoom_in: 'ZOOM IN', zoom_out: 'ZOOM OUT', dolly_in: 'DOLLY IN', truck_left: 'TRUCK LEFT', truck_right: 'TRUCK RIGHT' };

export function generate(concept) {
  const sb = concept.storyboard;
  if (!sb?.panels?.length) return [];
  const k = new Kit(concept);
  const { ink, paper } = k;
  const cols = Math.max(1, sb.columns || 3);
  const n = sb.panels.length;
  const rows = Math.ceil(n / cols);
  const M = 40, GAP = 14, GL = 22, GR = 40; // margin, cell gap, left/right gutter inside a cell
  const pw = Math.min(520, Math.floor((4096 - 2 * M - (cols - 1) * GAP - cols * (GL + GR)) / cols));
  const ph = Math.round((pw * 9) / 16);
  const cellW = pw + GL + GR;
  const W = 2 * M + cols * cellW + (cols - 1) * GAP;

  const capSize = 20, actSize = 15;
  const HEAD_H = 52, FR_GAP = 20, ARROW_H = 52;
  const capH = Math.max(...sb.panels.map((p) => textHeight(p.caption || '', capSize, pw, 'round')));
  const actH = Math.max(...sb.panels.map((p) => textHeight(p.action || '', actSize, pw, 'sans')));
  const cellH = HEAD_H + FR_GAP + ph + ARROW_H + capH + 6 + actH + 22;
  const TITLE_H = 176;
  const H = TITLE_H + M / 2 + rows * (cellH + GAP) + M;

  k.layer('cards');
  k.layer('chips');
  // cards first (behind the images)
  sb.panels.forEach((p, i) => {
    const cx = M + (i % cols) * (cellW + GAP), cy = TITLE_H + M / 2 + Math.floor(i / cols) * (cellH + GAP);
    k.fillRect('cards', cx, cy, cellW, cellH, '#ffffff', 14, 0.55);
  });
  // title band fill
  k.fillRect('cards', M, 26, W - 2 * M, TITLE_H - 44, k.col('ink'), 18);

  // panel images: all load_image steps before any later layer (placeholders move their layer to top)
  const pos = [];
  sb.panels.forEach((p, i) => {
    const cx = M + (i % cols) * (cellW + GAP), cy = TITLE_H + M / 2 + Math.floor(i / cols) * (cellH + GAP);
    const fx = cx + GL, fy = cy + HEAD_H + FR_GAP;
    pos.push({ cx, cy, fx, fy });
    k.steps.push({ tool: 'load_image', path: '../' + p.image, layer: 'panels', x: fx, y: fy, width: pw, height: ph, placeholder: true });
  });

  k.layer('ink');
  k.layer('text');
  // title
  k.text('text', concept.title, M + 28, 40, 44, { font: 'round', color: paper });
  const struct = (concept.structure || '').replace('_', ' ').toUpperCase();
  const sw = k.chip('ink', 'text', struct, W - M - 28 - struct.length * 15 * 0.6 - 24, 44, { size: 15, fill: k.col('gold'), textColor: ink });
  k.text('text', concept.logline, M + 28, 100, 19, { font: 'sans', color: paper, maxWidth: W - 2 * M - 56 });
  k.text('text', `STORYBOARD  -  ${n} panels  -  light ${concept.light || ''}`.trimEnd(), W - M - 28, 132, 13, { font: 'mono', color: k.col('sand'), align: 'right' });

  sb.panels.forEach((p, i) => {
    const { cx, cy, fx, fy } = pos[i];
    // header strip
    k.text('text', p.id, cx + GL, cy + 10, 32, { font: 'round' });
    const meta = `${p.shot}  ${p.angle}`;
    k.text('text', meta, cx + GL + 88, cy + 15, 24, { font: 'mono' });
    const mv = MOVE_LABEL[p.camera_move] ?? '';
    if (mv) k.text('text', mv, cx + GL + pw - 42, cy + 15, 24, { font: 'mono', align: 'right' });
    // colour-script chip, top right of the header
    const chipCol = k.col(p.color);
    k.fillRect('chips', cx + GL + pw - 34, cy + 10, 34, 34, chipCol, 9);
    k.frame('ink', cx + GL + pw - 34, cy + 10, 34, 34, { radius: 9, size: 3 });
    // frame
    k.frame('ink', fx, fy, pw, ph, { radius: 6, size: 4 });
    // camera move marks, drawn outside the frame
    const m = p.camera_move;
    const ay = fy + ph + 26;
    if (m === 'pan_left' || m === 'pan_right') {
      const a = m === 'pan_left' ? [fx + pw - 20, ay] : [fx + 20, ay], b = m === 'pan_left' ? [fx + 20, ay] : [fx + pw - 20, ay];
      k.arrow('ink', a, b, { size: 5, head: 17 });
    } else if (m === 'truck_left' || m === 'truck_right') {
      k.arrow('ink', [fx + 20, ay], [fx + pw - 20, ay], { size: 5, head: 17, both: true });
    } else if (m === 'tilt_up' || m === 'tilt_down') {
      const ax = fx + pw + 24, y0 = fy + 18, y1 = fy + ph - 18;
      k.arrow('ink', m === 'tilt_up' ? [ax, y1] : [ax, y0], m === 'tilt_up' ? [ax, y0] : [ax, y1], { size: 5, head: 17 });
    } else if (m === 'zoom_in' || m === 'dolly_in' || m === 'zoom_out') {
      const inward = m !== 'zoom_out';
      const o = 21, e = 5, d = Math.SQRT1_2;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const px = fx + (sx < 0 ? 0 : pw), py = fy + (sy < 0 ? 0 : ph);
        const outer = [px + sx * o * d, py + sy * o * d], inner = [px + sx * e * d, py + sy * e * d];
        k.arrow('ink', inward ? outer : inner, inward ? inner : outer, { size: 4, head: 12 });
      }
    }
    // caption and action under the arrow zone
    const ty = fy + ph + ARROW_H;
    const ch = k.para('text', p.caption || '', fx, ty, capSize, { font: 'round', maxWidth: pw });
    k.para('text', p.action || '', fx, ty + capH + 6, actSize, { font: 'sans', maxWidth: pw, opacity: 0.85 });
  });

  return [{ file: 'gen/board.scene.json', scene: { canvas: baseCanvas(k, W, H, `${concept.title} storyboard`), steps: k.steps, save: { png: '../out/board.png' } } }];
}
