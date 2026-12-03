# Patches to vendored drawing-mcp

Base: gogoymh/drawing-mcp commit `5979a2d` (2 Dec 2026), `src/` only, plus LICENSE, README and package.json. `examples/`, `test/`, `CLAUDE.md` and `AGENTS.md` are left out.

| File | Change | Why |
|---|---|---|
| `src/text.js` | Vector glyphs `2`, `3` and `?`: the upper arc now sweeps over the top of the bowl (`200 -> 395`, `210 -> 450`, `200 -> 405`) instead of under it (`200 -> 35`, `210 -> 90`, `200 -> 45`). | With `DRAWING_MCP_TEXT_ENGINE=vector` (or on Linux without `rsvg-convert`), `2` drew as a mirrored hook and `3` read as `5`, so panel numbers such as `3.1` rendered as `5.1`. Found by reading the first generated storyboard board. Worth reporting upstream. |
