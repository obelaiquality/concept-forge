// Shared sprite helpers for the Saltline panels (a.mjs, b.mjs): placing the cast-sheet sprites, grading them into the
// scene light, and giving them a lit form (core shadow, key, a hard rim that follows the real silhouette).
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { poly, stroke } from '../../../scripts/lib/kit.mjs';
import * as K from '../../../scripts/lib/kit-real.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const { decodePNG } = await import(pathToFileURL(join(here, '..', '..', '..', 'vendor', 'drawing-mcp', 'src', 'png.js')).href);
export const SPR = '../out/';
// measured on the sprite sheets: tern 1000x660 (contact y 612, x centre 500, 237 px per metre), keeper 640x720 (feet y 661, x centre 320, 329 px per metre),
// dredger-front 512x640 (feet y ~625, x centre 243), dredger-side 512x640
export const SPRITES = {
  tern: { w: 1000, h: 660, cx: 500, fy: 612, ppm: 237 },
  keeper: { w: 640, h: 720, cx: 320, fy: 661, ppm: 329 },
  dredger: { w: 512, h: 640, cx: 243, fy: 625, ppm: 601 / 9 },
};
const rgba = (c, a) => { const h = c.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(a); };
const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

export function place(c, file, kind, layer, { cx, floorY, s }) {
  const k = SPRITES[kind];
  c.add(c.L(layer), { tool: 'load_image', path: SPR + file, layer, x: +(cx - k.cx * s).toFixed(1), y: +(floorY - k.fy * s).toFixed(1), width: +(k.w * s).toFixed(1), height: +(k.h * s).toFixed(1) });
  return { x0: cx - k.cx * s, y0: floorY - k.fy * s, x1: cx - k.cx * s + k.w * s, y1: floorY - k.fy * s + k.h * s, s, kind, file, cx, floorY };
}

// real silhouette edge of a sprite (rows scanned), in scene pixels: side 'right' | 'left'
const cache = new Map();
export function edgeLine(bb, side = 'right', { alpha = 150, inset = 1.2, step = 6, yFrom = 0, yTo = null } = {}) {
  if (yTo == null) yTo = (SPRITES[bb.kind].fy - 4) / SPRITES[bb.kind].h;
  let img = cache.get(bb.file);
  if (!img) { img = decodePNG(readFileSync(join(here, '..', 'out', bb.file.replace(/^.*\//, '')))); cache.set(bb.file, img); }
  const { width: w, height: h, data } = img, sx = (bb.x1 - bb.x0) / w, sy = (bb.y1 - bb.y0) / h, pts = [];
  for (let y = Math.floor(h * yFrom); y < h * yTo; y += step) {
    let xe = -1;
    if (side === 'right') { for (let x = w - 1; x >= 0; x--) if (data[(y * w + x) * 4 + 3] > alpha) { xe = x; break; } }
    else { for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > alpha) { xe = x; break; } }
    if (xe >= 0) pts.push([bb.x0 + xe * sx + (side === 'right' ? -inset : inset), bb.y0 + y * sy]);
  }
  return pts;
}

// the sprites are flat lit: grade them into the scene light (clipped multiply)
export function grade(c, layer, bb, { top = '#ffe2c4', bot = '#7c7fa0' } = {}) {
  const pts = rectPts(bb.x0, bb.y0, bb.x1 - bb.x0, bb.y1 - bb.y0);
  c.add(c.L(layer + '-grade', { blendMode: 'multiply', clipToBelow: true }), K.vGradient({ layer: layer + '-grade', y0: bb.y0, y1: bb.y1, points: pts, stops: [{ offset: 0, color: top }, { offset: 1, color: bot }] }));
}

// lit form for a sprite, key from the `side` ('right' = the concept's top-right sun): cool saturated core shadow on the far side,
// warm key raking in from the sun side, and a hard sun-struck rim that follows the silhouette (the hardest edge on the figure).
export function sunForm(c, layer, bb, { side = 'right', core = '#5d6a94', coreMid = '#7d86a8', coreOp = 1, key = '#ffd9a8', key2 = '#f0a35e', keyOp = 0.6, rim = '#fff0d2', rimW, rimOp = 1, litFrac = 0.5, yFrom = 0, yTo = null } = {}) {
  const pts = rectPts(bb.x0, bb.y0, bb.x1 - bb.x0, bb.y1 - bb.y0), w = bb.x1 - bb.x0, h = bb.y1 - bb.y0;
  const sgn = side === 'right' ? 1 : -1, xl = side === 'right' ? bb.x1 : bb.x0, xd = side === 'right' ? bb.x0 : bb.x1;
  // core: light side white, through a halftone, to the cool core on the dark side; a little darker toward the ground
  c.add(c.L(layer + '-core', { blendMode: 'multiply', clipToBelow: true, opacity: coreOp }),
    { tool: 'draw_gradient', layer: layer + '-core', type: 'linear', x0: xl - sgn * w * 0.18, y0: bb.y0, x1: xd + sgn * w * 0.2, y1: bb.y0 + h * 0.15, ...poly(pts),
      stops: [{ offset: 0, color: '#ffffff' }, { offset: 0.35, color: '#e6dede' }, { offset: 0.62, color: coreMid }, { offset: 1, color: core }] });
  c.add(c.L(layer + '-key', { blendMode: 'screen', clipToBelow: true, opacity: keyOp }),
    { tool: 'draw_gradient', layer: layer + '-key', type: 'linear', x0: xl, y0: bb.y0 + h * 0.1, x1: xl - sgn * w * litFrac, y1: bb.y0 + h * 0.5, ...poly(pts),
      stops: [{ offset: 0, color: rgba(key, 255) }, { offset: 0.45, color: rgba(key2, 120) }, { offset: 1, color: rgba(key2, 0) }] });
  const e = edgeLine(bb, side, { yFrom, yTo });
  const wd = rimW ?? Math.max(1.4, bb.s * 8);
  c.add(c.L(layer + '-rim', { blendMode: 'screen', clipToBelow: true }), stroke(layer + '-rim', e, rim, wd, { opacity: rimOp }));
  return e;
}
