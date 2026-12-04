#!/usr/bin/env node
// Gallery: builds a static portfolio page from every concept under examples/.
//
//   node scripts/gallery.mjs [examplesDir] [--out site]
//
// For each concept it copies the composed pages (board, sheets, set sheets, beat chart,
// level maps) and the storyboard panels (pNN.png) to <out>/img/<concept>/, reads concept.json and critique.jsonl, and writes
// <out>/index.html from scripts/gallery/template.html with the data embedded as JSON.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, copyFileSync, rmSync, statSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readLog, summarise } from './critique.mjs';
import { solve } from './lib/level.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'out' || e.name === 'views') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

// Text colour for a chapter band: the concept's ink if it reads on its paper, else the palette colour that reads best.
function readableInk(paper, ink, pal) {
  if (contrast(paper, ink) >= 7) return ink;
  return Object.values(pal).concat(['#ffffff']).sort((a, b) => contrast(paper, b) - contrast(paper, a))[0];
}

function pngSize(f) {
  const b = readFileSync(f);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

function sceneStats(dir) {
  let scenes = 0, steps = 0;
  for (const f of walk(dir)) {
    if (!/\.(scene|steps)\.json$/.test(f)) continue;
    try { const j = JSON.parse(readFileSync(f, 'utf8')); scenes += f.endsWith('.scene.json') ? 1 : 0; steps += (j.steps || []).length; } catch { /* a broken file is check.mjs's job */ }
  }
  return { scenes, steps };
}

export function collect(dir) {
  const c = JSON.parse(readFileSync(join(dir, 'concept.json'), 'utf8'));
  const out = join(dir, 'out');
  const has = (f) => existsSync(join(out, f));
  const pal = c.palette || {};
  const scope = c.scope || ['story', 'cast', 'sets', 'storyboard', 'levels'];
  const pages = [];
  if (has('board.png')) pages.push({ file: 'board.png', kind: 'Storyboard', title: 'Storyboard', caption: `${c.storyboard?.panels?.length || 0} panels with shot, angle, camera move and caption` });
  const real = c.style === 'realism';
  for (const m of c.cast || []) if (has(`sheet-${m.id}.png`)) pages.push({ file: `sheet-${m.id}.png`, kind: 'Character', title: m.name, caption: real ? `${m.role}, ${m.height_m} m: orthographic front, side and back on one scale, metres ruler, material callouts, silhouette test` : `${m.role}, ${m.shape} shapes: turnaround, head-count ruler, silhouette test, expressions` });
  for (const s of c.sets || []) if (has(`setsheet-${s.id}.png`)) pages.push({ file: `setsheet-${s.id}.png`, kind: 'Set', title: s.name, caption: real ? `${(s.mood || []).join(', ')}: key art, value study, focal window and depth bands, gate results, light setup` : `${(s.mood || []).join(', ')}: key art, three-value study, 70/20/10 colour split` });
  if (has('beats.png')) pages.push({ file: 'beats.png', kind: 'Story', title: 'Beat chart', caption: `${c.beats?.length || 0} beats (${c.structure}): pacing graph and colour script` });
  const levels = [];
  for (const L of c.levels || []) {
    const r = solve(L);
    levels.push({ id: L.id, name: L.name, ok: r.ok, ...r.stats });
    if (has(`level-${L.id}.png`)) pages.push({ file: `level-${L.id}.png`, kind: 'Level', title: L.name, caption: `${r.stats.w}x${r.stats.h} cells, solver ${r.ok ? 'passes' : 'fails'}: ${r.stats.critical}-cell critical path, ${Math.round(r.stats.optionalShare * 100)}% optional` });
  }
  for (const p of pages) Object.assign(p, pngSize(join(out, p.file)));
  // storyboard panels, one by one, for the panel viewer (the board page shows them only as thumbnails)
  const shots = (c.storyboard?.panels || []).map((q) => ({ q, file: basename(q.image || '') })).filter(({ file }) => file && has(file)).map(({ q, file }) => ({
    file, id: q.id, beat: q.beat, shot: q.shot || '', angle: q.angle || '', move: (q.camera_move || '').replace(/_/g, ' '), action: q.action || '', caption: q.caption || '', ...pngSize(join(out, file)),
  }));
  const crit = summarise(readLog(dir));
  const pageIds = new Set(pages.map((p) => p.file.replace(/\.png$/, '')));
  // one row per page: the current rubric series, with the first round of the oldest series as the start point
  const critique = crit.filter((a) => pageIds.has(a.asset) && !a.superseded).map((a) => {
    const all = crit.filter((x) => x.asset === a.asset);
    const oldest = all.find((x) => x.superseded) || a;
    const rounds = all.reduce((n, x) => n + x.rounds.length, 0);
    return { page: a.asset, first: oldest.rounds[0], last: a.latest, rounds, series: all.length, rubric: a.rubric, pass: a.pass, notes: a.notes };
  });
  let gates = null;
  try { const m = JSON.parse(readFileSync(join(out, 'metrics.json'), 'utf8')); gates = { pass: m.results.filter((r) => r.pass).length, total: m.results.length }; } catch { /* no metrics yet */ }
  const accentName = c.sets?.[0]?.palette_split?.accent;
  const hero = c.cast?.find((m) => m.role === 'hero') || c.cast?.[0];
  return {
    id: c.id, title: c.title, style: c.style || 'cartoon', gates, logline: c.logline || '', tone: c.tone_words || [], loop: c.core_loop || '', structure: c.structure || '', scope,
    palette: Object.entries(pal).filter(([k]) => !k.endsWith('_shade')).map(([k, v]) => [k, v, pal[`${k}_shade`] || null]),
    paper: pal.paper || '#fbf7ee', ink: readableInk(pal.paper || '#fbf7ee', pal.ink || '#231f2a', pal), accent: pal[accentName] || pal.ink || '#231f2a',
    hero: hero && has(`${hero.id}-front.png`) ? `${hero.id}-front.png` : null,
    cast: (c.cast || []).map((m) => ({ name: m.name, role: m.role })), sets: (c.sets || []).map((s) => s.name),
    beats: c.beats?.length || 0, panels: c.storyboard?.panels?.length || 0, levels, pages, shots, critique, ...sceneStats(dir),
  };
}

function main() {
  const args = process.argv.slice(2);
  const oi = args.indexOf('--out');
  const outDir = resolve(oi >= 0 ? args[oi + 1] : join(ROOT, 'site'));
  const exDir = resolve(args.find((a, i) => !a.startsWith('--') && i !== oi + 1) || join(ROOT, 'examples'));
  const dirs = readdirSync(exDir).map((d) => join(exDir, d)).filter((d) => statSync(d).isDirectory() && existsSync(join(d, 'concept.json')));
  const concepts = dirs.map(collect).filter((c) => c.pages.length)
    // cartoon packs first (the pilot leads), then the realism track
    .sort((a, b) => (a.style !== b.style ? (a.style === 'realism' ? 1 : -1) : a.id === 'mossy-rain-bell' ? -1 : b.id === 'mossy-rain-bell' ? 1 : a.id.localeCompare(b.id)));
  if (existsSync(join(outDir, 'img'))) rmSync(join(outDir, 'img'), { recursive: true });
  for (const c of concepts) {
    mkdirSync(join(outDir, 'img', c.id), { recursive: true });
    const files = [...c.pages.map((p) => p.file), ...c.shots.map((p) => p.file), ...(c.hero ? [c.hero] : [])];
    for (const f of files) copyFileSync(join(exDir, c.id, 'out', f), join(outDir, 'img', c.id, f));
  }
  const totals = {
    concepts: concepts.length,
    pages: concepts.reduce((a, c) => a + c.pages.length, 0),
    scenes: concepts.reduce((a, c) => a + c.scenes, 0),
    steps: concepts.reduce((a, c) => a + c.steps, 0),
  };
  const data = JSON.stringify({ totals, concepts }).replace(/</g, '\\u003c');
  const tpl = readFileSync(join(ROOT, 'scripts', 'gallery', 'template.html'), 'utf8');
  writeFileSync(join(outDir, 'index.html'), tpl.replace('/*__DATA__*/null', data));
  console.log(`gallery: ${totals.concepts} concepts, ${totals.pages} pages -> ${join(outDir, 'index.html')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
