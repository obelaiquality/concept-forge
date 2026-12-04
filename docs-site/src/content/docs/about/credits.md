---
title: Credits and licence
description: The drawing-mcp engine, the one patch to it, the original examples, the site's tools and fonts, and the project licence.
---

## drawing-mcp

concept-forge draws with [drawing-mcp](https://github.com/gogoymh/drawing-mcp) by gogoymh, an MCP server that gives an agent a paint app with layers, brushes, blend modes and SVG export. It is MIT licensed, copyright 2026 gogoymh.

`vendor/drawing-mcp` is the `src/` folder of that project at commit `5979a2d`, plus its LICENSE, README and package.json. Its examples, tests and contributor files are left out. The licence text is in `vendor/drawing-mcp/LICENSE`.

### The one patch

The patch is in `src/text.js` and is recorded in [`vendor/PATCHES.md`](https://github.com/obelaiquality/concept-forge/blob/main/vendor/PATCHES.md). The vector glyphs `2`, `3` and `?` had their upper arc under the bowl instead of over it. With the vector text engine (or on Linux without `rsvg-convert`), `2` drew as a mirrored hook and `3` read as `5`, so panel number `3.1` rendered as `5.1`. The patch sweeps the arc over the top. It is worth reporting upstream.

## Examples

All characters, sets and stories in the four example packs are original.

## This site

The site is built with [Astro Starlight](https://starlight.astro.build/) (MIT). Headings use Fredoka and text uses Nunito Sans, both under the SIL Open Font Licence, served through Fontsource.

## Licence

concept-forge is MIT, see LICENSE.
