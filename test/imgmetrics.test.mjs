import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse, valueStructure, paletteFit, depth, focal, flatShare, measure, hexToLab } from '../scripts/lib/imgmetrics.mjs';

// Synthetic RGBA image; fn(x, y) -> [r, g, b, a?]
function img(w, h, fn) {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b, a = 255] = fn(x, y); data.set([r, g, b, a], (y * w + x) * 4); }
  return { width: w, height: h, data };
}
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('three flat bands give near-perfect value grouping', () => {
  const v = valueStructure(analyse(img(90, 90, (x, y) => (y < 30 ? [240, 240, 240] : y < 60 ? [128, 128, 128] : [20, 20, 20]))));
  assert.ok(v.eta > 0.99, `eta ${v.eta}`);
  assert.deepEqual(v.groups.map((g) => Math.round(g.share * 3)), [1, 1, 1]);
});

test('uniform noise has muddy value grouping', () => {
  const v = valueStructure(analyse(img(120, 120, () => { const g = Math.floor(rnd() * 256); return [g, g, g]; })));
  assert.ok(v.eta < 0.9, `eta ${v.eta}`);
});

test('transparent pixels are ignored by value grouping', () => {
  const v = valueStructure(analyse(img(60, 60, (x) => (x < 30 ? [0, 0, 0, 0] : [200, 50, 50]))));
  assert.equal(v.groups.reduce((a, g) => a + g.share, 0).toFixed(2), '1.00');
});

test('palette fit counts off-palette pixels, and mixes accept blends', () => {
  const pal = ['#ff0000', '#0000ff'];
  const pure = img(40, 40, (x) => (x < 20 ? [255, 0, 0] : [0, 0, 255]));
  assert.equal(paletteFit(analyse(pure), pal).offShare, 0);
  const blend = img(40, 40, (x) => { const t = x / 39; return [Math.round(255 * (1 - t)), 0, Math.round(255 * t)]; });
  const strict = paletteFit(analyse(blend), pal, { dE: 12 }).offShare;
  const mixed = paletteFit(analyse(blend), pal, { dE: 25, mixes: true }).offShare;
  assert.ok(strict > 0.5, `strict ${strict}`);
  assert.ok(mixed < strict, `mixed ${mixed} strict ${strict}`);
});

test('depth: contrasty near band and hazy far band', () => {
  const im = analyse(img(100, 100, (x, y) => (y < 50 ? (x % 10 < 5 ? [150, 160, 170] : [140, 150, 160]) : (x % 10 < 5 ? [240, 200, 60] : [20, 30, 10]))));
  const d = depth(im);
  assert.ok(d.contrastRatio > 3, `contrast ${d.contrastRatio}`);
  assert.ok(d.chromaRatio < 0.9, `chroma ${d.chromaRatio}`);
});

test('focal search finds the contrasty patch', () => {
  const im = analyse(img(120, 120, (x, y) => (x > 70 && x < 100 && y > 20 && y < 50 ? ((x + y) % 2 ? [0, 0, 0] : [255, 255, 255]) : [128, 128, 128])));
  const f = focal(im);
  assert.ok(f.ratio > 1.25, `ratio ${f.ratio}`);
  assert.ok(f.box.x > 0.45 && f.box.y < 0.4, JSON.stringify(f.box));
});

test('flat share is high for flat fills and low for painted noise', () => {
  assert.ok(flatShare(analyse(img(60, 60, () => [100, 150, 200]))) > 0.95);
  assert.ok(flatShare(analyse(img(60, 60, () => { const g = 100 + Math.floor(rnd() * 30); return [g, g + 20, g + 40]; }))) < 0.1);
});

test('measure applies the realism gates only to pictures', () => {
  const flat = img(64, 64, (x, y) => (y < 32 ? [200, 220, 240] : [60, 90, 40]));
  const r = measure(flat, { style: 'realism', kind: 'set', palette: ['#c8dcf0', '#3c5a28'] });
  assert.ok(r.gates.some((g) => g.name === 'not_flat' && !g.ok));
  const s = measure(flat, { style: 'realism', kind: 'sprite', palette: ['#c8dcf0', '#3c5a28'] });
  assert.ok(!s.gates.some((g) => g.name.startsWith('depth')));
  assert.throws(() => measure(flat, { style: 'nope' }));
});

test('hexToLab: white is L 100', () => { assert.equal(Math.round(hexToLab('#ffffff')[0]), 100); });

import { valueRange, focalEdges, temperatureSplit, silhouetteIoU } from '../scripts/lib/imgmetrics.mjs';

test('value range: span and clipping', () => {
  const r = valueRange(analyse(img(50, 50, (x) => { const g = Math.round(x / 49 * 255); return [g, g, g]; })));
  assert.ok(r.span > 0.9, `span ${r.span}`);
  const grey = valueRange(analyse(img(50, 50, (x) => { const g = 110 + (x % 10); return [g, g, g]; })));
  assert.ok(grey.span < 0.1 && grey.clipped === 0);
});

test('focal edges: sharp detail inside the box beats a soft surround', () => {
  const im = analyse(img(100, 100, (x, y) => (x >= 50 && x < 75 && y >= 25 && y < 50 ? ((x + y) % 2 ? [0, 0, 0] : [255, 255, 255]) : [120 + Math.round(x / 10), 120, 120])));
  assert.ok(focalEdges(im, { x: 0.5, y: 0.25, w: 0.25, h: 0.25 }) > 3);
  assert.ok(focalEdges(im, { x: 0, y: 0.6, w: 0.25, h: 0.25 }) < 1);
});

test('temperature split: warm light and cool shadow', () => {
  const t = temperatureSplit(analyse(img(60, 60, (x) => (x < 30 ? [60, 70, 110] : [240, 210, 150]))));
  assert.ok(t.db > 10, JSON.stringify(t));
  assert.ok(Math.abs(temperatureSplit(analyse(img(60, 60, (x) => { const g = x * 4; return [g, g, g]; }))).db) < 1);
});

test('silhouette shrink test: a big disc survives, a thin hairline does not', () => {
  const disc = img(256, 256, (x, y) => (Math.hypot(x - 128, y - 128) < 100 ? [50, 50, 50, 255] : [0, 0, 0, 0]));
  assert.ok(silhouetteIoU(disc) > 0.9);
  const hair = img(256, 256, (x, y) => ((x % 32 === 0) ? [50, 50, 50, 255] : [0, 0, 0, 0]));
  assert.ok(silhouetteIoU(hair) < 0.5);
});

// Calibration pair (research/07 section 6.2 asks for gates calibrated on known good and bad images).
// Same layout twice: sky, a far ridge, a near ridge with a lit subject at a thirds point.
// "painted": far ridge pulled toward the horizon colour with low contrast, near ridge dark with texture,
// warm light and cool shadow. "flat": the far ridge uses the near ridge's colour, flat fills, no haze.
function scene(painted) {
  seed = 11;
  const W = 320, H = 180, horizon = [236, 190, 150];
  return img(W, H, (x, y) => {
    const t = y / H;
    const farTop = 0.5 + 0.06 * Math.sin(x / 23), nearTop = 0.74 + 0.05 * Math.sin(x / 31 + 1);
    const subj = Math.hypot(x - W * 0.66, (y - H * 0.86) * 1.4) < 18;
    if (subj) { const lit = x < W * 0.66; return painted ? (lit ? [250, 214, 160] : [40, 52, 92]) : [120, 100, 80]; }
    if (t > nearTop) { const n = painted ? Math.floor(rnd() * 40) : 0; return [26 + n, 34 + n, 30 + n]; }
    if (t > farTop) { if (!painted) return [26, 34, 30]; const n = Math.floor(rnd() * 6); return [214 + n, 176 + n, 150 + n]; }
    const k = Math.min(1, t / 0.5);
    const n = painted ? Math.floor(rnd() * 5) : 0;
    return [Math.round(70 + (horizon[0] - 70) * k) + n, Math.round(90 + (horizon[1] - 90) * k) + n, Math.round(150 + (horizon[2] - 150) * k) + n];
  });
}
const bands = { far: [0.57, 0.7], near: [0.8, 1], sky: [0.42, 0.5], focalWin: { x: 0.58, y: 0.74, w: 0.16, h: 0.24 } };

test('calibration: the painted scene passes the realism depth, focal and flat gates', () => {
  const r = measure(scene(true), { style: 'realism', kind: 'keyart', ...bands });
  const g = Object.fromEntries(r.gates.map((x) => [x.name, x]));
  for (const k of ['depth_contrast', 'depth_haze', 'focal_contrast', 'focal_edges', 'warm_cool', 'not_flat']) assert.ok(g[k].ok, `${k} ${g[k].got}`);
});

test('calibration: the flat, haze-free version of the same scene fails them', () => {
  const r = measure(scene(false), { style: 'realism', kind: 'keyart', ...bands });
  const bad = r.gates.filter((x) => !x.ok).map((x) => x.name);
  for (const k of ['depth_haze', 'not_flat', 'warm_cool']) assert.ok(bad.includes(k), `expected ${k} to fail; failed: ${bad}`);
  assert.equal(r.pass, false);
});
