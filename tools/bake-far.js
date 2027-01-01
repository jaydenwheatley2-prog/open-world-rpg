// Bakes data/world.json: sets the finished middle of the world (tools/midland.json, the old continent and the ring of outer lands)
// into a map 102 km across, raises twelve far lands in a third ring, and joins them on with rivers, causeways and roads. Nothing
// of the middle moves, except a strip beside a new road. tools/peaks.js then carves the new mountains.
// midland.json is itself what bake.js, bake-outer.js and peaks.js made while the map was 64 km wide (commit 1e6b76b).
// Run from the folder that holds index.html:  node tools/bake-far.js [picture.ppm] && node tools/peaks.js
import fs from 'node:fs';
import zlib from 'node:zlib';
import { N, CELL, HALF, H_MIN, H_RANGE, REGIONS, MID, NR, ALPINE, STEAM, BONES, PETAL, STEPS, SOUND, ATOLL, OLIVE, STEPPE, HOLLOW, TULIP, STAR, GLACIER, PRISM, SALT, SAVANNA, JUNGLE, LAVENDER, KARST, GLOAM, MOOR, FJORD, PITS, CRATERS, TIER, CANAL, tier, canalGrid, spotsNear, clamp, lerp, smooth, rng, noise, fbm, ridged, weights, guess, decodeHeights } from '../world.js';
import { heap, chaikin, cum, resample } from './land.js';
const mid = JSON.parse(fs.readFileSync(new URL('./midland.json', import.meta.url))), n0 = 2560, off = (N - n0) / 2, NN = N * N, T0 = Date.now(), say = (...a) => console.log(((Date.now() - T0) / 1000 | 0) + 's', ...a);
const H = new Float32Array(NN).fill(-124), keep = new Uint8Array(NN), w = new Float32Array(NR), at = i => i * CELL - HALF, R = rng(83), sq = Math.sqrt;
const cellAt = v => clamp(Math.round((v + HALF) / CELL), 0, N - 1), idx = (x, z) => cellAt(z) * N + cellAt(x), D8 = [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1];
{ const V = await decodeHeights(mid.h, n0); for (let j = 0; j < n0; j++) for (let i = 0; i < n0; i++) { const q = (j + off) * N + i + off; H[q] = V[j * n0 + i] / 65535 * H_RANGE + H_MIN; if (H[q] > 3) keep[q] = 1; } }
// metres to the old land
const D = new Float32Array(NN).fill(1e6); { const a = CELL, b = CELL * 1.4142; for (let q = 0; q < NN; q++) if (keep[q]) D[q] = 0;
  for (let j = 1; j < N; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; D[q] = Math.min(D[q], D[q - 1] + a, D[q - N] + a, D[q - N - 1] + b, D[q - N + 1] + b); }
  for (let j = N - 2; j >= 0; j--) for (let i = N - 2; i > 0; i--) { const q = j * N + i; D[q] = Math.min(D[q], D[q + 1] + a, D[q + N] + a, D[q + N + 1] + b, D[q + N - 1] + b); } }

// ---- the far lands ----
// half-axes in km, and how sharply the shore drops: 1 = beach, 0 = cliff
const SHAPE = { [ALPINE]: [10.5, 6.6, .3], [STEAM]: [10, 6.6, .7], [BONES]: [8.6, 9.4, .5], [PETAL]: [6.8, 9.4, .9], [STEPS]: [6.8, 10, .6], [SOUND]: [10, 8, 1], [ATOLL]: [10, 6, 1], [OLIVE]: [10, 6.4, .6], [STEPPE]: [9, 9, .7], [HOLLOW]: [7, 9.6, .1], [TULIP]: [7, 9.6, 1], [STAR]: [9, 8.6, .4] };
const LANDS = Object.entries(SHAPE).map(([k, [a, b, s]]) => ({ k: +k, x: REGIONS[k].x / 1000, z: REGIONS[k].z / 1000, a, b, s })), P = k => [REGIONS[k].x, REGIONS[k].z];
const NECKS = [[-15000, -29000, -14000, -37000], [18500, -27500, 16500, -37000], [26000, -23500, 34500, -31500], [29500, -5000, 37000, -8000], [29000, 14500, 37000, 17000], [41500, 26000, 39800, 35000], [9800, 30500, 11000, 38500], [-10300, 29800, -12500, 37000], [-27800, 25000, -34500, 32500], [-30300, 5500, -37000, 9000], [-30300, -12500, -37000, -13500], [-29000, -17500, -35000, -32500], [-4500, -42500, 5500, -42500], [42200, -1000, 42000, 9500], [-42000, 2500, -42000, -5500], [23000, -41000, 32000, -38500], [-22500, -41500, -31000, -40500], [-41500, 19500, -41000, 30000], [1500, 43000, -5500, 42500]];
const seg = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const pit = { d: 0 }, stepped = (h, r, e) => { const v = h / r, f = Math.floor(v); return (f + smooth(1 - e, 1, v - f)) * r; };
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const q = j * N + i; if (keep[q]) continue; const x = at(i), z = at(j), X = x / 1000, Z = z / 1000; if (Math.max(Math.abs(X), Math.abs(Z)) < 23) continue;
  let sum = 0, best = 1e9; for (const l of LANDS) { const e = Math.hypot((X - l.x) / l.a, (Z - l.z) / l.b); sum += Math.exp(-e * 7); if (e < best) best = e; }
  const wx = x + 900 * noise(X / 2.1 + 13, Z / 2.1), wz = z + 900 * noise(X / 2.1, Z / 2.1 + 18); let neck = 1e9; for (const n of NECKS) neck = Math.min(neck, seg(wx, wz, n)); if (best > 1.75 && neck > 2600 && D[q] > 6000) continue;
  const edge = Math.pow(X ** 8 + Z ** 8, 1 / 8) + 1.5 * noise(X / 2.7 + 5, Z / 2.7) + .7 * noise(X / 1.1, Z / 1.1 + 5); let e = -Math.log(sum) / 7 + fbm(X / 4.6 + 61, Z / 4.6 - 27, 5) * .5 + fbm(X / 1.3 + 80, Z / 1.3, 4) * .14 + 1.25 * smooth(47, 51, edge);
  weights(x, z, w); const f = fbm(X / 2.2 + 190, Z / 2.2, 5), f2 = fbm(X / .9 - 140, Z / .9, 4); let h = 0, soft = 0, tot = 0;
  for (const l of LANDS) { soft += w[l.k] * l.s; tot += w[l.k]; } soft = tot > .01 ? soft / tot : 1;
  const city = k => Math.hypot(x - REGIONS[k].x, z - REGIONS[k].z);
  if (w[ALPINE] > .001) h += w[ALPINE] * (230 + 1750 * Math.pow(ridged(X / 4.6 + 12, Z / 4.6 + 3, 6), 1.5) * smooth(700, 3200, city(ALPINE)) + 120 * f);
  if (w[STEAM] > .001) h += w[STEAM] * (stepped(120 + 130 * f + 20 * f2, 9, .3) + 520 * Math.pow(ridged(X / 2.9 + 31, Z / 2.9, 4), 2.6));
  if (w[BONES] > .001) { const m = fbm(X / 1.5 + 44, Z / 1.5, 5); h += w[BONES] * (72 + 46 * f + stepped(260 * smooth(.0, .42, m), 26, .45) + 14 * f2); } // banded badlands
  if (w[PETAL] > .001) { const u = noise(X / .62 + 3, Z / .62), v = noise(X / .43, Z / .43 + 9); h += w[PETAL] * (62 + 90 * f + 46 * Math.sqrt(Math.max(0, u + .25)) + 20 * Math.sqrt(Math.max(0, v + .2))); } // round-topped downs
  if (w[STEPS] > .001) h += w[STEPS] * (stepped(70 + 330 * smooth(-.4, .6, f) + 210 * Math.pow(ridged(X / 3.1 + 2, Z / 3.1 + 50, 3), 1.6), 13, .36)); // hills cut into fields, one above another
  if (w[SOUND] > .001) { const c = Math.min(Math.abs(noise(X / .95 + 7, Z / .95)), Math.abs(noise(X / .58, Z / .58 + 31)) * 1.3); h += w[SOUND] * lerp(-3.4, 2.7 + 5 * Math.max(0, f) + 2 * f2, smooth(.035, .12, c)); } // low islands between tidal creeks
  if (w[OLIVE] > .001) h += w[OLIVE] * (70 + 150 * f + 24 * f2 + 380 * Math.pow(ridged(X / 2.7 - 18, Z / 2.7, 4), 2));
  if (w[STEPPE] > .001) h += w[STEPPE] * (120 + 75 * f + 5 * f2 + 190 * Math.pow(ridged(X / 4.2 + 77, Z / 4.2, 3), 3.2));
  if (w[HOLLOW] > .001) { spotsNear(x, z, ...PITS, pit); const g = city(HOLLOW) > 1500 ? pit : { d: 1e9 }, t = g.d < 60 ? smooth(20, -Math.min(70, g.r * .5), g.d + 14 * f2) : 0; h += w[HOLLOW] * (165 + 60 * f + 9 * f2 + 130 * smooth(.2, .4, noise(X / 1.3 + 5, Z / 1.3)) - t * (70 + 70 * (g.t || 0))); }
  if (w[TULIP] > .001) h += w[TULIP] * (4.6 + 3.4 * f + 30 * smooth(.35, .6, noise(X / 2.6 + 4, Z / 2.6)));
  if (w[STAR] > .001) { spotsNear(x, z, ...CRATERS, pit); const d0 = city(STAR), g = d0 > 3000 ? pit : { d: 1e9 }; let c = 0; if (g.d < g.r * 1.2) { const u = 1 + g.d / g.r; c = (u < 1 ? lerp(-.17, .15, u ** 2.5) : .15 * smooth(2.1, 1, u) ** 1.5) * g.r * (1 + .3 * noise(X * 5, Z * 5)); }
    const u = d0 / 1700; if (u < 2.4) c += (u < 1 ? lerp(-30, 190, smooth(.45, 1, u)) : 190 * smooth(2.3, 1, u)) * (1 + .35 * noise(X * 1.2 + 2, Z * 1.2)) * (1 - .93 * smooth(520, 150, Math.abs(x - REGIONS[STAR].x - z + REGIONS[STAR].z) * .7 + (x < REGIONS[STAR].x ? 900 : 0))); h += w[STAR] * (105 + 120 * f + 16 * f2 + c); }
  let atoll = -1e9; if (w[ATOLL] > .03) { // rings of sand about shallow lagoons
    const S = 4200, I = Math.floor(x / S), J = Math.floor(z / S); atoll = -60; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const r = rng((I + a) * 71 + (J + b) * 977 + 50000), cx = (I + a + .3 + .4 * r()) * S, cz = (J + b + .3 + .4 * r()) * S, r0 = 650 + 900 * r(); if (Math.hypot(cx - 12000, cz - 43000) < 2900) continue; const d = Math.hypot(x - cx, z - cz) * (1 + .22 * noise(X / 1.1 + a, Z / 1.1 + b)), ring = Math.abs(d - r0), gap = noise(Math.atan2(z - cz, x - cx) * 1.1 + cx, 4.4); atoll = Math.max(atoll, lerp(d < r0 ? -3.2 : -45, 4.5 + 5 * f2 + 14 * smooth(.3, .6, noise(X * 1.3, Z * 1.3)), smooth(d < r0 ? 330 : 420, 90, ring + 330 * smooth(.25, .5, gap)))); }
    const d = city(ATOLL), ring = Math.abs(d * (1 + .1 * noise(X, Z)) - 1750); atoll = Math.max(atoll, lerp(d < 1750 ? -3.4 : -45, 6 + 5 * f2, smooth(d < 1750 ? 330 : 420, 110, ring))); }
  const cliff = smooth(1, .955, e), beach = smooth(1.03, .9, e), land = lerp(cliff, beach, soft), shelf = -14 - 110 * smooth(1.02, 1.3, e); if (h > 60) h = lerp(h, Math.min(h, 14 + h * smooth(.99, .8, e)), soft); let c = lerp(shelf, w[ATOLL] > .03 ? lerp(h / Math.max(.05, 1 - w[ATOLL]), atoll, smooth(.3, .7, w[ATOLL])) : h, land);
  { const s = fbm(X / 1.25 + 170, Z / 1.25 + 111, 5) - .34; if (s > -.16) c = Math.max(c, Math.min(60, 420 * s) - 60 * smooth(48, 50, edge)); }
  const gate = smooth(500, 1900, D[q]); let v = Math.max(H[q], lerp(-124, c, gate));
  if (neck < 1500) { const wd = 400 + 420 * noise(X * .8 + 19, Z * .8) + 160 * f2, a = lerp(Math.max(H[q], -70), 17 + 40 * f + 8 * f2, smooth(wd + 520, wd * .6, neck)); v = Math.max(v, Math.min(3.4 + D[q] * .03, a)); }
  H[q] = Math.max(v, -190);
}
say('raised');

// Droplet erosion, on the new land only
{ let drops = +process.env.DROPS || 3000000; const B = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const d = Math.hypot(a, b); if (d < 2.6) B.push([b * N + a, 2.6 - d]); } const bs = B.reduce((s, b) => s + b[1], 0), G = [0, 0, 0];
  const g = (x, z) => { const i = x | 0, j = z | 0, u = x - i, v = z - j, q = j * N + i, a = H[q], b = H[q + 1], c = H[q + N], d = H[q + N + 1]; G[0] = (b - a) * (1 - v) + (d - c) * v; G[1] = (c - a) * (1 - u) + (d - b) * u; return G[2] = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v; }, add = (q, m) => { if (!keep[q]) H[q] += m; };
  while (drops > 0) { let x = 4 + R() * (N - 9), z = 4 + R() * (N - 9), dx = 0, dz = 0, v = 1, wa = 1, s = 0; { const q = (z | 0) * N + (x | 0); if (H[q] < 0 || keep[q]) continue; } drops--;
    for (let t = 0; t < 70; t++) { const h = g(x, z); if (h < 0 || keep[(z | 0) * N + (x | 0)]) break; dx = dx * .1 - G[0] * .9; dz = dz * .1 - G[1] * .9; const l = sq(dx * dx + dz * dz); if (l < 1e-6) break; dx /= l; dz /= l; const ox = x, oz = z; x += dx; z += dz; if (x < 3 || z < 3 || x > N - 5 || z > N - 5) break;
      const dh = g(x, z) - h, cap = Math.max(-dh, .05) * v * wa * 5, q = (oz | 0) * N + (ox | 0), u = ox - (ox | 0), y = oz - (oz | 0);
      if (s > cap || dh > 0) { const m = dh > 0 ? Math.min(dh, s) : (s - cap) * .3; s -= m; add(q, m * (1 - u) * (1 - y)); add(q + 1, m * u * (1 - y)); add(q + N, m * (1 - u) * y); add(q + N + 1, m * u * y); }
      else { const m = Math.min((cap - s) * .25, -dh); for (const [o, k] of B) add(q + o, -m * k / bs); s += m; }
      v = sq(Math.max(.01, v * v - dh * .15)); wa *= .985; } } }
say('eroded');

// Ground for the cities
const flat = (x, z, h, r, r2, force) => { for (let j = cellAt(z - r2); j <= cellAt(z + r2); j++) for (let i = cellAt(x - r2); i <= cellAt(x + r2); i++) { const d = Math.hypot(at(i) - x, at(j) - z), q = j * N + i; if (d < r2 && (force || !keep[q])) H[q] = lerp(h, H[q], smooth(r, r2, d)); } };
const avg = (x, z, r) => { let s = 0, n = 0; for (let a = -r; a <= r; a += CELL) for (let b = -r; b <= r; b += CELL) { s += H[idx(x + a, z + b)]; n++; } return s / n; };
const PAD_ = { [ALPINE]: 2.6, [STEAM]: 2, [STEPS]: 2.4, [HOLLOW]: 1.9, [ATOLL]: 1.35, [SOUND]: 1.5, [STAR]: 1.9, [BONES]: 2.2 };
REGIONS.forEach((r, k) => { if (k < MID) return; const c = r.city, fixed = [SOUND, ATOLL, TULIP].includes(k), h = fixed ? c.min : Math.max(c.min, Math.min(avg(r.x, r.z, c.R), k === ALPINE ? 420 : 300)); flat(r.x, r.z, h, c.R * (k === ATOLL ? .95 : 1.1), c.R * (PAD_[k] || 2.1));
  const o = k === STEPS ? TIER.up : k === HOLLOW ? TIER.down : null, W = k === SOUND || k === TULIP; if (!o && !W) return; for (let j = cellAt(r.z - 460); j <= cellAt(r.z + 460); j++) for (let i = cellAt(r.x - 460); i <= cellAt(r.x + 460); i++) { const x = at(i) - r.x, z = at(j) - r.z, d = Math.hypot(x, z), q = j * N + i; if (o) H[q] += tier(o, x, z); else if (k === SOUND) { if (d < CANAL.reach + 60 && Math.min(canalGrid(x), canalGrid(z)) < 2) H[q] = -3; } else if (CANAL.rings.some(R => Math.abs(Math.max(Math.abs(x), Math.abs(z)) - R) < 2)) H[q] = -3; } });
say('city ground');

const block = new Uint8Array(NN), fence = (x, z, R0) => { for (let j = cellAt(z - R0); j <= cellAt(z + R0); j++) for (let i = cellAt(x - R0); i <= cellAt(x + R0); i++) if (Math.hypot(at(i) - x, at(j) - z) < R0) block[j * N + i] = 1; }; REGIONS.forEach((r, k) => { if (k >= MID) fence(r.x, r.z, r.city.R * 1.45); });
// One town to each land, on open level ground a few kilometres from its city
const towns = []; for (let k = MID; k < NR; k++) { const r = REGIONS[k]; let bv = 1e9, b = null; for (let t = 0; t < 5000; t++) { const a = R() * 6.2832, d = 3600 + 4200 * R(), x = Math.round((r.x + Math.cos(a) * d) / CELL) * CELL, z = Math.round((r.z + Math.sin(a) * d) / CELL) * CELL, h = H[idx(x, z)]; if (h < 3.5 || h > 700 || Math.max(Math.abs(x), Math.abs(z)) > 48500 || D[idx(x, z)] < 1500 || weights(x, z, w) !== k || w[k] < .8) continue; let lo = 1e9, hi = -1e9; for (const q of [70, 150, 240]) for (let e = 0; e < 10; e++) { const v = H[idx(x + Math.cos(e * .628) * q, z + Math.sin(e * .628) * q)]; lo = Math.min(lo, v); hi = Math.max(hi, v); } const v = hi - lo + (lo < 1.5 ? 60 : 0) + d / 400; if (v < bv) { bv = v; b = [x, z]; } } if (!b) throw Error('no ground for a town in ' + r.id); flat(...b, Math.max(4, avg(...b, 120)), 165, 330); fence(...b, 260); towns.push({ x: b[0], z: b[1], k }); say('town', r.id, b.join(), bv.toFixed(1)); }

// Rivers: the longest ways down that start well inland
const down = new Int32Array(NN).fill(-1), seen = new Uint8Array(NN), len = new Uint16Array(NN), Q = heap();
for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; if (keep[q]) { seen[q] = 1; continue; } if (H[q] >= -2) continue; seen[q] = 1; for (const d of D8) if (H[q + d] >= -2 && !keep[q + d]) { Q.push(H[q], q); break; } }
while (Q.n) { const [l, q] = Q.pop(), i = q % N, j = q / N | 0; if (i < 1 || j < 1 || i > N - 2 || j > N - 2) continue; for (const d of D8) { const p = q + d; if (seen[p]) continue; seen[p] = 1; down[p] = q; len[p] = len[q] + 1; Q.push(Math.max(l, H[p] + (block[p] ? 3000 : 0)) + .002, p); } }
const rivers = mid.rivers.map(r => ({ lava: r.lava, pts: r.pts })), taken = new Map(), old = rivers.length;
const river = (x, z, w0, w1) => { let q = idx(x, z), raw = [], join = null; while (q >= 0) { if (taken.has(q)) { join = taken.get(q); break; } raw.push([at(q % N), at(q / N | 0)]); if (H[q] < -4) break; q = down[q]; } if (raw.length < 24) return false;
  const cells = raw.map(p => idx(p[0], p[1])); if (join) raw.push([join[0], join[1]]); let p = chaikin(raw.filter((_, i) => i % 4 === 0 || i === raw.length - 1), 2), s = 1e9;
  p = p.map((a, i) => { s = Math.min(s, H[idx(a[0], a[1])] - 2.5); return [Math.round(a[0] * 10) / 10, Math.round(a[1] * 10) / 10, Math.max(s, .05), lerp(w0, w1, i / p.length)]; }); if (join) for (const a of p) a[2] = Math.max(a[2], join[2]);
  cells.forEach((c, i) => { const a = p[Math.min(p.length - 1, Math.round(i / cells.length * p.length))]; for (const d of [0, ...D8]) taken.set(c + d, a); }); rivers.push({ lava: false, pts: p }); return true; };
const WET = { [ALPINE]: 5, [STEAM]: 3, [PETAL]: 4, [STEPS]: 4, [OLIVE]: 3, [STEPPE]: 4, [TULIP]: 2, [HOLLOW]: 2, [BONES]: 1, [STAR]: 2 }, springs = [];
for (const k in WET) for (let n = 0; n < WET[k]; n++) { let bv = 0, b = null; for (let t = 0; t < 2600; t++) { const r = REGIONS[k], x = r.x + (R() * 2 - 1) * 9500, z = r.z + (R() * 2 - 1) * 9500, q = idx(x, z); if (keep[q] || H[q] < 40 || H[q] > 1100 || block[q] || weights(x, z, w) !== +k) continue; const v = len[q] * (1 + H[q] / 900); if (v > bv && !springs.some(s => Math.hypot(s[0] - x, s[1] - z) < 3100)) { bv = v; b = [x, z]; } } if (b) { springs.push(b); river(...b, 7 + R() * 2, 18 + Math.min(12, bv / 40)); } }
say('rivers', rivers.length - old);
const near = (pts, M, fn) => { const m = new Map(); for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], b = pts[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; for (let z = Math.min(a[1], b[1]) - M; z <= Math.max(a[1], b[1]) + M; z += CELL) for (let x = Math.min(a[0], b[0]) - M; x <= Math.max(a[0], b[0]) + M; x += CELL) { const q = idx(x, z), X = at(q % N), Z = at(q / N | 0), t = clamp(((X - a[0]) * dx + (Z - a[1]) * dz) / L, 0, 1), d = Math.hypot(a[0] + dx * t - X, a[1] + dz * t - Z), o = m.get(q); if (d < M && (!o || d < o[0])) m.set(q, [d, lerp(a[2], b[2], t), lerp(a[3] || 0, b[3] || 0, t), k]); } } m.forEach((v, q) => fn(q, ...v)); };
const wet = new Uint8Array(NN);
rivers.forEach((r, n) => near(r.pts, 200, (q, d, s, hw) => { const e = hw + 14; if (d < hw + 45) wet[q] = 1; if (n < old || keep[q] || H[q] < -3) return; if (d < e) H[q] = Math.min(H[q], s - 4 + 4 * smooth(hw * .4, e, d)); else { const lo = s + 2.2 * smooth(e, e + 22, d); H[q] = Math.max(Math.min(H[q], lo + (d - e) * .55 + Math.max(0, d - 90) * 1.5), lerp(lo, H[q], smooth(e + 30, 200, d))); } }));

// Roads: the cheapest walkable way between cities, sharing the old roads where they lead the right way
const G = 4, M = N / G, gh = new Float32Array(M * M), gw = new Uint8Array(M * M), used = new Uint8Array(M * M), drawn = new Uint8Array(M * M);
for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { let s = 0; for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) { const q = (j * G + b) * N + i * G + a; s += H[q]; if (wet[q]) gw[j * M + i] = 1; } gh[j * M + i] = s / 16; }
const gi = p => clamp(Math.round((p[1] + HALF) / 100 - .5), 0, M - 1) * M + clamp(Math.round((p[0] + HALF) / 100 - .5), 0, M - 1), gp = q => [(q % M + .5) * 100 - HALF, ((q / M | 0) + .5) * 100 - HALF];
for (const r of mid.roads) for (const p of r) used[gi(p)] = drawn[gi(p)] = 1;
const path = (A, B) => { const s = gi(A), t = gi(B), c = new Float64Array(M * M).fill(1e12), done = new Uint8Array(M * M), from = new Int32Array(M * M).fill(-1), q = heap(), tp = gp(t); c[s] = 0; q.push(0, s); while (q.n) { const [, u] = q.pop(); if (u === t) break; if (done[u]) continue; done[u] = 1; const i = u % M, j = u / M | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b || i + a < 0 || j + b < 0 || i + a >= M || j + b >= M) continue; const v = u + b * M + a, L = Math.hypot(a, b) * 100, sl = Math.abs(gh[v] - gh[u]) / L, k = c[u] + L * (1 + sl * sl * 160 + sl * 4) * (used[v] ? .45 : 1) + (gh[v] < 1.5 ? 1500 : 0) + (gw[v] ? 500 : 0); if (k < c[v]) { c[v] = k; from[v] = u; const g = gp(v); q.push(k + Math.hypot(g[0] - tp[0], g[1] - tp[1]) * .45, v); } } } const o = []; for (let u = t; u >= 0; u = from[u]) o.push(gp(u)); return o.reverse(); };
const LINKS = [[FJORD, ALPINE], [PRISM, STEAM], [PRISM, BONES], [SALT, PETAL], [SAVANNA, STEPS], [STEPS, SOUND], [JUNGLE, ATOLL], [LAVENDER, OLIVE], [KARST, STEPPE], [GLOAM, HOLLOW], [MOOR, TULIP], [MOOR, STAR], [ALPINE, STEAM], [PETAL, STEPS], [HOLLOW, TULIP], [STEAM, BONES], [ALPINE, STAR], [STEPPE, HOLLOW], [OLIVE, ATOLL]];
const roads = mid.roads.map(r => r), villages = mid.villages.map(v => ({ ...v })), oldRoads = roads.length, fresh = [];
const lay = (A, B, name, most_ = 14) => { const p = path(A, B); let sea = 0, most = 0; for (const g of p) { sea = gh[gi(g)] < 1.5 ? sea + 1 : 0; most = Math.max(most, sea); } if (most > most_) return say('no road', name, 'open water', most * 100, 'm');
  let run = []; const flush = () => { if (run.length > 2) roads.push(resample(chaikin(run, 3), 22)); run = []; }; p.forEach(g => { if (drawn[gi(g)]) { run.push(g); flush(); run = [g]; } else run.push(g); }); flush(); p.forEach(g => { drawn[gi(g)] = used[gi(g)] = 1; }); fresh.push(p); say('road', name, p.length / 10 | 0, 'km, water', most); };
for (const [a, b] of LINKS) lay(P(a), P(b), REGIONS[a].id + ' ' + REGIONS[b].id); for (const t of towns) lay(P(t.k), [t.x, t.z], 'to the town of ' + REGIONS[t.k].id, 20);
// villages stand along them, a few to each land
const count = {}; const settle = (gap, most) => { for (const p of fresh) for (let i = 20; i < p.length - 16; i += 6) { const g = p[i], h = gh[gi(g)]; if (h < 3.6 || h > 900 || gw[gi(g)]) continue; if ([...REGIONS.map(r => [r.x, r.z, 1500]), ...towns.map(t => [t.x, t.z, 1300]), ...villages.map(v => [v.x, v.z, gap])].some(v => Math.hypot(v[0] - g[0], v[1] - g[1]) < v[2])) continue; const n = p[i + 1], l = Math.hypot(n[0] - g[0], n[1] - g[1]) || 1; let sl = 0; for (const e of [1, -1, M, -M]) sl = Math.max(sl, Math.abs(gh[gi(g) + e] - h) / 100); if (sl > .26) continue; const k = weights(g[0], g[1], w); if (k < MID || keep[idx(...g)] || (count[k] || 0) >= most) continue; count[k] = (count[k] || 0) + 1; villages.push({ x: g[0], z: g[1], a: Math.atan2(-(n[1] - g[1]), n[0] - g[0]), k }); } }; settle(3900, 4); settle(2100, 4);
villages.slice(mid.villages.length).forEach(v => { let s = 0, n = 0; for (let a = -75; a <= 75; a += 25) for (let b = -75; b <= 75; b += 25) { s += H[idx(v.x + a, v.z + b)]; n++; } flat(v.x, v.z, Math.max(s / n, 4), 75, 210); });
const bridges = mid.bridges.map(b => b);
for (const r of roads.slice(oldRoads)) { let h = r.map(p => H[idx(p[0], p[1])]); for (let n = 0; n < 14; n++) h = h.map((v, i) => i && i < h.length - 1 ? (h[i - 1] + v * 2 + h[i + 1]) / 4 : v);
  const over = r.map(p => { for (const v of rivers) for (const a of v.pts) if (Math.abs(a[0] - p[0]) < 90 && Math.abs(a[1] - p[1]) < 90 && Math.hypot(a[0] - p[0], a[1] - p[1]) < a[3] + 26) return a[2]; return H[idx(p[0], p[1])] < .6 ? 0 : null; });
  for (let i = 0; i < r.length; i++) if (over[i] !== null) { let e = i, s = 0; while (e < r.length && over[e] !== null) s = Math.max(s, over[e++]); const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, e)], top = Math.max(s + 5, h[Math.max(0, i - 1)], h[Math.min(r.length - 1, e)]); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 20) { bridges.push(e - i > 10 ? { pts: r.slice(Math.max(0, i - 1), e + 1), top: s + 4 } : { pts: [a, b], top }); for (let k = Math.max(0, i - 6); k < Math.min(r.length, e + 6); k++) h[k] = Math.max(h[k], lerp(top - .3, h[k], clamp((k < i ? i - k : k >= e ? k - e : 0) / 6, 0, 1))); } i = e; }
  near(r.map((p, i) => [p[0], p[1], h[i]]), 75, (q, d, s, _, k) => { if (over[k] !== null || over[k + 1] !== null) return; if (wet[q] && s > H[q] + 9) return; H[q] = lerp(s, H[q], smooth(16, 75, d)); }); }
rivers.forEach((r, n) => { if (n >= old) near(r.pts, 60, (q, d, s, hw) => { if (d < hw + 6) H[q] = Math.min(H[q], s - 2.5 + 2 * smooth(hw * .5, hw + 6, d)); }); });

// nobody sees the deep sea floor; whole steps of two metres there halve the size of the file
for (let q = 0; q < NN; q++) { const u = Math.max(Math.abs(at(q % N)), Math.abs(at(q / N | 0))); if (H[q] < -22 && (u > 32000 || !keep[q] && D[q] > 1500)) H[q] = Math.round(H[q] / 2) * 2; }
let land = 0, top = 0, wide = 0; const V = new Uint16Array(NN), B = Buffer.alloc(NN * 2);
for (let q = 0; q < NN; q++) { if (H[q] > 0) land++; top = Math.max(top, H[q]); V[q] = clamp(Math.round((H[q] - H_MIN) / H_RANGE * 65535), 0, 65535); const m = (V[q] - guess(V, q)) << 16 >> 16, d = m < 0 ? -m * 2 - 1 : m * 2; wide = Math.max(wide, Math.abs(m)); B[q] = d >> 8; B[NN + q] = d & 255; }
const f1 = v => Math.round(v * 10) / 10, line = r => r.map(p => p.map(f1));
fs.writeFileSync(new URL('../data/world.json', import.meta.url), JSON.stringify({ landKm2: Math.round(land * CELL * CELL / 1e6), peak: Math.round(top), rivers: rivers.map(r => ({ lava: r.lava, pts: line(r.pts) })), roads: roads.map(line), villages, towns, bridges: bridges.map(b => ({ top: f1(b.top), pts: line(b.pts) })), h: zlib.deflateSync(B, { level: 9 }).toString('base64') }));
say({ land: land * CELL * CELL / 1e6, top, wide, villages: villages.length, count: Object.fromEntries(Object.entries(count).map(([k, v]) => [REGIONS[k].id, v])), bridges: bridges.length, roadKm: roads.reduce((s, r) => s + cum(r).pop(), 0) / 1000 | 0 });
if (process.argv[2]) { // a quick picture of the map, for the person at the keyboard
  const s = 4, m = N / s, o = Buffer.alloc(m * m * 3); for (let j = 1; j < m - 1; j++) for (let i = 1; i < m - 1; i++) { const q = j * s * N + i * s, k = weights(at(i * s), at(j * s), w), c = [0, 1, 2].map(e => w.reduce((t, v, n) => t + v * REGIONS[n].a[e], 0)), l = clamp(.75 + (H[q + 1] - H[q - 1] + H[q + N] - H[q - N]) / 70, .25, 1.4); for (let e = 0; e < 3; e++) o[(j * m + i) * 3 + e] = clamp(H[q] < 0 ? [70, 110, 140][e] + H[q] * .4 : H[q] > 1050 ? 240 * l : c[e] * l, 0, 255); }
  const dot = (x, z, r, c) => { const I = (x + HALF) / CELL / s | 0, J = (z + HALF) / CELL / s | 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (I + a >= 0 && I + a < m && J + b >= 0 && J + b < m) for (let e = 0; e < 3; e++) o[((J + b) * m + I + a) * 3 + e] = c[e]; };
  roads.forEach(r => r.forEach(p => dot(...p, 0, [90, 50, 20]))); rivers.forEach(r => r.pts.forEach(p => dot(p[0], p[1], 0, r.lava ? [255, 80, 0] : [40, 90, 200]))); villages.forEach(v => dot(v.x, v.z, 2, [255, 255, 0])); towns.forEach(v => dot(v.x, v.z, 4, [255, 0, 255])); REGIONS.forEach(r => dot(r.x, r.z, 5, [255, 0, 0])); fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6 ${m} ${m} 255\n`), o])); }
