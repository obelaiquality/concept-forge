// Opaque bounding box of a PNG (alpha > threshold), cached by file mtime and size.
//   pngBBox(path) -> { x, y, w, h, width, height } | null   (null: file missing, unreadable or fully transparent)
// x/y/w/h is the box of visible pixels; width/height is the whole image.
import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PNG_JS = pathToFileURL(join(HERE, '..', '..', 'vendor', 'drawing-mcp', 'src', 'png.js')).href;
const { decodePNG } = await import(PNG_JS);

const cache = new Map();

export function bboxOf(img, threshold = 8) {
  const { width, height, data } = img;
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    for (let x = 0; x < width; x++) {
      if (data[row + x * 4 + 3] > threshold) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, width, height };
}

export function pngBBox(path, threshold = 8) {
  let st;
  try { st = statSync(path); } catch { return null; }
  const key = `${path}|${threshold}`;
  const hit = cache.get(key);
  if (hit && hit.mtime === st.mtimeMs && hit.size === st.size) return hit.box;
  let box = null;
  try { box = bboxOf(decodePNG(readFileSync(path)), threshold); } catch { box = null; }
  cache.set(key, { mtime: st.mtimeMs, size: st.size, box });
  return box;
}
