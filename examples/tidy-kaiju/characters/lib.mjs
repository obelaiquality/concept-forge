// Shared helpers for the tidy-kaiju character build scripts (palette read from concept.json).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Scene, part, ellipse as E, poly, polyRaw, smoothPoly, lens, fill, erase, stroke, addLayer as L, brow as kbrow, teardropPoints, shiftShape, round1 } from '../../../scripts/lib/kit.mjs';
export { Scene, part, E, poly, polyRaw, smoothPoly, lens, fill, erase, stroke, L, kbrow, shiftShape, round1 };
const HERE = dirname(fileURLToPath(import.meta.url));
export const P = JSON.parse(readFileSync(join(HERE, '../concept.json'), 'utf8')).palette;
import { lockPalette } from '../palette-lock.mjs';
lockPalette(P);
// tapered ink line; pressure is the 3rd coordinate
export const ink = (layer, pts, size = 4, color = P.ink, extra = {}) => stroke(layer, pts, color, size, { brush: 'ink', smooth: true, taper: 0, ...extra });
// limb: one outlined stroke (1 layer)
export const limb = (layer, pts, size, color, ow = 4) => stroke(layer, pts.map(([x, y]) => [x, y, 1]), color, size, { brush: 'ink', smooth: true, taper: 0, outline: P.ink, outlineWidth: ow, join: true });
export const brow = (layer, a, b, size = 6) => kbrow(layer, a, b, size);
export const drop = (cx, cy, s, rot = 0) => poly(teardropPoints(cx, cy, s, rot), true);
// closed half-ellipse (lower or upper) as a polygon
export const halfEll = (cx, cy, rx, ry, lower = true, n = 16) => polyRaw(Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n * (lower ? 1 : -1); return [round1(cx + rx * Math.cos(a)), round1(cy + ry * Math.sin(a))]; }));
// ellipse cut by a line: keeps the part below (lower=true) y=line(x)
export const cutEll = (cx, cy, rx, ry, line, keepBelow = true, n = 32) => polyRaw(Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n; const x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a); return [round1(x), round1(keepBelow ? Math.max(y, line(x)) : Math.min(y, line(x)))]; }));
export const layerNames = (steps) => steps.filter((x) => x.tool === 'add_layer').map((x) => x.name);
export const shiftLayers = (names, dy, dx = 0) => ({ tool: 'transform_layer', updates: names.map((layer) => ({ layer, rotate: 0, anchor: [256, 590], dy, ...(dx ? { dx } : {}) })) });
export const lean = (names, deg, anchor = [256, 590], d = {}) => ({ tool: 'transform_layer', updates: names.map((layer) => ({ layer, rotate: deg, anchor, ...d })) });
export const writeAll = (dir) => ({
  scene: (file, png, steps) => new Scene(512, 640, { name: file, save: `../../out/${png}.png` }).push(steps).writeScene(join(dir, file)),
});
