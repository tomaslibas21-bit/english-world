"""Cleans up bake.py's light (each piece by itself, so no light leaks between them) and saves it as the game's picture:
square root of the light over LIGHT_SCALE (stage.ts). python3 light.py light.npy shapes-dir out.webp"""
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter
L = np.load(sys.argv[1]); S = L.shape[0]; SCALE = 2.4
lit = (L.sum(-1) > 0).astype(np.float32)
import cv2
x = np.log1p(L * 4).astype(np.float32); y = cv2.bilateralFilter(x, 5, 0.12, 1.6); y = np.where(lit[..., None] > 0, y, x); L = np.expm1(y) / 4
# empty texels take their neighbours' light, so nothing dark bleeds in at the edges or in the smaller sizes
for s in (1.0, 2.5, 7.0):
    w = gaussian_filter(lit, s); f = np.stack([gaussian_filter(L[..., c] * lit, s) for c in range(3)], -1) / np.maximum(w, 1e-4)[..., None]; fill = (lit == 0) & (w > 0.02); L = np.where(fill[..., None], f, L); lit = np.where(fill, 1, lit)
im = (np.clip(np.sqrt(np.clip(L / SCALE, 0, 1)), 0, 1) * 255 + .5).astype(np.uint8); im = Image.fromarray(im); q = int(sys.argv[4]) if len(sys.argv) > 4 else 86
im.save(sys.argv[3], quality=q, method=6); im.resize((S // 2, S // 2), Image.BOX).save(sys.argv[3].replace(".webp", "-s.webp"), quality=78, method=6)
