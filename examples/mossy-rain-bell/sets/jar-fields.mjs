import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { P as P0, Scene, ellipse, poly, rrect as rr, fill as f, stroke as kstroke, star } from '../../../scripts/lib/kit.mjs';
const P = { ...P0, terracotta_shade: '#b8583a' }; // partner shade for terracotta (also in concept.json)
const s = new Scene(1280, 720, { name: 'set-jar-fields', background: P.paper, save: '../out/set-jar-fields.png' });
const ell = (cx, cy, rx, ry, { rotation } = {}) => ellipse(cx, cy, rx, ry, rotation);
const stroke = (layer, points, size, color, o = {}) => kstroke(layer, points, color, size, { brush: 'ink', smooth: true, taper: 0, ...o });
const HZ = 446; // horizon
// deterministic jitter
const h = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// VALUE PLAN (3 groups by plane): FAR = light (sand/paper sky, pale hills, small pale jars),
// MIDDLE = mid (field sand_shade then terracotta, mid jars), NEAR = dark (terracotta_shade foreground, thorn frame, shadows).
// The LANDMARK bell tower is the darkest mass (thistle_shade + ink) against the lightest sky (paper).
// sky: flat bands, all light; a hard paper beam from the sun corner (sky only, opaque)
s.layer('sky');
s.push(f('sky', poly([[0,0],[1280,0],[1280,300],[0,300]]), P.sand));
s.push(f('sky', poly([[0,300],[1280,300],[1280,HZ],[0,HZ]]), P.paper));
s.push(f('sky', poly([[120,0],[420,0],[581,HZ],[306,HZ]]), P.paper));

// far plane: flat pale hills (white group), tiny jar rows, thorn fence, bell tower landmark. No blur, no ink.
s.layer('far');
s.push(f('far', poly([[0,HZ],[0,414],[160,398],[360,418],[560,404],[800,422],[1040,402],[1280,414],[1280,HZ]], true), P.sand));
// thorn fence: small dark teeth along the horizon, regular rhythm
for (let x = 0; x < 1280; x += 32) s.push(f('far', poly([[x,HZ-2],[x+16,HZ-2-18],[x+32,HZ-2]]), P.thistle));
// distant bell tower (level landmark): dark, heavy, ink-outlined so it reads in the value study
s.part('tower', [
  poly([[962,HZ-10],[976,252],[1004,252],[1018,HZ-10]]), rr(944, 238, 92, 16, 6),
  rr(948, 184, 10, 56, 3), rr(1022, 184, 10, 56, 3), rr(942, 176, 96, 12, 5),
  poly([[990,184],[990,184],[1008,188],[1016,210],[1028,228],[1034,238],[946,238],[952,228],[964,210],[972,188]], true),
], { color: P.thistle_shade, ow: 7, shade: P.ink, off: [-16, -4] });
s.part('towerlit', [poly([[990,190],[990,190],[1006,194],[1014,212],[1024,228],[1030,236],[950,236],[956,228],[966,212],[974,194]], true)], { color: P.moss, shade: P.moss_shade, off: [-8, -4], ow: 3 });
s.push(f('towerlit-shade', ell(990, 226, 22, 5), P.gold));

// ground in three flat value bands by plane: far field (mid-light), middle field (mid), near field (dark)
s.layer('ground');
s.push(f('ground', poly([[0,HZ],[1280,HZ],[1280,720],[0,720]]), P.sand_shade));
s.push(f('ground', poly([[0,512],[300,520],[640,510],[980,522],[1280,512],[1280,720],[0,720]]), P.terracotta));
s.push(f('ground', poly([[0,650],[320,662],[640,654],[960,664],[1280,652],[1280,720],[0,720]]), P.ink));
for (let x = -640; x <= 1920; x += 160) s.push(stroke('ground', [[640 + (x - 640) * 0.03, HZ],[x, 640 + (x % 3)]], 4, P.terracotta_shade, { smooth: false }));
s.part('path', [poly([[596,HZ],[684,HZ],[990,720],[290,720]])], { color: P.sand, ow: 6, shade: P.sand_shade, off: [-26, 0] });
s.push(stroke('path', [[470,540],[490,548],[520,544]], 3, P.sand_shade, { smooth: false }));
s.push(stroke('path', [[760,600],[790,596],[812,606]], 3, P.sand_shade, { smooth: false }));

// jar rows, back to front. Each jar varies in scale, tilt, offset and cloud mood.
// three scale bands: FAR small and simplified (one regular row, one flat shape each), MID medium (face, plain tag),
// NEAR big (face, string and price tag). Only far is regular and untilted; mid and near vary a little.
const rows = [
  { y: 480, s: 0.36, gap: 62, aisle: 108, n: 9, band: 'far' },
  { y: 584, s: 0.85, gap: 170, aisle: 224, n: 3, band: 'mid' },
  { y: 716, s: 1.5, gap: 330, aisle: 420, n: 2, band: 'near' },
];
const MOODS = ['happy', 'sad', 'sleepy', 'worried', 'surprised', 'grin'];
const jars = [];
rows.forEach((r, ri) => {
  for (let i = 0; i < r.n; i++) for (const sd of [-1, 1]) {
    const seed = ri * 40 + i * 2 + (sd > 0 ? 1 : 0) + 3, far = r.band === 'far';
    const x = 640 + sd * (r.aisle + i * r.gap) + (far ? 0 : (h(seed) - 0.5) * 36);
    if (x < -20 || x > 1300) continue;
    jars.push({ ri, band: r.band, x, by: r.y + (far ? 0 : (h(seed + 9) - 0.5) * 14), k: far ? r.s : r.s * (0.9 + 0.2 * h(seed + 1)), tilt: far ? 0 : (h(seed + 2) - 0.5) * (ri === 2 ? 10 : 18), mood: MOODS[Math.floor(h(seed + 3) * MOODS.length)], tag: !far && h(seed + 4) > 0.15 ? { side: h(seed + 5) > 0.5 ? 1 : -1, drop: 56 + 36 * h(seed + 6), len: 0.8 + 0.5 * h(seed + 7), tilt: (h(seed + 8) - 0.5) * 30 } : null, seed });
  }
});
const rot = (j, px, py) => { const a = j.tilt * Math.PI / 180, dx = px - j.x, dy = py - j.by; return [j.x + dx * Math.cos(a) - dy * Math.sin(a), j.by + dx * Math.sin(a) + dy * Math.cos(a)]; };
const jarShapes = (j) => { const { x, by, k, tilt } = j; const b = rot(j, x, by - 46 * k), n = rot(j, x, by - 93 * k), l = rot(j, x, by - 109 * k);
  return [ell(b[0], b[1], 36 * k, 46 * k, { rotation: tilt }), rr(n[0] - 15 * k, n[1] - 15 * k, 30 * k, 30 * k, 7 * k, tilt), rr(l[0] - 19 * k, l[1] - 7 * k, 38 * k, 14 * k, 6 * k, tilt)]; };
const cloudShapes = (j) => { const { k } = j; return [[-12,-40,14,12],[6,-50,17,15],[16,-36,13,10],[0,-32,24,9]].map(([dx, dy, rx, ry]) => { const p = rot(j, j.x + dx * k, j.by + dy * k); return ell(p[0], p[1], rx * k, ry * k); }); };

s.layer('cast');
jars.filter((j) => j.band !== 'far').forEach((j) => s.push(f('cast', ell(j.x + 24 * j.k, j.by + 3 * j.k, 38 * j.k, 9 * j.k), j.band === "near" ? P.terracotta_shade : P.terracotta_shade)));
// far jars: one flat pale part, thin pale outline, no face, tag or shadow
s.part('jarsfar', jars.filter((j) => j.band === 'far').flatMap(jarShapes), { color: P.paper, ow: 2, ink: P.sand_shade });
[['mid', 1], ['near', 2]].forEach(([band, gi]) => {
  const js = jars.filter((j) => j.band === band);
  s.part('jars' + gi, js.flatMap(jarShapes), { color: P.sky, shade: P.sky_shade, ow: band === 'near' ? 6 : 4, off: [-9, -6] });
  js.forEach((j) => cloudShapes(j).forEach((c) => s.push(f('jars' + gi + '-shade', c, P.paper))));
  js.forEach((j) => { const p = rot(j, j.x - 21 * j.k, j.by - 58 * j.k); s.push(f('jars' + gi + '-shade', ell(p[0], p[1], 5 * j.k, 20 * j.k, { rotation: 10 + j.tilt }), P.paper)); });
});

// gold seals, strings and price tags: vary side, hang height, length and tilt
s.layer('tags'); s.push({ tool: 'add_layer', name: 'tags-ink', below: 'tags' });
const tagPoly = (x, y, k, a) => { const c = Math.cos(a * Math.PI / 180), sn = Math.sin(a * Math.PI / 180);
  return poly([[-12,0],[12,0],[12,28],[0,38],[-12,28]].map(([px, py]) => [x + (px * c - py * sn) * k, y + (px * sn + py * c) * k])); };
const tagList = jars.filter((j) => j.band !== 'far' && j.x > 60 && j.x < 1220);
tagList.forEach((j) => {
  const p = rot(j, j.x, j.by - 100 * j.k);
  s.push(f('tags', rr(p[0] - 17 * j.k, p[1] - 4.5 * j.k, 34 * j.k, 9 * j.k, 4 * j.k, j.tilt), P.gold));
  if (j.tag) { const t = j.tag, tx = j.x + t.side * 26 * j.k * t.len, ty = j.by - t.drop * j.k; s.push(f('tags', tagPoly(tx, ty, j.k, t.tilt), P.gold)); }
});
s.push({ tool: 'layer_effect', effect: 'outline', layer: 'tags', targetLayer: 'tags-ink', size: 3, color: P.ink });

// thistles (accent) front left and right, small
s.layer('thistles');
const thistle = (x, y, k) => {
  s.push(stroke('thistles', [[x, y + 150 * k],[x - 6 * k, y + 80 * k],[x, y + 30 * k]], 9 * k, P.moss_shade, { outline: P.ink, outlineWidth: 3 }));
  s.push(f('thistles', poly([[x - 40*k,y+104*k],[x - 20*k,y+60*k],[x - 6*k,y+100*k]]), P.moss_shade));
  s.push(f('thistles', poly([[x + 40*k,y+110*k],[x + 20*k,y+66*k],[x + 6*k,y+104*k]]), P.moss_shade));
  s.push(f('thistles', ell(x, y + 30 * k, 22 * k, 17 * k), P.moss_shade));
  for (let a = -2; a <= 2; a++) s.push(f('thistles', poly([[x + a * 10 * k - 6 * k, y + 20 * k],[x + a * 13 * k, y - 20 * k + Math.abs(a) * 5 * k],[x + a * 10 * k + 6 * k, y + 20 * k]]), P.thistle));
};
thistle(150, 590, 0.65); thistle(1140, 586, 0.65);
s.push({ tool: 'add_layer', name: 'thistles-ink', below: 'thistles' }, { tool: 'layer_effect', effect: 'outline', layer: 'thistles', targetLayer: 'thistles-ink', size: 3, color: P.ink });

// thorn frame, slimmed: a thin crown and two narrow posts (keeps the stifling read, stays near 10% accent)
const canopy = [[0,0],[1280,0],[1280,10]];
for (let x = 1280; x > 0; x -= 52) { canopy.push([x - 26, 10 + 18 + ((x * 7) % 5) * 3]); canopy.push([x - 52, 10]); }
canopy.push([0,10]);
const postL = poly([[0,720],[0,260],[8,214],[16,262],[26,244],[28,300],[34,720]]);
const postR = poly([[1280,720],[1280,254],[1272,208],[1264,258],[1254,240],[1252,296],[1246,720]]);
s.part('thorns', [poly(canopy), postL, postR], { color: P.thistle_shade, ow: 4, shade: P.thistle, off: [-8, -6] });

// ink lines: strings, cloud faces
s.layer('lines');
tagList.forEach((j) => { const p = rot(j, j.x, j.by - 96 * j.k);
  if (!j.tag) return; const t = j.tag, tx = j.x + t.side * 26 * j.k * t.len, ty = j.by - t.drop * j.k;
  s.push(stroke('lines', [[p[0], p[1]],[tx, ty]], Math.max(2, 2.5 * j.k), P.ink, { smooth: false }));
  if (j.band === 'near') s.push({ tool: 'draw_text', layer: 'lines', text: ['$5', '$5', '$9', '$4'][j.seed % 4], x: tx, y: ty + 8 * j.k, size: Math.round(15 * j.k), font: 'bold', align: 'center', color: P.ink });
  else s.push(stroke('lines', [[tx - 4 * j.k, ty + 14 * j.k],[tx + 4 * j.k, ty + 14 * j.k]], 2, P.ink, { smooth: false }));
});
jars.filter((j) => j.k >= 0.6).forEach((j) => {
  const k = j.k, p = (dx, dy) => rot(j, j.x + dx * k, j.by + dy * k), e1 = p(-3, -42), e2 = p(13, -42), m = p(5, -34);
  const dot = (q, r = 2.4) => s.push(f('lines', ell(q[0], q[1], r * k, r * k), P.ink));
  const arc = (a, b, c) => s.push(stroke('lines', [p(...a), p(...b), p(...c)], 2.4 * k, P.ink));
  if (j.mood === 'sleepy') { arc([-7, -42], [-3, -39], [1, -42]); arc([9, -42], [13, -39], [17, -42]); } else { dot(e1); dot(e2, j.mood === 'surprised' ? 3 : 2.4); }
  if (j.mood === 'happy') arc([-1, -36], [5, -31], [11, -36]);
  else if (j.mood === 'sad') arc([-1, -31], [5, -35], [11, -31]);
  else if (j.mood === 'worried') { arc([-1, -34], [3, -36], [5, -33]); arc([5, -33], [8, -31], [11, -34]); }
  else if (j.mood === 'surprised') s.push(f('lines', ell(m[0], m[1], 3.4 * k, 4 * k), P.ink));
  else if (j.mood === 'grin') arc([-3, -36], [5, -29], [13, -36]);
  else arc([2, -34], [6, -33], [9, -34]);
});
for (const [x, y] of [[300,470],[520,462],[760,468],[980,466]]) s.push(stroke('lines', [[x,y],[x+20,y-4],[x+40,y],[x+60,y-4]], 3, P.paper));

// glints (opaque paper stars; the sun beam is the opaque wedge in the sky)
for (const [x, y, r] of [[300,540,11],[905,566,11],[165,650,14],[1085,654,14]]) s.push(star('lines', x, y, r, P.paper));
s.writeScene(join(dirname(fileURLToPath(import.meta.url)), 'jar-fields.scene.json'));
