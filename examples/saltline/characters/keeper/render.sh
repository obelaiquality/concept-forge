#!/bin/sh
cd "$(dirname "$0")" && node build.mjs >/dev/null && cd ../../../.. && for v in front side back; do node scripts/forge.mjs run examples/saltline/characters/keeper/$v.scene.json --force 2>&1 | tail -1; node scripts/metrics.mjs file examples/saltline/out/keeper-$v.png --style realism --kind sprite --concept examples/saltline; done
