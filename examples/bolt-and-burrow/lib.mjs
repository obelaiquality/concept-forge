// Shared helpers for Bolt & Burrow scene builders. Re-points the kit palette P at this concept's palette.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';
import * as K from '../../scripts/lib/kit.mjs';
const { P, ellipse, polyRaw, fill, erase, stroke, addLayer, round1, shiftShape, lens } = K;
export { K, P, ellipse as E, fill, erase, stroke, addLayer, round1, shiftShape, lens };
export const ROOT = dirname(fileURLToPath(import.meta.url));
export const C = JSON.parse(readFileSync(join(ROOT, 'concept.json'), 'utf8')).palette;
Object.assign(P, C, { white: C.paper });
export const PL = (points) => polyRaw(points.map(([x, y]) => [round1(x), round1(y)]));
export const ink = (layer, points, size = 4, color = C.ink, extra = {}) => stroke(layer, points, color, size, { brush: 'ink', smooth: true, taper: 0, ...extra });
export const tap = (layer, a, b, size = 6, color = C.ink) => K.brow(layer, a, b, size, color);
export const L = (name, o) => addLayer(name, o);
export const names = (steps) => steps.filter((x) => x.tool === 'add_layer').map((x) => x.name);
export const scene = (dir, file, png, steps) => new K.Scene(512, 640, { name: file, save: `../../out/${png}.png` }).push(steps).writeScene(join(dir, file));
export const part = (name, shapes, color, shade, o = {}) => K.part(name, shapes, { color, shade, ow: 5, off: [-12, -12], ...o });
// a flat dot with an ink rim (for details that share one layer)
export const dot = (layer, cx, cy, r, color, rim = 3) => [fill(layer, E2(cx, cy, r + rim, r + rim), C.ink), fill(layer, E2(cx, cy, r, r), color)];
const E2 = ellipse;
export const halfEll = (cx, cy, rx, ry, lower = true, n = 16) => PL(Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n * (lower ? 1 : -1); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; }));
export const cutEll = (cx, cy, rx, ry, line) => PL(Array.from({ length: 32 }, (_, i) => { const a = 2 * Math.PI * i / 32; const x = cx + rx * Math.cos(a); return [x, Math.max(cy + ry * Math.sin(a), line(x))]; }));
export const shiftPts = (pts, dx, dy) => pts.map(([x, y, ...r]) => [x + dx, y + dy, ...r]);
