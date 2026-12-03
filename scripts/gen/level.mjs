// Level design sheet generator: one scene per level (gen/level-<id>.scene.json -> ../out/level-<id>.png).
// Interface: generate(concept, dir) -> [{ file, scene }]. Fails loudly when the level does not solve.
import { solve, corners, CELL } from '../lib/level.mjs';
import { stepColors } from './board.mjs';
import * as K from '../lib/kit-real.mjs';

const W = 1920;
const FONT = 'round';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };

const STEP_DEF = {
  ki: { names: ['rain', 'sky'], fb: '#5cc8f2', gloss: 'KI' },
  sho: { names: ['gold', 'sand'], fb: '#f2c14e', gloss: 'SHO' },
  ten: { names: ['thistle'], fb: '#9a62b3', gloss: 'TEN' },
  ketsu: { names: ['moss', 'leaf'], fb: '#7bbf5a', gloss: 'KETSU' },
};
// Zone colours per story structure: the pilot's named hues when the palette has them, else distinct
// palette hues in step order (stepColors in board.mjs).
const STRUCTURES = [['ki', 'sho', 'ten', 'ketsu'], ['act1', 'act2', 'act3'], ['you', 'need', 'go', 'search', 'find', 'take', 'return', 'change']];
const STEP_CACHE = new Map();
const stepColor = (pal, step) => {
  const list = STRUCTURES.find((l) => l.includes(step));
  if (!list) return STEP_DEF[step]?.fb || '#d9774b';
  const key = list.join(',');
  if (!STEP_CACHE.has(pal)) STEP_CACHE.set(pal, new Map());
  const per = STEP_CACHE.get(pal);
  if (!per.has(key)) per.set(key, stepColors({ palette: pal }, list.length, list.map((st) => STEP_DEF[st]?.names || [])));
  return per.get(key)[list.indexOf(step)];
};
const stepTag = (step) => (STEP_DEF[step]?.gloss || String(step).toUpperCase());

// Fixed map legend colours (research/04-level-design.md section 10).
const C = {
  floor: '#F2E8CF', wall: '#3D3D3D', water: '#5AA9E6', start: '#2E9E4F', goal: '#F2B705', crit: '#E63946',
  opt: '#8E8E8E', land: '#7B2CBF', enemy: '#D00000', hazard: '#E4572E', key: '#F2B705', lock: '#8D5524',
  reward: '#FF8FAB', secret: '#00B4D8', teach: '#FFD166', sight: '#7B2CBF',
  pit: '#1B1B24', crate: '#C9A66B', tall: '#6B4F3A', kzone: '#F4A261',
};

// Text wrapping. The 'round' font is close to monospace, about 0.62 em per glyph; 0.63 leaves a margin.
const CHAR_EM = 0.63;
const wrapText = (str, size, width, maxLines = Infinity) => {
  const per = Math.max(4, Math.floor(width / (size * CHAR_EM)));
  const lines = [];
  for (const para of String(str ?? '').split('\n')) {
    let cur = '';
    for (let word of para.split(/\s+/).filter(Boolean)) {
      while (word.length > per) { // break an over-long word
        if (cur) { lines.push(cur); cur = ''; }
        lines.push(word.slice(0, per - 1) + '-'); word = word.slice(per - 1);
      }
      if (!cur) cur = word;
      else if ((cur + ' ' + word).length <= per) cur += ' ' + word;
      else { lines.push(cur); cur = word; }
    }
    if (cur) lines.push(cur);
  }
  if (lines.length > maxLines) {
    const keep = lines.slice(0, maxLines);
    const last = keep[maxLines - 1];
    keep[maxLines - 1] = (last.length > per - 2 ? last.slice(0, per - 2).trimEnd() : last) + '..';
    return keep;
  }
  return lines;
};

export function generate(concept, dir) {
  const out = [];
  for (const level of concept.levels || []) out.push({ file: `gen/level-${level.id}.scene.json`, scene: sheet(concept, level) });
  return out;
}

function sheet(concept, level) {
  const pal = concept.palette;
  const INK = pal.ink, PAPER = pal.paper;
  const PANEL = mix(PAPER, '#ffffff', 0.55);
  const PAPER_D = mix(PAPER, INK, 0.1);

  const res = solve(level);
  if (!res.ok) throw new Error(`level ${level.id} does not solve: ${res.errors.join('; ')}`);
  const g = res.grid;
  const zones = level.zones || [];

  // ---- layout ----
  // realism: a label lane above the map frame (zone pills no longer sit on the map), a taller beat strip
  const R = concept.style === 'realism';
  const H = R ? 1200 : 1080; // realism: a taller page, so the map, the beat strip and the notes each get room
  const KEY = pal.dusk_horizon || '#f0a35e', FILLC = pal.dusk_sky || '#4d6a8f', FILLS = pal.dusk_sky_shade || '#2f405f', HAZE = pal.haze || '#c7b8a8';
  const LIGHT = [W, 0];
  const LV = [-0.8, 0.6]; // key vector: shadows run down-left
  const rgba = (col, a) => [...hex(col), a];
  const mapX = 40, mapTop = R ? 192 : 140, stripH = R ? 216 : 150;
  const PAD = R ? 16 : 0; // realism: a ring of sea around the grid, so the beacon never sits on the frame edge
  const availW = 1260, availH = R ? H - 24 - (stripH + 8) - (PAD + 10) - mapTop : H - 40 - stripH - 16 - mapTop;
  const c = Math.floor(Math.min(availW / g.w, availH / g.h));
  const mapW = c * g.w, mapH = c * g.h;
  const ox = R ? mapX + PAD : mapX + Math.floor((availW - mapW) / 2), oy = mapTop;
  const fx = ox - (R ? PAD : 12), fy = oy - (R ? PAD : 14), fw = mapW + (R ? 2 * PAD : 20), fh = mapH + (R ? 2 * PAD : 20); // map frame
  const cx = (x) => ox + x * c + c / 2, cy = (y) => oy + y * c + c / 2;
  const stripY = oy + mapH + (R ? PAD + 10 : 18), stripBottom = R ? H - 24 : H - 36;
  const px = R ? fx + fw + 36 : 1340, pw = R ? W - 40 - px : 540; // realism: the side panels sit against the map, no empty gutter

  const steps = [];
  const layers = {};
  const L = (name, opts = {}) => { if (!layers[name]) { layers[name] = 1; steps.push({ tool: 'add_layer', name, ...opts }); } return name; };
  const rect = (layer, x, y, w, h, color, extra = {}) => steps.push({ tool: 'draw_gradient', layer, shape: 'rectangle', x, y, width: w, height: h, color, ...extra });
  const rrect = (layer, x, y, w, h, r, color, extra = {}) => steps.push({ tool: 'draw_gradient', layer, shape: 'rounded_rectangle', x, y, width: w, height: h, radius: r, color, ...extra });
  const ell = (layer, x, y, r, color) => steps.push({ tool: 'draw_gradient', layer, shape: 'ellipse', cx: x, cy: y, rx: r, ry: r, color });
  const poly = (layer, points, color, extra = {}) => steps.push({ tool: 'draw_gradient', layer, shape: 'polygon', points, color, ...extra });
  // realism: outlines are thin and soft; only the focus (critical path, goal, peak) keeps a hard edge
  const outline = (layer, shape, geo, color, size, extra = {}) => steps.push({ tool: 'stroke', layer, brush: 'pen', size: R ? Math.max(1.2, size * 0.5) : size, color, shape, ...geo, ...(R ? { opacity: 0.55 } : {}), ...extra });
  const rpts = (x, y, w, h, r) => K.roundedBoxPts(x, y, w, h, r, 6);
  const lin = (layer, x0, y0, x1, y1, pts, stops, extra = {}) => steps.push({ tool: 'draw_gradient', layer, type: 'linear', x0, y0, x1, y1, shape: 'polygon', points: pts, stops, ...extra });
  const polyFill = (layer, pts, color, extra = {}) => steps.push({ tool: 'draw_gradient', layer, shape: 'polygon', points: pts, color, ...extra });
  const bevelRect = (layer, x, y, w, h, o = {}) => { // lit edges toward the top-right, dark edges away
    const lit = mix('#ffffff', KEY, 0.35), dk = mix(INK, FILLS, 0.4), r = o.r ?? 4;
    if (o.top !== false) steps.push({ tool: 'stroke', layer, brush: 'pen', size: o.size || 2, color: lit, opacity: o.hl ?? 0.75, points: [[x + r, y + 1], [x + w - r, y + 1]] });
    if (o.right !== false) steps.push({ tool: 'stroke', layer, brush: 'pen', size: o.size || 2, color: lit, opacity: (o.hl ?? 0.75) * 0.85, points: [[x + w - 1, y + r], [x + w - 1, y + h - r]] });
    if (o.bottom !== false) steps.push({ tool: 'stroke', layer, brush: 'pen', size: o.size || 2, color: dk, opacity: o.dk ?? 0.5, points: [[x + r, y + h - 1], [x + w - r, y + h - 1]] });
    if (o.left !== false) steps.push({ tool: 'stroke', layer, brush: 'pen', size: o.size || 2, color: dk, opacity: (o.dk ?? 0.5) * 0.8, points: [[x + 1, y + r], [x + 1, y + h - r]] });
  };
  const slab = (x, y, w, h, r, top, bot, sh = 1) => { // lit slab with a soft two-layer cast shadow down-left
    polyFill('sh-far', rpts(x - 16 * sh, y + 20 * sh, w, h, r), '#7d7890');
    polyFill('sh-near', rpts(x - 5 * sh, y + 7 * sh, w, h, r), '#3c3648', { opacity: 0.75 });
    lin('ui', x + w, y, x, y + h, rpts(x, y, w, h, r), [{ offset: 0, color: top }, { offset: 1, color: bot }]);
    bevelRect('ui', x, y, w, h, { r, size: 3 });
  };
  const text = (layer, t, x, y, size, color, extra = {}) => {
    const { prose, ...rest } = extra;
    let s = String(t);
    const font = rest.font || FONT;
    steps.push({ tool: 'draw_text', layer, text: s, x, y, size, ...rest, font, color });
  };
  // centred glyph: y is the text top, so shift up by ~0.5 em
  const glyph = (layer, t, x, y, size, color) => { const d = /\d/.test(t); const sz = d ? Math.round(size * 0.82) : size; return text(layer, t, x, y - sz * 0.52, sz, color, { align: 'center' }); };
  const panel = (x, y, w, h, r = 16, fill = PANEL) => {
    if (R) {
      slab(x, y, w, h, r, mix(fill, '#fff1d4', 0.6), mix(fill, FILLC, 0.1), 0.7);
      outline('ui', 'rounded_rectangle', { x, y, width: w, height: h, radius: r }, INK, 2, { opacity: 0.35 });
      return;
    }
    rrect('ui', x + 5, y + 6, w, h, r, INK, { opacity: 0.22 });
    rrect('ui', x, y, w, h, r, fill);
    outline('ui', 'rounded_rectangle', { x, y, width: w, height: h, radius: r }, INK, 3);
  };

  const texLayers = [];
  if (R) {
    L('sh-far', { blendMode: 'multiply' }); L('sh-near', { blendMode: 'multiply' });
    for (const n of ['grid', 'floor']) L(n);
    L('tex-floor', { blendMode: 'soft_light', clipToBelow: true, opacity: 0.85 });
    for (const n of ['kfloor', 'pool', 'pits', 'zones', 'water', 'haze']) L(n);
    L('wallsh', { blendMode: 'multiply' });
    for (const n of ['walls', 'hazards', 'cover', 'paths', 'objects', 'objtext', 'sights', 'beats', 'beattext', 'zonelbl', 'ui', 'uitext']) L(n);
    L('glow', { blendMode: 'screen' }); L('cool', { blendMode: 'multiply' }); L('grain', { blendMode: 'overlay', opacity: 0.08 });
  } else for (const n of ['grid', 'floor', 'kfloor', 'pits', 'zones', 'walls', 'water', 'hazards', 'paths', 'objects', 'objtext', 'sights', 'beats', 'beattext', 'zonelbl', 'ui', 'uitext']) L(n);
  steps.find((s) => s.name === 'zones').opacity = R ? 0.18 : 0.3;
  steps.find((s) => s.name === 'grid').opacity = 0.35;

  // ---- map base ----
  if (R) {
    polyFill('sh-far', rpts(fx - 16, fy + 20, fw, fh, 18), '#7d7890');
    polyFill('sh-near', rpts(fx - 5, fy + 7, fw, fh, 18), '#3c3648', { opacity: 0.75 });
    lin('floor', fx + fw, fy, fx, fy + fh, rpts(fx, fy, fw, fh, 18), [{ offset: 0, color: mix(C.water, '#fff1d4', 0.2) }, { offset: 1, color: mix(C.water, FILLS, 0.5) }]); // the sea ring
  } else {
  rrect('floor', ox - 10, oy - 10, mapW + 20, mapH + 20, 18, INK, { opacity: 0.25 });
  rrect('floor', ox - 12, oy - 14, mapW + 20, mapH + 20, 18, PAPER_D);
  }
  outline('ui', 'rounded_rectangle', { x: fx, y: fy, width: fw, height: fh, radius: 18 }, INK, 3);

  const runs = (pred) => {
    const r = [];
    for (let y = 0; y < g.h; y++) {
      let x = 0;
      while (x < g.w) {
        if (!pred(g.at(x, y))) { x++; continue; }
        let x2 = x; while (x2 + 1 < g.w && pred(g.at(x2 + 1, y))) x2++;
        r.push({ x, x2, y }); x = x2 + 1;
      }
    }
    return r;
  };
  const floorRuns = runs((ch) => !['#', '~', ' ', '_'].includes(ch));
  // realism: three clear value groups, act by act, light to dark toward the beacon (the beacon is the only bright thing in the last act)
  const ZF = [mix(PAPER, KEY, 0.14), mix(mix(pal.sand || '#6f7d84', PAPER, 0.6), KEY, 0.05), mix(mix(pal.sand_shade || '#3f4d5a', pal.sand || '#6f7d84', 0.45), PAPER, 0.12)];
  const zoneIdx = (cellX) => Math.max(0, zones.findIndex((z) => cellX >= z.x && cellX < z.x + z.w));
  const floorOf = (cellX) => ZF[Math.min(zoneIdx(cellX), ZF.length - 1)];
  for (const r of floorRuns) {
    if (R) { // within an act the floor still lifts toward the light (top-right) and cools away from it
      const t = ((r.x + r.x2) / 2 / g.w) * 0.5 + (1 - r.y / g.h) * 0.5;
      const base = floorOf((r.x + r.x2) >> 1);
      rect('floor', ox + r.x * c, oy + r.y * c, (r.x2 - r.x + 1) * c, c, mix(mix(base, FILLS, 0.16), mix(base, KEY, 0.12), t));
    } else rect('floor', ox + r.x * c, oy + r.y * c, (r.x2 - r.x + 1) * c, c, C.floor);
  }
  if (R) texLayers.push(['tex-floor', rpts(ox, oy, mapW, mapH, 2)]);
  // combat-zone floor tint
  // Cover (c, H) inside or beside an arena sits on the arena tint, not on bare cream.
  const kTint = (x, y) => {
    const ch = g.at(x, y);
    if (ch === 'K') return true;
    if (ch !== 'c' && ch !== 'H') return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && g.at(x + dx, y + dy) === 'K') return true;
    return false;
  };
  const kRuns = [];
  for (let y = 0; y < g.h; y++) {
    let x = 0;
    while (x < g.w) {
      if (!kTint(x, y)) { x++; continue; }
      let x2 = x; while (x2 + 1 < g.w && kTint(x2 + 1, y)) x2++;
      kRuns.push({ x, x2, y }); x = x2 + 1;
    }
  }
  for (const r of kRuns) rect('kfloor', ox + r.x * c, oy + r.y * c, (r.x2 - r.x + 1) * c, c, R ? mix(C.kzone, HAZE, 0.3) : C.kzone, { opacity: R ? 0.14 : 0.5 });
  if (R) { // arena surface: a poured slab pad (expansion joints, lit hairline on the key side), wet tide-pools that mirror the sky, soft shadow under the north wall, value falling off away from the beacon
    const ar = zones[1] || zones[0];
    if (ar) {
      const ax0 = ox + ar.x * c, ax1 = ox + (ar.x + ar.w + 18) * c, ay0 = oy + ar.y * c, ay1 = oy + (ar.y + ar.h) * c;
      const joints = [];
      for (let k = 0; k * 8 * c + ax0 < ax1; k++) { const jx = ax0 + 4 * c + k * 8 * c; if (jx < ax1 && g.at(Math.round((jx - ox) / c), ar.y + 2) !== '#') joints.push([[jx, ay0 + c], [jx, ay1 - c]]); }
      for (let k = 0; k * 8 * c + ay0 < ay1; k++) { const jy = ay0 + 4 * c + k * 8 * c; if (jy < ay1) joints.push([[ax0 + c, jy], [ax1 - c, jy]]); }
      steps.push({ tool: 'stroke', layer: 'kfloor', brush: 'pen', size: 2, color: mix(INK, FILLS, 0.4), opacity: 0.4, strokes: joints });
      steps.push({ tool: 'stroke', layer: 'kfloor', brush: 'pen', size: 1.2, color: '#fff1d4', opacity: 0.4, strokes: joints.map(([a, b]) => [[a[0] + 2, a[1] - 2], [b[0] + 2, b[1] - 2]]) });
      // wet pools, only on bare combat floor (no cover cell inside the footprint)
      const pools = [[24, 10, 4.2, 1.8], [33, 18, 3.4, 1.5], [27, 34, 4.6, 2], [40, 9, 3.6, 1.6], [37, 27, 3, 1.4], [47, 14, 3.8, 1.7], [49, 36, 4.2, 1.8], [30, 42, 3, 1.3], [53, 28, 3.4, 1.5]];
      for (const [pcx, pcy, prx, pry] of pools) {
        let clear = true;
        for (let yy = Math.floor(pcy - pry - 1); yy <= Math.ceil(pcy + pry + 1) && clear; yy++) for (let xx = Math.floor(pcx - prx - 1); xx <= Math.ceil(pcx + prx + 1); xx++) if (!['K', 'c', 'H'].includes(g.at(xx, yy))) { clear = false; break; }
        if (!clear) continue;
        const px0 = ox + pcx * c, py0 = oy + pcy * c, rx = prx * c, ry = pry * c;
        const blob = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, w = 1 + 0.16 * Math.sin(a * 3 + pcx) + 0.08 * Math.sin(a * 5 + pcy); blob.push([px0 + Math.cos(a) * rx * w, py0 + Math.sin(a) * ry * w]); }
        lin('pool', px0 + rx, py0 - ry, px0 - rx, py0 + ry, blob, [{ offset: 0, color: mix('#fff1d4', FILLC, 0.5) }, { offset: 0.4, color: mix(FILLC, FILLS, 0.55) }, { offset: 1, color: mix(INK, '#000000', 0.25) }], { opacity: 0.94 });
        steps.push({ tool: 'stroke', layer: 'pool', brush: 'pen', size: 2.2, color: '#fffaf0', opacity: 0.8, points: [[px0 + rx * 0.2, py0 - ry * 0.55], [px0 + rx * 0.75, py0 - ry * 0.3]] });
        steps.push({ tool: 'stroke', layer: 'pool', brush: 'pen', size: 1.2, color: mix(INK, FILLS, 0.4), opacity: 0.5, points: blob.slice(7, 14) });
      }
      // value falloff across the arena: cooler and darker at the far (left) end, lifting toward the beacon
      lin('haze', ax0, ay0, ax1 - 8 * c, ay0, [[ax0, ay0], [ax1, ay0], [ax1, ay1], [ax0, ay1]], [{ offset: 0, color: rgba(mix(FILLS, INK, 0.35), 95) }, { offset: 0.6, color: rgba(mix(FILLS, INK, 0.35), 30) }, { offset: 1, color: rgba(mix(FILLS, INK, 0.35), 0) }]);
      // the north wall shades the floor below it: dark at the foot, gone in about three cells
      lin('wallsh', ax0, ay0, ax0, ay0 + 4 * c, [[ax0 + c, ay0], [ax1 - 4 * c, ay0], [ax1 - 4 * c, ay0 + 4 * c], [ax0 + c, ay0 + 4 * c]], [{ offset: 0, color: rgba('#3c3a4e', 215) }, { offset: 1, color: rgba('#3c3a4e', 0) }]);
    }
  }
  // zone overlays (before walls so walls stay dark)
  for (const z of zones) {
    const col = stepColor(pal, z.step);
    rect('zones', ox + z.x * c, oy + z.y * c, z.w * c, z.h * c, col);
    outline('zonelbl', 'rectangle', { x: ox + z.x * c, y: oy + z.y * c, width: z.w * c, height: z.h * c }, mix(col, INK, 0.45), 3, { brush: 'dashed', ...(R ? { opacity: 0.3 } : {}) });
  }
  const HZ = mix(HAZE, '#fff1d4', 0.6);
  if (false) { // (replaced by the per-act floor value ramp above)
    zones.forEach((z, gi) => {
      const zx = ox + z.x * c, zy = oy + z.y * c, zw = z.w * c, zh = z.h * c, a0 = [0, 0.14, 0.28, 0.4][Math.min(gi, 3)] * 255, a1 = a0 + 30;
      lin('haze', zx, zy, zx + zw, zy, [[zx, zy], [zx + zw, zy], [zx + zw, zy + zh], [zx, zy + zh]], [{ offset: 0, color: rgba(HZ, a0) }, { offset: 1, color: rgba(HZ, a1) }]);
    });
  }
  // faint grid
  const gl = [];
  for (let x = 0; x <= g.w; x++) gl.push([[ox + x * c, oy], [ox + x * c, oy + mapH]]);
  for (let y = 0; y <= g.h; y++) gl.push([[ox, oy + y * c], [ox + mapW, oy + y * c]]);
  steps.push({ tool: 'stroke', layer: 'grid', brush: 'pen', size: 1, color: INK, strokes: gl });
  // walls
  for (const r of runs((ch) => ch === '#')) {
    const x = ox + r.x * c, y = oy + r.y * c, w = (r.x2 - r.x + 1) * c;
    if (R) { // lit block: top/right edges catch the sun when open, shadow falls down-left onto the floor
      lin('walls', x + w, y, x, y + c, rpts(x, y, w, c, 3), [{ offset: 0, color: mix(mix(INK, FILLS, 0.2), '#ffffff', 0.14) }, { offset: 1, color: mix(INK, FILLS, 0.3) }]);
      const open = (xx, yy) => g.at(xx, yy) !== '#';
      bevelRect('walls', x, y, w, c, { r: 2, size: 1.5, top: open(r.x, r.y - 1), right: open(r.x2 + 1, r.y), bottom: open(r.x, r.y + 1), left: open(r.x - 1, r.y), hl: 0.7, dk: 0.6 });
      polyFill('wallsh', rpts(x - c * 0.5, y + c * 0.6, w, c, 2), '#4c4a60', { opacity: 0.85 });
    } else {
    rrect('walls', x, y, w, c, 5, C.wall);
    outline('walls', 'rounded_rectangle', { x: x - 1, y: y - 1, width: w + 2, height: c + 2, radius: 6 }, mix(C.wall, INK, 0.5), 2, { opacity: 0.8 });
    }
  }
  // water with waves
  for (const r of runs((ch) => ch === '~')) {
    const x = ox + r.x * c, y = oy + r.y * c, w = (r.x2 - r.x + 1) * c;
    if (R) { // water lightens toward the sun and deepens toward the lower left
      const t = ((r.x + r.x2) / 2 / g.w) * 0.5 + (1 - r.y / g.h) * 0.5;
      rrect('water', x, y, w, c, 4, mix(mix(C.water, FILLS, 0.5), mix(C.water, '#fff1d4', 0.2), t));
    } else rrect('water', x, y, w, c, 4, C.water);
    const wave = (yy) => { const p = []; const n = Math.max(4, (r.x2 - r.x + 1) * 3); for (let i = 0; i <= n; i++) p.push([x + 8 + (w - 16) * i / n, yy + (i % 2 ? -4 : 4)]); return p; };
    steps.push({ tool: 'stroke', layer: 'water', brush: 'pen', size: 2, color: '#ffffff', opacity: R ? 0.3 : 0.8, smooth: true, points: wave(y + c * 0.33) });
    steps.push({ tool: 'stroke', layer: 'water', brush: 'pen', size: 2, color: '#ffffff', opacity: R ? 0.3 : 0.8, smooth: true, points: wave(y + c * 0.7) });
  }

  // ---- realism cells: door, jumpable gap (pit), low cover, high cover, combat floor ----
  // (x, y) is the cell centre, s the cell size. `vertical` turns a door bar to run up-down.
  const realism = (ch, x, y, s, layer, vertical = false) => {
    const x0 = x - s / 2, y0 = y - s / 2;
    if (ch === 'D') {
      const len = s * 0.9, th = Math.max(5, s * 0.2);
      const [bw, bh] = vertical ? [th, len] : [len, th];
      rrect(layer, x - bw / 2, y - bh / 2, bw, bh, 3, C.lock);
      outline(layer, 'rounded_rectangle', { x: x - bw / 2, y: y - bh / 2, width: bw, height: bh, radius: 3 }, INK, 2);
    } else if (ch === '_') {
      rect(layer, x0, y0, s, s, C.pit);
      const hatch = [];
      for (let t = s / 3; t < 2 * s; t += s / 3) { const a0 = Math.max(0, t - s), a1 = Math.min(t, s); hatch.push([[x0 + a0, y0 + t - a0], [x0 + a1, y0 + t - a1]]); }
      steps.push({ tool: 'stroke', layer, brush: 'pen', size: 1.5, color: '#ffffff', opacity: 0.55, strokes: hatch });
    } else if (ch === 'c' && R) { // low cover: a light rusted crate, knee high, short soft shadow: the lightest thing on the floor besides the road
      const b = s * 0.8, sh = layer === 'ui' ? 0 : 1, ly2 = layer === 'objects' && sh ? 'cover' : layer;
      const cc = layer === 'ui' ? C.crate : mix(mix(C.crate, pal.rust || '#b3562f', 0.3), '#fff1d4', 0.18);
      if (sh) polyFill('wallsh', rpts(x - b / 2 - 3, y - b / 2 + 4, b, b, 2), '#4c4a60', { opacity: 0.5 });
      lin(ly2, x + b / 2, y - b / 2, x - b / 2, y + b / 2, rpts(x - b / 2, y - b / 2, b, b, 2), [{ offset: 0, color: mix(cc, '#fff1d4', 0.45) }, { offset: 1, color: mix(cc, FILLS, 0.22) }]);
      steps.push({ tool: 'stroke', layer: ly2, brush: 'pen', size: 1, color: mix(cc, INK, 0.5), opacity: 0.4, points: [[x - b / 2, y - b / 2], [x + b / 2, y + b / 2]] });
      steps.push({ tool: 'stroke', layer: ly2, brush: 'pen', size: 1, color: mix(cc, INK, 0.5), opacity: 0.4, points: [[x + b / 2, y - b / 2], [x - b / 2, y + b / 2]] });
    } else if (ch === 'H' && R) { // high cover: a full-cell dark slab, head high, long shadow, lit top face: the darkest thing on the floor
      const b = s * 1.0, sh = layer === 'ui' ? 0 : 1, ly2 = layer === 'objects' && sh ? 'cover' : layer, hc = mix(C.tall, INK, 0.45);
      if (sh) polyFill('wallsh', K.shadowHull([[x - b / 2, y - b / 2], [x + b / 2, y - b / 2], [x + b / 2, y + b / 2], [x - b / 2, y + b / 2]], [-b * 0.8, b * 0.95]), '#3c3a4e', { opacity: 0.9 });
      lin(ly2, x + b / 2, y - b / 2, x - b / 2, y + b / 2, rpts(x - b / 2, y - b / 2, b, b, 2), [{ offset: 0, color: mix(hc, '#fff1d4', 0.2) }, { offset: 0.5, color: hc }, { offset: 1, color: mix(hc, '#000000', 0.4) }]);
      polyFill(ly2, [[x - b / 2 + 2, y - b / 2 + 2], [x + b / 2 - 2, y - b / 2 + 2], [x + b / 2 - 2, y - b / 2 + b * 0.3], [x - b / 2 + 2, y - b / 2 + b * 0.3]], mix(hc, '#fff1d4', 0.34));
      bevelRect(ly2, x - b / 2, y - b / 2, b, b, { r: 2, size: 1.5, hl: 0.85, dk: 0.7 });
    } else if (ch === 'c') {
      const b = s * 0.62;
      rrect(layer, x - b / 2, y - b / 2, b, b, 3, C.crate);
      outline(layer, 'rounded_rectangle', { x: x - b / 2, y: y - b / 2, width: b, height: b, radius: 3 }, INK, 2);
      steps.push({ tool: 'stroke', layer, brush: 'pen', size: 1.5, color: INK, opacity: 0.6, points: [[x - b / 2, y - b / 2], [x + b / 2, y + b / 2]] });
      steps.push({ tool: 'stroke', layer, brush: 'pen', size: 1.5, color: INK, opacity: 0.6, points: [[x + b / 2, y - b / 2], [x - b / 2, y + b / 2]] });
    } else if (ch === 'H' && !R) {
      const b = s * 0.92;
      rrect(layer, x - b / 2, y - b / 2, b, b, 4, C.tall);
      outline(layer, 'rounded_rectangle', { x: x - b / 2, y: y - b / 2, width: b, height: b, radius: 4 }, INK, 5);
      steps.push({ tool: 'stroke', layer, brush: 'pen', size: 2, color: '#ffffff', opacity: 0.45, points: [[x - b * 0.3, y - b * 0.22], [x + b * 0.3, y - b * 0.22]] });
    } else if (ch === 'K') rect(layer, x0, y0, s, s, C.kzone, { opacity: 0.5 });
  };
  const REALISM = ['D', '_', 'c', 'H', 'K'];

  // ---- symbols ----
  const used = new Set();
  const sym = (ch, x, y, s, shapeLayer, textLayer, tsz) => {
    const r = s * 0.36;
    const ts = tsz || Math.round(s * 0.34);
    if (R && ch === 'G' && shapeLayer !== 'ui') { // the goal is the focal point: larger star, hard edge, warm glow
      const gr = c * 1.4, pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? gr * 0.55 : gr; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
      steps.push({ tool: 'draw_gradient', layer: 'glow', type: 'radial', cx: x, cy: y, r: c * 7, r0: 0, stops: [{ offset: 0, color: rgba(C.goal, 255) }, { offset: 0.3, color: rgba(C.goal, 130) }, { offset: 1, color: rgba(C.goal, 0) }], opacity: 0.9 });
      polyFill('wallsh', K.shadowHull(pts, [-gr * 0.5, gr * 0.6]), '#4c4a60', { opacity: 0.7 });
      lin(shapeLayer, x + gr, y - gr, x - gr, y + gr, pts, [{ offset: 0, color: '#fff3c4' }, { offset: 0.5, color: C.goal }, { offset: 1, color: mix(C.goal, FILLS, 0.35) }]);
      steps.push({ tool: 'stroke', layer: shapeLayer, brush: 'pen', size: 2.5, color: INK, closed: true, points: pts });
      steps.push({ tool: 'stroke', layer: shapeLayer, brush: 'pen', size: 2, color: '#ffffff', opacity: 0.9, shape: 'ellipse', cx: x, cy: y, rx: gr * 1.3, ry: gr * 1.3 });
    } else if (ch === 'S') { ell(shapeLayer, x, y, r, C.start); outline(shapeLayer, 'ellipse', { cx: x, cy: y, rx: r, ry: r }, INK, 2); glyph(textLayer, 'S', x, y, ts + 3, '#ffffff'); }
    else if (ch === 'G') {
      const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.62 : r * 1.12; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
      poly(shapeLayer, pts, C.goal); outline(shapeLayer, 'ellipse', { cx: x, cy: y, rx: r * 0.2, ry: r * 0.2 }, C.goal, 1); steps.push({ tool: 'stroke', layer: shapeLayer, brush: 'pen', size: 2, color: INK, closed: true, points: pts }); glyph(textLayer, 'G', x, y + 1, ts + 2, INK);
    } else if (ch === '^') {
      const t = [[x - r, y + r * 0.8], [x, y - r * 0.9], [x + r, y + r * 0.8]];
      poly(shapeLayer, t, C.hazard); steps.push({ tool: 'stroke', layer: shapeLayer, brush: 'pen', size: 2, color: INK, closed: true, points: t });
    } else if (ch === 'E') {
      const d = [[x, y - r * 1.05], [x + r * 0.95, y], [x, y + r * 1.05], [x - r * 0.95, y]];
      poly(shapeLayer, d, C.enemy); steps.push({ tool: 'stroke', layer: shapeLayer, brush: 'pen', size: 2, color: INK, closed: true, points: d }); glyph(textLayer, 'E', x, y, ts - 1, '#ffffff');
    } else if (ch === '*') { ell(shapeLayer, x, y, r * 0.8, C.reward); outline(shapeLayer, 'ellipse', { cx: x, cy: y, rx: r * 0.8, ry: r * 0.8 }, INK, 2); glyph(textLayer, '+', x, y, ts + 6, INK); }
    else if (ch === '?') { ell(shapeLayer, x, y, r * 0.85, C.secret); outline(shapeLayer, 'ellipse', { cx: x, cy: y, rx: r * 0.85, ry: r * 0.85 }, INK, 2); glyph(textLayer, '?', x, y, ts + 3, INK); }
    else if (ch === '!') {
      steps.push({ tool: 'stroke', layer: shapeLayer, brush: 'pen', size: 3, color: C.start, points: [[x - r * 0.5, y + r], [x - r * 0.5, y - r]] });
      const f = [[x - r * 0.5, y - r], [x + r * 0.9, y - r * 0.4], [x - r * 0.5, y + r * 0.2]];
      poly(shapeLayer, f, '#ffffff'); steps.push({ tool: 'stroke', layer: shapeLayer, brush: 'pen', size: 3, color: C.start, closed: true, points: f });
    } else if (ch === 'T') { rrect(shapeLayer, x - r, y - r * 0.8, r * 2, r * 1.6, 5, C.teach); outline(shapeLayer, 'rounded_rectangle', { x: x - r, y: y - r * 0.8, width: r * 2, height: r * 1.6, radius: 5 }, INK, 2); glyph(textLayer, 'T', x, y, ts + 3, INK); }
    else if (ch === 'L') {
      const t = [[x - r * 1.05, y + r * 0.95], [x, y - r * 1.1], [x + r * 1.05, y + r * 0.95]];
      poly(shapeLayer, t, C.land); steps.push({ tool: 'stroke', layer: shapeLayer, brush: 'pen', size: 2, color: INK, closed: true, points: t }); glyph(textLayer, 'L', x, y + r * 0.3, ts, '#ffffff');
    } else if ('123'.includes(ch)) { ell(shapeLayer, x, y, r * 0.95, C.key); outline(shapeLayer, 'ellipse', { cx: x, cy: y, rx: r * 0.95, ry: r * 0.95 }, INK, 2); glyph(textLayer, 'K' + ch, x, y, ts, INK); }
    else if ('ABC'.includes(ch)) { rrect(shapeLayer, x - r * 0.95, y - r * 0.95, r * 1.9, r * 1.9, 6, C.lock); outline(shapeLayer, 'rounded_rectangle', { x: x - r * 0.95, y: y - r * 0.95, width: r * 1.9, height: r * 1.9, radius: 6 }, INK, 2); glyph(textLayer, 'L' + ('ABC'.indexOf(ch) + 1), x, y, ts, '#ffffff'); }
  };

  const hazardsOnMap = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const ch = g.at(x, y);
    if (ch === '#' || ch === '~' || ch === ' ' || ch === '.') continue;
    if (REALISM.includes(ch)) {
      if (ch === 'K') continue; // tinted above
      const vertical = ch === 'D' && g.at(x, y - 1) === '#' && g.at(x, y + 1) === '#';
      realism(ch, cx(x), cy(y), c, ch === '_' ? 'pits' : 'objects', vertical);
      continue;
    }
    used.add(ch);
    if (R && ch === 'L') continue; // landmark cells are drawn as one block below
    hazardsOnMap.push([ch, x, y]);
  }
  if (R) { // one readable landmark block instead of a cluster of tiny triangles
    const lc = []; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.at(x, y) === 'L') lc.push([x, y]);
    if (lc.length) {
      const x0 = Math.min(...lc.map((q) => q[0])), x1 = Math.max(...lc.map((q) => q[0])), y0 = Math.min(...lc.map((q) => q[1])), y1 = Math.max(...lc.map((q) => q[1]));
      const bx = ox + x0 * c, by = oy + y0 * c, bw = (x1 - x0 + 1) * c, bh = (y1 - y0 + 1) * c;
      polyFill('wallsh', K.shadowHull(rpts(bx, by, bw, bh, 3), [-c * 0.8, c * 0.9]), '#3c3a4e', { opacity: 0.85 });
      lin('objects', bx + bw, by, bx, by + bh, rpts(bx, by, bw, bh, 3), [{ offset: 0, color: mix(C.land, '#fff1d4', 0.4) }, { offset: 0.55, color: C.land }, { offset: 1, color: mix(C.land, FILLS, 0.5) }]);
      bevelRect('objects', bx, by, bw, bh, { r: 3, size: 2, hl: 0.9, dk: 0.6 });
      const mx = bx + bw / 2, my = by + bh / 2, tr = Math.min(bw, bh) * 0.36;
      if (R) { // the beacon seen from above: a lit round tower on the plinth, its long shadow raking the arena floor (down-left, the key vector), the landmark triangle below it
        const ty = by + bh * 0.3, trad = bw > c * 4 ? bw * 0.32 : bw * 0.5, tl = c * 9, sv = [LV[0] * tl, LV[1] * tl];
        const hull = K.shadowHull(K.circlePts(mx, ty, trad, 28), sv), dl = Math.hypot(sv[0], sv[1]);
        lin('wallsh', mx, ty, mx + sv[0], ty + sv[1], hull, [{ offset: 0, color: rgba('#2a2840', 255) }, { offset: 0.6, color: rgba('#3c3a4e', 200) }, { offset: 1, color: rgba('#4c4a60', 0) }]);
        lin('haze', mx, ty, mx + sv[0], ty + sv[1], hull, [{ offset: 0, color: rgba('#2a2840', 170) }, { offset: 0.7, color: rgba('#3c3a4e', 90) }, { offset: 1, color: rgba('#4c4a60', 0) }]);
        steps.push(...K.litForm({ layer: 'objects', points: K.circlePts(mx, ty, trad, 40), light: [mx + trad * 2, ty - trad * 2], base: mix(C.land, '#ffffff', 0.45), key: '#fffaf0', fill: mix(C.land, FILLS, 0.4), mode: 'radial', create: false }));
        steps.push({ tool: 'stroke', layer: 'objects', brush: 'pen', size: 2, color: INK, shape: 'ellipse', cx: mx, cy: ty, rx: trad, ry: trad });
        steps.push({ tool: 'stroke', layer: 'objects', brush: 'pen', size: 1.5, color: '#fffaf0', opacity: 0.8, shape: 'ellipse', cx: mx, cy: ty, rx: trad * 0.55, ry: trad * 0.55 });
        steps.push({ tool: 'draw_gradient', layer: 'objects', type: 'radial', cx: mx, cy: ty, r: trad * 0.5, r0: 0, stops: [{ offset: 0, color: rgba('#ffffff', 255) }, { offset: 0.5, color: rgba(KEY, 230) }, { offset: 1, color: rgba(KEY, 0) }] });
        const tri2 = [[mx - tr * 0.8, by + bh * 0.9], [mx, by + bh * 0.58], [mx + tr * 0.8, by + bh * 0.9]];
        polyFill('objects', tri2, mix(C.land, '#ffffff', 0.7));
        steps.push({ tool: 'stroke', layer: 'objects', brush: 'pen', size: 2, color: INK, closed: true, points: tri2 });
        glyph('objtext', 'L', mx, by + bh * 0.8, Math.round(tr * 0.75), C.land);
      } else {
      const tri = [[mx - tr, my + tr * 0.85], [mx, my - tr], [mx + tr, my + tr * 0.85]];
      polyFill('objects', tri, mix(C.land, '#ffffff', 0.7));
      steps.push({ tool: 'stroke', layer: 'objects', brush: 'pen', size: 2, color: INK, closed: true, points: tri });
      glyph('objtext', 'L', mx, my + tr * 0.35, Math.round(tr * 0.9), C.land);
      }
      steps.push({ tool: 'draw_gradient', layer: 'glow', type: 'radial', cx: mx, cy: by + 4, r: c * 6, r0: 0, stops: [{ offset: 0, color: rgba(KEY, 255) }, { offset: 0.35, color: rgba(KEY, 90) }, { offset: 1, color: rgba(KEY, 0) }], opacity: 0.3 });
      // the beam the beacon throws back down the road: a warm cone that leads the eye from the road to the goal
      lin('glow', bx, my, bx - c * 12, my, [[bx, my - c * 0.8], [bx - c * 12, my - c * 3.4], [bx - c * 12, my + c * 3.4], [bx, my + c * 0.8]], [{ offset: 0, color: rgba(KEY, 190) }, { offset: 1, color: rgba(KEY, 0) }], { opacity: 0.34 });
    }
  }

  // paths first (under objects)
  const critPts = corners(res.criticalPath).map(([x, y]) => [cx(x), cy(y)]);
  for (const p of res.optionalPaths) {
    if (p.length < 2) continue;
    steps.push({ tool: 'stroke', layer: 'paths', brush: 'dashed', size: 3, color: C.opt, points: corners(p).map(([x, y]) => [cx(x), cy(y)]) });
  }
  if (R) { // the road gets heavier and brighter toward the goal, so the line itself leads the eye there
    const lens = critPts.slice(1).map((q, i) => Math.hypot(q[0] - critPts[i][0], q[1] - critPts[i][1])), tot = lens.reduce((a, b) => a + b, 0) || 1;
    const at = (f) => { let d = f * tot; for (let i = 0; i < lens.length; i++) { if (d <= lens[i] || i === lens.length - 1) { const t = lens[i] ? Math.min(1, d / lens[i]) : 0; return { i, p: [critPts[i][0] + (critPts[i + 1][0] - critPts[i][0]) * t, critPts[i][1] + (critPts[i + 1][1] - critPts[i][1]) * t] }; } d -= lens[i]; } };
    const sub = (f0, f1) => { const a = at(f0), b = at(f1); return [a.p, ...critPts.slice(a.i + 1, b.i + 1), b.p]; };
    [[0, 0.34, 3.5, 0.55], [0.33, 0.67, 4.5, 0.8], [0.66, 1, 6, 1]].forEach(([f0, f1, sz, op]) => {
      const pp = sub(f0, f1);
      steps.push({ tool: 'stroke', layer: 'paths', brush: 'pen', size: sz + 3, color: '#ffffff', opacity: 0.6 * op, join: true, points: pp });
      steps.push({ tool: 'stroke', layer: 'paths', brush: 'pen', size: sz, color: C.crit, opacity: op, join: true, points: pp });
    });
  } else steps.push({ tool: 'stroke', layer: 'paths', brush: 'pen', size: 7, color: C.crit, join: true, points: critPts });
  // chevrons along the critical path
  const arrow = (layer, x0, y0, x1, y1, size, color, outlineCol) => {
    const a = Math.atan2(y1 - y0, x1 - x0), ux = Math.cos(a), uy = Math.sin(a);
    const tip = [x1, y1], b1 = [x1 - ux * size + -uy * size * 0.55, y1 - uy * size + ux * size * 0.55], b2 = [x1 - ux * size + uy * size * 0.55, y1 - uy * size - ux * size * 0.55];
    poly(layer, [tip, b1, b2], color);
    if (outlineCol) steps.push({ tool: 'stroke', layer, brush: 'pen', size: 1.5, color: outlineCol, closed: true, points: [tip, b1, b2] });
  };
  const cp = res.criticalPath;
  for (let i = 6; i < cp.length - 1; i += R ? 9 : 7) {
    const [ax, ay] = cp[i - 1], [bx, by] = cp[i];
    arrow('paths', cx(ax), cy(ay), cx(bx) + (bx - ax) * 3, cy(by) + (by - ay) * 3, R ? 8 : 11, '#ffffff', C.crit);
  }
  { const [ax, ay] = cp[cp.length - 2], [bx, by] = cp[cp.length - 1]; arrow('paths', cx(ax), cy(ay), cx(bx), cy(by), 15, C.crit, INK); }

  // objects
  for (const [ch, x, y] of hazardsOnMap) {
    const layerS = ch === '^' ? 'hazards' : 'objects';
    sym(ch, cx(x), cy(y), c, layerS, 'objtext');
  }

  // sightlines
  for (const s of level.sightlines || []) {
    const [x0, y0] = s.from, [x1, y1] = s.to;
    const dx = cx(x1) - cx(x0), dy = cy(y1) - cy(y0), len = Math.hypot(dx, dy) || 1;
    const sx = cx(x1) - (dx / len) * c * 0.35, sy = cy(y1) - (dy / len) * c * 0.35;
    steps.push({ tool: 'stroke', layer: 'sights', brush: 'dotted', size: R ? 3 : 5, color: C.sight, ...(R ? { opacity: 0.45 } : {}), points: [[cx(x0), cy(y0)], [sx, sy]] });
    arrow('sights', cx(x0), cy(y0), cx(x1) - (dx / len) * c * 0.2, cy(y1) - (dy / len) * c * 0.2, 14, C.sight, INK);
  }

  // beat markers: sit in the cell corner when the cell is bare; otherwise move to a free neighbouring
  // cell (or a cell corner outside the symbol) and tie back to the cell with a short leader line.
  const br = Math.max(11, Math.round(c * 0.24));
  const FREE = new Set(['.', 'K']);
  const takenMark = new Set();
  const beatList = level.beats || [];
  const isFree = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && FREE.has(g.at(x, y)) && !takenMark.has(x + ',' + y) && !beatList.some((q) => q.x === x && q.y === y);
  for (const b of beatList) {
    let bx = cx(b.x) - c * 0.3, by = cy(b.y) - c * 0.3, leader = false;
    if (!FREE.has(g.at(b.x, b.y))) {
      const nb = [[0, -1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]].find(([dx, dy]) => isFree(b.x + dx, b.y + dy));
      if (nb) {
        takenMark.add((b.x + nb[0]) + ',' + (b.y + nb[1]));
        bx = cx(b.x + nb[0]) - nb[0] * c * 0.12; by = cy(b.y + nb[1]) - nb[1] * c * 0.12;
      } else { // nothing free: sit on the outer corner of the cell, clear of the symbol
        bx = cx(b.x) - c * 0.5; by = cy(b.y) - c * 0.5;
      }
      leader = true;
    } else takenMark.add(b.x + ',' + b.y);
    if (R) { // keep markers inside their act, off the critical path line and clear of the goal star
      const z = zones.find((q) => b.x >= q.x && b.x < q.x + q.w);
      if (z) bx = Math.max(ox + z.x * c + br + 5, Math.min(ox + (z.x + z.w) * c - br - 5, bx));
      let best = null;
      for (let i = 0; i + 1 < critPts.length; i++) {
        const [ax, ay] = critPts[i], [qx, qy] = critPts[i + 1], vx = qx - ax, vy = qy - ay, L2 = vx * vx + vy * vy || 1;
        const t = Math.max(0, Math.min(1, ((bx - ax) * vx + (by - ay) * vy) / L2)), px2 = ax + vx * t, py2 = ay + vy * t, d = Math.hypot(bx - px2, by - py2);
        if (!best || d < best.d) best = { d, px: px2, py: py2 };
      }
      if (best && best.d < br + 8) {
        const ux = best.d > 0.5 ? (bx - best.px) / best.d : 0, uy = best.d > 0.5 ? (by - best.py) / best.d : -1;
        bx = best.px + ux * (br + 11); by = best.py + uy * (br + 11); leader = true;
      }
      const gc = g.cells.find((q) => q.ch === 'G');
      if (gc) {
        const gx = cx(gc.x), gy = cy(gc.y), gd = Math.hypot(bx - gx, by - gy), need = c * 1.4 + br + 4;
        if (gd < need) { const ux = gd > 0.5 ? (bx - gx) / gd : 0, uy = gd > 0.5 ? (by - gy) / gd : 1; bx = gx + ux * need; by = gy + uy * need; leader = true; }
      }
      polyFill('wallsh', K.circlePts(bx - 3, by + 4, br + 2, 24), '#3c3648', { opacity: 0.75 });
    }
    if (leader) {
      const dx = cx(b.x) - bx, dy = cy(b.y) - by, len = Math.hypot(dx, dy) || 1;
      const sx = bx + (dx / len) * br, sy = by + (dy / len) * br;
      const ex = cx(b.x) - (dx / len) * Math.min(c * 0.3, Math.max(0, len - br - 2)), ey = cy(b.y) - (dy / len) * Math.min(c * 0.3, Math.max(0, len - br - 2));
      steps.push({ tool: 'stroke', layer: 'beats', brush: 'pen', size: 5, color: '#ffffff', points: [[sx, sy], [ex, ey]] });
      steps.push({ tool: 'stroke', layer: 'beats', brush: 'pen', size: 2.5, color: '#000000', points: [[sx, sy], [ex, ey]] });
    }
    ell('beats', bx, by, R ? br + 1.2 : br + 2, '#ffffff'); ell('beats', bx, by, br, R ? mix(INK, '#000000', 0.5) : '#000000');
    glyph('beattext', String(b.n), bx, by, Math.round(br * 1.25), '#ffffff');
  }

  // zone labels (pills above the zone, on the map margin / wall row)
  const pillH = 24;
  if (R) { // realism: a label lane above the map frame, one pill per act, sized to the act's width
    zones.forEach((z) => {
      const col = stepColor(pal, z.step), zx = ox + z.x * c + 3, zw = z.w * c - 6, ly = 126, lh = 38;
      lin('zonelbl', zx + zw, ly, zx, ly + lh, rpts(zx, ly, zw, lh, 10), [{ offset: 0, color: mix(PAPER, '#ffffff', 0.5) }, { offset: 1, color: mix(PAPER, FILLC, 0.2) }]);
      rrect('zonelbl', zx + 4, ly + 4, 8, lh - 8, 4, col);
      outline('zonelbl', 'rounded_rectangle', { x: zx, y: ly, width: zw, height: lh, radius: 10 }, INK, 2);
      steps.push({ tool: 'stroke', layer: 'zonelbl', brush: 'pen', size: 3, color: mix(col, INK, 0.3), opacity: 0.8, points: [[zx + 10, ly + lh + 2], [zx + zw - 10, ly + lh + 2]] });
      text('uitext', stepTag(z.step), zx + 20, ly + 4, 14, INK, { font: 'bold' });
      text('uitext', wrapText(z.label, 13, zw - 30, 1)[0] || '', zx + 20, ly + 21, 13, mix(INK, PAPER, 0.15));
    });
  } else for (const z of zones) {
    const col = stepColor(pal, z.step);
    const label = `${stepTag(z.step)}  ${z.label}`;
    const pw2 = Math.round(label.length * 10 + 40);
    let lx = ox + z.x * c + 6, ly = oy + z.y * c - pillH / 2 - 1;
    if (z.y === 0) ly = oy + 4;
    rrect('zonelbl', lx, ly, pw2, pillH, 12, PAPER);
    rrect('zonelbl', lx + 3, ly + 3, 18, pillH - 6, 9, col);
    outline('zonelbl', 'rounded_rectangle', { x: lx, y: ly, width: pw2, height: pillH, radius: 12 }, INK, 2);
    text('uitext', label, lx + 28, ly + 5, 14, INK);
  }

  // ---- title band ----
  if (R) slab(40, 20, W - 80, 100, 22, mix(INK, FILLC, 0.3), INK, 0.5);
  else { rrect('ui', 45, 26, W - 80, 96, 22, INK, { opacity: 0.25 });
  rrect('ui', 40, 20, W - 80, 96, 22, INK); }
  if (R) text('uitext', level.name, 74, 36, 42, mix(INK, '#000000', 0.5), { font: 'bold', prose: true });
  text('uitext', level.name, 72, R ? 34 : 28, R ? 42 : 46, PAPER, { font: 'bold', prose: true });
  const stepNames = zones.map((z) => `${stepTag(z.step)} ${z.label}`).join('   >   ');
  text('uitext', `Verb: ${level.verb}    |    ${level.view}    |    1 cell = ${level.cell_m} m    |    ${g.w * level.cell_m} x ${g.h * level.cell_m} m`, 74, R ? 90 : 86, 17, mix(PAPER, INK, 0.1));
  // zone chips on the right of the band
  let chipX = W - 80;
  for (const z of [...zones].reverse()) {
    const col = stepColor(pal, z.step);
    const lab = stepTag(z.step);
    const w = Math.round(lab.length * 13 + 30);
    chipX -= w + 10;
    rrect('ui', chipX, R ? 40 : 40, w, 38, 19, col);
    text('uitext', lab, chipX + w / 2, R ? 47 : 47, 22, INK, { align: 'center', font: 'bold' });
  }
  text('uitext', `${level.id}  ·  ${concept.title}`, W - 80, R ? 90 : 86, 18, mix(PAPER, INK, 0.1), { align: 'right' });

  // ---- bottom strip: beat key ----
  panel(fx, stripY, fw, stripBottom - stripY, 16);
  text('uitext', 'BEATS IN THIS LEVEL', fx + 18, stripY + (R ? 10 : 10), R ? 17 : 16, INK, { font: 'bold' });
  const beatInfo = (level.beats || []).map((b) => {
    const cb = (concept.beats || []).find((q) => q.n === b.n);
    return { n: b.n, title: cb?.title || `Beat ${b.n}`, step: cb?.step, doing: cb?.player_does || '' };
  });
  const cols = Math.min(4, Math.max(1, beatInfo.length));
  const colW = (fw - (R ? 30 : 30)) / cols, nRows = Math.max(1, Math.ceil(beatInfo.length / cols));
  const rowsTop = stripY + (R ? 34 : 34), rowH = Math.min(R ? 96 : 78, Math.floor((stripBottom - (R ? 12 : 8) - rowsTop) / nRows));
  const dSize = R ? 14 : 12, dLh = R ? 18 : 16, dOff = R ? 25 : 22;
  const maxDesc = Math.max(1, Math.min(3, Math.floor((rowH - dOff - 2) / dLh)));
  beatInfo.forEach((b, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const bx = fx + 18 + col * colW, by = rowsTop + row * rowH;
    ell('ui', bx + 13, by + 13, 13, '#000000');
    glyph('uitext', String(b.n), bx + 13, by + 13, 16, '#ffffff');
    const [tl] = wrapText(b.title, R ? 18 : 17, colW - 46, 1);
    text('uitext', tl || '', bx + 34, by + 1, R ? 18 : 17, INK, { font: 'bold', prose: true });
    wrapText(b.doing, dSize, colW - 46, maxDesc).forEach((ln, k) => text('uitext', ln, bx + 34, by + dOff + k * dLh, dSize, mix(INK, PAPER, 0.25), { prose: true }));
  });

  // ---- right panel: legend ----
  const legend = [];
  const have = (chs) => chs.some((q) => used.has(q));
  const has = (ch) => g.cells.some((q) => q.ch === ch);
  legend.push(['floor', 'Floor']);
  legend.push(['wall', 'Wall']);
  if (has('~')) legend.push(['water', 'Water / pit']);
  if (has('^')) legend.push(['^', 'Hazard']);
  if (has('E')) legend.push(['E', 'Enemy']);
  if (has('S')) legend.push(['S', 'Start']);
  if (has('G')) legend.push(['G', 'Goal']);
  if (have(['1', '2', '3'])) legend.push(['1', 'Key (K#)']);
  if (have(['A', 'B', 'C'])) legend.push(['A', 'Lock (L#)']);
  if (has('*')) legend.push(['*', 'Reward']);
  if (has('?')) legend.push(['?', 'Secret']);
  if (has('!')) legend.push(['!', 'Checkpoint']);
  if (has('T')) legend.push(['T', 'Teaching spot']);
  if (has('L')) legend.push(['L', 'Landmark']);
  if (has('D')) legend.push(['D', 'Door']);
  if (has('_')) legend.push(['_', 'Gap (jump)']);
  if (has('c')) legend.push(['c', 'Low cover']);
  if (has('H')) legend.push(['H', 'High cover']);
  if (has('K')) legend.push(['K', 'Combat zone']);
  legend.push(['crit', 'Critical path']);
  if (res.optionalPaths.some((p) => p.length > 1)) legend.push(['opt', 'Optional path']);
  if ((level.sightlines || []).length) legend.push(['sight', 'Sightline']);
  if ((level.beats || []).length) legend.push(['beat', 'Beat marker']);
  if (zones.length) legend.push(['zone', 'Zone overlay']);

  const lcols = R ? 4 : 2, lrows = Math.ceil(legend.length / lcols), rowL = R ? 31 : 34;
  const legH = 52 + lrows * rowL + 12;
  let py = fy;
  panel(px, py, pw, legH);
  text('uitext', 'LEGEND', px + 20, py + 12, 20, INK, { font: 'bold' });
  legend.forEach(([k, lab], i) => {
    const col = i % lcols, row = Math.floor(i / lcols);
    const sx = px + (R ? 30 : 38) + col * (R ? Math.floor((pw - 50) / 4) : 262), sy = py + 66 + row * rowL;
    const s = 30;
    if (k === 'floor') { rrect('ui', sx - 13, sy - 13, 26, 26, 4, C.floor); outline('ui', 'rounded_rectangle', { x: sx - 13, y: sy - 13, width: 26, height: 26, radius: 4 }, INK, 2); }
    else if (k === 'wall') rrect('ui', sx - 13, sy - 13, 26, 26, 4, C.wall);
    else if (k === 'water') { rrect('ui', sx - 13, sy - 13, 26, 26, 4, C.water); steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 2, color: '#ffffff', smooth: true, points: [[sx - 9, sy - 3], [sx - 4, sy - 7], [sx + 1, sy - 3], [sx + 6, sy - 7], [sx + 10, sy - 3]] }); steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 2, color: '#ffffff', smooth: true, points: [[sx - 9, sy + 7], [sx - 4, sy + 3], [sx + 1, sy + 7], [sx + 6, sy + 3], [sx + 10, sy + 7]] }); }
    else if (k === 'crit') { steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 7, color: C.crit, points: [[sx - 16, sy], [sx + 12, sy]] }); arrow('ui', sx, sy, sx + 20, sy, 12, C.crit, INK); }
    else if (k === 'opt') steps.push({ tool: 'stroke', layer: 'ui', brush: 'dashed', size: 3, color: C.opt, points: [[sx - 16, sy], [sx + 18, sy]] });
    else if (k === 'sight') { steps.push({ tool: 'stroke', layer: 'ui', brush: 'dotted', size: 5, color: C.sight, points: [[sx - 16, sy], [sx + 6, sy]] }); arrow('ui', sx, sy, sx + 20, sy, 11, C.sight, INK); }
    else if (k === 'beat') { ell('ui', sx, sy, 14, '#000000'); glyph('uitext', '1', sx, sy, 17, '#ffffff'); }
    else if (k === 'zone') { rect('ui', sx - 16, sy - 12, 32, 24, stepColor(pal, zones[0]?.step), { opacity: 0.45 }); steps.push({ tool: 'stroke', layer: 'ui', brush: 'dashed', size: 3, color: mix(stepColor(pal, zones[0]?.step), INK, 0.45), shape: 'rectangle', x: sx - 16, y: sy - 12, width: 32, height: 24 }); }
    else if (REALISM.includes(k)) {
      if (k !== '_') { rrect('ui', sx - 13, sy - 13, 26, 26, 4, C.floor); }
      if (k === '_') { rect('ui', sx - 13, sy - 13, 26, 26, C.pit); realism('_', sx, sy, 26, 'ui'); }
      else realism(k, sx, sy, 26, 'ui');
      outline('ui', 'rounded_rectangle', { x: sx - 13, y: sy - 13, width: 26, height: 26, radius: 4 }, INK, 2);
    }
    else sym(k, sx, sy, s * 1.2, 'ui', 'uitext', 14);
    text('uitext', lab, sx + (R ? 24 : 30), sy - (R ? 8 : 10), R ? 13 : 18, INK);
  });
  py += legH + 22;

  // ---- scale bar + north arrow ----
  const sbH = R ? 110 : 96;
  panel(px, py, pw, sbH);
  if (R) {
    // true-scale bar (every segment is 2 m on the map), end labels centred under their ticks, and a 1.8 m figure for human scale
    const segs = 5, segM = 2, seg = (segM / level.cell_m) * c, barX = px + 30, barY = py + 56;
    for (let i = 0; i < segs; i++) lin('ui', barX + i * seg, barY, barX + i * seg, barY + 14, [[barX + i * seg, barY], [barX + (i + 1) * seg, barY], [barX + (i + 1) * seg, barY + 14], [barX + i * seg, barY + 14]], i % 2 ? [{ offset: 0, color: '#ffffff' }, { offset: 1, color: PAPER_D }] : [{ offset: 0, color: mix(INK, FILLC, 0.3) }, { offset: 1, color: INK }]);
    outline('ui', 'rectangle', { x: barX, y: barY, width: seg * segs, height: 14 }, INK, 2, { opacity: 0.8 });
    text('uitext', 'SCALE', px + 28, py + 12, 16, INK, { font: 'bold' });
    [[0, '0'], [segs / 2, `${(segs * segM) / 2} m`], [segs, `${segs * segM} m`]].forEach(([k, lab]) => text('uitext', lab, barX + k * seg, barY + 20, 13, INK, { align: 'center' }));
    text('uitext', `1 cell = ${level.cell_m} m`, px + 120, py + 14, 14, mix(INK, PAPER, 0.25));
    const fx = R ? barX + seg * segs + 170 : px + pw - 150, ppm = c / level.cell_m, fy = py + sbH - 22;
    polyFill('ui', K.ellipsePts(fx - 6, fy + 1, 14, 3, 20), '#3c3648', { opacity: 0.35 });
    steps.push(...K.scaleFigure({ x: fx, floorY: fy, px_per_m: ppm, color: mix(INK, FILLC, 0.15), name: 'scalefig' }));
    steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 1.5, color: INK, opacity: 0.6, points: [[fx + 20, fy], [fx + 20, fy - 1.8 * ppm]] });
    steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 1.5, color: INK, opacity: 0.6, points: [[fx + 16, fy], [fx + 24, fy]] }, { tool: 'stroke', layer: 'ui', brush: 'pen', size: 1.5, color: INK, opacity: 0.6, points: [[fx + 16, fy - 1.8 * ppm], [fx + 24, fy - 1.8 * ppm]] });
    text('uitext', '1.8 m', fx + 28, fy - 1.8 * ppm / 2 - 8, 13, INK);
    const nx = px + pw - 40, ny = py + sbH / 2 + 8;
    polyFill('ui', [[nx, ny - 30], [nx + 13, ny + 16], [nx, ny + 7], [nx - 13, ny + 16]], INK);
    text('uitext', 'N', nx, py + 8, 18, INK, { font: 'bold', align: 'center' });
  } else {
  const cells = 5, barX = px + 28, barY = py + 52, seg = c * 0.9;
  for (let i = 0; i < cells; i++) rect('ui', barX + i * seg, barY, seg, 14, i % 2 ? PAPER : INK);
  outline('ui', 'rectangle', { x: barX, y: barY, width: seg * cells, height: 14 }, INK, 2);
  text('uitext', 'SCALE', barX, py + 14, 16, INK, { font: 'bold' });
  text('uitext', `0`, barX, barY + 19, 13, INK);
  text('uitext', `${cells * level.cell_m} m  (${cells} cells)`, barX + seg * cells, barY + 19, 13, INK, { align: 'right' });
  { // north arrow
    const nx = px + pw - 70, ny = py + sbH / 2 + 6;
    poly('ui', [[nx, ny - 32], [nx + 14, ny + 18], [nx, ny + 8], [nx - 14, ny + 18]], INK);
    text('uitext', 'N', nx, py + 6, 20, INK, { font: 'bold', align: 'center' });
  }
  }
  py += sbH + 22;

  // ---- stats ----
  const st = res.stats;
  const gates = ['A', 'B', 'C'].map((ch, i) => (has(ch) ? `L${i + 1}<-K${i + 1}` : null)).filter(Boolean);
  const riskCells = cp.filter(([x, y]) => CELL[g.at(x, y)].risky).length;
  const stRows = [
    ['Critical path', `${st.critical} cells  (${st.critical * level.cell_m} m)`],
    ['Optional share', `${Math.round(st.optionalShare * 100)}% of ${st.walkable} walkable cells`],
    ['Gates', gates.length ? gates.join('   ') : 'none'],
    ['Risk on path', `${riskCells} hazard/enemy cells (max 3)`],
  ];
  const stH = 52 + stRows.length * 30 + 8;
  panel(px, py, pw, stH);
  text('uitext', 'STATS', px + 20, py + 12, 20, INK, { font: 'bold' });
  stRows.forEach(([a, b], i) => {
    text('uitext', a, px + 22, py + 52 + i * 30, 17, mix(INK, PAPER, 0.3), { font: 'bold' });
    text('uitext', b, px + 200, py + 54 + i * 30, 14, INK);
  });
  py += stH + 22;

  // ---- notes ----
  const nH = stripBottom - py;
  panel(px, py, pw, nH);
  text('uitext', 'DESIGN NOTES', px + 20, py + 12, 20, INK, { font: 'bold' });
  const SK = 128; // realism: height of the surfaces key at the foot of the notes panel
  const nW = pw - 44, nTop = py + 48, nBottom = py + nH - 12 - (R ? SK : 0), nAvail = nBottom - nTop;
  const fSize = R ? 14 : 12, fLh = R ? 20 : 17, gap = R ? 14 : 8;
  const findings = res.warnings.map((w) => wrapText(w, fSize, nW - (R ? 40 : 14)));
  const total = findings.length;
  let plan = null;
  for (const size of R ? [16, 15, 14, 13] : [18, 17, 16, 15, 14, 13]) {
    const lines = wrapText(level.notes || '', size, R ? nW * 0.95 : nW), lh = Math.round(size * (R ? 1.5 : 1.4));
    const used = lines.length * lh;
    const room = Math.floor((nAvail - (total && used ? used + gap : used)) / fLh);
    let k = 0;
    if (total) { let sum = 0; for (let i = 0; i < total; i++) { sum += findings[i].length; if (sum + (i < total - 1 ? 1 : 0) <= room) k = i + 1; else break; } }
    plan = { size, lines, lh, k, room };
    if (!total || k >= 1 || size === 13) break;
  }
  if (total && plan.k === 0) { // still no room: cut the notes so a "+M more" line fits
    const keep = Math.max(0, Math.floor((nAvail - gap - fLh) / plan.lh));
    if (keep < plan.lines.length) { plan.lines = wrapText(level.notes || '', plan.size, nW, keep); }
  }
  let ty = nTop;
  plan.lines.forEach((ln) => { text('uitext', ln, px + 22, ty, plan.size, INK, { prose: true }); ty += plan.lh; });
  if (total) {
    if (plan.lines.length) ty += gap;
    const col = mix(INK, PAPER, 0.2);
    if (R) { // the validator findings sit in a tinted callout right under the notes, at a readable size
      const nl = findings.slice(0, plan.k).reduce((a, f) => a + f.length, 0) + (plan.k < total ? 1 : 0);
      const bh = 34 + nl * fLh;
      rrect('ui', px + 20, ty - 4, pw - 40, bh, 10, mix(KEY, '#ffffff', 0.78));
      rrect('ui', px + 20, ty - 4, 6, bh, 3, mix(pal.rust || KEY, KEY, 0.3));
      text('uitext', 'VALIDATOR', px + 38, ty + 2, 13, mix(INK, PAPER, 0.1), { font: 'bold' });
      ty += 24;
      for (let i = 0; i < plan.k; i++) findings[i].forEach((ln) => { text('uitext', ln, px + 38, ty, fSize, INK); ty += fLh; });
      if (plan.k < total) text('uitext', `+${total - plan.k} more`, px + 38, ty, fSize, INK, { font: 'bold' });
    } else {
    for (let i = 0; i < plan.k; i++) {
      findings[i].forEach((ln, j) => { text('uitext', (j ? '  ' : '- ') + ln, px + 22, ty, fSize, col); ty += fLh; });
    }
    if (plan.k < total) text('uitext', `+${total - plan.k} more`, px + 22, ty, fSize, col, { font: 'bold' });
    }
  }

  if (R) { // surface and light key: what each material is, six clearly different swatches, and which way the shadows run
    const ky = py + nH - SK + 4, kx = px + 22, kw = Math.floor((pw - 44) / 3);
    steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 1.5, color: INK, opacity: 0.3, points: [[px + 20, ky - 6], [px + pw - 20, ky - 6]] });
    text('uitext', 'SURFACES AND LIGHT', kx, ky + 2, 14, INK, { font: 'bold' });
    const sw = 38, half = sw / 2;
    const sw1 = (i, draw, lab) => { const col = i % 3, row = Math.floor(i / 3); const sx = kx + col * kw + half, sy = ky + 44 + row * 46; draw(sx, sy); text('uitext', lab, sx + half + 10, sy - 8, 14, INK); };
    const box = (sx, yy, stops) => lin('ui', sx + half, yy - half, sx - half, yy + half, rpts(sx - half, yy - half, sw, sw, 4), stops);
    sw1(0, (sx, yy) => { box(sx, yy, [{ offset: 0, color: mix(ZF[1], '#fff1d4', 0.2) }, { offset: 1, color: mix(ZF[1], FILLS, 0.3) }]); steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 1.5, color: mix(INK, FILLS, 0.4), opacity: 0.6, points: [[sx - half, yy + 4], [sx + half, yy + 4]] }, { tool: 'stroke', layer: 'ui', brush: 'pen', size: 1.5, color: mix(INK, FILLS, 0.4), opacity: 0.6, points: [[sx + 5, yy - half], [sx + 5, yy + half]] }); }, 'Slab pad, joints');
    sw1(1, (sx, yy) => { box(sx, yy, [{ offset: 0, color: mix('#fff1d4', FILLC, 0.5) }, { offset: 0.4, color: mix(FILLC, FILLS, 0.55) }, { offset: 1, color: mix(INK, '#000000', 0.25) }]); steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 2.2, color: '#fffaf0', opacity: 0.85, points: [[sx - 4, yy - 10], [sx + 10, yy - 5]] }); }, 'Wet tide pool');
    sw1(2, (sx, yy) => { const cc2 = mix(mix(C.crate, pal.rust || '#b3562f', 0.3), '#fff1d4', 0.18); box(sx, yy, [{ offset: 0, color: mix(cc2, '#fff1d4', 0.45) }, { offset: 1, color: mix(cc2, FILLS, 0.22) }]); steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 1.2, color: mix(cc2, INK, 0.5), opacity: 0.5, points: [[sx - half, yy - half], [sx + half, yy + half]] }, { tool: 'stroke', layer: 'ui', brush: 'pen', size: 1.2, color: mix(cc2, INK, 0.5), opacity: 0.5, points: [[sx + half, yy - half], [sx - half, yy + half]] }); }, 'Low cover');
    sw1(3, (sx, yy) => { const hc = mix(C.tall, INK, 0.45); box(sx, yy, [{ offset: 0, color: mix(hc, '#fff1d4', 0.2) }, { offset: 0.5, color: hc }, { offset: 1, color: mix(hc, '#000000', 0.4) }]); polyFill('ui', [[sx - half + 2, yy - half + 2], [sx + half - 2, yy - half + 2], [sx + half - 2, yy - half + 12], [sx - half + 2, yy - half + 12]], mix(hc, '#fff1d4', 0.34)); }, 'High cover');
    sw1(4, (sx, yy) => { box(sx, yy, [{ offset: 0, color: mix(mix(INK, FILLS, 0.2), '#ffffff', 0.14) }, { offset: 1, color: mix(INK, FILLS, 0.3) }]); }, 'Wall');
    sw1(5, (sx, yy) => { steps.push({ tool: 'stroke', layer: 'ui', brush: 'pen', size: 5, color: mix(INK, FILLS, 0.35), points: [[sx + 14, yy - 12], [sx - 8, yy + 8]] }); arrow('ui', sx + 4, yy - 4, sx - 15, yy + 13, 11, mix(INK, FILLS, 0.35)); }, 'Shadows down-left');
  }

  if (R) {
    steps.push({ tool: 'adjust_layer', layer: 'sh-far', blur: 20 }, { tool: 'adjust_layer', layer: 'sh-near', blur: 6 }, { tool: 'adjust_layer', layer: 'wallsh', blur: 2.5 }, { tool: 'adjust_layer', layer: 'pool', blur: 1.3 }, { tool: 'adjust_layer', layer: 'kfloor', blur: 1 }, { tool: 'adjust_layer', layer: 'cover', blur: 0.7 });
    texLayers.forEach(([lyr, reg], k) => steps.push(...K.paintTexture({ layer: lyr, region: reg, strokes: 90, seed: 21 + k, sizes: [6, 12], angle: -0.2, wobble: 0.3, len: [40, 120], strokeOpacity: 0.3 }).slice(1)));
    steps.push({ tool: 'draw_gradient', layer: 'glow', type: 'radial', cx: W, cy: 0, r: 1300, r0: 0, stops: [{ offset: 0, color: rgba(KEY, 255) }, { offset: 0.5, color: rgba(KEY, 70) }, { offset: 1, color: rgba(KEY, 0) }], opacity: 0.2 });
    steps.push({ tool: 'draw_gradient', layer: 'cool', type: 'radial', cx: 0, cy: H, r: 1500, r0: 200, stops: [{ offset: 0, color: mix('#ffffff', FILLC, 0.5) }, { offset: 1, color: '#ffffff' }], opacity: 0.42 });
    steps.push({ tool: 'draw_texture', layer: 'grain', kind: 'grain', scale: 2, contrast: 1, color: '#000000', opacity: 0.5, seed: 2 });
  }

  return {
    canvas: { width: W, height: H, subject: `level sheet ${level.id}`, background: PAPER },
    steps,
    save: { png: `../out/level-${level.id}.png`, svg: `../out/level-${level.id}.svg` },
  };
}
