"""Anime hair. One smooth mass covers the head and flows from the parting; near its ends it breaks into pointed clumps.
A place on the head is (compass heading in degrees, height): 0 faces forwards, + is the hero's left. Units and origin are those of head.py."""
import numpy as np
from base import *
from head import world, O, SIZE, META, skull, neck_ring
NECK_Y = JOINT('neck01')[1]
D = np.pi / 180
MID, RAD = np.array([0, .020, -.006]), np.array([.0790, .0960, .0930])          # the ball of the skull
S, K = 20, 10                                                                      # steps along a lock, points round it
step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def full(q):
    """The girl's hair stands higher and wider than her skull, as it is drawn."""
    if not GIRL: return q
    u = np.clip(q[:, 1] / .12, 0, 1); q = q.copy(); q[:, 0] *= 1.07 + .06 * u * u; q[:, 1] += .030 * u * u * (3 - 2 * u); return q


class Style:
    """vol: height of the hair over the skull; front: how much of that is left over the forehead; part: the parting, from front to crown, as (x, z)."""
    def __init__(s, cloth, seed, vol, front, part): s.L = []; s.caps = []; s.r = np.random.default_rng(seed); s.cloth = cloth; s.vol = vol; s.front = front; s.part = part

    def height(s, p):
        q = p - MID; c = q[..., 2] / np.maximum(np.hypot(q[..., 0], q[..., 2]), 1e-6); return s.vol * (1 - (1 - s.front) * step(c, .15, .85) * step(-p[..., 1], -.115, -.045))

    def onto(s, p, lift):
        """Move points onto the surface of the hair; below the widest part it hangs straight. Also returns which way is outwards."""
        r = RAD + (s.height(p) + lift)[..., None]; q = p - MID; u = q.copy(); u[..., 1] = np.maximum(u[..., 1], 0); k = np.maximum(np.linalg.norm(u / r, axis=-1, keepdims=True), 1e-6); u2 = u / k; u2[..., 1] = np.where(q[..., 1] > 0, u2[..., 1], q[..., 1])
        n = np.where(q[..., 1:2] > 0, u2, u2 * [1, 0, 1]) / r ** 2; return u2 + MID, n / np.linalg.norm(n, axis=-1, keepdims=True)

    def spot(s, a, y):
        r = RAD + s.vol; k = np.sqrt(max(1 - max((y - MID[1]) / r[1], 0) ** 2, 0)); return MID + [np.sin(a * D) * r[0] * k, y - MID[1], np.cos(a * D) * r[2] * k]

    def lock(s, root, tip, w, mid=(), lift=0., flick=0., thick=.30, sway=.05, fat=.45, rise=-.010, turn=0., fine=1.6, wave=None, curl=0., steps=S, face=0.):
        """root and tip = (heading, height); mid = places passed on the way; lift = over the general surface; flick = outwards at the tip;
        w = half width; fat = where along it the taper begins; rise = depth of the root below the surface; turn = degrees the tip curls sideways; fine = nearer 1 for thinner ends;
        wave = (size, how many, where it starts) of the bends down its length; curl = how far the end hooks towards the face (+ on the hero's left, - on the right);
        face = how much the flat of it turns to the front on its way down."""
        S = steps
        P = [s.spot(*root)] + [s.spot(*m) for m in mid] + [s.spot(*tip)]; P = np.array(P); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; d /= d[-1]; t = np.linspace(0, 1, S)
        if len(P) > 2: from scipy.interpolate import PchipInterpolator as C; X = C(d, P)(t)
        else: X = P[0] + (P[1] - P[0]) * t[:, None]
        if turn: k = t ** 3 * turn * D; q = X - MID; X = MID + np.stack([q[:, 0] * np.cos(k) + q[:, 2] * np.sin(k), q[:, 1], q[:, 2] * np.cos(k) - q[:, 0] * np.sin(k)], 1)
        up = rise * (1 - step(t, 0, .34)) + lift * step(t, 0, .34) + flick * np.clip((t - .5) / .5, 0, 1) ** 1.7; X, N = s.onto(X, up)
        for _ in range(2): X[1:-1] = .5 * X[1:-1] + .25 * (X[2:] + X[:-2])
        if face: k = (face * step(t, .22, .52))[:, None]; N = N * (1 - k) + np.array([np.sign(P[-1][0]) * .30, 0, 1.]) * k; N /= np.linalg.norm(N, axis=1, keepdims=True)
        if wave or curl:
            T = np.gradient(X, axis=0); B = np.cross(T, N); B /= np.maximum(np.linalg.norm(B, axis=1, keepdims=True), 1e-9); (am, cy, ph), hook = wave or (0, 0, 0), step(t, .74, 1.0) ** 1.4; g_ = step(t, .22, .80) * (.55 + .45 * t); k = 2 * np.pi * (cy * t + ph)
            X = X + B * (am * g_ * np.sin(k) + curl * hook)[:, None] + N * (am * .30 * g_ * (1 + np.cos(k)))[:, None]; X[:, 1] += abs(curl) * .55 * step(t, .86, 1.) ** 1.5
        if s.cloth is not None:
            W_ = world(X); dist, k = s.cloth[0].query(W_, 5); cn = s.cloth[2][k].mean(1); cn /= np.linalg.norm(cn, axis=1, keepdims=True); hh = ((W_ - s.cloth[1][k].mean(1)) * cn).sum(1); push = np.where(dist[:, 0] < .09, np.maximum(0, .016 + .012 * GIRL + .058 * np.clip((NECK_Y + .03 - W_[:, 1]) / .08, 0, 1) * (W_[:, 2] < O[2] - .02) + w * SIZE * .5 - hh), 0)
            if push.max() > 0:                                                         # ease outwards well before the collar, and stay out
                push = np.maximum.accumulate(push); away = N[-S // 2:].mean(0) * [1, 0, 1]; away /= np.linalg.norm(away)
                for _ in range(10): push = .5 * push + .25 * (np.r_[push[1:], push[-1]] + np.r_[0, push[:-1]])
                push *= np.clip(np.arange(S) / 6, 0, 1); X = X + away * push[:, None] / SIZE; N = N + (away - N) * np.clip(push / .03, 0, 1)[:, None]; N /= np.linalg.norm(N, axis=1, keepdims=True)
        s.L.append((X, N, w, thick, sway, s.r.normal() * .5, fat, fine))

    def clump(s, root, tip, w, n=3, spread=9., ragged=.014, **k):
        """Locks that leave the root together and part only near their ends: one long tip with smaller ones beside it."""
        s.lock(root, tip, w, **k); a, y = tip; mid = k.pop('mid', ()); lift = k.pop('lift', 0)
        for i in range(n - 1):
            sg = 1 if i % 2 else -1; f = (i // 2 + 1); b = sg * spread * f * (.8 + .4 * s.r.random()); s.lock(root, (a + b, y + ragged * f * (.6 + .8 * s.r.random())), w * (.86 - .12 * f), mid=[(m[0] + b * .55, m[1]) for m in mid], lift=lift - .0025 * f, **k)

    def cap(s, rim, lift=-.0015, tuck=-.011):
        """The unbroken top of the hair, down to height rim(heading), where it slips under the locks."""
        A_ = np.arange(72) * 5.; R_ = 22; top = RAD[1] + s.vol; V = []
        for i in range(R_ + 1):
            f = i / R_; y = np.array([rim((a + 180) % 360 - 180) for a in A_]); e = np.arccos(np.clip((y - MID[1]) / top, -.2, 1)) * f; p = MID + np.stack([np.sin(A_ * D) * np.sin(e) * .1, np.cos(e) * .1, np.cos(A_ * D) * np.sin(e) * .1], 1) * ((RAD + s.vol) / .1); V.append(s.onto(p, lift + (tuck - lift) * step(np.full(len(p), f), .62, 1))[0])
        s.caps.append(np.array(V))

    def mesh(s):
        P_, W_, N_, S_, A_, I_ = [], [], [], [], [], []; th = np.arange(K) / K * 2 * np.pi
        def add(q, f, nn, A, blend):
            vol = q - (MID + [0, -.01, 0]); vol[:, 1] = np.where(q[:, 1] < 0, vol[:, 1] * .25, vol[:, 1]); vol /= np.linalg.norm(vol, axis=1, keepdims=True); soft = vol * (1 - blend[:, None]) + nn * blend[:, None]; soft /= np.linalg.norm(soft, axis=1, keepdims=True)
            wp = world(full(q)); f = f + sum(map(len, P_)); P_.append(wp); N_.append(soft); S_.append(nn); I_.append(f); A_.append(A)
            low = np.clip((-.13 - q[:, 1]) / .16, 0, 1) * .8; ww = np.zeros((len(q), NB)); ww[:, BONE['head']] = 1 - low; ww[:, BONE['spine01']] = low * .75; ww[:, BONE['neck01']] = low * .25; W_.append(ww)
        def web(R, C): i = np.arange(R * C).reshape(R, C); j = np.roll(i, -1, 1); f = np.stack([i[:-1], i[1:], j[1:], j[:-1]], -1).reshape(-1, 4); return np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
        for V in s.caps:
            q = V.reshape(-1, 3); f = web(*V.shape[:2]); nn = normals(q, f)
            if (nn * (q - MID)).sum() < 0: f = f[:, ::-1]; nn = -nn
            nn[:V.shape[1]] = [0, 1, 0]; add(q, f, nn, np.tile([-1., 0, 0, 0], (len(q), 1)), np.full(len(q), .35))
        for X, N, w, thick, sway, tint, fat, fine in s.L:
            S = len(X); t = np.linspace(0, 1, S)
            T = np.gradient(X, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(T, N); B /= np.maximum(np.linalg.norm(B, axis=1, keepdims=True), 1e-9); U = np.cross(B, T)
            wide = w * np.minimum(1, .40 + .60 * np.sin(np.pi / 2 * np.minimum(1, t / fat))) * np.clip(1 - np.clip((t - fat) / (1 - fat), 0, 1) ** fine, 0, 1); wide[-1] = 1e-4; hi = np.maximum(wide * thick, 1e-4)
            c, z = np.cos(th), np.sin(th); z = np.where(z > 0, np.abs(z) ** .85, -.45 * np.abs(z)); bow = -(c ** 2) * .5
            q = (X[:, None] + B[:, None] * (wide[:, None] * c)[..., None] + U[:, None] * (hi[:, None] * z + bow * wide[:, None] ** 2 / .095)[..., None]).reshape(-1, 3); f = web(S, K); nn = normals(q, f)
            if (nn * (q - np.repeat(X, K, 0))).sum() < 0: f = f[:, ::-1]; nn = -nn
            add(q, f, nn, np.stack([np.repeat(t, K), np.full(S * K, tint), np.tile(c, S), np.full(S * K, sway)], 1), np.repeat(.10 + .34 * step(t, .15, .7), K))
        return dict(P=np.concatenate(P_), W=np.concatenate(W_), I=np.concatenate(I_), N=np.concatenate(N_), S=np.concatenate(S_), A=np.concatenate(A_))


class Close(Style):
    """Short hair that grows from the skull itself: hardly any thickness at the hairline, more towards the top.
    deep: thickness at the front, sides and back; loose: how far hair that has left the hairline hangs from the skin."""
    C = np.array([0, .028, -.012]); EDGE = ([0, 25, 45, 58, 68, 98, 112, 135, 180], [.083, .079, .063, .037, -.004, -.004, -.024, -.040, -.042])

    def __init__(s, seed, part, deep=(.0125, .0085, .0125), loose=.0012):
        from scipy.spatial import cKDTree
        Style.__init__(s, None, seed, .0135, .8, part); s.deep = deep; s.loose = loose; Y, A = np.meshgrid(np.linspace(-.085, .11499, 420), np.linspace(-np.pi, np.pi, 720, endpoint=False), indexing='ij')
        def ball(p): d = p - s.C; r = np.linalg.norm(d, axis=1); return cKDTree(d / r[:, None]), r
        s.head = ball(skull(Y, A, False).reshape(-1, 3)); lo = O[1] - .13; s.neck = ball((np.array([neck_ring(y, A[0]) for y in np.linspace(lo, O[1] - .015, 90)]).reshape(-1, 3) - O) / SIZE)

    def bone(s, d):
        """Distance from the middle of the head to the skin, looking along d."""
        def look(m): g, k = m[0].query(d, 8); w = 1 / (g + .004) ** 2; return (m[1][k] * w).sum(-1) / w.sum(-1), g[..., 0]
        r, _ = look(s.head); n, g = look(s.neck); return np.where(g < .02, np.maximum(r, n), r)

    def onto(s, p, lift):
        d = p - s.C; d = d / np.linalg.norm(d, axis=-1, keepdims=True); r = s.bone(d); q = s.C + d * r[..., None]; a = np.abs(np.arctan2(q[..., 0], q[..., 2])) / D
        k = step(q[..., 1] - np.interp(a, *s.EDGE), -.002, .060); full_ = np.interp(a, [0, 45, 90, 135, 180], [s.deep[0], s.deep[0], s.deep[1], s.deep[2], s.deep[2]]); full_ = full_ + (max(s.deep) + .0065 - full_) * step(q[..., 1], .062, .112)
        return s.C + d * (r + s.loose + k * full_ + lift)[..., None], d

    def spot(s, a, y):
        p = skull(np.full(1440, min(y, .1148)), np.linspace(-np.pi, np.pi, 1440, endpoint=False), False); h = np.arctan2(p[:, 0], p[:, 2]); return p[np.argmin(np.abs((h - a * D + np.pi) % (2 * np.pi) - np.pi))]

    def cap(s, twist=.55, ridges=17):
        """One closed surface from the crown to the hairline, faintly furrowed the way the hair lies."""
        n, R_ = 144, 34; a = np.arange(n) * 360. / n; h = (a + 180) % 360 - 180; rim = np.array([s.spot(x, np.interp(abs(x), *s.EDGE)) for x in h]) - s.C; rim /= np.linalg.norm(rim, axis=1, keepdims=True); up = np.array([0, 1., -.12]); up /= np.linalg.norm(up); V = []
        for i in range(R_ + 1):
            f = i / R_; w = np.arccos(np.clip(rim @ up, -1, 1)); d = (np.sin((1 - f) * w)[:, None] * up + np.sin(f * w)[:, None] * rim) / np.sin(w)[:, None]; u = a / 360 * ridges + twist * f + .35 * np.sin(a * D * 3); z = np.abs((u % 1) - .5) * 2
            V.append(s.onto(s.C + d * .1, np.full(n, -(.0028 + s.loose) * step(np.array(f), .80 if s.loose > .002 else .90, 1.))- .0016 * z ** 4 * np.sin(np.pi * min(f * 1.05, 1)))[0])
        s.caps.append(np.array(V))


def under(s, tip, n=26, w=.019, skip=50, lift=-.012):
    """A quiet inner layer, so that no scalp shows between the locks."""
    for a in np.linspace(skip, 360 - skip, n): s.lock((a, .10), (a, tip(a if a < 180 else a - 360)), w, lift=lift - .25 * s.vol, thick=.2, sway=.02)


TUFT = (170, .128)                                   # the whorl at the back of the crown


def tousled(cloth, seed):
    """Boy, reference 3: full, soft layers from a parting left of centre; a long point between the eyes, ends lifting at the sides."""
    s = Close(seed, (.026, .052, .006, -.030), (.021, .0165, .019), .0050); j = lambda k: s.r.normal() * k; P = (30, .112)
    s.cap()
    for a in (118, 139, 160, 181, 202, 223, 244): s.clump((a, .06), (a + j(4), -.052 + .010 * abs(a - 180) / 60 + j(.005)), .0170, 3, 9, .010, lift=-.0030, flick=.003, turn=j(12), fine=1.4, wave=(.003, .9, s.r.random()))
    for a in (98, 124, 150, 176, 202, 228, 254, 272): s.clump((a, .105), (a + j(4), -.036 + j(.011)), .0205, 3, 10, .016, lift=.000, flick=.009, turn=j(16), fine=1.4, wave=(.004, .9, s.r.random()))
    for a in (106, 138, 170, 206, 240, 266): s.clump(TUFT, (a + j(4), .018 + j(.008)), .0240, 3, 11, mid=[(a, .095)], lift=.0045, flick=.013, turn=j(18))
    for a, t, k in ((88, -.030, 12), (72, -.022, 10), (-94, -.034, -12), (-78, -.026, -10)): s.clump((a, .110), (a, t), .0205, 3, 9, lift=.003, flick=.018, turn=k)
    for a, t in ((62, -.046), (-66, -.050)): s.clump((a, .09), (a, t), .0125, 2, 7, lift=-.0010, flick=.004)
    # fringe
    for a, t, w, m, n in ((-60, -.010, .0185, (-34, .092), 3), (-43, .001, .0190, (-20, .090), 3), (-25, .008, .0190, (-6, .088), 3), (-5, -.020, .0205, (6, .080), 2), (11, .012, .0130, (16, .080), 2)): s.clump(P, (a, t), w, n, 7, .013, mid=[m], lift=.002 + .002 * (a == -5), thick=.26, sway=.02, fat=.5, turn=-6)
    for a, t, w, m in ((33, .030, .0125, (33, .080)), (47, .004, .0170, (43, .085)), (60, -.014, .0180, (52, .085))): s.clump(P, (a, t), w, 3, 7, .013, mid=[m], lift=.003, thick=.26, sway=.02, fat=.5, turn=8, flick=.004)
    for a0, y0, a, y, w, f, k in ((-110, .112, -68, .078, .0130, .0080, -6), (-70, .113, -42, .094, .0130, .0080, 8), (-20, .1135, -14, .104, .0125, .0080, -9), (45, .113, 24, .098, .0130, .0080, -8), (95, .112, 60, .082, .0130, .0080, 7), (150, .112, 116, .076, .0135, .0080, 8), (200, .112, 168, .088, .0135, .0080, 8), (240, .112, 228, .078, .0135, .0080, -8)): s.clump((a0, y0), (a, y), w, 3, 10, .010, lift=.0010, thick=.24, flick=f, rise=-.006, turn=k, sway=.03, fat=.38, fine=1.2)
    return s


def cropped(cloth, seed):
    """Boy, references 5 and 6: cut short, close to the skull. A high bare forehead under a few broad hooked points, spikes at the temples, clean round the ears and tapered into the neck."""
    s = Close(seed, (.004, -.012, .002, -.030)); j = lambda k: s.r.normal() * k; u = s.r.uniform; s.cap()
    # neck: short points lying on the skin
    for a in np.linspace(126, 234, 12): s.lock((a, -.008), (a + j(3), -.046 + .004 * (abs(a - 180) / 54) ** 2 + j(.002)), .0085 * u(.85, 1.2), lift=-.0004, thick=.16, sway=.0, fat=.4, fine=1.3, rise=-.006, turn=j(6))
    # back: sparse tips that barely leave the surface
    for y0, y1, lo, n in ((.030, -.026, 122, 7), (.066, .008, 104, 8), (.096, .044, 100, 8)):
        for a in np.linspace(lo, 360 - lo, n) + j(4): s.clump((a, y0), (a + 7 + j(4), y1 + j(.006)), .0135 * u(.85, 1.2), 2, 9, .012, lift=-.0016, thick=.16, flick=.0028, rise=-.008, turn=7 + j(7), sway=.005, fat=.4, fine=1.35)
    for g in (1, -1):
        s.lock((g * 66, .040), (g * 72, -.018), .0085, mid=[(g * 69, .012)], lift=-.0002, thick=.12, sway=.0, fat=.55, fine=1.5, rise=-.004)                   # sideburn
        for a0, y0, a, y, w, f, k in ((66, .096, 71, .050, .0105, .0080, 5), (76, .090, 80, .032, .0125, .0100, 3), (88, .080, 92, .020, .0115, .0085, 6), (102, .080, 108, .022, .0120, .0060, 6)): s.clump((g * a0, y0), (g * a, y + j(.003)), w, 2, 6, .010, lift=.0, thick=.24, flick=f, rise=-.007, turn=g * k, sway=.008, fat=.35, fine=1.15)
    # top: a few loose ends breaking the outline
    for a0, y0, a, y, w, f, k in ((-110, .112, -66, .074, .0120, .0050, -5), (-70, .113, -40, .092, .0120, .0050, 7), (-20, .1135, -14, .105, .0115, .0065, -8), (45, .113, 22, .099, .0120, .0055, -7), (95, .112, 58, .080, .0120, .0050, 6), (150, .112, 116, .076, .0125, .0045, 7), (200, .112, 168, .088, .0125, .0045, 7), (240, .112, 228, .078, .0125, .0045, -7)): s.clump((a0, y0), (a, y), w, 3, 9, .008, lift=.0004, thick=.22, flick=f, rise=-.006, turn=k, sway=.012, fat=.38, fine=1.2)
    # fringe: broad points resting on the forehead, hooking outwards
    for a, t, w, n, k in ((-60, .024, .0085, 1, -3), (-51, .038, .0095, 1, -6), (-41, .047, .0105, 2, -7), (-30, .044, .0110, 1, -9), (-19, .057, .0100, 1, -6), (-9, .047, .0115, 2, -9), (2, .060, .0095, 1, 3), (11, .049, .0115, 1, 9), (22, .056, .0100, 2, 7), (32, .043, .0110, 1, 9), (42, .049, .0095, 1, 5), (51, .034, .0095, 2, 6), (60, .022, .0080, 1, 3)):
        s.clump((a * .86, .100), (a + k * .35, t), w, n, 9, .011, mid=[(a * .97, .082)], lift=.0010, thick=.24, sway=.004, fat=.36, fine=1.0, rise=-.006, turn=k * .30, flick=.0010, curl=-.00025 * k)
    return s


def spiky(cloth, seed):
    """Boy, reference 1: a wild shag. Fringe between the eyes, long ends flying out all round, a tail at the nape."""
    s = Close(seed, (.000, .040, .000, -.030), (.020, .0160, .018), .0050); j = lambda k: s.r.normal() * k
    s.cap()
    for a in (122, 142, 162, 182, 202, 222, 242): s.clump((a, .06), (a + j(3), -.066 + .016 * abs(a - 180) / 60 + j(.005)), .0170, 3, 8, .014, lift=-.0020, flick=.010, turn=j(8))
    for a in (100, 126, 152, 178, 204, 230, 256): s.clump((a, .105), (a + j(4), -.040 + j(.008)), .0235, 2, 11, .018, lift=.001, flick=.026, turn=j(10))
    for a in (98, 132, 166, 200, 234, 264): s.clump(TUFT, (a + j(4), .022 + j(.006)), .0240, 2, 11, .014, mid=[(a, .098)], lift=.004, flick=.022, turn=j(9))
    for a, t, k in ((84, -.026, 14), (68, -.012, 12), (-84, -.026, -14), (-68, -.012, -12)): s.clump((a, .112), (a, t), .0185, 3, 10, .016, lift=.003, flick=.030, turn=k)
    for a, t in ((62, -.056), (-62, -.056)): s.clump((a, .09), (a, t), .0110, 2, 7, lift=-.0010, flick=.004)
    for a, t, w, m in ((-52, -.006, .0165, (-34, .09)), (-34, .003, .0170, (-22, .09)), (-16, .002, .0160, (-10, .09)), (2, -.022, .0180, (4, .09)), (19, .006, .0155, (14, .09)), (36, .003, .0165, (24, .09)), (52, -.008, .0160, (36, .09))): s.clump((a * .5, .118), (a, t), w, 2 + (abs(a) > 10), 6, .012, mid=[m], lift=.002, thick=.27, sway=.02, turn=-a * .15)
    for a0, y0, a, y, w, f, k in ((-110, .112, -68, .078, .0130, .0170, -6), (-70, .113, -42, .094, .0130, .0150, 8), (-20, .1135, -14, .104, .0125, .0140, -9), (45, .113, 24, .098, .0130, .0150, -8), (95, .112, 60, .082, .0130, .0170, 7), (150, .112, 116, .076, .0135, .0140, 8), (200, .112, 168, .088, .0135, .0130, 8), (240, .112, 228, .078, .0135, .0140, -8)): s.clump((a0, y0), (a, y), w, 3, 10, .010, lift=.0010, thick=.24, flick=f, rise=-.006, turn=k, sway=.03, fat=.38, fine=1.2)
    return s


def curtain(cloth, seed):
    """Boy, reference 2: parted in the middle, two soft wings down to the brows, short at the nape."""
    s = Close(seed, (.000, .062, .000, -.030), (.0185, .0130, .016), .0040); j = lambda k: s.r.normal() * k
    s.cap()
    for a in (120, 141, 162, 183, 204, 225, 244): s.clump((a, .06), (a + j(4), -.052 + .010 * abs(a - 180) / 60 + j(.005)), .0160, 3, 8, .010, lift=-.0028, flick=.003, turn=j(12), fine=1.4, wave=(.003, .9, s.r.random()))
    for a in (100, 126, 152, 180, 208, 234, 260): s.clump((a, .105), (a + j(4), -.034 + j(.010)), .0210, 3, 10, .016, lift=.000, flick=.006, turn=j(14), fine=1.4, wave=(.004, .9, s.r.random()))
    for g in (1, -1):
        for a, t, w, m in ((90, -.030, .0215, (80, .09)), (74, -.022, .0205, (62, .092)), (60, -.012, .0190, (46, .092)), (46, .000, .0175, (31, .088)), (34, .014, .0150, (20, .084)), (21, .044, .0110, (11, .088))): s.clump((g * 8, .118), (g * a, t), w, 3 if a > 40 else 2, 6, .010, mid=[(g * m[0], m[1])], lift=.003, thick=.26, flick=.008, turn=g * 5, sway=.025, fat=.5)
        s.clump((g * 66, .09), (g * 66, -.044), .0115, 2, 6, lift=-.0010, flick=.003)
    return s


def long(cloth, seed):
    """Girl, reference 4: smooth on top, parted to one side; wispy fringe, wavy ribbons over the shoulders and down the back, curling at the ends."""
    s = Style(cloth, seed, .0195, .56, (.022, .058, .010, -.030)); j = lambda k: s.r.normal() * k; P = (24, .108)
    s.cap(lambda a: np.interp(abs(a), [0, 40, 80, 180], [.060, .052, .020, .000])); under(s, lambda a: -.10 if abs(a) > 100 else -.03, n=26)
    fall = lambda a, k=.50: 180 + (a - 180) * k                                       # the back gathers a little behind the shoulders
    # the back: three layers of wavy locks whose bends run together, each ending in its own soft curl
    for n, lo, y, w, l, f in ((11, 98, -.285, .0230, -.008, .50), (10, 92, -.335, .0265, .000, .50), (7, 112, -.300, .0170, .0035, .48)):
        for i, a in enumerate(np.linspace(lo, 360 - lo, n)): s.lock((a, .108 if l > -.005 else .07), (fall(a, f), y + .045 * abs(a - 180) / 80 + j(.018)), w * (1 + j(.10)), mid=[(a, .03), (fall(a, .70), -.080), (fall(a, .56), -.190)], lift=l, thick=.19, sway=.17, fat=.66, flick=.010 + j(.006), fine=1.7, wave=(.0165, 1.3, .10 + (a - 180) * .0022 + j(.05)), curl=(.026 + j(.006)) * (1 if i % 3 else -1) * (1 if a < 180 else -1), steps=34)
    # the front: ribbons that fall before the shoulders, swell outwards and curl back in
    for g in (1, -1):
        q = .06 * (g < 0)
        for (a0, y0), m, (a1, y1), w, l, am, ph, cu, fl in (
            ((90, .106), ((92, .01), (88, -.10), (80, -.20)), (74, -.300), .0220, -.002, .0130, .02, .020, .012),
            ((84, .108), ((85, .01), (80, -.10), (70, -.21)), (63, -.365), .0230, .000, .0120, .10, .028, .006),
            ((76, .108), ((76, .02), (69, -.09), (59, -.20)), (53, -.335), .0200, .003, .0115, .17, .024, .004),
            ((69, .105), ((68, .02), (59, -.09), (50, -.19)), (46, -.275), .0115, .005, .0100, .24, .018, .004),
            ((88, .104), ((90, .00), (88, -.11), (82, -.20)), (76, -.330), .0085, .006, .0110, .10, .020, .010),
            ((73, .105), ((72, .01), (64, -.09), (55, -.18)), (54, -.300), .0060, .008, .0110, .20, .018, .005)):
            s.lock((g * a0, y0), (g * a1, y1 + q * .25), w, mid=[(g * a, y) for a, y in m], lift=l, thick=.21, sway=.14, fat=.66, fine=1.7, flick=fl, wave=(am * 1.45 * g, 1.2, ph + q), curl=cu * 1.25 * g, steps=36, face=.85)
        s.lock((g * 60, .10), (g * 53, -.128), .0070, mid=[(g * 60, .02)], lift=.001, thick=.26, sway=.08, fat=.4, fine=1.2, wave=(.004 * g, .9, .1), curl=.010 * g)
    # fringe: a few long pieces swept over from the parting, with fine ends
    for a, t, w, m, n in ((-60, -.066, .0135, (-42, .085), 1), (-49, -.026, .0165, (-31, .088), 3), (-36, .002, .0175, (-20, .088), 3), (-22, .007, .0155, (-9, .088), 3), (-9, -.002, .0155, (2, .086), 3), (2, -.006, .0095, (11, .085), 1), (10, .017, .0100, (15, .082), 1)): s.clump(P, (a, t), w, n, 6, .017, mid=[m], lift=.0015, thick=.2, sway=.02, fat=.46, fine=1.45, turn=-5, wave=(.0035, .8, .55), curl=-.0025)
    for a, t, w, m, n in ((38, .010, .0120, (34, .084), 1), (48, -.008, .0165, (42, .088), 2), (60, -.064, .0140, (51, .088), 1)): s.clump(P, (a, t), w, n, 6, .017, mid=[m], lift=.002, thick=.2, sway=.02, fat=.46, fine=1.45, turn=5, wave=(.0035, .8, .05), curl=.0025)
    return s


def bob(cloth, seed):
    """Girl, short: the same smooth top, cut to the jaw and turning in, with side pieces framing the face."""
    s = Style(cloth, seed, .0225, .54, (.022, .058, .010, -.030)); j = lambda k: s.r.normal() * k; P = (24, .110)
    s.cap(lambda a: np.interp(abs(a), [0, 40, 80, 180], [.060, .052, .020, .000])); under(s, lambda a: -.075 if abs(a) > 90 else -.04, n=24, skip=66)
    for a in np.linspace(98, 262, 10): s.lock((a, .07), (a + j(2), -.106 + j(.004)), .0240, lift=-.007, thick=.2, sway=.05, fat=.70, flick=-.014)
    for a in np.linspace(90, 270, 9): s.clump((a, .110), (a + j(2), -.090 + j(.005)), .0285, 2, 8, .008, lift=.000, thick=.18, sway=.05, fat=.66, flick=-.012)
    for g in (1, -1): s.clump((g * 76, .107), (g * 74, -.104), .0185, 2, 7, .010, lift=.002, thick=.2, sway=.05, fat=.6, flick=-.010); s.lock((g * 65, .10), (g * 58, -.088), .0095, lift=.001, thick=.24, sway=.04, fat=.5, flick=-.006)
    for a, t, w, m, n in ((-57, -.024, .0140, (-42, .085), 1), (-48, -.010, .0175, (-30, .088), 2), (-34, .004, .0185, (-19, .088), 2), (-20, .001, .0175, (-8, .088), 2), (-6, .011, .0165, (4, .086), 2), (6, .002, .0110, (13, .085), 1), (14, .018, .0110, (18, .083), 1)): s.clump(P, (a, t), w, n, 6, .014, mid=[m], lift=.004, thick=.2, sway=.02, fat=.44, fine=1.3, turn=-5)
    for a, t, w, m, n in ((36, .008, .0135, (33, .084), 1), (48, -.006, .0170, (42, .088), 2), (58, -.026, .0145, (51, .088), 1)): s.clump(P, (a, t), w, n, 6, .014, mid=[m], lift=.004, thick=.2, sway=.02, fat=.44, fine=1.3, turn=5)
    return s


STYLES = {'boy': dict(cropped=cropped, tousled=tousled, spiky=spiky, curtain=curtain), 'girl': dict(long=long, bob=bob)}[WHO]


def build(part, cloth):
    from scipy.spatial import cKDTree
    META['part'] = {}
    for i, (n, f) in enumerate(STYLES.items()): s = f((cKDTree(cloth[0]), *cloth), 7 + i); part('hair-' + n, 'hair', s.mesh()); META['part'][n] = s.part; print(n, len(s.L), 'locks')
