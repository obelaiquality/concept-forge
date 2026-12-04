import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, metricsCheck, sightClear, parseGrid } from '../scripts/lib/level.mjs';

// Levels use cell_m 1 unless stated. Sightline is given so the base solver stays quiet.
const lv = (grid, metrics, extra = {}) => ({ cell_m: 1, grid, sightlines: [{ from: [1, 1], to: [grid[0].length - 2, 1] }], zones: [], metrics, ...extra });
const has = (arr, re) => arr.some((s) => re.test(s));
const M = { path_min_m: 2, path_floor_m: 1.5, door_min_m: 1.1, arena_min_m: 4, cover_share: [0.1, 0.4] };

test('level without metrics gets no metrics stats and ignores metrics code', () => {
  const r = solve({ cell_m: 1, grid: ['#######', '#S...G#', '#######'], sightlines: [{ from: [1, 1], to: [5, 1] }] });
  assert.equal(r.ok, true);
  assert.equal(r.stats.metrics, undefined);
});

test('clean realism grid (two doors, cover, wide path) has no metric findings at all', () => {
  const r = solve(lv([
    '#############',
    '#S....#KKKKK#',
    '#.....DKKcKK#',
    '#.....#KKKKK#',
    '#.....#KKKKK#',
    '#.....DKKKKK#',
    '#.....#KKKKG#',
    '#############',
  ], { ...M, door_min_m: 1, cover_share: [0.01, 0.4] }, { sightlines: [{ from: [1, 5], to: [11, 5] }] }));
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings.filter((w) => /^metrics:/.test(w)), []);
  assert.equal(r.stats.metrics.arenas.length, 1);
  assert.equal(r.stats.metrics.doors.length, 2);
});

test('path narrower than the floor is an ERROR, narrower than path_min a WARN', () => {
  const narrow = solve(lv(['#######', '#S...G#', '#######'], M));
  assert.ok(has(narrow.errors, /^metrics: path width 1 m at \d+,1 is below the floor 1.5/), narrow.errors.join('; '));
  const mid = solve(lv(['#######', '#S...G#', '#.....#', '#######'].map((s) => s.slice(0, 7)), { ...M, path_floor_m: 1.5, path_min_m: 2.5 }));
  assert.equal(mid.errors.filter((e) => /metrics:/.test(e)).length, 0, mid.errors.join('; '));
  assert.ok(has(mid.warnings, /^metrics: path width 2 m at .* is below 2.5/), mid.warnings.join('; '));
});

test('doors: too narrow is an ERROR, not narrower than corridor is a WARN', () => {
  const r = solve(lv(['########', '#S..D.G#', '########'], { ...M, door_min_m: 1.5, path_floor_m: 0.5, path_min_m: 0.5 }));
  assert.ok(has(r.errors, /^metrics: door at 4,1 is 1 m wide, below 1.5/), r.errors.join('; '));
  const w = solve(lv(['########', '#S..D.G#', '########'], { ...M, door_min_m: 1, path_floor_m: 0.5, path_min_m: 0.5 }));
  assert.ok(has(w.warnings, /^metrics: door at 4,1 .* not narrower than its corridor/), w.warnings.join('; '));
});

test('jumps: a safe gap is an edge, a long gap is an ERROR, a near-limit jump a WARN', () => {
  const base = { ...M, path_floor_m: 0.5, path_min_m: 0.5, jump_max_m: 3, jump_safety: 1 };
  const ok = solve(lv(['#########', '#S.._..G#', '#########'], base));
  assert.equal(ok.ok, true, ok.errors.join('; '));
  assert.equal(ok.criticalPath.length, 6); // 7 cells minus the skipped gap cell; the gap is skipped by one jump edge of cost 2
  assert.deepEqual(ok.stats.metrics.jumps, [{ length_m: 1, safe: true }]);
  const near = solve(lv(['##########', '#S.___.G##', '##########'], base));
  assert.ok(has(near.warnings, /^metrics: jump of 3 m .* within 10%/), near.warnings.join('; '));
  const bad = solve(lv(['##########', '#S.____.G#', '##########'], base));
  assert.equal(bad.ok, false);
  assert.ok(has(bad.errors, /^metrics: jump of 4 m .* exceeds the safe limit 3 m/), bad.errors.join('; '));
  assert.deepEqual(bad.stats.metrics.jumps, [{ length_m: 4, safe: false }]);
});

test('a jump works vertically and a detour avoids an unsafe gap', () => {
  const base = { ...M, path_floor_m: 0.5, path_min_m: 0.5, jump_max_m: 2, jump_safety: 1 };
  const v = solve(lv(['###', '#S#', '#_#', '#.#', '#G#', '###'], base, { sightlines: [{ from: [1, 1], to: [1, 4] }] }));
  assert.equal(v.ok, true, v.errors.join('; '));
  const d = solve(lv(['#######', '#S.....', '#_#####', '#_#####', '#_#####', '#G.....'].map((s) => s.padEnd(7, '#')), base, { sightlines: [{ from: [1, 1], to: [1, 5] }] }));
  assert.equal(d.ok, false); // gap of 3 > 2, no detour exists
});

test('arenas: small box, no cover, bad share, even spacing, single route', () => {
  const small = solve(lv(['#######', '#S.KKG#', '#######'], { ...M, arena_min_m: 5, path_floor_m: 0.5, path_min_m: 0.5 }));
  assert.ok(has(small.warnings, /arena at 3,1 is 2 x 1 m, below 5 m/), small.warnings.join('; '));
  assert.ok(has(small.errors, /^metrics: arena at 3,1 has no cover/), small.errors.join('; '));

  const lax = { ...M, path_floor_m: 0.5, path_min_m: 0.5, arena_min_m: 1 };
  const share = solve(lv(['##########', '#S.KKKKKG#', '#...cKKKK#', '##########'], { ...lax, cover_share: [0.2, 0.3] }));
  assert.ok(has(share.warnings, /cover share 0.1\d* is outside 0.2-0.3/), share.warnings.join('; '));

  const even = solve(lv(['#############', '#SKKKKKKKKKG#', '#.KcKcKcKKK.#', '#############'], { ...lax, cover_share: [0.1, 1] }, { sightlines: [{ from: [1, 1], to: [10, 1] }] }));
  assert.ok(has(even.warnings, /evenly spaced cover \(every 2 cells\)/), even.warnings.join('; '));
  const uneven = solve(lv(['#############', '#SKKKKKKKKKG#', '#.KcKKcKcKK.#', '#############'], { ...lax, cover_share: [0.1, 1] }, { sightlines: [{ from: [1, 1], to: [10, 1] }] }));
  assert.ok(!has(uneven.warnings, /evenly spaced/), uneven.warnings.join('; '));
});

test('flank routes: one door is a WARN, two doors are fine', () => {
  const lax = { ...M, path_floor_m: 0.5, path_min_m: 0.5, arena_min_m: 1, door_min_m: 1, cover_share: [0.01, 1] };
  const one = solve(lv(['#########', '#S.#KKcK#', '#..DKKKK#', '#..#KKKG#', '#########'], lax));
  assert.ok(has(one.warnings, /arena at 4,1 has 1 route from the start/), one.warnings.join('; '));
  const two = solve(lv(['#########', '#S.#KKcK#', '#..DKKKK#', '#..#KKKK#', '#..DKKKG#', '#########'], lax));
  assert.ok(!has(two.warnings, /route/), two.warnings.join('; '));
});

test('config sanity: non-positive values are ERRORs, a huge capsule is a WARN', () => {
  const bad = solve(lv(['#######', '#S...G#', '#######'], { path_min_m: -1, jump_safety: 'x' }));
  assert.ok(has(bad.errors, /metrics: path_min_m must be a positive number/));
  assert.ok(has(bad.errors, /metrics: jump_safety must be a positive number/));
  const nocell = solve({ grid: ['#######', '#S...G#', '#######'], sightlines: [{ from: [1, 1], to: [5, 1] }], metrics: {} });
  assert.ok(has(nocell.errors, /cell_m must be a positive number/));
  const cap = solve(lv(['#######', '#S...G#', '#######'], { ...M, capsule_m: 5 }));
  assert.ok(has(cap.warnings, /capsule_m 5 is more than twice cell_m 1/));
});

test('metricsCheck can be called directly on a solve result', () => {
  const level = lv(['#######', '#S...G#', '#######'], M);
  const r = solve(level);
  const m = metricsCheck(level, r);
  assert.ok(m.errors.every((e) => e.startsWith('metrics:')));
  assert.equal(m.stats.minPathWidth_m, 1);
});

test('sightlines: H and # block, c does not', () => {
  const g = parseGrid(['#######', '#S.c.G#', '#S.H.G#', '#######']);
  assert.equal(sightClear(g, [1, 1], [5, 1]).clear, true);
  assert.equal(sightClear(g, [1, 2], [5, 2]).clear, false);
  assert.equal(sightClear(g, [1, 1], [5, 3]).clear, false);
});

test('metric levels count the road band as on-route and leave arena cells out of the share', async () => {
  const { solve } = await import('../scripts/lib/level.mjs');
  const grid = ['##########', '#........#', '#S......G#', '#........#', '##########'];
  const plain = solve({ id: 'X', grid, beats: [], zones: [], sightlines: [] });
  const metric = solve({ id: 'X', grid, cell_m: 0.5, metrics: { path_min_m: 1.5 }, beats: [], zones: [], sightlines: [] });
  assert.ok(metric.stats.optionalShare < plain.stats.optionalShare, `${metric.stats.optionalShare} vs ${plain.stats.optionalShare}`);
});
