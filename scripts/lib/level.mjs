// Level grid model and solver. See docs/CONCEPT-SPEC.md "Level".
// A state is (x, y, keys held). Keys 1-3 open locks A-C. Picking up a key is permanent.

export const CELL = {
  '#': { name: 'wall', walk: false },
  '.': { name: 'floor', walk: true },
  'S': { name: 'start', walk: true },
  'G': { name: 'goal', walk: true },
  '~': { name: 'water', walk: false },
  '^': { name: 'hazard', walk: true, risky: true },
  'E': { name: 'enemy', walk: true, risky: true },
  '*': { name: 'reward', walk: true },
  '?': { name: 'secret', walk: true },
  '!': { name: 'checkpoint', walk: true },
  'T': { name: 'teaching', walk: true },
  'L': { name: 'landmark', walk: false },
  '1': { name: 'key', walk: true, key: 1 },
  '2': { name: 'key', walk: true, key: 2 },
  '3': { name: 'key', walk: true, key: 3 },
  'A': { name: 'lock', walk: true, lock: 1 },
  'B': { name: 'lock', walk: true, lock: 2 },
  'C': { name: 'lock', walk: true, lock: 3 },
  ' ': { name: 'void', walk: false },
  // Realism track (optional `metrics`): see docs/CONCEPT-SPEC.md "Level".
  'D': { name: 'door', walk: true },
  '_': { name: 'gap', walk: false, gap: true }, // jumpable when short enough
  'c': { name: 'low cover', walk: false, cover: true },
  'H': { name: 'high cover', walk: false, cover: true, sight: true },
  'K': { name: 'combat zone', walk: true },
};

export const METRIC_DEFAULTS = { capsule_m: 0.6, path_min_m: 2.0, path_floor_m: 1.5, door_min_m: 1.1, jump_max_m: 3.0, jump_safety: 0.8, arena_min_m: 20, cover_share: [0.1, 0.25] };
const EPS = 1e-9;

export function parseGrid(grid) {
  const errors = [];
  const h = grid.length, w = grid[0]?.length ?? 0;
  const cells = [];
  grid.forEach((row, y) => {
    if (row.length !== w) errors.push(`row ${y} has ${row.length} cells, expected ${w}`);
    [...row].forEach((ch, x) => {
      if (!CELL[ch]) errors.push(`unknown cell "${ch}" at ${x},${y}`);
      cells.push({ x, y, ch });
    });
  });
  const find = (ch) => cells.filter((c) => c.ch === ch);
  return { w, h, cells, at: (x, y) => grid[y]?.[x] ?? ' ', find, errors };
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Cheapest-route search over (x, y, keyMask). Risky cells cost more, so the route avoids them
// when a safe detour exists, the way a careful player would. Returns the path to `goalFn` or null.
const RISK_COST = 6;
function bfs(g, start, goalFn, { startMask = 0, blockLock = 0, blocked = null, jumpMax = g.jumpMax ?? 0 } = {}) {
  const k = (x, y, m) => `${x},${y},${m}`;
  const prev = new Map();
  const dist = new Map();
  const q = [[0, start.x, start.y, startMask]];
  prev.set(k(start.x, start.y, startMask), null);
  dist.set(k(start.x, start.y, startMask), 0);
  const reached = new Set();
  const done = new Set();
  while (q.length) {
    let bi = 0;
    for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i;
    const [d, x, y, m] = q.splice(bi, 1)[0];
    const here = k(x, y, m);
    if (done.has(here)) continue;
    done.add(here);
    reached.add(`${x},${y}`);
    if (goalFn(x, y, m)) {
      const path = [];
      let cur = here;
      while (cur) { const [px, py] = cur.split(',').map(Number); path.push([px, py]); cur = prev.get(cur); }
      return { path: path.reverse(), reached, mask: m };
    }
    for (const [dx, dy] of DIRS) {
      let nx = x + dx, ny = y + dy, steps = 1;
      // A straight run of `_` cells between two walkable cells is a jump edge (cost = cells + 1).
      if (CELL[g.at(nx, ny)]?.gap) {
        let n = 0;
        while (CELL[g.at(nx, ny)]?.gap) { n++; nx += dx; ny += dy; }
        if (n > jumpMax) continue;
        steps = n + 1;
      }
      const c = CELL[g.at(nx, ny)];
      if (!c || !c.walk) continue;
      if (blocked && blocked.has(`${nx},${ny}`)) continue;
      if (c.lock && (c.lock === blockLock || !(m & (1 << c.lock)))) continue;
      const nm = c.key ? m | (1 << c.key) : m;
      const key = k(nx, ny, nm);
      const nd = d + (c.risky ? RISK_COST : 1) + steps - 1;
      if (dist.has(key) && dist.get(key) <= nd) continue;
      dist.set(key, nd);
      prev.set(key, here);
      q.push([nd, nx, ny, nm]);
    }
  }
  return { path: null, reached, mask: 0 };
}

export function solve(level) {
  const g = parseGrid(level.grid || []);
  const errors = [...g.errors];
  const warnings = [];
  const S = g.find('S'), G = g.find('G');
  if (S.length !== 1) errors.push(`expected exactly one S, found ${S.length}`);
  if (G.length !== 1) errors.push(`expected exactly one G, found ${G.length}`);
  if (errors.length) return { ok: false, errors, warnings, grid: g, criticalPath: [], optionalPaths: [] };
  const s = S[0], goal = G[0];
  const mt = { ...METRIC_DEFAULTS, ...(level.metrics || {}) };
  const cellM = typeof level.cell_m === 'number' && level.cell_m > 0 ? level.cell_m : 1;
  g.cellM = cellM;
  g.jumpMax = typeof mt.jump_max_m === 'number' && typeof mt.jump_safety === 'number' ? Math.max(0, Math.floor((mt.jump_max_m * mt.jump_safety) / cellM + EPS)) : 0;

  // Critical path: shortest route S -> G with keys.
  const crit = bfs(g, s, (x, y) => x === goal.x && y === goal.y);
  if (!crit.path) errors.push('G is not reachable from S');

  // Every key reachable without passing its own lock; every lock has a key.
  for (const n of [1, 2, 3]) {
    const keys = g.find(String(n)), locks = g.find('ABC'[n - 1]);
    if (locks.length && !keys.length) errors.push(`lock ${'ABC'[n - 1]} has no key ${n}`);
    for (const kc of keys) {
      const r = bfs(g, s, (x, y) => x === kc.x && y === kc.y, { blockLock: n });
      if (!r.path) errors.push(`key ${n} at ${kc.x},${kc.y} is not reachable without its own lock ${'ABC'[n - 1]}`);
    }
    if (keys.length && !locks.length) warnings.push(`key ${n} opens nothing`);
  }

  // Risk on the critical path.
  if (crit.path) {
    const risky = crit.path.filter(([x, y]) => CELL[g.at(x, y)].risky).length;
    if (risky > 3) errors.push(`critical path crosses ${risky} hazard/enemy cells (max 3)`);
    // A path with no risk is one forced line: the player has nothing to weigh (play rubric: choices, challenge).
    else if (risky === 0) warnings.push('critical path crosses no hazard or enemy cell: add a short risky way beside a longer safe one');
  }

  // Optional content: rewards and secrets reachable; the route to each from the nearest critical cell.
  const optionalPaths = [];
  const critSet = new Set((crit.path || []).map(([x, y]) => `${x},${y}`));
  for (const c of [...g.find('*'), ...g.find('?')]) {
    const r = bfs(g, s, (x, y) => x === c.x && y === c.y);
    if (!r.path) { errors.push(`${CELL[c.ch].name} at ${c.x},${c.y} is not reachable`); continue; }
    // trim the shared prefix with the critical path
    let i = 0;
    while (i < r.path.length - 1 && critSet.has(`${r.path[i + 1][0]},${r.path[i + 1][1]}`)) i++;
    optionalPaths.push(r.path.slice(i));
  }

  // Unreachable walkable cells (all keys held).
  const all = bfs(g, s, () => false, { startMask: 0b1110 });
  const unreachable = g.cells.filter((c) => CELL[c.ch]?.walk && !all.reached.has(`${c.x},${c.y}`));
  if (unreachable.length) warnings.push(`${unreachable.length} walkable cells cannot be reached, e.g. ${unreachable.slice(0, 3).map((c) => `${c.x},${c.y}`).join(' ')}`);

  // Zones and sightlines.
  for (const z of level.zones || []) {
    if (z.x < 0 || z.y < 0 || z.x + z.w > g.w || z.y + z.h > g.h) errors.push(`zone "${z.label}" is outside the grid`);
  }
  const targets = [...g.find('L'), ...g.find('G')];
  const nearTarget = ([x, y]) => targets.some((t) => Math.abs(t.x - x) <= 1 && Math.abs(t.y - y) <= 1);
  if ((level.sightlines || []).length && !(level.sightlines || []).some((l) => nearTarget(l.to)))
    errors.push('no sightline ends on or next to a landmark L or the goal G');
  if (!(level.sightlines || []).length) warnings.push('no sightlines');

  // A lock the critical path never crosses can be skipped: the gate teaches nothing.
  for (const n of [1, 2, 3]) {
    const L = 'ABC'[n - 1];
    if (g.find(L).length && !(crit.path || []).some(([x, y]) => g.at(x, y) === L))
      warnings.push(`lock ${L} is not on the critical path, so the player can skip it`);
  }
  const walkable = g.cells.filter((c) => CELL[c.ch]?.walk).length;
  let optionalShare = walkable ? 1 - critSet.size / walkable : 0;
  // A metric level draws a wide road at 0.5 m cells, and its arenas are open on purpose: count the cells
  // within half the minimum path width of the route as on the route, and leave arena (K) cells out.
  if (level.metrics && crit.path && level.cell_m > 0) {
    const half = Math.max(0, Math.floor(((level.metrics.path_min_m ?? 2.0) / level.cell_m) / 2));
    const band = new Set();
    for (const [px, py] of crit.path) for (let dy = -half; dy <= half; dy++) for (let dx = -half; dx <= half; dx++) band.add(`${px + dx},${py + dy}`);
    const pool = g.cells.filter((c) => CELL[c.ch]?.walk && c.ch !== 'K');
    const on = pool.filter((c) => band.has(`${c.x},${c.y}`)).length;
    optionalShare = pool.length ? 1 - on / pool.length : 0;
  }
  if (crit.path && optionalShare > 0.75) warnings.push(`only ${Math.round((1 - optionalShare) * 100)}% of walkable cells are on the critical path: the level may feel aimless`);
  const result = { ok: true, errors, warnings, grid: g, criticalPath: crit.path || [], optionalPaths, stats: { w: g.w, h: g.h, walkable, critical: critSet.size, optionalShare: Number(optionalShare.toFixed(2)) } };
  if (level.metrics) {
    const m = metricsCheck(level, result);
    errors.push(...m.errors);
    warnings.push(...m.warnings);
    result.stats.metrics = m.stats;
  }
  result.ok = errors.length === 0;
  return result;
}

// True when no `#` or `H` cell lies between the two cells. Low cover `c` does not block sight.
// The end cells themselves never block.
export function sightClear(g, from, to) {
  const [x0, y0] = from, [x1, y1] = to;
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4));
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
    if ((x === x0 && y === y0) || (x === x1 && y === y1)) continue;
    const ch = g.at(x, y);
    if (ch === '#' || ch === 'H') return { clear: false, at: [x, y] };
  }
  return { clear: true };
}

const r3 = (v) => Math.round(v * 1000) / 1000;

// Real-world metric checks for a level that carries `metrics`. Messages are prefixed "metrics:".
export function metricsCheck(level, res) {
  const errors = [], warnings = [];
  const E = (m) => errors.push(`metrics: ${m}`), W = (m) => warnings.push(`metrics: ${m}`);
  const g = res.grid;
  const stats = { minPathWidth_m: null, doors: [], jumps: [], arenas: [] };
  const raw = level.metrics || {};

  // 6. Config sanity.
  const posNum = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
  if (!posNum(level.cell_m)) E('level.cell_m must be a positive number when metrics is set');
  for (const [k, v] of Object.entries(raw)) {
    if (k === 'cover_share') {
      if (!(Array.isArray(v) && v.length === 2 && v.every(posNum) && v[0] <= v[1])) E('cover_share must be [min, max] with 0 < min <= max');
    } else if (!posNum(v)) E(`${k} must be a positive number, got ${JSON.stringify(v)}`);
  }
  if (errors.length) return { errors, warnings, stats };
  const mt = { ...METRIC_DEFAULTS, ...raw };
  const cm = level.cell_m;
  if (mt.capsule_m > cm * 2) W(`capsule_m ${mt.capsule_m} is more than twice cell_m ${cm}`);
  const jumpLimit = mt.jump_max_m * mt.jump_safety;

  const walk = (x, y) => CELL[g.at(x, y)]?.walk === true;
  const run = (x, y, dx, dy) => { let n = 1; for (let i = 1; walk(x + dx * i, y + dy * i); i++) n++; for (let i = 1; walk(x - dx * i, y - dy * i); i++) n++; return n; };
  const width = (x, y, dx = 1, dy = 0) => run(x, y, dx, dy) * cm; // run along (dx,dy)
  const clearWidth = (x, y) => Math.min(run(x, y, 1, 0), run(x, y, 0, 1)) * cm;

  // Path for width and jump checks: the critical path, or when G is unreachable the cheapest
  // route with unlimited jumps so an over-long gap can be named.
  let path = res.criticalPath;
  if (!path.length) {
    const S = g.find('S')[0], G = g.find('G')[0];
    if (S && G) path = bfs(g, S, (x, y) => x === G.x && y === G.y, { jumpMax: Infinity }).path || [];
  }

  // 3. Jumps.
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i];
    const d = Math.abs(bx - ax) + Math.abs(by - ay);
    if (d <= 1) continue;
    const length_m = r3((d - 1) * cm), safe = length_m <= jumpLimit + EPS;
    stats.jumps.push({ length_m, safe });
    if (!safe) E(`jump of ${length_m} m at ${ax},${ay} -> ${bx},${by} exceeds the safe limit ${r3(jumpLimit)} m`);
    else if (length_m >= jumpLimit * 0.9 - EPS) W(`jump of ${length_m} m at ${ax},${ay} -> ${bx},${by} is within 10% of the safe limit ${r3(jumpLimit)} m`);
  }

  // 1. Path width.
  let worst = null, belowFloor = 0, belowMin = 0;
  for (const [x, y] of path) {
    if (g.at(x, y) === 'D') continue;
    const w = clearWidth(x, y);
    if (w + EPS < mt.path_floor_m) belowFloor++;
    if (w + EPS < mt.path_min_m) belowMin++;
    if (!worst || w < worst.w) worst = { x, y, w };
  }
  if (worst) {
    stats.minPathWidth_m = r3(worst.w);
    if (belowFloor) E(`path width ${r3(worst.w)} m at ${worst.x},${worst.y} is below the floor ${mt.path_floor_m} m (${belowFloor} cells)`);
    else if (belowMin) W(`path width ${r3(worst.w)} m at ${worst.x},${worst.y} is below ${mt.path_min_m} m (${belowMin} cells)`);
  }

  // 2. Doors: connected groups of D.
  const groups = (pred) => {
    const seen = new Set(), out = [];
    for (const c of g.cells) {
      if (!pred(c.ch) || seen.has(`${c.x},${c.y}`)) continue;
      const grp = [], q = [[c.x, c.y]];
      seen.add(`${c.x},${c.y}`);
      while (q.length) {
        const [x, y] = q.pop(); grp.push([x, y]);
        for (const [dx, dy] of DIRS) { const k = `${x + dx},${y + dy}`; if (!seen.has(k) && pred(g.at(x + dx, y + dy))) { seen.add(k); q.push([x + dx, y + dy]); } }
      }
      out.push(grp);
    }
    return out;
  };
  const bbox = (cells) => { const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return { x0, x1, y0, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 }; };
  for (const grp of groups((ch) => ch === 'D')) {
    const b = bbox(grp), w_m = r3(Math.max(b.w, b.h) * cm);
    stats.doors.push({ x: b.x0, y: b.y0, width_m: w_m });
    if (w_m + EPS < mt.door_min_m) E(`door at ${b.x0},${b.y0} is ${w_m} m wide, below ${mt.door_min_m} m`);
    // Corridor width: the narrowest walkable run across the travel direction on either side.
    let corridor = Infinity;
    for (const [x, y] of grp) for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (g.at(nx, ny) === 'D' || !walk(nx, ny)) continue;
      corridor = Math.min(corridor, width(nx, ny, dy !== 0 ? 1 : 0, dx !== 0 ? 1 : 0));
    }
    if (Number.isFinite(corridor) && w_m + EPS >= corridor) W(`door at ${b.x0},${b.y0} (${w_m} m) is not narrower than its corridor (${r3(corridor)} m)`);
  }

  // 4 + 5. Arenas: connected groups of K.
  const S = g.find('S')[0];
  for (const grp of groups((ch) => ch === 'K')) {
    const kset = new Set(grp.map(([x, y]) => `${x},${y}`));
    const cover = new Map();
    for (const [x, y] of grp) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (CELL[g.at(x + dx, y + dy)]?.cover) cover.set(`${x + dx},${y + dy}`, [x + dx, y + dy]);
    const cov = [...cover.values()];
    const b = bbox([...grp, ...cov]);
    const w_m = r3(b.w * cm), h_m = r3(b.h * cm), share = r3(cov.length / grp.length);
    const at = `arena at ${b.x0},${b.y0}`;
    stats.arenas.push({ w_m, h_m, coverShare: share });
    if (w_m + EPS < mt.arena_min_m || h_m + EPS < mt.arena_min_m) W(`${at} is ${w_m} x ${h_m} m, below ${mt.arena_min_m} m on a side`);
    if (!cov.length) E(`${at} has no cover`);
    else {
      if (share < mt.cover_share[0] - EPS || share > mt.cover_share[1] + EPS) W(`${at} cover share ${share} is outside ${mt.cover_share[0]}-${mt.cover_share[1]}`);
      const rows = new Map();
      for (const [x, y] of cov) { if (!rows.has(y)) rows.set(y, []); rows.get(y).push(x); }
      const gaps = [];
      for (const xs of rows.values()) { xs.sort((a, c) => a - c); for (let i = 1; i < xs.length; i++) gaps.push(xs[i] - xs[i - 1]); }
      if (cov.length >= 3 && gaps.length && gaps.every((v) => v === gaps[0])) W(`${at} has evenly spaced cover (every ${gaps[0]} cells)`);
    }
    // Two node-disjoint routes from S into the arena.
    if (S) {
      const into = (x, y) => kset.has(`${x},${y}`);
      const r1 = bfs(g, S, into, { startMask: 0b1110 });
      let routes = 0;
      if (r1.path) {
        routes = 1;
        const blocked = new Set(r1.path.slice(1).map(([x, y]) => `${x},${y}`));
        if (bfs(g, S, into, { startMask: 0b1110, blocked }).path) routes = 2;
      }
      if (routes < 2) W(`${at} has ${routes} route${routes === 1 ? '' : 's'} from the start, flanking needs 2`);
    }
  }

  // Sightlines must respect the real blockers: # and H block, c does not.
  (level.sightlines || []).forEach((l, i) => {
    const r = sightClear(g, l.from, l.to);
    if (!r.clear) W(`sightline ${i} is blocked at ${r.at.join(',')}`);
  });

  return { errors, warnings, stats };
}

// Collapse a cell path to its turning points, for a clean drawn line.
export function corners(path) {
  if (path.length < 3) return path.slice();
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i], [cx, cy] = path[i + 1];
    if (bx - ax !== cx - bx || by - ay !== cy - by) out.push(path[i]);
  }
  out.push(path[path.length - 1]);
  return out;
}
