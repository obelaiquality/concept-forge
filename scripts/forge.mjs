#!/usr/bin/env node
// concept-forge: a tiny build system for drawing-mcp scenes.
//
// A scene is a JSON file: { canvas, steps, save }. Each step is one drawing-mcp tool call
// ({ "tool": "stroke", ...args }). The runner spawns the drawing-mcp server over stdio,
// runs the steps in order, and writes the outputs. Scenes can load the PNG output of
// other scenes (load_image), so a storyboard board depends on its panels, and a panel
// depends on its character assets. `build` orders scenes by those edges and skips a
// scene when its content hash has not changed.
//
// Usage:
//   node scripts/forge.mjs run   <scene.json> [--views] [--force]
//   node scripts/forge.mjs build <dir>        [--views] [--force] [--jobs N] [--no-gen]
//        (build first runs scripts/gen.mjs for every concept.json under <dir>)
//   node scripts/forge.mjs lint  <dir|scene.json>
//   node scripts/forge.mjs tools               (list tool names and required args)
//
// Extra step forms (handled by the runner, not the server):
//   { "use": "parts/hero.steps.json", "dx": 0, "dy": 0, "s": 1 }  inline steps from another file;
//        dx/dy/s move and scale every coordinate in the inlined steps (points, x/y, shapes, sizes).
//   { "tool": "view_canvas", ..., "saveAs": "views/check.png" }      keep a view image for review.
//   { "note": "any text" }                                          ignored; a comment.
// Zero dependencies. Node >= 18. Works on macOS, Linux and Windows.

import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, resolve, relative, join, basename, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SERVER = process.env.FORGE_DRAWING_MCP || join(ROOT, 'vendor', 'drawing-mcp', 'src', 'server.js');
// The cache key covers the drawing engine and this runner: a change to either rebuilds everything.
const SERVER_VERSION = hashFiles(['tools.js', 'canvas.js', 'text.js', 'svg.js', 'png.js', 'gif.js', 'curves.js', 'color.js', 'procedural.js', 'pose.js', 'recorder.js', 'video.js', 'webp.js', 'preview.js', 'server.js', 'tile-captions.js'].map((f) => join(dirname(SERVER), f)).concat(fileURLToPath(import.meta.url))).slice(0, 12);

// ---------- MCP client ----------
export async function connect({ cwd }) {
  const proc = spawn(process.execPath, [SERVER], {
    cwd,
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, DRAWING_MCP_PREVIEW: process.env.DRAWING_MCP_PREVIEW ?? '0', DRAWING_MCP_AUTO_VIEW: '0', DRAWING_MCP_TEXT_ENGINE: process.env.DRAWING_MCP_TEXT_ENGINE ?? 'vector' },
  });
  let stderr = '';
  proc.stderr.on('data', (d) => { stderr += d; if (stderr.length > 20000) stderr = stderr.slice(-20000); });
  const pending = new Map();
  let id = 0;
  const send = (m) => proc.stdin.write(JSON.stringify(m) + '\n');
  createInterface({ input: proc.stdout }).on('line', (line) => {
    let msg; try { msg = JSON.parse(line); } catch { return; }
    if (msg.method && msg.id !== undefined) send({ jsonrpc: '2.0', id: msg.id, result: {} });
    else if (pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  });
  const exited = new Promise((r) => proc.on('exit', (code) => r(code)));
  const rpc = (method, params) => Promise.race([
    new Promise((res) => { const i = ++id; pending.set(i, res); send({ jsonrpc: '2.0', id: i, method, params }); }),
    exited.then((code) => { throw new Error(`drawing-mcp exited (${code}): ${stderr.slice(-800)}`); }),
  ]);
  await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'concept-forge', version: '1' } });
  send({ jsonrpc: '2.0', method: 'notifications/initialized' });
  return {
    call: async (name, args) => {
      const msg = await rpc('tools/call', { name, arguments: args });
      if (msg.error) return { isError: true, content: [{ type: 'text', text: msg.error.message }] };
      return msg.result;
    },
    tools: async () => (await rpc('tools/list', {})).result.tools,
    close: () => proc.kill(),
  };
}

// ---------- scene loading ----------
const POINT_KEYS = new Set(['points', 'polygon', 'anchor', 'center', 'start', 'end', 'p0', 'p1', 'p2', 'p3', 'control', 'controls', 'target']);
const XKEYS = new Set(['x', 'cx', 'x0', 'x1', 'x2']);
const YKEYS = new Set(['y', 'cy', 'y0', 'y1', 'y2']);
const SIZEKEYS = new Set(['size', 'width', 'height', 'w', 'h', 'r', 'r0', 'rx', 'ry', 'radius', 'innerRadius', 'outerRadius', 'length', 'spacing', 'thickness', 'fontSize']);

// Move and scale an inlined step: every coordinate gets p*s + d. Only a fixed key set is
// touched, so colours, seeds and opacities stay as they are.
function placeStep(v, t, key) {
  if (Array.isArray(v)) {
    if (POINT_KEYS.has(key) || key === '__pt') {
      // a point [x, y(, p)] or a list of points
      if (v.length >= 2 && typeof v[0] === 'number' && typeof v[1] === 'number')
        return [v[0] * t.s + t.dx, v[1] * t.s + t.dy, ...v.slice(2)];
      return v.map((p) => placeStep(p, t, '__pt'));
    }
    return v.map((p) => placeStep(p, t, key));
  }
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, val] of Object.entries(v)) {
      if (typeof val === 'number' && XKEYS.has(k)) o[k] = val * t.s + t.dx;
      else if (typeof val === 'number' && YKEYS.has(k)) o[k] = val * t.s + t.dy;
      else if (typeof val === 'number' && SIZEKEYS.has(k) && t.s !== 1) o[k] = val * t.s;
      else o[k] = placeStep(val, t, k);
    }
    return o;
  }
  return v;
}

// Rename the layers an inlined part uses, so two copies of a part can live in one scene.
const LAYER_KEYS = ['layer', 'targetLayer', 'referenceLayer', 'above', 'below'];
function prefixLayers(st, prefix) {
  const o = { ...st };
  const p = (v) => (typeof v === 'string' && v !== 'all' && v !== 'Background' ? prefix + v : v);
  for (const k of LAYER_KEYS) if (k in o) o[k] = p(o[k]);
  if (o.tool === 'add_layer' && o.name) o.name = p(o.name);
  if (Array.isArray(o.except)) o.except = o.except.map(p);
  return o;
}

function expandSteps(steps, baseDir, t, seen, deps) {
  const out = [];
  for (const step of steps) {
    if (step.note !== undefined && Object.keys(step).length === 1) continue;
    if (step.use) {
      const file = resolve(baseDir, step.use);
      if (seen.has(file)) throw new Error(`include cycle at ${file}`);
      deps.add(file);
      const inner = JSON.parse(readFileSync(file, 'utf8'));
      const list = Array.isArray(inner) ? inner : inner.steps;
      const s = (step.s ?? 1) * t.s;
      const nt = { s, dx: (step.dx ?? 0) * t.s + t.dx, dy: (step.dy ?? 0) * t.s + t.dy };
      let inner2 = expandSteps(list, dirname(file), nt, new Set([...seen, file]), deps);
      if (step.prefix) inner2 = inner2.map((st) => prefixLayers(st, step.prefix));
      out.push(...inner2);
      continue;
    }
    out.push(t.s === 1 && t.dx === 0 && t.dy === 0 ? step : placeStep(step, t, ''));
  }
  return out;
}

export function loadScene(file) {
  const path = resolve(file);
  const scene = JSON.parse(readFileSync(path, 'utf8'));
  const dir = dirname(path);
  const deps = new Set([path]);
  const steps = expandSteps(scene.steps || [], dir, { s: 1, dx: 0, dy: 0 }, new Set([path]), deps);
  const inputs = steps.filter((s) => s.tool === 'load_image').map((s) => resolve(dir, s.path));
  const hardInputs = steps.filter((s) => s.tool === 'load_image' && !s.placeholder).map((s) => resolve(dir, s.path));
  const outputs = [];
  for (const s of steps) if (/^save_/.test(s.tool) && s.path) outputs.push(resolve(dir, s.path));
  for (const k of ['png', 'svg', 'timelapse', 'animation']) if (scene.save?.[k]) outputs.push(resolve(dir, scene.save[k]));
  return { path, dir, scene, steps, deps: [...deps], inputs, hardInputs, outputs };
}

// ---------- run ----------
function hashFiles(files) {
  const h = createHash('sha256');
  for (const f of files) { h.update(f.split(sep).join('/')); h.update(existsSync(f) ? readFileSync(f) : 'missing'); }
  return h.digest('hex');
}
const stampFile = (s) => join(s.dir, '.forge', basename(s.path, '.json') + '.stamp.json');
const keyOf = (s) => hashFiles([...s.deps, ...s.inputs]) + ':' + SERVER_VERSION;

export async function runScene(s, { views = false, force = false, log = console.log } = {}) {
  const key = keyOf(s);
  const stamp = stampFile(s);
  if (!force && existsSync(stamp) && s.outputs.every(existsSync)) {
    try { if (JSON.parse(readFileSync(stamp, 'utf8')).key === key) { log(`= ${rel(s.path)} (cached)`); return { cached: true }; } } catch {}
  }
  for (const i of s.hardInputs) if (!existsSync(i)) throw new Error(`${rel(s.path)}: input ${rel(i)} does not exist (build the scene that makes it first)`);
  const t0 = Date.now();
  const c = await connect({ cwd: s.dir });
  const counts = {};
  const warnings = [];
  try {
    const canvas = s.scene.canvas || { width: 1024, height: 768 };
    const animation = s.scene.animation;
    if (animation && (!Number.isInteger(animation.frames) || animation.frames < 1 || !Number.isInteger(animation.fps) || animation.fps < 1))
      throw new Error('animation requires positive integer frames and fps');
    if (s.scene.save?.animation && !animation) throw new Error('save.animation requires an animation scene');
    const all = [animation ? { ...canvas, ...animation, tool: 'new_animation' } : { tool: 'new_canvas', ...canvas }, ...s.steps];
    for (const o of s.outputs) mkdirSync(dirname(o), { recursive: true });
    if (s.scene.save?.animation) all.push({ ...s.scene.save.animationOptions, tool: 'save_animation', path: s.scene.save.animation });
    if (s.scene.save?.png) all.push({ tool: 'save_canvas', path: s.scene.save.png });
    if (s.scene.save?.svg) all.push({ tool: 'save_svg', path: s.scene.save.svg, ...(s.scene.save.svgOptions || {}) });
    if (s.scene.save?.timelapse) all.push({ tool: 'save_timelapse', path: s.scene.save.timelapse, ...(s.scene.save.timelapseOptions || {}) });
    let vi = 0;
    for (let i = 0; i < all.length; i++) {
      const { tool, saveAs, above, below, placeholder, ...args } = all[i];
      if (!tool) throw new Error(`step ${i} has no "tool"`);
      // load_image with placeholder:true and a missing file draws a labelled grey box instead,
      // so a board or sheet can be built and reviewed before every asset exists.
      if (tool === 'load_image' && placeholder && !existsSync(resolve(s.dir, args.path))) {
        const w = args.width || 200, h = args.height || 200, x = args.x || 0, y = args.y || 0;
        const L = args.layer || 'placeholders';
        await c.call('add_layer', { name: L }).catch(() => {});
        await c.call('move_layer', { layer: L, to: 'top' });
        await c.call('draw_gradient', { layer: L, shape: 'rectangle', x, y, width: w, height: h, color: '#d9d4c7' });
        await c.call('stroke', { layer: L, brush: 'dashed', size: 3, color: '#8a8273', shape: 'rectangle', x: x + 4, y: y + 4, width: w - 8, height: h - 8 });
        await c.call('draw_text', { layer: L, text: 'TODO ' + basename(args.path), x: x + w / 2, y: y + h / 2 - 10, size: Math.max(10, Math.min(20, w / 12)), align: 'center', color: '#6b6356' });
        warnings.push(`placeholder for missing ${args.path}`);
        counts.placeholder = (counts.placeholder || 0) + 1;
        continue;
      }
      if (tool === 'move_layer' && (args.to === 'bottom' || args.to === 0))
        throw new Error(`${rel(s.path)} step ${i - 1}: move_layer to the bottom hides the layer under the Background. Use below:"<part layer>" instead.`);
      const r = await c.call(tool, tool === 'move_layer' ? { ...args, ...(above && { above }), ...(below && { below }) } : args);
      // add_layer normally goes above the ACTIVE layer. Scenes are easier to reason about when a new
      // layer goes on top, or exactly above/below a named layer, so the runner places it.
      if (tool === 'add_layer' && !r?.isError && args.name) {
        const place = above ? { above } : below ? { below } : { to: 'top' };
        const m = await c.call('move_layer', { layer: args.name, ...place });
        if (m?.isError) throw new Error(`${rel(s.path)} step ${i - 1}: could not place layer "${args.name}": ${m.content?.[0]?.text}`);
      }
      counts[tool] = (counts[tool] || 0) + 1;
      const text = (r?.content || []).filter((x) => x.type === 'text').map((x) => x.text).join('\n');
      if (r?.isError) {
        throw new Error(`${rel(s.path)} step ${i - 1} (${tool}) failed: ${text.slice(0, 600)}\nargs: ${JSON.stringify(args).slice(0, 400)}`);
      }
      if (/spill|reached all four|warning/i.test(text)) warnings.push(`step ${i - 1} ${tool}: ${text.split('\n')[0].slice(0, 200)}`);
      const imgs = (r?.content || []).filter((x) => x.type === 'image');
      if (imgs.length && (saveAs || views)) {
        const out = saveAs ? resolve(s.dir, saveAs) : join(s.dir, '.forge', 'views', `${basename(s.path, '.json')}-${String(++vi).padStart(2, '0')}-${tool}.png`);
        mkdirSync(dirname(out), { recursive: true });
        writeFileSync(out, Buffer.from(imgs[0].data, 'base64'));
      }
    }
    // Guard: paint on a layer under the Background never shows. Fail loudly instead of shipping it.
    const ll = (await c.call('list_layers', {}))?.content?.[0]?.text || '';
    const rows = [...ll.matchAll(/^[^\d]*(\d+): (.+?)\s*$/gm)].map((m) => ({ i: Number(m[1]), name: m[2].replace(/ \(.*$/, '') }));
    const bg = rows.find((r) => r.name === 'Background');
    const under = bg ? rows.filter((r) => r.i < bg.i).map((r) => r.name) : [];
    if (under.length) throw new Error(`${rel(s.path)}: layers under the Background will not show: ${under.join(', ')}`);
    if (rows.length > 28) warnings.push(`${rows.length} layers (cap is 32): merge parts`);
    for (const o of s.outputs) if (!existsSync(o)) throw new Error(`Expected output missing: ${rel(o)}`);
  } finally { c.close(); }
  const ms = Date.now() - t0;
  mkdirSync(dirname(stamp), { recursive: true });
  writeFileSync(stamp, JSON.stringify({ key, ms, steps: s.steps.length, counts, warnings, outputs: s.outputs.map(rel) }, null, 2));
  log(`+ ${rel(s.path)}  ${s.steps.length} steps  ${ms} ms${warnings.length ? `  (${warnings.length} warnings)` : ''}`);
  for (const w of warnings) log(`    ! ${w}`);
  return { cached: false, ms, counts, warnings };
}

// ---------- build graph ----------
function findScenes(dir) {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      if (e.startsWith('.') || e === 'node_modules' || e === 'vendor') continue;
      const p = join(d, e);
      if (statSync(p).isDirectory()) walk(p);
      else if (e.endsWith('.scene.json')) out.push(p);
    }
  };
  walk(resolve(dir));
  return out.sort();
}

export function plan(dir) {
  const scenes = findScenes(dir).map(loadScene);
  const producer = new Map();
  for (const s of scenes) for (const o of s.outputs) producer.set(o, s);
  const edges = new Map(scenes.map((s) => [s, new Set()]));
  for (const s of scenes) for (const i of s.inputs) { const p = producer.get(i); if (p && p !== s) edges.get(s).add(p); }
  const order = [], state = new Map();
  const visit = (s, stack) => {
    if (state.get(s) === 2) return;
    if (state.get(s) === 1) throw new Error(`dependency cycle: ${[...stack, s].map((x) => rel(x.path)).join(' -> ')}`);
    state.set(s, 1);
    for (const d of edges.get(s)) visit(d, [...stack, s]);
    state.set(s, 2); order.push(s);
  };
  for (const s of scenes) visit(s, []);
  return { order, edges };
}

async function build(dir, opts) {
  // Generated scenes come from concept.json: refresh them first (unchanged files are left alone,
  // so their cache keys stay stable).
  if (!opts.noGen) {
    const { genConcept } = await import('./gen.mjs');
    const concepts = [];
    const walk = (d) => { for (const e of readdirSync(d)) { if (e.startsWith('.') || e === 'node_modules' || e === 'vendor') continue; const p = join(d, e); if (statSync(p).isDirectory()) walk(p); else if (e === 'concept.json') concepts.push(d); } };
    walk(resolve(dir));
    for (const c of concepts) await genConcept(c, { log: () => {} });
  }
  const { order, edges } = plan(dir);
  const jobs = Math.max(1, opts.jobs || 4);
  const done = new Map(); // scene -> promise
  const t0 = Date.now();
  let built = 0, cached = 0;
  const failures = [];
  const runOne = (s) => {
    if (done.has(s)) return done.get(s);
    const p = (async () => {
      await Promise.all([...edges.get(s)].map(runOne));
      await slot.acquire();
      try { const r = await runScene(s, opts); r.cached ? cached++ : built++; }
      catch (e) { failures.push(e.message); throw e; }
      finally { slot.release(); }
    })();
    done.set(s, p);
    return p;
  };
  const slot = semaphore(jobs);
  await Promise.allSettled(order.map(runOne));
  console.log(`\n${order.length} scenes: ${built} built, ${cached} cached, ${failures.length} failed in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (failures.length) { for (const f of failures) console.error('\nFAIL ' + f); process.exitCode = 1; }
}

function semaphore(n) {
  let free = n; const q = [];
  return { acquire: () => free > 0 ? (free--, Promise.resolve()) : new Promise((r) => q.push(r)), release: () => { const r = q.shift(); r ? r() : free++; } };
}

// ---------- lint ----------
async function lint(target) {
  const files = target.endsWith('.json') ? [resolve(target)] : findScenes(target);
  const c = await connect({ cwd: ROOT });
  const tools = new Map((await c.tools()).map((t) => [t.name, t.inputSchema]));
  c.close();
  let problems = 0;
  for (const f of files) {
    let s;
    try { s = loadScene(f); } catch (e) { console.log(`${rel(f)}: ${e.message}`); problems++; continue; }
    s.steps.forEach((st, i) => {
      const schema = tools.get(st.tool);
      if (!schema) { console.log(`${rel(f)} step ${i}: unknown tool "${st.tool}"`); problems++; return; }
      for (const r of schema.required || []) if (st[r] === undefined) { console.log(`${rel(f)} step ${i} (${st.tool}): missing "${r}"`); problems++; }
      for (const k of Object.keys(st)) if (k !== 'tool' && k !== 'saveAs' && schema.properties && !(k in schema.properties) && schema.additionalProperties === false) { console.log(`${rel(f)} step ${i} (${st.tool}): unknown arg "${k}"`); problems++; }
      if (st.tool === 'batch' && st.steps?.length > 250) { console.log(`${rel(f)} step ${i}: batch over 250 steps`); problems++; }
    });
  }
  try { plan(target.endsWith('.json') ? dirname(resolve(target)) : target); } catch (e) { console.log(e.message); problems++; }
  console.log(`${files.length} scenes, ${problems} problems`);
  if (problems) process.exitCode = 1;
}

const rel = (p) => relative(process.cwd(), p) || p;

// ---------- cli ----------
const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [cmd, target, ...rest] = process.argv.slice(2);
  const opts = { views: rest.includes('--views'), force: rest.includes('--force'), noGen: rest.includes('--no-gen'), jobs: Number(rest[rest.indexOf('--jobs') + 1]) || 4 };
  const main = async () => {
    if (cmd === 'run' && target) await runScene(loadScene(target), opts);
    else if (cmd === 'build' && target) await build(target, opts);
    else if (cmd === 'lint' && target) await lint(target);
    else if (cmd === 'tools') {
      const c = await connect({ cwd: ROOT });
      for (const t of await c.tools()) console.log(`${t.name}(${(t.inputSchema.required || []).join(', ')})`);
      c.close();
    } else {
      console.log('usage: forge.mjs run <scene.json> | build <dir> | lint <dir|scene.json> | tools   [--views] [--force] [--jobs N]');
      process.exitCode = 2;
    }
  };
  main().catch((e) => { console.error(e.message); process.exitCode = 1; });
}
