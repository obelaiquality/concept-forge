import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { encodePNG } from '../vendor/drawing-mcp/src/png.js';
import { pngBBox } from '../scripts/lib/pngbbox.mjs';

const make = (w, h, fill) => {
  const rgba = Buffer.alloc(w * h * 4);
  fill((x, y, a) => { const i = (y * w + x) * 4; rgba[i] = 200; rgba[i + 1] = 30; rgba[i + 2] = 30; rgba[i + 3] = a; });
  return encodePNG(w, h, rgba);
};
const tmp = () => mkdtempSync(join(tmpdir(), 'bbox-'));

test('bbox of an opaque block, with faint pixels ignored', () => {
  const dir = tmp(), p = join(dir, 'a.png');
  writeFileSync(p, make(20, 10, (set) => {
    for (let y = 3; y <= 6; y++) for (let x = 5; x <= 12; x++) set(x, y, 255);
    set(0, 0, 8); set(19, 9, 5); // alpha <= 8 does not count
  }));
  assert.deepEqual(pngBBox(p), { x: 5, y: 3, w: 8, h: 4, width: 20, height: 10 });
});

test('fully transparent and missing files give null', () => {
  const dir = tmp(), p = join(dir, 'e.png');
  writeFileSync(p, make(4, 4, () => {}));
  assert.equal(pngBBox(p), null);
  assert.equal(pngBBox(join(dir, 'none.png')), null);
});

test('cache refreshes when the file changes', () => {
  const dir = tmp(), p = join(dir, 'c.png');
  writeFileSync(p, make(10, 10, (set) => set(2, 2, 255)));
  assert.equal(pngBBox(p).w, 1);
  writeFileSync(p, make(10, 10, (set) => { for (let x = 1; x < 9; x++) set(x, 5, 255); }));
  const t = new Date(Date.now() + 5000); utimesSync(p, t, t);
  assert.deepEqual(pngBBox(p), { x: 1, y: 5, w: 8, h: 1, width: 10, height: 10 });
});

test('single opaque pixel in a corner', () => {
  const dir = tmp(), p = join(dir, 'k.png');
  writeFileSync(p, make(6, 3, (set) => set(5, 2, 255)));
  assert.deepEqual(pngBBox(p), { x: 5, y: 2, w: 1, h: 1, width: 6, height: 3 });
});
