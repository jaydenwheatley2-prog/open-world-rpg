import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorld, decodeHeights, REGIONS } from '../world.js';
import { buildSettlements } from '../cities.js';
import { chunk, plants } from '../gen.js';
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
