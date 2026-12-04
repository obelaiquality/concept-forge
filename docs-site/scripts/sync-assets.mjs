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
import { validateDocument, mediaPaths, mediaScenePaths } from '../../scripts/lib/design-studies.mjs';
import { runScene, plan } from '../../scripts/forge.mjs';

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
  if (!statSync(dir).isDirectory()) continue;
  if (existsSync(join(dir, 'design.json'))) {
    const design=validateDocument(JSON.parse(readFileSync(join(dir,'design.json'),'utf8')));
    // Build only declared creative scenes and their dependencies, not the full pack.
    const requested=new Set(design.artefacts.flatMap(a=>a.variants.flatMap(v=>mediaScenePaths(v).map(path=>resolve(dir,path)))));
    if(requested.size){
      const graph=plan(dir),known=new Map(graph.order.map(s=>[s.path,s]));
      const needed=new Set();
      function include(s){if(needed.has(s))return;needed.add(s);for(const dep of graph.edges.get(s))include(dep);}
      for(const path of requested){if(!known.has(path))throw Error('Missing creative scene: '+path);include(known.get(path));}
      for(const s of graph.order)if(needed.has(s))await runScene(s);
    }
    for (const a of design.artefacts) for (const v of a.variants) for(const path of mediaPaths(v)){
      const source=join(dir,path), target=join(STUDIES,id,path);
      if (!existsSync(source)) throw new Error('Missing design media: '+source);
      mkdirSync(dirname(target),{recursive:true});copyFileSync(source,target);
    }
  }
  if (!existsSync(join(dir,'concept.json'))) continue;
  const c = collect(dir);
  const files = new Set([...c.pages.map((p) => p.file), ...c.shots.map((p) => p.file), ...(c.hero ? [c.hero] : [])]);
  mkdirSync(join(ASSETS, id), { recursive: true });
  for (const f of files) { copyFileSync(join(dir, 'out', f), join(ASSETS, id, f)); n++; }
}

const GAL = join(SITE, 'public', 'gallery');
rmSync(GAL, { recursive: true, force: true });
if (existsSync(join(ROOT, 'site', 'index.html'))) cpSync(join(ROOT, 'site'), GAL, { recursive: true });
console.log(`sync-assets: ${n} images -> src/assets/examples, gallery -> public/gallery`);
