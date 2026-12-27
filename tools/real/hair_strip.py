#!/usr/bin/env python3
# A photographed head's hair sheet (hair_relief.py, public/real/cast/ID-locks.webp) on which a strip of the forehead was cut out together with the hair: seen from
# in front it lay on the head like the edge of a mask. The strip and the dark rim below it go; the hair runs out over a few dots, the parting stays.
#   hair_strip.py ID X0,Y0,X1,Y1,PX0,PX1,PY …     one box on the sheet for each picture of the head, and in it (from its corner) the parting: from PX0 to PX1, down to PY
# Oficial Ramírez: hair_strip.py diaz 170,1480,600,1820,195,222,86 960,20,1420,540,120,190,88
import sys, numpy as np, cv2
from PIL import Image
D = __file__.rsplit("/tools/", 1)[0] + "/public/real/cast/" + sys.argv[1]; a = np.array(Image.open(D + "-locks.webp").convert("RGBA")).astype(np.float32); small = Image.open(D + "-locks-s.webp").size; wide = lambda v, s: cv2.GaussianBlur(np.asarray(v, np.float32)[None], (0, 0), s, borderType=cv2.BORDER_REPLICATE)[0]
for box in sys.argv[2:]:
    x0, y0, x1, y1, px0, px1, py = map(int, box.split(",")); t = a[y0:y1, x0:x1]; al = t[..., 3]; L = t[..., :3].mean(2); red = t[..., 0] - t[..., 2]; med = np.median(L[al > 200]); yy, xx = np.mgrid[0:t.shape[0], 0:t.shape[1]]
    skin = cv2.morphologyEx(((L > med + 16) & (red > 12) & (al > 30)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); _, lab, st, _ = cv2.connectedComponentsWithStats(skin); m = (lab == 1 + int(np.argmax(st[1:, 4]))) & ~((xx > px0) & (xx < px1) & (yy < py))
    c = np.where(m.any(0))[0]; top = np.array([np.argmax(m[:, x]) for x in c], float); far = (c < px0 - 16) | (c > px1 + 16); line = np.interp(c, c[far], top[far]); low = np.maximum(wide([len(m) - np.argmax(m[::-1, x]) for x in c], 3), line) + 9; line = wide(line, 3)
    r = np.random.default_rng(5); ends = np.convolve(r.normal(size=len(c)), np.ones(3) / 3, "same") * 3.2 + np.convolve(r.normal(size=len(c)), np.ones(11) / 11, "same") * 7; side = np.clip(np.minimum(c - c[0], c[-1] - c) / 14, 0, 1); k = np.zeros(m.shape, np.float32); y = np.arange(len(m), dtype=np.float32)
    for x, l, e, z, s in zip(c, line, ends, low, side): k[:, x] = np.clip((y - (l - 3 + e)) / 7, 0, 1) * np.clip((z - y) / 5, 0, 1) * s
    hair = np.clip((med + 26 - L) / 22, 0, 1) * np.clip((14 - red) / 10, 0, 1); t[..., 3] = al * np.clip(1 - cv2.GaussianBlur(k, (0, 0), 0.8) * (1 - 0.55 * hair), 0, 1)  # (single hairs over the skin stay)
o = Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)); o.save(D + "-locks.webp", quality=90, method=6, alpha_quality=95, exact=True); o.resize(small, Image.LANCZOS).save(D + "-locks-s.webp", quality=66, method=6, alpha_quality=80, exact=True)
