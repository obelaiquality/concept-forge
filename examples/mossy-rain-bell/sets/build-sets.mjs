// Regenerates sets/*.scene.json for the two sets on top of scripts/lib/kit.mjs.
// Run: node build-sets.mjs   (or run sky-garden.mjs / jar-fields.mjs alone), then forge build.
await import('./sky-garden.mjs');
await import('./jar-fields.mjs');
