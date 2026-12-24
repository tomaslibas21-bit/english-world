# python3 twin.py DIR_A DIR_B OUT.jpg: how far two sets of pictures (twin.mjs) are from each other: the average step of a point (0-255), and how many of a hundred points are more than 12 off;
# OUT shows A, B and four times their difference, a row a place.
import sys, os, numpy as np
from PIL import Image
a, b, out = sys.argv[1:4]; rows = []
for n in sorted(os.listdir(a)):
    if not os.path.exists(f"{b}/{n}"): continue
    A, B = (Image.open(f"{d}/{n}").convert("RGB") for d in (a, b)); x, y = (np.asarray(q, np.float32) for q in (A, B)); d = np.abs(x - y); print(f"{n[:-4]:16s} {d.mean():.2f}  {100 * (d.max(2) > 12).mean():.1f} of 100")
    s = (640, round(640 * A.height / A.width)); rows.append([A.resize(s, 3), B.resize(s, 3), Image.fromarray(np.clip(d * 4, 0, 255).astype(np.uint8)).resize(s, 3)])
if rows:
    w, h = rows[0][0].size; S = Image.new("RGB", (w * 3, h * len(rows)))
    for j, r in enumerate(rows):
        for i, q in enumerate(r): S.paste(q, (i * w, j * h))
    S.save(out, quality=88)
