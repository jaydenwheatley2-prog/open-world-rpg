// Turns the height function into meshes and plant positions. Runs in workers (worker.js), or on the page if they fail.
import { REGIONS, GREEN, FROST, AMBER, EMBER, ELDER, AETHER, RED, SUN, MIRE, CORAL, LAKE, OASIS, VOLCANO, clamp, lerp, smooth, rng, noise, fbm, weights } from './world.js';
export const Q = 48, TILE = 320, GRASS = 32;
export const SPECIES = ['conifer', 'oak', 'palm', 'cactus', 'dead', 'giant', 'rock', 'crystal', 'bush'];
const w = new Float32Array(10), E = Q + 3, hs = new Float32Array(E * E), c3 = [0, 0, 0];

let VL = [];
// Ground colour (sRGB) and what kind of ground it is
function ground(x, z, h, sl, out, aux) {
  const n = clamp(.5 + fbm(x / 420, z / 420, 3) * 1.3, 0, 1); let r = 0, g = 0, b = 0, kr = 0, kg = 0, kb = 0;
  for (let i = 0; i < 10; i++) { const v = w[i]; if (v < .004) continue; const R = REGIONS[i]; r += v * lerp(R.a[0], R.b[0], n); g += v * lerp(R.a[1], R.b[1], n); b += v * lerp(R.a[2], R.b[2], n); kr += v * R.rock[0]; kg += v * R.rock[1]; kb += v * R.rock[2]; }
  const mix = (R, G, B, t) => { r = lerp(r, R, t); g = lerp(g, G, t); b = lerp(b, B, t); };
  if (w[FROST] > .02) mix(108, 120, 84, w[FROST] * smooth(430, 180, h + 90 * n) * .8);
  const cold = 1 - Math.max(w[EMBER], w[RED], w[SUN]); const snow = clamp(w[FROST] * 1.2 * smooth(250, 420, h + 60 * n) + cold * smooth(760, 980, h + 160 * n), 0, 1);
  mix(236, 241, 248, snow * .85);
  mix(kr, kg, kb, smooth(.55, .95, sl + (n - .5) * .25) * (1 - .25 * snow));
  const dry = smooth(9, 2.5, h) * (1 - w[MIRE]) * (1 - w[EMBER]); mix(226, 206, 156, dry * (.55 + .45 * w[CORAL]));
  if (w[EMBER] > .02) mix(58, 50, 46, w[EMBER] * smooth(6, 1, h));
  if (h < 0) mix(120, 128, 104, smooth(0, -8, h)), mix(40, 66, 84, smooth(-5, -60, h));
  const dl = Math.hypot(x - LAKE.x, z - LAKE.z); if (dl < 2300 && h < LAKE.level + 3) mix(150, 148, 130, .7);
  if (w[SUN] > .3) { const d = Math.hypot(x - OASIS.x, z - OASIS.z); mix(110, 142, 62, smooth(OASIS.r * 2, OASIS.r * 1.1, d)); }
  let town = 0; const PV = [[158, 146, 122], [206, 208, 212], [168, 150, 122], [70, 62, 60], [92, 84, 52], [0, 0, 0], [196, 134, 90], [226, 194, 138], [80, 80, 56], [204, 188, 150]];
  for (let i = 0; i < 10; i++) { const R = REGIONS[i], dx = x - R.x, dz = z - R.z, Z = R.city.R; if (i === AETHER || i === MIRE || Math.abs(dx) > Z * 1.2 || Math.abs(dz) > Z * 1.2) continue; town = smooth(Z * 1.12, Z * .86, Math.hypot(dx, dz) + 60 * noise(x / 90, z / 90)); mix(...PV[i], town * (i === ELDER ? .4 : .5 + .4 * smooth(.25, -.1, noise(x / 38, z / 38)))); }
  for (const v of VL) { const d = Math.hypot(x - v.x, z - v.z); if (d < 95) mix(...(v.k === AETHER ? PV[0] : PV[v.k]), .6 * smooth(90, 45, d + 26 * noise(x / 24, z / 24))); }
  out[0] = r; out[1] = g; out[2] = b; out[3] = w[RED] * 255;
  aux[0] = 255 * clamp(w[GREEN] * 1.3 - .25, 0, 1) * smooth(.22, .1, sl) * smooth(-.12, .02, noise(x / 1500 + 4, z / 1500)) * smooth(8, 16, h) * (1 - town);
  aux[1] = 255 * w[EMBER] * smooth(3, 8, h) * smooth(6500, 1200, Math.hypot(x - VOLCANO.x, z - VOLCANO.z)); aux[2] = 255 * w[SUN] * smooth(.5, .2, sl); aux[3] = 255 * snow;
}
export function chunk(W, x0, z0, size) { VL = W.villages;
  const s = size / Q, V = (Q + 1) * (Q + 1), S = 4 * Q, pos = new Float32Array((V + S) * 3), nor = new Int8Array((V + S) * 4), col = new Uint8Array((V + S) * 4), aux = new Uint8Array((V + S) * 4);
  for (let j = 0; j < E; j++) for (let i = 0; i < E; i++) hs[j * E + i] = W.height(x0 + (i - 1) * s, z0 + (j - 1) * s);
  let lo = 1e9, hi = -1e9; const o = [0, 0, 0, 0], a = [0, 0, 0, 0];
  for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) {
    const v = j * (Q + 1) + i, q = (j + 1) * E + i + 1, h = hs[q], x = x0 + i * s, z = z0 + j * s; let nx = (hs[q - 1] - hs[q + 1]) / (2 * s), nz = (hs[q - E] - hs[q + E]) / (2 * s); const sl = Math.hypot(nx, nz), l = Math.sqrt(1 + sl * sl);
    pos[v * 3] = i * s; pos[v * 3 + 1] = h; pos[v * 3 + 2] = j * s; nor[v * 4] = nx / l * 127; nor[v * 4 + 1] = 127 / l; nor[v * 4 + 2] = nz / l * 127; if (h < lo) lo = h; if (h > hi) hi = h;
    weights(x, z, w); ground(x, z, h, s > 60 ? W.slope(x, z) : sl, o, a); for (let k = 0; k < 4; k++) { col[v * 4 + k] = clamp(o[k], 0, 255); aux[v * 4 + k] = clamp(a[k], 0, 255); }
  }
  const drop = s * 2.5 + 4; let k = V; const skirt = v => { for (let c = 0; c < 3; c++) pos[k * 3 + c] = pos[v * 3 + c]; pos[k * 3 + 1] -= drop; for (let c = 0; c < 4; c++) { nor[k * 4 + c] = nor[v * 4 + c]; col[k * 4 + c] = col[v * 4 + c]; aux[k * 4 + c] = aux[v * 4 + c]; } k++; };
  ring().forEach(skirt); return { pos, nor, col, aux, lo: lo - drop, hi };
}
const ring = () => { const r = [], n = Q + 1; for (let i = 0; i < Q; i++) r.push(i); for (let i = 0; i < Q; i++) r.push(i * n + Q); for (let i = Q; i > 0; i--) r.push(Q * n + i); for (let i = Q; i > 0; i--) r.push(i * n); return r; };
export function chunkIndex() { const a = [], n = Q + 1; for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const v = j * n + i; (i + j) % 2 ? a.push(v, v + n, v + 1, v + 1, v + n, v + n + 1) : a.push(v, v + n, v + n + 1, v, v + n + 1, v + 1); } const r = ring(), V = n * n; r.forEach((v, i) => { const k = (i + 1) % r.length; a.push(v, r[k], V + i, r[k], V + k, V + i); }); return new Uint16Array(a); }

const put = (L, sp, x, y, z, s, sy, a, r, g, b) => { const c = Math.cos(a) * s, n = Math.sin(a) * s; (L[sp] ||= { m: [], c: [] }).m.push(c, 0, -n, 0, 0, sy, 0, 0, n, 0, c, 0, x, y, z, 1); L[sp].c.push(r ** 1.9, g ** 1.9, b ** 1.9); }; // tints are written as seen on screen
export function plants(W, tx, tz) {
  const x0 = tx * TILE, z0 = tz * TILE, r = rng(tx * 7919 + tz * 104729 + 5), L = {}, st = 8.4; let lo = 1e9, hi = -1e9;
  if (W.macro(x0 + 160, z0 + 160) < -40) return { L: {}, lo: 0, hi: 0 };
  for (let j = 0; j < 38; j++) for (let i = 0; i < 38; i++) {
    const x = x0 + (i + r()) * st, z = z0 + (j + r()) * st, a = r(), b = r(), c = r(), rot = r() * 6.28; if (a > .62) continue;
    weights(x, z, w); let sq = 0, k = 0; for (let i = 0; i < 10; i++) sq += w[i] * w[i]; let p = b * sq; while (k < 9 && (p -= w[k] * w[k]) > 0) k++;
    const cl = noise(x / 330 + 9, z / 330), big = noise(x / 1300, z / 1300 + 4); let sp = null, d = 0, s = .75 + c * .6, t = [1, 1, 1]; const q = (c * 997) % 1, v = .8 + q * .4;
    if (k === GREEN) { d = cl + big * .8 > .22 ? .5 : .018; sp = q < .8 ? 'oak' : 'bush'; t = [.36 * v, .52 * v, .2]; }
    else if (k === FROST) { d = cl > -.1 ? .42 : .06; sp = q < .94 ? 'conifer' : 'rock'; t = q < .94 ? [.5 * v, .64 * v, .62 * v] : [.6, .63, .7]; }
    else if (k === AMBER) { d = cl > -.12 ? .4 : .07; sp = q < .8 ? 'oak' : q < .93 ? 'conifer' : 'rock'; t = sp === 'oak' ? [[.86, .26, .12], [.92, .48, .14], [.9, .66, .2], [.95, .62, .66]][q * 5 | 0] || [.8, .2, .14] : sp === 'conifer' ? [.24, .36, .2] : [.55, .52, .48]; }
    else if (k === EMBER) { d = .06; sp = q < .35 ? 'dead' : 'rock'; t = q < .35 ? [.16, .13, .12] : [.2, .18, .19]; s *= 1.1; }
    else if (k === ELDER) { d = .5; sp = q < .035 ? 'giant' : q < .5 ? 'oak' : q < .9 ? 'conifer' : 'bush'; t = [.3 * v, .54 * v, .22]; s *= 1.25; }
    else if (k === AETHER) { d = cl > .05 ? .26 : .03; sp = q < .82 ? 'oak' : q < .92 ? 'crystal' : 'rock'; t = sp === 'oak' ? [.5 * v, .74 * v, .66 * v] : sp === 'crystal' ? [.62, .6, 1] : [.62, .6, .68]; }
    else if (k === RED) { d = .045; sp = q < .3 ? 'cactus' : q < .5 ? 'dead' : 'rock'; t = sp === 'cactus' ? [.36, .5, .24] : sp === 'dead' ? [.42, .3, .2] : [.68, .36, .2]; }
    else if (k === SUN) { d = .012; sp = q < .45 ? 'cactus' : q < .6 ? 'palm' : 'rock'; t = sp === 'rock' ? [.78, .6, .38] : [.4, .54, .25]; const o = Math.hypot(x - OASIS.x, z - OASIS.z); if (W.river(x, z) < 75 || (o < OASIS.r * 1.7 && o > OASIS.r * 1.12)) { d = .55; sp = 'palm'; t = [.38, .58, .2]; } }
    else if (k === MIRE) { d = cl > -.05 ? .3 : .1; sp = q < .4 ? 'dead' : q < .62 ? 'oak' : 'bush'; t = sp === 'dead' ? [.32, .28, .2] : [.36 * v, .42 * v, .18]; }
    else { d = cl > -.2 ? .36 : .08; sp = q < .75 ? 'palm' : q < .93 ? 'bush' : 'rock'; t = sp === 'rock' ? [.66, .63, .55] : [.36 * v, .62 * v, .2]; }
    if (a > d) continue; const m = W.macro(x, z); if (m < .8 || (Math.hypot(x - LAKE.x, z - LAKE.z) < 2350 && m < LAKE.level + 2) || W.road(x, z) < 11 || W.river(x, z) < 36 && k !== MIRE || W.wild(x, z) < .35) continue;
    const sl = W.slope(x, z); if (sl > (sp === 'rock' || sp === 'crystal' ? 1.1 : .72) || (m > 1050 && sp !== 'rock') || (sp === 'giant' && sl > .4)) continue;
    const y = W.macro(x, z) + W.detail(x, z, w) - .25; if (y < .5 && k !== MIRE) continue; if (y < lo) lo = y; if (y > hi) hi = y;
    if (sp === 'rock') s = .5 + c * c * 3; if (sp === 'giant') s = .8 + c * .5;
    put(L, sp, x - x0, y, z - z0, s, s * (.85 + q * .35), rot, ...t);
  }
  for (const k in L) L[k] = { m: new Float32Array(L[k].m), c: new Float32Array(L[k].c) }; return { L, lo, hi };
}
const GR = [[.36, .52, .18, 1], [.62, .66, .56, .12], [.66, .52, .2, .8], [0, 0, 0, 0], [.2, .4, .15, .8], [.42, .66, .46, .9], [.7, .5, .26, .1], [.74, .66, .34, .05], [.4, .46, .2, .9], [.4, .64, .22, .8]];
export function grass(W, tx, tz) {
  const x0 = tx * GRASS, z0 = tz * GRASS, r = rng(tx * 3571 + tz * 88493 + 3), L = {}, st = 1.7; let lo = 1e9, hi = -1e9; if (W.macro(x0 + 16, z0 + 16) < -3) return { L, lo: 0, hi: 0 };
  for (let j = 0; j < 19; j++) for (let i = 0; i < 19; i++) { const x = x0 + (i + r()) * st, z = z0 + (j + r()) * st, a = r(), b = r(), c = r(), rot = r() * 6.28; weights(x, z, w); let p = b, k = 0; while (k < 9 && (p -= w[k]) > 0) k++; const g = GR[k]; if (a > g[3] || W.road(x, z) < 6.5 || W.river(x, z) < 26 || W.wild(x, z) < .12 || W.slope(x, z) > .7) continue;
    const y = W.macro(x, z) + W.detail(x, z, w); if (y < 1.5 || (Math.hypot(x - LAKE.x, z - LAKE.z) < 2350 && y < LAKE.level + 1)) continue; if (y < lo) lo = y; if (y > hi) hi = y; const s = .6 + c * .8, f = c > .93 && k !== FROST && k !== SUN, v = .8 + b * .4; f ? put(L, 'grass', x - x0, y - .05, z - z0, s * .8, s, rot, ...[[.95, .9, .7], [.9, .4, .4], [.6, .5, .95], [.98, .8, .2]][b * 4 | 0]) : put(L, 'grass', x - x0, y - .05, z - z0, s, s, rot, g[0] * v * 1.2, g[1] * v * 1.2, g[2] * v * 1.2); }
  for (const k in L) L[k] = { m: new Float32Array(L[k].m), c: new Float32Array(L[k].c) }; return { L, lo, hi };
}
export function run(W, m) { const r = m.t === 'chunk' ? chunk(W, m.x, m.z, m.s) : m.t === 'plants' ? plants(W, m.x, m.z) : grass(W, m.x, m.z); r.id = m.id; const T = m.t === 'chunk' ? [r.pos.buffer, r.nor.buffer, r.col.buffer, r.aux.buffer] : Object.values(r.L).flatMap(l => [l.m.buffer, l.c.buffer]); return [r, T]; }
