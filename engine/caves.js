// Natural caves: openings in cliffs that were already there. The height map is not changed. The ground shader leaves a gap
// at the nearest mouth, and a rock-lined passage is drawn behind it. Each entry: x, z, floor height, direction into the hill.
import * as THREE from 'three';
import { noise, rng } from '../world.js';
import { U, lit } from './air.js';
import { MATS } from './ground.js';
import { CAVES, LEN, bend } from './cavemap.js';
export { CAVES, inCave } from './cavemap.js';
export function makeCaves(scene, W, plants) {
  const mat = lit({ side: THREE.BackSide }, { key: 'cave', head: 'attribute vec2 aE;varying vec2 vE;varying vec3 vNw;', end: 'vE=aE;vNw=normal;' }, { key: 'cave', head: MATS + 'varying vec2 vE;varying vec3 vNw;vec3 Nw;float rgh_;', color: `if(vE.x<-.1)discard;Nw=-normalize(vNw);vec3 w=pow(abs(Nw),vec3(4.));w/=w.x+w.y+w.z;vec3 p=vW/4.6,dx=dFdx(p),dy=dFdy(p);float fl=smoothstep(.55,.85,Nw.y);Mt a=tapM(4.,p.zy,dx.zy,dy.zy),b=tapM(9.,p.xz*1.7,dx.xz*1.7,dy.xz*1.7),d=tapM(4.,p.xy,dx.xy,dy.xy),e=tapM(4.,p.xz,dx.xz,dy.xz);vec3 yc=mix(e.c,b.c,fl);vec3 c=a.c*w.x+yc*w.y+d.c*w.z;Nw=normalize(Nw+vec3(d.n.x*w.z,0.,a.n.x*w.x)+vec3(0.,a.n.y*w.x+d.n.y*w.z,0.)*.8+vec3(b.n.x,0.,b.n.y)*w.y);rgh_=mix(.8,.35,smoothstep(.4,.7,texture2D(uNoise,vW.xz/7.+vW.y/5.).r));float ms=smoothstep(.5,.75,texture2D(uNoise,vW.zy/3.+vW.x/4.).g)*smoothstep(9.,1.,vE.y);c=mix(c*.75,vec3(.05,.075,.02),ms*.7);diffuseColor.rgb=c;ao_=exp(-max(vE.y-1.,0.)/6.5);`, normal: 'normal=normalize((viewMatrix*vec4(Nw,0.)).xyz);', rough: 'roughnessFactor=rgh_;' });
  for (const c of CAVES) { const S = 60, K = 26, p = [], e = [], ix = []; for (let i = 0; i <= S; i++) for (let k = 0; k <= K; k++) { const u = -2 + (LEN + 2) * i / S, t = k / K * 6.2832, end = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(u - LEN + 6, 0) / 6, 2))), n = noise(u * .45 + c.x, Math.cos(t) * 1.7 + 5) * .8 + noise(u * 1.3, Math.sin(t) * 2.4 + t) * .3, r = (3.4 + n) * Math.max(end, .02), v = bend(u) + Math.cos(t) * r, y = Math.max(1.3 + Math.sin(t) * r * 1.02, .12 * noise(u * 1.1, v * 1.1)), x = c.x + c.ux * u - c.uz * v, z = c.z + c.uz * u + c.ux * v; p.push(x, c.y + y, z); e.push(W.height(x, z) - c.y - y, u); if (i < S && k < K) { const a = i * (K + 1) + k; ix.push(a, a + K + 1, a + 1, a + 1, a + K + 1, a + K + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 2)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; c.g = new THREE.Group(); c.g.add(m); const r = rng(Math.abs(c.x) | 0);
    // fallen blocks frame the mouth and lie about in front of it
    const rock = (u, v, s, up) => { const x = c.x + c.ux * u - c.uz * v, z = c.z + c.uz * u + c.ux * v, q = new THREE.Mesh(plants.MODELS[['rockA', 'rockB', 'rockC'][r() * 3 | 0]].lod[0].wood, plants.rockMat); q.position.set(x, up == null ? W.height(x, z) - s * .25 : c.y + up, z); q.rotation.set(r() * 6, r() * 6, r() * 6); q.scale.setScalar(s); q.castShadow = q.receiveShadow = true; c.g.add(q); };
    for (const s of [-1, 1]) { rock(1.2, s * 4.1, 1.9 + r()); rock(-.8, s * (4.3 + r()), 1 + r() * .7); rock(-3 - r() * 4, s * (2.8 + r() * 3), .4 + r() * .6); } for (let i = 0; i < 6; i++) rock(-1 + r() * 15, (r() < .5 ? -1 : 1) * (1.9 + r() * .7), .25 + r() * .4, .05);
    c.g.visible = false; scene.add(c.g); }
  return { update(p) { let best = null, bd = 1200; for (const c of CAVES) { const d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z); c.g.visible = d < 1200; if (d < bd) { bd = d; best = c; } } if (best) { U.uCave.value.set(best.x, best.y, best.z, 1); U.uCaveD.value.set(best.ux, best.uz); } else U.uCave.value.w = 0; } };
}
