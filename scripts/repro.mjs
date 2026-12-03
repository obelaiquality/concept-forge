#!/usr/bin/env node
// Reproducibility check: build a concept twice from nothing, in two fresh copies, and compare every PNG.
//
//   node scripts/repro.mjs examples/<concept> [--jobs N]
//
// Each copy leaves out the build cache (.forge), the outputs (out) and views, so every scene renders.
// Exit 0 when all PNG hashes match, 1 when any differ or a build fails.
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, resolve, basename, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const FORGE = join(dirname(fileURLToPath(import.meta.url)), 'forge.mjs');
const args = process.argv.slice(2);
const src = args.find((a) => !a.startsWith('--'));
if (!src || !existsSync(join(src, 'concept.json'))) { console.error('usage: repro.mjs <conceptDir> [--jobs N]'); process.exit(2); }
const ji = args.indexOf('--jobs');
const jobs = ji >= 0 ? ['--jobs', args[ji + 1]] : [];
const name = basename(resolve(src));
const SKIP = new Set(['.forge', 'out', 'views']);

function buildCopy(tag) {
  const root = mkdtempSync(join(tmpdir(), `repro-${tag}-`));
  const dst = join(root, name);
  cpSync(src, dst, { recursive: true, filter: (p) => !SKIP.has(basename(p)) || resolve(p) === resolve(src) });
  const t0 = process.hrtime.bigint();
  const r = spawnSync(process.execPath, [FORGE, 'build', dst, ...jobs], { encoding: 'utf8' });
  const secs = Number(process.hrtime.bigint() - t0) / 1e9;
  if (r.status !== 0) { console.error(r.stdout + r.stderr); throw new Error(`build ${tag} failed`); }
  const out = join(dst, 'out');
  const hashes = new Map(readdirSync(out).filter((f) => f.endsWith('.png')).sort().map((f) => [f, createHash('sha256').update(readFileSync(join(out, f))).digest('hex')]));
  return { root, hashes, secs, last: r.stdout.trim().split('\n').pop() };
}

let a, b;
try {
  a = buildCopy('a');
  b = buildCopy('b');
  const files = [...new Set([...a.hashes.keys(), ...b.hashes.keys()])].sort();
  const diff = files.filter((f) => a.hashes.get(f) !== b.hashes.get(f));
  console.log(`build a: ${a.last} (${a.secs.toFixed(1)} s)`);
  console.log(`build b: ${b.last} (${b.secs.toFixed(1)} s)`);
  if (diff.length) { console.log(`DIFFERENT: ${diff.length} of ${files.length} PNGs: ${diff.join(', ')}`); process.exitCode = 1; }
  else console.log(`IDENTICAL: ${files.length} PNGs, byte for byte`);
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { for (const x of [a, b]) if (x) rmSync(x.root, { recursive: true, force: true }); }
