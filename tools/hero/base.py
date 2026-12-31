"""Reads the CC0 MakeHuman data (npm package ara3d-data) and shapes the hero's body. WHO=boy or WHO=girl picks which."""
import json, os, struct, zlib
import numpy as np

SRC = os.environ.get('ARA3D', 'ara3d-data/package/assets') + '/'
TYPES = {'Uint32Array': '<u4', 'Uint16Array': '<u2', 'Uint8Array': 'u1', 'Float32Array': '<f4'}


def load(name):
    z = zlib.decompress(open(SRC + name, 'rb').read(), 47)
    n = struct.unpack('<I', z[4:8])[0]
    h = json.loads(z[8:8 + n].decode().rstrip('\0 '))
    return h['meta'], {a['name']: np.frombuffer(z, TYPES[a['type']], a['length'], 8 + n + a['offset']) for a in h['arrays']}


META, B = load('base.pack')
TM, T = load('targets.pack')
P0 = B['positions'].reshape(-1, 3).astype(float)
QUADS = B['faceVerts'].reshape(-1, 4).astype(int)
QUV = B['faceUVs'].reshape(-1, 4).astype(int)
UV = B['uvs'].reshape(-1, 2).astype(float)
REGION = B['regions']


def target(name):
    """One MakeHuman shape as an (n, 3) array of offsets in decimetres."""
    o, n, s = TM['targets'][name]
    d = np.zeros_like(P0)
    c = [np.cumsum(T[a + 'lo'][o:o + n].astype(np.uint16) | (T[a + 'hi'][o:o + n].astype(np.uint16) << 8), dtype=np.uint16).astype(np.int16) * s for a in 'xyz']  # stored as running differences
    d[np.cumsum(T['idx'][o:o + n].astype(int))] = np.stack(c, 1)
    return d


WHO = os.environ.get('WHO', 'boy'); GIRL = WHO == 'girl'
M = 'macrodetails/'
YOUNG = 'young-%smuscle-averageweight'
SEX = 'female' if GIRL else 'male'
# body sliders (0 to 1); the head is made separately in head.py
SHAPE = {
    M + f'caucasian-{SEX}-young': .5, M + f'asian-{SEX}-young': .5,
    M + f'universal-{SEX}-' + YOUNG % 'average': .8, M + f'universal-{SEX}-' + YOUNG % 'max': .2,
    M + f'proportions/{SEX}-' + YOUNG % 'average' + '-idealproportions': .7,
    M + f'height/{SEX}-' + YOUNG % 'average' + '-maxheight': .3,
    **({'breast/breast-point-decr': 1, 'breast/female-young-averagemuscle-averageweight-mincup-averagefirmness': .5} if GIRL else {}),
    'neck/neck-scale-horiz-decr': .5, 'neck/neck-scale-depth-decr': .4, 'torso/torso-vshape-incr': 0 if GIRL else .3,
}
HEIGHT = 1.68 if GIRL else 1.79                    # finished height in metres, without hair
D = {k: target(k) for k in SHAPE}
P = P0 + sum(D[k] * v for k, v in SHAPE.items())
BODY = np.arange(len(P)) < 13380
FLOOR = P[BODY, 1].min()
SCALE = HEIGHT / (P[BODY, 1].max() - FLOOR)
fit = lambda v: (v - [0, FLOOR, 0]) * SCALE
def tris(faces):
    """Triangles and their texture corners for some of the body's four-sided faces."""
    q, t = QUADS[faces], QUV[faces]
    return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), np.concatenate([t[:, [0, 1, 2]], t[:, [0, 2, 3]]])


def normals(V, tri):
    n = np.cross(V[tri[:, 1]] - V[tri[:, 0]], V[tri[:, 2]] - V[tri[:, 0]])
    o = np.zeros_like(V)
    for k in range(3):
        np.add.at(o, tri[:, k], n)
    return o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12)


BN0 = lambda V: normals(V, tris(np.arange(len(QUADS)))[0])
P = fit(P)
if GIRL:                                           # clothes are cut from the body: an even chest lets them hang plainly
    _e = np.concatenate([QUADS[:, [i, (i + 1) % 4]] for i in range(4)]); _e = _e[(_e < 13380).all(1)]; _n = np.bincount(_e.ravel(), minlength=len(P))[:, None]; _s = HEIGHT / 1.68
    _k = np.clip((P[:, 1] - 1.02 * _s) / .06, 0, 1) * np.clip((1.36 * _s - P[:, 1]) / .05, 0, 1) * np.clip(P[:, 2] / .04, 0, 1) * np.clip((.17 - np.abs(P[:, 0])) / .03, 0, 1) * (np.arange(len(P)) < 13380)
    for _ in range(130):
        _a = np.zeros_like(P); np.add.at(_a, _e[:, 0], P[_e[:, 1]]); np.add.at(_a, _e[:, 1], P[_e[:, 0]]); P = P + (_a / np.maximum(_n, 1) - P) * (.8 * _k)[:, None]
    # and no small bumps: the front of the chest becomes one simple curved surface
    _x, _y = P[:, 0] / .16, (P[:, 1] / _s - 1.19) / .17; _in = (np.arange(len(P)) < 13380) & (np.abs(_x) < 1.05) & (np.abs(_y) < 1.05) & (BN0(P)[:, 2] > .25); _t = np.stack([_x ** i * _y ** j for i in (0, 2, 4) for j in range(4)], 1)
    _c = np.linalg.lstsq(_t[_in], P[_in, 2], rcond=None)[0]; _w = np.where(_in, np.clip((1.05 - np.abs(_x)) / .35, 0, 1) * np.clip((1.05 - np.abs(_y)) / .3, 0, 1), 0); P[:, 2] += (_t @ _c - P[:, 2]) * _w

# ---- skeleton: drop the face and toe bones, whose work is done by face shapes and one toe joint
KEEP = {}
for b in META['bones']:
    n = b['name']
    KEEP[n] = n.startswith(('root', 'pelvis', 'spine', 'neck', 'head', 'clavicle', 'shoulder', 'upperarm', 'lowerarm', 'wrist', 'finger', 'upperleg', 'lowerleg', 'foot')) or n in ('toe2-1.L', 'toe2-1.R')
PARENT = {b['name']: b['parent'] for b in META['bones']}


def kept(n):
    if n.startswith('toe'):
        return 'toe2-1.' + n[-1]
    while not KEEP[n]:
        n = PARENT[n]
    return n


ORDER = []
def visit(n):
    if KEEP[n]:
        ORDER.append(n)
    for b in META['bones']:
        if b['parent'] == n:
            visit(b['name'])
visit('root')
BONE = {n: i for i, n in enumerate(ORDER)}
JOINT = lambda n, e='head': P[META['joints'][f'{n}____{e}']].mean(0)
HEADS = np.array([JOINT(n) for n in ORDER])
TAILS = np.array([JOINT(n, 'tail') for n in ORDER])
PAR = [-1 if n == 'root' else BONE[kept(PARENT[n])] for n in ORDER]

NB = len(ORDER)
WEIGHT = np.zeros((len(P), NB))
_map = [BONE[kept(b['name'])] for b in META['bones']]
for i in range(len(P)):
    for j in range(B['wOff'][i], B['wOff'][i + 1]):
        WEIGHT[i, _map[B['wBone'][j]]] += B['wVal'][j]
WEIGHT /= np.maximum(WEIGHT.sum(1, keepdims=True), 1e-9)

BN = normals(P, tris(np.arange(len(QUADS)))[0])
