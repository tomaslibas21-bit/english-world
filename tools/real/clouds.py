"""Packs clouds.c's output into the sky's picture: cover on top, sunlight (square root) below, both upside up."""
import numpy as np, sys
from PIL import Image
from scipy.ndimage import grey_dilation, gaussian_filter
W, H = int(sys.argv[2]), int(sys.argv[3])
a = np.fromfile(sys.argv[1], np.float32).reshape(H, W, 2)
A, L = a[..., 0], np.sqrt(np.clip(a[..., 1] / 1.7, 0, 1))
A = gaussian_filter(A, (0.6, 0.6), mode=("nearest", "wrap"))
# sunlight outside the clouds: carried on from their edges, so the picture has no seams there
w = gaussian_filter((a[..., 0] > 0.03).astype(np.float32), 3, mode=("nearest", "wrap")); f = gaussian_filter(np.where(a[..., 0] > 0.03, L, 0), 3, mode=("nearest", "wrap")) / np.maximum(w, 1e-3)
L = np.where(a[..., 0] > 0.03, L, np.where(w > 0.02, f, 0.75)); L = gaussian_filter(L, 0.7, mode=("nearest", "wrap"))
im = np.concatenate([A[::-1], L[::-1]]); im = Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8))
im.save(sys.argv[4], quality=82, method=6); im.resize((W // 2, H), Image.LANCZOS).save(sys.argv[4].replace(".webp", "-s.webp"), quality=72, method=6)
