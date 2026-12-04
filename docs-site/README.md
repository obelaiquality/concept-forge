# concept-forge docs site

The public documentation, built with [Astro Starlight](https://starlight.astro.build) and served by GitHub Pages at https://obelaiquality.github.io/concept-forge/.

Needs Node 22.23.4 or later (the toolchain itself needs only Node 18).

```bash
cd docs-site
npm ci
npm run dev     # local preview at http://localhost:4321/concept-forge/
npm run build   # static site in dist/
```

`npm run dev` and `npm run build` first run `scripts/sync-assets.mjs`. It copies the example pages and panels from `../examples/*/out/` into `src/assets/examples/` and the static gallery from `../site/` into `public/gallery/`. Both copies are git-ignored, so the example `out/` folders stay the one source of truth. Numbers on the pages come from the same `collect()` that the gallery uses (`../scripts/gallery.mjs`).

Writing rules for pages are in [BUILD-SPEC.md](BUILD-SPEC.md). To publish, run the **Deploy docs** workflow by hand (it has no push trigger).
