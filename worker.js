import { createWorld } from './world.js';
import { run } from './gen.js';
let W; onmessage = e => { if (e.data.init) { W = createWorld(e.data.H, e.data.data); postMessage({ ready: 1 }); return; } const [r, t] = run(W, e.data); postMessage(r, t); };
