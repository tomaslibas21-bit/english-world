#!/usr/bin/env python3
"""A reference sheet of four views in a grid of 2 x 2 (front, turned / profile, back) and the same sheet with only the hair in it -> the pictures hair_relief.py takes.
    python3 sheet4.py SHEET HAIR OUT      writes OUT/look.png (the four side by side), look0..3.png, look0..3-hair.png (only the hair, on white), look0..3-hair-a.png (how much of a dot is hair, if HAIR is on blue: grey and white hair)
Both pictures come from the same chat ("keep ONLY the hair … do not move, scale or crop anything"); how far they lie apart is measured and taken back. Afterwards: marks.py look0.png look1.png."""
import sys, numpy as np, cv2
sheet, hair, out = sys.argv[1:4]; S, I = cv2.imread(sheet), cv2.imread(hair); I = cv2.resize(I, S.shape[1::-1], interpolation=cv2.INTER_AREA) if I.shape != S.shape else I; h, w = S.shape[0] // 2, S.shape[1] // 2; blue = I[4:40, 4:200].reshape(-1, 3).mean(0); on_blue = blue[0] > 180 and blue[2] < 90; L = []
for i, (r, c) in enumerate(((0, 0), (0, 1), (1, 0), (1, 1))):
    v, k = S[r * h:(r + 1) * h, c * w:(c + 1) * w].copy(), I[r * h:(r + 1) * h, c * w:(c + 1) * w].astype(np.float32); a = None
    if on_blue:
        a = np.clip(1 - (k[..., 0] - np.maximum(k[..., 1], k[..., 2])) / (blue[0] - max(blue[1], blue[2])), 0, 1); a = np.clip((a - .06) / .88, 0, 1); f = np.clip((k - blue * (1 - a[..., None])) / np.maximum(a, .15)[..., None], 0, 255); f[..., 0] = np.minimum(f[..., 0], np.maximum(f[..., 1], f[..., 2]) * 1.03)
        # (at its edge what has colour is skin: a band of forehead came with the hair)
        b = cv2.GaussianBlur(v.astype(np.float32), (0, 0), .8); t = np.clip((.36 - np.ptp(b, axis=2) / np.maximum(b.max(2), 1)) / .18, 0, 1); edge = np.clip(1.6 - cv2.distanceTransform((a > .5).astype(np.uint8), cv2.DIST_L2, 5) / 16, 0, 1); a = a * (1 - edge * (1 - t * t * (3 - 2 * t))); m_ = f.mean(2, keepdims=True); f = m_ + (f - m_) * (1 - .8 * edge[..., None]); k = f * a[..., None] + 254. * (1 - a[..., None])
    solid = (a > .9 if on_blue else k.max(2) < 95); g, q = (cv2.GaussianBlur(cv2.cvtColor(x.astype(np.uint8), cv2.COLOR_BGR2GRAY), (0, 0), 1).astype(np.float32) for x in (v, k)); best = min((float(np.abs(np.roll(np.roll(q, dy, 0), dx, 1) - g)[np.roll(np.roll(solid, dy, 0), dx, 1)].mean()), dx, dy) for dy in range(-6, 7) for dx in range(-6, 7)); print(f"view {i}: {int(solid.sum())} dots of hair, the two apart by {best[1:]} dots, then {best[0]:.1f} of 255")
    mv = lambda x: np.roll(np.roll(x, best[2], 0), best[1], 1); cv2.imwrite(f"{out}/look{i}.png", v); cv2.imwrite(f"{out}/look{i}-hair.png", mv(k).clip(0, 255).astype(np.uint8)); L.append(v)
    if a is not None: cv2.imwrite(f"{out}/look{i}-hair-a.png", (mv(a) * 255).astype(np.uint8))
cv2.imwrite(f"{out}/look.png", np.concatenate(L, 1))
