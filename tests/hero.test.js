// The hero's data file is whole, and every expression can really be made.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const file = Buffer.from(JSON.parse(readFileSync(new URL('../data/hero.json', import.meta.url), 'utf8')).hero, 'base64'), buf = file.buffer.slice(file.byteOffset, file.byteOffset + file.length), n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
const T = { u1: Uint8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array }, arr = d => { const a = new T[d[2]](buf, n + 4 + d[0], d[1]); return d[3] ? Float32Array.from(a, v => v * d[3]) : a; };
const src = readFileSync(new URL('../engine/hero-face.js', import.meta.url), 'utf8'), MOODS = new Function('const both = (n, v) => ({ [n + "L"]: v, [n + "R"]: v }); return ' + src.match(/MOODS = (\{[\s\S]*?\n\});/)[1])();

test('every point of the hero follows real bones, with weights that add up', () => {
  for (const p of H.parts) { const W = arr(p.W), J = arr(p.J), k = p.P[1] / 3; assert.equal(W.length, k * 4, p.name); let bad = 0; for (let i = 0; i < k * 4; i += 4) if (W[i] + W[i + 1] + W[i + 2] + W[i + 3] !== 255) bad++; assert.equal(bad, 0, p.name); assert.ok(J.every(j => j < H.bones.length), p.name); assert.ok(arr(p.I).every(i => i < k), p.name); }
});
test('the hero is a person of ordinary height, standing on the ground', () => {
  let lo = 9, hi = -9; for (const p of H.parts) { const P = arr(p.P); for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } } assert.ok(lo > -.03 && lo < .01, `${lo}`); assert.ok(hi > 1.75 && hi < 1.95, `${hi}`);
});
test('bones come after the bones they hang from', () => { H.bones.forEach((b, i) => assert.ok(b.p < i)); for (const b of ['root', 'head', 'wrist.L', 'wrist.R', 'foot.L', 'foot.R']) assert.ok(H.bones.some(x => x.n === b), b); });
test('every expression uses shapes the face really has', () => {
  const F = H.parts.find(p => p.name === 'face'), k = F.P[1] / 3; assert.ok(Object.keys(MOODS).length >= 10); for (const m in MOODS) for (const s in MOODS[m]) assert.ok(F.F[s], `${m}: ${s}`);
  for (const s of ['blinkL', 'blinkR', 'open', 'smile']) { const [i, d] = F.F[s].map(arr); assert.equal(d.length, i.length * 3); assert.ok(i.length > 40 && i.every(v => v < k)); }
});
