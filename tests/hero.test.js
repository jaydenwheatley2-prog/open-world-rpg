// Both heroes' data files are whole, and every expression, haircut and hair colour is really there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), T = { u1: Uint8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array };
const unpack = name => { const file = Buffer.from(JSON.parse(read(`data/${name}.json`)).hero, 'base64'), buf = file.buffer.slice(file.byteOffset, file.byteOffset + file.length), n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); return { H, arr: d => { const a = new T[d[2]](buf, n + 4 + d[0], d[1]); return d[3] ? Float32Array.from(a, v => v * d[3]) : a; } }; }, heroes = Object.fromEntries(['boy', 'girl'].map(who => [who, unpack('hero-' + who)]));
const src = read('engine/hero-face.js'), MOODS = new Function('const both = (n, v) => ({ [n + "L"]: v, [n + "R"]: v }); return ' + src.match(/MOODS = (\{[\s\S]*?\n\});/)[1])(), CONTROLS = new Function('return ' + src.match(/CONTROLS = (\[.*?\]);/)[1])();
const look = read('engine/hero.js'), OUTFITS = new Function('return ' + look.match(/OUTFITS = (\{.*?\});/)[1])(), EYES = new Function('return ' + look.match(/EYES = (\{.*?\});/)[1])(), LOOKS = new Function('return ' + look.match(/LOOKS = (\{[\s\S]*?\n\});/)[1])(), HAIRS = new Function('return ' + look.match(/HAIRS = (\{.*?\});/)[1])();

for (const [who, { H, arr }] of Object.entries(heroes)) {
  const cuts = Object.fromEntries(Object.keys(LOOKS[who].styles).map(s => [s, unpack(`hair-${who}-${s}`)]));
  test(`${who}: every point follows real bones, with weights that add up`, () => {
    for (const [p, arr] of [...H.parts.map(p => [p, heroes[who].arr]), ...Object.values(cuts).flatMap(c => c.H.parts.map(p => [p, c.arr]))]) { const W = arr(p.W), J = arr(p.J), k = p.P[1] / 3; assert.equal(W.length, k * 4, p.name); let bad = 0; for (let i = 0; i < k * 4; i += 4) if (W[i] + W[i + 1] + W[i + 2] + W[i + 3] !== 255) bad++; assert.equal(bad, 0, p.name); assert.ok(J.every(j => j < H.bones.length), p.name); assert.ok(arr(p.I).every(i => i < k), p.name); for (const n of ['P', 'N', 'S', 'A', 'T']) if (p[n]) assert.ok(arr(p[n]).every(Number.isFinite), p.name + n); }
  });
  test(`${who}: a grown person of ordinary height, standing on the ground`, () => {
    let lo = 9; for (const p of H.parts) { const P = arr(p.P); for (let i = 1; i < P.length; i += 3) lo = Math.min(lo, P[i]); } const P = arr(H.parts.find(p => p.name === 'head').P); let hi = 0; for (let i = 1; i < P.length; i += 3) hi = Math.max(hi, P[i]); assert.ok(lo > -.03 && lo < .01, `${lo}`); assert.ok(hi > 1.6 && hi < 1.95, `${hi}`);
  });
  test(`${who}: bones come after the bones they hang from`, () => { H.bones.forEach((b, i) => assert.ok(b.p < i)); for (const b of ['root', 'head', 'wrist.L', 'wrist.R', 'foot.L', 'foot.R']) assert.ok(H.bones.some(x => x.n === b), b); });
  test(`${who}: all clothes offered exist`, () => { for (const o in OUTFITS) { assert.ok(H.outfits[o], o); assert.ok(H.parts.some(p => p.name === 'gear-' + o), o); assert.equal(!!H.outfits[o].skirt, H.parts.some(p => p.name === 'skirt-' + o), o); } });
  test(`${who}: every haircut offered exists, and stays out of the face`, () => {
    const L = LOOKS[who]; assert.ok(Object.keys(L.styles).length >= 2); assert.ok(HAIRS[L.hair]); assert.ok(EYES[L.eyes]);
    for (const s in L.styles) { const { H: C, arr } = cuts[s], p = C.parts.find(p => p.name === 'hair-' + s); assert.ok(p, s); assert.equal(C.line.length, 4, s); const P = arr(p.P), [ox, oy, oz] = H.head.at; let inside = 0; for (let i = 0; i < P.length; i += 3) { const x = (P[i] - ox) / .066, y = (P[i + 1] - oy + .04) / .06, z = (P[i + 2] - oz) / .068; if (x * x + y * y + z * z < 1 && !(P[i + 1] - oy < -.06 && z < 0)) inside++; /* at the nape the neck is narrower than this ball */ } assert.ok(inside < P.length / 3 * .01, `${s}: ${inside}`); }
  });
}
test('every expression uses controls the face really has', () => { assert.ok(Object.keys(MOODS).length >= 10); for (const m in MOODS) for (const s in MOODS[m]) assert.ok(CONTROLS.includes(s), `${m}: ${s}`); for (const h of Object.values(HAIRS)) assert.ok(h.length === 3 || h.length === 4); });

test('the recorded movements are whole, loop without a jolt and have real speeds', () => {
  const M = JSON.parse(read('data/moves.json')), nb = M.bones.length, turn = (c, i, j, b) => { let d = 0; for (let k = 0; k < 4; k++) d += c.q[(i * nb + b) * 4 + k] * c.q[(j * nb + b) * 4 + k]; return 2 * Math.acos(Math.min(1, Math.abs(d))) * 180 / Math.PI; };
  for (const [n, lo, hi, d0, d1] of [['stroll', .8, 1.2, .58, .7], ['walk', 1.3, 1.9, .55, .66], ['run', 3.5, 5, .2, .45]]) {
    const c = M[n]; assert.equal(c.q.length, c.n * nb * 4, n); assert.ok(c.speed > lo && c.speed < hi, n); assert.ok(c.duty > d0 && c.duty < d1, n); for (const k of ['clear', 'ankle', 'sway', 'rise']) assert.equal(c[k].length, c.n, `${n} ${k}`);
    for (let b = 0; b < nb; b++) { let most = 0; for (let i = 1; i < c.n; i++) most = Math.max(most, turn(c, i - 1, i, b)); assert.ok(turn(c, c.n - 1, 0, b) <= most + 2, `${n}: ${M.bones[b]} jumps where the loop closes`); }
  }
  for (const n of ['hop', 'leap']) { const c = M[n], [a, f] = c.segs; assert.equal(c.segs.reduce((x, y) => x + y) + 1, c.n, n); assert.equal(c.q.length, c.n * nb * 4, n); assert.ok(Math.max(...c.root.slice(a, a + f)) > c.stand, n + ' leaves the ground'); assert.ok(Math.min(...c.root.slice(0, a + 1)) < c.stand, n + ' winds up'); }
  for (const n of ['stroll', 'walk', 'run', 'hop', 'leap']) for (let i = 0; i < M[n].q.length; i += 4) assert.ok(Math.abs(Math.hypot(...M[n].q.slice(i, i + 4)) - 1) < .002, n);
});
