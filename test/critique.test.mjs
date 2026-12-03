import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CRITERIA, validateEntry, summarise } from '../scripts/critique.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = '/private/tmp/claude-501/s/638936883555/scratchpad/critique-tests';
const all = (n) => Object.fromEntries(CRITERIA.map((k) => [k, n]));
const cli = (...a) => spawnSync('node', [join(ROOT, 'scripts/critique.mjs'), ...a], { encoding: 'utf8' });

test('validateEntry catches bad keys, range, by', () => {
  const ok = { asset: 'mossy', round: 1, by: 'author', scores: all(4) };
  assert.deepEqual(validateEntry(ok), []);
  assert.ok(validateEntry({ ...ok, scores: { ...all(4), silhouette: 6 } }).length);
  assert.ok(validateEntry({ ...ok, scores: { ...all(4), bogus: 3 } }).length);
  assert.ok(validateEntry({ ...ok, by: 'robot' }).length);
  const { story, ...rest } = all(4);
  assert.ok(validateEntry({ ...ok, scores: rest }).some((e) => /story/.test(e)));
});

test('summarise: pass rule and improvement', () => {
  const s = summarise([
    { asset: 'a', round: 1, by: 'author', scores: all(3) },
    { asset: 'a', round: 2, by: 'critic', scores: all(4) },
    { asset: 'b', round: 1, by: 'author', scores: { ...all(5), line: 2 } },
  ]);
  const a = s.find((x) => x.asset === 'a'), b = s.find((x) => x.asset === 'b');
  assert.equal(a.pass, true);
  assert.equal(a.improvement, 1);
  assert.equal(b.pass, false); // mean 4.7 but one criterion < 3
  assert.equal(b.improvement, null);
});

test('CLI add and report round trip', () => {
  const dir = join(TMP, 'c');
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const r1 = cli('add', dir, '--asset', 'mossy', '--round', '1', '--scores', JSON.stringify(all(3)), '--notes', 'first', '--by', 'author');
  assert.equal(r1.status, 0, r1.stderr);
  const bad = cli('add', dir, '--asset', 'mossy', '--round', '2', '--scores', JSON.stringify({ ...all(4), line: 9 }), '--by', 'critic');
  assert.equal(bad.status, 1);
  const r2 = cli('add', dir, '--asset', 'mossy', '--round', '2', '--scores', JSON.stringify(all(4)), '--by', 'critic');
  assert.equal(r2.status, 0);
  assert.equal(readFileSync(join(dir, 'critique.jsonl'), 'utf8').trim().split('\n').length, 2);
  const rep = cli('report', dir);
  assert.match(rep.stdout, /mossy\s+PASS/);
  assert.match(rep.stdout, /\+1\.00/);
});

import { REALISM_CRITERIA } from '../scripts/critique.mjs';
const rall = (n) => Object.fromEntries(REALISM_CRITERIA.map((k) => [k, n]));

test('realism rubric: own criteria and stricter pass rule', () => {
  const base = { asset: 'keyart-a', round: 1, by: 'critic', rubric: 'realism' };
  assert.deepEqual(validateEntry({ ...base, scores: rall(4) }), []);
  assert.ok(validateEntry({ ...base, scores: all(4) }).length, 'cartoon keys rejected under realism');
  assert.ok(validateEntry({ ...base, rubric: 'oil', scores: rall(4) }).some((e) => /rubric/.test(e)));
  const pass = (scores) => summarise([{ ...base, scores }])[0].pass;
  assert.equal(pass(rall(4)), true);
  assert.equal(pass({ ...rall(5), light_logic: 3 }), false, 'light_logic must be 4+');
  assert.equal(pass({ ...rall(5), edge_control: 3, scale_metrics: 3, form_rendering: 3 }), false, 'three criteria at 3');
  assert.equal(pass({ ...rall(5), edge_control: 3, scale_metrics: 3 }), true);
});
