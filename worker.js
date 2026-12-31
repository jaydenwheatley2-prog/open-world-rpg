import { createWorld } from './world.js';
import { work } from './town/work.js';
let W; onmessage = e => { if (e.data.init) { W = createWorld(e.data.H, e.data.data); postMessage({ ready: 1 }); return; } const [r, t] = work(W, e.data); postMessage(r, t); };
