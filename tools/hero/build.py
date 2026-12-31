"""Writes data/hero.json: run  ARA3D=<ara3d-data>/assets python3 tools/hero/build.py"""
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
    for n in ('UV', 'N', 'A', 'C', 'T'):
        if o.get(n) is not None: d[n] = fine(o[n])
    if o.get('weld') is not None: d['weld'] = put(o['weld'], 'u2')
    if o.get('F'):
        d['F'] = {}
        for n, f in o['F'].items():
            i = np.nonzero(np.abs(f).max(1) > 2e-5)[0]
            if len(i): d['F'][n] = [put(i, 'u2'), put(np.round(f[i] * 1e5), 'i2')]
    parts.append(d)


mid = P[QUADS].mean(1)
R = REGION[QUADS].min(1)
face = np.nonzero((R == 0) | (R == 1) | ((mid[:, 1] > JOINT('clavicle.L')[1] - .10) & (np.abs(mid[:, 0]) < .13) & (R < 5)))[0]
hand = np.nonzero((R == 6) | ((R == 5) & (np.linalg.norm(mid - JOINT('wrist.L') * np.where(mid[:, :1] > 0, [1, 1, 1], [-1, 1, 1]), axis=1) < .07)))[0]
part('face', 'skin', split(P, WEIGHT, *tris(face), UV, FACE))
part('hands', 'skin', split(P, WEIGHT, *tris(hand), UV))
for n, f, m in (('brows', 'eyebrows_eyebrow008', 'brow'), ('lashes', 'eyelashes_eyelashes01', 'lash'), ('teeth', 'teeth_teeth_base', 'teeth'), ('tongue', 'tongue_tongue01', 'tongue')):
    p = proxy(f); part(n, m, split(p['P'], p['W'], p['tri'], p['tuv'], p['UV'], p['F']))
e = proxy('eyes_low-poly'); eyes = []
for s, n in ((1, 'L'), (-1, 'R')):
    t = e['P'][e['tri']].mean(1)[:, 0] * s > 0; o = split(e['P'], e['W'], e['tri'][t], e['tuv'][t], e['UV'])
    c = (o['P'].min(0) + o['P'].max(0)) / 2; eyes.append([*c]); part('eye' + n, 'eye', o)

import outfit
extra = outfit.build(part)
head = json.dumps(dict(bones=[dict(n=n, p=PAR[i], h=[round(float(x), 5) for x in HEADS[i]], t=[round(float(x), 5) for x in TAILS[i]]) for i, n in enumerate(ORDER)], eyes=eyes, parts=parts, **extra)).encode()
head += b' ' * (-len(head) % 4)
# kept as text inside JSON, because some hosts do not serve binary files
json.dump(dict(hero=base64.b64encode(struct.pack('<I', len(head)) + head + b''.join(blobs)).decode()), open(ROOT + '/data/hero.json', 'w'))
print('hero.json', (len(head) + size) // 1024, 'KB', {p['name']: (p['P'][1] // 3, p['I'][1] // 3) for p in parts})
