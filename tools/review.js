// Writes ASSET_REVIEW.md: one row for every model in the game, so nothing can be forgotten. node tools/review.js
// Scores are judgements made by eye from pictures taken in the game: Shape, Detail, Materials, Fantasy feel, Realism, Consistency (1-5).
import fs from 'node:fs';
import { createWorld, decodeHeights, REGIONS } from '../world.js';
import { buildSettlements } from '../cities.js';
import { PROPS, prop } from '../town/props.js';
import { WALLED, MIDDLE, parts } from '../town/furniture.js';
const at = new URL('../', import.meta.url), D = JSON.parse(fs.readFileSync(new URL('data/world.json', at))), { settlements } = buildSettlements(createWorld(await decodeHeights(D.h), D));
// name: [scores before, note, scores after (if remade), what was done]
const S = JSON.parse(fs.readFileSync(new URL('tools/review.json', at)));
const rows = [], sec = [], cut = s => s ? s.split('').join(' \\| ').replaceAll(' \\| ', ' / ') : '–';
let bad = 0, ok = 0, unseen = 0; const row = (kind, id, label = id, extra = '') => { const e = S[kind + ':' + id] || S[kind + ':*'] || [null, 'Not looked at closely yet']; const [a, note, b, done] = e, now = b || a, low = now && /[123]/.test(now); const st = !now ? 'To look at' : b ? (low ? 'Improved, more to do' : 'Done') : low ? 'To improve' : 'Good'; if (!now) unseen++; else if (low) bad++; else ok++; rows.push(`| ${label}${extra} | ${cut(a)} | ${note} | ${b ? cut(b) : ''} | ${done || ''} | ${st} |`); };
const head = (t, intro = '') => rows.push('', `## ${t}`, '', ...(intro ? [intro, ''] : []), '| Model | Before | What is wrong or right | After | What was done | State |', '|---|---|---|---|---|---|');
const of = t => settlements.filter(s => s.type === t), R = s => ` (${REGIONS[s.k]?.name || s.k})`;
head('Cities', 'Scored as a whole: houses, walls, castle and great buildings together.'); for (const s of of('city')) row('city', s.id, s.name || s.id, R(s));
head('Villages', 'Villages use the houses of their region.'); for (const s of of('village')) row('village', s.id, s.name || s.id, R(s));
head('Landmarks, ruins and castles'); for (const s of of('landmark')) row('landmark', s.id, s.name || s.id, R(s));
head('Bridges'); for (const s of of('bridge')) row('bridge', s.parts.length > 40 ? 'walk' : 'stone', s.id, s.parts.length > 40 ? ' (plank walkway)' : ' (stone)');
head('House parts'); for (const k of S.lists.house) row('house', k);
head('Furniture and indoor things'); for (const k of [...new Set([...Object.keys(WALLED), ...Object.keys(MIDDLE), ...Object.keys(parts).filter(k => typeof parts[k] === 'function')])]) row('furniture', k);
head('Street and village props', 'Triangle counts are for the full-detail version.'); for (const k in PROPS) row('prop', k, k, ` (${(prop(k).I.length / 3).toLocaleString('en')} tris)`);
head('Trees and large plants'); for (const k of S.lists.plant) row('plant', k);
head('Grass, flowers and small things on the ground'); for (const k of S.lists.small) row('small', k);
head('Sculpted models'); for (const k of S.lists.sculpt) row('sculpt', k);
head('Simple shapes used to build landmarks and great buildings'); for (const k of S.lists.shape) row('shape', k);
head('Hero, hair, clothes and gear'); for (const k of S.lists.hero) row('hero', k);
head('Terrain and water'); for (const k of S.lists.land) row('land', k);
head('Sky, weather and magic'); for (const k of S.lists.sky) row('sky', k);
head('Not in the game yet', 'These were on the list to review, but the game has none of them so far.'); for (const k of S.lists.none) rows.push(`| ${k} | | Does not exist in the game | | | Nothing to review |`);
const top = `# Asset review\n\nEvery model in the game, one row each. This file is written by \`node tools/review.js\` from the game's own lists, so a model cannot be left out. The scores live in \`tools/review.json\`.\n\nScores are in this order: **Shape / Detail / Materials / Fantasy feel / Realism / Consistency**, each from 1 (poor) to 5 (excellent). They are judgements by eye from pictures taken in the game, not measurements. Anything under 4 in any column is to be improved.\n\n| State | Rows |\n|---|---|\n| Good or done (4 or more everywhere) | ${ok} |\n| To improve | ${bad} |\n| Not looked at closely yet | ${unseen} |\n| **Total** | **${ok + bad + unseen}** |\n\n## Triangle budgets for new models\n\n| Kind | Close up | Middle distance | Far |\n|---|---|---|---|\n| Landmark creature (dragon) | 18,000 | 5,000 | 1,000 |\n| Great tree | 8,000 | 500 | one picture (2) |\n| Small plant | 600 a clump | 200 | none |\n| Standing stone | 1,500 | 350 | 200 |\n| Boulder | 1,400 | 250 | 130 |\n| Small prop | 1,500 | 400 | not drawn |\n| House | 25,000 | 3,000 | 300 |\n\nTextures: new models use the textures already loaded, so they add no download except \`data/models.bin\` (about 0.8 MB).\n`;
fs.writeFileSync(new URL('ASSET_REVIEW.md', at), top + rows.join('\n') + '\n'); console.log({ ok, bad, unseen });
