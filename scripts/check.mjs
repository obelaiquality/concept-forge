#!/usr/bin/env node
// concept-forge lint: checks every concept.json against docs/CONCEPT-SPEC.md,
// solves every level, and scans hand-drawn *.scene.json for off-palette hex colours.
//
// Usage: node scripts/check.mjs <conceptDir|examplesDir> [--json]
// Exit code 1 when any ERROR is found.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, join, basename, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solve } from './lib/level.mjs';

const STEPS = {
  kishotenketsu: ['ki', 'sho', 'ten', 'ketsu'],
  story_circle: ['you', 'need', 'go', 'search', 'find', 'take', 'return', 'change'],
  three_act: ['act1', 'act2', 'act3'],
};
const SHAPES = ['circle', 'square', 'triangle'];
const ROLES = ['hero', 'foil', 'threat', 'support'];
const SHOTS = ['WS', 'FS', 'MS', 'CU', 'ECU', 'OTS', 'POV'];
const MOVES = ['none', 'pan_left', 'pan_right', 'tilt_up', 'tilt_down', 'zoom_in', 'zoom_out', 'dolly_in', 'truck_left', 'truck_right'];
const HEX = /^#[0-9a-fA-F]{6}$/;
const words = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean).length;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export function checkConcept(c, folderName) {
  c = { ...c };
  const out = []; // { level: 'ERROR'|'WARN'|'INFO', group, msg }
  const E = (group, msg) => out.push({ level: 'ERROR', group, msg });
  const W = (group, msg) => out.push({ level: 'WARN', group, msg });
  const I = (group, msg) => out.push({ level: 'INFO', group, msg });

  // scope: a narrow request (only a character, only a level) fills only the sections it needs.
  const SECTIONS = ['story', 'cast', 'sets', 'storyboard', 'levels'];
  const scope = Array.isArray(c.scope) ? c.scope : SECTIONS;
  for (const x of scope) if (!SECTIONS.includes(x)) E('top', `scope "${x}" must be one of ${SECTIONS.join(', ')}`);
  const has = (sec) => scope.includes(sec);
  if (!has('story')) c = { structure: 'kishotenketsu', ...c };

  // top level
  if (typeof c.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id)) E('top', `id "${c.id}" is not kebab-case`);
  else if (folderName && c.id !== folderName) E('top', `id "${c.id}" does not equal folder name "${folderName}"`);
  if (!c.title) E('top', 'missing title');
  const n = words(c.logline);
  if (has('story')) {
    if (!c.logline) E('top', 'missing logline');
    else if (n > 25) E('top', `logline has ${n} words (max 25)`);
    if (!Array.isArray(c.tone_words) || c.tone_words.length !== 3) E('top', 'tone_words must have exactly 3 entries');
    if (!Array.isArray(c.pillars) || c.pillars.length !== 3) E('top', 'pillars must have exactly 3 entries');
    if (!c.core_loop || !/->/.test(c.core_loop)) E('top', 'core_loop must look like "verb -> reward -> upgrade"');
  }
  const steps = STEPS[c.structure];
  if (!steps) E('top', `structure "${c.structure}" must be one of ${Object.keys(STEPS).join(', ')}`);
  if (!['top-left', 'top-right'].includes(c.light)) E('top', `light "${c.light}" must be top-left or top-right`);
  if (c.style !== undefined && !['cartoon', 'realism'].includes(c.style)) E('top', `style "${c.style}" must be cartoon or realism`);

  // palette
  const pal = c.palette && typeof c.palette === 'object' ? c.palette : {};
  const pnames = Object.keys(pal);
  if (pnames.length < 6 || pnames.length > 18) E('palette', `palette has ${pnames.length} colours (need 6 to 18)`);
  for (const k of pnames) if (k.endsWith('_shade') && !(k.slice(0, -6) in pal)) W('palette', `"${k}" has no base colour "${k.slice(0, -6)}"`);
  for (const req of ['paper', 'ink']) if (!(req in pal)) E('palette', `palette is missing required "${req}"`);
  for (const [k, v] of Object.entries(pal)) if (!HEX.test(v)) E('palette', `palette "${k}" = "${v}" is not #rrggbb`);
  const needColor = (group, where, name) => { if (!(name in pal)) E(group, `${where} uses colour "${name}" which is not a palette name`); };

  // cast
  const cast = Array.isArray(c.cast) ? c.cast : [];
  if (has('cast') && (cast.length < 1 || cast.length > 4)) E('cast', `cast has ${cast.length} members (need 1 to 4)`);
  const seen = new Set();
  for (const m of cast) {
    const w = `cast "${m.id}"`;
    if (seen.has(m.id)) E('cast', `${w} duplicated id`);
    seen.add(m.id);
    if (!ROLES.includes(m.role)) E('cast', `${w} role "${m.role}" invalid`);
    if (!SHAPES.includes(m.shape)) E('cast', `${w} shape "${m.shape}" invalid`);
    if (!SHAPES.includes(m.contrast_shape)) E('cast', `${w} contrast_shape "${m.contrast_shape}" invalid`);
    if (!m.views || !m.views.front) E('cast', `${w} needs views.front`);
    const ne = Object.keys(m.expressions || {}).length;
    if (c.style === 'realism') {
      // Realism sheets are orthographic hand-off sheets: three views, a real height and material callouts.
      for (const v of ['front', 'side', 'back']) if (!m.views?.[v]) E('cast', `${w} needs views.${v} in a realism concept`);
      if (!isNum(m.height_m) || m.height_m <= 0) E('cast', `${w} needs height_m (real height in metres) in a realism concept`);
      const co = Array.isArray(m.callouts) ? m.callouts : [];
      if (co.length < 3) E('cast', `${w} has ${co.length} callouts (need at least 3 of { part, material, finish, color })`);
      for (const [i, x] of co.entries()) {
        if (!x || !x.part || !x.material || !['matte', 'satin', 'gloss', 'metal'].includes(x.finish)) E('cast', `${w} callout ${i + 1} needs part, material and finish (matte, satin, gloss or metal)`);
        else if (x.color) needColor('cast', `${w} callout ${i + 1}`, x.color);
      }
    } else {
      if (ne < 3) E('cast', `${w} has ${ne} expressions (need at least 3)`);
      // The most common blind-critic fault in the first packs: a turnaround panel with one view in it.
      if (m.views?.front && !(m.views.side || m.views.back)) W('cast', `${w} has a front view only: the sheet's turnaround panel will look empty and a builder cannot hand it off (add side or back)`);
    }
    if (!isNum(m.height_px)) W('cast', `${w} has no numeric height_px`);
    if (!isNum(m.head_count)) W('cast', `${w} has no numeric head_count`);
    for (const col of m.colors || []) needColor('cast', w, col);
  }
  const heroes = cast.filter((m) => m.role === 'hero'), threats = cast.filter((m) => m.role === 'threat');
  if (has('cast') && !heroes.length) E('cast', 'no cast member has role "hero"');
  for (const h of heroes) for (const t of threats)
    if (h.shape === t.shape) E('cast', `hero "${h.id}" and threat "${t.id}" share shape "${h.shape}" (they must differ)`);

  // sets and story props
  const sets = Array.isArray(c.sets) ? c.sets : [];
  if (has('sets') && (sets.length < 1 || sets.length > 3)) E('sets', `${sets.length} sets (need 1 to 3)`);
  for (const s of sets) for (const [role, name] of Object.entries(s.palette_split || {})) needColor('sets', `set "${s.id}" palette_split.${role}`, name);
  const frac = (v) => typeof v === 'number' && v >= 0 && v <= 1;
  for (const s of sets) {
    if (s.focal !== undefined) {
      const f = s.focal || {};
      if (!['x', 'y', 'w', 'h'].every((k) => frac(f[k])) || f.x + f.w > 1 || f.y + f.h > 1) E('sets', `set "${s.id}" focal must be { x, y, w, h } as fractions inside the image`);
    }
    if (s.depth_bands !== undefined) {
      const band = (k) => Array.isArray(s.depth_bands?.[k]) && s.depth_bands[k].length === 2 && s.depth_bands[k].every(frac) && s.depth_bands[k][0] < s.depth_bands[k][1];
      const ok = ['far', 'near'].every(band) && (s.depth_bands?.sky === undefined || band('sky'));
      if (!ok) E('sets', `set "${s.id}" depth_bands must be { far: [y0, y1], near: [y0, y1], sky?: [y0, y1] } as fractions, y0 < y1`);
    }
    if (c.style === 'realism' && !s.focal) E('sets', `set "${s.id}" needs a focal window in a realism concept: the drawing script knows where the focus is`);
    if (c.style === 'realism' && !s.depth_bands) E('sets', `set "${s.id}" needs depth_bands in a realism concept: the drawing script knows where each plane is`);
  }
  const setIds = new Set(sets.map((s) => s.id));
  const props = Array.isArray(c.story_props) ? c.story_props : [];
  if (has('story') && props.length < 3) E('story_props', `${props.length} story props (need 3 or more)`);
  for (const p of props) {
    for (const k of ['prop', 'implied_past', 'player_infers']) if (!p[k]) E('story_props', `story prop "${p.id}" missing ${k}`);
    if (p.set && !setIds.has(p.set)) E('story_props', `story prop "${p.id}" refers to unknown set "${p.set}"`);
  }

  // beats
  const beats = Array.isArray(c.beats) ? c.beats : [];
  const levelIds = new Set((c.levels || []).map((l) => l.id));
  if (has('story') && (beats.length < 6 || beats.length > 12)) E('beats', `${beats.length} beats (need 6 to 12)`);
  let lastIdx = -1;
  beats.forEach((b, i) => {
    const w = `beat ${b.n ?? i + 1}`;
    if (b.n !== i + 1) E('beats', `${w} at position ${i + 1} is numbered ${b.n} (must count 1,2,3...)`);
    if (steps) {
      const idx = steps.indexOf(b.step);
      if (idx < 0) E('beats', `${w} step "${b.step}" is not valid for ${c.structure} (${steps.join('|')})`);
      else if (idx < lastIdx) E('beats', `${w} step "${b.step}" goes backwards`);
      else lastIdx = idx;
    }
    if (!Number.isInteger(b.intensity) || b.intensity < 1 || b.intensity > 5) E('beats', `${w} intensity ${b.intensity} must be an integer 1 to 5`);
    if (i && b.intensity === 5 && beats[i - 1].intensity === 5) E('beats', `beats ${beats[i - 1].n} and ${b.n} are both intensity 5`);
    needColor('beats', w, b.color);
    if (b.level && !levelIds.has(b.level)) W('beats', `${w} refers to unknown level "${b.level}"`);
  });
  if (beats.length && beats.every((b) => Number.isInteger(b.intensity))) {
    const peak = Math.max(...beats.map((b) => b.intensity));
    if (beats[beats.length - 1].intensity >= peak) E('beats', `last beat intensity ${beats[beats.length - 1].intensity} is not below the peak ${peak} (needs a cooldown)`);
  }

  // storyboard
  const sb = c.storyboard || {};
  const panels = Array.isArray(sb.panels) ? sb.panels : [];
  if (has('storyboard') && (panels.length < 6 || panels.length > 12)) E('storyboard', `${panels.length} panels (need 6 to 12)`);
  const beatNs = new Set(beats.map((b) => b.n));
  panels.forEach((p, i) => {
    const w = `panel ${p.id ?? i + 1}`;
    if (!SHOTS.includes(p.shot)) E('storyboard', `${w} shot "${p.shot}" invalid (${SHOTS.join('|')})`);
    if (!MOVES.includes(p.camera_move)) E('storyboard', `${w} camera_move "${p.camera_move}" invalid`);
    const cw = words(p.caption);
    if (cw > 12) E('storyboard', `${w} caption has ${cw} words (max 12)`);
    if (p.color) needColor('storyboard', w, p.color);
    if (p.beat != null && !beatNs.has(p.beat)) W('storyboard', `${w} refers to unknown beat ${p.beat}`);
    if (i) {
      const q = panels[i - 1];
      const sa = String(p.subject ?? p.subject_move ?? '').trim().toLowerCase();
      const sbq = String(q.subject ?? q.subject_move ?? '').trim().toLowerCase();
      if (p.shot === q.shot && sa && sa === sbq) E('storyboard', `panels ${q.id} and ${p.id} share shot "${p.shot}" and subject "${sa}"`);
    }
  });
  if (has('storyboard') && !panels.some((p) => p.shot === 'WS')) E('storyboard', 'no WS (wide shot) panel');
  if (has('storyboard') && !panels.some((p) => p.shot === 'CU')) E('storyboard', 'no CU (close-up) panel');

  // levels
  const levels = Array.isArray(c.levels) ? c.levels : [];
  if (has('levels') && !levels.length) E('levels', 'no levels');
  const levelReports = [];
  for (const lv of levels) {
    const g = `level ${lv.id}`;
    const r = solve(lv);
    for (const e of r.errors) E(g, e);
    for (const x of r.warnings) W(g, x);
    for (const z of lv.zones || []) if (steps && !steps.includes(z.step)) E(g, `zone "${z.label}" step "${z.step}" is not a ${c.structure} step`);
    if (r.stats) I(g, `grid ${r.stats.w}x${r.stats.h}, walkable ${r.stats.walkable}, critical path ${r.stats.critical} cells, optional share ${r.stats.optionalShare}`);
    levelReports.push({ id: lv.id, ok: r.ok, stats: r.stats || null });
  }
  return { findings: out, palette: pal, levels: levelReports };
}

function* walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    if (name === 'gen' || name === 'out' || name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

function hexesIn(v, acc) {
  if (typeof v === 'string') { for (const m of v.matchAll(/#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g)) acc.add(m[0].toLowerCase()); }
  else if (Array.isArray(v)) v.forEach((x) => hexesIn(x, acc));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => hexesIn(x, acc));
}

// Realism scenes paint with mixes of the palette (shade ramps, light, grade), so a hex list is no measure
// there: metrics.mjs checks the palette fit of the rendered image instead. Only parse errors are reported.
export function checkScenes(dir, palette, { style = 'cartoon' } = {}) {
  const out = [];
  const allowed = new Set(['#ffffff', '#fff']);
  for (const v of Object.values(palette)) if (HEX.test(v)) allowed.add(v.toLowerCase());
  let count = 0;
  for (const f of walk(dir)) {
    if (!f.endsWith('.scene.json')) continue;
    count++;
    const rel = relative(dir, f).split(sep).join('/');
    let scene;
    try { scene = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { out.push({ level: 'ERROR', group: 'scenes', msg: `${rel}: invalid JSON (${e.message})` }); continue; }
    const hs = new Set();
    hexesIn(scene.steps || [], hs);
    const bad = [...hs].filter((h) => !(allowed.has(h) || (h.length === 9 && allowed.has(h.slice(0, 7)))));
    if (bad.length && style !== 'realism') out.push({ level: 'WARN', group: 'scenes', msg: `${rel}: off-palette colours ${bad.join(' ')}` });
  }
  return { findings: out, count };
}

function findConcepts(root) {
  if (existsSync(join(root, 'concept.json'))) return [root];
  return readdirSync(root).sort().map((n) => join(root, n)).filter((p) => statSync(p).isDirectory() && existsSync(join(p, 'concept.json')));
}

export function checkPath(target) {
  const root = resolve(target);
  if (!existsSync(root)) throw new Error(`not found: ${root}`);
  const dirs = findConcepts(root);
  const concepts = [];
  for (const d of dirs) {
    let c;
    try { c = JSON.parse(readFileSync(join(d, 'concept.json'), 'utf8')); }
    catch (e) { concepts.push({ dir: d, id: basename(d), findings: [{ level: 'ERROR', group: 'top', msg: `concept.json is not valid JSON (${e.message})` }], levels: [], scenes: 0 }); continue; }
    const r = checkConcept(c, basename(d));
    const s = checkScenes(d, r.palette, { style: c.style });
    concepts.push({ dir: d, id: c.id || basename(d), findings: [...r.findings, ...s.findings], levels: r.levels, scenes: s.count });
  }
  const tally = (lvl) => concepts.reduce((a, c) => a + c.findings.filter((f) => f.level === lvl).length, 0);
  return { concepts, errors: tally('ERROR'), warnings: tally('WARN'), empty: dirs.length === 0 };
}

function main() {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const target = args.find((a) => !a.startsWith('--'));
  if (!target) { console.error('usage: node scripts/check.mjs <conceptDir|examplesDir> [--json]'); process.exit(2); }
  let res;
  try { res = checkPath(target); } catch (e) { console.error(e.message); process.exit(2); }
  if (res.empty) { console.error(`no concept.json found under ${target}`); process.exit(2); }
  if (json) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    for (const c of res.concepts) {
      console.log(`\n== ${c.id}  (${c.dir})  scenes scanned: ${c.scenes}`);
      const groups = [...new Set(c.findings.map((f) => f.group))];
      for (const g of groups) {
        console.log(`  [${g}]`);
        for (const f of c.findings.filter((x) => x.group === g)) console.log(`    ${f.level.padEnd(5)} ${f.msg}`);
      }
      const e = c.findings.filter((f) => f.level === 'ERROR').length, w = c.findings.filter((f) => f.level === 'WARN').length;
      if (!e && !w) console.log('  clean');
      console.log(`  -> ${e} error(s), ${w} warning(s)`);
    }
    console.log(`\nSUMMARY: ${res.concepts.length} concept(s), ${res.errors} error(s), ${res.warnings} warning(s)`);
  }
  process.exit(res.errors ? 1 : 0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
