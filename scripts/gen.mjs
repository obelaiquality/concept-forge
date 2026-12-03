#!/usr/bin/env node
// Generate drawing-mcp scenes from concept.json files.
//   node scripts/gen.mjs <conceptDir|examplesDir>
// Imports every module in scripts/gen/ (each exports generate(concept, dir) -> [{file, scene}]),
// writes scenes only when their content changed (keeps forge cache keys stable) and deletes
// stale gen/*.scene.json files no generator produced.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync, unlinkSync } from 'node:fs';
import { dirname, resolve, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const GEN_DIR = join(HERE, 'gen');

async function loadGenerators() {
  const out = [];
  for (const f of existsSync(GEN_DIR) ? readdirSync(GEN_DIR).filter((x) => x.endsWith('.mjs')).sort() : []) {
    const mod = await import(pathToFileURL(join(GEN_DIR, f)).href);
    if (typeof mod.generate === 'function') out.push({ name: f, generate: mod.generate });
  }
  return out;
}

export async function genConcept(dir, { log = console.log } = {}) {
  const cdir = resolve(dir);
  const concept = JSON.parse(readFileSync(join(cdir, 'concept.json'), 'utf8'));
  const produced = new Map();
  for (const g of await loadGenerators()) {
    const list = (await g.generate(concept, cdir)) || [];
    for (const { file, scene } of list) {
      if (!/^gen\/[^/]+\.scene\.json$/.test(file)) throw new Error(`${g.name}: bad file "${file}" (must be gen/<name>.scene.json)`);
      if (produced.has(file)) throw new Error(`${g.name}: duplicate output ${file}`);
      produced.set(file, scene);
    }
  }
  const result = { written: [], unchanged: [], deleted: [] };
  for (const [file, scene] of produced) {
    const path = join(cdir, file);
    const text = JSON.stringify(scene, null, 1) + '\n';
    if (existsSync(path) && readFileSync(path, 'utf8') === text) { result.unchanged.push(file); continue; }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    result.written.push(file);
  }
  const gdir = join(cdir, 'gen');
  if (existsSync(gdir)) {
    for (const f of readdirSync(gdir)) {
      if (f.endsWith('.scene.json') && !produced.has('gen/' + f)) { unlinkSync(join(gdir, f)); result.deleted.push('gen/' + f); }
    }
  }
  log(`${relative(process.cwd(), cdir) || cdir}: ${result.written.length} written, ${result.unchanged.length} unchanged, ${result.deleted.length} deleted`);
  for (const f of result.written) log(`  + ${f}`);
  for (const f of result.deleted) log(`  - ${f}`);
  return result;
}

function findConcepts(dir) {
  const d = resolve(dir);
  if (existsSync(join(d, 'concept.json'))) return [d];
  return readdirSync(d).map((e) => join(d, e)).filter((p) => statSync(p).isDirectory() && existsSync(join(p, 'concept.json'))).sort();
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const target = process.argv[2];
  if (!target) { console.error('usage: gen.mjs <conceptDir|examplesDir>'); process.exit(2); }
  (async () => {
    const dirs = findConcepts(target);
    if (!dirs.length) throw new Error(`no concept.json under ${target}`);
    for (const d of dirs) await genConcept(d);
  })().catch((e) => { console.error(e.message); process.exitCode = 1; });
}
