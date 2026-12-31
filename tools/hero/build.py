"""Writes data/hero-boy.json or data/hero-girl.json: run  WHO=girl ARA3D=<ara3d-data>/assets python3 tools/hero/build.py"""
import base64, json, os, struct, sys
import numpy as np
from base import *
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
parts, blobs, size = [], [], 0


def put(a, t):
    global size
    b = np.ascontiguousarray(a).astype(t).tobytes(); b += b'\0' * (-len(b) % 4)
    blobs.append(b); size += len(b); return [size - len(b), int(np.asarray(a).size), t]


def fine(a):
    """Numbers kept in two bytes each, with one scale for the lot."""
    a = np.asarray(a, float); s = max(np.abs(a).max(initial=0), 1e-9) / 32767; return put(np.round(a / s), 'i2') + [float(f'{s:.8g}')]


def part(name, mat, o, **more):
    w = o['W']; k = np.argsort(-w, 1)[:, :4]; v = np.take_along_axis(w, k, 1); v /= v.sum(1, keepdims=True)
    q = np.round(v * 255).astype(int); q[:, 0] += 255 - q.sum(1)
    d = dict(name=name, mat=mat, P=fine(o['P']), J=put(k, 'u1'), W=put(q, 'u1'), I=put(o['I'], 'u2' if len(o['P']) < 65536 else 'u4'), **more)
    for n in ('UV', 'N', 'A', 'C', 'T', 'S'):
        if o.get(n) is not None: d[n] = fine(o[n])
    parts.append(d)


def skin(name, faces):
    t = tris(faces)[0]; u, i = np.unique(t, return_inverse=True); part(name, 'skin', dict(P=P[u], W=WEIGHT[u], I=i.reshape(-1, 3), N=BN[u], S=BN[u]))


import head
mid = P[QUADS].mean(1); R = REGION[QUADS].min(1); wrist = JOINT('wrist.L') * np.where(mid[:, :1] > 0, [1, 1, 1], [-1, 1, 1])
skin('chest', np.nonzero((mid[:, 1] > JOINT('clavicle.L')[1] - .10) & (mid[:, 1] < head.NECK[1] - .005) & (np.abs(mid[:, 0]) < .13) & (R < 5) & (R >= 1))[0])
skin('hands', np.nonzero((R == 6) | ((R == 5) & (np.linalg.norm(mid - wrist, axis=1) < (.07 if GIRL else .30))))[0])
head.build(part)

import outfit
extra = outfit.ranger(part)
import adventurer
extra['outfits']['adventurer'] = adventurer.build(part)
top = json.dumps(dict(bones=[dict(n=n, p=PAR[i], h=[round(float(x), 5) for x in HEADS[i]], t=[round(float(x), 5) for x in TAILS[i]]) for i, n in enumerate(ORDER)], head=head.META, parts=parts, **extra)).encode()
top += b' ' * (-len(top) % 4)
# kept as text inside JSON, because some hosts do not serve binary files
json.dump(dict(hero=base64.b64encode(struct.pack('<I', len(top)) + top + b''.join(blobs)).decode()), open(ROOT + f'/data/hero-{WHO}.json', 'w'))
print(WHO, (len(top) + size) // 1024, 'KB', {p['name']: (p['P'][1] // 3, p['I'][1] // 3) for p in parts})
