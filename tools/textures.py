"""Builds textures/ from scanned CC0 sources plus a few generated materials.
usage: python3 tools/textures.py <aframe-enviropacks/asset> <ez-tree/src>
Each material becomes NN_c.jpg (colour), NN_n.jpg (normal x, normal y, roughness) and NN_h.jpg (height, occlusion)."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
Image.MAX_IMAGE_PIXELS = None
A, EZ = sys.argv[1], sys.argv[2]; S = 1024; OUT = 'textures'; os.makedirs(OUT, exist_ok=True)
rs = np.random.RandomState(5)
def im(p, mode='RGB'): return np.asarray(Image.open(p).convert(mode).resize((S, S), Image.LANCZOS)).astype(np.float32) / 255
def blur(a, r):  # wraps, so results tile
    f = np.fft.fft2(a); k = np.fft.fftfreq(S) * S; g = np.exp(-2 * (np.pi * r / S) ** 2 * (k[:, None] ** 2 + k[None] ** 2)); return np.real(np.fft.ifft2(f * g))
def norm(a): lo, hi = np.percentile(a, 1), np.percentile(a, 99); return np.clip((a - lo) / (hi - lo + 1e-6), 0, 1)
def noise(beta=1.8, lo=1, seed=None):
    r = np.random.RandomState(seed) if seed is not None else rs; k = np.fft.fftfreq(S) * S; q = np.sqrt(k[:, None] ** 2 + k[None] ** 2); q[0, 0] = 1; amp = q ** (-beta); amp[q < lo] = 0
    return norm(np.real(np.fft.ifft2(np.fft.fft2(r.randn(S, S)) * amp)))
def nrm(h, k): return np.stack([(np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k, (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k], -1)
def lum(c): return c @ np.array([.3, .59, .11], np.float32)
def flat(c, r=140, k=.75):  # even out large light and dark patches, which would show up as tiling
    o = c.copy()
    for i in range(3): b = blur(c[..., i], r); o[..., i] = c[..., i] - k * (b - b.mean())
    return np.clip(o, 0, 1)
def save(i, c, n, rough, h, ao):
    l = np.sqrt((n ** 2).sum(-1) + 1); n = n / l[..., None]; up = lambda a: (np.clip(a, 0, 1) * 255).astype(np.uint8)
    Image.fromarray(up(c)).save(f'{OUT}/{i:02d}_c.jpg', quality=88); Image.fromarray(up(np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, rough], -1))).save(f'{OUT}/{i:02d}_n.jpg', quality=90, subsampling=0)
    Image.fromarray(up(np.stack([h, ao, h * 0], -1))).resize((512, 512), Image.LANCZOS).save(f'{OUT}/{i:02d}_h.jpg', quality=88)
def nmap(p, gl=True): a = im(p); n = a[..., :2] * 2 - 1; z = np.maximum(a[..., 2] * 2 - 1, .3); n = n / z[..., None]; n[..., 1] *= 1 if gl else -1; n[..., 1] *= -1; return n  # y in texture space points down
def scan(i, d, c, n, r, h=None, ao=None, fix=lambda c: c, fl=.75):
    p = f'{A}/{d}/'; C = flat(im(p + c), k=fl); H = im(p + h, 'L') if h else norm(lum(C) * .6 + .4 * noise(1.6)); save(i, fix(C), nmap(p + n), im(p + r, 'L'), norm(H), im(p + ao, 'L') if ao else np.ones((S, S))); 
def desat(k, t=(1, 1, 1)): return lambda c: np.clip((lum(c)[..., None] * k + c * (1 - k)) * np.array(t), 0, 1)
def voro(n, seed, metric=2, squash=1):  # tiling cell pattern: distance to nearest, second nearest, cell id
    r = np.random.RandomState(seed); g = int(np.sqrt(n)); P = np.stack(np.meshgrid(np.arange(g), np.arange(g)), -1).reshape(-1, 2).astype(np.float32); P = (P + .5 + (r.rand(len(P), 2) - .5) * .85) / g; y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S
    d1 = np.full((S, S), 9., np.float32); d2 = d1.copy(); I = np.zeros((S, S), int); wx = (noise(2, 3, seed) - .5) * .25 / g; wy = (noise(2, 3, seed + 1) - .5) * .25 / g
    for k, (a, b) in enumerate(P):
        dx = np.abs(x + wx - a); dx = np.minimum(dx, 1 - dx); dy = np.abs(y + wy - b); dy = np.minimum(dy, 1 - dy) * squash; d = np.hypot(dx, dy) if metric == 2 else np.maximum(dx, dy); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); I = np.where(m, k, I); d1 = np.where(m, d, d1)
    return d1 * g, d2 * g, I
grunge = lum(flat(im(f'{A}/rock_05_2k_jpg/rock_05_diff_2k.jpg'), 60, 1)); grunge = norm(grunge); rockc = flat(im(f'{A}/rock_05_2k_jpg/rock_05_diff_2k.jpg'))
gr = lum(flat(im(f'{A}/mossy_rock_2k_jpg/mossy_rock_diff_2k.jpg')))
# 0 grass  1 meadow (grass thinning to stone)  2 forest floor  3 soil
c = flat(im(f'{EZ}/app/public/grass.jpg'), 90, .9); H = norm(lum(c) - blur(lum(c), 12)); n5 = noise(1.7, 2)[..., None]; c = np.clip(c * 1.75 * (.8 + .4 * n5) + np.array([.055, .03, -.005]) * n5, 0, 1); save(0, c, nrm(blur(H, 1.2), 2.2), .82 + .12 * H, H, .55 + .45 * norm(blur(H, 2)))
scan(1, 'aerial_grass_rock_2k_jpg', 'aerial_grass_rock_diff_2k.jpg', 'aerial_grass_rock_nor_2k.jpg', 'aerial_grass_rock_rough_2k.jpg', ao='aerial_grass_rock_ao_2k.jpg', fix=lambda c: np.clip(desat(.3)(c) * np.array([.86, .98, 1.15]), 0, 1))
scan(2, 'forrest_ground_03_2k_jpg', 'forrest_ground_03_diff_2k.jpg', 'forrest_ground_03_nor_2k.jpg', 'forrest_ground_03_rough_2k.jpg', ao='forrest_ground_03_AO_2k.jpg', fix=desat(.15, (.82, .82, .8)))
c = flat(im(f'{EZ}/app/public/dirt_color.jpg')); H = norm(lum(c)); save(3, np.clip(c * 1.35, 0, 1), nmap(f'{EZ}/app/public/dirt_normal.jpg'), .9 - .1 * H, H, .6 + .4 * H)
# 4 weathered rock  5 cliff with lichen  6 sandstone  7 snow
scan(4, 'rock_05_2k_jpg', 'rock_05_diff_2k.jpg', 'rock_05_nor_2k.jpg', 'rock_05_rough_2k.jpg', 'rock_05_disp_2k.jpg', 'rock_05_ao_2k.jpg', desat(.6, (1.12, 1.12, 1.14)))
scan(5, 'mossy_rock_2k_jpg', 'mossy_rock_diff_2k.jpg', 'mossy_rock_nor_2k.jpg', 'mossy_rock_rough_2k.jpg', 'mossy_rock_disp_2k.jpg', 'mossy_rock_ao_2k.jpg', desat(.62, (1.12, 1.1, 1.12)))
scan(6, 'sandstone_cracks_2k_jpg', 'sandstone_cracks_diff_2k.jpg', 'sandstone_cracks_nor_2k.jpg', 'sandstone_cracks_rough_2k.jpg', ao='sandstone_cracks_AO_2k.jpg', fix=desat(.22, (.96, .96, .98)))
scan(7, 'Snow003_2K-JPG', 'Snow003_2K_Color.jpg', 'Snow003_2K_Normal.jpg', 'Snow003_2K_Roughness.jpg', 'Snow003_2K_Displacement.jpg', fix=lambda c: np.clip(desat(.6)(c) * .95, 0, 1), fl=1)
# 8 sand with wind ripples
y, x = np.mgrid[0:S, 0:S] / S; wv = noise(2.6, 1, 3); ph = (y * 13 + x * 2 + (wv - .5) * 3.2); t = ph % 1; rip = np.where(t < .68, t / .68, (1 - t) / .32) ** 1.3; H = norm(rip * (.35 + .65 * noise(2.4, 1, 4)) + .25 * noise(1, 30, 5)); g = rs.rand(S, S)
c = np.stack([.78 + .06 * H, .655 + .055 * H, .47 + .05 * H], -1) * (.93 + .1 * g)[..., None] * (.92 + .16 * grunge)[..., None]; save(8, c, nrm(blur(H, 1.6), 5) + nrm(g, .12), .88 - .06 * g, H, .8 + .2 * H)
# 9 river gravel  10 cobbles
def stones(i, n, seed, gap, pal, k, squash=1, dark=.3):
    d1, d2, I = voro(n, seed, squash=squash); e = np.clip((d2 - d1) / gap, 0, 1); r = np.random.RandomState(seed); m = max(I.max() + 1, 1); dome = np.sqrt(np.clip(e, 0, 1)) * (1 - .35 * np.clip(d1, 0, 1)) ; H = np.clip(dome * (.75 + .35 * r.rand(m)[I]) + .1 * (grunge - .5) * e, 0, 1); base = np.array(pal)[r.randint(0, len(pal), m)][I] * (.82 + .36 * r.rand(m)[I])[..., None]
    soil = np.array([.2, .17, .135]) * (.7 + .6 * grunge)[..., None]; mk = np.clip(e * 3 - .25, 0, 1)[..., None]; c = soil * (1 - mk) + base * (.68 + .6 * gr)[..., None] * mk; save(i, c, nrm(blur(H, 1.3), k) + nrm(grunge, 1.0), .93 - .22 * mk[..., 0], H, dark + (1 - dark) * np.clip(blur(e, 3) * 1.5, 0, 1))
stones(9, 900, 11, .5, [[.46, .44, .41], [.52, .47, .4], [.38, .37, .36], [.58, .55, .5], [.42, .35, .29]], 7)
stones(10, 144, 21, .3, [[.47, .45, .42], [.42, .41, .4], [.52, .49, .44]], 9)
# 11 weathered planks
scan(11, 'brown_planks_04_2k_jpg', 'brown_planks_04_diff_2k.jpg', 'brown_planks_04_nor_2k.jpg', 'brown_planks_04_rough_2k.jpg', ao='brown_planks_04_ao_2k.jpg', fix=desat(.25, (.92, .9, .88)))
def rows(nr, nc, seed, off=.5, jit=.0, vj=.0):
    r = np.random.RandomState(seed); v = y * nr + (noise(2, 2, seed) - .5) * .12; j = np.floor(v).astype(int) % nr; u = x * nc + off * (j % 2) + (r.rand(nr)[j] * jit) + (noise(2, 2, seed + 7) - .5) * .12; i = np.floor(u).astype(int) % nc; return u % 1, v % 1, r.rand(nr, nc)[j, i], r.rand(nr, nc)[j, i] * 0 + np.random.RandomState(seed + 3).rand(nr, nc)[j, i]
# 12 dressed stone blocks
u, v, a, b = rows(10, 5, 31, .5, .6); e = np.minimum(np.minimum(u, 1 - u) * 2, np.minimum(v, 1 - v)) ; w = np.clip((e - .035 - .03 * noise(1.6, 4, 9)) / .07, 0, 1); H = norm(w * (.7 + .3 * a) + .16 * (gr - .5) * w + .05 * grunge); c = (np.array([.60, .57, .515]) * (.72 + .34 * a)[..., None] + np.array([.05, .02, -.03]) * (b - .5)[..., None]) * (.62 + .75 * gr)[..., None]; c = c * w[..., None] + np.array([.36, .34, .3]) * (.7 + .5 * grunge)[..., None] * (1 - w[..., None]); save(12, c, nrm(blur(H, 1.4), 7) + nrm(gr, 1.6), .92 - .1 * w, H, .45 + .55 * np.clip(blur(w, 3), 0, 1))
# 13 clay roof tiles
u, v, a, b = rows(12, 14, 41, .5, .1); arch = np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1)); lip = np.clip((v) * 1.0, 0, 1); H = norm(.55 * lip + .4 * arch + .1 * a) * np.clip(np.minimum(u, 1 - u) * 14, .15, 1) * np.clip((1 - v) * 16, .1, 1); c = np.array([.60, .52, .47]) * (.66 + .5 * a)[..., None] * (.62 + .7 * gr)[..., None] * (.55 + .45 * np.clip(H * 1.6, 0, 1))[..., None]; save(13, c, nrm(blur(H, 1.5), 9) + nrm(gr, 1.0), .86 - .12 * a, H, .35 + .65 * np.clip(blur(H, 4) * 1.5, 0, 1))
# 14 lime plaster
n1, n2 = noise(1.9, 1, 51), noise(1.3, 8, 52); H = norm(.6 * n1 + .5 * n2 + .3 * grunge); cr = np.clip(np.abs(noise(1.8, 2, 53) - .5) * 60, 0, 1); c = np.array([.80, .77, .71]) * (.82 + .16 * n1 + .1 * n2 + .1 * grunge)[..., None] * (.82 + .18 * cr)[..., None]; save(14, c, nrm(blur(H, 1.2), 3.5), .9 - .06 * n2, H, .85 + .15 * cr)
# 15 dark timber  16 thatch
scan(15, 'WoodFloor041_2K-JPG', 'WoodFloor041_2K_Color.jpg', 'WoodFloor041_2K_Normal.jpg', 'WoodFloor041_2K_Roughness.jpg', ao='WoodFloor041_2K_AmbientOcclusion.jpg', fix=desat(.15, (.8, .78, .76)))
f = rs.randn(S, S); F = np.fft.fft2(f); k = np.fft.fftfreq(S) * S; g = np.exp(-(k[None] / 210) ** 2 - (k[:, None] / 16) ** 2); st = norm(np.real(np.fft.ifft2(F * g))); lay = (y * 6 + .16 * noise(1.5, 4, 61)) % 1; H = norm(st * .6 + lay * .7); c = np.array([.60, .51, .36]) * (.45 + .75 * st)[..., None] * (.6 + .45 * lay)[..., None]; save(16, c, nrm(H, 3.5), .95 - .05 * st, H, .4 + .6 * H)
# 17 leaf litter: real leaf shapes scattered over soil
base = Image.fromarray((np.clip(flat(im(f'{A}/forrest_ground_03_2k_jpg/forrest_ground_03_diff_2k.jpg')) * .62, 0, 1) * 255).astype(np.uint8)).convert('RGBA'); hh = Image.new('L', (S, S), 40); src = [Image.open(f'{EZ}/lib/assets/leaves/{q}_color.png').convert('RGBA') for q in ('aspen', 'oak')]
for i in range(620):
    q = src[0 if rs.rand() < .75 else 1]; W0 = q.size[0]; z = int(W0 * .17); a0, b0 = rs.randint(int(W0 * .3), int(W0 * .6)), rs.randint(int(W0 * .1), int(W0 * .7)); l = q.crop((a0, b0, a0 + z, b0 + z)); m = Image.new('L', (z, z), 0); ImageDraw.Draw(m).ellipse((2, z * .2, z - 2, z * .8), fill=255); al = Image.fromarray(np.minimum(np.asarray(l)[..., 3], np.asarray(m))); L = np.asarray(l.convert('RGB')).astype(float); g = L.mean(-1, keepdims=True); L = (g * .45 + L * .55) * (np.array([1.0, .72, .5]) if q is src[0] else np.array([1.35, .72, .6])) * (.45 + .6 * rs.rand()); l = Image.fromarray(np.clip(L, 0, 255).astype(np.uint8)).convert('RGBA'); l.putalpha(al); s = rs.randint(46, 92); l = l.resize((s, s)).rotate(rs.randint(360), expand=True); px, py = rs.randint(S), rs.randint(S)
    for ox in (0, -S):
        for oy in (0, -S): base.paste(l, (px + ox, py + oy), l); hh.paste(60 + i // 4, (px + ox, py + oy), l.split()[3])
c = np.asarray(base.convert('RGB')).astype(np.float32) / 255; H = norm(np.asarray(hh).astype(np.float32) + 40 * lum(c)); save(17, c, nrm(blur(H, 1.2), 3), .8 - .1 * H, H, .5 + .5 * np.clip(blur(H, 3), 0, 1))
# leaves and small plants with see-through edges; colour is bled outwards so edges stay clean
def bleed(p, o, size, fix=lambda c: c):
    a = Image.open(p) if isinstance(p, str) else p; a = a.convert('RGBA').resize((size, size), Image.LANCZOS); q = np.asarray(a).astype(np.float32) / 255; col, al = fix(q[..., :3]), q[..., 3:]; acc = col * al; w = al.copy(); m = 1
    P = Image.fromarray
    out = col * (al > .5)
    for r in (2, 4, 8, 16, 32, 64): b = np.stack([np.asarray(P((acc[..., i] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) for i in range(3)], -1); bw = np.asarray(P((al[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)[..., None]; fill = b / np.maximum(bw, .5); out = np.where((out.sum(-1, keepdims=True) == 0) & (bw > 1), fill, out)
    mean = (acc.sum((0, 1)) / al.sum()); out = np.where(out.sum(-1, keepdims=True) == 0, mean, out); Image.fromarray((np.clip(np.concatenate([out, al], -1), 0, 1) * 255).astype(np.uint8)).save(o, quality=88, method=6, exact=True)
for q in ('ash', 'aspen', 'oak', 'pine'): bleed(f'{EZ}/lib/assets/leaves/{q}_color.png', f'{OUT}/leaf_{q}.webp', 512)
def frond(kind):
    Z = 1024; a = Image.new('RGBA', (Z, Z), (0, 0, 0, 0)); d = ImageDraw.Draw(a); r = np.random.RandomState(3)
    if kind == 'palm':
        for i in range(78):
            t = i / 78; yy = Z * (.97 - .93 * t); L = Z * .46 * np.sin(np.pi * min(1, .12 + t * .9)) ** .6
            for s in (-1, 1): g = r.randint(-14, 14); x2 = Z / 2 + s * L; y2 = yy - L * (.3 + .5 * t) + g; mx, my = (Z / 2 + x2) / 2, (yy + y2) / 2 - 12; d.polygon([(Z / 2, yy - 5), (mx, my - 6), (x2, y2), (mx, my + 8), (Z / 2, yy + 6)], fill=(74 + g, 98 + g, 40 + g // 2, 255))
        d.line([(Z / 2, Z), (Z / 2, Z * .03)], fill=(128, 118, 66, 255), width=9)
    elif kind == 'fern':
        for i in range(19):
            t = i / 19; yy = Z * (.95 - .9 * t); L = Z * .47 * (1 - t) ** .75 * min(1, .4 + t * 4)
            for s in (-1, 1):
                for j in range(int(5 + L / 17)): q = j / (5 + L / 17); px = Z / 2 + s * L * q; py = yy - L * .28 * q; l = (1 - q) * 25 * (1 - .55 * t) + 5; g = r.randint(-16, 16); [d.ellipse((px - 5.5, py + k * l * .42 - l * .42, px + 5.5, py + k * l * .42 + l * .42), fill=(62 + g, 88 + g, 30 + g // 2, 255)) for k in (-1, 1)]
                d.line([(Z / 2, yy), (Z / 2 + s * L, yy - L * .28)], fill=(86, 104, 48, 255), width=3)
        d.line([(Z / 2, Z), (Z / 2, Z * .05)], fill=(98, 92, 52, 255), width=7)
    return a
bleed(frond('palm'), f'{OUT}/leaf_palm.webp', 512); bleed(frond('fern'), f'{OUT}/leaf_fern.webp', 512)
for q in ('birch', 'oak', 'pine', 'willow'):
    for s, t in (('color', 'c'), ('normal', 'n')): Image.open(f'{EZ}/lib/assets/bark/{q}_{s}_1k.jpg').convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{OUT}/bark_{q}_{t}.jpg', quality=86)
# 64^3 cloud noise laid out as 8 x 8 slices: red is billowy base shape, green is fine erosion
def worley3(g, seed):
    r = np.random.RandomState(seed); P = r.rand(g, g, g, 3); Z = 64; c = (np.arange(Z) + .5) / Z * g; X = np.stack(np.meshgrid(c, c, c, indexing='ij'), -1); I = np.floor(X).astype(int); best = np.full((Z,) * 3, 9.)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for e in (-1, 0, 1): J = I + np.array([a, b, e]); Q = P[J[..., 0] % g, J[..., 1] % g, J[..., 2] % g] + J; best = np.minimum(best, ((Q - X) ** 2).sum(-1))
    return 1 - np.clip(np.sqrt(best), 0, 1)
k = np.fft.fftfreq(64) * 64; q = np.sqrt(k[:, None, None] ** 2 + k[None, :, None] ** 2 + k[None, None] ** 2); q[0, 0, 0] = 1; per = norm(np.real(np.fft.ifftn(np.fft.fftn(np.random.RandomState(8).randn(64, 64, 64)) * q ** -2.4 * (q >= 2)))); wo = .62 * worley3(4, 1) + .26 * worley3(8, 2) + .12 * worley3(16, 3); base = norm(per * .55 + wo * .6); fine = norm(.6 * worley3(8, 5) + .28 * worley3(16, 6) + .12 * worley3(28, 7)); o = np.zeros((512, 512, 3), np.uint8)
for i in range(64): Y, X = (i // 8) * 64, (i % 8) * 64; o[Y:Y + 64, X:X + 64, 0] = base[i] * 255; o[Y:Y + 64, X:X + 64, 1] = fine[i] * 255
Image.fromarray(o).save(f'{OUT}/cloud.png')
