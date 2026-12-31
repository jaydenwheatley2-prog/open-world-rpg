// The hero's face: a handful of drawing controls (lids, brows, mouth) mixed into moods, over a constant undertow of blinks,
// glances and breath. The shapes themselves are drawn by the face material in hero.js.
import * as THREE from 'three';
const { sin, max, min, abs, exp, random } = Math, V3 = THREE.Vector3, clamp = (v, a, b) => min(b, max(a, v)), both = (n, v) => ({ [n + 'L']: v, [n + 'R']: v });
// wide / squint: lids further apart / lower lid up; happy: closed lids arch upwards; shut: lids closed; brow: raised (+) or lowered (-);
// slant: brows angry (+) or worried (-); open, round, width, teeth: the mouth; smile: corners up (+) or down (-); skew: one corner up; blush
export const MOODS = {
  calm: { smile: -.04 },
  smile: { smile: .85, blush: .45, width: .12, ...both('squint', .30), ...both('brow', .30), ...both('slant', -.15) },
  laugh: { smile: .75, open: .85, teeth: 1, width: .25, blush: .8, happy: 1, ...both('shut', 1), ...both('brow', .7), ...both('slant', -.25) },
  surprise: { open: .55, round: .9, ...both('wide', 1), ...both('brow', 1.1), ...both('slant', -.2) },
  angry: { smile: -.75, open: .34, teeth: 1, width: .22, ...both('squint', .25), ...both('brow', -.75), ...both('slant', 1.1) },
  sad: { smile: -.8, width: -.15, ...both('squint', .1), ...both('shut', .22), ...both('brow', .35), ...both('slant', -1.15) },
  smirk: { smile: .35, skew: .8, browL: .65, browR: -.15, slantR: .3, squintR: .3 },
  wink: { smile: .8, open: .42, teeth: 1, happy: 1, shutR: 1, blush: .4, browL: .55, browR: -.1 },
  effort: { open: .20, teeth: .6, ...both('squint', .25), ...both('brow', -.3), ...both('slant', .55) },
  strain: { open: .30, teeth: 1, width: .25, smile: -.4, ...both('squint', .5), ...both('shut', .25), ...both('brow', -.55), ...both('slant', .8) },
  wary: { smile: -.2, ...both('squint', .25), ...both('brow', -.3), ...both('slant', .4) },
  glare: { ...both('squint', .55), ...both('shut', .25), ...both('brow', -.5), ...both('slant', .35) },
};
export const CONTROLS = ['wideL', 'wideR', 'squintL', 'squintR', 'shutL', 'shutR', 'browL', 'browR', 'slantL', 'slantR', 'happy', 'open', 'round', 'width', 'teeth', 'smile', 'skew', 'blush'];

export function makeFace(H, ink) {
  const w = {}, v = {}, names = CONTROLS; for (const n of names) w[n] = v[n] = 0; let blink = 0, next = 1.5, gaze = new V3(), aim = new V3(), nextLook = 1, t = 0, mood = 'calm', hold = 0, idleNext = 5, seen = 0, chuckle = 0; const a = new V3(), b = new V3();
  const h = H.bones.find(b => b.n === 'head').h, eye = new V3(H.head.at[0] - h[0], H.head.at[1] - h[1], H.head.at[2] - h[2]);
  const face = { w, names, get mood() { return mood; },
    /** play an expression for some seconds */
    show(m, secs = 2.6) { mood = m; hold = secs; if (m === 'laugh') chuckle = secs; },
    set(m) { for (const n of names) { w[n] = m[n] || 0; v[n] = 0; } gaze.set(0, 0, 0); apply(0); },
    update(dt, s, gait, head, B) { t += dt; const S = gait.S; hold -= dt; chuckle -= dt; let m = MOODS[mood];
      if (hold <= 0) { mood = S.hit > .5 ? 'strain' : S.air > .5 ? (s.v.y < -9 ? 'surprise' : 'effort') : S.effort > .3 || S.sprint > .6 ? 'effort' : s.rain > .25 ? 'glare' : s.dark ? 'wary' : 'calm'; m = MOODS[mood];
        // standing about: a passing thought now and then, and a smile for whoever looks them in the face
        if (S.still > 1.5) { idleNext -= dt; a.copy(s.cam).sub(head); const near = a.length(); b.set(sin(S.yaw), 0, Math.cos(S.yaw)); seen = near < 3.2 && a.normalize().dot(b) > .72 ? seen + dt : 0; if (seen > 1.1 && seen - dt <= 1.1) face.show('smile', 2.8); else if (idleNext < 0) { idleNext = 6 + random() * 8; const o = ['smirk', 'wary', 'smile', 'surprise']; face.show(o[random() * 3.4 | 0], 1.6 + random() * 1.4); if (mood === 'surprise') hold = .9; } } else seen = 0; }
      const goal = {}; for (const n of names) goal[n] = m[n] || 0; if (mood === 'calm') goal.smile += H.head.who === 'girl' ? .5 : .12; const br = sin(S.breath), eff = S.effort; goal.open += max(0, br) * .22 * eff * (eff > .12 ? 1 : 0); goal.blush += .35 * eff; if (chuckle > 0) goal.open += (.5 + .5 * sin(t * 21)) * .2 - .1;
      goal.browL += .08 * sin(t * .7) * (1 - eff); goal.browR += .08 * sin(t * .7 + .3) * (1 - eff); if (s.glare) { goal.squintL += .35 * s.glare; goal.squintR += .35 * s.glare; }
      for (const n of names) { const k = 150, c = 20; v[n] += ((clamp(goal[n], -1.2, 1.2) - w[n]) * k - v[n] * c) * dt; w[n] = clamp(w[n] + v[n] * dt, -1.3, 1.3); }
      next -= dt; if (next < 0) { blink = 1; next = random() < .16 ? .28 : 1.6 + random() * 3.8; } blink = max(0, blink - dt / .17); const lid = blink > 0 ? sin((1 - blink) * Math.PI) ** .7 : 0;
      // eyes: small jumps around the point of interest, leading the head
      nextLook -= dt; if (nextLook < 0) { nextLook = .35 + random() * 1.7; aim.set((random() - .5) * .16, (random() - .5) * .09, 0); if (random() < .2) aim.multiplyScalar(2.2); } let ex = clamp((S.look[0] * .28) * Math.PI / 180, -.42, .42) + aim.x, ey = clamp(S.look[1] * .25 * Math.PI / 180, -.25, .25) + aim.y;
      if (seen > .4) { B.head.worldToLocal(a.copy(s.cam)); a.sub(eye); ex = clamp(Math.atan2(a.x, a.z), -.5, .5) + aim.x * .2; ey = clamp(Math.atan2(a.y, Math.hypot(a.x, a.z)), -.35, .35) + aim.y * .2; } gaze.x += (ex - gaze.x) * min(1, dt * 28); gaze.y += (ey - gaze.y) * min(1, dt * 28);
      apply(lid); },
    /** where the camera is, seen from the head: moves the irises a little so that the eyes look deep */
    watch(cam, B) { B.head.worldToLocal(ink.uCamL.value.copy(cam)).sub(eye).divideScalar(H.head.size); } };
  function apply(lid) { const c = v => clamp(v, 0, 1), I = ink; I.uLidL.value.set(c(max(lid, w.shutL)), c(w.squintL), c(w.happy), w.wideL); I.uLidR.value.set(c(max(lid, w.shutR)), c(w.squintR), c(w.happy), w.wideR); I.uBrows.value.set(w.browL, w.slantL, w.browR, w.slantR); I.uMouth.value.set(max(0, w.open), w.smile, w.width, c(w.round)); I.uMore.value.set(c(w.teeth), w.skew, c(w.blush), 0); I.uGaze.value.set(gaze.x, gaze.y); }
  return face; }
