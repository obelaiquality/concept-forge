#!/usr/bin/env node
// Critique log: rubric scores per asset per round, stored as JSON lines in <conceptDir>/critique.jsonl.
// Rubric: research/02-cartoon-concept-art.md section 5 (ship at mean >= 4.0 and no criterion < 3).
//
//   node scripts/critique.mjs add <conceptDir> --asset <id> --round <n> --scores '{"silhouette":4,...}' --notes "..." --by author|critic [--rubric cartoon|realism]
//   (the rubric defaults to the concept's "style"; realism entries carry "rubric": "realism")
//   node scripts/critique.mjs add <conceptDir> --asset play-<persona> --round <n> --rubric play --by critic --scores '{"hook":3,...}' --notes "quit: ...; more: ..."
//   (play entries score the whole pack as a player would; see references/critique-rubric-play.md)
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
// Rubric v2 (realism): the same 12 criteria and the same bar, but a criterion that does not apply to a page type is
// scored null and left out of the mean. v1 scored every criterion on every page, and the blind critic marked down
// orthographic turnarounds for "no plane falloff" and level maps for "no cast shadows"; fixers then painted
// dimension lines and material legends into key art to lift production_usability. See critique-rubric-realism.md.
export const PAGE_TYPES = {
  'cast-sheet': ['depth_atmosphere'],
  'set-sheet': [],
  board: [],
  beats: ['form_rendering', 'material_fidelity', 'edge_control', 'anatomy_proportion'],
  level: ['light_logic', 'form_rendering', 'depth_atmosphere', 'anatomy_proportion'],
};
export const pageTypeOf = (asset) => (/^sheet-/.test(asset) ? 'cast-sheet' : /^setsheet-/.test(asset) ? 'set-sheet' : /^board/.test(asset) ? 'board' : /^beats/.test(asset) ? 'beats' : /^level-/.test(asset) ? 'level' : null);
export const applicable = (pageType) => REALISM_CRITERIA.filter((c) => !(PAGE_TYPES[pageType] || []).includes(c));
RUBRICS['realism-v2'] = {
  criteria: REALISM_CRITERIA,
  rule: 'over the criteria that apply to the page type: mean >= 4.0, none < 3, at most two at 3, light_logic and value_structure >= 4 where they apply',
  pass: (s, k) => { const a = k.filter((c) => s[c] !== null && s[c] !== undefined); return meanOf(s, a) >= PASS_MEAN && Math.min(...a.map((c) => s[c])) >= PASS_MIN && a.filter((c) => s[c] === 3).length <= 2 && (!a.includes('light_logic') || s.light_logic >= 4) && (!a.includes('value_structure') || s.value_structure >= 4); },
};
// Play rubric: the whole pack from a player's point of view (would this be fun?), not one page.
// It is logged per persona under its own asset name (play-<persona>), never under a page name, so it
// cannot supersede a page's art series. Written out in .claude/skills/concept-forge/references/critique-rubric-play.md.
export const PLAY_CRITERIA = ['hook', 'loop_feel', 'choices', 'challenge', 'surprise', 'stakes', 'progress', 'replay'];
export const isPlayAsset = (asset) => /^play-[a-z0-9-]+$/.test(asset || '');
RUBRICS.play = {
  criteria: PLAY_CRITERIA,
  rule: 'mean >= 4.0, no criterion < 3, hook and loop_feel >= 4',
  pass: (s, k) => meanOf(s, k) >= PASS_MEAN && Math.min(...k.map((c) => s[c])) >= PASS_MIN && s.hook >= 4 && s.loop_feel >= 4,
};
const meanOf = (s, k) => k.reduce((a, c) => a + s[c], 0) / k.length;
const rubricOf = (e) => RUBRICS[e.rubric || 'cartoon'];

export function validateEntry(e) {
  const errs = [];
  if (!e.asset || typeof e.asset !== 'string') errs.push('asset is required');
  if (!Number.isInteger(e.round) || e.round < 1) errs.push('round must be an integer >= 1');
  if (!['author', 'critic'].includes(e.by)) errs.push('by must be author or critic');
  if (e.rubric !== undefined && !RUBRICS[e.rubric]) errs.push(`rubric must be one of ${Object.keys(RUBRICS).join(', ')}`);
  if (e.rubric === 'play' && !isPlayAsset(e.asset)) errs.push('a play entry must use the asset name play-<persona>, never a page name');
  if (e.rubric !== 'play' && isPlayAsset(e.asset)) errs.push('a play-<persona> asset must use --rubric play');
  const K = (RUBRICS[e.rubric || 'cartoon'] || RUBRICS.cartoon).criteria;
  const s = e.scores;
  if (!s || typeof s !== 'object' || Array.isArray(s)) errs.push('scores must be an object');
  else {
    for (const k of Object.keys(s)) if (!K.includes(k)) errs.push(`unknown criterion "${k}"`);
    const na = e.rubric === 'realism-v2' ? (PAGE_TYPES[e.page_type] ? REALISM_CRITERIA.filter((c) => !applicable(e.page_type).includes(c)) : null) : [];
    if (na === null) errs.push(`page_type must be one of ${Object.keys(PAGE_TYPES).join(', ')}`);
    for (const k of K) {
      if ((na || []).includes(k)) { if (s[k] !== null && s[k] !== undefined) errs.push(`${k} does not apply to a ${e.page_type} page: score it null`); continue; }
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

const vals = (s) => Object.values(s).filter((v) => v !== null && v !== undefined);
const mean = (s) => { const v = vals(s); return v.reduce((a, c) => a + c, 0) / v.length; };

export function summarise(entries) {
  const byAsset = new Map();
  // one series per asset and rubric: a new rubric version starts its own rounds and supersedes the older series
  for (const e of entries) {
    const key = `${e.asset}\u0000${e.rubric || 'cartoon'}`;
    if (!byAsset.has(key)) byAsset.set(key, new Map());
    byAsset.get(key).set(e.round, e); // later lines replace earlier ones for the same round
  }
  const lastAt = new Map();
  for (const [key, rounds] of byAsset) { const a = key.split('\u0000')[0], t = Math.max(...[...rounds.values()].map((e) => Date.parse(e.at || 0) || 0)); if (!lastAt.has(a) || t > lastAt.get(a).t) lastAt.set(a, { t, key }); }
  const out = [];
  for (const [key, rounds] of [...byAsset].sort((a, b) => a[0].localeCompare(b[0]))) {
    const asset = key.split('\u0000')[0];
    const rs = [...rounds.keys()].sort((a, b) => a - b);
    const rows = rs.map((r) => { const e = rounds.get(r); return { round: r, mean: Number(mean(e.scores).toFixed(2)), min: Math.min(...vals(e.scores)), by: e.by, rubric: e.rubric || 'cartoon' }; });
    const last = rows[rows.length - 1], first = rows[0], le = rounds.get(last.round);
    const R = rubricOf(le);
    const lastBy = (who) => [...rows].reverse().find((r) => r.by === who);
    const au = lastBy('author'), cr = lastBy('critic');
    out.push({ asset, superseded: lastAt.get(asset).key !== key, page_type: le.page_type || null, gap: au && cr ? Number((au.mean - cr.mean).toFixed(2)) : null, rounds: rows, latest: last, rubric: last.rubric, pass: R.pass(le.scores, R.criteria), improvement: rows.length > 1 ? Number((last.mean - first.mean).toFixed(2)) : null, notes: rounds.get(last.round).notes || '' });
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
    console.error('usage: critique.mjs add <conceptDir> --asset <id> --round <n> --scores <json> --notes <text> --by author|critic [--rubric cartoon|realism|play] [--page-type cast-sheet|set-sheet|board|beats|level]\n       critique.mjs report <conceptDir>');
    process.exit(2);
  }
  const dir = resolve(dirArg);
  if (cmd === 'add') {
    let scores;
    try { scores = JSON.parse(opt.scores ?? ''); } catch { console.error('--scores must be valid JSON'); process.exit(1); }
    let rubric = opt.rubric;
    if (!rubric && existsSync(join(dir, 'concept.json'))) { try { rubric = JSON.parse(readFileSync(join(dir, 'concept.json'), 'utf8')).style; } catch { /* check.mjs reports bad JSON */ } }
    if (rubric === 'realism' && opt['rubric-version'] !== '1') rubric = 'realism-v2'; // v2 is the default for new realism entries
    const page_type = rubric === 'realism-v2' ? (opt['page-type'] || pageTypeOf(opt.asset || '')) : undefined;
    const entry = { asset: opt.asset, round: Number(opt.round), by: opt.by, ...(rubric && rubric !== 'cartoon' ? { rubric } : {}), ...(page_type ? { page_type } : {}), scores, notes: opt.notes || '', at: new Date().toISOString() };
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
    console.log(`\n${a.asset}${a.rubric !== 'cartoon' ? ` [${a.rubric}${a.page_type ? `, ${a.page_type}` : ''}]` : ''}  ${a.superseded ? 'SUPERSEDED' : a.pass ? 'PASS' : 'FAIL'}  (latest mean ${a.latest.mean.toFixed(2)}, lowest criterion ${a.latest.min})`);
    for (const r of a.rounds) console.log(`  round ${r.round}: mean ${r.mean.toFixed(2)}  min ${r.min}  (${r.by})`);
    if (a.improvement !== null) console.log(`  improvement round ${a.rounds[0].round} -> ${a.latest.round}: ${a.improvement >= 0 ? '+' : ''}${a.improvement.toFixed(2)}`);
    if (a.notes) console.log(`  notes: ${a.notes}`);
    if (a.gap !== null) console.log(`  author vs critic (latest of each): ${a.gap >= 0 ? '+' : ''}${a.gap.toFixed(2)}${Math.abs(a.gap) >= 0.3 ? '  <- the author score is not evidence; trust the critic' : ''}`);
  }
  const cur = sum.filter((a) => !a.superseded && a.rubric !== 'play');
  const p = cur.filter((a) => a.pass).length;
  const rules = [...new Set(cur.map((a) => a.rubric))].map((r) => `${r}: ${RUBRICS[r].rule}`).join('; ');
  if (cur.length) console.log(`\nSUMMARY: ${p}/${cur.length} assets pass (${rules})`);
  const play = sum.filter((a) => a.rubric === 'play');
  if (play.length) console.log(`PLAY: ${play.filter((a) => a.pass).length}/${play.length} player personas pass (play: ${RUBRICS.play.rule})`);
  const old = sum.filter((a) => a.superseded);
  if (old.length) console.log(`older rubric series kept for the record: ${old.length} (${old.filter((a) => a.pass).length} passed then)`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
