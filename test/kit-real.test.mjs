import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../scripts/lib/kit-real.mjs';

const adds = (steps) => steps.filter((s) => s.tool === 'add_layer');
const names = (steps) => adds(steps).map((s) => s.name);

test('litForm: one layer, 7 stops in order, polygon-clipped radial', () => {
  const s = K.litForm({ layer: 'ball', points: K.circlePts(100, 100, 40), light: [20, 20], base: '#c0875c' });
  assert.equal(s[0].tool, 'add_layer');
  const g = s[1];
  assert.equal(g.type, 'radial'); assert.equal(g.shape, 'polygon'); assert.equal(g.points.length, 96);
  assert.deepEqual(g.stops.map((x) => x.offset), [0, 0.18, 0.4, 0.58, 0.7, 0.8, 1]);
  const lum = (h) => parseInt(h.slice(1, 3), 16) + parseInt(h.slice(3, 5), 16) + parseInt(h.slice(5, 7), 16);
  assert.ok(lum(g.stops[0].color) > lum(g.stops[2].color) && lum(g.stops[5].color) < lum(g.stops[4].color), 'highlight lightest, core darker than terminator');
});

test('litBox: faces by angle to light, top lightest, side darkest; bevel layer last', () => {
  const s = K.litBox({ layer: 'bx', box: { x: 100, baseY: 400, w: 80, h: 80, d: [40, 24] }, light: [0, 0], base: '#888888', streaks: 20, seed: 1 });
  assert.deepEqual(names(s), ['bx', 'bx-brush', 'bx-bevel']);
  const faces = s.filter((x) => x.tool === 'draw_gradient');
  assert.equal(faces.length, 3);
  const mid = (g) => g.stops.reduce((a, c) => a + parseInt(c.color.slice(1, 3), 16), 0);
  const [side, front, top] = faces;
  assert.ok(mid(top) > mid(front) && mid(front) > mid(side));
  assert.equal(s.find((x) => x.name === 'bx-brush').clipToBelow, true);
});

test('metal axis h: y1 equals y0 (no diagonal), streaks overlay clipped', () => {
  const s = K.metal({ layer: 'm', points: [[10, 10], [110, 10], [110, 200], [10, 200]], axis: 'h', streaks: 50, seed: 3 });
  const g = s.find((x) => x.tool === 'draw_gradient');
  assert.equal(g.y1, g.y0); assert.equal(g.type, 'linear'); assert.equal(g.stops.length, 10);
  const br = adds(s).find((x) => x.name === 'm-brush');
  assert.equal(br.blendMode, 'overlay'); assert.equal(br.clipToBelow, true);
  assert.equal(s.filter((x) => x.tool === 'stroke' && x.layer === 'm-brush').length, 50);
  const v = K.metal({ layer: 'v', points: [[10, 10], [110, 10], [110, 200], [10, 200]], axis: 'v', streaks: 0 }).find((x) => x.tool === 'draw_gradient');
  assert.equal(v.x1, v.x0);
});

test('hGradient forces y1 = y0; litForm linear on a horizontal light too', () => {
  assert.equal(K.hGradient({ layer: 'a', x0: 0, x1: 50, y: 33.3, stops: [] }).y1, 33.3);
  const g = K.litForm({ layer: 'cyl', points: [[0, 0], [20, 0], [20, 200], [0, 200]], light: [-500, 100], base: '#999999', mode: 'linear' })[1];
  assert.equal(g.y1, g.y0);
});

test('castShadow: two multiply layers, far below near, with blur 22 and 6', () => {
  const s = K.castShadow({ points: [[0, 0], [100, 0], [100, 30], [0, 30]], contact: [0, 0] });
  assert.deepEqual(names(s), ['cast-far', 'cast-near']);
  assert.ok(adds(s).every((l) => l.blendMode === 'multiply'));
  assert.deepEqual(s.filter((x) => x.tool === 'adjust_layer').map((x) => x.blur), [22, 6]);
});

test('bounce: screen, clipToBelow, alpha stops', () => {
  const s = K.bounce({ points: K.circlePts(50, 50, 30), at: [60, 70], r: 40 });
  assert.equal(s[0].blendMode, 'screen'); assert.equal(s[0].clipToBelow, true);
  assert.deepEqual(s[1].stops.map((x) => x.color[3]), [255, 120, 0]);
  assert.equal(s[1].opacity, 0.5);
});

test('texture, grain and vignette shapes', () => {
  const t = K.paintTexture({ region: K.circlePts(100, 100, 60), strokes: 30, seed: 2 });
  assert.equal(t[0].blendMode, 'soft_light');
  assert.equal(t.filter((x) => x.tool === 'stroke').length, 30);
  assert.equal(K.grain({ opacity: 0.12 })[0].opacity, 0.12);
  assert.equal(K.vignette({})[0].blendMode, 'multiply');
});

test('atmosphere: ridge is seeded, plane then mist, shafts are screen', () => {
  assert.deepEqual(K.ridge({ y: 400, seed: 5 }), K.ridge({ y: 400, seed: 5 }));
  assert.notDeepEqual(K.ridge({ y: 400, seed: 5 }), K.ridge({ y: 400, seed: 6 }));
  const pl = K.plane({ name: 'p', points: K.ridge({ y: 400, seed: 1 }), top: '#aaaaaa', bottom: '#cccccc', blur: 3 });
  assert.equal(pl[1].y0 < pl[1].y1, true); assert.equal(pl.at(-1).blur, 3);
  const m = K.mist({ name: 'p-mist', y: 400 });
  assert.equal(m[1].stops[0].color[3], 0);
  const sh = K.shafts({ from: [0, 0], to: [[100, 100], [200, 100]] });
  assert.equal(sh[0].blendMode, 'screen'); assert.equal(sh.filter((x) => x.kind === 'beam').length, 2);
});

test('layer order inside a form: form, then clipped bounce, texture, rim', () => {
  const pts = K.circlePts(100, 100, 50);
  const s = [...K.litForm({ layer: 'f', points: pts, light: [0, 0], base: '#aa8866' }), ...K.bounce({ points: pts, at: [120, 130] }), ...K.paintTexture({ region: pts, strokes: 5 }), ...K.rimLight({ points: pts })];
  assert.deepEqual(names(s), ['f', 'bounce', 'paint', 'rim']);
  assert.ok(adds(s).slice(1).every((l) => l.clipToBelow));
});

test('LayerBudget: Background counts, throws a clear error before the cap, flatten resets', () => {
  const b = new K.LayerBudget();
  assert.equal(b.count, 1);
  for (let i = 0; i < 31; i++) b.layer('l' + i);
  assert.equal(b.count, 32);
  assert.throws(() => b.layer('too-many'), /would make 33 layers, over the cap of 32/);
  assert.throws(() => K.litForm({ layer: 'x', points: K.circlePts(0, 0, 5), light: [1, 1], base: '#888888', budget: b }), /LayerBudget/);
  assert.equal(b.count, 32, 'a refused layer is not charged');
  const f = b.flatten();
  assert.deepEqual(f, [{ tool: 'merge_layers', all: true }]);
  assert.equal(b.count, 1);
});

test('helpers charge the budget', () => {
  const b = new K.LayerBudget();
  K.castShadow({ points: [[0, 0], [10, 0], [10, 10]], budget: b });
  K.occlusion({ points: [[0, 0], [10, 0], [10, 10]], budget: b });
  assert.equal(b.count, 4);
  K.human({ cx: 100, floorY: 300, height_px: 120, budget: b });
  assert.equal(b.count, 8);
});

test('human: 7.5 heads, feet on floor, head height = height / 7.5; scaleFigure is one layer', () => {
  const s = K.human({ cx: 200, floorY: 600, height_px: 150, light: [0, 0] });
  assert.deepEqual(names(s), ['human-legs', 'human-coat', 'human-skin', 'human-top']);
  const skin = s.filter((x) => x.layer === 'human-skin' && x.shape === 'polygon');
  const head = skin.find((g) => g.points.length === 40);
  const ys = head.points.map((p) => p[1]);
  assert.ok(Math.abs(Math.max(...ys) - Math.min(...ys) - 150 / 7.5) < 1.5);
  const feet = Math.max(...s.filter((x) => x.layer === 'human-legs' && x.points).flatMap((g) => g.points.map((p) => p[1])));
  assert.ok(feet <= 600.5 && feet > 590);
  const sf = K.scaleFigure({ x: 50, floorY: 400, px_per_m: 100 });
  assert.equal(adds(sf).length, 1);
  assert.ok(Math.abs(400 - Math.min(...sf.filter((x) => x.points).flatMap((g) => g.points.map((p) => p[1]))) - 180) < 3);
});

test('deterministic with a seed', () => {
  const run = (seed) => JSON.stringify([K.metal({ layer: 'm', points: K.circlePts(50, 50, 40), streaks: 80, seed }), K.paintTexture({ region: K.circlePts(50, 50, 40), strokes: 40, seed }), K.dust({ area: { x: 0, y: 0, width: 9, height: 9 } })]);
  assert.equal(run(7), run(7)); assert.notEqual(run(7), run(8));
});

test('extrudedBox, shadowHull, sidecar', () => {
  const F = K.extrudedBox({ x: 0, baseY: 100, w: 50, h: 60, d: [20, 10], taper: 8 });
  assert.equal(F.front.length, 4); assert.equal(F.side.length, 4); assert.equal(F.top.length, 4);
  assert.ok(F.top[0][0] > F.front[0][0], 'taper insets the top');
  assert.equal(K.extrudedBox({ x: 0, baseY: 100, w: 50, h: 60, d: [20, 0] }).top, null);
  assert.ok(K.shadowHull([[0, 0], [10, 0], [10, 10], [0, 10]], [30, 5]).length >= 5);
  assert.deepEqual(K.sidecar({ focal: [960, 540, 192, 108], depth_bands: { far: [108, 270], near: [864, 1080] } }), { focal: { x: 0.5, y: 0.5, w: 0.1, h: 0.1 }, depth_bands: { far: [0.1, 0.25], near: [0.8, 1] } });
});
