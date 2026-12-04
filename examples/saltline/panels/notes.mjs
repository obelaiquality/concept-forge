// Measurement overlay for the Saltline panels: dimension lines in metres, scale bars and material callouts.
// One extra layer ('notes'), drawn after the vignette so the lines and text stay crisp. Paper-coloured marks with an ink halo.
// items: { t:'dim', x, y0, y1, label, side:'r'|'l' }          vertical dimension with end ticks, label beside the middle
//        { t:'hdim', x0, x1, y, label }                        horizontal dimension, label centred above
//        { t:'bar', x, y, ppm, m, label }                      scale bar, m metres long, alternating blocks of 0.5 m
//        { t:'call', from:[x,y], to:[x,y], text, align }       dot on the part, leader to a label at `to`
import { stroke, fill, ellipse, poly } from '../../../scripts/lib/kit.mjs';

const PAPER = '#efe6d2', INK = '#2a2320';
const SZ = 20;

function txt(layer, text, x, y, o = {}) {
  return { tool: 'draw_text', layer, text, x: Math.round(x), y: Math.round(y), size: o.size || SZ, font: 'bold', align: o.align || 'left', color: PAPER, outlineColor: INK, outlineWidth: 4, opacity: 1 };
}
// optional ink plate behind a label (opt-in per item with plate:true) so it reads on busy painted detail
function plate(layer, text, x, y, align, op = 0.62, size = SZ) {
  const w = text.length * 0.66 * size + 14, h = size + 10, x0 = align === 'right' ? x - w + 7 : align === 'center' ? x - w / 2 : x - 7, y0 = y - 3;
  return fill(layer, poly([[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]]), INK, { opacity: op });
}
function halo(layer, pts, w = 1.8) {
  return [stroke(layer, pts, INK, w + 3, { opacity: 0.85 }), stroke(layer, pts, PAPER, w, { opacity: 1 })];
}

export function notes(b, items, layer = 'notes') {
  const S = [b.layer(layer)];
  for (const it of items) {
    if (it.t === 'dim') {
      const { x, y0, y1 } = it, tk = 9;
      S.push(...halo(layer, [[x, y0], [x, y1]]), ...halo(layer, [[x - tk, y0], [x + tk, y0]]), ...halo(layer, [[x - tk, y1], [x + tk, y1]]));
      const ym = (it.ly ?? (y0 + y1) / 2) - SZ / 2;
      if (it.plate) S.push(plate(layer, it.label, it.side === 'l' ? x - 14 : x + 14, ym, it.side === 'l' ? 'right' : 'left', it.plateOp));
      S.push(it.side === 'l' ? txt(layer, it.label, x - 14, ym, { align: 'right' }) : txt(layer, it.label, x + 14, ym));
    } else if (it.t === 'hdim') {
      const { x0, x1, y } = it, tk = 9;
      S.push(...halo(layer, [[x0, y], [x1, y]]), ...halo(layer, [[x0, y - tk], [x0, y + tk]]), ...halo(layer, [[x1, y - tk], [x1, y + tk]]));
      S.push(txt(layer, it.label, (x0 + x1) / 2, y - SZ - 8, { align: 'center' }));
    } else if (it.t === 'bar') {
      const n = Math.round(it.m / 0.5), seg = it.ppm * 0.5, h = it.h || 7;
      S.push(stroke(layer, [[it.x, it.y], [it.x + it.ppm * it.m, it.y]], INK, h + 6, { opacity: 0.9 }));
      for (let i = 0; i < n; i++) S.push(stroke(layer, [[it.x + i * seg, it.y], [it.x + (i + 1) * seg, it.y]], i % 2 ? INK : PAPER, h, { opacity: 1 }));
      S.push(txt(layer, it.label, it.x + (it.ppm * it.m) / 2, it.y - SZ - 10, { align: 'center' }));
    } else if (it.t === 'call') {
      const [fx, fy] = it.from, [tx, ty] = it.to;
      S.push(...halo(layer, [[fx, fy], [tx, ty]], 1.5));
      S.push(fill(layer, ellipse(fx, fy, 7, 7), INK), fill(layer, ellipse(fx, fy, 4.5, 4.5), PAPER));
      const al = it.align || 'left';
      if (it.plate) S.push(plate(layer, it.text, al === 'left' ? tx + 8 : al === 'right' ? tx - 8 : tx, ty - SZ / 2, al, it.plateOp));
      S.push(txt(layer, it.text, al === 'left' ? tx + 8 : al === 'right' ? tx - 8 : tx, ty - SZ / 2, { align: al }));
    }
  }
  return S;
}
