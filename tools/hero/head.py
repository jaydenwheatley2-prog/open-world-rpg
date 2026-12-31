"""Sculpts the anime head: smooth cheeks, a pointed chin, a small sharp nose, ears and a slim neck.
Eyes, brows and mouth are not modelled; engine/hero.js draws them as ink on this surface.
All numbers are in head units (metres at size 1), measured from a point level with the eyes on the head's axis."""
import numpy as np
from scipy.interpolate import PchipInterpolator as curve
from base import *

EYE = JOINT('eye.L'); NECK = JOINT('neck01'); COLLAR = NECK[1] + .035
SIZE = 1.05 if GIRL else 1.06
O = np.array([0, EYE[1] + (.012 if GIRL else .024), JOINT('head')[2] + .010])        # where the head's own zero sits on the body
world = lambda p: p * SIZE + O

# height: half width seen from the front
WIDE = {-.118: 0, -.1165: .0085, -.112: .0155, -.100: .0275, -.085: .0395, -.065: .0525, -.045: .0608, -.02: .0665, .01: .0700, .045: .0745, .075: .0690, .095: .0530, .108: .0310, .1135: .0130, .115: 0}
if GIRL: WIDE = {-.112: 0, -.1108: .0080, -.107: .0145, -.096: .0265, -.082: .0395, -.063: .0535, -.045: .0622, -.02: .0680, .01: .0705, .045: .0740, .075: .0685, .095: .0530, .108: .0310, .1135: .0130, .115: 0}
LOW = min(WIDE)
# height: how far forward the profile reaches (without the nose), and how far back
FRONT = {LOW: .064, LOW + .006: .0765, LOW + .018: .0785, LOW + .033: .0768, -.074: .0795, -.062: .0795, -.045: .0812, -.02: .0800, 0: .0795, .02: .0838, .05: .0862, .075: .0780, .095: .0580, .108: .0320, .115: -.004}
BACK = {LOW: .056, LOW + .006: .044, LOW + .018: .028, LOW + .033: .008, -.070: -.018, -.058: -.045, -.040: -.066, -.01: -.084, .03: -.097, .06: -.093, .085: -.071, .105: -.036, .115: -.006}
NOSE = {-.070: 0, -.063: .02, -.0585: .25, -.0545: .92, -.051: 1, -.044: .80, -.030: .42, -.012: .14, .004: 0}
NOSE_OUT, NOSE_WIDE = (.0105, .0058) if GIRL else (.0130, .0064)
META = {}
JAW = .92 if GIRL else .935                          # everything below the eyes is drawn up by this much: smaller = a younger, shorter face


def f(t):
    k = sorted(t); g = curve(k, [t[i] for i in k]); return lambda y: g(np.clip(y, k[0], k[-1]))


WIDE, FRONT, BACK, NOSE = ({(y * JAW if y < 0 else y): v for y, v in t.items()} for t in (WIDE, FRONT, BACK, NOSE)); LOW *= JAW
w_, zf_, zb_, nose_ = f(WIDE), f(FRONT), f(BACK), f(NOSE)


def skull(y, a, detail=True):
    """Points at height y, turned a from straight ahead."""
    y, a = np.broadcast_arrays(y, a); zf, zb = zf_(y), zb_(y); m = zb + (zf - zb) * np.clip(.42 + (y + .06) * .6, .36, .50); s, c = np.sin(a), np.cos(a); e = 2 / (2.0 + .35 * np.clip((y + .07) / .05, 0, 1) * np.clip((.06 - y) / .03, 0, 1))
    x = w_(y) * np.sign(s) * np.abs(s) ** e; z = np.where(c > 0, m + (zf - m) * np.abs(c) ** e, m - (m - zb) * np.abs(c))
    if detail:
        front = np.clip(c * 3, 0, 1); z = z + front * NOSE_OUT * nose_(y) * np.exp(-np.abs(x / (NOSE_WIDE * (.75 + .45 * nose_(y)))) ** 1.7)
        z = z - front * .0032 * np.exp(-((np.abs(x) - .036) / .020) ** 2 - ((y + .001) / .013) ** 2) + front * .0012 * np.exp(-(x / .012) ** 2 - ((y + .083) / .004) ** 2)
    return np.stack([x, y, z], -1)


def grid(R, C, V=None):
    i = np.arange(R * C).reshape(R, C); j = np.roll(i, -1, 1); q = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def build(part):
    u = np.linspace(0, 1, 104); y = LOW + (.115 - LOW) * (.5 - .5 * np.cos(np.pi * u)) * .55 + (.115 - LOW) * u * .45
    t = np.arange(112) / 112 * 2 * np.pi; a = t - .62 * np.sin(t); Y, A = np.meshgrid(y, a, indexing='ij')
    p = skull(Y, A).reshape(-1, 3); I = grid(len(y), len(a)); n = normals(p, I); n *= np.sign((n * (p - [0, 0, .01])).sum(1).mean()); s = skull(Y, A, False).reshape(-1, 3)
    if np.einsum('ij,ij->', np.cross(p[I[:, 1]] - p[I[:, 0]], p[I[:, 2]] - p[I[:, 0]]), p[I].mean(1) - [0, 0, .01]) < 0: I = I[:, ::-1]
    n = normals(p, I); ball = normals(s, I); round_ = (p - [0, .0, -.01]) / [.075, .125, .10]; round_ /= np.linalg.norm(round_, axis=1, keepdims=True)
    soft = .16 * n + .20 * ball + .64 * round_; soft /= np.linalg.norm(soft, axis=1, keepdims=True)
    # how much each point follows the jaw
    jaw = np.clip((-.070 * JAW - p[:, 1]) / .015, 0, 1) * np.clip((p[:, 2] - .0) / .05, 0, 1); jaw = jaw * jaw * (3 - 2 * jaw)
    w = np.zeros((len(p), NB)); w[:, BONE['head']] = 1; parts = [(world(p), w, I, soft, n, p, np.stack([jaw, np.ones(len(p)), np.ones(len(p)), jaw * 0], 1))]
    # ears: a raised rim round a shallow bowl, front edge against the head, back edge standing off
    r = np.array([.0, .2, .4, .55, .66, .76, .86, .94, 1.0]); th = np.arange(36) / 36 * 2 * np.pi; rr, tt = np.meshgrid(r, th, indexing='ij'); size = .93 if GIRL else 1
    lift = np.interp(rr, r, [.0035, .0032, .0040, .0068, .0098, .0112, .0100, .0060, -.004]); v_ = np.cos(tt); h_ = np.sin(tt)                       # v up, h towards the back
    ey = -.0125 + v_ * rr * .0300 * size; ez = (.0010 + h_ * rr * (.0150 + .0040 * v_) - v_ * rr * .0050) * 1; ex = .0655 + lift + np.clip(h_ * rr + .5, 0, 2) * .0062
    for sg in (1, -1):
        q = np.stack([ex * sg, ey, ez], -1).reshape(-1, 3); i = grid(len(r), 36); m = normals(q, i)
        if (m[:, 0] * sg).sum() < 0: i = i[:, ::-1]; m = -m
        side = m * .35 + [sg * .8, .1, .3]; side /= np.linalg.norm(side, axis=1, keepdims=True); w = np.zeros((len(q), NB)); w[:, BONE['head']] = 1; parts.append((world(q), w, i, side, m, q, np.stack([0 * rr, .7 + 0 * rr, 0 * rr, .5 * (rr < .6)], -1).reshape(-1, 4)))
    # neck: from the collar up into the head
    K = 40; H = np.linspace(COLLAR - .05, O[1] - .015, 18); th = np.arange(K) / K * 2 * np.pi; rx, rz = (.045, .046) if GIRL else (.053, .054); R = []
    for j, yy in enumerate(H):
        v = j / (len(H) - 1); k = 1 + .30 * np.clip(1 - v * 3.2, 0, 1) ** 2; z = NECK[2] + (O[2] - .012 - NECK[2]) * min(v * 1.25, 1) + .004; R.append(np.stack([np.sin(th) * rx * k, np.full(K, yy), z + np.cos(th) * rz * k], 1))
    p = np.array(R).reshape(-1, 3); I = grid(len(H), K); n = normals(p, I)
    if ((p - p.mean(0)) * [1, 0, 1] * n).sum() < 0: I = I[:, ::-1]; n = -n
    v = np.clip((p[:, 1] - H[0]) / (H[-1] - H[0]), 0, 1); w = np.zeros((len(p), NB)); b = ['neck01', 'neck02', 'neck03', 'head']; at = np.clip(v * 3.6 - .3, 0, 3)
    for j, nme in enumerate(b): w[:, BONE[nme]] = np.clip(1 - np.abs(at - j), 0, 1)
    parts.append((p, w, I, n, n, np.full((len(p), 3), -9.), np.stack([0 * v, np.clip(v * 6 - .8, 0, 1), 0 * v, np.clip((v - .30) / .4, 0, 1)], 1)))
    off = np.cumsum([0] + [len(q[0]) for q in parts]); cat = lambda k: np.concatenate([q[k] for q in parts])
    part('head', 'face', dict(P=cat(0), W=cat(1), I=np.concatenate([q[2] + o for q, o in zip(parts, off)]), N=cat(3), S=cat(4), T=cat(5), A=cat(6)))
    META.update(at=[round(float(x), 4) for x in O], size=SIZE, jaw=JAW, arms=.24 if GIRL else .13, who=WHO)
