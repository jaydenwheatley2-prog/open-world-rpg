// Turns the height function into meshes and plant positions. Runs in workers (worker.js), or on the page if they fail.
import { REGIONS, NR, GREEN, FROST, AMBER, EMBER, ELDER, AETHER, RED, SUN, MIRE, CORAL, GLACIER, PRISM, SALT, SAVANNA, JUNGLE, LAVENDER, KARST, GLOAM, MOOR, FJORD, LAKE, OASIS, VOLCANO, clamp, lerp, smooth, rng, noise, fbm, weights } from './world.js';
export const Q = 48, TILE = 320, GRASS = 32;
const w = new Float32Array(NR), E = Q + 3, hs = new Float32Array(E * E), c3 = [0, 0, 0];

let VL = [];
// Ground colour (sRGB) and what kind of ground it is
function ground(x, z, h, sl, out, aux, ext) {
  const n = clamp(.5 + fbm(x / 420, z / 420, 3) * 1.3, 0, 1); let r = 0, g = 0, b = 0, kr = 0, kg = 0, kb = 0;
  for (let i = 0; i < NR; i++) { const v = w[i]; if (v < .004) continue; const R = REGIONS[i]; r += v * lerp(R.a[0], R.b[0], n); g += v * lerp(R.a[1], R.b[1], n); b += v * lerp(R.a[2], R.b[2], n); kr += v * R.rock[0]; kg += v * R.rock[1]; kb += v * R.rock[2]; }
  const mix = (R, G, B, t) => { r = lerp(r, R, t); g = lerp(g, G, t); b = lerp(b, B, t); };
  if (w[FROST] > .02) mix(108, 120, 84, w[FROST] * smooth(430, 180, h + 90 * n) * .8);
  const cold = 1 - Math.max(w[EMBER], w[RED], w[SUN], w[PRISM], w[SALT]), line = 760 + 700 * w[SAVANNA]; let snow = clamp(w[FROST] * 1.2 * smooth(250, 420, h + 60 * n) + cold * smooth(line, line + 220, h + 160 * n) + w[GLACIER] * 1.25 * smooth(4, 26, h + 12 * n) * smooth(1.1, .7, sl), 0, 1);
  if (w[LAVENDER] > .02) { const q = noise(x / 520 + 3, z / 520), t = w[LAVENDER] * smooth(.02, .16, q) * smooth(.34, .2, sl) * smooth(10, 24, h); mix(118, 84, 168, t * .92); }
  if (w[MOOR] > .02) mix(122, 62, 104, w[MOOR] * smooth(-.12, .25, noise(x / 380, z / 380 + 6)) * .85);
  if (w[GLOAM] > .02) mix(38, 104, 116, w[GLOAM] * smooth(.0, .3, noise(x / 260 + 2, z / 260)) * .85);
  if (w[PRISM] > .02) mix(74, 40, 112, w[PRISM] * smooth(.0, .3, noise(x / 700, z / 700 + 2)) * .7);
  if (w[SALT] > .02) { const c = Math.abs(noise(x / 150, z / 150)) + .5 * Math.abs(noise(x / 61 + 4, z / 61)); mix(202, 176, 172, w[SALT] * smooth(.1, .0, c) * .8 * smooth(.2, .05, sl)); mix(214, 156, 142, w[SALT] * smooth(60, 160, h) * .45); }
  mix(236, 241, 248, snow * .85);
  mix(kr, kg, kb, smooth(.55, .95, sl + (n - .5) * .25) * (1 - .25 * snow));
  const dry = smooth(9, 2.5, h) * (1 - w[MIRE]) * (1 - w[EMBER]) * (1 - w[PRISM]) * (1 - .9 * w[GLACIER]) * (1 - .6 * w[MOOR]) * (1 - .75 * w[FJORD]); mix(226, 206, 156, dry * (.55 + .45 * w[CORAL]));
  if (w[EMBER] > .02) mix(58, 50, 46, w[EMBER] * smooth(6, 1, h));
  if (h < 0) mix(120, 128, 104, smooth(0, -8, h)), mix(40, 66, 84, smooth(-5, -60, h));
  const dl = Math.hypot(x - LAKE.x, z - LAKE.z); if (dl < 2300 && h < LAKE.level + 3) mix(150, 148, 130, .7);
  if (w[SUN] > .3) { const d = Math.hypot(x - OASIS.x, z - OASIS.z); mix(110, 142, 62, smooth(OASIS.r * 2, OASIS.r * 1.1, d)); }
  let town = 0; const PV = [[158, 146, 122], [206, 208, 212], [168, 150, 122], [70, 62, 60], [92, 84, 52], [0, 0, 0], [196, 134, 90], [226, 194, 138], [80, 80, 56], [204, 188, 150], [196, 218, 232], [74, 66, 88], [232, 224, 212], [176, 128, 78], [150, 146, 112], [198, 174, 134], [150, 154, 132], [78, 74, 96], [96, 92, 92], [126, 116, 98]];
  for (let i = 0; i < NR; i++) { const R = REGIONS[i], dx = x - R.x, dz = z - R.z, Z = R.city.T * 1.14 || R.city.R; if (i === AETHER || i === MIRE || Math.abs(dx) > Z * 1.2 || Math.abs(dz) > Z * 1.2) continue; town = smooth(Z * 1.06, Z * .8, Math.hypot(dx, dz) + 60 * noise(x / 90, z / 90)); if (town > 0) mix(...PV[i], town * (i === ELDER || i === GLOAM ? .4 : .5 + .4 * smooth(.25, -.1, noise(x / 38, z / 38)))); }
  for (const v of VL) { const d = Math.hypot(x - v.x, z - v.z); if (d < 95) mix(...(v.k === AETHER ? PV[0] : PV[v.k]), .6 * smooth(90, 45, d + 26 * noise(x / 24, z / 24))); }
  out[0] = r; out[1] = g; out[2] = b; out[3] = (w[RED] + .22 * w[SAVANNA]) * 255;
  aux[0] = 255 * clamp(Math.max(w[GREEN], w[LAVENDER]) * 1.3 - .25, 0, 1) * smooth(.22, .1, sl) * smooth(-.12, .02, noise(x / 1500 + 4, z / 1500)) * smooth(8, 16, h) * (1 - town);
  aux[1] = 255 * w[EMBER] * smooth(3, 8, h) * smooth(6500, 1200, Math.hypot(x - VOLCANO.x, z - VOLCANO.z)); aux[1] = Math.max(aux[1], 255 * .2 * w[PRISM]); aux[2] = 255 * (w[SUN] * smooth(.5, .2, sl) + w[SALT] * .5 * smooth(.4, .15, sl)); aux[3] = 255 * snow;
  // woodland floor, fallen leaves, paving, mud: the same noise that decides where trees stand
  const cl = noise(x / 330 + 9, z / 330), big = noise(x / 1300, z / 1300 + 4), up = smooth(1050, 850, h); ext[0] = 255 * up * clamp(w[GREEN] * smooth(.08, .3, cl + big * .8) + w[FROST] * smooth(-.2, 0, cl) * .8 + w[AMBER] * smooth(-.25, 0, cl) + w[ELDER] + w[AETHER] * smooth(-.05, .12, cl) * .8 + w[MIRE] * .5 + w[CORAL] * smooth(-.3, -.05, cl) * .5 + w[JUNGLE] + w[GLOAM] * .9 + w[KARST] * smooth(-.15, .05, cl) * .8 + w[LAVENDER] * smooth(.2, .34, cl) * .7 + w[MOOR] * smooth(.1, .3, cl) * .5 + w[FJORD] * smooth(-.1, .1, cl) * .8, 0, 1); ext[1] = 255 * up * w[AMBER] * smooth(-.3, .02, cl);
  let pv = town * (1 - .8 * Math.max(w[ELDER], w[GLOAM])); for (const v of VL) { const d = Math.hypot(x - v.x, z - v.z); if (d < 80) pv = Math.max(pv, .6 * smooth(78, 40, d + 26 * noise(x / 24, z / 24))); } ext[2] = 255 * pv; ext[0] *= (1 - pv) * (1 - town * .7); ext[1] *= 1 - pv; ext[3] = 255 * clamp(w[MIRE] * 1.2 + w[MOOR] * .55 * smooth(.0, -.25, noise(x / 380, z / 380 + 6)), 0, 1);
}
export function chunk(W, x0, z0, size) { VL = W.villages;
  const s = size / Q, V = (Q + 1) * (Q + 1), S = 4 * Q, pos = new Float32Array((V + S) * 3), nor = new Int8Array((V + S) * 4), col = new Uint8Array((V + S) * 4), aux = new Uint8Array((V + S) * 4), ext = new Uint8Array((V + S) * 4);
  for (let j = 0; j < E; j++) for (let i = 0; i < E; i++) hs[j * E + i] = W.height(x0 + (i - 1) * s, z0 + (j - 1) * s);
  let lo = 1e9, hi = -1e9; const o = [0, 0, 0, 0], a = [0, 0, 0, 0], e = [0, 0, 0, 0];
  for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) {
    const v = j * (Q + 1) + i, q = (j + 1) * E + i + 1, h = hs[q], x = x0 + i * s, z = z0 + j * s; let nx = (hs[q - 1] - hs[q + 1]) / (2 * s), nz = (hs[q - E] - hs[q + E]) / (2 * s); const sl = Math.hypot(nx, nz), l = Math.sqrt(1 + sl * sl);
    pos[v * 3] = i * s; pos[v * 3 + 1] = h; pos[v * 3 + 2] = j * s; nor[v * 4] = nx / l * 127; nor[v * 4 + 1] = 127 / l; nor[v * 4 + 2] = nz / l * 127; if (h < lo) lo = h; if (h > hi) hi = h;
    weights(x, z, w); ground(x, z, h, s > 60 ? W.slope(x, z) : sl, o, a, e); for (let k = 0; k < 4; k++) { col[v * 4 + k] = clamp(o[k], 0, 255); aux[v * 4 + k] = clamp(a[k], 0, 255); ext[v * 4 + k] = clamp(e[k], 0, 255); }
  }
  const drop = s * 2.5 + 4; let k = V; const skirt = v => { for (let c = 0; c < 3; c++) pos[k * 3 + c] = pos[v * 3 + c]; pos[k * 3 + 1] -= drop; for (let c = 0; c < 4; c++) { nor[k * 4 + c] = nor[v * 4 + c]; col[k * 4 + c] = col[v * 4 + c]; aux[k * 4 + c] = aux[v * 4 + c]; ext[k * 4 + c] = ext[v * 4 + c]; } k++; };
  ring().forEach(skirt); return { pos, nor, col, aux, ext, lo: lo - drop, hi };
}
const ring = () => { const r = [], n = Q + 1; for (let i = 0; i < Q; i++) r.push(i); for (let i = 0; i < Q; i++) r.push(i * n + Q); for (let i = Q; i > 0; i--) r.push(Q * n + i); for (let i = Q; i > 0; i--) r.push(i * n); return r; };
export function chunkIndex() { const a = [], n = Q + 1; for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const v = j * n + i; (i + j) % 2 ? a.push(v, v + n, v + 1, v + 1, v + n, v + n + 1) : a.push(v, v + n, v + n + 1, v, v + n + 1, v + 1); } const r = ring(), V = n * n; r.forEach((v, i) => { const k = (i + 1) % r.length; a.push(v, r[k], V + i, r[k], V + k, V + i); }); return new Uint16Array(a); }

const put = (L, sp, x, y, z, s, sy, a, r, g, b) => { const c = Math.cos(a) * s, n = Math.sin(a) * s; (L[sp] ||= { m: [], c: [] }).m.push(c, 0, -n, 0, 0, sy, 0, 0, n, 0, c, 0, x, y, z, 1); L[sp].c.push(r, g, b); };
const pack = L => { for (const k in L) L[k] = { m: new Float32Array(L[k].m), c: new Float32Array(L[k].c) }; return L; };
// Which grown tree model stands for a species in each region, with a leaf tint (multiplies the leaf photo) and a size
const MIX = { [GREEN]: [['oakA', .34], ['oakB', .56], ['ashA', .84], ['birch', 1]], [FROST]: [['pineA', .62], ['pineB', 1]], [AMBER]: [['aspenA', .5], ['aspenB', .75], ['oakA', 1]], [ELDER]: [['oakB', .45], ['ashA', .75], ['oakA', 1]], [AETHER]: [['birch', .5], ['ashA', .8], ['oakA', 1]], [MIRE]: [['ashB', .6], ['ashA', 1]], [CORAL]: [['ashB', 1]], [JUNGLE]: [['ashA', .5], ['oakB', .8], ['ashB', 1]], [LAVENDER]: [['oakA', .5], ['ashB', 1]], [KARST]: [['ashB', .55], ['oakA', 1]], [MOOR]: [['ashB', 1]], [FJORD]: [['birch', 1]] };
const GOLD = [[1, .62, .42], [.95, .42, .3], [.8, .8, .62], [1.05, .82, .5], [.85, .34, .26]];
export function plants(W, tx, tz) {
  const x0 = tx * TILE, z0 = tz * TILE, r = rng(tx * 7919 + tz * 104729 + 5), L = {}, st = 8.4; let lo = 1e9, hi = -1e9;
  if (W.macro(x0 + 160, z0 + 160) < -40) return { L: {}, lo: 0, hi: 0 };
  for (let j = 0; j < 38; j++) for (let i = 0; i < 38; i++) {
    const x = x0 + (i + r()) * st, z = z0 + (j + r()) * st, a = r(), b = r(), c = r(), rot = r() * 6.28; if (a > .62) continue;
    weights(x, z, w); let sq = 0, k = 0; for (let i = 0; i < NR; i++) sq += w[i] * w[i]; let p = b * sq; while (k < NR - 1 && (p -= w[k] * w[k]) > 0) k++;
    const cl = noise(x / 330 + 9, z / 330), big = noise(x / 1300, z / 1300 + 4); let sp = null, d = 0; const q = (c * 997) % 1;
    if (k === GREEN) { d = cl + big * .8 > .22 ? .5 : .018; sp = q < .8 ? 'oak' : 'bush'; }
    else if (k === FROST) { d = cl > -.1 ? .42 : .06; sp = q < .94 ? 'conifer' : 'rock'; }
    else if (k === AMBER) { d = cl > -.12 ? .4 : .07; sp = q < .8 ? 'oak' : q < .93 ? 'conifer' : 'rock'; }
    else if (k === EMBER) { d = .06; sp = q < .35 ? 'dead' : 'rock'; }
    else if (k === ELDER) { d = .5; sp = q < .035 ? 'giant' : q < .5 ? 'oak' : q < .9 ? 'conifer' : 'bush'; }
    else if (k === AETHER) { d = cl > .05 ? .26 : .03; sp = q < .82 ? 'oak' : q < .92 ? 'crystal' : 'rock'; }
    else if (k === RED) { d = .045; sp = q < .3 ? 'cactus' : q < .5 ? 'dead' : 'rock'; }
    else if (k === SUN) { d = .012; sp = q < .45 ? 'cactus' : q < .6 ? 'palm' : 'rock'; const o = Math.hypot(x - OASIS.x, z - OASIS.z); if (W.river(x, z) < 75 || (o < OASIS.r * 1.7 && o > OASIS.r * 1.12)) { d = .55; sp = 'palm'; } }
    else if (k === MIRE) { d = cl > -.05 ? .3 : .1; sp = q < .4 ? 'dead' : q < .62 ? 'oak' : 'bush'; }
    else if (k === GLACIER) { d = .028; sp = q < .5 ? 'crystal' : 'rock'; }
    else if (k === PRISM) { d = cl > .12 ? .13 : .03; sp = q < .6 ? 'crystal' : 'rock'; }
    else if (k === SALT) { d = cl > .3 ? .02 : .004; sp = q < .3 ? 'dead' : 'rock'; }
    else if (k === SAVANNA) { d = cl > .1 ? .075 : .022; sp = q < .56 ? 'acacia' : q < .84 ? 'bush' : q < .95 ? 'rock' : 'dead'; if (W.river(x, z) < 80) { d = .3; sp = q < .4 ? 'palm' : 'acacia'; } }
    else if (k === JUNGLE) { d = .6; sp = q < .05 ? 'giant' : q < .36 ? 'palm' : q < .72 ? 'oak' : 'bush'; }
    else if (k === LAVENDER) { d = cl > .24 ? .4 : .016; sp = q < .5 ? 'oak' : q < .8 ? 'cypress' : 'bush'; if (W.road(x, z) < 19 && W.road(x, z) > 13) { d = .22; sp = 'cypress'; } }
    else if (k === KARST) { d = cl > -.1 ? .42 : .07; sp = q < .5 ? 'oak' : q < .68 ? 'conifer' : q < .92 ? 'bush' : 'rock'; }
    else if (k === GLOAM) { d = cl > -.25 ? .24 : .09; sp = q < .5 ? 'shroom' : q < .62 ? 'dead' : q < .9 ? 'bush' : 'rock'; }
    else if (k === MOOR) { d = cl > .22 ? .3 : .03; sp = q < .46 ? 'dead' : q < .62 ? 'conifer' : q < .84 ? 'bush' : 'rock'; }
    else if (k === FJORD) { d = cl > -.05 ? .44 : .07; sp = q < .66 ? 'conifer' : q < .84 ? 'oak' : 'rock'; }
    else { d = cl > -.2 ? .36 : .08; sp = q < .75 ? 'palm' : q < .93 ? 'bush' : 'rock'; }
    if (a > d) continue; const m = W.macro(x, z); if (m < .8 || (Math.hypot(x - LAKE.x, z - LAKE.z) < 2350 && m < LAKE.level + 2) || W.road(x, z) < 11 || W.river(x, z) < 36 && k !== MIRE || W.wild(x, z) < .35) continue;
    const sl = W.slope(x, z); if (sl > (sp === 'rock' || sp === 'crystal' ? 1.1 : k === KARST ? 1.5 : .72) || (m > 1050 && sp !== 'rock') || (sp === 'giant' && sl > .4)) continue;
    let y = m + W.detail(x, z, w) - .12; if (y < .5 && k !== MIRE) continue; if (y < lo) lo = y; if (y > hi) hi = y;
    const h1 = (c * 7919) % 1, v = .78 + ((c * 3571) % 1) * .4; let s = .72 + c * .5, t = [v, v, v], name = sp, tall = 1;
    if (sp === 'oak') { const u = MIX[k] || MIX[GREEN]; name = u.find(e => h1 <= e[1])[0]; t = k === AMBER ? GOLD[(h1 * 41 | 0) % 5].map(e => e * v) : k === ELDER ? [.62 * v, .74 * v, .7 * v] : k === AETHER ? [.86 * v, 1.0 * v, 1.25 * v] : k === MIRE ? [.68 * v, .66 * v, .5 * v] : k === JUNGLE ? [.6 * v, .86 * v, .55 * v] : k === LAVENDER ? [.95 * v, .92 * v, .7 * v] : k === KARST ? [.72 * v, .92 * v, .62 * v] : [.82 * v, .84 * v, .74 * v]; if (k === JUNGLE) s *= 1.35; if (k === ELDER) s *= 1.3; if (k === AMBER && name === 'oakA') t = [2.0 * v, .72 * v, .4 * v]; }
    else if (sp === 'conifer') { name = h1 < .6 ? 'pineA' : 'pineB'; t = k === FROST ? [.6 * v, .74 * v, .9 * v] : [.66 * v, .74 * v, .7 * v]; if (k === ELDER) s *= 1.25; if (k === FROST) s *= lerp(1, .62, smooth(500, 1050, m)); }
    else if (sp === 'cypress') { name = 'pineB'; s = .5 + c * .16; tall = 1.75 + h1 * .5; t = [.5 * v, .6 * v, .5 * v]; } else if (sp === 'acacia') { s = .8 + c * .55; t = [.98 * v, .92 * v, .58 * v]; } else if (sp === 'shroom') { name = 'shroom' + 'ABC'[h1 * 3 | 0]; s = .35 + c * c * 1.5; y -= s * .3; t = [[.95, .3, .34], [.36, .5, 1], [.72, .36, .95], [.3, .86, .82], [.96, .6, .28]][(big * 9 + h1 * 2.2 + 40 | 0) % 5].map(e => e * v); }
    else if (sp === 'giant') { s = (k === JUNGLE ? .62 : .85) + c * .4; t = [.6 * v, .7 * v, .62 * v]; y -= .8; } else if (sp === 'bush') { s = .7 + c * 1.1; t = k === MIRE ? [.7 * v, .66 * v, .5 * v] : k === GLOAM ? [.5 * v, .62 * v, .95 * v] : k === MOOR ? [.95 * v, .6 * v, .68 * v] : k === SAVANNA ? [1.15 * v, .95 * v, .5 * v] : k === JUNGLE ? [.6 * v, .9 * v, .5 * v] : [.8 * v, .82 * v, .72 * v]; if (k === JUNGLE) s *= 1.5; }
    else if (sp === 'rock') { name = 'rock' + 'ABC'[h1 * 3 | 0]; s = .45 + c * c * 3.2; y -= s * .22; t = k === EMBER ? [.34, .31, .31] : k === RED ? [1.1, .62, .42] : k === SUN ? [1.2, .92, .66] : k === GLACIER ? [.95, 1.2, 1.4] : k === PRISM ? [.36, .3, .44] : k === SALT ? [1.6, 1.45, 1.35] : k === SAVANNA ? [1.15, .84, .62] : [.95 * v, .95 * v, .93 * v]; if (k === GLACIER) s *= 1.7; } else if (sp === 'crystal') { t = k === GLACIER ? [.62, .86, 1] : k === PRISM ? [[.62, .3, 1], [.95, .36, .8], [.35, .55, 1], [.4, .95, .9]][(big * 7 + h1 * 1.6 + 30 | 0) % 4] : [.62, .62, 1]; if (k === PRISM) { s = .6 + c ** 5 * 5.5; y -= s * .35; } if (k === GLACIER) { s = .7 + c ** 4 * 2.6; y -= s * .3; } } else if (sp === 'dead') t = k === EMBER ? [.22, .2, .2] : [.8, .74, .66]; else if (sp === 'cactus') t = [.75 * v, .85 * v, .7 * v]; else if (sp === 'palm') t = [.85 * v, .85 * v, .7 * v];
    put(L, name, x - x0, y, z - z0, s, s * tall * (.88 + q * .28), rot, ...t);
  }
  return { L: pack(L), lo, hi };
}
// Small things underfoot: grass, flowers, ferns, mushrooms, fallen wood, reeds, pebbles
const TURF = [1, .3, .75, 0, .5, .95, .07, .05, .95, .85, .02, .03, .01, .95, .7, 1, .9, .55, .95, .9], BARE = new Set([SUN, RED, EMBER, GLACIER, PRISM, SALT]);
export function grass(W, tx, tz) {
  const x0 = tx * GRASS, z0 = tz * GRASS, r = rng(tx * 3571 + tz * 88493 + 3), L = {}, st = .8, n = 40, S = [], g3 = [0, 0, 0, 0], ax = [0, 0, 0, 0], ex = [0, 0, 0, 0]; let lo = 1e9, hi = -1e9; if (W.macro(x0 + 16, z0 + 16) < -3) return { L, lo: 0, hi: 0 }; VL = W.villages;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) S.push(j * n + i); for (let i = S.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [S[i], S[j]] = [S[j], S[i]]; } // shuffled, so drawing fewer thins evenly
  for (const e of S) { const x = x0 + (e % n + r()) * st, z = z0 + ((e / n | 0) + r()) * st, a = r(), b = r(), c = r(), d = r(), rot = r() * 6.28; { const inL = Math.hypot(x - LAKE.x, z - LAKE.z) < 2350, lv = inL ? LAKE.level : 0, my = W.macro(x, z); if (my < lv - .1 && my > lv - 2.2 && a < .22 && noise(x / 24 + 3, z / 24) > .08) { weights(x, z, w); if (inL || w[MIRE] > .5) { const Y = lv + .02; if (d < .3 && my > lv - 1) put(L, 'reed', x - x0, my, z - z0, .9, 1.1 + c * .5, rot, .12, .16, .05); else put(L, 'lily', x - x0, Y, z - z0, .8 + c * .9, 1, rot, 1, 1, 1); if (my < lo) lo = my; if (Y > hi) hi = Y; continue; } } } if (Math.hypot(x - LAKE.x, z - LAKE.z) < 2350 && W.macro(x, z) < LAKE.level + .6) continue; const road = W.road(x, z), riv = W.river(x, z), sl = W.slope(x, z); if (road < 4.6 || riv < 15 || sl > .95) continue;
    weights(x, z, w); let p = b, k = 0; while (k < NR - 1 && (p -= w[k]) > 0) k++; const y = W.macro(x, z) + W.detail(x, z, w); if (y < .9 && k !== MIRE || y < .15) continue; { const hx = W.height(x + .8, z, w) - y, hz = W.height(x, z + .8, w) - y; if (hx * hx + hz * hz > .36) continue; } ground(x, z, y, sl, g3, ax, ex); const snow = ax[3] / 255, wood = ex[0] / 255, pave = ex[2] / 255, patch = noise(x / 13, z / 13), rough = noise(x / 47 + 3, z / 47);
    const add = (sp, s, sy, t, dy = 0) => { put(L, sp, x - x0, y + dy, z - z0, s, sy, rot, ...t); if (y < lo) lo = y; if (y > hi) hi = y; }, gt = [g3[0] / 255, g3[1] / 255, g3[2] / 255].map(q => q ** 2.2), bank = smooth(34, 24, riv);
    if (bank > 0 && !BARE.has(k) && d < .3 * bank) { a < .6 ? add('reed', .8 + c * .5, .8 + c * .6, [gt[0] * .9 + .03, gt[1] * .9 + .03, gt[2] * .8]) : add('pebble', .25 + c * .5, .2 + c * .3, [.8, .78, .74], -.04); continue; }
    if (d > .985 && k !== SUN && pave < .3) { add('pebble', .15 + c * c * .6, .12 + c * c * .4, k === RED ? [1.1, .62, .42] : k === EMBER || k === PRISM ? [.35, .32, .36] : [.85, .84, .8], -.03); continue; }
    if (wood > .45 && snow < .5) { if (d < .012) { add('stick', .7 + c * .8, .8 + c * .5, [.8, .75, .7]); continue; } if (d < .0145) { add('log', .8 + c * .6, .8 + c * .6, [.85, .85, .8], .05); continue; } if (d < .016) { add('stump', .7 + c * .6, .8 + c * .5, [.85, .82, .78], -.05); continue; } if (d < (k === GLOAM ? .15 : .021) && patch > -.1) { const g = k === GLOAM ? 2.6 : 1; add('mush', (.7 + c * .9) * g, (.7 + c * .9) * g, k === GLOAM ? [[.3, .75, .9], [.8, .3, .7], [.4, .42, 1]][a * 3 / TURF[k] % 3 | 0] : a < .5 ? [.62, .4, .24] : [.75, .66, .52]); continue; } if (d < .021 + .16 * smooth(-.15, .25, patch) * (k === AMBER ? .5 : 1)) { add('fern', .55 + c * .6, .5 + c * .5, k === AMBER ? [1.3, .9, .45] : [.82, .86, .75]); continue; } }
    if (a > TURF[k] * (1 - snow) * (1 - pave * .3) * lerp(1, .5, wood) * smooth(.95, .45, sl) * (.55 + .75 * smooth(-.35, .15, patch)) * smooth(4.4, 8, road)) continue;
    const tall = clamp(.75 + rough * .9 + patch * .35, .35, 1.6) * (k === FROST ? .7 : k === SAVANNA ? 1.45 : k === MOOR ? .8 : 1) * lerp(1, .8, wood), v = .82 + b * .36, dry = clamp(.5 + noise(x / 7, z / 7) * .8, 0, 1) * .5;
    if (c > lerp(.97, .8, smooth(-.02, .3, noise(x / 26 + 7, z / 26))) && !BARE.has(k) && k !== SAVANNA && wood < .6 && noise(x / 26 + 7, z / 26) > -.02) { const f = k === LAVENDER || k === MOOR ? -1 : noise(x / 34, z / 34 + 5); add(f > .12 ? 'daisy' : f > -.12 ? 'butter' : 'bell', 1.05 + a * .6, .8 + tall * .5, [1, 1, 1]); continue; }
    if (k === LAVENDER || k === MOOR) { const on = k === MOOR ? noise(x / 380, z / 380 + 6) > -.1 && patch > -.12 && a * 7 % 1 < .7 : (q => q > .05 && q < .32)(noise(x / 520 + 3, z / 520)); // heather on the moor, lavender in long rows
      if (on) { if (k === LAVENDER) { const A = Math.floor(x / 700) * 1.3 + Math.floor(z / 700) * .8; if ((x * Math.cos(A) + z * Math.sin(A)) / 2.2 % 1 * Math.sign(x * Math.cos(A) + z * Math.sin(A)) > .52) continue; } add('grass', .8 + c * .5, k === MOOR ? .5 + c * .4 : .85 + c * .4, k === MOOR ? [.3 * v, .085 * v, .2 * v] : [.27 * v, .15 * v, .56 * v], -.03); continue; } }
    add('grass', .8 + c * .5, tall * (.75 + c * .5), [lerp(gt[0], gt[1] * .95, dry) * v, gt[1] * v, gt[2] * v], -.03); }
  return { L: pack(L), lo, hi };
}
export function run(W, m) { const r = m.t === 'chunk' ? chunk(W, m.x, m.z, m.s) : m.t === 'plants' ? plants(W, m.x, m.z) : grass(W, m.x, m.z); r.id = m.id; const T = m.t === 'chunk' ? [r.pos.buffer, r.nor.buffer, r.col.buffer, r.aux.buffer, r.ext.buffer] : Object.values(r.L).flatMap(l => [l.m.buffer, l.c.buffer]); return [r, T]; }
