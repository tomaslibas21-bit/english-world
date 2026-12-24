"""Packs desert_sky.c's output into one grey picture, four strips one above the other, each upside up: the clouds' cover,
the square root of the afternoon's sunlight on them and of the dusk's, and the ice clouds' cover (sky.ts puts them together)."""
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter
W, H = int(sys.argv[2]), int(sys.argv[3])
a = np.fromfile(sys.argv[1], np.float32).reshape(H, W, 4); g = lambda x, s: gaussian_filter(x, s, mode=("nearest", "wrap"))
on = a[..., 0] > 0.03
def light(q):
    L = np.sqrt(np.clip(q / 1.9, 0, 1)); w = g(on.astype(np.float32), 3); f = g(np.where(on, L, 0), 3) / np.maximum(w, 1e-3)
    return g(np.where(on, L, np.where(w > 0.02, f, 0.6)), 0.7)
im = Image.fromarray((np.clip(np.concatenate([x[::-1] for x in (g(a[..., 0], 0.6), light(a[..., 1]), light(a[..., 2]), a[..., 3])]), 0, 1) * 255 + 0.5).astype(np.uint8))
im.save(sys.argv[4], quality=78, method=6); im.resize((W // 2, H * 2), Image.LANCZOS).save(sys.argv[4].replace(".webp", "-s.webp"), quality=70, method=6)
