import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createWorld, decodeHeights, REGIONS } from '../world.js';
import { buildSettlements } from '../cities.js';
import { chunk, plants } from '../gen.js';
import { CAVES } from '../engine/cavemap.js';
import { SCENES } from '../scenes.js';
const WEATHERS = ['clear', 'fair', 'overcast', 'drizzle', 'rain', 'storm', 'fog'];
const data = JSON.parse(fs.readFileSync(new URL('../data/world.json', import.meta.url)));
const W = createWorld(decodeHeights(data.h), data), { settlements } = buildSettlements(W);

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
  assert.equal(hash(fs.readFileSync(new URL('../data/world.json', import.meta.url))), '8e6d464789ff34cf');
  assert.equal(hash(JSON.stringify(settlements.map(e => [e.id, e.x, e.z, e.R]))), '4d336f77affd0d7f');
});
test('caves open into hillsides that are taller than the passage', () => {
  for (const c of CAVES) { const at = u => W.height(c.x + c.ux * u, c.z + c.uz * u) - c.y; assert.ok(at(-3) < 1, 'level ground in front'); for (const u of [8, 16, 24]) assert.ok(at(u) > 6, `rock above the passage at ${c.x}, ${c.z}`); }
});
test('scenes are above the ground and name a real sky', () => {
  for (const s of SCENES) { assert.ok(WEATHERS.includes(s.sky), s.name); if (!s.map) assert.ok(s.p[1] > W.height(s.p[0], s.p[2]) + .4, s.name); }
});
