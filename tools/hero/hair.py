"""Anime hair: big pointed locks that start at the crown or a parting, lie over the skull, then hang and flick out.
Each style is a list of locks. Units and origin are those of head.py."""
import numpy as np
from base import *
from head import world, O, SIZE, skull
NECK_Y = JOINT('neck01')[1]
D = np.pi / 180
MID, RAD = np.array([0, .020, -.006]), np.array([.0775, .0985, .0945])          # the ball the hair lies on
S, K = 18, 10                                                                      # steps along a lock, points round it
unit = lambda v: v / max(np.linalg.norm(v), 1e-9)


def out(p, h):
    """Push a point out to h above the skull; also says which way is outwards there."""
    q = p - MID; q = np.array([q[0], max(q[1], 0) if q[1] > -.10 else q[1] + .10, q[2]]); r = RAD + h; k = np.linalg.norm(q / r); n = unit(q / r ** 2)
    if k < 1 and k > 0: p = p + q * (1 / k - 1)
    return p, n, max(k - 1, 0) * np.linalg.norm(q)      # and how far it floats above that


class Style:
    def __init__(s, cloth, seed): s.L = []; s.r = np.random.default_rng(seed); s.cloth = cloth

    def lock(s, root, head, tip, w, h=.010, g=1., flick=(0, 0), curl=0., thick=.30, sway=.06, up=0., fat=.36, long=.6, end=None):
        """root = (sideways, height, depth) start; head = compass heading in degrees (0 = forwards); tip = height it reaches, or a length if given as end;
        w = half width; h = height over the skull; flick = (outwards, upwards) push near the tip; curl = sideways bend; up = first lift."""
        a = head * D; dirn = np.array([np.sin(a), 0, np.cos(a)]); root = np.array(root, float); ds = .004
        def run(L):
            p, n, _ = out(root, h * .35); d = unit(dirn - n * (dirn @ n) + n * up); P_, N_ = [p], [n]; m = int((L or long) / ds)
            for i in range(m):
                t = i / m if L else 0; s_ = i * ds; p, n, far = out(p, h * min(1, .35 + s_ / .05)); fall = np.clip(1 - n[1] * 1.15, .04, 1) * g; side = np.cross(n, d); d = d + np.array([0, -1, 0]) * fall * ds * 26 + side * curl * ds * 14
                if p[1] > -.015 and not end and not (L and t > .36 and flick[0] > .3): d = d - n * min(far * 9, .5) * (s_ > .03 or up == 0)
                if L: k = np.clip((t - .52) / .48, 0, 1) ** 1.3; o_ = unit(n * [1, 0, 1]); d = d + (o_ * flick[0] + np.array([0, 1, 0]) * flick[1]) * k * ds * 60
                into = min(0, d @ n) if np.linalg.norm((p - MID) / (RAD + h)) < 1.02 and p[1] > -.09 else 0; d = unit(d - n * into); p = p + d * ds; P_.append(p); N_.append(n)
                if not L and p[1] < tip: break
            return np.array(P_), np.array(N_)
        L = end or len(run(None)[0]) * ds; X, N = run(max(L, .03)); i = np.linspace(0, len(X) - 1, S); j = np.arange(len(X)); X, N = (np.stack([np.interp(i, j, v[:, k]) for k in range(3)], 1) for v in (X, N))
        if s.cloth is not None:
            W_ = world(X); dist, k = s.cloth[0].query(W_, 5); cn = s.cloth[2][k].mean(1); cn /= np.linalg.norm(cn, axis=1, keepdims=True); hh = ((W_ - s.cloth[1][k].mean(1)) * cn).sum(1); push = np.where(dist[:, 0] < .09, np.maximum(0, .016 + .058 * np.clip((NECK_Y + .03 - W_[:, 1]) / .08, 0, 1) * (W_[:, 2] < O[2] - .02) + w * SIZE * .5 - hh), 0)
            if push.max() > 0:                                                         # ease outwards well before the collar, and stay out
                push = np.maximum.accumulate(push); away = unit(N[-S // 2:].mean(0) * [1, 0, 1])
                for _ in range(10): push = .5 * push + .25 * (np.r_[push[1:], push[-1]] + np.r_[0, push[:-1]])
                push *= np.clip(np.arange(S) / 6, 0, 1); X = X + away * push[:, None] / SIZE; N = N + (away - N) * np.clip(push / .03, 0, 1)[:, None]; N /= np.linalg.norm(N, axis=1, keepdims=True)
        s.L.append((X, N, w, thick, sway, s.r.normal() * .5, L, fat)); s.log = getattr(s, 'log', []) + [(round(head), round(float(tip), 3), round(float(X[-1, 1]), 3), round(L, 3))]

    def mesh(s):
        P_, W_, N_, S_, A_, I_ = [], [], [], [], [], []; t = np.linspace(0, 1, S); th = np.arange(K) / K * 2 * np.pi
        for X, N, w, thick, sway, tint, L, fat in s.L:
            T = np.gradient(X, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(T, N); B /= np.maximum(np.linalg.norm(B, axis=1, keepdims=True), 1e-9); U = np.cross(B, T)
            wide = w * np.minimum(1, .42 + .58 * np.sin(np.pi / 2 * np.minimum(1, t / fat))) * np.clip(1 - np.clip((t - fat) / (1 - fat), 0, 1) ** 1.75, 0, 1); wide[-1] = 1e-4; hi = np.maximum(wide * thick, 1e-4)
            c, z = np.cos(th), np.sin(th); z = np.where(z > 0, np.abs(z) ** .85, -.45 * np.abs(z)); bow = -(c ** 2) * .5
            q = X[:, None] + B[:, None] * (wide[:, None] * c)[..., None] + U[:, None] * (hi[:, None] * z + bow * wide[:, None] ** 2 / .085)[..., None]
            i = np.arange(S * K).reshape(S, K) + sum(map(len, P_)); j = np.roll(i, -1, 1); f = np.stack([i[:-1], i[1:], j[1:], j[:-1]], -1).reshape(-1, 4); f = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); q = q.reshape(-1, 3); f0 = f - i[0, 0]
            nn = normals(q, f0)
            if (nn * (q - np.repeat(X, K, 0))).sum() < 0: f = f[:, ::-1]; nn = -nn
            vol = q - (MID + [0, -.01, 0]); vol[:, 1] = np.where(q[:, 1] < 0, vol[:, 1] * .25, vol[:, 1]); vol /= np.linalg.norm(vol, axis=1, keepdims=True); soft = vol * .62 + nn * .5; soft /= np.linalg.norm(soft, axis=1, keepdims=True)
            wp = world(q); P_.append(wp); N_.append(soft); S_.append(nn); I_.append(f); A_.append(np.stack([np.repeat(t, K), np.full(S * K, tint), np.tile(c, S), np.full(S * K, sway)], 1))
            low = np.clip((-.13 - q[:, 1]) / .16, 0, 1) * .8; ww = np.zeros((len(q), NB)); ww[:, BONE['head']] = 1 - low; ww[:, BONE['spine01']] = low * .75; ww[:, BONE['neck01']] = low * .25; W_.append(ww)
        return dict(P=np.concatenate(P_), W=np.concatenate(W_), I=np.concatenate(I_), N=np.concatenate(N_), S=np.concatenate(S_), A=np.concatenate(A_))


CROWN = np.array([.004, .108, -.034])
def at(az, d):
    """A root d away from the crown in compass direction az."""
    return CROWN + np.array([np.sin(az * D) * d, -.0 - d * d * 3, np.cos(az * D) * d])


def under(s, tip, h=.004, n=22, w=.017, skip=48):
    """A quiet inner layer, so that no scalp shows between the locks."""
    for a in np.linspace(skip, 360 - skip, n): s.lock(at(a, .02), a, tip(a), w, h, thick=.22, sway=.02)


def spiky(s):
    """First reference: a wild shag. Fringe between the eyes, tips flying out all round, a tail at the nape."""
    j = lambda k: s.r.normal() * k
    under(s, lambda a: -.045 if 110 < a < 250 else -.012)
    for a, t, c in ((150, -.118, .1), (170, -.128, -.1), (190, -.124, .1), (210, -.118, -.1), (128, -.112, .10), (232, -.112, -.10), (114, -.074, .05), (246, -.074, -.05)): s.lock(at(a, .02), a, t, .0175, .010, flick=(.30, .03), curl=c, sway=.05)       # nape
    for a in (100, 122, 144, 166, 188, 210, 232, 256): s.lock(at(a, .015), a + j(4), -.050 + j(.008), .0215, .019, flick=(.62, .30), curl=j(.2), sway=.05)
    for a in (92, 268): s.lock(at(a, .02), a, -.055, .017, .015, flick=(.50, .10), curl=(.1 if a < 180 else -.1), sway=.04)
    for a, t in ((74, -.020), (286, -.020)): s.lock(at(a, .02), a, t, .019, .021, flick=(.80, .42), sway=.05)
    for a, t, sg in ((60, -.052, 1), (300, -.052, -1)): s.lock(at(a, .025), a, t, .0125, .010, flick=(.10, 0), curl=-.05 * sg, sway=.04)
    for a in (20, 62, 100, 140, 180, 222, 262, 300, 338): s.lock(at(a, .006), a + j(5), .030 + j(.01) if 80 < a < 280 else .052, .0205, .026, flick=(.55, .12), curl=j(.35), sway=.05)                                                   # top
    for a, t, w, c in ((-46, -.004, .0155, .10), (-31, .004, .0165, .16), (-15, -.002, .0165, .10), (2, -.022, .0185, -.10), (17, .002, .016, -.16), (32, .003, .0165, -.12), (47, -.006, .0155, -.06)): s.lock(at(a, .02), a, t, w, .0135 + .003 * (abs(a) < 20), curl=c, sway=.025, thick=.34)
    for a, l, c in ((-75, .095, .5), (-25, .075, .9), (55, .090, -.7), (105, .070, -.4), (200, .06, .3)): s.lock(at(a, .004), a, 0, .0095, .012, g=.75, end=l, up=1.0, curl=c, sway=.08, flick=(.2, .1))


def curtain(s):
    """Second reference: parted in the middle, falling smoothly to both brows, short at the nape."""
    j = lambda k: s.r.normal() * k
    under(s, lambda a: -.055 if 110 < a < 250 else -.006, skip=58)
    for a, t in ((130, -.082), (150, -.094), (170, -.100), (190, -.100), (210, -.094), (230, -.082)): s.lock(at(a, .02), a, t, .0165, .008, flick=(.20, .02), curl=j(.1), sway=.03)
    for a in (104, 126, 148, 169, 191, 212, 234, 256): s.lock(at(a, .012), a + j(3), -.034 + j(.006), .0225, .0165, flick=(.34, .04), curl=j(.12), sway=.04)
    for sg in (1, -1):
        for z, y, hd, t, w, h, fl in ((-.030, .112, 96, -.012, .022, .021, .36), (-.008, .115, 84, -.006, .0225, .022, .34), (.014, .112, 74, -.010, .021, .021, .30), (.034, .103, 66, -.014, .0185, .0195, .22)): s.lock((sg * .003, y, z), sg * (hd + j(2)), t + j(.004), w, h, flick=(fl, .05), curl=sg * .05, up=.35, sway=.035)
        for z, y, hd, t, w, h, c in ((.050, .096, 62, -.034, .0135, .0165, -.02), (.060, .088, 50, .000, .0140, .0165, .06), (.066, .082, 40, .009, .0125, .0170, .22), (.069, .078, 32, .022, .0085, .0175, .42)): s.lock((sg * .0035, y, z), sg * hd, t, w, h, curl=sg * c, up=.75, sway=.022, thick=.34)
        s.lock(at(sg * 84, .03), sg * 84, -.040, .013, .010, flick=(.14, .0), sway=.03)
    for a, l, c in ((-30, .065, .7), (25, .055, -.7)): s.lock((.0, .114, .004), a, 0, .008, .012, g=.6, end=l, up=1.3, curl=c, sway=.07)


def long(s):
    """Girl, long: full soft fringe, long locks framing the face, and a fall of hair to the shoulder blades."""
    j = lambda k: s.r.normal() * k
    under(s, lambda a: -.09 if 100 < a < 260 else -.03, n=24)
    for a in np.linspace(100, 260, 11): s.lock(at(a, .02), a, -.33 + .05 * abs(a - 180) / 80 + j(.012), .0235, .012, flick=(.10, .02), curl=j(.05), sway=.16, fat=.55, long=.8)
    for a in np.linspace(108, 252, 8): s.lock(at(a, .012), a, -.27 + .05 * abs(a - 180) / 72 + j(.015), .0265, .0205, flick=(.16, .04), curl=j(.06), sway=.16, fat=.5, long=.8)
    for a in (92, 268, 116, 244, 140, 220, 164, 196): s.lock(at(a, .008), a, -.10 + j(.02), .0245, .027, flick=(.12, .02), curl=j(.08), sway=.08, fat=.45)
    for sg in (1, -1):
        s.lock(at(sg * 78, .02), sg * 78, -.085, .0185, .0185, flick=(.12, .02), sway=.06)
        s.lock(at(sg * 66, .025), sg * 66, -.205, .0140, .0150, flick=(-.05, 0), curl=-.012 * sg, sway=.10, fat=.45); s.lock(at(sg * 58, .03), sg * 59, -.150, .0095, .0165, curl=-.02 * sg, sway=.08, fat=.4)
    for a, t, w, c in ((-50, -.004, .0150, .06), (-37, .010, .0150, .08), (-24, .013, .0155, .07), (-10, .008, .0155, .05), (4, .012, .0155, -.05), (18, .009, .0155, -.07), (32, .013, .015, -.08), (46, .000, .0155, -.06)): s.lock(at(a, .02), a, t, w, .0145, curl=c, sway=.02, thick=.30, fat=.5)
    for a, l, c in ((-20, .115, .9), (30, .07, -.9)): s.lock(at(a, .004), a, 0, .0062, .012, g=.9, end=l, up=1.5, curl=c, flick=(.7, -.5), sway=.10)


def bob(s):
    """Girl, short: a rounded bob that turns in at the chin, with the fringe swept to one side."""
    j = lambda k: s.r.normal() * k
    under(s, lambda a: -.075 if 90 < a < 270 else -.04, n=24)
    for a in np.linspace(98, 262, 10): s.lock(at(a, .02), a, -.108 + j(.005), .0225, .013, flick=(-.16, 0), curl=j(.05), sway=.05, fat=.62)
    for a in np.linspace(88, 272, 9): s.lock(at(a, .01), a, -.086 + j(.006), .0255, .0225, flick=(-.10, 0), curl=j(.06), sway=.05, fat=.6)
    for a in (110, 146, 180, 214, 250): s.lock(at(a, .006), a, -.040 + j(.01), .024, .028, flick=(.12, .02), curl=j(.1), sway=.05)
    for sg in (1, -1):
        s.lock(at(sg * 74, .02), sg * 74, -.112, .0185, .0190, flick=(-.14, 0), curl=-.02 * sg, sway=.05, fat=.55); s.lock(at(sg * 61, .025), sg * 62, -.098, .0125, .0165, flick=(-.12, 0), curl=-.03 * sg, sway=.04, fat=.5)
    p = (.022, .104, .030)
    for hd, t, w, c, h in ((-74, -.030, .0165, .10, .0185), (-60, -.002, .0170, .12, .0185), (-46, .006, .0165, .13, .0180), (-31, .010, .016, .12, .0175), (-16, .012, .0145, .10, .0170), (0, .016, .0115, .05, .0165)): s.lock(p, hd, t, w, h, curl=c, up=.35, sway=.02, fat=.5)
    for hd, t, w, c in ((62, -.020, .0165, -.05), (44, .004, .015, -.10), (26, .016, .0115, -.16)): s.lock(p, hd, t, w, .0175, curl=c, up=.4, sway=.02, fat=.5)
    s.lock(at(20, .004), 20, 0, .0065, .012, g=.9, end=.105, up=1.5, curl=-.9, flick=(.7, -.5), sway=.10)


STYLES = {'boy': dict(spiky=spiky, curtain=curtain), 'girl': dict(long=long, bob=bob)}[WHO]


def build(part, cloth):
    from scipy.spatial import cKDTree
    for i, (n, f) in enumerate(STYLES.items()):
        s = Style((cKDTree(cloth[0]), *cloth), 7 + i); f(s); m = s.mesh(); part('hair-' + n, 'hair', m); print(n, len(s.L), 'locks', [l for l in s.log if l[1] and l[1] - l[2] > .035] if os.environ.get('LOG') else '')
