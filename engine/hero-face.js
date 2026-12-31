// The hero's face: about thirty muscle shapes mixed into moods, over a constant undertow of blinks, glances and breath.
import * as THREE from 'three';
const { sin, max, min, abs, exp, random } = Math, V3 = THREE.Vector3, clamp = (v, a, b) => min(b, max(a, v)), both = (n, v) => ({ [n + 'L']: v, [n + 'R']: v });
export const MOODS = {
  calm: { press: .06, smile: .04 },
  smile: { smile: .62, cheeks: .22, part: .18, ...both('squint', .34), ...both('browOut', .12) },
  laugh: { smile: .8, cheeks: .42, open: .42, part: .3, ...both('squint', .7), ...both('browUp', .3), ...both('browIn', .15), ...both('nostril', .3) },
  surprise: { open: .5, pucker: .12, ...both('wide', .85), ...both('browUp', .95), ...both('browIn', .4) },
  angry: { ...both('browDown', .95), ...both('squint', .4), ...both('sneer', .55), ...both('nostril', .5), grimace: .32, press: .25, stretch: .15 },
  sad: { ...both('browIn', .9), ...both('squint', .25), frown: .6, lipUp: .3, press: .1 },
  smirk: { smile: .22, sneerR: .12, squintR: .3, browOutL: .55, browUpL: .3, press: .12 },
  wink: { smile: .5, cheeks: .2, blinkR: 1, browDownR: .3, squintR: .5, browUpL: .3 },
  effort: { ...both('browDown', .5), ...both('squint', .34), ...both('nostril', .6), open: .16, part: .4, stretch: .3 },
  strain: { ...both('browDown', .7), ...both('squint', .55), grimace: .5, stretch: .4, part: .5, ...both('nostril', .4) },
  wary: { ...both('browDown', .3), ...both('squint', .24), press: .22 },
  glare: { ...both('squint', .62), ...both('browDown', .42), cheeks: .14 },
};
const SYM = new Set(['smile', 'smirk']);

export function makeFace(H, parts, meshes, shade) {
  const live = ['face', 'brows', 'lashes', 'teeth', 'tongue'].map(n => ({ P: parts[n], pos: parts[n].pos.slice(), nor: meshes[n].geometry.attributes.normal.array.slice(), g: meshes[n].geometry, n })), names = [...new Set(live.flatMap(l => Object.keys(l.P.shapes)))];
  for (const l of live) { l.g.attributes.position.setUsage(THREE.DynamicDrawUsage); l.g.attributes.normal.setUsage(THREE.DynamicDrawUsage); l.dn = {}; }
  // how each shape turns the surface, worked out the first time it is used
  const bend = f => { const l = live[0], s = l.P.shapes[f]; if (!s) return null; const p = l.pos.slice(); for (let j = 0; j < s.i.length; j++) for (let c = 0; c < 3; c++) p[s.i[j] * 3 + c] += s.d[j * 3 + c] * 1e-5; const n = shade(l.P, p), at = [], d = []; for (let i = 0; i < n.length / 3; i++) { const x = n[i * 3] - l.nor[i * 3], y = n[i * 3 + 1] - l.nor[i * 3 + 1], z = n[i * 3 + 2] - l.nor[i * 3 + 2]; if (abs(x) + abs(y) + abs(z) > .01) { at.push(i); d.push(x, y, z); } } return { i: Uint16Array.from(at), d: Float32Array.from(d) }; };
  const w = {}, v = {}, last = {}; for (const n of names) w[n] = v[n] = last[n] = 0; let blink = 0, next = 1.5, gaze = new V3(), aim = new V3(), nextLook = 1, t = 0, mood = 'calm', hold = 0, idleNext = 5, seen = 0, chuckle = 0; const eyes = [meshes.eyeL, meshes.eyeR], a = new V3(), b = new V3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const face = { w, names, get mood() { return mood; },
    /** play an expression for some seconds */
    show(m, secs = 2.6) { mood = m; hold = secs; if (m === 'laugh') chuckle = secs; },
    set(m) { for (const n of names) w[n] = v[n] = 0; for (const n in m) w[n] = m[n]; apply(); },
    update(dt, s, gait, head, B, body) { t += dt; const S = gait.S; hold -= dt; chuckle -= dt; let m = MOODS[mood];
      if (hold <= 0) { mood = S.hit > .5 ? 'strain' : S.air > .5 ? (s.v.y < -9 ? 'surprise' : 'effort') : S.effort > .3 || S.sprint > .6 ? 'effort' : s.rain > .25 ? 'glare' : s.dark ? 'wary' : 'calm'; m = MOODS[mood];
        // standing about: a passing thought now and then, and a smile for whoever looks him in the face
        if (S.still > 1.5) { idleNext -= dt; a.copy(s.cam).sub(head); const near = a.length(); b.set(sin(S.yaw), 0, Math.cos(S.yaw)); seen = near < 3.2 && a.normalize().dot(b) > .72 ? seen + dt : 0; if (seen > 1.1 && seen - dt <= 1.1) face.show('smile', 2.8); else if (idleNext < 0) { idleNext = 6 + random() * 8; const o = ['smirk', 'wary', 'smile', 'surprise', 'sad']; face.show(o[random() * 3.4 | 0], 1.6 + random() * 1.4); if (mood === 'surprise') hold = .9; } } else seen = 0; }
      const goal = {}; for (const n of names) goal[n] = m[n] || 0; const br = sin(S.breath), eff = S.effort; if (goal.open !== undefined) goal.open += max(0, br) * (.05 + .24 * eff) * (eff > .12 ? 1 : 0); goal.part += .10 * eff; goal.nostrilL += max(0, -br) * (.10 + .5 * eff); goal.nostrilR += max(0, -br) * (.10 + .5 * eff); if (chuckle > 0) { const c = .5 + .5 * sin(t * 21); goal.open += c * .16; goal.cheeks += c * .10; }
      // tiny uneven movements keep it from looking like a mask
      goal.browInL += .05 * max(0, sin(t * .7)); goal.browOutR += .06 * max(0, sin(t * .43 + 2)); goal.press += .07 * max(0, sin(t * .31 + 1)) * (1 - eff);
      if (s.glare) { goal.squintL += .4 * s.glare; goal.squintR += .4 * s.glare; goal.browDownL += .25 * s.glare; goal.browDownR += .25 * s.glare; }
      for (const n of names) { if (n.startsWith('blink')) continue; const k = 95, c = 17; v[n] += ((clamp(goal[n], 0, 1.1) - w[n]) * k - v[n] * c) * dt; w[n] = clamp(w[n] + v[n] * dt, -.08, 1.15); }
      next -= dt; if (next < 0) { blink = 1; next = random() < .16 ? .28 : 1.6 + random() * 3.8; } blink = max(0, blink - dt / .17); const lid = blink > 0 ? sin(min(1, (1 - blink) * 1.0) * Math.PI) ** .7 : 0;
      // eyes: small jumps around the point of interest, leading the head
      nextLook -= dt; if (nextLook < 0) { nextLook = .35 + random() * 1.7; aim.set((random() - .5) * .16, (random() - .5) * .09, 0); if (random() < .2) aim.multiplyScalar(2.2); } const lead = clamp((S.look[0] * .28) * Math.PI / 180, -.42, .42); let ex = lead + aim.x, ey = clamp(S.look[1] * .25 * Math.PI / 180, -.25, .25) + aim.y;
      if (seen > .4) { B.head.worldToLocal(a.copy(s.cam)); a.sub(eyes[0].position).x += eyes[0].position.x; ex = clamp(Math.atan2(a.x, a.z), -.5, .5) + aim.x * .25; ey = clamp(Math.atan2(a.y, Math.hypot(a.x, a.z)), -.35, .35) + aim.y * .25; } gaze.x += (ex - gaze.x) * min(1, dt * 28); gaze.y += (ey - gaze.y) * min(1, dt * 28); const cross = seen > .4 ? .02 : .004;
      eyes[0].rotation.set(-gaze.y, gaze.x - cross, 0); eyes[1].rotation.set(-gaze.y, gaze.x + cross, 0); const down = clamp(-gaze.y * 1.1, 0, .35), up = clamp(gaze.y * .8, 0, .3); w.blinkL = clamp(max(lid, (goal.blinkL || 0), down) - up * .1, 0, 1); w.blinkR = clamp(max(lid, down) - up * .1, 0, 1); if (goal.blinkR) w.blinkR = max(w.blinkR, min(1, w.squintR * 2.2)); apply(); } };
  function apply() { let ch = 0; for (const n of names) ch = max(ch, abs(w[n] - last[n])); if (ch < .002) return; for (const n of names) last[n] = w[n];
    for (const l of live) { const p = l.g.attributes.position.array, N = l.g.attributes.normal.array; p.set(l.pos); if (l.n === 'face') N.set(l.nor); for (const n of names) { const k = w[n]; if (abs(k) < .003) continue; const s = l.P.shapes[n]; if (!s) continue; for (let j = 0, o = 0; j < s.i.length; j++) { const i = s.i[j] * 3; p[i] += s.d[o++] * 1e-5 * k; p[i + 1] += s.d[o++] * 1e-5 * k; p[i + 2] += s.d[o++] * 1e-5 * k; } if (l.n === 'face') { const d = l.dn[n] ||= bend(n); for (let j = 0, o = 0; j < d.i.length; j++) { const i = d.i[j] * 3; N[i] += d.d[o++] * k; N[i + 1] += d.d[o++] * k; N[i + 2] += d.d[o++] * k; } } } l.g.attributes.position.needsUpdate = true; if (l.n === 'face') l.g.attributes.normal.needsUpdate = true; } }
  return face; }
