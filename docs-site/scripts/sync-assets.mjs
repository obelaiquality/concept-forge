#!/usr/bin/env node
// Copies the example art into the docs site before a build or a dev run.
//
//   node scripts/sync-assets.mjs
//
// - examples/<id>/out/ pages, storyboard panels and the hero sprite -> src/assets/examples/<id>/
//   (Astro then resizes them and writes WebP copies with the site base path).
// - the static gallery in site/ -> public/gallery/ (served as-is at <base>/gallery/).
// Both targets are git-ignored: the example out/ folders stay the one source of truth.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, copyFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect } from '../../scripts/gallery.mjs';
import { validateDocument } from '../../scripts/lib/design-studies.mjs';
import { loadScene, runScene } from '../../scripts/forge.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(SITE, '..');
const EX = join(ROOT, 'examples');
const ASSETS = join(SITE, 'src', 'assets', 'examples');

rmSync(ASSETS, { recursive: true, force: true });
const STUDIES = join(SITE, 'public', 'studies');
rmSync(STUDIES, {recursive:true,force:true});
let n = 0;
for (const id of readdirSync(EX)) {
  const dir = join(EX, id);
  if (!statSync(dir).isDirectory() || !existsSync(join(dir, 'concept.json'))) continue;
  if (existsSync(join(dir, 'design.json'))) {
    const design=validateDocument(JSON.parse(readFileSync(join(dir,'design.json'),'utf8')));
    for (const a of design.artefacts) for (const v of a.variants) {
      if (v.scene && v.preview && !existsSync(join(dir,v.preview))) await runScene(loadScene(join(dir,v.scene)));
      if (!v.preview) continue;
      const source=join(dir,v.preview), target=join(STUDIES,id,v.preview);
      if (!existsSync(source)) throw new Error('Missing design preview: '+source);
      mkdirSync(dirname(target),{recursive:true});copyFileSync(source,target);
    }
  }
  const c = collect(dir);
  const files = new Set([...c.pages.map((p) => p.file), ...c.shots.map((p) => p.file), ...(c.hero ? [c.hero] : [])]);
  mkdirSync(join(ASSETS, id), { recursive: true });
  for (const f of files) { copyFileSync(join(dir, 'out', f), join(ASSETS, id, f)); n++; }
}

const GAL = join(SITE, 'public', 'gallery');
rmSync(GAL, { recursive: true, force: true });
if (existsSync(join(ROOT, 'site', 'index.html'))) cpSync(join(ROOT, 'site'), GAL, { recursive: true });
console.log(`sync-assets: ${n} images -> src/assets/examples, gallery -> public/gallery`);
