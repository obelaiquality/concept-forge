// Build-time data for the docs pages: the same collect() the gallery uses, so numbers on the
// site come from concept.json, critique.jsonl and out/metrics.json, never from hand-typed copies.
import { readdirSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { collect } from '../../../scripts/gallery.mjs';

// Astro runs the build from docs-site/, so the examples are one folder up.
const EX = resolve(process.cwd(), '..', 'examples');

const cache = new Map();
export function concept(id) {
  if (!cache.has(id)) cache.set(id, collect(join(EX, id)));
  return cache.get(id);
}

export function allConcepts() {
  return readdirSync(EX)
    .filter((d) => statSync(join(EX, d)).isDirectory() && existsSync(join(EX, d, 'concept.json')))
    .map(concept)
    .sort((a, b) => (a.style !== b.style ? (a.style === 'realism' ? 1 : -1) : a.id === 'mossy-rain-bell' ? -1 : b.id === 'mossy-rain-bell' ? 1 : a.id.localeCompare(b.id)));
}

// every synced example image as Astro ImageMetadata, keyed "<id>/<file>"
const mods = import.meta.glob('../assets/examples/*/*.png', { eager: true });
const IMG = Object.fromEntries(Object.entries(mods).map(([k, m]) => [k.split('/').slice(-2).join('/'), m.default]));
export function img(id, file) {
  const m = IMG[`${id}/${file}`];
  if (!m) throw new Error(`docs: missing image ${id}/${file}. Run npm run sync.`);
  return m;
}
