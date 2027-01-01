// A record: this made the 64 km map and runs at commit 1e6b76b. Its result is kept in tools/midland.json; the map of today is
// made by tools/bake-far.js, then tools/peaks.js.
//
// Bakes data/world.json: sets the old continent (tools/heartland.json) in the middle of a map twice as wide, raises ten outer
// lands in a ring around it, and joins everything with rivers, causeways and roads. The old land above the beaches keeps its
// exact heights; only a new road may smooth a strip of it.
// Run from the folder that holds index.html:  node tools/bake-outer.js
import fs from 'node:fs';
import zlib from 'node:zlib';
import { N, CELL, HALF, H_MIN, H_RANGE, REGIONS, OLD, NR, FROST, EMBER, ELDER, RED, MIRE, GLACIER, PRISM, SALT, SAVANNA, JUNGLE, LAVENDER, KARST, GLOAM, MOOR, FJORD, PEAK, clamp, lerp, smooth, rng, noise, fbm, ridged, weights, guess } from '../world.js';
import { heap, chaikin, cum, resample } from './land.js';
const heart = JSON.parse(fs.readFileSync(new URL('./heartland.json', import.meta.url))), n0 = 1280, off = (N - n0) / 2, NN = N * N;
const H = new Float32Array(NN).fill(-124), keep = new Uint8Array(NN), w = new Float32Array(NR), at = i => i * CELL - HALF, R = rng(41), sq = Math.sqrt;
const cellAt = v => clamp(Math.round((v + HALF) / CELL), 0, N - 1), idx = (x, z) => cellAt(z) * N + cellAt(x), D8 = [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1];
{ const b = Buffer.from(heart.h, 'base64'), m = n0 * n0; for (let j = 0; j < n0; j++) for (let i = 0; i < n0; i++) { const p = j * n0 + i, q = (j + off) * N + i + off; H[q] = (b[p] * 256 + b[m + p]) / 65535 * H_RANGE + H_MIN; if (H[q] > 3) keep[q] = 1; } }
// metres to the old land
const D = new Float32Array(NN).fill(1e6); { const a = CELL, b = CELL * 1.4142; for (let q = 0; q < NN; q++) if (keep[q]) D[q] = 0;
  for (let j = 1; j < N; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; D[q] = Math.min(D[q], D[q - 1] + a, D[q - N] + a, D[q - N - 1] + b, D[q - N + 1] + b); }
  for (let j = N - 2; j >= 0; j--) for (let i = N - 2; i > 0; i--) { const q = j * N + i; D[q] = Math.min(D[q], D[q + 1] + a, D[q + N] + a, D[q + N + 1] + b, D[q + N - 1] + b); } }

// ---- the outer lands ----
// half-axes in km, and how sharply the shore drops: 1 = beach, 0 = cliff
const SHAPE = { [GLACIER]: [8.6, 5.6, .1], [PRISM]: [8.4, 7.2, .5], [SALT]: [6, 7.4, 1], [SAVANNA]: [8, 8.4, 1], [JUNGLE]: [8.6, 5.7, .9], [LAVENDER]: [8.2, 6.2, .7], [KARST]: [6.8, 8.4, 1], [GLOAM]: [6.2, 7.4, .8], [MOOR]: [6.8, 7, .3], [FJORD]: [7.6, 5.4, 0] };
const LANDS = Object.entries(SHAPE).map(([k, [a, b, s]]) => ({ k: +k, x: REGIONS[k].x / 1000, z: REGIONS[k].z / 1000, a, b, s }));
// strips of land and sandbar from the old shores to the new ones
const NECKS = [[13000, -1300, 19600, -3300], [10900, -9300, 17000, -16500], [-13000, 300, -19800, 2600], [-7600, 8600, -9200, 19300], [-1300, -13000, -1500, -20500], [-1500, 24300, 4200, 24600], [15200, 24400, 19600, 19800], [-21800, -17200, -19600, -22600], [24300, -10200, 22300, -15400]];
const seg = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
// the long arm of the sea that Skarnvik's harbour lies on
const FC = REGIONS[FJORD], ARM = [[FC.x + 420, FC.z + 60], [FC.x + 900, FC.z - 900], [FC.x + 500, FC.z - 2600], [FC.x + 1500, FC.z - 4300], [FC.x + 1300, FC.z - 7000]], arm = (x, z) => { let d = 1e9; for (let i = 0; i < 4; i++) d = Math.min(d, seg(x, z, [...ARM[i], ...ARM[i + 1]])); return d; };
// and the pass that leads to it through the mountains from the south-west
const PASS = [[-19700, -22300], [-19300, -23700], [-17900, -24500], [FC.x - 380, FC.z + 160]], pass = (x, z) => { let d = 1e9; for (let i = 0; i < 3; i++) d = Math.min(d, seg(x, z, [...PASS[i], ...PASS[i + 1]])); return d; };
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const q = j * N + i; if (keep[q]) continue; const x = at(i), z = at(j), X = x / 1000, Z = z / 1000;
  let sum = 0, best = 1e9; for (const l of LANDS) { const e = Math.hypot((X - l.x) / l.a, (Z - l.z) / l.b); sum += Math.exp(-e * 7); if (e < best) best = e; }
  const wx = x + 900 * noise(X / 2.1 + 3, Z / 2.1), wz = z + 900 * noise(X / 2.1, Z / 2.1 + 8), neck = Math.min(...NECKS.map(n => seg(wx, wz, n))); if (best > 1.75 && neck > 2600 && D[q] > 6000) continue;
  const edge = Math.pow(X ** 6 + Z ** 6, 1 / 6) + 1.7 * noise(X / 2.7 + 5, Z / 2.7) + .8 * noise(X / 1.1, Z / 1.1 + 5); let e = -Math.log(sum) / 7 + fbm(X / 4.6 + 21, Z / 4.6 - 7, 5) * .5 + fbm(X / 1.3 + 50, Z / 1.3, 4) * .14 + 1.25 * smooth(27.2, 32, edge);
  weights(x, z, w); const f = fbm(X / 2.2 + 90, Z / 2.2, 5), f2 = fbm(X / .9 - 40, Z / .9, 4); let h = 0, soft = 0, tot = 0;
  for (const l of LANDS) { soft += w[l.k] * l.s; tot += w[l.k]; } soft = tot > .01 ? soft / tot : 1;
  if (w[GLACIER] > .001) { const cr = Math.abs(noise(X * .9 + .4 * noise(X * 1.7, Z * 1.7), Z * 2.6)), field = smooth(-.1, .25, noise(X / 3.1 + 8, Z / 3.1)); h += w[GLACIER] * (120 + 230 * smooth(1, .35, e) + 60 * f + 1150 * Math.pow(ridged(X / 3.4 + 1, Z / 3.4, 5), 2.2) * smooth(.05, .4, noise(X / 5.2 - 3, Z / 5.2 + 2)) - 46 * smooth(.055, .0, cr) * field); }
  if (w[PRISM] > .001) h += w[PRISM] * (52 + 50 * f + 24 * ridged((X * .6 + Z * .8) / .7, (Z * .6 - X * .8) / 2, 2) + 760 * Math.pow(ridged(X / 2.3 + 4, Z / 2.3 + 6, 4), 3));
  if (w[SALT] > .001) { const d = Math.hypot(X - LANDS[2].x, Z - LANDS[2].z) + 1.3 * noise(X / 2.4, Z / 2.4); h += w[SALT] * lerp(13 + 2.2 * f2, 70 + 330 * Math.pow(ridged(X / 2.6 + 9, Z / 2.6, 4), 1.6) + 60 * f, smooth(3.4, 6, d)); }
  if (w[SAVANNA] > .001) { h += w[SAVANNA] * (64 + 62 * f + 14 * f2 + 210 * smooth(.3, .52, noise(X / 1.1 + 5, Z / 1.1 + 3))); }
  if (w[JUNGLE] > .001) h += w[JUNGLE] * (70 + 210 * f + 60 * f2 + 330 * Math.pow(ridged(X / 2.9 - 8, Z / 2.9, 4), 1.8));
  if (w[LAVENDER] > .001) h += w[LAVENDER] * (120 + 90 * noise(X / 1.25, Z / 1.25 + 6) + 150 * f + 10 * f2);
  if (w[KARST] > .001) h += w[KARST] * (22 + 34 * f + 9 * f2);
  if (w[GLOAM] > .001) h += w[GLOAM] * (92 + 150 * f + 45 * f2 + 210 * smooth(.12, .3, fbm(X / 2.6 + 33, Z / 2.6, 4)));
  if (w[MOOR] > .001) h += w[MOOR] * (110 + 190 * f + 26 * f2 + 300 * Math.pow(ridged(X / 3.4 + 40, Z / 3.4, 4), 2.2));
  if (w[FJORD] > .001) { const c = Math.min(Math.abs(noise(X / 4.4 + 2.6, Z / 4.4 - 1.2)) * 4400 + 900 * smooth(700, 250, pass(x, z)), arm(x, z) + 60 * noise(X * 2, Z * 2)); const top = 330 + 1150 * Math.pow(ridged(X / 3.3 - 4, Z / 3.3 + 9, 5), 1.3) + 120 * f, low = 46 + 60 * f + Math.max(0, pass(x, z) + 120 * f2 - 170) * .85; h += w[FJORD] * lerp(-70, 11 + 6 * f2, smooth(140, 215, c)) + w[FJORD] * (Math.min(top, low) - 11) * smooth(330, 860, c); }
  { const d = Math.hypot(x - PEAK.x, z - PEAK.z) * (1 + .13 * noise(X * 1.1, Z * 1.1)); if (d < 5200) h += 1980 * Math.pow(1 - d / 5200, 2.1) * (1 + .1 * noise(X * 3, Z * 3)) - 190 * smooth(360, 120, d); }
  const cliff = smooth(1, .955, e), beach = smooth(1.03, .9, e), land = lerp(cliff, beach, soft), shelf = -14 - 110 * smooth(1.02, 1.3, e); if (h > 60) h = lerp(h, Math.min(h, 14 + h * smooth(.99, .8, e)), soft); let c = lerp(shelf, h, land);
  // scattered islets in the straits
  { const s = fbm(X / 1.25 + 70, Z / 1.25 + 11, 5) - .34; if (s > -.16) c = Math.max(c, Math.min(60, 420 * s) - 60 * smooth(28, 30, edge)); }
  const gate = smooth(500, 1900, D[q]); let v = Math.max(H[q], lerp(-124, c, gate));
  if (neck < 1500) { const wd = 380 + 420 * noise(X * .8 + 9, Z * .8) + 160 * f2, a = lerp(Math.max(H[q], -70), 17 + 40 * f + 8 * f2, smooth(wd + 520, wd * .6, neck)); v = Math.max(v, Math.min(3.4 + D[q] * .03, a)); }
  H[q] = Math.max(v, -190);
}
console.log('raised');

// Droplet erosion, on the new land only
{ let drops = 1500000; const B = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const d = Math.hypot(a, b); if (d < 2.6) B.push([b * N + a, 2.6 - d]); } const bs = B.reduce((s, b) => s + b[1], 0), G = [0, 0, 0];
  const g = (x, z) => { const i = x | 0, j = z | 0, u = x - i, v = z - j, q = j * N + i, a = H[q], b = H[q + 1], c = H[q + N], d = H[q + N + 1]; G[0] = (b - a) * (1 - v) + (d - c) * v; G[1] = (c - a) * (1 - u) + (d - b) * u; return G[2] = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v; }, add = (q, m) => { if (!keep[q]) H[q] += m; };
  while (drops > 0) { let x = 4 + R() * (N - 9), z = 4 + R() * (N - 9), dx = 0, dz = 0, v = 1, wa = 1, s = 0; { const q = (z | 0) * N + (x | 0); if (H[q] < 0 || keep[q]) continue; } drops--;
    for (let t = 0; t < 70; t++) { const h = g(x, z); if (h < 0 || keep[(z | 0) * N + (x | 0)]) break; dx = dx * .1 - G[0] * .9; dz = dz * .1 - G[1] * .9; const l = sq(dx * dx + dz * dz); if (l < 1e-6) break; dx /= l; dz /= l; const ox = x, oz = z; x += dx; z += dz; if (x < 3 || z < 3 || x > N - 5 || z > N - 5) break;
      const dh = g(x, z) - h, cap = Math.max(-dh, .05) * v * wa * 5, q = (oz | 0) * N + (ox | 0), u = ox - (ox | 0), y = oz - (oz | 0);
      if (s > cap || dh > 0) { const m = dh > 0 ? Math.min(dh, s) : (s - cap) * .3; s -= m; add(q, m * (1 - u) * (1 - y)); add(q + 1, m * u * (1 - y)); add(q + N, m * (1 - u) * y); add(q + N + 1, m * u * y); }
      else { const m = Math.min((cap - s) * .25, -dh); for (const [o, k] of B) add(q + o, -m * k / bs); s += m; }
      v = sq(Math.max(.01, v * v - dh * .15)); wa *= .985; } } }
console.log('eroded');

// Stone pillars, on land and out in the bay
{ const c = REGIONS[KARST], P = []; for (let a = -17; a <= 17; a++) for (let b = -19; b <= 19; b++) { const x = c.x + (a + .5 + (R() - .5) * .85) * 520, z = c.z + (b + .5 + (R() - .5) * .85) * 520, r = 62 + R() * R() * 125 + 30 * R(), h = (120 + 290 * R()) * lerp(.7, 1.15, R()), t = R(); if (weights(x, z, w) !== KARST || w[KARST] < .55 || Math.max(Math.abs(x), Math.abs(z)) > 30600) continue; const cl = noise(x / 2300 + 6, z / 2300), sea = H[idx(x, z)] < 1; if (t > (sea ? .3 : .4) + cl * 1.3 || Math.hypot(x - c.x, z - c.z) < c.city.R * 1.12 + r) continue; P.push([x, z, r, h, R() * 6.28, .72 + R() * .28]); }
  for (const [x, z, r, h, a, sq_] of P) { const ca = Math.cos(a), sa = Math.sin(a), m = Math.ceil(r * 2.1 / CELL), I = cellAt(x), J = cellAt(z), base = Math.max(H[J * N + I], -8); for (let j = J - m; j <= J + m; j++) for (let i = I - m; i <= I + m; i++) { if (i < 1 || j < 1 || i > N - 2 || j > N - 2) continue; const dx = at(i) - x, dz = at(j) - z, d = Math.hypot(dx * ca + dz * sa, (dz * ca - dx * sa) / sq_) * (1 + .22 * noise(at(i) / 95, at(j) / 95)), q = j * N + i; if (keep[q]) continue; const t = smooth(r * 1.55, r * .55, d); if (t > 0) H[q] = Math.max(H[q], lerp(H[q], base + h * (.93 + .07 * smooth(r * .6, 0, d)), t)); } } console.log('pillars', P.length); }

// Ground for the cities
const flat = (x, z, h, r, r2, force) => { for (let j = cellAt(z - r2); j <= cellAt(z + r2); j++) for (let i = cellAt(x - r2); i <= cellAt(x + r2); i++) { const d = Math.hypot(at(i) - x, at(j) - z), q = j * N + i; if (d < r2 && (force || !keep[q])) H[q] = lerp(h, H[q], smooth(r, r2, d)); } };
const avg = (x, z, r) => { let s = 0, n = 0; for (let a = -r; a <= r; a += CELL) for (let b = -r; b <= r; b += CELL) { s += H[idx(x + a, z + b)]; n++; } return s / n; };
REGIONS.forEach((r, k) => { if (k < OLD) return; const c = r.city, m = avg(r.x, r.z, c.R), h = k === FJORD ? 8 : k === LAVENDER ? Math.max(c.min, m) + 78 : k === GLACIER ? Math.max(c.min, m) + 6 : Math.max(c.min, Math.min(m, 420)); flat(r.x, r.z, h, c.R * (k === FJORD ? .9 : 1.08), c.R * (k === FJORD ? 1.7 : k === LAVENDER ? 3.6 : k === GLACIER ? 3 : k === KARST ? 1.4 : 2.1)); });

// Rivers: the longest ways down that start well inland
const block = new Uint8Array(NN); REGIONS.forEach((r, k) => { if (k < OLD) return; const R0 = r.city.R * 1.45; for (let j = cellAt(r.z - R0); j <= cellAt(r.z + R0); j++) for (let i = cellAt(r.x - R0); i <= cellAt(r.x + R0); i++) if (Math.hypot(at(i) - r.x, at(j) - r.z) < R0) block[j * N + i] = 1; });
const down = new Int32Array(NN).fill(-1), seen = new Uint8Array(NN), len = new Uint16Array(NN), Q = heap();
for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; if (keep[q]) { seen[q] = 1; continue; } if (H[q] >= -2) continue; seen[q] = 1; for (const d of D8) if (H[q + d] >= -2 && !keep[q + d]) { Q.push(H[q], q); break; } }
while (Q.n) { const [l, q] = Q.pop(), i = q % N, j = q / N | 0; if (i < 1 || j < 1 || i > N - 2 || j > N - 2) continue; for (const d of D8) { const p = q + d; if (seen[p]) continue; seen[p] = 1; down[p] = q; len[p] = len[q] + 1; Q.push(Math.max(l, H[p] + (block[p] ? 3000 : 0)) + .002, p); } }
const rivers = heart.rivers.map(r => ({ lava: r.lava, pts: r.pts })), taken = new Map(), old = rivers.length;
const river = (x, z, w0, w1) => { let q = idx(x, z), raw = [], join = null; while (q >= 0) { if (taken.has(q)) { join = taken.get(q); break; } raw.push([at(q % N), at(q / N | 0)]); if (H[q] < -4) break; q = down[q]; } if (raw.length < 24) return false;
  const cells = raw.map(p => idx(p[0], p[1])); if (join) raw.push([join[0], join[1]]); let p = chaikin(raw.filter((_, i) => i % 4 === 0 || i === raw.length - 1), 2), s = 1e9;
  p = p.map((a, i) => { s = Math.min(s, H[idx(a[0], a[1])] - 2.5); return [Math.round(a[0] * 10) / 10, Math.round(a[1] * 10) / 10, Math.max(s, .05), lerp(w0, w1, i / p.length)]; }); if (join) for (const a of p) a[2] = Math.max(a[2], join[2]);
  cells.forEach((c, i) => { const a = p[Math.min(p.length - 1, Math.round(i / cells.length * p.length))]; for (const d of [0, ...D8]) taken.set(c + d, a); }); rivers.push({ lava: false, pts: p }); return true; };
const WET = { [GLACIER]: 2, [SAVANNA]: 3, [JUNGLE]: 4, [LAVENDER]: 3, [KARST]: 3, [GLOAM]: 3, [MOOR]: 3, [FJORD]: 2, [SALT]: 1 }, springs = [];
for (const k in WET) for (let n = 0; n < WET[k]; n++) { let bv = 0, b = null; for (let t = 0; t < 2600; t++) { const r = REGIONS[k], x = r.x + (R() * 2 - 1) * 8200, z = r.z + (R() * 2 - 1) * 8200, q = idx(x, z); if (keep[q] || H[q] < 40 || H[q] > 1100 || block[q] || weights(x, z, w) !== +k) continue; const v = len[q] * (1 + H[q] / 900); if (v > bv && !springs.some(s => Math.hypot(s[0] - x, s[1] - z) < 3100)) { bv = v; b = [x, z]; } } if (b) { springs.push(b); river(...b, 7 + R() * 2, 18 + Math.min(12, bv / 40)); } }
console.log('rivers', rivers.length - old);
const near = (pts, M, fn) => { const m = new Map(); for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], b = pts[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; for (let z = Math.min(a[1], b[1]) - M; z <= Math.max(a[1], b[1]) + M; z += CELL) for (let x = Math.min(a[0], b[0]) - M; x <= Math.max(a[0], b[0]) + M; x += CELL) { const q = idx(x, z), X = at(q % N), Z = at(q / N | 0), t = clamp(((X - a[0]) * dx + (Z - a[1]) * dz) / L, 0, 1), d = Math.hypot(a[0] + dx * t - X, a[1] + dz * t - Z), o = m.get(q); if (d < M && (!o || d < o[0])) m.set(q, [d, lerp(a[2], b[2], t), lerp(a[3] || 0, b[3] || 0, t), k]); } } m.forEach((v, q) => fn(q, ...v)); };
const wet = new Uint8Array(NN);
rivers.forEach((r, n) => near(r.pts, 200, (q, d, s, hw) => { const e = hw + 14; if (d < hw + 45) wet[q] = 1; if (n < old || keep[q] || H[q] < -3) return; if (d < e) H[q] = Math.min(H[q], s - 4 + 4 * smooth(hw * .4, e, d)); else { const lo = s + 2.2 * smooth(e, e + 22, d); H[q] = Math.max(Math.min(H[q], lo + (d - e) * .55 + Math.max(0, d - 90) * 1.5), lerp(lo, H[q], smooth(e + 30, 200, d))); } }));

// Roads: the cheapest walkable way between cities, sharing the old roads where they lead the right way
const G = 4, M = N / G, gh = new Float32Array(M * M), gw = new Uint8Array(M * M), used = new Uint8Array(M * M), drawn = new Uint8Array(M * M);
for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { let s = 0; for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) { const q = (j * G + b) * N + i * G + a; s += H[q]; if (wet[q]) gw[j * M + i] = 1; } gh[j * M + i] = s / 16; }
const gi = p => clamp(Math.round((p[1] + HALF) / 100 - .5), 0, M - 1) * M + clamp(Math.round((p[0] + HALF) / 100 - .5), 0, M - 1), gp = q => [(q % M + .5) * 100 - HALF, ((q / M | 0) + .5) * 100 - HALF];
for (const r of heart.roads) for (const p of r) used[gi(p)] = drawn[gi(p)] = 1;
const path = (A, B) => { const s = gi(A), t = gi(B), c = new Float64Array(M * M).fill(1e12), done = new Uint8Array(M * M), from = new Int32Array(M * M).fill(-1), q = heap(), tp = gp(t); c[s] = 0; q.push(0, s); while (q.n) { const [, u] = q.pop(); if (u === t) break; if (done[u]) continue; done[u] = 1; const i = u % M, j = u / M | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b || i + a < 0 || j + b < 0 || i + a >= M || j + b >= M) continue; const v = u + b * M + a, L = Math.hypot(a, b) * 100, sl = Math.abs(gh[v] - gh[u]) / L, k = c[u] + L * (1 + sl * sl * 160 + sl * 4) * (used[v] ? .45 : 1) + (gh[v] < 1.5 ? 1500 : 0) + (gw[v] ? 500 : 0); if (k < c[v]) { c[v] = k; from[v] = u; const g = gp(v); q.push(k + Math.hypot(g[0] - tp[0], g[1] - tp[1]) * .45, v); } } } const o = []; for (let u = t; u >= 0; u = from[u]) o.push(gp(u)); return o.reverse(); };
const C = k => [REGIONS[k].x, REGIONS[k].z], LINKS = [[RED, SALT], [EMBER, PRISM], [ELDER, GLOAM], [MIRE, LAVENDER], [FROST, GLACIER], [GLACIER, FJORD], [FJORD, MOOR], [MOOR, GLOAM], [GLOAM, KARST], [KARST, LAVENDER], [LAVENDER, JUNGLE], [JUNGLE, SAVANNA], [SAVANNA, SALT], [SALT, PRISM], [PRISM, GLACIER]];
const roads = heart.roads.map(r => r), villages = heart.villages.map(v => ({ ...v })), oldRoads = roads.length, fresh = [];
for (const [a, b] of LINKS) { const p = path(C(a), C(b)); let sea = 0, most = 0; for (const g of p) { sea = gh[gi(g)] < 1.5 ? sea + 1 : 0; most = Math.max(most, sea); } if (most > 9) { console.log('no road', REGIONS[a].id, REGIONS[b].id, 'open water', most * 100, 'm'); continue; }
  let run = []; const flush = () => { if (run.length > 2) roads.push(resample(chaikin(run, 3), 22)); run = []; }; p.forEach(g => { if (drawn[gi(g)]) { run.push(g); flush(); run = [g]; } else run.push(g); }); flush(); p.forEach(g => { drawn[gi(g)] = used[gi(g)] = 1; }); fresh.push(p); console.log('road', REGIONS[a].id, REGIONS[b].id, p.length / 10 | 0, 'km, water', most); }
// villages stand along them, a few to each land
const count = {}; const settle = (gap, most) => { for (const p of fresh) for (let i = 20; i < p.length - 16; i += 6) { const g = p[i], h = gh[gi(g)]; if (h < 4 || h > 900 || gw[gi(g)]) continue; if ([...REGIONS.map(r => [r.x, r.z, 1500]), ...villages.map(v => [v.x, v.z, gap])].some(v => Math.hypot(v[0] - g[0], v[1] - g[1]) < v[2])) continue; const n = p[i + 1], l = Math.hypot(n[0] - g[0], n[1] - g[1]) || 1; let sl = 0; for (const e of [1, -1, M, -M]) sl = Math.max(sl, Math.abs(gh[gi(g) + e] - h) / 100); if (sl > .26) continue; const k = weights(g[0], g[1], w); if (k < OLD || keep[idx(...g)] || (count[k] || 0) >= most) continue; count[k] = (count[k] || 0) + 1; villages.push({ x: g[0], z: g[1], a: Math.atan2(-(n[1] - g[1]), n[0] - g[0]), k }); } }; settle(3600, 3); settle(2100, 3);
villages.slice(heart.villages.length).forEach(v => { let s = 0, n = 0; for (let a = -75; a <= 75; a += 25) for (let b = -75; b <= 75; b += 25) { s += H[idx(v.x + a, v.z + b)]; n++; } flat(v.x, v.z, Math.max(s / n, 4), 75, 210); });
const bridges = heart.bridges.map(b => b);
for (const r of roads.slice(oldRoads)) { let h = r.map(p => H[idx(p[0], p[1])]); for (let n = 0; n < 14; n++) h = h.map((v, i) => i && i < h.length - 1 ? (h[i - 1] + v * 2 + h[i + 1]) / 4 : v);
  const over = r.map(p => { for (const v of rivers) for (const a of v.pts) if (Math.abs(a[0] - p[0]) < 90 && Math.abs(a[1] - p[1]) < 90 && Math.hypot(a[0] - p[0], a[1] - p[1]) < a[3] + 26) return a[2]; return H[idx(p[0], p[1])] < .6 ? 0 : null; });
  for (let i = 0; i < r.length; i++) if (over[i] !== null) { let e = i, s = 0; while (e < r.length && over[e] !== null) s = Math.max(s, over[e++]); const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, e)], top = Math.max(s + 5, h[Math.max(0, i - 1)], h[Math.min(r.length - 1, e)]); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 20) { bridges.push(e - i > 10 ? { pts: r.slice(Math.max(0, i - 1), e + 1), top: s + 4 } : { pts: [a, b], top }); for (let k = Math.max(0, i - 6); k < Math.min(r.length, e + 6); k++) h[k] = Math.max(h[k], lerp(top - .3, h[k], clamp((k < i ? i - k : k >= e ? k - e : 0) / 6, 0, 1))); } i = e; }
  near(r.map((p, i) => [p[0], p[1], h[i]]), 75, (q, d, s, _, k) => { if (over[k] !== null || over[k + 1] !== null) return; if (wet[q] && s > H[q] + 9) return; H[q] = lerp(s, H[q], smooth(16, 75, d)); }); }
rivers.forEach((r, n) => { if (n >= old) near(r.pts, 60, (q, d, s, hw) => { if (d < hw + 6) H[q] = Math.min(H[q], s - 2.5 + 2 * smooth(hw * .5, hw + 6, d)); }); });

let land = 0, top = 0, wide = 0; const V = new Uint16Array(NN), B = Buffer.alloc(NN * 2);
for (let q = 0; q < NN; q++) { if (H[q] > 0) land++; top = Math.max(top, H[q]); V[q] = clamp(Math.round((H[q] - H_MIN) / H_RANGE * 65535), 0, 65535); const m = (V[q] - guess(V, q)) << 16 >> 16, d = m < 0 ? -m * 2 - 1 : m * 2; wide = Math.max(wide, Math.abs(m)); B[q] = d >> 8; B[NN + q] = d & 255; }
const f1 = v => Math.round(v * 10) / 10, line = r => r.map(p => p.map(f1));
fs.writeFileSync(new URL('../data/world.json', import.meta.url), JSON.stringify({ landKm2: Math.round(land * CELL * CELL / 1e6), peak: Math.round(top), rivers: rivers.map(r => ({ lava: r.lava, pts: line(r.pts) })), roads: roads.map(line), villages, bridges: bridges.map(b => ({ top: f1(b.top), pts: line(b.pts) })), h: zlib.deflateSync(B, { level: 9 }).toString('base64') }));
console.log({ land: land * CELL * CELL / 1e6, top, villages: villages.length, count, bridges: bridges.length, roadKm: roads.reduce((s, r) => s + cum(r).pop(), 0) / 1000 | 0 }, REGIONS.map(r => r.city.name + ':' + (H[idx(r.x, r.z)] | 0)).join(' '));
if (process.argv[2]) { // a quick picture of the map, for the person at the keyboard
  const s = 2, m = N / s, o = Buffer.alloc(m * m * 3); for (let j = 1; j < m - 1; j++) for (let i = 1; i < m - 1; i++) { const q = j * s * N + i * s, k = weights(at(i * s), at(j * s), w), c = [0, 1, 2].map(e => w.reduce((t, v, n) => t + v * REGIONS[n].a[e], 0)), l = clamp(.75 + (H[q + 1] - H[q - 1] + H[q + N] - H[q - N]) / 70, .25, 1.4); for (let e = 0; e < 3; e++) o[(j * m + i) * 3 + e] = clamp(H[q] < 0 ? [70, 110, 140][e] + H[q] * .4 : H[q] > 1050 ? 240 * l : c[e] * l, 0, 255); }
  const dot = (x, z, r, c) => { const I = (x + HALF) / CELL / s | 0, J = (z + HALF) / CELL / s | 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (I + a >= 0 && I + a < m && J + b >= 0 && J + b < m) for (let e = 0; e < 3; e++) o[((J + b) * m + I + a) * 3 + e] = c[e]; };
  roads.forEach(r => r.forEach(p => dot(...p, 0, [90, 50, 20]))); rivers.forEach(r => r.pts.forEach(p => dot(p[0], p[1], 0, r.lava ? [255, 80, 0] : [40, 90, 200]))); villages.forEach(v => dot(v.x, v.z, 2, [255, 255, 0])); REGIONS.forEach(r => dot(r.x, r.z, 5, [255, 0, 0])); fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6 ${m} ${m} 255\n`), o])); }
