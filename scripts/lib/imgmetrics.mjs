// Image metrics for concept art: numbers a critic's opinion cannot override.
// All functions take an analysis image { w, h, L, a, b, A } made by analyse() (CIE Lab per pixel, alpha 0-1).
//
//   valueStructure  3 value groups by multi-level Otsu; eta = between-group variance / total variance
//                   (1.0: three flat values, low: a muddy spread). The squint test runs it at 48 px wide.
//   paletteFit      share of pixels farther than dE from every palette colour (cartoon) or from every
//                   mix of two palette colours (realism: painted blends between palette colours are on palette)
//   depth           RMS contrast and mean chroma of a far band against a near band (atmospheric perspective)
//   focal           the most contrasty window (or a given one): its contrast against the whole, and its
//                   distance to the nearest rule-of-thirds point
//   flatShare       share of pixels in perfectly flat 3x3 neighbourhoods (the "flat digital fill" look)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const { decodePNG } = await import(pathToFileURL(join(HERE, '..', '..', 'vendor', 'drawing-mcp', 'src', 'png.js')).href);

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);

export function rgbToLab(r, g, b) {
  const R = lin(r / 255), G = lin(g / 255), B = lin(b / 255);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const fx = f(X), fy = f(Y), fz = f(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export const hexToLab = (hex) => rgbToLab(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));

// Box-downsample to at most maxW wide and convert to Lab. Transparent pixels are composited over `bg`.
export function analyse(img, maxW = 480, bg = [255, 255, 255]) {
  const s = Math.max(1, img.width / maxW);
  const w = Math.max(1, Math.round(img.width / s)), h = Math.max(1, Math.round(img.height / s));
  const L = new Float32Array(w * h), a = new Float32Array(w * h), b = new Float32Array(w * h), A = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * s), y1 = Math.max(y0 + 1, Math.floor((y + 1) * s));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * s), x1 = Math.max(x0 + 1, Math.floor((x + 1) * s));
      let r = 0, g = 0, bl = 0, al = 0, n = 0;
      for (let yy = y0; yy < Math.min(y1, img.height); yy++) for (let xx = x0; xx < Math.min(x1, img.width); xx++) {
        const i = (yy * img.width + xx) * 4, o = img.data[i + 3] / 255;
        r += img.data[i] * o + bg[0] * (1 - o); g += img.data[i + 1] * o + bg[1] * (1 - o); bl += img.data[i + 2] * o + bg[2] * (1 - o); al += o; n++;
      }
      const lab = rgbToLab(r / n, g / n, bl / n), k = y * w + x;
      L[k] = lab[0]; a[k] = lab[1]; b[k] = lab[2]; A[k] = al / n;
    }
  }
  return { w, h, L, a, b, A };
}

export const loadAnalysis = (path, maxW) => analyse(decodePNG(readFileSync(path)), maxW);

// Three value groups over the opaque pixels (alpha > 0.5).
export function valueStructure(im) {
  const hist = new Float64Array(101);
  let n = 0;
  for (let i = 0; i < im.L.length; i++) if (im.A[i] > 0.5) { hist[Math.max(0, Math.min(100, Math.round(im.L[i])))]++; n++; }
  if (!n) return { eta: 0, groups: [], thresholds: [] };
  const P = [0], S = [0];
  for (let v = 0; v <= 100; v++) { P.push(P[v] + hist[v]); S.push(S[v] + v * hist[v]); }
  const mu = S[101] / n;
  let tot = 0;
  for (let v = 0; v <= 100; v++) tot += hist[v] * (v - mu) ** 2;
  const cls = (lo, hi) => { const p = P[hi] - P[lo]; return p ? { p, m: (S[hi] - S[lo]) / p } : { p: 0, m: 0 }; };
  let best = -1, t = [0, 0];
  for (let t1 = 1; t1 < 100; t1++) for (let t2 = t1 + 1; t2 <= 100; t2++) {
    const between = [cls(0, t1), cls(t1, t2), cls(t2, 101)].reduce((acc, c) => acc + c.p * (c.m - mu) ** 2, 0);
    if (between > best) { best = between; t = [t1, t2]; }
  }
  const groups = [cls(0, t[0]), cls(t[0], t[1]), cls(t[1], 101)].map((c) => ({ share: +(c.p / n).toFixed(3), mean: +c.m.toFixed(1) }));
  return { eta: tot ? +(best / tot).toFixed(3) : 1, thresholds: t, groups };
}

export function squint(img, w = 48) { return valueStructure(analyse(img, w)); }

const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
function segDist(p, u, v) {
  const d = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], len = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - u[0]) * d[0] + (p[1] - u[1]) * d[1] + (p[2] - u[2]) * d[2]) / len)) : 0;
  return dist(p, [u[0] + t * d[0], u[1] + t * d[1], u[2] + t * d[2]]);
}

// paletteHex: array of '#rrggbb'. mixes: also accept any blend of two palette colours.
export function paletteFit(im, paletteHex, { dE = 12, mixes = false } = {}) {
  const pal = [...new Set([...paletteHex, '#ffffff'])].map(hexToLab);
  let off = 0, n = 0;
  for (let i = 0; i < im.L.length; i += 2) {
    if (im.A[i] <= 0.5) continue;
    const p = [im.L[i], im.a[i], im.b[i]];
    let best = Infinity;
    for (const q of pal) best = Math.min(best, dist(p, q));
    if (mixes && best > dE) for (let j = 0; j < pal.length && best > dE; j++) for (let k = j + 1; k < pal.length; k++) best = Math.min(best, segDist(p, pal[j], pal[k]));
    if (best > dE) off++;
    n++;
  }
  return { offShare: n ? +(off / n).toFixed(3) : 0, dE, mixes };
}

function bandStats(im, y0f, y1f) {
  const y0 = Math.floor(im.h * y0f), y1 = Math.ceil(im.h * y1f);
  let sL = 0, sL2 = 0, sC = 0, n = 0;
  for (let y = y0; y < y1; y++) for (let x = 0; x < im.w; x++) {
    const i = y * im.w + x;
    sL += im.L[i]; sL2 += im.L[i] ** 2; sC += Math.hypot(im.a[i], im.b[i]); n++;
  }
  const m = sL / n;
  return { contrast: +Math.sqrt(Math.max(0, sL2 / n - m * m)).toFixed(2), chroma: +(sC / n).toFixed(2), lightness: +m.toFixed(1) };
}

function bandMean(im, y0f, y1f) {
  const y0 = Math.floor(im.h * y0f), y1 = Math.ceil(im.h * y1f);
  let L = 0, a = 0, b = 0, n = 0;
  for (let y = y0; y < y1; y++) for (let x = 0; x < im.w; x++) { const i = y * im.w + x; L += im.L[i]; a += im.a[i]; b += im.b[i]; n++; }
  return [L / n, a / n, b / n];
}

// far/near/sky: [y0, y1] as fractions of the height. Defaults suit an eye-level landscape; a realism set
// declares its own bands in concept.json (the drawing script knows where it put each plane).
// haze: distance of the far band from the sky colour over that of the near band. Atmospheric perspective
// pulls far planes toward the atmosphere colour, whatever that colour is (blue sky, grey fog, orange sunset),
// so this holds for a sunset where "far is less saturated" does not (research/07 section 2.4, gate G11).
export function depth(im, far = [0.25, 0.45], near = [0.75, 1], sky = [0, 0.12]) {
  const F = bandStats(im, ...far), N = bandStats(im, ...near);
  const S = bandMean(im, ...sky), fm = bandMean(im, ...far), nm = bandMean(im, ...near);
  return {
    far: F, near: N,
    contrastRatio: +(N.contrast / Math.max(0.5, F.contrast)).toFixed(2),
    chromaRatio: +(F.chroma / Math.max(0.5, N.chroma)).toFixed(2),
    haze: +(dist(fm, S) / Math.max(0.5, dist(nm, S))).toFixed(2),
  };
}

function rms(im, x0, y0, w, h) {
  let s = 0, s2 = 0, n = 0;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const v = im.L[y * im.w + x]; s += v; s2 += v * v; n++; }
  const m = s / n;
  return Math.sqrt(Math.max(0, s2 / n - m * m));
}

// win: { x, y, w, h } as fractions of the image, or null to search for the most contrasty window (1/4 size).
export function focal(im, win = null) {
  const ww = Math.max(2, Math.round(im.w / 4)), wh = Math.max(2, Math.round(im.h / 4));
  let box;
  if (win) box = { x: Math.round(win.x * im.w), y: Math.round(win.y * im.h), w: Math.max(2, Math.round(win.w * im.w)), h: Math.max(2, Math.round(win.h * im.h)) };
  else {
    let best = -1;
    const step = Math.max(1, Math.round(ww / 4));
    for (let y = 0; y + wh <= im.h; y += step) for (let x = 0; x + ww <= im.w; x += step) {
      const c = rms(im, x, y, ww, wh);
      if (c > best) { best = c; box = { x, y, w: ww, h: wh }; }
    }
  }
  const ratio = rms(im, box.x, box.y, box.w, box.h) / Math.max(0.5, rms(im, 0, 0, im.w, im.h));
  const cx = (box.x + box.w / 2) / im.w, cy = (box.y + box.h / 2) / im.h;
  const thirds = Math.min(...[[1 / 3, 1 / 3], [2 / 3, 1 / 3], [1 / 3, 2 / 3], [2 / 3, 2 / 3]].map(([tx, ty]) => Math.hypot(cx - tx, cy - ty)));
  return { box: { x: +(box.x / im.w).toFixed(3), y: +(box.y / im.h).toFixed(3), w: +(box.w / im.w).toFixed(3), h: +(box.h / im.h).toFixed(3) }, ratio: +ratio.toFixed(2), thirdsDist: +thirds.toFixed(3) };
}

export function flatShare(im) {
  let flat = 0, n = 0;
  for (let y = 1; y < im.h - 1; y++) for (let x = 1; x < im.w - 1; x++) {
    const i = y * im.w + x;
    if (im.A[i] <= 0.5) continue;
    let lo = Infinity, hi = -Infinity, clo = Infinity, chi = -Infinity;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const j = i + dy * im.w + dx, c = Math.hypot(im.a[j], im.b[j]);
      lo = Math.min(lo, im.L[j]); hi = Math.max(hi, im.L[j]); clo = Math.min(clo, c); chi = Math.max(chi, c);
    }
    if (hi - lo < 0.6 && chi - clo < 0.6) flat++;
    n++;
  }
  return n ? +(flat / n).toFixed(3) : 0;
}

// G1/G2 of research/07 section 6.2: luminance span p2..p98 (0-1) and the share of clipped pixels.
export function valueRange(im) {
  const v = [];
  for (let i = 0; i < im.L.length; i++) if (im.A[i] > 0.5) v.push(im.L[i]);
  if (!v.length) return { span: 0, clipped: 0 };
  v.sort((x, y) => x - y);
  const q = (p) => v[Math.min(v.length - 1, Math.floor(p * v.length))];
  const clipped = v.filter((x) => x < 1 || x > 99).length / v.length;
  return { span: +((q(0.98) - q(0.02)) / 100).toFixed(3), clipped: +clipped.toFixed(3) };
}

function gradAt(im, x, y) {
  const i = y * im.w + x;
  return Math.abs(im.L[i + 1] - im.L[i - 1]) + Math.abs(im.L[i + im.w] - im.L[i - im.w]);
}

// G6: mean gradient magnitude inside the focal box over the mean outside it (hard edges belong at the focus).
export function focalEdges(im, box) {
  const bx = Math.round(box.x * im.w), by = Math.round(box.y * im.h), bw = Math.round(box.w * im.w), bh = Math.round(box.h * im.h);
  let sin = 0, nin = 0, sout = 0, nout = 0;
  for (let y = 1; y < im.h - 1; y++) for (let x = 1; x < im.w - 1; x++) {
    const g = gradAt(im, x, y);
    if (x >= bx && x < bx + bw && y >= by && y < by + bh) { sin += g; nin++; } else { sout += g; nout++; }
  }
  return +((nin ? sin / nin : 0) / Math.max(0.05, nout ? sout / nout : 0)).toFixed(2);
}

// G14: warm/cool split between lit and shadow mid-tones, as the difference of mean Lab b* (yellow-blue axis).
// Lit = top third of the opaque values, shadow = bottom third, each without its outer 5% (highlights, occlusion).
export function temperatureSplit(im) {
  const idx = [];
  for (let i = 0; i < im.L.length; i++) if (im.A[i] > 0.5) idx.push(i);
  if (idx.length < 30) return { db: 0 };
  idx.sort((p, q) => im.L[p] - im.L[q]);
  const n = idx.length, mean = (lo, hi) => { let s = 0; for (let k = Math.floor(lo * n); k < Math.floor(hi * n); k++) s += im.b[idx[k]]; return s / Math.max(1, Math.floor(hi * n) - Math.floor(lo * n)); };
  const shadow = mean(0.05, 0.33), lit = mean(0.67, 0.95);
  return { lit: +lit.toFixed(1), shadow: +shadow.toFixed(1), db: +(lit - shadow).toFixed(1) };
}

// G15: shrink test. IoU of the alpha mask against itself after a trip down to `px` tall and back.
export function silhouetteIoU(img, px = 64) {
  const full = analyse(img, Math.min(img.width, 256)), small = analyse(img, Math.max(4, Math.round(px * img.width / img.height)));
  let inter = 0, uni = 0;
  for (let y = 0; y < full.h; y++) for (let x = 0; x < full.w; x++) {
    const a = full.A[y * full.w + x] > 0.5;
    const sx = Math.min(small.w - 1, Math.floor(x * small.w / full.w)), sy = Math.min(small.h - 1, Math.floor(y * small.h / full.h));
    const b = small.A[sy * small.w + sx] > 0.5;
    if (a && b) inter++;
    if (a || b) uni++;
  }
  return uni ? +(inter / uni).toFixed(3) : 0;
}

// Gate profiles. kind: set | keyart | panel (pictures with depth and a focal point) or sheet | sprite.
export const PROFILES = {
  cartoon: { eta: 0.75, squint: 0.7, offShare: 0.08, mixes: false, dE: 12 },
  // Realism thresholds start from research/07 section 6.2 (all marked there as proposals) and are calibrated
  // on a known good/bad pair in test/imgmetrics.test.mjs. Change a number only with a calibration note.
  // Fail levels follow the research (G9: background/foreground contrast over 1.0 fails, so near/far >= 1.0);
  // the stricter research warn levels are listed in WARN and printed, but do not fail.
  realism: { eta: 0.8, squint: 0.75, offShare: 0.12, mixes: true, dE: 15, depthContrast: 1.0, focalRatio: 1.25, flatMax: 0.45,
    spanMin: 0.45, clipMax: 0.05, focalEdges: 1.0, thirdsMax: 0.2, tempMin: 3, silhouetteIoU: 0.8, hazeMax: 0.8 },
};

export const WARN = { depth_contrast: 1.25, depth_haze: 0.6, focal_edges: 1.3, focal_thirds: 0.12, value_span: 0.6, clipping: 0.02, warm_cool: 6, silhouette_64px: 0.88 };

export function measure(img, { style = 'cartoon', kind = 'set', palette = [], focalWin = null, far, near, sky } = {}) {
  const P = PROFILES[style];
  if (!P) throw new Error(`unknown style "${style}"`);
  const im = analyse(img);
  const m = { style, kind, value: valueStructure(im), squint: squint(img), flat: flatShare(im) };
  // Panels may carry a deliberate mood grade on the set layer (references/storyboard.md), so no palette gate there.
  if (palette.length && kind !== 'panel') m.palette = paletteFit(im, palette, { dE: P.dE, mixes: P.mixes });
  const picture = ['set', 'keyart', 'panel'].includes(kind);
  if (picture) { m.depth = depth(im, far, near, sky); m.focal = focal(im, focalWin); m.focal.edges = focalEdges(im, m.focal.box); }
  if (style === 'realism') { m.range = valueRange(im); m.temperature = temperatureSplit(im); }
  if (style === 'realism' && kind === 'sprite') m.silhouetteIoU = silhouetteIoU(img);
  const gates = [];
  const gate = (name, ok, got, want) => {
    const w = style === 'realism' ? WARN[name] : undefined;
    const lowIsBad = !/clipping|focal_thirds|depth_haze/.test(name);
    const warn = ok && w !== undefined && (lowIsBad ? Math.abs(got) < w : got > w);
    gates.push({ name, ok, got, want, ...(warn ? { warn: true } : {}) });
  };
  gate('value_groups', m.value.eta >= P.eta, m.value.eta, `>= ${P.eta}`);
  gate('squint', m.squint.eta >= P.squint, m.squint.eta, `>= ${P.squint}`);
  if (m.palette) gate('palette', m.palette.offShare <= P.offShare, m.palette.offShare, `<= ${P.offShare}`);
  if (picture && P.depthContrast) {
    gate('depth_contrast', m.depth.contrastRatio >= P.depthContrast, m.depth.contrastRatio, `>= ${P.depthContrast}`);
    gate('depth_haze', m.depth.haze <= P.hazeMax, m.depth.haze, `<= ${P.hazeMax}`);
    gate('focal_contrast', m.focal.ratio >= P.focalRatio, m.focal.ratio, `>= ${P.focalRatio}`);
  }
  if (picture && P.focalEdges) {
    gate('focal_edges', m.focal.edges >= P.focalEdges, m.focal.edges, `>= ${P.focalEdges}`);
    gate('focal_thirds', m.focal.thirdsDist <= P.thirdsMax, m.focal.thirdsDist, `<= ${P.thirdsMax}`);
  }
  if (m.range && kind !== 'sprite') {
    gate('value_span', m.range.span >= P.spanMin, m.range.span, `>= ${P.spanMin}`);
    gate('clipping', m.range.clipped <= P.clipMax, m.range.clipped, `<= ${P.clipMax}`);
  }
  if (m.temperature && P.tempMin) gate('warm_cool', Math.abs(m.temperature.db) >= P.tempMin, m.temperature.db, `|db| >= ${P.tempMin}`);
  if (m.silhouetteIoU !== undefined) gate('silhouette_64px', m.silhouetteIoU >= P.silhouetteIoU, m.silhouetteIoU, `>= ${P.silhouetteIoU}`);
  if (P.flatMax && kind !== 'sheet') gate('not_flat', m.flat <= P.flatMax, m.flat, `<= ${P.flatMax}`);
  return { ...m, gates, pass: gates.every((g) => g.ok) };
}
