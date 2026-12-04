import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, corners } from '../scripts/lib/level.mjs';

const lv = (grid, extra = {}) => ({ grid, sightlines: [{ from: [1, 1], to: [grid[0].length - 2, 1] }], zones: [], ...extra });
const has = (arr, re) => arr.some((s) => re.test(s));

test('minimal valid level solves', () => {
  const r = solve(lv(['#######', '#S...G#', '#######']));
  assert.equal(r.ok, true, r.errors.join('; '));
  assert.equal(r.criticalPath.length, 5);
  assert.equal(r.criticalPath[0].join(), '1,1');
  assert.equal(r.criticalPath.at(-1).join(), '5,1');
});

test('missing S is an error', () => {
  const r = solve(lv(['#######', '#....G#', '#######']));
  assert.equal(r.ok, false);
  assert.ok(has(r.errors, /exactly one S, found 0/));
});

test('two G is an error', () => {
  const r = solve(lv(['#######', '#S.G.G#', '#######']));
  assert.equal(r.ok, false);
  assert.ok(has(r.errors, /exactly one G, found 2/));
});

test('unreachable G is an error', () => {
  const r = solve(lv(['########', '#S.#.G.#', '########'].map((s) => s.padEnd(8, '#').slice(0, 8))));
  assert.equal(r.ok, false);
  assert.ok(has(r.errors, /G is not reachable/));
});

test('key behind its own lock is an error', () => {
  const r = solve(lv(['#########', '#S.A.1.G#', '#########']));
  assert.equal(r.ok, false);
  assert.ok(has(r.errors, /key 1 .* not reachable without its own lock A/));
});

test('lock with no key is an error', () => {
  const r = solve(lv(['#######', '#S.A.G#', '#######']));
  assert.equal(r.ok, false);
  assert.ok(has(r.errors, /lock A has no key 1/));
});

test('key before lock opens the goal', () => {
  const r = solve(lv(['#########', '#S.1.A.G#', '#########']));
  assert.equal(r.ok, true, r.errors.join('; '));
  assert.ok(r.criticalPath.some(([x, y]) => x === 5 && y === 1));
});

test('too many hazards on the critical path is an error', () => {
  const r = solve(lv(['###########', '#S.^^^^.G.#', '###########']));
  assert.equal(r.ok, false);
  assert.ok(has(r.errors, /critical path crosses 4 hazard\/enemy cells/));
});

test('a detour around hazards keeps the path safe', () => {
  const r = solve(lv(['#########', '#S^^^^.G#', '#.......#', '#########']));
  assert.equal(r.ok, true, r.errors.join('; '));
});

test('ragged rows are an error', () => {
  const r = solve(lv(['#######', '#S...G#', '######']));
  assert.equal(r.ok, false);
  assert.ok(has(r.errors, /row 2 has 6 cells, expected 7/));
});

test('unknown char is an error', () => {
  const r = solve(lv(['#######', '#S.x.G#', '#######']));
  assert.equal(r.ok, false);
  assert.ok(has(r.errors, /unknown cell "x" at 3,1/));
});

test('lock off the critical path gives the skipped-lock warning', () => {
  const r = solve(lv(['#######', '#S..G.#', '#.###.#', '#1.A.*#', '#######']));
  assert.ok(has(r.warnings, /lock A is not on the critical path/), r.warnings.join('; '));
});

test('unreachable reward is an error', () => {
  const r = solve(lv(['########', '#S..G#*#', '########']));
  assert.equal(r.ok, false);
  assert.ok(has(r.errors, /reward at 6,1 is not reachable/));
});

test('zone outside the grid is an error', () => {
  const r = solve(lv(['#######', '#S...G#', '#######'], { zones: [{ step: 'ki', label: 'Z', x: 5, y: 0, w: 5, h: 2 }] }));
  assert.ok(has(r.errors, /zone "Z" is outside the grid/));
});

test('sightline not ending near L or G is an error; none is a warning', () => {
  const g = ['#########', '#S.....G#', '#########'];
  assert.ok(has(solve({ grid: g, sightlines: [{ from: [1, 1], to: [3, 1] }] }).errors, /no sightline ends/));
  const r = solve({ grid: g });
  assert.ok(has(r.warnings, /no sightlines/));
});

test('key that opens nothing warns', () => {
  const r = solve(lv(['#######', '#S1..G#', '#######']));
  assert.ok(has(r.warnings, /key 1 opens nothing/));
});

test('corners collapses straight runs', () => {
  assert.deepEqual(corners([[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]]), [[0, 0], [2, 0], [2, 2]]);
  assert.deepEqual(corners([[0, 0], [1, 0]]), [[0, 0], [1, 0]]);
});

test('a critical path with no risk gives the no-decision warning', () => {
  const safe = solve(lv(['#######', '#S...G#', '#######']));
  assert.ok(has(safe.warnings, /critical path crosses no hazard or enemy cell/), safe.warnings.join('; '));
  // short risky route (1 hazard) beside a safe detour more than 5 cells longer: the path takes the risk
  const fork = solve(lv(['###########', '#S...^...G#', '#.#######.#', '#.#######.#', '#.........#', '###########']));
  assert.equal(fork.ok, true, fork.errors.join('; '));
  assert.ok(!has(fork.warnings, /crosses no hazard/), fork.warnings.join('; '));
});
