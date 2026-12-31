"""Tailors the clothes around the body: cut from its surface, let out, smoothed so the cloth hangs, then hemmed, belted and buckled."""
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.spatial import ConvexHull, cKDTree
from base import *

LEATHER, WOOL, LINEN, METAL, SUEDE, TRIM, WOOD = range(7)
hexa = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2
# main colours of the two outfits
PAINT = dict(cloth='#a8324a', leather='#7d4a34', dark='#4a2c2a', shirt='#fff4e2', legs='#4b4450', boot='#6b3d2c', gem='#3fb6a8') if GIRL else dict(cloth='#2f7a58', leather='#96592f', dark='#4b3024', shirt='#fbf0da', legs='#4a4a55', boot='#6e4427', gem='#e8743b')
GREEN, HIDE, DARK, CREAM, BROWN, BOOT, GEM = (hexa(PAINT[k]) for k in ('cloth', 'leather', 'dark', 'shirt', 'legs', 'boot', 'gem')); STEEL, BRASS, GOLD = map(hexa, ('#c9d2de', '#e0ab4e', '#e0ab4e'))
mid, REG = P[QUADS].mean(1), REGION[QUADS].min(1)
J = {n: HEADS[i] for n, i in BONE.items()}; J2 = {n: TAILS[i] for n, i in BONE.items()}
NECK, WRIST, ELBOW, KNEE, ANKLE, SHOULDER = J['neck01'], J['wrist.L'], J['lowerarm01.L'], J['lowerleg01.L'], J['foot.L'], J['upperarm01.L']
abs_ = lambda v: v * np.where(v[..., :1] < 0, [-1, 1, 1], [1, 1, 1])       # both sides measured as the left one
TREE = cKDTree(P[:13380]); PIECES = []; SWORD = []; RNG = np.random.default_rng(5)


def noise(p, f, seed=0):
    """Smooth pseudo-random value in -1..1."""
    r = np.random.default_rng(seed); o = 0
    for k in range(5):
        d = r.normal(size=3); o = o + np.sin(p @ (d * f * (1 + k * .35)) + r.uniform(0, 6.28) + 1.3 * np.sin(p @ (r.normal(size=3) * f * .7) + k))
    return o / 3.2


def link(n, tri_or_quad, border=None):
    f = np.asarray(tri_or_quad); k = f.shape[1]; a = np.concatenate([f[:, i] for i in range(k)]); b = np.concatenate([f[:, (i + 1) % k] for i in range(k)])
    if border is not None:
        on = np.zeros(n, bool); on[border.ravel()] = True; ok = ~on[a] & True; ok2 = ~on[b]
        I = np.r_[a[ok], b[ok2], border[:, 0], border[:, 1]]; K = np.r_[b[ok], a[ok2], border[:, 1], border[:, 0]]
    else: I, K = np.r_[a, b], np.r_[b, a]
    m = coo_matrix((np.ones(len(I)), (I, K)), (n, n)).tocsr(); m.data[:] = 1
    return diags(1 / np.maximum(np.asarray(m.sum(1)).ravel(), 1)) @ m


def edges(q):
    e = np.concatenate([q[:, [i, (i + 1) % 4]] for i in range(4)]); s = np.sort(e, 1); u, i, c = np.unique(s, axis=0, return_index=True, return_counts=True)
    return e[i[c == 1]]


def halve(V, q):
    e = np.sort(np.concatenate([q[:, [i, (i + 1) % 4]] for i in range(4)]), 1); u, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.ravel(); n, m, f = len(V), len(u), len(q)
    V2 = np.concatenate([V, V[u].mean(1), V[q].mean(1)]); E = n + inv.reshape(4, f).T; C = n + m + np.arange(f)
    return V2, np.concatenate([np.stack([q[:, i], E[:, i], C, E[:, i - 1]], 1) for i in range(4)])


def cut(faces, clear, smooth, level=1, ease=20, free=0):
    """A garment piece from some of the body's faces. clear = how far it stays off the skin (number or function)."""
    q = QUADS[faces]; u, inv = np.unique(q, return_inverse=True); q = inv.reshape(-1, 4); V = np.concatenate([P[u], BN[u], WEIGHT[u]], 1)
    for _ in range(level): V, q = halve(V, q)
    b, n, w = V[:, :3], V[:, 3:6], V[:, 6:]; n = n / np.linalg.norm(n, axis=1, keepdims=True); rim = edges(q); A = link(len(b), q, rim); on = np.unique(rim)
    r = b.copy()
    for _ in range(ease):                                                   # a cut edge follows a clean line, not the body's faces
        r[on] = .4 * r[on] + .6 * (A @ r)[on]
    pull = r - b; pull[on] -= n[on] * (pull[on] * n[on]).sum(1, keepdims=True); fade = pull
    for _ in range(6): fade = A @ fade; fade[on] = pull[on]
    b = b + fade; c = clear(b) if callable(clear) else np.full(len(b), clear); p = b + n * c[:, None]
    for _ in range(smooth):
        p = .4 * p + .6 * (A @ p); d = ((p - b) * n).sum(1); p += n * np.maximum(0, c - d)[:, None]
    for i in range(free * 2): p = p + (.55 if i % 2 == 0 else -.565) * (A @ p - p)              # evens out the shape beneath without shrinking
    for _ in range(3): w = .5 * w + .5 * (A @ w)
    return dict(P=p, W=w, q=q, rim=rim, A=A, n=n)


def add(g, kind, colour, hem=.004, trim=None, sink=None, tag=0):
    """Finish a piece: turned-in edge, distance to the nearest edge (for stitching), and off to the pile."""
    p, w, q = g['P'], g['W'], g['q']; t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]) if q.shape[1] == 4 else q
    n = normals(p, t); rim = g.get('rim'); e = np.full(len(p), .5)
    if rim is not None and len(rim): e = cKDTree(p[np.unique(rim)]).query(p)[0]
    if rim is not None and len(rim) and hem:
        on = np.unique(rim); ix = np.full(len(p), -1); ix[on] = len(p) + np.arange(len(on)); back = p[on] - n[on] * hem; a, b = rim[:, 0], rim[:, 1]
        p = np.concatenate([p, back]); w = np.concatenate([w, w[on]]); e = np.r_[e, np.zeros(len(on))]; t = np.concatenate([t, np.stack([b, a, ix[b]], 1), np.stack([a, ix[a], ix[b]], 1)]); n = np.concatenate([n, n[on]])
    PIECES.append(dict(P=p, W=w, I=t, N=n, kind=np.full(len(p), kind), C=np.broadcast_to(colour, (len(p), 3)), e=e, tag=np.full(len(p), tag)))
    return g


def near(p, k=16, spread=None):
    """Weights borrowed from the closest skin."""
    d, i = TREE.query(p, k); w = 1 / (d + .004) ** 2; return (WEIGHT[i] * w[..., None]).sum(1) / w.sum(1)[:, None]


def rigid(p, bone):
    w = np.zeros((len(p), NB)); w[:, BONE[bone]] = 1; return w


def loft(R, closed=True, W=None, soft=2):
    m, k = R.shape[:2]; i = np.arange(m * k).reshape(m, k); j = np.roll(i, -1, 1) if closed else i[:, 1:]; a = i if closed else i[:, :-1]
    q = np.stack([a[:-1], j[:-1], j[1:], a[1:]], -1).reshape(-1, 4); p = R.reshape(-1, 3); w = near(p) if W is None else W; A = link(len(p), q)
    for _ in range(soft): w = .5 * w + .5 * (A @ w)
    return dict(P=p, W=w, q=q, rim=edges(q), A=A)


def ringed(pts2, k, grow=0, start=0):
    """Tight outline around 2-D points, let out by `grow`, as k evenly turned points."""
    h = pts2[ConvexHull(pts2).vertices]; c = h.mean(0); s = np.concatenate([np.linspace(h[i], h[(i + 1) % len(h)], 24, endpoint=False) for i in range(len(h))]) - c
    a = np.arctan2(s[:, 1], s[:, 0]); o = np.argsort(a); t = start + np.arange(k) / k * 2 * np.pi; r = np.interp((t + np.pi) % (2 * np.pi) - np.pi, a[o], np.linalg.norm(s[o], axis=1), period=2 * np.pi)
    for _ in range(2): r = .5 * r + .25 * (np.roll(r, 1) + np.roll(r, -1))
    return c + np.stack([np.cos(t), np.sin(t)], 1) * (r + grow)[:, None]


def band(at, axis, width, cloud, off=.003, thick=.004, k=36, kind=LEATHER, colour=DARK, W=None, tilt=None):
    """A strap round whatever lies near a plane: belts, boot straps, the baldric."""
    ax = axis / np.linalg.norm(axis); u = np.cross(ax, [0, 0, 1.] if abs(ax[2]) < .8 else [1., 0, 0]); u /= np.linalg.norm(u); v = np.cross(ax, u); d = (cloud - at) @ ax; s = cloud[np.abs(d) < width / 2 + .008] - at
    r = ringed(np.stack([s @ u, s @ v], 1), k, off); back = lambda r, h: at + r[:, :1] * u + r[:, 1:] * v + ax * h
    c = r.mean(0); o = lambda g: c + (r - c) * (1 + g / np.linalg.norm(r - c, axis=1, keepdims=True)); w = width / 2
    R = np.stack([back(o(0), -w), back(o(thick), -w), back(o(thick * 1.2), -w * .3), back(o(thick * 1.2), w * .3), back(o(thick), w), back(o(0), w)])
    g = loft(R, W=W); g['ring'] = back(o(thick * 1.2), 0); g['e'] = 0; add(g, kind, colour, hem=0)
    PIECES[-1]['e'] = np.repeat([0, 0, w * .7, w * .7, 0, 0], k); return g


def box(c, x, y, z, bone, kind, colour, taper=1., bevel=.18):
    """A bevelled block; x, y, z are half-size vectors."""
    pr = [(-1, 1 - bevel), (-1 + bevel, 1), (1 - bevel, 1), (1, 1 - bevel)]; co = np.array([(1, 1 - bevel), (1 - bevel, 1), (-1 + bevel, 1), (-1, 1 - bevel), (-1, -1 + bevel), (-1 + bevel, -1), (1 - bevel, -1), (1, -1 + bevel)])
    R = np.array([[c + z * h + (x * a + y * b) * s * (1 + (taper - 1) * (h + 1) / 2) for a, b in co] for h, s in pr]); solid(R, bone, kind, colour)


def solid(R, bone, kind, colour, W=None, e=.02):
    """A closed form from rings, with flat-shaded corners kept crisp by splitting them."""
    R = np.asarray(R, float); m, k = R.shape[:2]; cap = lambda r: np.repeat(r.mean(0)[None], k, 0)[None]; R = np.concatenate([cap(R[0]), R, cap(R[-1])]); g = loft(R, W=rigid(R.reshape(-1, 3), bone) if W is None else W, soft=0)
    t = np.concatenate([g['q'][:, [0, 1, 2]], g['q'][:, [0, 2, 3]]]); a = np.linalg.norm(np.cross(g['P'][t[:, 1]] - g['P'][t[:, 0]], g['P'][t[:, 2]] - g['P'][t[:, 0]]), axis=1); t = t[a > 1e-10]
    p = g['P']
    if np.einsum('ij,ij->', np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), p[t[:, 0]] - p.mean(0)) < 0: t = t[:, ::-1]
    fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True); P3, W3, N3 = p[t].reshape(-1, 3), g['W'][t].reshape(-1, NB), np.zeros((len(t) * 3, 3)); own = {}
    for i, c in enumerate(t.ravel()): own.setdefault(tuple(np.round(p[c], 5)), []).append(i)
    for l in own.values():
        f = fn[np.array(l) // 3]; near_ = f @ f.T > .6
        for a, i in enumerate(l): N3[i] = f[near_[a]].sum(0)
    N3 /= np.linalg.norm(N3, axis=1, keepdims=True); n = len(P3)
    PIECES.append(dict(P=P3, W=W3, I=np.arange(n).reshape(-1, 3), N=N3, kind=np.full(n, kind), C=np.broadcast_to(colour, (n, 3)), e=np.full(n, e), tag=np.zeros(n)))


def tube(path, r, bone=None, kind=METAL, colour=BRASS, k=7, W=None, closed=False):
    path = np.asarray(path, float); r = np.broadcast_to(r, len(path)); d = np.gradient(path, axis=0) if not closed else np.roll(path, -1, 0) - np.roll(path, 1, 0); R = []
    u = np.cross(d[0], [.3, .2, 1.]); u /= np.linalg.norm(u)
    for p, q, s in zip(path, d, r):
        q = q / np.linalg.norm(q); u = u - q * (u @ q); u /= np.linalg.norm(u); v = np.cross(q, u); a = np.arange(k) / k * 2 * np.pi; R.append(p + s * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v))
    R = np.array(R); R = np.concatenate([R, R[:1]]) if closed else R
    g = loft(R, W=near(R.reshape(-1, 3)) if W is None and bone is None else rigid(R.reshape(-1, 3), bone) if W is None else W, soft=0); add(g, kind, colour, hem=0); PIECES[-1]['e'][:] = .02


def finish(part, name):
    """Joins the pieces made so far into one mesh, with soft shading baked from how closely they crowd each other."""
    G = {k: np.concatenate([q[k] for q in PIECES]) for k in ('P', 'W', 'N', 'kind', 'C', 'e', 'tag')}; off = np.cumsum([0] + [len(q['P']) for q in PIECES]); I = np.concatenate([q['I'] + o for q, o in zip(PIECES, off)])
    ar = np.linalg.norm(np.cross(G['P'][I[:, 1]] - G['P'][I[:, 0]], G['P'][I[:, 2]] - G['P'][I[:, 0]]), axis=1) / 2; cen = G['P'][I].mean(1); tr = cKDTree(cen); occ = np.zeros(len(G['P'])); fnn = np.cross(G['P'][I[:, 1]] - G['P'][I[:, 0]], G['P'][I[:, 2]] - G['P'][I[:, 0]]); fnn /= np.maximum(np.linalg.norm(fnn, axis=1, keepdims=True), 1e-12)
    for i, nb in enumerate(tr.query_ball_point(G['P'] + G['N'] * .004, .10)):
        v = cen[nb] - G['P'][i] - G['N'][i] * .004; r2 = (v * v).sum(1) + 1e-6; dd = v / np.sqrt(r2)[:, None]; occ[i] = (ar[nb] * np.maximum(0, dd @ G['N'][i]) * np.abs((dd * fnn[nb]).sum(1)) / (np.pi * r2 + ar[nb])).sum()
    ao = np.clip(1 - 1.0 * occ, .36, 1)
    _, same = np.unique(np.round(G['P'] * 2e4).astype(int), axis=0, return_inverse=True); same = same.ravel(); smooth = np.zeros((same.max() + 1, 3)); np.add.at(smooth, same, G['N']); smooth = smooth[same]; smooth /= np.maximum(np.linalg.norm(smooth, axis=1, keepdims=True), 1e-9)
    part('gear-' + name, 'gear', dict(P=G['P'], W=G['W'], I=I, N=G['N'], S=smooth, C=G['C'], A=np.stack([G['kind'], G['e'], ao, G['tag']], 1)))
    PIECES.clear(); return G


def feet(colour, sole, grow=.017):
    """A shoe round each foot, with a heeled sole. Returns the outline of each."""
    out = {}
    for sg in (1, -1):
        side = 'L' if sg > 0 else 'R'; a, b = J['foot.' + side], J2['toe2-1.' + side]; f = (b - a) * [1, 0, 1]; f /= np.linalg.norm(f); r = np.cross([0, 1, 0], f)
        q = P[:13380][(REGION[:13380] >= 8) & (P[:13380, 0] * sg > 0) & (P[:13380, 1] < ANKLE[1] + .006)]; l = (q - a) @ f; lo, hi = l.min() - .006, l.max() + .012; R = []; O = []
        for u in np.linspace(0, 1, 17):
            c = lo + (hi - lo) * (.5 - .5 * np.cos(np.pi * u)); near_ = q[np.abs(l - np.clip(c, lo + .022, hi - .03)) < .017]; o = ringed(np.stack([(near_ - a) @ r, near_[:, 1]], 1), 22, grow - .009 * u); e_ = min((c - lo) / .03, (hi - c) / .05, 1); k = np.sqrt(max(0, 1 - (1 - e_) ** 2)); ce = o.mean(0); toe = (hi - c) < .05
            o = np.stack([ce[0] + (o[:, 0] - ce[0]) * max(k, .03), np.where(toe, (o[:, 1] - 0) * (.45 + .55 * k), o[:, 1])], 1); o[:, 1] = np.maximum(o[:, 1], 0); R.append(a * [1, 0, 1] + o[:, :1] * r + o[:, 1:] * [0, 1, 0] + f * c); O.append((ce[0] - (ce[0] - o[:, 0].min()), o[:, 0].max(), c, k))
        g = loft(np.array(R)[:, ::-1] if sg > 0 else np.array(R)[:, ::-1]); add(g, SUEDE, colour, hem=0); PIECES[-1]['e'][:] = .03
        # sole with a heel
        L = [(a * [1, 0, 1] + r * (v[0] - .004) + f * v[2]) for v in O] + [(a * [1, 0, 1] + r * (v[1] + .004) + f * v[2]) for v in O[::-1]]; L = np.array(L); h = np.array([v[2] for v in O] + [v[2] for v in O[::-1]]); heel = h < lo + .075
        lv = lambda d, gr: (lambda c: c + (L - c) * gr + [0, d, 0])(L.mean(0)); solid(np.array([lv(.012, .99), lv(.009, 1.0), lv(-.006, 1.0), lv(-.008, .98)]), None, SUEDE, sole, W=near(np.concatenate([lv(0, .01)] * 1 + [lv(.012, .99), lv(.009, 1), lv(-.006, 1), lv(-.008, .98)] + [lv(0, .01)])), e=.03)
        out[sg] = np.array(R)
    return out


def boots(colour, strap):
    """Tall soft boots with two buckled straps and a turned-down cuff."""
    y = mid[:, 1]
    BT = KNEE[1] - .075; feet(colour, strap * .7)
    low = lambda p: np.clip((p[:, 1] - ANKLE[1] - .012) / .035, 0, 1)
    shaft = cut(np.nonzero((REG >= 8) & (y < BT) & (y > ANKLE[1] - .035))[0], lambda p: .003 + .010 * low(p), 40); shaft['P'] += shaft['n'] * (.0028 * low(shaft['P']) * noise(shaft['P'], 60, 4) * (shaft['P'][:, 1] < ANKLE[1] + .13))[:, None]; add(shaft, SUEDE, colour, hem=.006)
    for sg in (1, -1):
        side = 'L' if sg > 0 else 'R'; a, b = J['foot.' + side], J2['toe2-1.' + side]; f = (b - a) * [1, 0, 1]; f /= np.linalg.norm(f); r = np.cross([0, 1, 0], f)
        sc = shaft['P'][shaft['P'][:, 0] * sg > 0]; ax = J['lowerleg01.' + side] - a
        for h_, wd in ((.115, .022), (.215, .022)): st = band(a + ax * h_ / np.linalg.norm(ax), ax, wd, sc, .002, colour=strap); buckle(st, [sg * .8, 0, .6], .013)
        cuff = band(a + ax * (BT - ANKLE[1] - .032) / ax[1] * 1.0, ax, .062, sc, .004, .007, kind=SUEDE, colour=colour * 1.35)


def pouch(belt, colour):
    """A pouch on the right hip. Returns a finder for points on the belt."""
    ring = belt['ring']; pt = lambda d: ring[np.argmax((ring - ring.mean(0)) @ np.array(d))]; q = pt([-.75, 0, .75]); n = (q - ring.mean(0)) * [1, 0, 1]; n /= np.linalg.norm(n); sd = np.cross([0, 1, 0], n)
    box(q + n * .022 + [0, -.045, 0], sd * .040, n * .021, np.array([0, .045, 0]), 'root', LEATHER, colour * .9, 1., .3); box(q + n * .026 + [0, -.022, 0], sd * .043, n * .022, np.array([0, .026, 0]), 'root', LEATHER, colour * .65, 1.02, .3); box(q + n * .049 + [0, -.044, 0], sd * .006, n * .004, np.array([0, .008, 0]), 'root', METAL, BRASS)
    return pt


def ranger(part):
    x = np.abs(mid[:, 0]); y, z = mid[:, 1], mid[:, 2]; m = abs_(mid)
    fore = (m - ELBOW) @ (WRIST - ELBOW) / np.linalg.norm(WRIST - ELBOW) ** 2                       # 0 at the elbow, 1 at the wrist
    arm = lambda p: ((abs_(p) - ELBOW) @ (WRIST - ELBOW)) / np.linalg.norm(WRIST - ELBOW) ** 2
    WAIST, HIP, V0 = J['spine04'][1] + .02, J['upperleg01.L'][1], NECK[1] - .14
    body = (REG >= 1) & (REG <= 5)

    # linen shirt: full sleeves gathered into the bracers, open at the throat
    def ease(p):
        a = arm(p); s = np.clip(1 - np.abs(a - .22) / .30, 0, 1); up = np.clip(-a / .8, 0, 1)
        side = np.abs(p[:, 0]) > SHOULDER[0] + .055; return np.where(side, .008 + .011 * s + .008 * np.sin(np.pi * np.clip(up, 0, 1)) + .0045 * (noise(p, 55, 3)) * (a < .4), .006)
    neckline = (z > NECK[2] - .02) & (x < .012 + np.maximum(0, y - V0 + .02) * .42) & (y > V0 - .02)
    s = add(cut(np.nonzero(body & (y > WAIST) & (fore < .93) & ~neckline & ~((x < SHOULDER[0] - .025) & (y < V0 - .07)) & ~((x < SHOULDER[0] - .025) & (z < NECK[2] - .03) & (y < NECK[1] - .03)) & ((REG != 1) | (y < NECK[1] + .015)))[0], ease, 14), LINEN, CREAM)

    # leather jerkin
    sh = np.linalg.norm(m - (SHOULDER + [.0, .0, 0]), axis=1)
    deep = (z > NECK[2] - .02) & (x < .02 + np.maximum(0, y - V0 + .05) * .55) & (y > V0 - .05)
    jer = np.nonzero(body & (y > HIP - .03) & ((REG != 4) | (m[:, 0] < SHOULDER[0] + .03)) & (REG != 5) & (REG != 1) & ~deep)[0]
    j = cut(jer, .0165, 40); add(j, LEATHER, HIDE, hem=.006, tag=1); jp = j['P']

    # trousers
    t = cut(np.nonzero(((REG == 7) | (REG == 3) | (REG == 8) | (REG == 2)) & (y < WAIST) & (y > ANKLE[1] + .16))[0], lambda p: .008 + .004 * np.clip(noise(p, 38, 9), -1, 1) * (p[:, 1] < KNEE[1] + .14), 12); add(t, WOOL, BROWN)

    boots(BOOT, DARK)
    for sg in (1, -1):
        side = 'L' if sg > 0 else 'R'
        # bracers with three straps
        el, wr = J['lowerarm01.' + side], J['wrist.' + side]; ax = wr - el
        for u in (.50, .67, .84): st = band(el + ax * u, ax, .014, s['P'][(s['P'][:, 0] * sg > .2)], .010, .003, 24, colour=DARK); buckle(st, [0, .2, 1], .009)
    br = cut(np.nonzero((REG == 5) & (fore > .40) & (fore < .98))[0], .0125, 20); add(br, LEATHER, HIDE * .8, hem=.005, tag=2)

    # mantle over the shoulders, hood thrown back
    dn = np.linalg.norm((m - NECK) * [1, .9, 1.05], axis=1); reach = .215 + .03 * (z < NECK[2])
    man = cut(np.nonzero((REG >= 1) & (REG <= 4) & (dn < reach) & (y < NECK[1] + .035))[0], .031, 90, ease=40); man['P'] += man['n'] * (.004 * noise(man['P'] * [1, .35, 1], 45, 11))[:, None]; add(man, WOOL, GREEN, hem=.005, tag=3); mp = man['P']
    K = 44; th = np.arange(K) / K * 2 * np.pi; back = .5 - .5 * np.cos(th)                                    # th 0 = throat, pi = nape
    up = NECK + [0, .012, -.008]; nk = P[:13380][(np.abs(P[:13380, 1] - NECK[1] - .03) < .012) & (np.abs(P[:13380, 0]) < .12)]; o = ringed((nk - up)[:, [2, 0]], K, .012); R = []
    for i, a in enumerate(np.linspace(-.35, 2 * np.pi - .6, 15)):
        bk_ = np.clip((back - .22) / .78, 0, 1); rr = .003 + .046 * bk_ ** 1.2; hh = .003 + .054 * bk_ ** 1.3; dirn = o / np.linalg.norm(o, axis=1, keepdims=True); cx = o + dirn * (rr * .8 - .014 * (1 - np.clip(bk_ * 4, 0, 1)))[:, None]; cy = -.050 + .046 * np.clip(bk_ * 3, 0, 1) - .050 * bk_ ** 2
        wob = 1 + .10 * np.sin(th * 5 + a * 2) * back + .06 * np.sin(th * 9 - a * 3); q = cx - dirn * (np.cos(a) * rr * wob)[:, None]; R.append(up + np.stack([q[:, 1], cy + np.sin(a) * hh * wob, q[:, 0]], 1))
    R = np.array(R)[:, bk_ > 0]; hood = loft(R, closed=False, W=None, soft=8); hw = hood['W']; hw[:, [i for n, i in BONE.items() if n in ('head', 'neck03', 'neck02')]] *= .25; hood['W'] = hw / hw.sum(1, keepdims=True); add(hood, WOOL, GREEN * .92, hem=0); PIECES[-1]['e'][:] = .2
    # brooch at the throat, held to the mantle's front edge
    fr = mp[(np.abs(mp[:, 0]) < .03) & (mp[:, 2] > NECK[2])]; c = fr[np.argmax(fr[:, 1])] + [0, -.012, .002]; Wc = 'spine01'
    disc = lambda r, d, k=18: np.array([[c + [np.cos(a) * r, np.sin(a) * r * 1.0, d]for a in np.arange(k) / k * 2 * np.pi]])[0]
    solid(np.array([disc(.021, -.004), disc(.022, .001), disc(.019, .004), disc(.012, .005)]), Wc, METAL, BRASS); solid(np.array([disc(.0105, .003, 10), disc(.010, .007, 10), disc(.006, .010, 10)]), Wc, 7, GEM)

    # belts
    bw = np.concatenate([jp, t['P'][t['P'][:, 1] > HIP - .02]]); belt = band(np.array([0, WAIST - .055, J['spine05'][2]]), np.array([0, 1., .0]), .048, jp, .004, .005, 48, colour=DARK); buckle(belt, [0, 0, 1], .027)
    ax = np.array([.66, .75, .08]); bal = band(np.array([0, WAIST + .17, .0]), ax, .036, np.concatenate([jp, ]), .004, .004, 48, colour=DARK * 1.2); buckle(bal, [-.35, .3, 1], .02)
    # pouch on the right hip, laces down the chest
    pt = pouch(belt, HIDE)
    ft = cKDTree(jp[jp[:, 2] > 0][:, :2]); jf = jp[jp[:, 2] > 0]; on = lambda x_, y_: np.array([x_, y_, jf[ft.query([x_, y_], 4)[1], 2].mean() + .003]); ys = np.linspace(V0 - .055, WAIST + .02, 7)
    for i in range(6):
        for sg in (1, -1): a, b = on(sg * .017, ys[i]), on(-sg * .017, ys[i + 1]); tube([a - [0, 0, .006], a, (a + b) / 2 + [0, 0, .003 + .002 * sg], b, b - [0, 0, .006]], .0022, kind=LEATHER, colour=DARK, k=5)

    # sword in its scabbard, slung at the left hip
    first = len(PIECES)
    h = pt([1, 0, .15]) + [.034, -.035, .0]; d = np.array([.16, -.80, -.58]); d /= np.linalg.norm(d); fl = np.array([0, d[2], -d[1]]); fl -= d * (fl @ d); fl /= np.linalg.norm(fl); w_ = np.cross(d, fl)
    prof = lambda s, a, b, k=12: np.array([h + d * s + fl * np.cos(t_) * a + w_ * np.sin(t_) * b for t_ in np.arange(k) / k * 2 * np.pi])
    solid([prof(s_, a_, .011) for s_, a_ in ((0, .028), (.02, .028), (.60, .023), (.76, .020))], 'root', LEATHER, DARK * 1.1); solid([prof(s_, a_, b_) for s_, a_, b_ in ((-.005, .031, .0135), (.035, .031, .0135))], 'root', METAL, BRASS); solid([prof(s_, a_, b_) for s_, a_, b_ in ((.71, .0235, .0135), (.79, .021, .0125), (.83, .010, .008), (.84, .003, .003))], 'root', METAL, BRASS)
    for s_ in (.09, .26): solid([prof(s_, .0305, .0135), prof(s_ + .022, .0302, .0135)], 'root', LEATHER, HIDE)
    g0 = h - d * .012; bend = lambda u: g0 - d * (.012 + .018 * abs(u) ** 2) + fl * u * .098; tube([bend(u) for u in np.linspace(-1, 1, 11)], [.011, .0095, .008, .0075, .008, .010, .008, .0075, .008, .0095, .011], 'root', METAL, STEEL, 8)
    tube([g0 - d * s_ for s_ in np.linspace(.015, .135, 9)], [.0125, .0135, .0132, .0142, .0135, .0142, .0128, .0128, .012], 'root', LEATHER, DARK * .8, 10); tube([g0 - d * s_ for s_ in (.133, .137, .147, .158, .166, .170)], [.008, .016, .021, .020, .012, .002], 'root', METAL, STEEL, 12)
    for a_, b_ in ((pt([.9, 0, .7]), .03), (pt([.8, 0, -.8]), .22)): e_ = h + d * b_; tube([a_, (a_ + e_) / 2 + [.012, -.01, 0], e_ + w_ * .0], .006, 'root', LEATHER, DARK, 6)
    SWORD.extend(PIECES[first:])

    G = finish(part, 'ranger')

    import hair
    k = (G['P'][:, 1] > NECK[1] - .40) & (G['P'][:, 2] < NECK[2] + .12) & (np.abs(G['P'][:, 0]) < .3) & (G['kind'] != METAL); hair.build(part, (G['P'][k], G['N'][k]))

    # cloth that is simulated in the game: the jerkin's skirt and the cloak
    K, M = 40, 8; top, hemY = belt['ring'][:, 1].mean() - .012, KNEE[1] + .13; R = []
    for i in range(M):
        u = i / (M - 1); yy = top + (hemY - top) * u; q = P[:13380][(np.abs(P[:13380, 1] - max(yy, HIP - .02)) < .02) & (np.abs(P[:13380, 0]) < .3) & (REGION[:13380] != 6) & (REGION[:13380] != 5)]; o = ringed(q[:, [2, 0]], K,   .023 + .052 * u); a = np.arange(K) / K * 2 * np.pi; o *= 1 + .035 * u * np.sin(a * 7)[:, None]; R.append(np.stack([o[:, 1], np.full(K, yy), o[:, 0]], 1))
    R = np.array(R); w = np.zeros((K * M, NB)); p = R.reshape(-1, 3); u = np.repeat(np.linspace(0, 1, M), K); sdw = np.clip(.5 + p[:, 0] / .16, 0, 1); leg = .84 * np.clip(u * 1.3, 0, 1); w[:, BONE['root']] = 1 - leg; w[:, BONE['upperleg01.L']] = leg * sdw; w[:, BONE['upperleg01.R']] = leg * (1 - sdw)
    g = loft(R, W=w, soft=0); part('skirt-ranger', 'cloth', dict(P=p, W=w, I=np.concatenate([g['q'][:, [0, 1, 2]], g['q'][:, [0, 2, 3]]])), grid=[K, M, 1])
    C, Rw = 25, 27; bk = cKDTree(mp); pins = []
    for i in range(C):
        s_ = i / (C - 1) * 2 - 1; a = s_ * 1.33; tg = np.array([np.sin(a) * .185, NECK[1] - .050 - .012 * np.cos(a), NECK[2] - .02 - np.cos(a) * .125]); pins.append(mp[bk.query(tg, 5)[1]].mean(0))
    pins = np.array(pins)
    for _ in range(4): pins[1:-1] = .5 * pins[1:-1] + .25 * (pins[2:] + pins[:-2])
    part('pins', 'none', dict(P=pins, W=near(pins), I=np.zeros((0, 3), int))); r3 = lambda v: [round(float(a), 4) for a in v]
    return dict(outfits=dict(ranger=dict(armed=True, cloak=[round(float(v), 4) for v in GREEN], skirt=[round(float(v), 4) for v in HIDE], weave=[LEATHER, 1])), cloak=[C, Rw, round(float(pins[C // 2, 1] - .28), 3)], pommel=r3(g0 - d * .15 + [.035, .012, -.052]), scabbard=[r3(h), r3(h + d * .82)])


def buckle(b, d, s):
    """A square buckle where a strap faces direction d."""
    r = b['ring']; c0 = r.mean(0); i = int(np.argmax((r - c0) @ np.array(d, float))); q = r[i]; t = r[(i + 1) % len(r)] - r[i - 1]; t /= np.linalg.norm(t); nq = (q - c0); w = b['W'][i + 2 * len(r)]; ax = np.cross(r[len(r) // 4] - c0, r[0] - c0); ax /= np.linalg.norm(ax); n = np.cross(t, ax); n *= np.sign(n @ nq); q = q + n * .003
    path = [q + t * s * a + ax * s * 1.05 * c + n * .001 for a, c in ((-1, -.8), (-.8, -1), (.8, -1), (1, -.8), (1, .8), (.8, 1), (-.8, 1), (-1, .8))]; k = 6
    tube(path, s * .13, k=k, closed=True, W=np.repeat(w[None], (len(path) + 1) * k, 0)); tube([q - t * s, q + t * s * 1.05 + n * .002], s * .10, k=k, W=np.repeat(w[None], 2 * k, 0))
