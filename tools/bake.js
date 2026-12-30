// Bakes data/world.json: raises the continent, erodes it, then runs rivers and roads through it.
// Run from the folder that holds index.html:  node tools/bake.js
import fs from 'node:fs';
import { N, CELL, HALF, H_MIN, H_RANGE, REGIONS, GREEN, FROST, AMBER, EMBER, ELDER, AETHER, RED, SUN, MIRE, CORAL, VOLCANO, LAKE, OASIS, clamp, lerp, smooth, rng, noise, fbm, ridged, weights } from '../world.js';
const H = new Float32Array(N * N), w = new Float32Array(10), at = i => i * CELL - HALF, R = rng(9);
const idx = (x, z) => clamp(Math.round((z + HALF) / CELL), 0, N - 1) * N + clamp(Math.round((x + HALF) / CELL), 0, N - 1);

for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = at(i), z = at(j), k = 1 / 1000, X = x * k, Z = z * k;
  weights(x, z, w); const f = fbm(X / 2.2, Z / 2.2, 5), f2 = fbm(X / 0.9 + 40, Z / 0.9, 4); let h = 0;
  if (w[GREEN] > .001) h += w[GREEN] * (62 + 85 * f + 22 * f2);
  if (w[FROST] > .001) h += w[FROST] * (300 + 2050 * ridged(X / 4.2 + 2, Z / 4.2 + 7, 6));
  if (w[AMBER] > .001) h += w[AMBER] * (240 + 620 * Math.pow(ridged(X / 3 + 11, Z / 3, 4), 1.4) + 60 * f2);
  if (w[EMBER] > .001) h += w[EMBER] * (150 + 420 * Math.pow(ridged(X / 2.6 - 5, Z / 2.6, 5), 1.5));
  if (w[ELDER] > .001) h += w[ELDER] * (105 + 190 * f + 40 * f2);
  if (w[AETHER] > .001) h += w[AETHER] * (190 + 130 * f + 40 * f2);
  if (w[RED] > .001) { const m = fbm(X / 1.7 + 20, Z / 1.7 - 9, 5); h += w[RED] * (110 + 150 * smooth(-.06, .0, m) + 130 * smooth(.10, .15, m) + 120 * smooth(.24, .28, m) + 40 * f); }
  if (w[SUN] > .001) h += w[SUN] * (48 + 60 * f + 26 * ridged((X * .8 + Z * .6) / .5, (Z * .8 - X * .6) / 1.8, 2));
  if (w[MIRE] > .001) h += w[MIRE] * (1.6 + 9 * f + 7 * f2);
  // volcano, with a crater
  { const d = Math.hypot(x - VOLCANO.x, z - VOLCANO.z) * (1 + .12 * noise(X * 1.3, Z * 1.3)); if (d < 5200) { const c = 1500 * Math.pow(1 - d / 5200, 2.3) * (1 + .1 * noise(X * 3, Z * 3)); h += c - 420 * smooth(430, 130, d) ; } }
  // crater lake rim
  { const d = Math.hypot(x - LAKE.x, z - LAKE.z) + 160 * noise(X * 1.1, Z * 1.1); if (d < 4200) { const rim = LAKE.level + 210 * (1 + .5 * noise(X * 2, Z * 2)); h = d < 2350 ? lerp(LAKE.level - 85, rim, smooth(1500, 2350, d)) : lerp(rim, h, smooth(2350, 4200, d)); } }
  // coast
  const ang = fbm(X / 5 + 60, Z / 5, 5) * .62 + fbm(X / 1.4, Z / 1.4 + 30, 4) * .12, e = Math.hypot(X / 13.6, (Z + 1.6) / 11.7) + ang;
  const land = smooth(1.03, .9, e), shelf = -14 - 110 * smooth(1.02, 1.35, e);
  let c = lerp(shelf, h, land); if (h > 60) c = lerp(shelf, Math.min(h, 14 + h * smooth(.99, .82, e)), land);
  // southern islands
  { const d = Math.hypot((X - .5) / 6.5, (Z - 12.4) / 2.6), n = fbm(X / 1.5 + 5, Z / 1.5 + 8, 5) - .62 * smooth(.45, 1.15, d); let s = -26 + 330 * (n + .06); s = s > 3 ? 3 + (s - 3) * 1.15 : s;
    const cd = Math.hypot(x - 500, z - 12300) / 1000 + .22 * noise(X * 1.6, Z * 1.6); s = Math.max(s, lerp(48, -26, smooth(.3, 1.15, cd))); s -= 170 * smooth(.85, 1.2, d) * (s < -20 ? 1 : 0); if (Z > 9.2) c = Math.max(c, s); }
  H[j * N + i] = Math.max(c, -190);
}
console.log('raised');

// Droplet erosion
{ const drops = 900000, B = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const d = Math.hypot(a, b); if (d < 2.6) B.push([a, b, 2.6 - d]); } const bs = B.reduce((s, b) => s + b[2], 0);
  const g = (x, z) => { const i = x | 0, j = z | 0, u = x - i, v = z - j, q = j * N + i, a = H[q], b = H[q + 1], c = H[q + N], d = H[q + N + 1]; return [(b - a) * (1 - v) + (d - c) * v, (c - a) * (1 - u) + (d - b) * u, a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v]; };
  for (let n = 0; n < drops; n++) { let x = 4 + R() * (N - 9), z = 4 + R() * (N - 9), dx = 0, dz = 0, v = 1, wa = 1, s = 0;
    for (let t = 0; t < 70; t++) { const [gx, gz, h] = g(x, z); if (h < 0) break; dx = dx * .1 - gx * .9; dz = dz * .1 - gz * .9; const l = Math.hypot(dx, dz); if (l < 1e-6) break; dx /= l; dz /= l; const ox = x, oz = z; x += dx; z += dz; if (x < 3 || z < 3 || x > N - 5 || z > N - 5) break;
      const dh = g(x, z)[2] - h, cap = Math.max(-dh, .05) * v * wa * 5; const q = (oz | 0) * N + (ox | 0), u = ox - (ox | 0), y = oz - (oz | 0);
      if (s > cap || dh > 0) { const m = dh > 0 ? Math.min(dh, s) : (s - cap) * .3; s -= m; H[q] += m * (1 - u) * (1 - y); H[q + 1] += m * u * (1 - y); H[q + N] += m * (1 - u) * y; H[q + N + 1] += m * u * y; }
      else { const m = Math.min((cap - s) * .25, -dh); for (const [a, b, k] of B) H[q + b * N + a] -= m * k / bs; s += m; }
      v = Math.sqrt(Math.max(.01, v * v - dh * .15)); wa *= .985; } } }
console.log('eroded');

// Ground for the cities
const flat = (x, z, h, r, r2) => { for (let j = 0; j < N; j++) { const dz = at(j) - z; if (Math.abs(dz) > r2) continue; for (let i = 0; i < N; i++) { const d = Math.hypot(at(i) - x, dz); if (d < r2) H[j * N + i] = lerp(h, H[j * N + i], smooth(r, r2, d)); } } };
const avg = (x, z, r) => { let s = 0, n = 0; for (let a = -r; a <= r; a += CELL) for (let b = -r; b <= r; b += CELL) { s += H[idx(x + a, z + b)]; n++; } return s / n; };
REGIONS.forEach((r, k) => { const c = r.city; if (k === AETHER) return; const h = k === MIRE ? c.min : Math.max(c.min, Math.min(avg(r.x, r.z, c.R), k === FROST ? 520 : 1e9)); flat(r.x, r.z, k === CORAL ? 9 : h, c.R * (k === CORAL ? .92 : 1.08), c.R * (k === FROST ? 3.4 : k === CORAL ? 1.75 : k === RED ? 2.6 : 2)); });
flat(OASIS.x, OASIS.z, H[idx(6200, 6900)] - 5, OASIS.r * .5, OASIS.r * 1.35);

// Rivers follow a flooded copy of the land to the sea
const heap = () => { const a = []; return { get n() { return a.length; }, push(k, v) { let i = a.length; a.push([k, v]); while (i) { const p = i - 1 >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }, pop() { const r = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return r; } }; };
const D8 = [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1];
const block = new Uint8Array(N * N); REGIONS.forEach((r, k) => { if (k === MIRE) return; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (Math.hypot(at(i) - r.x, at(j) - r.z) < (k === AETHER ? 2300 : r.city.R * 1.45)) block[j * N + i] = 1; });
const down = new Int32Array(N * N).fill(-1), seen = new Uint8Array(N * N), Q = heap();
for (let q = 0; q < N * N; q++) { const i = q % N, j = q / N | 0; if (H[q] < -2 && i && j && i < N - 1 && j < N - 1) { let edge = 0; for (const d of D8) if (H[q + d] >= -2) edge = 1; seen[q] = 1; if (edge) Q.push(H[q], q); } }
while (Q.n) { const [l, q] = Q.pop(), i = q % N, j = q / N | 0; if (i < 1 || j < 1 || i > N - 2 || j > N - 2) continue; for (const d of D8) { const p = q + d; if (seen[p]) continue; seen[p] = 1; down[p] = q; Q.push(Math.max(l, H[p] + (block[p] ? 3000 : 0)) + .002, p); } }
const chaikin = (p, n) => { while (n--) { const o = [p[0]]; for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1]; o.push(a.map((v, k) => v * .75 + b[k] * .25), a.map((v, k) => v * .25 + b[k] * .75)); } o.push(p[p.length - 1]); p = o; } return p; };
const taken = new Map(), rivers = [];
const river = (x, z, w0, w1, lava) => { let q = idx(x, z), raw = [], join = null; while (q >= 0) { if (taken.has(q)) { join = taken.get(q); break; } raw.push([at(q % N), at(q / N | 0)]); if (H[q] < -4) break; if (lava && raw.length > 190) break; q = down[q]; } if (raw.length < 12) return;
  const cells = raw.map(p => idx(p[0], p[1])); if (join) raw.push([join[0], join[1]]);
  let p = raw.filter((_, i) => i % 4 === 0 || i === raw.length - 1); p = chaikin(p, 2); let s = 1e9;
  p = p.map((a, i) => { s = Math.min(s, H[idx(a[0], a[1])] - (lava ? 1 : 2.5)); return [Math.round(a[0] * 10) / 10, Math.round(a[1] * 10) / 10, Math.max(s, .05), lerp(w0, w1, i / p.length)]; });
  if (join) { const e = join[2]; for (const a of p) a[2] = Math.max(a[2], e); }
  cells.forEach((c, i) => { const a = p[Math.min(p.length - 1, Math.round(i / cells.length * p.length))]; for (const d of [0, ...D8]) taken.set(c + d, a); });
  rivers.push({ lava: !!lava, pts: p }); console.log('river', p.length, lava ? 'lava' : '', 'from', p[0][2] | 0, 'to', p[p.length - 1].slice(0, 3).join()); };
river(-1900, -6400, 9, 30); river(1500, -7200, 8, 26); river(-6000, -4300, 8, 24); river(-9800, -4000, 8, 20); river(-3800, -9300, 7, 20); river(3600, -9000, 7, 20); river(6200, -1500, 8, 24); river(-8600, 3200, 8, 20); river(1800, 2500, 8, 20); river(12000, 2000, 7, 16); river(-4600, -1200, 7, 18);
river(9700, -8400, 13, 20, 1); river(10900, -8100, 12, 18, 1); river(10000, -9700, 12, 18, 1);
const near = (pts, M, fn) => { const m = new Map(); for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], b = pts[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; for (let z = Math.min(a[1], b[1]) - M; z <= Math.max(a[1], b[1]) + M; z += CELL) for (let x = Math.min(a[0], b[0]) - M; x <= Math.max(a[0], b[0]) + M; x += CELL) { const q = idx(x, z), X = at(q % N), Z = at(q / N | 0), t = clamp(((X - a[0]) * dx + (Z - a[1]) * dz) / L, 0, 1), d = Math.hypot(a[0] + dx * t - X, a[1] + dz * t - Z), o = m.get(q); if (d < M && (!o || d < o[0])) m.set(q, [d, lerp(a[2], b[2], t), lerp(a[3] || 0, b[3] || 0, t), k]); } } m.forEach((v, q) => fn(q, ...v)); };
const wet = new Uint8Array(N * N);
for (const r of rivers) near(r.pts, 200, (q, d, s, hw) => { const e = hw + 14; if (d < hw + 45) wet[q] = 1; if (H[q] < -3) return; if (d < e) H[q] = Math.min(H[q], s - 4 + 4 * smooth(hw * .4, e, d)); else { const lo = s + 2.2 * smooth(e, e + 22, d); H[q] = Math.max(Math.min(H[q], lo + (d - e) * .55 + Math.max(0, d - 90) * 1.5), lerp(lo, H[q], smooth(e + 30, 200, d))); } });

// Roads: cheapest walkable path between cities
const G = 4, M = N / G, gh = new Float32Array(M * M), gw = new Uint8Array(M * M), used = new Uint8Array(M * M);
for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { let s = 0; for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) { const q = (j * G + b) * N + i * G + a; s += H[q]; if (wet[q]) gw[j * M + i] = 1; } gh[j * M + i] = s / 16; }
const gi = p => clamp(Math.round((p[1] + HALF) / 100 - .5), 0, M - 1) * M + clamp(Math.round((p[0] + HALF) / 100 - .5), 0, M - 1), gp = q => [(q % M + .5) * 100 - HALF, ((q / M | 0) + .5) * 100 - HALF];
const path = (A, B) => { const s = gi(A), t = gi(B), c = new Float32Array(M * M).fill(1e12), from = new Int32Array(M * M).fill(-1), q = heap(), tp = gp(t); c[s] = 0; q.push(0, s); while (q.n) { const [, u] = q.pop(); if (u === t) break; const i = u % M, j = u / M | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b || i + a < 0 || j + b < 0 || i + a >= M || j + b >= M) continue; const v = u + b * M + a, L = Math.hypot(a, b) * 100, sl = Math.abs(gh[v] - gh[u]) / L; const k = c[u] + L * (1 + sl * sl * 160 + sl * 4) * (used[v] ? .45 : 1) + (gh[v] < 1.5 ? 1500 : 0) + (gw[v] ? 500 : 0) + (Math.hypot(...gp(v).map((e, n) => e - (n ? LAKE.z : LAKE.x))) < 2450 && t !== gi([LAKE.x, LAKE.z + 2300]) && s !== gi([LAKE.x, LAKE.z + 2300]) ? 900 : 0); if (k < c[v]) { c[v] = k; from[v] = u; const g = gp(v); q.push(k + Math.hypot(g[0] - tp[0], g[1] - tp[1]) * .45, v); } } } const o = []; for (let u = t; u >= 0; u = from[u]) { o.push(gp(u)); used[u] = 1; } return o.reverse(); };
const C = k => [REGIONS[k].x, REGIONS[k].z], rim = [LAKE.x, LAKE.z + 2300], port = [900, 9000];
let coast = port; for (let z = 7000; z < 11500; z += 100) if (gh[gi([900, z])] > 3) coast = [900, z]; else if (z > 8000) break;
const links = [[C(GREEN), rim], [C(GREEN), C(ELDER)], [C(GREEN), C(MIRE)], [C(GREEN), C(AMBER)], [C(AMBER), C(FROST)], [rim, C(RED)], [C(RED), C(EMBER)], [C(RED), C(SUN)], [C(GREEN), C(SUN)], [C(EMBER), C(FROST)], [C(GREEN), coast], [C(ELDER), C(AMBER)], [C(ELDER), C(MIRE)]];
const cum = p => { let s = 0; return p.map((a, i) => s += i ? Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) : 0); };
const resample = (p, st) => { const c = cum(p), L = c[c.length - 1], n = Math.max(2, Math.round(L / st)), o = []; let k = 0; for (let i = 0; i <= n; i++) { const d = L * i / n; while (k < p.length - 2 && c[k + 1] < d) k++; const t = (d - c[k]) / (c[k + 1] - c[k] || 1); o.push([lerp(p[k][0], p[k + 1][0], t), lerp(p[k][1], p[k + 1][1], t)]); } return o; };
// Later roads share the cells of earlier ones; keep only the new stretch
const drawn = new Uint8Array(M * M), roads = [], villages = [];
for (const [a, b] of links) { let p = path(a, b), run = []; const flush = () => { if (run.length > 2) roads.push(resample(chaikin(run, 3), 22)); run = []; };
  p.forEach((g, i) => { const q = gi(g); if (drawn[q]) { run.push(g); flush(); run = [g]; } else run.push(g); }); flush(); p.forEach(g => drawn[gi(g)] = 1);
  const L = p.length; for (let i = 22; i < L - 18; i += 14) { const g = p[i], h = gh[gi(g)]; if (h < 4 || h > 900 || gw[gi(g)]) continue; if ([...REGIONS.map(r => [r.x, r.z, 1500]), ...villages.map(v => [v.x, v.z, 1900])].some(v => Math.hypot(v[0] - g[0], v[1] - g[1]) < v[2])) continue; const n = p[i + 1] || g, l = Math.hypot(n[0] - g[0], n[1] - g[1]) || 1; let sl = 0; for (const e of [1, -1, M, -M]) sl = Math.max(sl, Math.abs(gh[gi(g) + e] - h) / 100); if (sl > .3) continue; villages.push({ x: g[0], z: g[1], a: Math.atan2(-(n[1] - g[1]), n[0] - g[0]) }); } }
villages.push({ x: coast[0], z: coast[1] - 60, a: 0 }, { x: rim[0], z: rim[1] + 80, a: 0 });
villages.forEach(v => { let s = 0, n = 0; for (let a = -75; a <= 75; a += 25) for (let b = -75; b <= 75; b += 25) { s += H[idx(v.x + a, v.z + b)]; n++; } flat(v.x, v.z, Math.max(s / n, 4), 75, 210); weights(v.x, v.z, w); let k = 0; w.forEach((e, i) => { if (e > w[k]) k = i; }); v.k = k; });
const bridges = [];
for (const r of roads) { let h = r.map(p => H[idx(p[0], p[1])]); for (let n = 0; n < 14; n++) h = h.map((v, i) => i && i < h.length - 1 ? (h[i - 1] + v * 2 + h[i + 1]) / 4 : v);
  const over = r.map(p => { for (const v of rivers) for (let k = 0; k + 1 < v.pts.length; k++) { const a = v.pts[k]; if (Math.abs(a[0] - p[0]) < 90 && Math.abs(a[1] - p[1]) < 90 && Math.hypot(a[0] - p[0], a[1] - p[1]) < a[3] + 26) return a[2]; } return H[idx(p[0], p[1])] < .6 ? 0 : null; });
  for (let i = 0; i < r.length; i++) if (over[i] !== null) { let e = i, s = 0; while (e < r.length && over[e] !== null) s = Math.max(s, over[e++]); const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, e)], top = Math.max(s + 5, h[Math.max(0, i - 1)], h[Math.min(r.length - 1, e)]); const mid = r[i + e >> 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 20) { bridges.push(e - i > 10 ? { pts: r.slice(Math.max(0, i - 1), e + 1), top: s + 4 } : { pts: [a, b], top }); for (let k = Math.max(0, i - 6); k < Math.min(r.length, e + 6); k++) h[k] = Math.max(h[k], lerp(top - .3, h[k], clamp((k < i ? i - k : k >= e ? k - e : 0) / 6, 0, 1))); } i = e; }
  near(r.map((p, i) => [p[0], p[1], h[i]]), 75, (q, d, s, _, k) => { if (over[k] !== null || over[k + 1] !== null) return; if (wet[q] && s > H[q] + 9) return; H[q] = lerp(s, H[q], smooth(16, 75, d)); }); }
for (const r of rivers) near(r.pts, 60, (q, d, s, hw) => { if (d < hw + 6) H[q] = Math.min(H[q], s - 2.5 + 2 * smooth(hw * .5, hw + 6, d)); });

let land = 0, top = 0; const hi = Buffer.alloc(N * N), lo = Buffer.alloc(N * N);
for (let q = 0; q < N * N; q++) { if (H[q] > 0) land++; top = Math.max(top, H[q]); const v = clamp(Math.round((H[q] - H_MIN) / H_RANGE * 65535), 0, 65535); hi[q] = v >> 8; lo[q] = v & 255; }
const f1 = v => Math.round(v * 10) / 10;
fs.writeFileSync(new URL('../data/world.json', import.meta.url), JSON.stringify({ landKm2: Math.round(land * CELL * CELL / 1e6), peak: Math.round(top), rivers: rivers.map(r => ({ lava: r.lava, pts: r.pts.map(p => p.map(f1)) })), roads: roads.map(r => r.map(p => p.map(f1))), villages, bridges: bridges.map(b => ({ top: f1(b.top), pts: b.pts.map(p => p.map(f1)) })), h: Buffer.concat([hi, lo]).toString('base64') }));
console.log({ land: land * CELL * CELL / 1e6, top, villages: villages.length, bridges: bridges.length, roadKm: roads.reduce((s, r) => s + cum(r).pop(), 0) / 1000, coast }, REGIONS.map(r => r.city.name + ':' + (H[idx(r.x, r.z)] | 0)).join(' '));
