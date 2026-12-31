"""Paints a strip of tiling leather, wool, linen and metal for the hero's clothes."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
from scipy.spatial import cKDTree
OUT = __file__.rsplit('/tools/', 1)[0] + '/textures/'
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


if __name__ == '__main__':
    cloth()
