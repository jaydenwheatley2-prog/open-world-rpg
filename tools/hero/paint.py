"""Paints the hero's textures: skin with stubble and scalp, eyes, brows and lashes, and a strip of tiling leather, wool, linen and metal."""
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter as blur, map_coordinates
from scipy.spatial import cKDTree
import base as b
OUT = __file__.rsplit('/tools/', 1)[0] + '/textures/'
SRC = b.SRC + 'textures/'
rng = np.random.default_rng(3)


def tiled(h, k):
    """height map -> (normal x, normal y, height, 1)"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k; l = np.sqrt(gx ** 2 + gy ** 2 + 1)
    return np.stack([.5 - gx / l * .5, .5 - gy / l * .5, h, np.ones_like(h)], -1)


def cloth():
    n = 512; y, x = np.mgrid[0:n, 0:n] / n; fbm = sum(blur(rng.normal(size=(n, n)), s, mode='wrap') * s for s in (2, 5, 12, 30)); fbm /= np.abs(fbm).max()
    pts = rng.uniform(0, 1, (2600, 2)); a = np.concatenate([pts + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); d = cKDTree(a).query(np.stack([x + fbm * .01, y + np.roll(fbm, 90, 0) * .01], -1).reshape(-1, 2), 2)[0].reshape(n, n, 2)
    lea = np.clip((d[..., 1] - d[..., 0]) * 75, 0, 1) ** .6 * .7 + fbm * .5; crease = np.exp(-np.abs(blur(rng.normal(size=(n, n)), 26, mode='wrap') * 26) * 16); lea = blur(lea, .8, mode='wrap') - crease * .35
    w = x * 40 + y * 40; tw = .5 + .5 * np.sin(2 * np.pi * w) * (.75 + .25 * np.sin(2 * np.pi * (x * 40 - y * 120))); tw = tw * .6 + .5 * fbm + .25 * blur(rng.normal(size=(n, n)), 1.2, mode='wrap')
    u, v = x * 48, y * 48; c = (np.floor(u) + np.floor(v)) % 2; over = np.where(c > .5, np.sin(np.pi * (u % 1)) ** .6, np.sin(np.pi * (v % 1)) ** .6) * np.where(c > .5, .6 + .4 * np.sin(np.pi * (v % 1)), .6 + .4 * np.sin(np.pi * (u % 1))); slub = blur(rng.normal(size=(n, n)), (1, 14), mode='wrap') * 3 + blur(rng.normal(size=(n, n)), (14, 1), mode='wrap') * 3; li = over * .7 + slub * .4
    sc = sum(blur(rng.normal(size=(n, n)), s, mode='wrap') * 4 for s in ((.6, 18), (18, .6), (.7, 6))); dent = blur(rng.normal(size=(n, n)), 9, mode='wrap') * 9; me = .5 + sc * .25 + dent * .5
    im = np.concatenate([tiled(h, k) for h, k in ((lea, 1.6), (tw, 1.3), (li, 1.5), (me, .5))]); im[..., 2] = np.concatenate([np.clip((h - h.mean()) / h.std() * .2 + .5, 0, 1) for h in (lea, tw, li, me)])
    Image.fromarray((np.clip(im[..., :3], 0, 1) * 255).astype('u1')).save(OUT + 'hero_cloth.jpg', quality=92)


def uvmap(f, size, faces):
    """Paint a value given per body vertex into the skin's texture space."""
    t, tu = b.tris(faces); o = np.zeros((size, size)); c = np.zeros((size, size)); U = b.UV * [1, -1] + [0, 1]
    for a, s in zip(t, tu):
        p = U[s] * size; lo = np.floor(p.min(0)).astype(int) - 1; hi = np.ceil(p.max(0)).astype(int) + 2; lo = np.maximum(lo, 0); hi = np.minimum(hi, size)
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]) + .5, np.arange(lo[1], hi[1]) + .5); d = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
        if abs(d) < 1e-9: continue
        u = ((p[1, 1] - p[2, 1]) * (X - p[2, 0]) + (p[2, 0] - p[1, 0]) * (Y - p[2, 1])) / d; v = ((p[2, 1] - p[0, 1]) * (X - p[2, 0]) + (p[0, 0] - p[2, 0]) * (Y - p[2, 1])) / d; w = 1 - u - v; k = (u > -.08) & (v > -.08) & (w > -.08)
        o[lo[1]:hi[1], lo[0]:hi[0]][k] = (u * f[a[0]] + v * f[a[1]] + w * f[a[2]])[k]; c[lo[1]:hi[1], lo[0]:hi[0]][k] = 1
    return o


def skin():
    from hair import scalp, HAIR
    n = 2048; im = np.asarray(Image.open(SRC + 'skin_young_caucasian_male_bare.jpg').convert('RGB').resize((n, n))).astype(float) / 255
    fc = np.nonzero(b.REGION[b.QUADS].min(1) == 0)[0]; P, N = b.P, b.BN; eye = b.JOINT('eye.L'); chin = P[:13380][np.abs(P[:13380, 0]) < .01]; my = P[b.META['joints']['jaw____tail']].mean(0) if 'jaw____tail' in b.META['joints'] else None
    s = scalp(P); s = s[cKDTree(P).query(P, 14)[1]].mean(1); cap = uvmap(np.clip(s / .016 + .3, 0, 1), n, fc); g = rng.normal(size=(n, n)); hairs = np.clip(.62 + blur(g, (.7, 3)) * 1.6, 0, 1)
    cap = np.clip(np.clip(cap, 0, 1) ** 1.6 * .85 * np.clip(.35 + cap + blur(g, (.8, 3)) * 1.5, 0, 1), 0, 1); im = im * (1 - (cap * (.55 + .4 * hairs))[..., None]) + np.array(HAIR) ** (1 / 2.2) * .62 * (cap * (.55 + .4 * hairs))[..., None]
    # stubble: jaw, chin, upper lip and a little down the neck
    lip = np.array([0, eye[1] - .070, 0]); ax = np.abs(P[:, 0]); y = P[:, 1] - eye[1]; front = P[:, 2] - b.JOINT('head')[2]
    jaw = np.clip((-.048 - .35 * np.clip(ax - .025, 0, .05) * -1 - y) / .02, 0, 1) * np.clip((y + .150) / .03, 0, 1) * np.clip((front + .012) / .03, 0, 1); jaw *= 1 - np.clip(1 - np.hypot(ax / .027, (y + .071) / .0095), 0, 1) ** .3; jaw *= np.where((y > -.056) & (ax > .032) & (ax < .055), .25, 1)
    st = uvmap(jaw, n, fc); dots = np.clip(blur(rng.normal(size=(n, n)), .75) * 3.2 - .15, 0, 1); im *= 1 - (st * (.10 + .20 * dots))[..., None] * np.array([.75, .82, .85])
    # colour in cheeks, nose and round the eyes; a pale scar through the left brow
    ck = uvmap(np.exp(-((ax - .043) / .018) ** 2 - ((y + .035) / .016) ** 2) * (front > .05) + .8 * np.exp(-(ax / .012) ** 2 - ((y + .040) / .013) ** 2) * (front > .08), n, fc); im *= 1 - ck[..., None] * np.array([-.01, .10, .09]); sock = uvmap(np.exp(-(np.hypot(ax - eye[0], (y + .002) * 1.25) / .017) ** 2) * (front > .04), n, fc); im *= 1 - sock[..., None] * np.array([.16, .20, .17])
    d = np.stack([P[:, 0] - eye[0] - .012, y - .004], 1); r = d @ [.28, .96]; w = np.abs(d @ [.96, -.28]); sc = uvmap(np.where(P[:, 2] > eye[2], w, 1), n, fc); sr = uvmap(np.where(P[:, 2] > eye[2], r, 1), n, fc); sm = np.exp(-(sc / .0011) ** 2) * (np.abs(sr) < .034) * (sr != 0) * (sc != 0); sm = blur(sm, 1); im = im * (1 - .45 * sm[..., None]) + np.array([.93, .74, .68]) * .45 * sm[..., None]
    im = im ** 1.06 * [1, .985, .965]; Image.fromarray((np.clip(im, 0, 1) * 255).astype('u1')).save(OUT + 'hero_skin.jpg', quality=87)


def small():
    e = Image.open(SRC + 'eyes_grey.png').convert('RGB'); a = np.asarray(e).astype(float) / 255; o = a.copy()
    from scipy.ndimage import label
    H, W = a.shape[:2]; Y, X = np.mgrid[0:H, 0:W]
    dark = a.max(-1) < .12; l, k = label(dark); sizes = [(np.sum(l == i), i) for i in range(1, k + 1)]
    for _, i in sorted(sizes)[-2:]:
        cy, cx = Y[l == i].mean(), X[l == i].mean(); r = np.hypot(X - cx, Y - cy); m = np.clip((122 - r) / 8, 0, 1) * np.clip((r - 34) / 5, 0, 1); t = np.clip((r - 36) / 80, 0, 1)[..., None]; g = a.mean(-1, keepdims=True); col = np.array([.62, .44, .16]) * (1 - t) ** 1.4 + np.array([.20, .43, .40]) * (1 - (1 - t) ** 1.4); o = o * (1 - m[..., None]) + np.clip(col * (g * 2.1) * (1 - .55 * np.clip((t - .82) / .18, 0, 1)), 0, 1) * m[..., None]
    Image.fromarray((o * 255).astype('u1')).resize((512, 512), Image.LANCZOS).save(OUT + 'hero_eye.jpg', quality=90)
    im = Image.new('L', (1024, 512)); im.paste(Image.open(SRC + 'eyebrows_eyebrow008.png').convert('RGBA').split()[3], (0, 0)); im.paste(Image.open(SRC + 'eyelashes_eyelashes01.png').convert('RGBA').split()[3], (512, 0)); im.save(OUT + 'hero_brow.png')
    Image.open(SRC + 'teeth_teeth_base.png').convert('RGB').resize((512, 512), Image.LANCZOS).save(OUT + 'hero_teeth.jpg', quality=88)


def strands():
    """Eight different locks side by side: brightness in red, strand order in green, cover in alpha."""
    W, H, S = 1024, 1024, 2; val = np.zeros((H, W)); al = np.zeros((H, W)); dep = np.zeros((H, W)); ys = np.arange(H); xs = np.arange(W)
    for c in range(8):
        w = W // 8; x0 = c * w; cnt = [46, 40, 34, 44, 28, 38, 22, 32][c]
        for k in range(cnt):
            z = k / cnt; a = rng.normal() * .30; a = np.clip(a, -.46, .46); tip = a * rng.uniform(.25, .9) + rng.normal() * .05; end = rng.uniform(.62, 1.0); t = ys / H; cx = x0 + w * (.5 + a + (tip - a) * t ** 1.4 + .018 * np.sin(t * rng.uniform(4, 11) + rng.uniform(0, 6))); r = rng.uniform(1.1, 2.5) * (1 - .35 * t) * np.clip((end - t) / .22, 0, 1) ** .6
            b_ = np.clip(.62 + rng.normal() * .16 + z * .16, .2, 1); d = np.abs(xs[None, x0:x0 + w] - cx[:, None]); m = np.clip(r[:, None] + .5 - d, 0, 1) * (r[:, None] > .12); sh = b_ * (1 - .35 * np.clip(d / np.maximum(r[:, None], .3), 0, 1) ** 2)
            v = val[:, x0:x0 + w]; v[:] = v * (1 - m) + sh * m; q = dep[:, x0:x0 + w]; q[:] = q * (1 - m) + (.35 + .65 * z) * m; g = al[:, x0:x0 + w]; g[:] = np.maximum(g, m)
        al[:, x0:x0 + 2] = al[:, x0 + w - 2:x0 + w] = 0
    k = al < .02; f = blur(val * al, 4) / np.maximum(blur(al, 4), 1e-3); val = np.where(k, np.clip(f, 0, 1), val); im = np.stack([val, np.where(k, .5, dep), val, al], -1)
    Image.fromarray((np.clip(im, 0, 1) * 255).astype('u1'), 'RGBA').save(OUT + 'hero_hair.webp', quality=88, exact=True)


if __name__ == '__main__':
    import sys
    for f in sys.argv[1:] or ('cloth', 'skin', 'small', 'strands'): globals()[f]()
