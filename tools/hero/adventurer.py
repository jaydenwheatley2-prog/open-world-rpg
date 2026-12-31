"""The adventurers' clothes: a long open coat over a waistcoat and shirt for the boy; blouse, vest, laced corset and pleated skirt for the girl.
Both wear tall boots, bracers, a pouch and the ranger's sword. Change COLOURS for other colours."""
from outfit import *
from head import neck_ring, world, O

COLOURS = dict(main='#2c7480', leather='#7b4a35', dark='#46302b', legs='#38363f', boot='#6a4030', shirt='#fffaf0', gem='#e2597f') if GIRL else dict(main='#33456f', leather='#80573a', dark='#40302a', legs='#3b3c46', boot='#5a3d2c', shirt='#fbf3e2', gem='#58b6d8')
MAIN, LEAF, STRAP, LEGS, BOOTS, SHIRT, JEWEL = (hexa(COLOURS[k]) for k in ('main', 'leather', 'dark', 'legs', 'boot', 'shirt', 'gem')); BLACK = hexa('#26262c')
x = np.abs(mid[:, 0]); y, z = mid[:, 1], mid[:, 2]; m = abs_(mid); front = z > NECK[2] - .01
fore = (m - ELBOW) @ (WRIST - ELBOW) / np.linalg.norm(WRIST - ELBOW) ** 2
WAIST, HIP = J['spine04'][1] + .02, J['upperleg01.L'][1]; BELT = WAIST - .055; COLLAR_Y = NECK[1] + (.010 if GIRL else .004)
body = (REG >= 1) & (REG <= 5); arms = (REG == 5) | ((REG == 4) & (m[:, 0] > SHOULDER[0] + .03)); trunk = body & (REG != 5) & (m[:, 0] < SHOULDER[0] + .03)


class Front:
    """Lays flat shapes (bows, laces) on the front of a garment."""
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
    p, q = g['P'], g['q']; near_ = np.clip((.122 - np.abs(p[:, 0])) / .035, 0, 1) * np.clip((1.1 - np.abs((p[:, 1] - NECK[1] + .245) / .19)) / .3, 0, 1) * (p[:, 2] > NECK[2]); near_[np.unique(g['rim'])] = 0
    for _ in range(150): p += (g['A'] @ p - p) * near_[:, None] * .9                 # spread the net evenly first, so nothing puckers
    n = normals(p, np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])); X, Y = p[:, 0] / .17, (p[:, 1] - NECK[1] + .245) / .19; i = (n[:, 2] > .3) & (np.abs(X) < 1.05) & (np.abs(Y) < 1.05); t = np.stack([X ** a * Y ** b for a in (0, 2, 4) for b in range(5)], 1)
    c = np.linalg.lstsq(t[i], p[i, 2], rcond=None)[0]; w = np.where(i, np.clip((1.05 - np.abs(X)) / .4, 0, 1) * np.clip((1.05 - np.abs(Y)) / .3, 0, 1), 0); p[:, 2] += (t @ c - p[:, 2]) * w; return g


def folds(p, f=46, seed=3): return np.clip(noise(p * [1, .55, 1], f, seed), -1, 1)


def collar(colour, drop, open_=.11, spread=.062):
    """A shirt collar: it stands round the neck, folds over and ends in two points."""
    K = 40; t = np.linspace(open_, 2 * np.pi - open_, K); tip = np.exp(-(np.minimum(t, 2 * np.pi - t) - open_) / .42); R = []
    for h, g, f in ((-.012, .010, 0), (.008, .007, 0), (.026, .006, 0), (.031, .0085, 0), (.027, .012, 0), (.008, .020, .5), (-.012, .032, 1.)): R.append(neck_ring(COLLAR_Y + h, t, g) + np.stack([np.sin(t) * tip * f * .010, -tip * f * drop, np.cos(t) * tip * f * spread * .35], 1))
    R = np.array(R); W = near(R.reshape(-1, 3)); g = loft(R, closed=False, W=W, soft=6); v = normals(g['P'], np.concatenate([g['q'][:, [0, 1, 2]], g['q'][:, [0, 2, 3]]])); i = 6 * K + K // 2
    if v[i, 2] > 0: g['q'] = g['q'][:, ::-1]; g['rim'] = edges(g['q'])
    add(g, LINEN, colour, hem=.002); return R


def button(fr, x_, y_, off, colour, r=.0075, kind=METAL):
    c = fr.on(np.array([[x_, y_]]), off)[0]; a = np.arange(12) / 12 * 2 * np.pi; g = np.stack([np.cos(a), np.sin(a), a * 0], 1); solid(np.array([c + g * r, c + g * r * .95 + [0, 0, .003], c + g * r * .5 + [0, 0, .0036]]), 'spine03', kind, colour)


def jewel(c, bone, r=.013):
    disc = lambda q, d, k: np.array([c + [np.cos(a) * q, np.sin(a) * q, d] for a in np.arange(k) / k * 2 * np.pi])
    solid(np.array([disc(r * 1.45, -.004, 16), disc(r * 1.5, .001, 16), disc(r * 1.2, .004, 16)]), bone, METAL, GOLD); solid(np.array([disc(r, .003, 8), disc(r * .95, .007, 8), disc(r * .5, .010, 8)]), bone, 7, JEWEL)


def bracers(cloud):
    for sg in (1, -1):
        side = 'L' if sg > 0 else 'R'; el, wr = J['lowerarm01.' + side], J['wrist.' + side]
        for u in (.55, .82): st = band(el + (wr - el) * u, wr - el, .015, cloud[cloud[:, 0] * sg > .2], .011, .003, 24, colour=STRAP); buckle(st, [0, .2, 1], .009)
    add(cut(np.nonzero((REG == 5) & (fore > .42) & (fore < .98))[0], .0130, 20), LEATHER, LEAF, hem=.005, tag=3)


def shirt(puff, low):
    """Long sleeves, full above the elbow and gathered into the bracers."""
    arm = lambda p: ((abs_(p) - ELBOW) @ (WRIST - ELBOW)) / np.linalg.norm(WRIST - ELBOW) ** 2
    def loose(p):
        a = arm(p); s = np.abs(p[:, 0]) > SHOULDER[0] + .05; full = np.clip(1 - np.abs(a - .22) / .30, 0, 1); up = np.sin(np.pi * np.clip(-a / .85, 0, 1)); return np.where(s, .009 + .011 * full + puff * up + .0045 * folds(p, 50, 3) * (a < .4), .0085)
    s = add(cut(np.nonzero(body & (arms | (m[:, 0] > SHOULDER[0] - .018) | (y > NECK[1] - .05) | (front & (y > low) & (x < .025 + .36 * np.maximum(y - low, 0)))) & (fore < .93) & (y < NECK[1] + .022))[0], loose, 14), LINEN, SHIRT); collar(SHIRT, .034); return s


def net(name, K, M, top, hem, grow, flare, wave=None, gap=0.):
    """The part of a coat or skirt that swings; gap leaves it open in front by that angle to each side."""
    R = []; skin = P[:13380][(REGION[:13380] != 6) & (REGION[:13380] != 5) & (np.abs(P[:13380, 0]) < .3)]
    for i in range(M):
        u = i / (M - 1); yy = top + (hem - top) * u; q = skin[np.abs(skin[:, 1] - max(yy, HIP - .02)) < .03]; o = ringed(q[:, [2, 0]], 360, grow + flare * u); c = o.mean(0)
        if gap: a = np.linspace(gap, 360 - gap, K); o = np.stack([np.interp(a, np.arange(361), np.r_[o[:, k], o[:1, k]]) for k in (0, 1)], 1)
        else: o = o[(np.arange(K) * 360 / K).astype(int)]
        if wave is not None: o = c + (o - c) * (1 + wave(np.arange(K), u))[:, None]
        R.append(np.stack([o[:, 1], np.full(K, yy), o[:, 0]], 1))
    p = np.array(R).reshape(-1, 3); w = np.zeros((K * M, NB)); u = np.repeat(np.linspace(0, 1, M), K); sd = np.clip(.5 + p[:, 0] / .16, 0, 1); lg = .84 * np.clip(u * 1.3, 0, 1); w[:, BONE['root']] = 1 - lg; w[:, BONE['upperleg01.L']] = lg * sd; w[:, BONE['upperleg01.R']] = lg * (1 - sd)
    g = loft(np.array(R), closed=not gap, W=w, soft=0); part_(name, 'cloth', dict(P=p, W=w, I=np.concatenate([g['q'][:, [0, 1, 2]], g['q'][:, [0, 2, 3]]])), grid=[K, M, 0 if gap else 1])


def gear(belt):
    """What hangs from the belts."""
    pouch(belt, LEAF); PIECES.extend(SWORD)


def build(part):
    global part_
    part_ = part; legs = (REG == 7) | (REG == 3) | (REG == 8) | (REG == 2); vee = lambda top, w, deep: front & (x < w * np.clip((y - deep) / (top - deep), 0, 9)) & (y > deep)
    t = add(cut(np.nonzero(legs & (y < WAIST) & (y > ANKLE[1] + .16))[0], .005 if GIRL else (lambda p: .010 + .004 * folds(p, 36, 9)), 12), WOOL, LEGS)
    boots(BOOTS, STRAP); c4 = lambda c: [round(float(v), 4) for v in c]
    if not GIRL:
        s = shirt(.010, NECK[1] - .20)
        k = add(cut(np.nonzero(trunk & (y > HIP - .02) & (REG != 1) & ~vee(NECK[1] - .02, .060, NECK[1] - .15))[0], .0150, 40, free=20), LEATHER, LEAF, hem=.005, tag=1); fk = Front(k)
        for v in np.linspace(NECK[1] - .185, WAIST + .02, 5): button(fk, .0, v, .002, GOLD, .0085)
        # the coat: sleeveless, open down the front, with a high collar and gold braid
        gap = .058 + .020 * np.clip((y - WAIST) / .25, 0, 1); c = add(cut(np.nonzero(trunk & (y > BELT - .03) & (REG != 1) & ~(front & (x < gap)))[0], .0260, 60, ease=40, free=20), WOOL, MAIN, hem=.006, tag=3)
        K = 40; a = np.linspace(.62, 2 * np.pi - .62, K); e = np.clip(np.minimum(a, 2 * np.pi - a) - .62, 0, .5) / .5; Rr = np.array([neck_ring(COLLAR_Y - .030 + .078 * u * (.55 + .45 * e), a, .026 + .020 * u * u + .010 * (1 - u) ** 2) for u in np.linspace(0, 1, 9)]); g = loft(Rr, closed=False, soft=6)
        n = normals(g['P'], np.concatenate([g['q'][:, [0, 1, 2]], g['q'][:, [0, 2, 3]]]))
        if n[4 * K + K // 2, 2] > 0: g['q'] = g['q'][:, ::-1]; g['rim'] = edges(g['q'])
        add(g, WOOL, MAIN, hem=.004, tag=3)
        belt = band(np.array([0, BELT, J['spine05'][2]]), np.array([0, 1., 0]), .050, np.concatenate([c['P'], k['P']]), .003, .005, 48, colour=STRAP); buckle(belt, [0, 0, 1], .027)
        bal = band(np.array([0, WAIST + .17, .0]), np.array([.66, .75, .08]), .036, np.concatenate([c['P'], k['P']]), .004, .004, 48, colour=STRAP * 1.3); buckle(bal, [-.35, .3, 1], .02)
        # a steel guard of two plates on the left shoulder
        d = np.linalg.norm(mid - (SHOULDER + [.012, .035, 0]), axis=1); al = (mid - SHOULDER) @ (ELBOW - SHOULDER) / np.linalg.norm(ELBOW - SHOULDER)
        add(cut(np.nonzero((mid[:, 0] > 0) & (REG != 5) & (al > .035) & (al < .125) & (y > SHOULDER[1] - .075))[0], .0290, 40, ease=60, free=20), METAL, STEEL * .8, hem=.005, tag=3); add(cut(np.nonzero((mid[:, 0] > 0) & (d < .092) & (y > SHOULDER[1] - .03))[0], .0390, 60, ease=60, free=20), METAL, STEEL, hem=.006, tag=3)
        bracers(s['P']); gear(belt); finish(part, 'adventurer')
        net('skirt-adventurer', 37, 9, BELT - .012, KNEE[1] - .02, .030, .085, lambda a, u: .035 * u * np.sin(a * 1.05), 24); return dict(armed=True, skirt=c4(MAIN), weave=[WOOL, 4])

    s = shirt(.024, NECK[1] - .20)
    k = add(even(cut(np.nonzero(trunk & (y > HIP - .01) & (REG != 1) & ~vee(NECK[1] - .02, .072, NECK[1] - .150))[0], .0150, 40, free=30)), WOOL, MAIN, hem=.005, tag=3)
    c = add(cut(np.nonzero(trunk & (y > BELT - .01) & (y < WAIST + .085))[0], .0215, 40, ease=60, free=20), LEATHER, LEAF, hem=.006, tag=1); fc = Front(c)
    ys = np.linspace(WAIST + .070, BELT + .035, 6); on = lambda a, b, d=.002: fc.on(np.array([[a, b]]), d)[0]
    for i in range(5):
        for sg in (1, -1): a, b = on(sg * .018, ys[i]), on(-sg * .018, ys[i + 1]); tube([a - [0, 0, .006], a, (a + b) / 2 + [0, 0, .003 + .002 * sg], b, b - [0, 0, .006]], .0022, kind=LINEN, colour=SHIRT * .9, k=5)
    belt = band(np.array([0, BELT - .004, J['spine05'][2]]), np.array([0, 1., 0]), .042, np.concatenate([c['P'], k['P']]), .003, .005, 48, colour=STRAP); buckle(belt, [0, 0, 1], .023)
    # a bow with a jewel at the collar
    f = Front(s, k); Y = COLLAR_Y - .026
    for sg in (1, -1): f.patch([(sg * .004, Y + .005), (sg * .028, Y + .019), (sg * .046, Y + .015)], [(sg * .004, Y - .005), (sg * .028, Y - .013), (sg * .046, Y - .012)], .030, WOOL, MAIN * 1.1, 12, 7, .004, puff=.007); f.patch([(sg * .002, Y - .004), (sg * .014, Y - .066)], [(sg * .010, Y - .004), (sg * .032, Y - .058)], .021, WOOL, MAIN * .95, 10, 5, .003)
    jewel(f.on(np.array([[0., Y]]), .036)[0], 'spine01', .0105)
    # a ribbon round the neck and small ear studs
    yc = COLLAR_Y + .046; th = np.arange(36) / 36 * 2 * np.pi; Rr = np.array([neck_ring(yc + h, th, g) for h, g in ((-.007, 0.), (-.007, .0022), (.007, .0022), (.007, 0.))]); w = np.zeros((36 * 4, NB)); w[:, BONE['neck02']] = .6; w[:, BONE['neck03']] = .4; add(loft(Rr, W=w, soft=0), WOOL, BLACK, hem=0); PIECES[-1]['e'][:] = .02
    for sg in (1, -1): q = world(np.array([sg * .0765, -.0415, -.001])); a = np.arange(10) / 10 * 2 * np.pi; solid(np.array([q + np.stack([np.cos(a) * r, np.sin(a) * r, a * 0 + d], 1) for r, d in ((.0012, -.0040), (.0036, -.0022), (.0042, 0), (.0036, .0022), (.0012, .0040))]), 'head', METAL, GOLD)
    bracers(s['P']); gear(belt); finish(part, 'adventurer')
    net('skirt-adventurer', 40, 8, HIP + .035, KNEE[1] + .085, .014, .078, lambda a, u: .028 * u * np.where(a % 2, 1, -1)); return dict(armed=True, skirt=c4(MAIN), weave=[WOOL, 5])
