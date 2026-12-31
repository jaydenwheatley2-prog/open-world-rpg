"""Reads the CC0 MakeHuman data (npm package ara3d-data) and sculpts the hero's body, face, teeth, brows and lashes."""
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


M = 'macrodetails/'
YOUNG = 'young-%smuscle-averageweight'
SHAPE = {
    M + 'caucasian-male-young': .85, M + 'asian-male-young': .15,
    M + 'universal-male-' + YOUNG % 'average': .45, M + 'universal-male-' + YOUNG % 'max': .55,
    M + 'proportions/male-' + YOUNG % 'average' + '-idealproportions': .4, M + 'proportions/male-' + YOUNG % 'max' + '-idealproportions': .5,
    M + 'height/male-' + YOUNG % 'average' + '-maxheight': .25,
    # a slightly heightened, storybook version of a real face
    'head/head-oval': .3, 'head/head-invertedtriangular': .25, 'head/head-fat-decr': .35, 'head/head-scale-vert-incr': .1,
    'chin/chin-width-incr': .3, 'chin/chin-prominent-incr': .35, 'chin/chin-bones-incr': .5, 'chin/chin-height-incr': .15, 'chin/chin-cleft-incr': .25,
    'nose/nose-scale-horiz-decr': .3, 'nose/nose-hump-incr': .2, 'nose/nose-point-width-decr': .3, 'nose/nose-scale-vert-incr': .1, 'nose/nose-flaring-decr': .3,
    'mouth/mouth-scale-horiz-incr': .2, 'mouth/mouth-lowerlip-volume-incr': .25, 'mouth/mouth-cupidsbow-incr': .3, 'mouth/mouth-angles-up': .15,
    'forehead/forehead-temple-decr': .1, 'eyebrows/eyebrows-trans-forward': .35, 'eyebrows/eyebrows-trans-down': .35, 'neck/neck-scale-horiz-incr': .2,
    'torso/torso-vshape-incr': .35,
}
for s in 'lr':
    SHAPE.update({f'eyes/{s}-eye-scale-incr': .38, f'eyes/{s}-eye-corner2-up': .3, f'eyes/{s}-eye-height2-decr': .1, f'eyes/{s}-eye-bag-decr': .5,
                  f'cheek/{s}-cheek-bones-incr': .55, f'cheek/{s}-cheek-volume-decr': .45, f'cheek/{s}-cheek-inner-decr': .3, f'ears/{s}-ear-wing-decr': .4})
D = {k: target(k) for k in SHAPE}
P = P0 + sum(D[k] * v for k, v in SHAPE.items())
BODY = np.arange(len(P)) < 13380
FLOOR = P[BODY, 1].min()
SCALE = 1.80 / (P[BODY, 1].max() - FLOOR)          # finished height in metres
fit = lambda v: (v - [0, FLOOR, 0]) * SCALE
RAW, P = P, fit(P)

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

# ---- face shapes
E = 'expression/units/caucasian/'
FACE = {'blinkL': 'eye-left-closure', 'blinkR': 'eye-right-closure', 'wideL': 'eye-left-opened-up', 'wideR': 'eye-right-opened-up', 'squintL': 'eye-left-slit', 'squintR': 'eye-right-slit',
        'browDownL': 'eyebrows-left-down', 'browDownR': 'eyebrows-right-down', 'browOutL': 'eyebrows-left-extern-up', 'browOutR': 'eyebrows-right-extern-up', 'browInL': 'eyebrows-left-inner-up', 'browInR': 'eyebrows-right-inner-up', 'browUpL': 'eyebrows-left-up', 'browUpR': 'eyebrows-right-up',
        'open': 'mouth-open', 'smile': 'mouth-corner-puller', 'part': 'mouth-part-later', 'frown': 'mouth-depression', 'grimace': 'mouth-depression-retraction', 'pucker': 'mouth-pursing', 'stretch': 'mouth-retraction', 'cheeks': 'mouth-upward-retraction', 'lipUp': 'mouth-elevation', 'press': 'mouth-compression', 'flare': 'mouth-eversion', 'jut': 'mouth-protusion',
        'sneerL': 'nose-left-elevation', 'sneerR': 'nose-right-elevation', 'nostrilL': 'nose-left-dilatation', 'nostrilR': 'nose-right-dilatation', 'neck': 'neck-platysma'}
FACE = {k: target(E + v) * SCALE for k, v in FACE.items()}


def proxy(name):
    """A part that MakeHuman ties to the body: follows the body's shape, weights and every face shape."""
    m, a = load(f'proxies/{name}.pack')
    r, w, o = a['refs'].reshape(-1, 3).astype(int), a['weights'].reshape(-1, 3).astype(float), a['offsets'].reshape(-1, 3).astype(float)
    s = np.array([abs(RAW[i][k] - RAW[j][k]) / d for k, (i, j, d) in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
    at = lambda v: (v[r] * w[..., None]).sum(1)
    sizes = a['faceSizes'].astype(int); fv, ft = [], []; k = 0
    for n in sizes:
        q, t = a['faceVerts'][k:k + n], a['faceUVs'][k:k + n]; k += n
        for i in range(1, n - 1):
            fv.append([q[0], q[i], q[i + 1]]); ft.append([t[0], t[i], t[i + 1]])
    return dict(P=at(P) + o * s * SCALE, W=at(WEIGHT), F={k: at(v) for k, v in FACE.items()}, tri=np.array(fv, int), tuv=np.array(ft, int), UV=a['uvs'].reshape(-1, 2).astype(float))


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


def split(V, W, tri, tuv, uv, F=None, extra=None):
    """One corner per (vertex, texture point), as the graphics card needs; `weld` says which corners are the same place."""
    key = tri.astype(np.int64) * 1000003 + tuv
    u, inv = np.unique(key.ravel(), return_inverse=True)
    v, t = (u // 1000003).astype(int), (u % 1000003).astype(int)
    first = {}; weld = np.array([first.setdefault(a, i) for i, a in enumerate(v)])
    o = dict(P=V[v], W=W[v], UV=uv[t], I=inv.reshape(-1, 3), weld=weld, src=v)
    if F: o['F'] = {k: f[v] for k, f in F.items()}
    for k, e in (extra or {}).items(): o[k] = e[v]
    return o


BN = normals(P, tris(np.arange(len(QUADS)))[0])
