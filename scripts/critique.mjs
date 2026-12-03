#!/usr/bin/env node
// Critique log: rubric scores per asset per round, stored as JSON lines in <conceptDir>/critique.jsonl.
// Rubric: research/02-cartoon-concept-art.md section 5 (ship at mean >= 4.0 and no criterion < 3).
//
//   node scripts/critique.mjs add <conceptDir> --asset <id> --round <n> --scores '{"silhouette":4,...}' --notes "..." --by author|critic [--rubric cartoon|realism]
//   (the rubric defaults to the concept's "style"; realism entries carry "rubric": "realism")
//   node scripts/critique.mjs report <conceptDir>
import { readFileSync, appendFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CRITERIA = ['silhouette', 'shape_language', 'proportion', 'line', 'palette', 'value', 'cel_shading', 'layout', 'usability', 'story'];
export const PASS_MEAN = 4.0, PASS_MIN = 3;
// Realism rubric: research/07-realism-concept-practice.md section 6.1, written out in
// .claude/skills/concept-forge/references/critique-rubric-realism.md.
export const REALISM_CRITERIA = ['silhouette_read', 'value_structure', 'focal_hierarchy', 'light_logic', 'form_rendering', 'material_fidelity', 'edge_control', 'depth_atmosphere', 'colour_temperature', 'anatomy_proportion', 'scale_metrics', 'production_usability'];
export const RUBRICS = {
  cartoon: { criteria: CRITERIA, rule: `mean >= ${PASS_MEAN}, no criterion < ${PASS_MIN}`, pass: (s, k) => meanOf(s, k) >= PASS_MEAN && Math.min(...k.map((c) => s[c])) >= PASS_MIN },
  realism: {
    criteria: REALISM_CRITERIA,
    rule: 'mean >= 4.0, no criterion < 3, at most two at 3, light_logic and value_structure >= 4',
    pass: (s, k) => meanOf(s, k) >= PASS_MEAN && Math.min(...k.map((c) => s[c])) >= PASS_MIN && k.filter((c) => s[c] === 3).length <= 2 && s.light_logic >= 4 && s.value_structure >= 4,
  },
};
const meanOf = (s, k) => k.reduce((a, c) => a + s[c], 0) / k.length;
const rubricOf = (e) => RUBRICS[e.rubric || 'cartoon'];

export function validateEntry(e) {
  const errs = [];
  if (!e.asset || typeof e.asset !== 'string') errs.push('asset is required');
  if (!Number.isInteger(e.round) || e.round < 1) errs.push('round must be an integer >= 1');
  if (!['author', 'critic'].includes(e.by)) errs.push('by must be author or critic');
  if (e.rubric !== undefined && !RUBRICS[e.rubric]) errs.push(`rubric must be one of ${Object.keys(RUBRICS).join(', ')}`);
  const K = (RUBRICS[e.rubric || 'cartoon'] || RUBRICS.cartoon).criteria;
  const s = e.scores;
  if (!s || typeof s !== 'object' || Array.isArray(s)) errs.push('scores must be an object');
  else {
    for (const k of Object.keys(s)) if (!K.includes(k)) errs.push(`unknown criterion "${k}"`);
    for (const k of K) {
      if (!(k in s)) errs.push(`missing criterion "${k}"`);
      else if (!Number.isInteger(s[k]) || s[k] < 1 || s[k] > 5) errs.push(`${k} must be an integer 1 to 5 (got ${s[k]})`);
    }
  }
  return errs;
}

export function readLog(dir) {
  const f = join(dir, 'critique.jsonl');
  if (!existsSync(f)) return [];
  return readFileSync(f, 'utf8').split('\n').filter((l) => l.trim()).map((l, i) => {
    try { return JSON.parse(l); } catch { throw new Error(`critique.jsonl line ${i + 1} is not valid JSON`); }
  });
}

const mean = (s) => { const k = Object.keys(s); return k.reduce((a, c) => a + s[c], 0) / k.length; };

export function summarise(entries) {
  const byAsset = new Map();
  for (const e of entries) {
    if (!byAsset.has(e.asset)) byAsset.set(e.asset, new Map());
    byAsset.get(e.asset).set(e.round, e); // later lines replace earlier ones for the same round
  }
  const out = [];
  for (const [asset, rounds] of [...byAsset].sort((a, b) => a[0].localeCompare(b[0]))) {
    const rs = [...rounds.keys()].sort((a, b) => a - b);
    const rows = rs.map((r) => { const e = rounds.get(r); return { round: r, mean: Number(mean(e.scores).toFixed(2)), min: Math.min(...Object.values(e.scores)), by: e.by, rubric: e.rubric || 'cartoon' }; });
    const last = rows[rows.length - 1], first = rows[0], le = rounds.get(last.round);
    const R = rubricOf(le);
    const lastBy = (who) => [...rows].reverse().find((r) => r.by === who);
    const au = lastBy('author'), cr = lastBy('critic');
    out.push({ asset, gap: au && cr ? Number((au.mean - cr.mean).toFixed(2)) : null, rounds: rows, latest: last, rubric: last.rubric, pass: R.pass(le.scores, R.criteria), improvement: rows.length > 1 ? Number((last.mean - first.mean).toFixed(2)) : null, notes: rounds.get(last.round).notes || '' });
  }
  return out;
}

function parseArgs(argv) {
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i]; else pos.push(argv[i]);
  }
  return { pos, opt };
}

function main() {
  const { pos, opt } = parseArgs(process.argv.slice(2));
  const [cmd, dirArg] = pos;
  if (!['add', 'report'].includes(cmd) || !dirArg) {
    console.error('usage: critique.mjs add <conceptDir> --asset <id> --round <n> --scores <json> --notes <text> --by author|critic\n       critique.mjs report <conceptDir>');
    process.exit(2);
  }
  const dir = resolve(dirArg);
  if (cmd === 'add') {
    let scores;
    try { scores = JSON.parse(opt.scores ?? ''); } catch { console.error('--scores must be valid JSON'); process.exit(1); }
    let rubric = opt.rubric;
    if (!rubric && existsSync(join(dir, 'concept.json'))) { try { rubric = JSON.parse(readFileSync(join(dir, 'concept.json'), 'utf8')).style; } catch { /* check.mjs reports bad JSON */ } }
    const entry = { asset: opt.asset, round: Number(opt.round), by: opt.by, ...(rubric && rubric !== 'cartoon' ? { rubric } : {}), scores, notes: opt.notes || '', at: new Date().toISOString() };
    const errs = validateEntry(entry);
    if (errs.length) { for (const e of errs) console.error(`ERROR ${e}`); process.exit(1); }
    if (!existsSync(dir)) { console.error(`ERROR no such directory ${dir}`); process.exit(1); }
    appendFileSync(join(dir, 'critique.jsonl'), JSON.stringify(entry) + '\n');
    console.log(`logged ${entry.asset} round ${entry.round} by ${entry.by}: mean ${mean(scores).toFixed(2)}`);
    return;
  }
  const sum = summarise(readLog(dir));
  if (!sum.length) { console.log('no critique entries'); return; }
  for (const a of sum) {
    console.log(`\n${a.asset}  ${a.pass ? 'PASS' : 'FAIL'}  (latest mean ${a.latest.mean.toFixed(2)}, lowest criterion ${a.latest.min})`);
    for (const r of a.rounds) console.log(`  round ${r.round}: mean ${r.mean.toFixed(2)}  min ${r.min}  (${r.by})`);
    if (a.improvement !== null) console.log(`  improvement round ${a.rounds[0].round} -> ${a.latest.round}: ${a.improvement >= 0 ? '+' : ''}${a.improvement.toFixed(2)}`);
    if (a.notes) console.log(`  notes: ${a.notes}`);
    if (a.gap !== null) console.log(`  author vs critic (latest of each): ${a.gap >= 0 ? '+' : ''}${a.gap.toFixed(2)}${Math.abs(a.gap) >= 0.3 ? '  <- the author score is not evidence; trust the critic' : ''}`);
  }
  const p = sum.filter((a) => a.pass).length;
  const rules = [...new Set(sum.map((a) => a.rubric))].map((r) => `${r}: ${RUBRICS[r].rule}`).join('; ');
  console.log(`\nSUMMARY: ${p}/${sum.length} assets pass (${rules})`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
