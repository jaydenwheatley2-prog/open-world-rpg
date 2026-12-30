// The shape of the world: regions, noise, and the height function that everything stands on.
// Shared by the page, its workers and tools/bake.js. Units are metres; +x is east, +z is south.
export const N = 1280, CELL = 25, SIZE = N * CELL, HALF = SIZE / 2;
export const H_MIN = -200, H_RANGE = 2700;

export const REGIONS = [
  { id: 'greenmarch', name: 'The Greenmarch', x: -1800, z: 1200, a: [104, 138, 58], b: [142, 158, 74], rock: [128, 124, 114], fog: [0.72, 0.82, 0.92], dens: 1, city: { name: 'Aldermoor', id: 'aldermoor', R: 430, min: 40, note: 'Walled capital, blue spires and wheat fields' } },
  { id: 'frostspire', name: 'Frostspire Range', x: -500, z: -9400, a: [226, 234, 242], b: [198, 212, 226], rock: [92, 98, 110], fog: [0.80, 0.87, 0.95], dens: 1.3, city: { name: 'Hvitgard', id: 'hvitgard', R: 330, min: 380, note: 'Timber halls in a high snow valley' } },
  { id: 'amberfall', name: 'Amberfall Highlands', x: -8000, z: -6000, a: [158, 122, 52], b: [176, 92, 44], rock: [120, 108, 98], fog: [0.92, 0.82, 0.74], dens: 1.1, city: { name: 'Hanamori', id: 'hanamori', R: 340, min: 220, note: 'Pagodas under red maples' } },
  { id: 'emberlands', name: 'The Emberlands', x: 8600, z: -7400, a: [92, 80, 76], b: [116, 92, 80], rock: [82, 74, 76], fog: [0.74, 0.52, 0.45], dens: 1.6, city: { name: 'Cindergate', id: 'cindergate', R: 340, min: 150, note: 'Basalt forge-city below the volcano' } },
  { id: 'elderwood', name: 'Elderwood', x: -9600, z: 1000, a: [52, 92, 44], b: [74, 108, 48], rock: [96, 104, 88], fog: [0.62, 0.78, 0.68], dens: 1.5, city: { name: 'Sylvanreach', id: 'sylvanreach', R: 300, min: 70, note: 'Tree-top city strung with bridges' } },
  { id: 'aether', name: 'Aether Basin', x: 3300, z: -3000, a: [92, 140, 104], b: [128, 160, 142], rock: [142, 138, 156], fog: [0.78, 0.80, 0.96], dens: 0.9, city: { name: 'Aetherholm', id: 'aetherholm', R: 330, min: 0, note: 'Marble city on floating islands' } },
  { id: 'redrock', name: 'Redrock Canyons', x: 9800, z: 200, a: [184, 104, 62], b: [206, 132, 80], rock: [164, 80, 48], fog: [0.92, 0.78, 0.66], dens: 1, city: { name: 'Khar Dun', id: 'khar-dun', R: 300, min: 120, note: 'Adobe terraces stacked on rock towers' } },
  { id: 'sunscar', name: 'Sunscar Desert', x: 6200, z: 6900, a: [222, 184, 116], b: [234, 202, 140], rock: [178, 134, 88], fog: [0.96, 0.87, 0.70], dens: 1.2, city: { name: 'Qasr Zahir', id: 'qasr-zahir', R: 380, min: 30, note: 'Golden domes around an oasis' } },
  { id: 'mirefen', name: 'The Mirefen', x: -5800, z: 6900, a: [78, 88, 50], b: [98, 96, 58], rock: [84, 84, 72], fog: [0.62, 0.70, 0.60], dens: 3.4, city: { name: 'Stiltmere', id: 'stiltmere', R: 290, min: -1.6, note: 'Lantern-lit houses on stilts' } },
  { id: 'coral', name: 'Coral Isles', x: 500, z: 12300, a: [112, 158, 70], b: [92, 146, 66], rock: [150, 142, 126], fog: [0.66, 0.86, 0.95], dens: 0.8, city: { name: 'Port Coralis', id: 'port-coralis', R: 330, min: 9, note: 'Painted harbour town and lighthouse' } },
];
export const [GREEN, FROST, AMBER, EMBER, ELDER, AETHER, RED, SUN, MIRE, CORAL] = REGIONS.map((_, i) => i);
export const VOLCANO = { x: 10400, z: -8900 }, LAKE = { x: 3300, z: -3000, r: 1900, level: 150 }, OASIS = { x: 6200 + 120, z: 6900 + 120, r: 62 };

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const P = new Uint8Array(512);
{ const r = rng(77), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const GX = [1, -1, 1, -1, 1.4, -1.4, 0, 0], GZ = [1, 1, -1, -1, 0, 0, 1.4, -1.4];
// Gradient noise, about -1..1
export function noise(x, z) {
  const X = Math.floor(x), Z = Math.floor(z), fx = x - X, fz = z - Z, i = X & 255, j = Z & 255;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = P[P[i] + j] & 7, b = P[P[i + 1] + j] & 7, c = P[P[i] + j + 1] & 7, d = P[P[i + 1] + j + 1] & 7;
  const n0 = GX[a] * fx + GZ[a] * fz, n1 = GX[b] * (fx - 1) + GZ[b] * fz, n2 = GX[c] * fx + GZ[c] * (fz - 1), n3 = GX[d] * (fx - 1) + GZ[d] * (fz - 1);
  const m = n0 + (n1 - n0) * u; return m + (n2 + (n3 - n2) * u - m) * v;
}
export function fbm(x, z, o = 4) { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, z); a *= 0.5; const t = x * 1.6 - z * 1.2 + 17.3; z = x * 1.2 + z * 1.6 + 9.1; x = t; } return s; }
export function ridged(x, z, o = 5) { let s = 0, a = 0.5, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x, z)) * 1.25; n = Math.max(n, 0); n *= n * w; w = clamp(n * 1.6, 0, 1); s += a * n; a *= 0.5; const t = x * 1.6 - z * 1.2 + 31.7; z = x * 1.2 + z * 1.6 + 5.3; x = t; } return s; }

// How much each region claims a point; borders wander and blend over a few hundred metres.
export function weights(x, z, out) {
  const wx = x + 1500 * fbm(x / 3800 + 3.1, z / 3800, 3), wz = z + 1500 * fbm(x / 3800 - 8.4, z / 3800 + 5.5, 3);
  let m = Infinity; for (let i = 0; i < 10; i++) { const r = REGIONS[i], dx = (wx - r.x) / 1000, dz = (wz - r.z) / 1000; const d = dx * dx + dz * dz; out[i] = d; if (d < m) m = d; }
  let s = 0; for (let i = 0; i < 10; i++) { const e = out[i] - m; s += out[i] = e > 40 ? 0 : Math.exp(-e / 4.5); }
  let k = 0; for (let i = 0; i < 10; i++) { out[i] /= s; if (out[i] > out[k]) k = i; } return k;
}

// data = {h: base64 heights, rivers, roads, villages, bridges}
export function createWorld(H, data) {
  const W = { H, ...data };
  // Offsets to the nearest road and river, stored as vectors so they stay exact between cells.
  const F = W.F = new Uint8Array(N * N * 4).fill(255), best = [new Float32Array(N * N).fill(1e9), new Float32Array(N * N).fill(1e9)];
  const RW = W.RW = new Uint8Array(N * N);
  const raster = (pts, ch) => { for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], M = 125, dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx) - M + HALF) / CELL)), i1 = Math.min(N - 1, Math.floor((Math.max(ax, bx) + M + HALF) / CELL));
    const j0 = Math.max(0, Math.ceil((Math.min(az, bz) - M + HALF) / CELL)), j1 = Math.min(N - 1, Math.floor((Math.max(az, bz) + M + HALF) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * CELL - HALF, z = j * CELL - HALF, t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1), ox = ax + dx * t - x, oz = az + dz * t - z, d = ox * ox + oz * oz, q = j * N + i;
      if (d < best[ch][q] && Math.abs(ox) < 126 && Math.abs(oz) < 126) { best[ch][q] = d; F[q * 4 + ch * 2] = ox + 128; F[q * 4 + ch * 2 + 1] = oz + 128; if (ch) RW[q] = pts[k][3] || 15; }
    } } };
  W.roads.forEach(r => raster(r, 0)); W.rivers.forEach(r => raster(r.pts, 1));
  const h0 = (i, j) => i < 0 || j < 0 || i >= N || j >= N ? -120 : H[j * N + i];
  const S = new Float32Array(N * N);
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; S[q] = Math.hypot(H[q + 1] - H[q - 1], H[q + N] - H[q - N]) / (2 * CELL); }
  const cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  W.macro = (x, z) => { const u = (x + HALF) / CELL, v = (z + HALF) / CELL, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
    if (i < -1 || j < -1 || i > N || j > N) return -120;
    const r = k => cr(h0(i - 1, k), h0(i, k), h0(i + 1, k), h0(i + 2, k), f); return cr(r(j - 1), r(j), r(j + 1), r(j + 2), g); };
  const bil = (A, x, z) => { const u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, q = j * N + i; return lerp(lerp(A[q], A[q + 1], f), lerp(A[q + N], A[q + N + 1], f), g); };
  W.slope = (x, z) => bil(S, x, z);
  const dist = (x, z, c) => { const u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, q = (j * N + i) * 4 + c, r = N * 4;
    const X = lerp(lerp(F[q], F[q + 4], f), lerp(F[q + r], F[q + r + 4], f), g) - 128, Z = lerp(lerp(F[q + 1], F[q + 5], f), lerp(F[q + r + 1], F[q + r + 5], f), g) - 128; return Math.hypot(X, Z); };
  W.road = (x, z) => dist(x, z, 0); W.river = (x, z) => dist(x, z, 2);
  // 0 inside a settlement, 1 in the wild
  const spots = [...REGIONS.map(r => ({ x: r.x, z: r.z, R: r.city.R })), ...W.villages.map(v => ({ x: v.x, z: v.z, R: 75 }))];
  W.wild = (x, z) => { let m = 1; for (const s of spots) { const dx = x - s.x, dz = z - s.z, R = s.R * 1.6; if (dx < R && dx > -R && dz < R && dz > -R) m = Math.min(m, smooth(s.R, R, Math.hypot(dx, dz))); } return m; };
  W.detail = (x, z, w) => {
    const calm = Math.min(smooth(7, 40, W.road(x, z)), smooth(20, 70, W.river(x, z)), W.wild(x, z)); if (calm <= 0) return 0;
    const s = W.slope(x, z), rough = smooth(0.28, 1.0, s);
    let d = fbm(x / 85, z / 85, 5) * (1.6 + 26 * rough);
    d += (ridged(x / 38, z / 38, 3) - 0.3) * 9 * rough;
    if (w[SUN] > 0.02) { const q = x * 0.8 + z * 0.6 + 60 * noise(x / 260, z / 260), t = q / 95 - Math.floor(q / 95); d += w[SUN] * (t < 0.72 ? t / 0.72 : (1 - t) / 0.28) * 7 * smooth(-0.3, 0.4, noise(x / 420, z / 420)); }
    if (w[MIRE] > 0.02) d *= 1 - 0.6 * w[MIRE];
    if (w[EMBER] > 0.02) d += w[EMBER] * Math.abs(noise(x / 30, z / 30)) * 4;
    return d * calm; };
  const tw = new Float32Array(10);
  W.height = (x, z, w) => { if (!w) { w = tw; weights(x, z, w); } return W.macro(x, z) + W.detail(x, z, w); };
  return W;
}
export function decodeHeights(b64) { const s = atob(b64), n = s.length / 2, H = new Float32Array(n); for (let i = 0; i < n; i++) H[i] = (s.charCodeAt(i) * 256 + s.charCodeAt(n + i)) / 65535 * H_RANGE + H_MIN; return H; }
