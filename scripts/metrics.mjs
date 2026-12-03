#!/usr/bin/env node
// Automatic image gates for a concept's art (see scripts/lib/imgmetrics.mjs for what each number means).
//
//   node scripts/metrics.mjs concept <conceptDir> [--json] [--strict]
//   node scripts/metrics.mjs file <png> [--style cartoon|realism] [--kind set|keyart|panel|sprite] [--concept <dir>]
//            [--focal x,y,w,h] [--far y0,y1] [--near y0,y1] [--sky y0,y1]   (fractions of the image)
// Output marks: ! a failed gate, ~ a gate that passes its fail level but misses the stricter warn level.
//
// concept: measures out/set-*.png (set), out/keyart-*.png (keyart), out/pNN.png (panel) and each cast
// member's front view (sprite) with the concept's style ("style" in concept.json, default cartoon) and palette.
// It writes <conceptDir>/out/metrics.json. --strict exits 1 when any gate fails.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { measure } from './lib/imgmetrics.mjs';

const { decodePNG } = await import(pathToFileURL(resolve(fileURLToPath(import.meta.url), '..', '..', 'vendor', 'drawing-mcp', 'src', 'png.js')).href);

function opts(argv) {
  const pos = [], o = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { pos.push(argv[i]); continue; }
    const k = argv[i].slice(2);
    if (['json', 'strict'].includes(k)) o[k] = true; else o[k] = argv[++i];
  }
  return { pos, o };
}

export function measureConcept(dir) {
  const c = JSON.parse(readFileSync(join(dir, 'concept.json'), 'utf8'));
  const style = c.style || 'cartoon';
  const palette = Object.values(c.palette || {});
  const out = join(dir, 'out');
  if (!existsSync(out)) return { style, results: [] };
  const files = readdirSync(out).filter((f) => f.endsWith('.png'));
  const jobs = [];
  for (const f of files) {
    let kind = null, focalWin = null, far, near, sky;
    const set = (c.sets || []).find((s) => f === `set-${s.id}.png`);
    if (set) { kind = 'set'; focalWin = set.focal || null; far = set.depth_bands?.far; near = set.depth_bands?.near; sky = set.depth_bands?.sky; }
    else if (/^keyart-.*\.png$/.test(f)) kind = 'keyart';
    else if (/^p\d+\.png$/.test(f)) kind = 'panel';
    else if ((c.cast || []).some((m) => f === `${m.id}-front.png`)) kind = 'sprite';
    if (kind) jobs.push({ f, kind, focalWin, far, near, sky });
  }
  const results = jobs.map((j) => ({ file: j.f, ...measure(decodePNG(readFileSync(join(out, j.f))), { style, kind: j.kind, palette, focalWin: j.focalWin, far: j.far, near: j.near, sky: j.sky }) }));
  writeFileSync(join(out, 'metrics.json'), JSON.stringify({ style, results }, null, 2) + '\n');
  return { style, results };
}

function printTable(results) {
  for (const r of results) {
    const bad = r.gates.filter((g) => !g.ok);
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.file.padEnd(28)} ${r.kind.padEnd(7)} ${r.gates.map((g) => `${g.ok ? (g.warn ? '~' : '') : '!'}${g.name}=${g.got}`).join('  ')}`);
    for (const g of bad) console.log(`        ${g.name}: got ${g.got}, want ${g.want}`);
  }
}

function main() {
  const { pos, o } = opts(process.argv.slice(2));
  const [cmd, target] = pos;
  if (cmd === 'concept' && target) {
    const { style, results } = measureConcept(resolve(target));
    if (o.json) console.log(JSON.stringify({ style, results }, null, 2));
    else { console.log(`style ${style}: ${results.filter((r) => r.pass).length}/${results.length} images pass`); printTable(results); }
    if (o.strict && results.some((r) => !r.pass)) process.exit(1);
  } else if (cmd === 'file' && target) {
    let palette = [];
    if (o.concept) palette = Object.values(JSON.parse(readFileSync(join(o.concept, 'concept.json'), 'utf8')).palette || {});
    const nums = (v) => (v ? v.split(',').map(Number) : undefined);
    const fw = nums(o.focal);
    const r = { file: basename(target), ...measure(decodePNG(readFileSync(target)), { style: o.style || 'cartoon', kind: o.kind || 'set', palette, focalWin: fw ? { x: fw[0], y: fw[1], w: fw[2], h: fw[3] } : null, far: nums(o.far), near: nums(o.near), sky: nums(o.sky) }) };
    if (o.json) console.log(JSON.stringify(r, null, 2)); else printTable([r]);
    if (o.strict && !r.pass) process.exit(1);
  } else {
    console.error('usage: metrics.mjs concept <dir> [--json] [--strict]\n       metrics.mjs file <png> [--style cartoon|realism] [--kind set|keyart|panel|sprite] [--concept <dir>]');
    process.exit(2);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
