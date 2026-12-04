import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, statSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { P, Scene, part, catmull, smoothPoly, curve, lens, crescent, teardropPoints, ellipse, poly, shiftShape, erase, place, lean, pyRound, pyRandom, writeJson, star, ribbon, motionLines, groundShadow, MAX_LAYERS } from '../scripts/lib/kit.mjs';

const names = (steps) => steps.filter((s) => s.tool === 'add_layer').map((s) => s.name);

test('catmull: closed returns n*per points through the control points', () => {
  const ctrl = [[0, 0], [100, 0], [100, 100], [0, 100]];
  const pts = catmull(ctrl, { closed: true, per: 8 });
  assert.equal(pts.length, 32);
  ctrl.forEach((c, i) => assert.deepEqual(pts[i * 8], c));
});
test('catmull: open ends exactly on the last point; curve() gives about n samples', () => {
  const ctrl = [[0, 0], [50, 40], [100, 0]];
  const pts = catmull(ctrl, { per: 4 });
  assert.equal(pts.length, 9);
  assert.deepEqual(pts[0], [0, 0]);
  assert.deepEqual(pts.at(-1), [100, 0]);
  assert.ok(Math.abs(curve(ctrl, { n: 40 }).length - 40) <= 3);
});
test('smoothPoly: dense polygon with smooth:false so fill and erase match', () => {
  const s = smoothPoly([[0, 0], [10, 0], [10, 10], [0, 10]]);
  assert.equal(s.shape, 'polygon');
  assert.equal(s.smooth, false);
  assert.ok(s.points.length >= 24);
});
test('lens: pointed at both ends, widest in the middle', () => {
  const l = lens([0, 0], [100, 0], 10, { n: 10 });
  assert.deepEqual(l.points[0], [0, 0]);
  assert.deepEqual(l.points[10], [100, 0]);
  assert.equal(Math.max(...l.points.map((p) => Math.abs(p[1]))) > 5, true);
});
test('crescent: stays inside the outer ellipse and away from the moved one', () => {
  const c = crescent(0, 0, 10, 10, -4, -4, { n: 48 });
  assert.ok(c.points.length > 8);
  assert.ok(c.points.every(([x, y]) => x * x + y * y <= 10.2 ** 2));
});
test('teardropPoints: integer points, tip straight above the centre', () => {
  const t = teardropPoints(100, 100, 40);
  assert.ok(t.flat().every(Number.isInteger));
  assert.deepEqual(t[0], [100, 60]);
});
test('pyRound rounds like Python (half to even on the exact value)', () => {
  assert.deepEqual([pyRound(0.5), pyRound(1.5), pyRound(2.5), pyRound(-2.5), pyRound(810.5)], [0, 2, 2, -2, 810]);
  assert.deepEqual([pyRound(0.25, 1), pyRound(0.35, 1), pyRound(0.15, 1), pyRound(1.005, 2)], [0.2, 0.3, 0.1, 1]);
});
test('pyRandom reproduces Python random.seed(3); randint(90, 400)', () => {
  const r = pyRandom(3);
  assert.deepEqual([1, 2, 3, 4, 5].map(() => r.randint(90, 400)), [211, 393, 368, 156, 279]);
});
test('place: sprite feet land on (cx, floorY) at any scale', () => {
  assert.deepEqual(place('a.png', { cx: 300, floorY: 500 }), { tool: 'load_image', path: 'a.png', layer: 'cast', x: 44, y: -100, width: 512, height: 640 });
  const p = place('a.png', { cx: 420, floorY: 436.25, scale: 0.46875 });
  assert.equal(p.x, 300); assert.equal(p.y, 155); assert.equal(p.width, 240); assert.equal(p.height, 300);
  assert.equal(p.x + 256 * 0.46875, 420);       // sprite centre line
  assert.equal(p.y + 600 * 0.46875, 436.25);    // baseline
});
test('lean: one transform_layer update per layer, same anchor', () => {
  const s = lean(['a', 'b'], 8, [256, 590], { dy: -8 });
  assert.deepEqual(s, { tool: 'transform_layer', updates: [{ layer: 'a', rotate: 8, anchor: [256, 590], dy: -8 }, { layer: 'b', rotate: 8, anchor: [256, 590], dy: -8 }] });
});
test('shiftShape moves points, centres and corners without float noise', () => {
  assert.deepEqual(shiftShape(ellipse(10.1, 20.2, 3, 4), -10, -10), ellipse(0.1, 10.2, 3, 4));
  assert.deepEqual(shiftShape(poly([[1, 2], [3, 4]]), 1, 1).points, [[2, 3], [4, 5]]);
});
test('erase keeps polygon vertices under points (so use-step scaling moves them)', () => {
  const e = erase('l', poly([[0, 0], [1, 1], [2, 0]], true));
  assert.deepEqual(e.points, [[0, 0], [1, 1], [2, 0]]);
  assert.equal(e.smooth, true);
});

test('part(): layer order is ink below, fill, clipped shade, clipped highlight', () => {
  const st = part('leaf', [ellipse(50, 50, 20, 20)], { color: P.leaf, shade: P.moss_shade, hi: { shapes: [ellipse(44, 44, 4, 4)], color: P.white } });
  assert.deepEqual(names(st), ['leaf', 'leaf-ink', 'leaf-shade', 'leaf-hi']);
  assert.equal(st.find((s) => s.name === 'leaf-ink').below, 'leaf');
  const shade = st.find((s) => s.name === 'leaf-shade');
  assert.equal(shade.clipToBelow, true);
  assert.equal(shade.blendMode, undefined);        // normal blend: the colour is a palette *_shade
  const hi = st.find((s) => s.name === 'leaf-hi');
  assert.equal(hi.clipToBelow, true);
  assert.equal(hi.above, 'leaf-shade');
});
test('part(): shade is a whole-layer palette fill, then the shape shifted toward the light is erased', () => {
  const st = part('b', [ellipse(50, 50, 20, 20)], { color: P.moss, shade: P.moss_shade, off: [-6, -4] });
  const i = st.findIndex((s) => s.name === 'b-shade');
  assert.deepEqual(st[i + 1], { tool: 'draw_gradient', layer: 'b-shade', color: P.moss_shade });
  assert.deepEqual(st[i + 2], { tool: 'erase', layer: 'b-shade', shape: 'ellipse', cx: 44, cy: 46, rx: 20, ry: 20 });
});
test('part(): no shade means no shade layer; outline:false means no ink layer', () => {
  assert.deepEqual(names(part('f', [ellipse(1, 1, 1, 1)], { color: P.sky })), ['f', 'f-ink']);
  assert.deepEqual(names(part('f', [ellipse(1, 1, 1, 1)], { color: P.sky, outline: false })), ['f']);
});

test('Scene: counts layers and warns once past the limit', () => {
  const warn = console.warn, seen = [];
  console.warn = (m) => seen.push(m);
  try {
    const s = new Scene(10, 10, { name: 'big' });
    for (let i = 0; i < MAX_LAYERS + 3; i++) s.layer('l' + i);
    assert.equal(s.layers, MAX_LAYERS + 3);
    assert.equal(seen.length, 1);
  } finally { console.warn = warn; }
});
test('writeScene writes 1-space JSON, only when the content changed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kit-'));
  const path = join(dir, 'sub', 'a.scene.json');
  const s = new Scene(64, 48, { background: P.paper, save: '../out/a.png' }).layer('x').fill('x', ellipse(5, 5, 2, 2), P.ink);
  assert.equal(s.writeScene(path), true);
  const text = readFileSync(path, 'utf8');
  assert.deepEqual(JSON.parse(text), { canvas: { width: 64, height: 48, background: P.paper }, steps: s.steps, save: { png: '../out/a.png' } });
  assert.ok(text.includes('\n "canvas"'));
  utimesSync(path, 1, 1);
  const before = statSync(path).mtimeMs;
  assert.equal(s.writeScene(path), false);          // unchanged: not touched
  assert.equal(statSync(path).mtimeMs, before);
  s.layer('y');
  assert.equal(s.writeScene(path), true);           // changed: rewritten
  assert.equal(writeJson(path, JSON.parse(readFileSync(path, 'utf8'))), false);
});

test('props return steps that name their layer', () => {
  assert.ok(star('fx', 10, 10, 5).every((s) => s.layer === 'fx'));
  assert.equal(ribbon('fx', [[0, 0], [10, 10], [20, 0]], 6, 2, P.rain).length, 2);
  assert.deepEqual(motionLines('m', [[100, 50, 20]])[0].points, [[100, 50], [80, 50]]);
  assert.equal(groundShadow('g', { opacity: 0.35 })[0].opacity, 0.35);
});

test('usePalette replaces the kit defaults so helpers stay on the concept palette', async () => {
  const kit = await import('../scripts/lib/kit.mjs');
  const saved = { ...kit.P };
  try {
    kit.usePalette({ paper: '#101010', ink: '#202020', coral: '#ff6040' });
    assert.equal(kit.P.ink, '#202020');
    assert.equal(kit.P.gold, '#ff6040');
    assert.equal(kit.P.moss, undefined);
    assert.throws(() => kit.usePalette({ coral: '#ff6040' }));
  } finally { kit.usePalette(saved); }
});
