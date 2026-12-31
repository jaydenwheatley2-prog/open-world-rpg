// What the background workers can be asked for.
import { run } from '../gen.js';
import { buildHouse } from './houses.js';
import { buildBlock, blockBuffers } from './block.js';
import { layTown } from './plan.js';
import { buffers } from './kit.js';
export function work(W, m) { if (m.t === 'block') { const o = buildBlock(m.list); return [{ id: m.id, ...o }, blockBuffers(o)]; } if (m.t === 'house') { const o = buildHouse(m.rec, m.fine); return [{ id: m.id, ...o }, [...buffers(o.ex), ...(o.gl ? buffers(o.gl) : []), ...(o.sh ? buffers(o.sh) : [])]]; } if (m.t === 'town') { const o = layTown(W, m.s); o.id = m.id; return [o, [o.mask.buffer, o.wall.buffer]]; } return run(W, m); }
