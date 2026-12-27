#!/usr/bin/env python3
"""A photographed face made smoother: its moles taken out (but the ones named), blotches and pores softer; eyes, brows, lips, nostrils and the hairline stay as they are.
    python3 smoother.py IN-face.webp OUT-face.webp ID-zone.webp [keep=X,Y;X,Y ...] [mid=.5] [fine=.7]      (places in a thousandth of the picture)
    … only=X,Y,R;…        nothing else but what is at these places goes      … ease=X,Y,W,H,SHARE;…        deep lines there get that much shallower, and nothing else"""
import sys, numpy as np, cv2
src, out, zone = sys.argv[1:4]; o = dict(a.split("=") for a in sys.argv[4:]); keep = [tuple(map(float, p.split(","))) for p in o.get("keep", "").split(";") if p]; mid, fine = float(o.get("mid", .5)), float(o.get("fine", .7))
places = lambda k: [tuple(map(float, p.split(","))) for p in o.get(k, "").split(";") if p]
if "only" in o or "ease" in o:
    I = cv2.imread(src); H, W = I.shape[:2]; m = np.zeros((H, W), np.uint8); [cv2.circle(m, (int(x * W / 1000), int(y * H / 1000)), int(r * W / 1000), 255, -1) for x, y, r in places("only")]; g = cv2.inpaint(I, m, 5, cv2.INPAINT_TELEA) if m.any() else I
    if m.any(): k = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 1.6)[..., None]; r = np.random.RandomState(1); fine = I.astype(np.float32) - cv2.GaussianBlur(I, (0, 0), 3); n = np.roll(fine, (int(.035 * H), int(.02 * W)), (0, 1)); g = np.clip(g + n * k + .5, 0, 255).astype(np.uint8)  # (the pores of the skin beside it)
    f = g.astype(np.float32); Y, X = np.mgrid[0:H, 0:W].astype(np.float32); d = int(.030 * W) | 1; up = cv2.GaussianBlur(cv2.morphologyEx(cv2.medianBlur(g, 5), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))), (0, 0), .006 * W).astype(np.float32); low = cv2.GaussianBlur(g, (0, 0), .0022 * W).astype(np.float32)
    for x, y, w, h, k in places("ease"): f += np.maximum(0, up - low) * k * np.clip(1.6 - 1.6 * np.hypot((X / W * 1000 - x) / w, (Y / H * 1000 - y) / h), 0, 1)[..., None]
    cv2.imwrite(out, np.clip(f + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92]); sys.exit()
I = cv2.imread(src); H, W = I.shape[:2]; z = cv2.resize(cv2.imread(zone), (W, H), interpolation=cv2.INTER_LINEAR).astype(np.float32); soft = lambda a, s: cv2.GaussianBlur(a, (0, 0), s); f = I.astype(np.float32); Y, X = np.mgrid[0:H, 0:W].astype(np.float32); u, v = X / W * 1000, Y / H * 1000
skin = np.clip((z[..., 0] - 150) / 80, 0, 1) * np.clip(1 - z[..., 1] / 40, 0, 1); skin = cv2.erode(skin, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
# the lips (redder than the skin round them), the nostrils and what is dark of its own stay
lab = cv2.cvtColor(I, cv2.COLOR_BGR2LAB).astype(np.float32); lips = np.exp(-(((u - 505) / 100) ** 2 + ((v - 628) / 56) ** 2) ** 3); nose = np.exp(-(((u - 503) / 62) ** 2 + ((v - 517) / 22) ** 2) ** 2); own = soft(skin * (1 - np.clip(lips * 1.3, 0, 1)) * (1 - np.clip(nose * 1.2, 0, 1)), 4)
L = lab[..., 0].astype(np.uint8); d = cv2.morphologyEx(cv2.medianBlur(L, 5), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (37, 37))).astype(np.float32) - L; q = ((d > 13) & (own > .6)).astype(np.uint8); n, lb, st, ce = cv2.connectedComponentsWithStats(q); m = np.zeros((H, W), np.uint8); gone = kept = 0
for i in range(1, n):
    x, y, w, h, a = st[i]
    if a < 22 or a > 1400 or max(w, h) > 60 or max(w, h) > 3.2 * min(w, h) + 6: continue
    if any((ce[i][0] / W * 1000 - p) ** 2 + (ce[i][1] / H * 1000 - r) ** 2 < 12 ** 2 for p, r in keep): kept += 1; continue
    m[lb == i] = 255; gone += 1
m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))); g = cv2.inpaint(I, m, 9, cv2.INPAINT_TELEA).astype(np.float32); print(gone, "marks out,", kept, "kept")
known = np.clip(own, 0, 1)[..., None]; low = lambda s: soft(g * known, s) / np.maximum(soft(known[..., 0], s), 1e-3)[..., None]; b1, b2 = low(26.), low(3.2); s = b2 + 0 * b2; r = b1 + (s - b1) * mid + (g - s) * fine
r = g * (1 - known) + r * known; cv2.imwrite(out, np.clip(r + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
