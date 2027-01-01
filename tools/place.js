// Sets the lands of the 64 km map (tools/midland.json) where they now stand. The old continent stays; each of the ten lands that lay
// in a ring round it moves in one piece, with its towns, rivers and roads. Used by bake-far.js and peaks.js.
import fs from 'node:fs';
import { N, CELL, HALF, H_MIN, H_RANGE, REGIONS, OLD, MID, PEAK, fbm, clamp, decodeHeights } from '../world.js';
import { bite } from './coast.js';
const n0 = 2560, NN = N * N, off = (N - n0) / 2;
/** Chamfer distance in metres from every cell where A is set; from[] (optional) is the nearest such cell. */
export function distance(A, n, from) { const D = new Float32Array(n * n).fill(1e6), a = CELL, b = CELL * 1.4142; for (let q = 0; q < n * n; q++) if (A[q]) { D[q] = 0; if (from) from[q] = q; }
  const t = (q, p, c) => { if (D[p] + c < D[q]) { D[q] = D[p] + c; if (from) from[q] = from[p]; } };
  for (let j = 1; j < n; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i; t(q, q - 1, a); t(q, q - n, a); t(q, q - n - 1, b); t(q, q - n + 1, b); }
  for (let j = n - 2; j >= 0; j--) for (let i = n - 2; i > 0; i--) { const q = j * n + i; t(q, q + 1, a); t(q, q + n, a); t(q, q + n + 1, b); t(q, q + n - 1, b); } return D; }
const WAS = REGIONS.slice(0, MID).map(r => r.was || [r.x, r.z]), shift = WAS.map((p, k) => [REGIONS[k].x - p[0], REGIONS[k].z - p[1]]);
// whose land a point of the 64 km map was: 0 for the old continent, else the number of the land
const owner = (x, z) => { const wx = x + 1500 * fbm(x / 3800 + 3.1, z / 3800, 3), wz = z + 1500 * fbm(x / 3800 - 8.4, z / 3800 + 5.5, 3); let m = 1e99, k = 0; for (let i = 0; i < MID; i++) { const d = (wx - WAS[i][0]) ** 2 + (wz - WAS[i][1]) ** 2; if (d < m) { m = d; k = i; } } return k < OLD ? 0 : k; };
const move = (p, k) => [p[0] + shift[k][0], p[1] + shift[k][1], ...p.slice(2)], at0 = i => (i - n0 / 2) * CELL;
export async function place() {
  const mid = JSON.parse(fs.readFileSync(new URL('./midland.json', import.meta.url))), V = await decodeHeights(mid.h, n0), h0 = q => V[q] / 65535 * H_RANGE + H_MIN, n2 = n0 * n0, own = new Uint8Array(n2), land = new Uint8Array(n2);
  for (let j = 0; j < n0; j++) for (let i = 0; i < n0; i++) { const q = j * n0 + i; if (h0(q) > 3) land[q] = 1; if (h0(q) > -100) own[q] = owner(at0(i), at0(j)); }
  const dry = distance(land, n0), open = distance(dry.map(d => d > 500 ? 1 : 0), n0);
  // H: height. keep: 1 older land, 2 water that belongs to it (fjords, creeks, lakes, a city's harbour). seam: older land cut off short here
  const H = new Float32Array(NN).fill(-124), keep = new Uint8Array(NN), seam = new Uint8Array(NN);
  for (let j = 1; j < n0 - 1; j++) for (let i = 1; i < n0 - 1; i++) { const q = j * n0 + i, h = h0(q); if (h <= -100) continue; const k = own[q], a = i + off + shift[k][0] / CELL, b = j + off + shift[k][1] / CELL; if (a < 2 || b < 2 || a > N - 3 || b > N - 3) continue; const Q = b * N + a, f = land[q] ? 1 : open[q] > 500 || k && Math.hypot(at0(i) - WAS[k][0], at0(j) - WAS[k][1]) < 1700 ? 2 : 0;
    if (keep[Q] === 1 && (f !== 1 || H[Q] > h)) continue; if (f || !keep[Q]) { H[Q] = Math.max(f ? -1e9 : H[Q], h); keep[Q] = f || keep[Q]; } if (f === 1 && h > 6) for (const d of [1, -1, n0, -n0]) if (own[q + d] !== k && h0(q + d) > -90) seam[Q] = 1; }
  // rivers, roads, villages and bridges go with the land they are on; a road that led to another land is cut back to its last stop
  const villages = mid.villages.map(v => { const k = owner(v.x, v.z), [x, z] = move([v.x, v.z], k); return { ...v, x, z }; }), rivers = mid.rivers.map(r => { const k = owner(...r.pts[r.pts.length >> 1]); return { lava: r.lava, pts: r.pts.map(p => move(p, k)) }; });
  const pieces = []; for (const r of mid.roads) { let run = [], k = -1, cut = false; const flush = end => { if (run.length > 1) pieces.push({ k, pts: run, a: cut, b: end }); }; for (const p of r) { const o = owner(...p); if (o !== k && run.length) { flush(true); run = []; cut = true; } k = o; run.push(move(p, k)); } flush(false); }
  const stop = [...REGIONS.slice(0, MID).map(r => [r.x, r.z, r.city.R + 60]), ...villages.map(v => [v.x, v.z, 130])], roads = [], worn = [];
  for (const P of pieces) { const ok = p => stop.some(s => Math.hypot(s[0] - p[0], s[1] - p[1]) < s[2]) || pieces.some(O => O !== P && O.k === P.k && O.pts.some(o => Math.abs(o[0] - p[0]) < 30 && Math.abs(o[1] - p[1]) < 30)); let a = 0, b = P.pts.length - 1; if (P.a) while (a < b && !ok(P.pts[a])) a++; if (P.b) while (b > a && !ok(P.pts[b])) b--; if (b - a > 2) roads.push(P.pts.slice(a, b + 1)); if (a) worn.push(P.pts.slice(0, a + 1)); if (b < P.pts.length - 1) worn.push(P.pts.slice(b)); }
  const bridges = []; for (const b of mid.bridges) { const a = b.pts[0], e = b.pts[b.pts.length - 1], m = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], k = owner(...m), pts = b.pts.map(p => move(p, k)), M = move(m, k); if (roads.some(r => r.some(p => Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) < 45) && r.some(p => Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) < 45))) bridges.push({ ...b, pts }); }
  // bays cut into the older land, well clear of anything that stands on it
  const held = new Uint8Array(NN), ring = (x, z, r) => { for (let j = Math.max(0, (z - r + HALF) / CELL | 0); j <= Math.min(N - 1, (z + r + HALF) / CELL); j++) for (let i = Math.max(0, (x - r + HALF) / CELL | 0); i <= Math.min(N - 1, (x + r + HALF) / CELL); i++) if (Math.hypot(i * CELL - HALF - x, j * CELL - HALF - z) < r) held[j * N + i] = 1; };
  REGIONS.slice(0, MID).forEach((r, k) => ring(r.x, r.z, k < OLD ? 7000 : 4300)); ring(PEAK.x, PEAK.z, 4000); villages.forEach(v => ring(v.x, v.z, 700)); roads.forEach(r => r.forEach((p, i) => i % 6 || ring(p[0], p[1], 350))); rivers.forEach(r => r.pts.forEach((p, i) => i % 4 || ring(p[0], p[1], 400)));
  let cutKm = 0; for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const q = j * N + i; if (!keep[q] || held[q]) continue; if (bite((i * CELL - HALF) / 1000, (j * CELL - HALF) / 1000) < 0) { keep[q] = 3; cutKm++; } }
  for (let q = N; q < NN - N; q++) if (keep[q] === 3) for (const d of [1, -1, N, -N]) if (keep[q + d] === 1) seam[q + d] = 1; for (let q = 0; q < NN; q++) if (keep[q] === 3) { keep[q] = 0; H[q] = -60; }
  for (let q = 0; q < NN; q++) if (keep[q] !== 1) seam[q] = 0;
  return { H, keep, seam, rivers, roads, worn, villages, bridges, bitten: cutKm * CELL * CELL / 1e6 };
}
