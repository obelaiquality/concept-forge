// Regenerates sets/*.scene.json. Run: node build.mjs, then forge build.
await import('./sunken-street.mjs');
try { await import('./lamp-hall.mjs'); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
