import numpy as np
from base import *
HAIR = (.062, .030, .014)
EYE = JOINT('eye.L'); C = np.array([0, EYE[1] + .035, JOINT('head')[2] + .015])


def scalp(p):
    """How far inside the hairline a point lies, in metres (negative = bare skin)."""
    x, y, z = np.abs(p[:, 0]), p[:, 1] - EYE[1], p[:, 2] - C[2]
    front = z > .0; a = np.clip(x / .062, 0, 1); line = .074 - .010 * np.exp(-(x / .016) ** 2) + .003 * np.exp(-((x - .042) / .014) ** 2) - np.clip((x - .046) / .026, 0, 1) * .070
    f = y - line                                                    # above the brow
    ear = -.018; side = np.where(z > -.012, y - (.0 + (z + .012) * .9), np.where(z > -.045, y + .012 + (z + .045) * -.25, y + .085))
    return np.where(z > .045, f, np.where(z > -.0, np.maximum(np.minimum(f + (.045 - z) * .35, side + .03), np.minimum(side, y + .03)), side))


def grow(cloth, seed=11):
    """Strand cards combed back from the brow, over the ears and down to the shoulders. cloth = points the hair must lie on."""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed); f = np.nonzero(REGION[QUADS].min(1) <= 1)[0]; t, _ = tris(f); sc = scalp(P); ce = P[t].mean(1); ok = (sc[t].min(1) > -.004) & (ce[:, 1] > EYE[1] - .1); t = t[ok]
    area = np.linalg.norm(np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]), axis=1); n = 16000; pick = r.choice(len(t), n, p=area / area.sum()); u, v = r.random((2, n)); k = u + v > 1; u[k], v[k] = 1 - u[k], 1 - v[k]
    root = P[t[pick, 0]] * (1 - u - v)[:, None] + P[t[pick, 1]] * u[:, None] + P[t[pick, 2]] * v[:, None]; nor = BN[t[pick]].mean(1); d_in = scalp(root); keep = d_in > .001; root, nor, d_in = root[keep], nor[keep], d_in[keep]
    # evenly spread roots, a little denser along the hairline
    order = r.permutation(len(root)); chosen = []; grid = {}
    for i in order:
        gap = .0040 if d_in[i] < .009 else .0056 if d_in[i] < .02 else .0080; c = tuple((root[i] // .01).astype(int)); near = [j for a in (-1, 0, 1) for b in (-1, 0, 1) for g in (-1, 0, 1) for j in grid.get((c[0] + a, c[1] + b, c[2] + g), ())]
        if all(np.linalg.norm(root[i] - root[j]) > gap for j in near): chosen.append(i); grid.setdefault(c, []).append(i)
    root, nor, d_in = root[chosen], nor[chosen], d_in[chosen]; m = len(root)
    hd = np.nonzero((np.arange(len(P)) < 13380) & (REGION <= 2) & (P[:, 1] > NECK_Y - .15))[0]; HT = cKDTree(P[hd]); CT = cKDTree(cloth[0]); layer = r.random(m); side = np.sign(root[:, 0] + r.normal(size=m) * .002); front = np.clip((root[:, 2] - C[2]) / .08, 0, 1) * np.clip((root[:, 1] - EYE[1] - .03) / .03, 0, 1)
    # locks: roots share a combing direction and drift together towards the tips
    seeds = root[r.choice(m, 95, replace=False)]; lock = cKDTree(seeds * [1, 1, .8]).query(root * [1, 1, .8])[1]; lj = r.normal(size=(95, 3)); lw = r.uniform(0, 6.28, 95)
    loose = (front > .55) & (np.abs(root[:, 0]) > .012) & (np.abs(root[:, 0]) < .045) & (d_in < .012) & (r.random(m) < .11)
    L = np.where(root[:, 2] < C[2] - .02, .30, .33) + .05 * r.normal(size=m) * .6 + .03 * lj[lock, 0]; L -= np.clip((EYE[1] - .02 - root[:, 1]) / .08, 0, 1) * .16; L = np.maximum(L, .10); L[loose] = r.uniform(.12, .17, loose.sum())
    S = 12; wt = np.array([.22, .3, .45, .7, .95] + [1.2] * 7); wt /= wt.sum(); cum = np.r_[0, np.cumsum(wt)]; seg = None; path = [root + nor * .0012]; tan = []; h0 = .0015 + .0085 * layer; p = root.copy()
    back = np.array([0, .10, -1.]); up_ = lambda q: np.stack([np.zeros(m), 1.1 * np.clip(q[:, 2], 0, 1), np.zeros(m)], 1); d = nor * .75 + back + up_(nor) + np.stack([side * .28 * (1 - front), np.zeros(m), np.zeros(m)], 1); d[loose] = nor[loose] * .8 + np.stack([side * .30, np.full(m, .25), np.full(m, .1)], 1)[loose]; d /= np.linalg.norm(d, axis=1, keepdims=True); outn = [nor]
    for s in range(S):
        a = cum[s + 1]; seg = L * wt[s]; dist, i = HT.query(p, 6); w = 1 / (dist + .003) ** 2; w /= w.sum(1, keepdims=True); hn = (BN[hd][i] * w[..., None]).sum(1); hn /= np.linalg.norm(hn, axis=1, keepdims=True); hp = (P[hd][i] * w[..., None]).sum(1); h = ((p - hp) * hn).sum(1)
        lift = h0 * np.sin(np.pi * min(a * 1.1 + .15, 1)) ** .6 + .004 + .008 * np.exp(-((p[:, 1] - EYE[1] - .09) / .05) ** 2) * front * (a < .6)
        g = np.array([0, -1., 0]) * (.12 + .60 * a) * np.clip(1.15 - 1.3 * front * (a < .45), 0, 1)[:, None] * np.where(p[:, 2] < C[2] - .03, 1.25, .85)[:, None]; comb = (back + up_(hn)) * (.40 * (1 - a) ** 1.2) + np.stack([-side * .10 * (p[:, 2] < C[2] - .06), np.zeros(m), np.zeros(m)], 1)
        wave = np.stack([np.cos(lw[lock] + a * 7), np.zeros(m), np.sin(lw[lock] + a * 7)], 1) * .10 * a + lj[lock] * .045 * a + r.normal(size=(m, 3)) * .025
        comb[loose] = np.stack([side * .10 * (a < .4), np.zeros(m), -.03 * np.ones(m)], 1)[loose]; g[loose] *= 2.6
        nd = d * (1.6 if s < 3 else .8) + g + comb + wave; nd -= hn * np.minimum(0, (nd * hn).sum(1) + .02)[:, None] * np.where(h < .02, .9, 0)[:, None]; nd += hn * np.clip((lift - h) / .010, -.6, 1.6)[:, None] * np.where(h < .05, 1, 0)[:, None] * .5; nd /= np.linalg.norm(nd, axis=1, keepdims=True); d = nd; q = p + d * seg[:, None]
        dist, i = HT.query(q, 6); w = 1 / (dist + .003) ** 2; w /= w.sum(1, keepdims=True); hn = (BN[hd][i] * w[..., None]).sum(1); hn /= np.linalg.norm(hn, axis=1, keepdims=True); hh = ((q - (P[hd][i] * w[..., None]).sum(1)) * hn).sum(1); floor = .0050 + h0 * .55; q += hn * np.where(hh < .06, np.maximum(0, floor - hh), 0)[:, None]
        dist, i = CT.query(q, 5); cn = cloth[1][i].mean(1); cn /= np.linalg.norm(cn, axis=1, keepdims=True); hh = ((q - cloth[0][i].mean(1)) * cn).sum(1); near = dist[:, 0] < .06; q += cn * np.where(near, np.maximum(0, .006 + .012 * layer - hh), 0)[:, None]; hn = np.where((near & (hh < .03))[:, None], cn, hn)
        # drift towards the middle of the lock
        cen = np.zeros((95, 3)); cnt = np.zeros(95); np.add.at(cen, lock, q); np.add.at(cnt, lock, 1); cen /= np.maximum(cnt, 1)[:, None]; q += (cen[lock] - q) * (.10 * a * ~loose)[:, None] * np.clip(1 - np.linalg.norm(cen[lock] - q, axis=1) / .05, 0, 1)[:, None]
        path.append(q); p = q; outn.append(hn)
    X = np.array(path).transpose(1, 0, 2); H = np.array(outn).transpose(1, 0, 2)
    for _ in range(2): X[:, 1:-1] = .5 * X[:, 1:-1] + .25 * (X[:, 2:] + X[:, :-2])
    for k in range(1, S + 1):
        dist, i = HT.query(X[:, k], 6); w = 1 / (dist + .003) ** 2; w /= w.sum(1, keepdims=True); hn = (BN[hd][i] * w[..., None]).sum(1); hh = ((X[:, k] - (P[hd][i] * w[..., None]).sum(1)) * hn).sum(1); X[:, k] += hn * np.where(hh < .06, np.maximum(0, .0042 + .4 * h0 - hh), 0)[:, None]
    T = np.gradient(X, axis=1); T[:, 0] = X[:, 1] - X[:, 0]; T /= np.linalg.norm(T, axis=2, keepdims=True); W = np.cross(T, H); W /= np.maximum(np.linalg.norm(W, axis=2, keepdims=True), 1e-6); roll = r.normal(size=m) * .32; N = np.cross(W, T); W = W * np.cos(roll)[:, None, None] + N * np.sin(roll)[:, None, None]; N = np.cross(W, T); N *= np.sign((N * H).sum(2, keepdims=True))
    s = cum; wide = np.where(loose, .0045, np.where(d_in < .009, .0052, .0085 + .0045 * (1 - layer)))[:, None] * (np.minimum(1, .55 + s * 3) * (1 - .55 * s ** 2.2)); col = r.integers(0, 8, m); flip = r.random(m) < .5
    V = np.stack([X - W * wide[..., None], X + N * (wide * .22)[..., None], X + W * wide[..., None]], 2); U = np.stack([(col + np.where(flip, .97, .03))[:, None].repeat(S + 1, 1), (col + .5)[:, None].repeat(S + 1, 1), (col + np.where(flip, .03, .97))[:, None].repeat(S + 1, 1)], 2) / 8
    VV = np.broadcast_to((1 - s)[None, :, None], U.shape); tint = r.normal(size=m) * .5 + lj[lock, 1] * .5; NN = N[:, :, None] * .45 + H[:, :, None] * .75; NN = np.concatenate([NN - W[:, :, None] * .35, NN, NN + W[:, :, None] * .35], 2); NN /= np.linalg.norm(NN, axis=3, keepdims=True)
    A = np.stack([np.broadcast_to(s[None, :, None], U.shape), np.broadcast_to(tint[:, None, None], U.shape), np.broadcast_to(layer[:, None, None], U.shape), np.broadcast_to(L[:, None, None], U.shape)], -1); TT = np.repeat(T[:, :, None], 3, 2)
    i = np.arange(m * (S + 1) * 3).reshape(m, S + 1, 3); q = np.concatenate([np.stack([i[:, :-1, c], i[:, :-1, c + 1], i[:, 1:, c + 1], i[:, 1:, c]], -1).reshape(-1, 4) for c in (0, 1)]); o = np.argsort(-np.repeat(layer, S * 1), kind='stable')
    p = V.reshape(-1, 3); w = np.zeros((len(p), NB)); low = np.clip((EYE[1] - .11 - p[:, 1]) / .12, 0, 1) * .75 * np.broadcast_to(s[None, :, None], U.shape).ravel(); w[:, BONE['head']] = 1 - low; w[:, BONE['spine01']] = low * .7; w[:, BONE['neck01']] = low * .3
    print('hair cards', m); return dict(P=p, W=w, N=NN.reshape(-1, 3), T=TT.reshape(-1, 3), A=A.reshape(-1, 4), UV=np.stack([U.ravel(), VV.ravel()], 1), I=np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]))


NECK_Y = JOINT('neck01')[1]
