"""The school clothes: shirt, tie and checked trousers for the boy; blazer, jumper, shirt, tie and pleated skirt over dark tights for the girl."""
from outfit import *
from head import neck_ring, world, O

WHITE, NAVY, KNIT, CHECK, RED, SLATE, BLACK, TIGHTS, SHOE = map(hexa, ('#fbfaf7', '#3a4468', '#3f3e44', '#a3c0c9', '#a8323a', '#5b7080', '#26262c', '#34333c', '#4a2f2a'))
x = np.abs(mid[:, 0]); y, z = mid[:, 1], mid[:, 2]; m = abs_(mid); front = z > NECK[2] - .01
fore = (m - ELBOW) @ (WRIST - ELBOW) / np.linalg.norm(WRIST - ELBOW) ** 2
WAIST, HIP = J['spine04'][1] + .02, J['upperleg01.L'][1]; BELT = WAIST - .055; COLLAR_Y = NECK[1] + (.010 if GIRL else .004)
body = (REG >= 1) & (REG <= 5); arms = (REG == 5) | ((REG == 4) & (m[:, 0] > SHOULDER[0] + .03)); trunk = body & (REG != 5) & (m[:, 0] < SHOULDER[0] + .03)


class Front:
    """Lays flat shapes (lapels, tie, pocket) on the front of a garment."""
    def __init__(s, *g): p = np.concatenate([q['P'] for q in g]); s.p = p[p[:, 2] > -.02]; s.t = cKDTree(s.p[:, :2])
    def on(s, q, off): d, i = s.t.query(q, 6); w = 1 / (d + .004) ** 2; return np.concatenate([q, ((s.p[i, 2] * w).sum(1) / w.sum(1) + off)[:, None]], 1)
    def patch(s, left, right, off, kind, colour, n=14, k=7, thick=.004, tag=0, puff=0.):
        """A panel between two lines, each a list of (sideways, height)."""
        def line(l): l = np.array(l, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(l, axis=0), axis=1))]; t = np.linspace(0, d[-1], n); return np.stack([np.interp(t, d, l[:, 0]), np.interp(t, d, l[:, 1])], 1)
        a, b = line(left), line(right); u = np.linspace(0, 1, k); q = a[:, None] + (b - a)[:, None] * u[None, :, None]; o = off + puff * np.sin(np.pi * u); p = s.on(q.reshape(-1, 2), np.tile(o, n)).reshape(n, k, 3)
        for _ in range(3): p[1:-1, :, 2] = .5 * p[1:-1, :, 2] + .25 * (p[2:, :, 2] + p[:-2, :, 2])
        g = loft(p, closed=False); f = g['q']; v = np.cross(g['P'][f[:, 1]] - g['P'][f[:, 0]], g['P'][f[:, 2]] - g['P'][f[:, 0]])
        if v[:, 2].sum() < 0: g['q'] = f[:, ::-1]; g['rim'] = edges(g['q'])
        return add(g, kind, colour, hem=thick, tag=tag)


def even(g):
    """Gives the front of a garment one plain curve, whatever lies beneath."""
    p, q = g['P'], g['q']; n = normals(p, np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])); X, Y = p[:, 0] / .17, (p[:, 1] - NECK[1] + .245) / .19; i = (n[:, 2] > .3) & (np.abs(X) < 1.05) & (np.abs(Y) < 1.05); t = np.stack([X ** a * Y ** b for a in (0, 2, 4) for b in range(5)], 1)
    c = np.linalg.lstsq(t[i], p[i, 2], rcond=None)[0]; w = np.where(i, np.clip((1.05 - np.abs(X)) / .4, 0, 1) * np.clip((1.05 - np.abs(Y)) / .3, 0, 1), 0); p[:, 2] += (t @ c - p[:, 2]) * w; return g


def folds(p, f=46, seed=3): return np.clip(noise(p * [1, .55, 1], f, seed), -1, 1)


def collar(colour, drop, open_=.11, spread=.062):
    """A shirt collar: it stands round the neck, folds over and ends in two points."""
    K = 40; t = np.linspace(open_, 2 * np.pi - open_, K); tip = np.exp(-(np.minimum(t, 2 * np.pi - t) - open_) / .42); R = []
    for h, g, f in ((-.012, .010, 0), (.008, .007, 0), (.026, .006, 0), (.031, .0085, 0), (.027, .012, 0), (.008, .020, .5), (-.012, .032, 1.)): R.append(neck_ring(COLLAR_Y + h, t, g) + np.stack([np.sin(t) * tip * f * .010, -tip * f * drop, np.cos(t) * tip * f * spread * .35], 1))
    R = np.array(R); W = near(R.reshape(-1, 3)); g = loft(R, closed=False, W=W, soft=6); v = normals(g['P'], np.concatenate([g['q'][:, [0, 1, 2]], g['q'][:, [0, 2, 3]]])); i = 6 * K + K // 2
    if v[i, 2] > 0: g['q'] = g['q'][:, ::-1]; g['rim'] = edges(g['q'])
    add(g, LINEN, colour, hem=.002); return R


def tie(fr, colour, top, end, wide, off):
    c = fr.on(np.array([[0, top]]), off + .006)[0] + [0, .020, .006]; Wk = 'spine01'
    ring = lambda w, dy, d: np.array([c + [w * a, dy, d * b] for a, b in ((1, .2), (.7, 1), (-.7, 1), (-1, .2), (-.8, -1), (.8, -1))]); solid(np.array([ring(.0125, -.034, .006), ring(.0165, -.012, .009), ring(.0205, .004, .009), ring(.017, .012, .006)])[::-1], Wk, WOOL, colour * 1.08)
    ys = np.linspace(top - .012, end + .03, 12); w = np.interp(ys, [end + .03, top - .012], [wide, .0115]); L = [(-a, b) for a, b in zip(w, ys)] + [(-.001, end)]; Q = [(a, b) for a, b in zip(w, ys)] + [(.001, end)]; fr.patch(L, Q, off, WOOL, colour, 22, 7, .005, puff=.003)


def button(fr, x_, y_, off, colour, r=.0075, kind=METAL):
    c = fr.on(np.array([[x_, y_]]), off)[0]; a = np.arange(12) / 12 * 2 * np.pi; g = np.stack([np.cos(a), np.sin(a), a * 0], 1); solid(np.array([c + g * r, c + g * r * .95 + [0, 0, .003], c + g * r * .5 + [0, 0, .0036]]), 'spine03', kind, colour)


def build(part):
    c4 = lambda c: [round(float(v), 4) for v in c]
    legs = (REG == 7) | (REG == 3) | (REG == 8) | (REG == 2)
    neckY = NECK[1] + .022
    if not GIRL:
        # checked trousers with a straight leg, belted
        def leg(p): d = np.clip((HIP - .05 - p[:, 1]) / .25, 0, 1); return .012 + .016 * d + .004 * d * folds(p, 34, 9)
        t = cut(np.nonzero((legs | (REG == 9)) & (y < WAIST - .02) & (y > ANKLE[1] + .025))[0], leg, 34); add(t, WOOL, CHECK, hem=.005, tag=5)
        # white shirt, bloused over the belt, sleeves rolled to below the elbow
        arm = lambda p: ((abs_(p) - ELBOW) @ (WRIST - ELBOW)) / np.linalg.norm(WRIST - ELBOW) ** 2
        def loose(p):
            a = arm(p); s = np.abs(p[:, 0]) > SHOULDER[0] + .05; b = np.exp(-((p[:, 1] - BELT - .055) / .05) ** 2); return np.where(s, .017 + .010 * np.clip(1 + a * 1.4, 0, 1) + .0055 * folds(p, 52, 3), .016 + .012 * b + .004 * folds(p, 30, 5) * (b + .3))
        s = add(cut(np.nonzero(body & (y > BELT - .012) & (fore < .26) & (y < neckY))[0], loose, 16), LINEN, WHITE); fr = Front(s)
        for sg in (1, -1):
            side = 'L' if sg > 0 else 'R'; el, wr = J['lowerarm01.' + side], J['wrist.' + side]; ax = wr - el; cl = s['P'][s['P'][:, 0] * sg > .2]
            for u, w, f in ((.24, .054, .008), (.14, .034, .006)): band(el + ax * u, ax, w, cl, f, .005, 28, kind=LINEN, colour=WHITE)
        belt = band(np.array([0, BELT - .006, J['spine05'][2]]), np.array([0, 1., 0]), .040, np.concatenate([t['P'], s['P'][s['P'][:, 1] < BELT + .004]]), .001, .004, 48, colour=BLACK); buckle(belt, [0, 0, 1], .021)
        collar(WHITE, .040); tie(fr, SLATE, COLLAR_Y - .012, BELT - .004, .029, .006)
        X, Y = .088, NECK[1] - .165; fr.patch([(X - .040, Y + .045), (X - .040, Y - .035), (X - .034, Y - .043)], [(X + .040, Y + .045), (X + .040, Y - .035), (X + .034, Y - .043)], .0035, LINEN, WHITE * .97, 12, 7, .003)
        feet(SHOE, BLACK, .013); finish(part, 'school'); return dict(armed=False)

    # dark tights under everything, a charcoal jumper, a white shirt at the neck and an open blazer
    t = cut(np.nonzero((legs | (REG >= 8)) & (y < WAIST) & (y > .03))[0], .005, 8); add(t, WOOL, TIGHTS)
    vee = lambda top, w, deep: front & (x < w * np.clip((y - deep) / (top - deep), 0, 9)) & (y > deep)
    s = add(cut(np.nonzero(trunk & (y > NECK[1] - .22) & (y < neckY))[0], .0085, 14), LINEN, WHITE)
    k = add(even(cut(np.nonzero(trunk & (y > HIP - .045) & (REG != 1) & ~vee(NECK[1] - .02, .062, NECK[1] - .165))[0], lambda p: .015 + .006 * np.clip((HIP + .06 - p[:, 1]) / .08, 0, 1), 40, free=30)), WOOL, KNIT, hem=.005); fr = Front(s, k)
    collar(WHITE, .034); tie(Front(s), RED, COLLAR_Y - .014, NECK[1] - .172, .017, .009)
    gap = lambda y_: .034 + .030 * np.clip((y_ - (WAIST + .05)) / .22, 0, 1) + .020 * np.clip((WAIST - .02 - y_) / .12, 0, 1)
    def cloth(p):
        s_ = np.abs(p[:, 0]) > SHOULDER[0] + .06; return np.where(s_, .012 + .003 * folds(p, 40, 3), .0245 + .012 * np.clip((WAIST - p[:, 1]) / .12, 0, 1) + .003 * folds(p, 26, 5))
    b = add(even(cut(np.nonzero(body & (y > HIP - .015) & (REG != 1) & (fore < .86) & ~(front & (x < gap(y))))[0], cloth, 70, ease=40, free=40)), WOOL, NAVY, hem=.006); fb = Front(b)
    g_ = lambda y_: float(gap(np.array(y_)))
    for sg in (1, -1):                                                                # lapels, pockets, cuffs
        ys = np.linspace(NECK[1] - .055, WAIST + .045, 8); inn = [(sg * (g_(v) + .004), v) for v in ys]; notch = ys[2] + .004
        out = [(sg * (g_(ys[0]) + .012), ys[0] + .012), (sg * (g_(notch) + .040), notch + .016), (sg * (g_(notch) + .036), notch + .002), (sg * (g_(notch) + .050), notch - .004), (sg * (g_(ys[5]) + .024), ys[5]), (sg * (g_(ys[7]) + .003), ys[7])]
        fb.patch(inn, out, .004, WOOL, NAVY * 1.18, 20, 6, .004); fb.patch([(sg * .080, WAIST - .045), (sg * .080, WAIST - .062)], [(sg * .135, WAIST - .042), (sg * .135, WAIST - .059)], .004, WOOL, NAVY * 1.12, 5, 7, .003)
        side = 'L' if sg > 0 else 'R'; el, wr = J['lowerarm01.' + side], J['wrist.' + side]; ax = wr - el
        w_ = P[:13380][(REGION[:13380] == 5) & (P[:13380, 0] * sg > 0)]; band(el + ax * .92, ax, .070, w_, .009, .006, 28, kind=WOOL, colour=KNIT)
        c = world(np.array([sg * .0765, -.0415, -.001])); a = np.arange(10) / 10 * 2 * np.pi; solid(np.array([c + np.stack([np.cos(a) * r, np.sin(a) * r, a * 0 + d], 1) for r, d in ((.0012, -.0040), (.0036, -.0022), (.0042, 0), (.0036, .0022), (.0012, .0040))]), 'head', METAL, STEEL)
    button(fb, g_(WAIST + .03) + .014, WAIST + .030, .004, GOLD); button(fb, g_(WAIST - .035) + .014, WAIST - .035, .004, GOLD)
    # a ribbon round the neck
    yc = COLLAR_Y + .046; th = np.arange(36) / 36 * 2 * np.pi; Rr = np.array([neck_ring(yc + h, th, g) for h, g in ((-.007, 0.), (-.007, .0022), (.007, .0022), (.007, 0.))]); w = np.zeros((36 * 4, NB)); w[:, BONE['neck02']] = .6; w[:, BONE['neck03']] = .4; add(loft(Rr, W=w, soft=0), WOOL, BLACK, hem=0); PIECES[-1]['e'][:] = .02
    feet(SHOE, BLACK, .011); finish(part, 'school')
    # pleated skirt, to just above the knee
    K, M = 40, 8; top, hem = HIP + .035, KNEE[1] + .085; R = []; skin = P[:13380][(REGION[:13380] != 6) & (REGION[:13380] != 5) & (np.abs(P[:13380, 0]) < .3)]
    for i in range(M):
        u = i / (M - 1); yy = top + (hem - top) * u; q = skin[np.abs(skin[:, 1] - max(yy, HIP - .02)) < .02]; o = ringed(q[:, [2, 0]], K, .012 + .075 * u); a = np.arange(K); o *= 1 + .028 * u * np.where(a % 2, 1, -1)[:, None]; R.append(np.stack([o[:, 1], np.full(K, yy), o[:, 0]], 1))
    p = np.array(R).reshape(-1, 3); w = np.zeros((K * M, NB)); u = np.repeat(np.linspace(0, 1, M), K); sd = np.clip(.5 + p[:, 0] / .16, 0, 1); lg = .84 * np.clip(u * 1.3, 0, 1); w[:, BONE['root']] = 1 - lg; w[:, BONE['upperleg01.L']] = lg * sd; w[:, BONE['upperleg01.R']] = lg * (1 - sd)
    g = loft(np.array(R), W=w, soft=0); part('skirt-school', 'cloth', dict(P=p, W=w, I=np.concatenate([g['q'][:, [0, 1, 2]], g['q'][:, [0, 2, 3]]])), grid=[K, M, 1]); return dict(armed=False, skirt=c4(CHECK))
