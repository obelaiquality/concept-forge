import test from 'node:test';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync, cpSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkPath } from '../scripts/check.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PILOT = join(ROOT, 'examples', 'mossy-rain-bell');
const TMP = join(tmpdir(), 'concept-forge-check-tests');
const pilot = () => JSON.parse(readFileSync(join(PILOT, 'concept.json'), 'utf8'));

// Write a mutated copy of the pilot as <TMP>/<name>/concept.json (folder name = id) and check it.
function run(name, mutate, scenes = {}) {
  const dir = join(TMP, name, 'mossy-rain-bell');
  rmSync(join(TMP, name), { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const c = pilot();
  mutate(c);
  writeFileSync(join(dir, 'concept.json'), JSON.stringify(c, null, 2));
  for (const [rel, body] of Object.entries(scenes)) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), JSON.stringify(body));
  }
  return checkPath(dir).concepts[0].findings;
}
const errors = (f) => f.filter((x) => x.level === 'ERROR').map((x) => x.msg);
const warns = (f) => f.filter((x) => x.level === 'WARN').map((x) => x.msg);
const expectError = (f, re) => assert.ok(errors(f).some((m) => re.test(m)), `expected ERROR ${re}; got ${JSON.stringify(errors(f))}`);

test('pilot passes with 0 errors', () => {
  const r = checkPath(PILOT);
  const errs = r.concepts[0].findings.filter((f) => f.level === 'ERROR');
  assert.deepEqual(errs, []);
});

test('examples directory is scanned and CLI exits 0 on the pilot', () => {
  const r = spawnSync('node', [join(ROOT, 'scripts/check.mjs'), join(ROOT, 'examples')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /SUMMARY: \d+ concept\(s\), 0 error/);
});

test('CLI --json is parseable and exit is 1 on error', () => {
  const dir = join(TMP, 'cli', 'mossy-rain-bell');
  rmSync(join(TMP, 'cli'), { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const c = pilot(); c.logline = 'word '.repeat(30);
  writeFileSync(join(dir, 'concept.json'), JSON.stringify(c));
  const r = spawnSync('node', [join(ROOT, 'scripts/check.mjs'), dir, '--json'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  const j = JSON.parse(r.stdout);
  assert.ok(j.errors >= 1);
});

const cases = [
  ['logline too long', (c) => { c.logline = 'word '.repeat(26); }, /logline has 26 words/],
  ['pillars count', (c) => { c.pillars = ['a', 'b']; }, /pillars must have exactly 3/],
  ['tone_words count', (c) => { c.tone_words = ['a']; }, /tone_words must have exactly 3/],
  ['palette too small', (c) => { c.palette = { paper: '#f6eedd', ink: '#3b2a25' }; }, /palette has 2 colours/],
  ['palette missing ink', (c) => { delete c.palette.ink; }, /missing required "ink"/],
  ['hero and threat share shape', (c) => { c.cast[2].shape = 'circle'; }, /share shape "circle"/],
  ['missing front view', (c) => { delete c.cast[0].views.front; }, /needs views\.front/],
  ['too few expressions', (c) => { c.cast[0].expressions = { neutral: 'a.png' }; }, /1 expressions/],
  ['bad role', (c) => { c.cast[1].role = 'boss'; }, /role "boss" invalid/],
  ['too few story props', (c) => { c.story_props = c.story_props.slice(0, 2); }, /2 story props/],
  ['too few beats', (c) => { c.beats = c.beats.slice(0, 5); }, /5 beats/],
  ['step goes backwards', (c) => { c.beats[2].step = 'ki'; c.beats[1].step = 'ten'; }, /goes backwards/],
  ['step not in structure', (c) => { c.beats[0].step = 'act1'; }, /not valid for kishotenketsu/],
  ['two adjacent 5s', (c) => { c.beats[3].intensity = 5; c.beats[4].intensity = 5; }, /both intensity 5/],
  ['no cooldown', (c) => { c.beats.at(-1).intensity = 5; for (const b of c.beats.slice(0, -1)) b.intensity = Math.min(b.intensity, 4); }, /not below the peak/],
  ['beat colour not in palette', (c) => { c.beats[0].color = 'hotpink'; }, /"hotpink" which is not a palette name/],
  ['intensity out of range', (c) => { c.beats[0].intensity = 6; }, /intensity 6/],
  ['too few panels', (c) => { c.storyboard.panels = c.storyboard.panels.slice(0, 5); }, /5 panels/],
  ['no CU', (c) => { for (const p of c.storyboard.panels) if (p.shot === 'CU') p.shot = 'MS'; }, /no CU/],
  ['no WS', (c) => { for (const p of c.storyboard.panels) if (p.shot === 'WS') p.shot = 'FS'; }, /no WS/],
  ['consecutive same shot and subject', (c) => { const p = c.storyboard.panels; p[1].shot = p[0].shot; p[1].subject_move = p[0].subject_move; }, /share shot/],
  ['caption too long', (c) => { c.storyboard.panels[0].caption = 'one two three four five six seven eight nine ten eleven twelve thirteen'; }, /caption has 13 words/],
  ['bad shot enum', (c) => { c.storyboard.panels[0].shot = 'XWS'; }, /shot "XWS" invalid/],
  ['bad camera_move enum', (c) => { c.storyboard.panels[0].camera_move = 'spin'; }, /camera_move "spin" invalid/],
  ['level missing S', (c) => { c.levels[0].grid = c.levels[0].grid.map((r) => r.replace('S', '.')); }, /exactly one S, found 0/],
  ['level two G', (c) => { const g = c.levels[0].grid; const y = g.findIndex((r) => r.includes('.')); g[y] = g[y].replace('.', 'G'); }, /exactly one G, found 2/],
  ['level ragged row', (c) => { c.levels[0].grid[3] += '.'; }, /row 3 has 25 cells/],
  ['level unknown char', (c) => { c.levels[0].grid = c.levels[0].grid.map((r) => r.replace('T', 'x')); }, /unknown cell "x"/],
  ['level lock with no key', (c) => { c.levels[0].grid = c.levels[0].grid.map((r) => r.replace('2', '.')); }, /lock B has no key 2/],
  ['zone step wrong for structure', (c) => { c.levels[0].zones[0].step = 'act1'; }, /not a kishotenketsu step/],
];
for (const [name, mutate, re] of cases) {
  test(`mutation: ${name} -> ERROR`, () => {
    const slug = name.replace(/[^a-z0-9]+/gi, '-');
    expectError(run(slug, mutate), re);
  });
}

test('id must equal folder name', () => {
  expectError(run('idmismatch', (c) => { c.id = 'other-name'; }), /does not equal folder name/);
});

test('scene scan: off-palette hex warns, palette and white and alpha forms do not', () => {
  const scene = { canvas: {}, steps: [
    { tool: 'stroke', color: '#7bbf5a' }, { tool: 'stroke', color: '#FFFFFF' },
    { tool: 'stroke', color: '#7bbf5a80' }, { tool: 'stroke', color: '#123456' },
  ] };
  const f = run('scenes', () => {}, { 'characters/mossy/a.scene.json': scene });
  const w = warns(f).filter((m) => /off-palette/.test(m));
  assert.equal(w.length, 1);
  assert.match(w[0], /#123456/);
  assert.doesNotMatch(w[0], /#7bbf5a|#ffffff/i);
});

test('scene scan skips gen/ and does not escalate to error', () => {
  const scene = { steps: [{ tool: 'stroke', color: '#123456' }] };
  const f = run('scenes-gen', () => {}, { 'gen/sheet.scene.json': scene });
  assert.equal(warns(f).filter((m) => /off-palette/.test(m)).length, 0);
  assert.deepEqual(errors(f), []);
});

test('style must be cartoon or realism', () => {
  expectError(run('style-bad', (c) => { c.style = 'anime'; }), /style "anime"/);
  assert.equal(errors(run('style-ok', (c) => { c.style = 'realism'; })).filter((m) => /style/.test(m)).length, 0);
});

test('set focal and depth_bands must be fractions inside the image', () => {
  expectError(run('focal-out', (c) => { c.sets[0].focal = { x: 0.9, y: 0.1, w: 0.3, h: 0.2 }; }), /focal must be/);
  expectError(run('bands-bad', (c) => { c.sets[0].depth_bands = { far: [0.5, 0.2], near: [0.7, 1] }; }), /depth_bands must be/);
  const ok = run('focal-ok', (c) => { c.sets[0].focal = { x: 0.5, y: 0.1, w: 0.3, h: 0.4 }; c.sets[0].depth_bands = { far: [0.2, 0.4], near: [0.75, 1] }; });
  assert.equal(errors(ok).filter((m) => /focal|depth_bands/.test(m)).length, 0);
});

test('a realism set without focal and depth_bands is an error', () => {
  const f = run('realism-nofocal', (c) => { c.style = 'realism'; for (const s of c.sets) { delete s.focal; delete s.depth_bands; } });
  expectError(f, /needs a focal window/);
  expectError(f, /needs depth_bands/);
});

test('realism cast: three views, height_m and callouts replace expressions', () => {
  const f = run('realism-cast', (c) => { c.style = 'realism'; for (const s of c.sets) { s.focal = { x: 0.5, y: 0.3, w: 0.2, h: 0.3 }; s.depth_bands = { far: [0.3, 0.5], near: [0.75, 1] }; } c.cast[0].callouts = [{ part: 'cap', material: 'moss', finish: 'shiny' }]; });
  expectError(f, /needs height_m/);
  expectError(f, /has 1 callouts/);
  expectError(f, /callout 1 needs part, material and finish/);
  assert.ok(!errors(f).some((m) => /expressions/.test(m)));
});
