#!/usr/bin/env python3
"""Places on ID-worn.webp where the photograph ended or showed something else at the waist (the end of a belt, the hem of a shirt under an apron): the cloth above them goes on there, its colour from the last row
that is right, its threads from a piece of the same cloth.
    python3 worn_fill.py ID OUT_DIR WAS-worn.webp      (`line`: that last row, across the sheet; `down`: how many rows are filled; `piece`: x, y, width and height of the cloth, or none; `like`: from there on to the right all has the colour it has there: under a bow it is dark, a buckle is bright; `stripes`: pleats and the strip with the buttons go on, too: which rows above the line they are taken from)"""
import sys, numpy as np, cv2; from PIL import Image
who, out, was = sys.argv[1:4]
PLACE = {"marco": dict(line=[(222, 1190), (352, 1232), (420, 1240), (470, 1243), (520, 1238)], down=175, side=(26, 34), piece=(606, 760, 58, 240)),
         "jessie": dict(line=[(270, 1150), (300, 1168), (420, 1136), (560, 1100), (700, 1086), (738, 1070), (800, 1066), (900, 1072), (985, 1078)], down=240, side=(16, 16), piece=(560, 730, 300, 150), like=690),
         "patel": dict(line=[(276, 1072), (300, 1052), (330, 1034), (400, 1016), (480, 1000), (560, 990), (640, 984), (668, 998), (722, 998), (750, 988), (800, 992), (860, 1008), (900, 1020), (960, 1044), (1012, 1076)], down=290, side=(14, 14), piece=(562, 872, 92, 104), stripes=(30, 76)),
         "diaz": dict(line=[(262, 1492), (330, 1462), (420, 1432), (520, 1412), (590, 1402), (690, 1402), (800, 1410), (900, 1420), (985, 1414)], down=130, side=(16, 16), piece=None, like=470)}[who]
S = np.array(Image.open(was).convert("RGBA")); H, W = S.shape[:2]; s = S[..., :3].astype(np.float32); x = np.arange(W); L = np.array(PLACE["line"], float); e = np.interp(x, L[:, 0], L[:, 1]); y = np.arange(H)[:, None]
# (the colour: that of a hand's breadth of rows above the line, evened out along it)
rows = np.stack([s[np.clip((e - k).astype(int), 0, H - 1), x] for k in range(4, 26)]).mean(0); n = int(L[0, 0]), int(L[-1, 0]); rows[:n[0]] = rows[n[0]]; rows[PLACE.get("like", n[1]):] = rows[PLACE.get("like", n[1])]; rows = cv2.GaussianBlur(rows[None], (0, 0), 22 if PLACE["piece"] else 8)[0]
fill = np.repeat(rows[None], H, 0)
if "stripes" in PLACE: q = np.stack([s[np.clip((e - k).astype(int), 0, H - 1), x] for k in range(*PLACE["stripes"])]); q = np.median(q, 0); fill *= np.clip(q / np.maximum(cv2.GaussianBlur(q[None], (0, 0), 20)[0], 1), .6, 1.4)[None]
if PLACE["piece"]: X, Y, w, h = PLACE["piece"]; p = s[Y:Y + h, X:X + w]; d = p / np.maximum(cv2.GaussianBlur(p, (0, 0), 14), 1); d = np.concatenate([d, d[::-1]]); d = np.concatenate([d, d[:, ::-1]], 1); fill *= np.tile(d, (H // d.shape[0] + 1, W // d.shape[1] + 1, 1))[:H, :W]
k = np.clip((y - e[None]) / 10 + 1, 0, 1) * np.clip((e[None] + PLACE["down"] - y) / 20, 0, 1) * np.clip((x[None] - L[0, 0]) / PLACE["side"][0], 0, 1) * np.clip((L[-1, 0] - x[None]) / PLACE["side"][1], 0, 1); k = (k * k * (3 - 2 * k))[..., None]
S[..., :3] = np.clip(s * (1 - k) + fill * k + .5, 0, 255).astype(np.uint8)
im = Image.fromarray(S); im.save(f"{out}/{who}-worn.webp", quality=95, method=6, exact=True); im.resize((640, 640 * H // W), Image.LANCZOS).save(f"{out}/{who}-worn-s.webp", quality=90, method=6, exact=True)
