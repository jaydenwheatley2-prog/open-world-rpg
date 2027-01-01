import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createWorld, decodeHeights, REGIONS, OLD, MID, N, H_RANGE, H_MIN, HALF, CELL, weights, was } from '../world.js';
import { place } from '../tools/place.js';
import { buildSettlements } from '../cities.js';
import { chunk, plants } from '../gen.js';
import { CAVES } from '../engine/cavemap.js';
import { SCENES } from '../scenes.js';
const WEATHERS = ['clear', 'fair', 'overcast', 'drizzle', 'rain', 'storm', 'fog'];
const data = JSON.parse(fs.readFileSync(new URL('../data/world.json', import.meta.url)));
const W = createWorld(await decodeHeights(data.h), data), { settlements } = buildSettlements(W);

test('every region has a city built from valid parts', () => {
  assert.equal(settlements.filter(s => s.type === 'city').length, REGIONS.length);
  for (const s of settlements) { assert.ok(s.parts.length, s.name); for (const p of s.parts) assert.ok(p.slice(1, 8).every(Number.isFinite), s.name); }
});
test('place ids are unique', () => {
  const ids = settlements.map(s => s.id); assert.equal(new Set(ids).size, ids.length);
});
test('villages and landmarks stand on dry land', () => {
  for (const s of settlements) if (s.type === 'village' || s.type === 'landmark') assert.ok(W.macro(s.x, s.z) > 0, s.name);
});
test('rivers never run uphill', () => {
  for (const r of data.rivers) for (let i = 1; i < r.pts.length; i++) assert.ok(r.pts[i][2] <= r.pts[i - 1][2]);
});
test('terrain meets at chunk borders, and plants are repeatable', () => {
  const a = chunk(W, 0, 0, 256), b = chunk(W, 256, 0, 256), n = 49;
  for (let j = 0; j < n; j++) assert.ok(Math.abs(a.pos[(j * n + 48) * 3 + 1] - b.pos[j * n * 3 + 1]) < 1e-3);
  assert.deepEqual(plants(W, -10, 5), plants(W, -10, 5));
});
// The look of the world may change; its geography may not. If you mean to move something, update these two values.
const hash = x => crypto.createHash('sha256').update(x).digest('hex').slice(0, 16);
test('land, rivers, roads and settlements have not moved', () => {
  assert.equal(hash(fs.readFileSync(new URL('../data/world.json', import.meta.url))), 'cdd310feb125abc9');
  assert.equal(hash(JSON.stringify(settlements.map(e => [e.id, e.x, e.z, e.R]))), 'dcbd5229fadfc79a');
});
// The first continent lies unchanged in the middle of the larger map
test('the heartland is where it always was', async () => {
  const old = JSON.parse(fs.readFileSync(new URL('../tools/heartland.json', import.meta.url))), n = 1280, m = n * n, o = (N - n) / 2, b = Buffer.from(old.h, 'base64'), H = Float32Array.from({ length: m }, (_, p) => (b[p] * 256 + b[m + p]) / 65535 * H_RANGE + H_MIN), G = Float32Array.from(W.H, v => v / 65535 * H_RANGE + H_MIN); let land = 0, moved = 0, stray = 0;
  assert.deepEqual(data.roads.slice(0, old.roads.length), old.roads); assert.deepEqual(data.rivers.slice(0, old.rivers.length), old.rivers);
  // the only ground that may differ is the bed and banks of roads added since, which lead out to the new lands
  const beside = new Set(), at = v => Math.round((v + HALF) / CELL); for (const r of data.roads.slice(old.roads.length)) for (let i = 1; i < r.length; i++) for (let t = 0; t < 1; t += .25) { const x = at(r[i - 1][0] + (r[i][0] - r[i - 1][0]) * t), z = at(r[i - 1][1] + (r[i][1] - r[i - 1][1]) * t); for (let a = -5; a <= 5; a++) for (let c = -5; c <= 5; c++) beside.add((z + a) * N + x + c); }
  // mountains are carved afresh by tools/peaks.js, but never under a town, a road or a river
  const held = new Set(), spot = (x, z, r) => { const c = Math.ceil(r / CELL); for (let b = -c; b <= c; b++) for (let a = -c; a <= c; a++) if (Math.hypot(a, b) * CELL <= r) held.add((at(z) + b) * N + at(x) + a); };
  old.roads.forEach(r => r.forEach(p => spot(p[0], p[1], 25))); old.rivers.forEach(r => r.pts.forEach(p => spot(p[0], p[1], 25))); settlements.filter(s => s.k < OLD && s.type !== 'bridge').forEach(s => spot(s.x, s.z, s.R));
  for (const q of held) { const i = q % N - o, j = (q / N | 0) - o; if (i < 0 || j < 0 || i >= n || j >= n || !(H[j * n + i] > 8)) continue; land++; if (Math.abs(G[q] - H[j * n + i]) > .06) { moved++; if (!beside.has(q)) stray++; } }
  assert.ok(land > 15000, `${land}`); assert.equal(stray, 0, `${stray} points moved away from any new road`); assert.ok(moved < land * .1, `${moved} of ${land} points moved`);
  const first = settlements.filter(s => s.k < OLD && s.type !== 'bridge'); assert.equal(first.length, 38); assert.equal(hash(JSON.stringify(first.map(e => [e.id, e.x, e.z, e.R]))), '3f1974a7f5f006e1');
});
// The ten lands that once lay in a ring round the old continent were each moved in one piece (tools/place.js)
test('the older lands keep their ground, towns, rivers and roads where they now stand', async () => {
  const raw = await place(), f1 = v => typeof v === 'number' ? Math.round(v * 10) / 10 : Array.isArray(v) ? v.map(f1) : v, P = { ...raw, roads: f1(raw.roads), rivers: raw.rivers.map(r => ({ ...r, pts: f1(r.pts) })), bridges: raw.bridges.map(b => ({ top: f1(b.top), pts: f1(b.pts) })) }, S = H_RANGE / 65535, at = v => Math.round((v + HALF) / CELL), beside = new Set(); let land = 0, moved = 0, stray = 0;
  for (const k of ['roads', 'villages', 'bridges']) assert.deepEqual(data[k].slice(0, P[k].length), P[k], k); assert.deepEqual(data.rivers.slice(0, P.rivers.length), P.rivers);
  for (const r of [...data.roads.slice(P.roads.length), ...data.rivers.slice(P.rivers.length).map(r => r.pts)]) for (let i = 1; i < r.length; i++) for (let t = 0; t < 1; t += .25) { const x = at(r[i - 1][0] + (r[i][0] - r[i - 1][0]) * t), z = at(r[i - 1][1] + (r[i][1] - r[i - 1][1]) * t); for (let a = -5; a <= 5; a++) for (let c = -5; c <= 5; c++) beside.add((z + a) * N + x + c); }
  for (let q = 0; q < N * N; q++) { if (P.keep[q] !== 1 || P.H[q] < 13.1) continue; land++; if (Math.abs(W.H[q] * S + H_MIN - P.H[q]) > .06) { moved++; if (!beside.has(q)) stray++; } } // below 13 m, shores that now lie inland were lifted
  assert.ok(land > 1e6, `${land}`); assert.equal(stray, 0, `${stray} of ${land} points moved away from any new road or river`); assert.ok(moved < land * .01, `${moved}`);
  const first = settlements.filter(s => s.k < MID && s.type !== 'bridge' && (s.type !== 'village' || P.villages.some(v => v.x === s.x && v.z === s.z))); assert.equal(hash(JSON.stringify(first.map(e => [e.id, ...was(e.k, e.x, e.z).map(f1), e.R]))), 'e4e1c999f37a6309');
});
test('no land stands in a ring: distances, sizes and neighbours all differ', () => {
  const out = REGIONS.slice(OLD), d = out.map(r => Math.hypot(r.x, r.z) / 1000).sort((a, b) => a - b); assert.ok(d.at(-1) - d[0] > 25, `${d}`);
});
test('every outer land has villages, a landmark and a road to its city', () => {
  for (let k = OLD; k < REGIONS.length; k++) { const c = settlements.find(s => s.k === k && s.type === 'city'); assert.equal(weights(c.x, c.z, new Float32Array(REGIONS.length)), k, c.name); assert.ok(settlements.filter(s => s.k === k && s.type === 'village').length >= 2, c.name); assert.ok(settlements.some(s => s.k === k && s.type === 'landmark'), c.name); let near = 1e9; for (let i = 0; i < 64; i++) near = Math.min(near, W.road(c.x + Math.cos(i / 32 * Math.PI) * c.R, c.z + Math.sin(i / 32 * Math.PI) * c.R)); assert.ok(near < 40, `${c.name}: nearest road ${near.toFixed(0)} m`); }
});
test('every land of the far ring has a town of its own', () => {
  for (let k = MID; k < REGIONS.length; k++) assert.ok(settlements.some(s => s.k === k && s.type === 'town'), REGIONS[k].name);
});
test('caves open into hillsides that are taller than the passage', () => {
  for (const c of CAVES) { const at = u => W.height(c.x + c.ux * u, c.z + c.uz * u) - c.y; assert.ok(at(-3) < 1, 'level ground in front'); for (const u of [8, 16, 24]) assert.ok(at(u) > 6, `rock above the passage at ${c.x}, ${c.z}`); }
});
test('scenes are above the ground and name a real sky', () => {
  for (const s of SCENES) { assert.ok(WEATHERS.includes(s.sky), s.name); if (!s.map) assert.ok(s.p[1] > W.height(s.p[0], s.p[2]) + .4, s.name); }
});
