// Writes town/eased.js. Run "node tools/ease-run.mjs" after changing the town layouts in cities.js.
import fs from 'node:fs';
import { ease } from './ease.js';
const out = new URL('../town/eased.js', import.meta.url); fs.writeFileSync(out, 'export const EASED = {};\n');
const { createWorld, decodeHeights, REGIONS } = await import('../world.js'), { buildSettlements } = await import('../cities.js');
const d = JSON.parse(fs.readFileSync(new URL('../data/world.json', import.meta.url))), W = createWorld(await decodeHeights(d.h), d), { settlements } = buildSettlements(W), by = id => settlements.find(s => s.id === id);
// the cities of the outer lands: main street half-width, open circle in the middle, places houses must not slide into
const low = (id, h) => (x, z) => W.height(by(id).x + x, by(id).z + z) - by(id).y < h, mid = (R, main = 11, o = {}) => ({ main, circles: [[0, 0, R]], ...o });
const O = { isvarden: mid(78, 12), albara: mid(80, 13), belmonte: mid(80, 13), gravenholt: mid(82, 13), longyun: mid(94, 14), ixquatl: mid(82, 14), sporehollow: mid(74), skarnvik: mid(70, 13, { wet: low('skarnvik', -6) }), vitrevane: mid(90), umbari: mid(94), aldermoor: mid(74, 14), hvitgard: mid(66, 12), 'khar-dun': { main: 11, circles: [[0, 0, 70], ...by('khar-dun').rocks.map(t => [t[0], t[1], t[2] + 1])] }, 'qasr-zahir': { main: 14, circles: [[0, 0, 80], [120, 120, 102]] }, 'port-coralis': mid(57, 12, { wet: low('port-coralis', -5.5) }) };
const res = {}; for (const id in O) { const s = by(id), was = s.recs.map(r => [r.x, r.z]), e = ease(s, { gap: 3.4, ...O[id], passes: 1500 }), m = e.moved.sort((a, b) => a - b), q = f => m[(m.length - 1) * f | 0].toFixed(1); console.log(id, 'still touching', e.tight.size, 'of', m.length, '| moved: median', q(.5), 'm, 90%', q(.9), 'm, most', q(1), 'm'); res[id] = {}; s.recs.forEach((r, i) => { const dx = +(r.x - was[i][0]).toFixed(1), dz = +(r.z - was[i][1]).toFixed(1), k = e.tight.get(r); if (dx || dz || k) res[id][r.i0] = k ? [dx, dz, k] : [dx, dz]; }); }
fs.writeFileSync(out, '// Made by tools/ease-run.mjs: how far overlapping houses were eased apart, as first part: [east, south, scale]\nexport const EASED = ' + JSON.stringify(res) + ';\n');
