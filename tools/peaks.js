// Carves the mountains of data/world.json, the last step of the bake. Rain is routed down every slope and wears it away in
// proportion to the water passing (the stream-power law), rock too steep to hold slides, and the land is lifted back to its old
// broad height as it goes. That leaves branching ridges, gullies and valleys where there were round hills. Roads, rivers,
// towns, caves and the shore are held exactly where they are, so valleys grade down to them.
// Usage: node tools/peaks.js [input.json [output.json]]
import fs from 'node:fs';
import zlib from 'node:zlib';
import { N, CELL, HALF, H_MIN, H_RANGE, REGIONS, NR, FROST, AMBER, EMBER, AETHER, RED, KARST, SAVANNA, FJORD, GLACIER, PRISM, MIRE, SUN, CORAL, SALT, BONES, PETAL, STEPS, SOUND, ATOLL, HOLLOW, TULIP, STAR, STEPPE, ALPINE, OLIVE, PEAK, LAKE, VOLCANO, clamp, lerp, smooth, rng, noise, fbm, weights, createWorld, decodeHeights, guess } from '../world.js';
import { CAVES } from '../engine/cavemap.js';
const home = new URL('../data/world.json', import.meta.url), src = process.argv[2] || home, out = process.argv[3] || src, data = JSON.parse(fs.readFileSync(src)), H = Float32Array.from(await decodeHeights(data.h), v => v / 65535 * H_RANGE + H_MIN), W = createWorld(H, data), NN = N * N, at = i => i * CELL - HALF, T0 = Date.now();
const say = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a);

// three box blurs are close to a true soft blur
const tmp = new Float32Array(NN);
function blur(A, r) { const w = 2 * r + 1; for (let n = 0; n < 3; n++) {
  for (let j = 0; j < N; j++) { const o = j * N; let s = A[o] * (r + 1); for (let i = 0; i < r; i++) s += A[o + i]; for (let i = 0; i < N; i++) { s += A[o + Math.min(N - 1, i + r)] - (i ? A[o + Math.max(0, i - r - 1)] : A[o]); tmp[o + i] = s / w; } }
  const S = new Float64Array(N); for (let i = 0; i < N; i++) S[i] = tmp[i] * (r + 1); for (let j = 0; j < r; j++) for (let i = 0; i < N; i++) S[i] += tmp[j * N + i];
  for (let j = 0; j < N; j++) { const a = Math.min(N - 1, j + r) * N, b = (j ? Math.max(0, j - r - 1) : 0) * N, o = j * N; for (let i = 0; i < N; i++) { S[i] += tmp[a + i] - tmp[b + i]; A[o + i] = S[i] / w; } } } return A; }

// ---- where: M is how freely a point may change, 0 to 1 ----
// The middle of the map was carved when it was the whole map, so all of its land is held too.
const mid = JSON.parse(fs.readFileSync(new URL('./midland.json', import.meta.url))), V0 = await decodeHeights(mid.h, 2560), off = (N - 2560) / 2, done = (i, j) => i >= off && j >= off && i < N - off && j < N - off && V0[(j - off) * 2560 + i - off] / 65535 * H_RANGE + H_MIN > 2;
const M = new Float32Array(NN), hard = new Float32Array(NN), w = new Float32Array(NR), slope = new Float32Array(NN);
for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; if (H[q] > 0) slope[q] = Math.min(1.5, Math.hypot(H[q + 1] - H[q - 1], H[q + N] - H[q - N]) / (2 * CELL)); } blur(slope, 8);
const HOLD = [...REGIONS.map((r, k) => [r.x, r.z, k === AETHER ? 2500 : r.city.R * 1.5, k === AETHER ? 3000 : r.city.R * 3]), ...data.villages.map(v => [v.x, v.z, 120, 330]), ...data.towns.map(v => [v.x, v.z, 190, 420]), ...CAVES.map(c => [c.x + c.ux * 14, c.z + c.uz * 14, 70, 230]), ...(await marks())];
// landmarks stand on ground of their own
async function marks() { const { buildSettlements } = await import('../cities.js'); return buildSettlements(W).settlements.filter(s => s.type === 'landmark' || s.type === 'bridge').map(s => [s.x, s.z, Math.min(s.R || 60, 400) + 40, Math.min(s.R || 60, 400) + 300]); }
const D8 = [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1], L8 = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2].map(v => v * CELL);
// metres to the nearest road or river edge
const far = new Float32Array(NN).fill(1e6); { const put = (pts, wide) => { for (let k = 0; k + 1 < pts.length; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 12) || 1; for (let t = 0; t <= n; t++) { const i = Math.round((lerp(ax, bx, t / n) + HALF) / CELL), j = Math.round((lerp(az, bz, t / n) + HALF) / CELL); if (i >= 0 && j >= 0 && i < N && j < N) far[j * N + i] = Math.min(far[j * N + i], -(wide ? (pts[k][3] || 15) : 0)); } } };
  data.roads.forEach(r => put(r)); data.rivers.forEach(r => put(r.pts, 1)); data.bridges.forEach(b => put(b.pts)); const a = CELL, b = CELL * 1.4142;
  for (let j = 1; j < N; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; far[q] = Math.min(far[q], far[q - 1] + a, far[q - N] + a, far[q - N - 1] + b, far[q - N + 1] + b); }
  for (let j = N - 2; j >= 0; j--) for (let i = N - 2; i > 0; i--) { const q = j * N + i; far[q] = Math.min(far[q], far[q + 1] + a, far[q + N] + a, far[q + N + 1] + b, far[q + N - 1] + b); } }
let cells = 0; for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const q = j * N + i; if (H[q] < 2 || slope[q] < .1 || done(i, j)) continue; const x = at(i), z = at(j);
  let m = smooth(.13, .3, slope[q]) * smooth(50, 170, far[q]) * smooth(2, 14, H[q]); if (m < .01) continue; weights(x, z, w); m *= 1 - clamp(w[BONES] + w[PETAL] + w[STEPS] + w[SOUND] + w[ATOLL] + w[HOLLOW] + w[TULIP] + w[STAR] + w[RED] + w[KARST] + w[SUN] + w[MIRE] + w[CORAL] * .8 + w[SALT] * .5 + w[SAVANNA] * smooth(4200, 6200, Math.hypot(x - PEAK.x, z - PEAK.z)), 0, 1);
  if (m < .01) continue; for (const [a, b, r, R] of HOLD) { const dx = x - a, dz = z - b; if (dx < R && dx > -R && dz < R && dz > -R) m *= smooth(r, R, Math.hypot(dx, dz)); }
  // rivers of lava and the cone they run down keep their crater
  m *= smooth(700, 1100, Math.hypot(x - VOLCANO.x, z - VOLCANO.z)); if (m < .01) continue; M[q] = m; cells++;
  // steepest slope the rock can hold: soft scree to sheer walls, in broad patches and tilted beds
  const n = noise(x / 900 + 7, z / 900) + .6 * noise(x / 260, z / 260 + 3); hard[q] = .72 + .5 * smooth(-.35, .75, n) + w[FJORD] * .85 * smooth(-.3, .3, n) + w[FROST] * .22 + w[GLACIER] * .15 + w[ALPINE] * .35 + w[PRISM] * .5 * smooth(-.1, .5, n) - w[EMBER] * .1; }
say('cells', cells, 'of', NN);

// ---- how: lift, route the rain, wear down, slide ----
const O = H.slice(), low0 = blur(H.slice(), 11), lower = blur(H.slice(), 42), A = new Float32Array(NN), rec = new Int32Array(NN), order = new Int32Array(NN), seen = new Uint8Array(NN), R = rng(41), dl = new Float32Array(NN), fill = new Float32Array(NN);
const heapK = new Float32Array(cells * 2 + 9e5), heapV = new Int32Array(cells * 2 + 9e5); let hn = 0;
// a little more drama than before: crests higher, the ground between them lower
for (let q = 0; q < NN; q++) if (M[q]) low0[q] += (low0[q] - lower[q]) * (low0[q] > lower[q] ? .5 + .35 * smooth(0, 500, low0[q] - lower[q]) : .12);
const push = (k, v) => { let i = hn++; while (i) { const p = i - 1 >> 1; if (heapK[p] <= k) break; heapK[i] = heapK[p]; heapV[i] = heapV[p]; i = p; } heapK[i] = k; heapV[i] = v; };
const pop = () => { const r = heapV[0], k = heapK[--hn], v = heapV[hn]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && heapK[c + 1] < heapK[c]) c++; if (k <= heapK[c]) break; heapK[i] = heapK[c]; heapV[i] = heapV[c]; i = c; } heapK[i] = k; heapV[i] = v; return r; };
const wear = new Float32Array(NN), rough = new Float32Array(NN); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i; if (!M[q]) continue; wear[q] = .7 + .9 * smooth(-.4, .5, noise(i / 9, j / 9 + 5)); rough[q] = R(); }
// start from the broad shape with a little grain, so no old bump survives to be polished
{ const s = blur(H.slice(), 5); for (let q = 0; q < NN; q++) if (M[q]) H[q] = lerp(O[q], s[q] + (noise((q % N) / 5, (q / N | 0) / 5) * 14 + (rough[q] - .5) * 6), M[q]); }
// beds of hard and soft rock, tilted and folded: hard ones stand as walls, soft ones lie back as ledges
const fold = new Float32Array(NN); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i; if (M[q]) fold[q] = 260 * noise(i / 130 + 3, j / 130) + 50 * noise(i / 24, j / 24 + 8); }
const bed = (q, h) => { const v = (h + fold[q]) / 118, t = v - Math.floor(v), k = Math.sin(Math.floor(v) * 12.9) * .5 + .5; return t < .45 ? 1.25 + .95 * k : .78; };
const TURNS = +process.env.TURNS || 44, K = .011, EXP = .47; let low;
for (let t = 0; t < TURNS; t++) {
  if (t % 2 === 0) { low = blur(H.slice(), 11); }
  // not in the last turns: hollows beside held ground then silt up instead of ending as a moat
  if (t < TURNS - 6) for (let q = 0; q < NN; q++) if (M[q]) H[q] = Math.max(1, H[q] + clamp((low0[q] - low[q]) * .3, -25 * smooth(90, 500, far[q]), 34));
  // flood inward from held ground; the order cells are reached in is the order water leaves them
  seen.fill(0); hn = 0; let n = 0; for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; if (M[q]) continue; let e = 0; for (const d of D8) if (M[q + d]) { e = 1; break; } seen[q] = 1; if (e) { fill[q] = H[q]; rec[q] = -1; push(H[q], q); } }
  while (hn) { const q = pop(); if (M[q]) { order[n++] = q; let best = 0, b = rec[q]; for (let e = 0; e < 8; e++) { const p = q + D8[e]; if (seen[p] === 2 && fill[p] < fill[q]) { const s = (fill[q] - fill[p]) / L8[e] * (.62 + .76 * R()); if (s > best) { best = s; b = p; dl[q] = L8[e]; } } } if (!best) dl[q] = CELL; rec[q] = b; } seen[q] = 2; for (const d of D8) { const p = q + d; if (seen[p]) continue; seen[p] = 1; rec[p] = q; fill[p] = Math.max(H[p], fill[q] + .02); push(fill[p], p); } }
  for (let k = 0; k < n; k++) A[order[k]] = 1; for (let k = n - 1; k >= 0; k--) { const q = order[k]; if (M[rec[q]]) A[rec[q]] += A[q]; }
  for (let k = 0; k < n; k++) { const q = order[k], r = rec[q], f = K * wear[q] * Math.pow(A[q] * CELL * CELL, EXP) * 9 / dl[q] * CELL / 25; let h = (fill[q] + f * H[r]) / (1 + f); const lim = H[r] + dl[q] * hard[q] * (.72 + .56 * rough[q]) * bed(q, h); if (h > lim) h = lerp(lim, h, t < TURNS - 3 ? .35 : .08); H[q] = lerp(O[q], h, M[q] < 1 ? smooth(0, .8, M[q]) : 1); }
  // a touch of creep rounds the slopes between the streams, less on the crests
  if (t % 3 === 2 && t < TURNS - 2) for (let k = 0; k < n; k++) { const q = order[k]; H[q] += M[q] * .1 * ((H[q + 1] + H[q - 1] + H[q + N] + H[q - N]) / 4 - H[q]); }
  if (t % 11 === 0) say('turn', t, 'cells', n);
}
// raise the ranges above the valleys they drain to; tall[] is how much, base the level of the held ground below each point
{ const base = O.slice(), tall = new Float32Array(NN); for (let k = 0; k < cells; k++) { const q = order[k]; base[q] = base[rec[q]]; } const low1 = blur(base, 9);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i; if (!M[q]) continue; const x = at(i), z = at(j); weights(x, z, w); tall[q] = .1 + .28 * w[FROST] + .3 * w[FJORD] + .1 * w[GLACIER] + .15 * w[PRISM] + .05 * w[AMBER] + .1 * w[EMBER] + .3 * w[SAVANNA]; const u = H[q] - low1[q]; if (u > 0) H[q] += u * tall[q] * smooth(0, 1, M[q]) * smooth(0, 260, u) * smooth(60, 420, far[q]); } }
// bend everything a little, so no ridge or gully keeps to the lines of the grid
{ const S = H.slice(), g = (x, z) => { const i = clamp(x | 0, 0, N - 2), j = clamp(z | 0, 0, N - 2), u = x - i, v = z - j, q = j * N + i; return lerp(lerp(S[q], S[q + 1], u), lerp(S[q + N], S[q + N + 1], u), v); };
  for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const q = j * N + i; if (!M[q]) continue; const m = M[q] * smooth(60, 260, far[q]), a = 3.1 * noise(i / 19, j / 19 + 40) + 1.3 * noise(i / 7, j / 7 + 11), b = 3.1 * noise(i / 19 + 70, j / 19) + 1.3 * noise(i / 7 + 23, j / 7); H[q] = g(i + a * m, j + b * m); } }
// take the points off needles: no single spot stands far above everything round it
for (let n = 0; n < 6; n++) { const S = H.slice(); for (let j = 3; j < N - 3; j++) for (let i = 3; i < N - 3; i++) { const q = j * N + i; if (M[q] < .3) continue; let hi = -1e9, sum = 0; for (let e = 0; e < 8; e++) { const v = S[q + D8[e]]; sum += v; if (v > hi) hi = v; } const lim = Math.min(hi + 5, sum / 8 + 15); if (S[q] > lim) H[q] = lerp(S[q], lim, .8 * M[q]); } }
let top = 0, lift = 0, moved = 0; for (let q = 0; q < NN; q++) { H[q] = clamp(H[q], H_MIN, H_MIN + H_RANGE); if (O[q] > 1 && H[q] < 1) H[q] = 1; top = Math.max(top, H[q]); if (M[q]) { lift += H[q] - O[q]; moved++; } }
say({ top, meanChange: lift / moved });

const V = new Uint16Array(NN), B = Buffer.alloc(NN * 2); let raw = O; for (let q = 0; q < NN; q++) { V[q] = clamp(Math.round((H[q] - H_MIN) / H_RANGE * 65535), 0, 65535); const m = (V[q] - guess(V, q)) << 16 >> 16, d = m < 0 ? -m * 2 - 1 : m * 2; B[q] = d >> 8; B[NN + q] = d & 255; }
data.peak = Math.round(top); data.h = zlib.deflateSync(B, { level: 9 }).toString('base64'); fs.writeFileSync(out, JSON.stringify(data)); say('written', (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
