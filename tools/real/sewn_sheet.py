"""Embroidery out of a generated picture of it lying flat (photo/ID/yoke.png, taken straight from above): only the thread, the cloth under it is the garment's own.
    python3 sewn_sheet.py ID OUT_DIR [PHOTO_DIR]     writes OUT/ID-sewn.webp (1024 across, with how much thread there is)"""
import os, sys, numpy as np, cv2
from PIL import Image
who, out = sys.argv[1:3]; dir_ = sys.argv[3] if len(sys.argv) > 3 else os.environ.get("PHOTOS", "/home/claude/work/photo")
v = cv2.imread(f"{dir_}/{who}/yoke.png"); h, w = v.shape[:2]; lab = cv2.cvtColor(v.astype(np.float32) / 255., cv2.COLOR_BGR2LAB); s = w / 1024.
# the cloth: the colour that most of the picture without the opening has
hole = cv2.morphologyEx((v.min(2) > 238).astype(np.uint8), cv2.MORPH_OPEN, np.ones((41, 41))) > 0; hole = cv2.dilate(hole.astype(np.uint8), np.ones((9, 9))) > 0
soft = cv2.GaussianBlur(lab, (0, 0), 1.6 * s); q = soft[~hole][::97]; _, lb, mid = cv2.kmeans(q, 6, None, (3, 40, .1), 4, cv2.KMEANS_PP_CENTERS); n = np.bincount(lb.ravel(), minlength=6); ground = mid[int(np.argmax(n * (mid[:, 0] < 40)))]; print("cloth", ground.round(0), "of", mid.round(0).tolist())
d = np.linalg.norm((soft - ground) * [.9, 1., 1.], axis=2); a = np.clip((d - 15) / 12, 0, 1) * ~hole; m = cv2.morphologyEx((a > .5).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(5 * s) | 1,) * 2)); k, lb, st, _ = cv2.connectedComponentsWithStats(m); m = np.isin(lb, [i for i in range(1, k) if st[i, 4] > 90 * s * s]).astype(np.uint8)
a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), .7 * s)
# round the thread the cloth lies in its shade: a soft dark rim, a little more below it
rim = cv2.GaussianBlur(np.roll(m, int(1.5 * s), 0).astype(np.float32), (0, 0), 2.6 * s) * (1 - a); lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
c = lin(v / 255.); near = np.stack([cv2.GaussianBlur((c[..., i] * m).astype(np.float32), (0, 0), 2 * s) for i in range(3)], 2) / np.maximum(cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2 * s), 1e-3)[..., None]; c = np.where((m > 0)[..., None], c, near) * .84; al = np.clip(a + rim * .42 * (1 - a), 0, 1); c = c * (a / np.maximum(al, 1e-3))[..., None]
W, H = 1024, int(round(1024 * h / w)); o = np.dstack([np.clip(srgb(c) * 255, 0, 255), al * 255]).astype(np.float32); o = cv2.resize(o, (W, H), interpolation=cv2.INTER_AREA).clip(0, 255).astype(np.uint8); Image.fromarray(o[..., [2, 1, 0, 3]], "RGBA").save(f"{out}/{who}-sewn.webp", quality=70, alpha_quality=70, method=6); print(who, (W, H), os.path.getsize(f"{out}/{who}-sewn.webp"), "bytes, thread on", f"{100 * m.mean():.0f} of 100")
