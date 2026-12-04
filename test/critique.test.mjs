import test from 'node:test';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CRITERIA, PLAY_CRITERIA, RUBRICS, validateEntry, summarise } from '../scripts/critique.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = join(tmpdir(), 'concept-forge-critique-tests');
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

test('realism rubric v2: N/A criteria per page type, same bar, new series supersedes v1', () => {
  const v2 = (asset, page_type, scores, at = '2026-12-04T00:00:00Z') => ({ asset, round: 1, by: 'critic', rubric: 'realism-v2', page_type, scores, at });
  const lvl = { ...rall(4), light_logic: null, form_rendering: null, depth_atmosphere: null, anatomy_proportion: null };
  assert.deepEqual(validateEntry(v2('level-L1', 'level', lvl)), []);
  assert.ok(validateEntry(v2('level-L1', 'level', rall(4))).some((e) => /does not apply/.test(e)), 'a score on an N/A criterion is refused');
  assert.ok(validateEntry(v2('level-L1', 'poster', lvl)).some((e) => /page_type/.test(e)));
  assert.ok(validateEntry(v2('sheet-a', 'cast-sheet', { ...rall(4), depth_atmosphere: null, light_logic: null })).some((e) => /light_logic/.test(e)), 'an applicable criterion cannot be null');
  // the mean and the minimum use only the criteria that apply
  const [s] = summarise([v2('sheet-a', 'cast-sheet', { ...rall(4), depth_atmosphere: null })]);
  assert.equal(s.pass, true);
  assert.equal(s.latest.min, 4);
  // light_logic is not applied on a level map, but value_structure still is
  assert.equal(summarise([v2('level-L1', 'level', { ...lvl, value_structure: 3 })])[0].pass, false);
  // a v1 series for the same asset is kept but superseded
  const v1 = { asset: 'sheet-a', round: 4, by: 'critic', rubric: 'realism', scores: rall(2), at: '2026-12-03T00:00:00Z' };
  const both = summarise([v1, v2('sheet-a', 'cast-sheet', { ...rall(4), depth_atmosphere: null })]);
  assert.equal(both.length, 2);
  assert.deepEqual(both.map((x) => [x.rubric, x.superseded]).sort(), [['realism', true], ['realism-v2', false]]);
});

const play = (n) => Object.fromEntries(PLAY_CRITERIA.map((k) => [k, n]));

test('play rubric: asset names, pass rule', () => {
  const ok = { asset: 'play-newcomer', round: 1, by: 'critic', rubric: 'play', scores: play(4) };
  assert.deepEqual(validateEntry(ok), []);
  assert.ok(validateEntry({ ...ok, asset: 'board' }).some((e) => /play-<persona>/.test(e)), 'play scores under a page name are refused');
  assert.ok(validateEntry({ ...ok, rubric: undefined, scores: all(4) }).some((e) => /--rubric play/.test(e)), 'a play asset needs the play rubric');
  assert.ok(validateEntry({ ...ok, scores: { ...play(4), silhouette: 4 } }).length, 'art criteria are unknown in play');
  assert.equal(RUBRICS.play.pass(play(4), PLAY_CRITERIA), true);
  assert.equal(RUBRICS.play.pass({ ...play(5), hook: 3 }, PLAY_CRITERIA), false, 'hook must be 4 or more');
  assert.equal(RUBRICS.play.pass({ ...play(5), loop_feel: 3 }, PLAY_CRITERIA), false, 'loop_feel must be 4 or more');
  assert.equal(RUBRICS.play.pass({ ...play(5), replay: 2 }, PLAY_CRITERIA), false, 'none under 3');
});

test('play entries never supersede a page art series', () => {
  const s = summarise([
    { asset: 'board', round: 1, by: 'critic', scores: all(4), at: '2026-12-01T00:00:00Z' },
    { asset: 'play-newcomer', round: 1, by: 'critic', rubric: 'play', scores: play(3), at: '2026-12-05T00:00:00Z' },
  ]);
  const board = s.find((x) => x.asset === 'board');
  assert.equal(board.superseded, false);
  assert.equal(board.pass, true);
  assert.equal(s.find((x) => x.asset === 'play-newcomer').pass, false);
});

test('CLI report keeps the page summary apart from play', () => {
  const dir = join(TMP, 'p');
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  assert.equal(cli('add', dir, '--asset', 'board', '--round', '1', '--by', 'critic', '--scores', JSON.stringify(all(4))).status, 0);
  assert.equal(cli('add', dir, '--asset', 'play-newcomer', '--round', '1', '--by', 'critic', '--rubric', 'play', '--scores', JSON.stringify(play(4))).status, 0);
  assert.notEqual(cli('add', dir, '--asset', 'board', '--round', '2', '--by', 'critic', '--rubric', 'play', '--scores', JSON.stringify(play(4))).status, 0);
  const out = cli('report', dir).stdout;
  assert.match(out, /SUMMARY: 1\/1 assets pass/);
  assert.match(out, /PLAY: 1\/1 player personas pass/);
});
