# Draws what walls.ts wrote (its third argument): the figure from the side, picture after picture, with whatever stands there.
#   python3 tools/real/walls.py IN.json OUT.png FROM TO [every nth picture] [columns]
import json, sys
from PIL import Image, ImageDraw
d = json.load(open(sys.argv[1])); a, b = float(sys.argv[3]), float(sys.argv[4]); n = int(sys.argv[5]) if len(sys.argv) > 5 else 4; cols = int(sys.argv[6]) if len(sys.argv) > 6 else 8
F = [f for f in d["film"] if a <= f["t"] <= b][::n]; W, H, S = 250, 300, 120; rows = (len(F) + cols - 1) // cols; im = Image.new("RGB", (W * cols, H * rows), "white"); g = ImageDraw.Draw(im)
for i, f in enumerate(F):
    ox, oy = (i % cols) * W, (i // cols) * H; z0 = f["at"][2]; X = lambda z: ox + W / 2 + (z - z0) * S; Y = lambda y: oy + H - 40 - y * S; clip = lambda x: min(ox + W - 2, max(ox, x)); p = f["p"]
    g.line([ox, Y(0), ox + W - 2, Y(0)], fill="#999")
    for x0, bz, x1, dz, h in d["boxes"]:
        if x0 < f["at"][0] < x1 and X(dz) > ox and X(bz) < ox + W: g.rectangle([clip(X(bz)), max(oy, Y(h)), clip(X(dz)), Y(0)], fill="#d8cfc0", outline="#998")
    L = lambda q, c, w=4: g.line([(X(p[k][2]) if isinstance(k, int) else X(k[2]), Y(p[k][1]) if isinstance(k, int) else Y(k[1])) for k in q], fill=c, width=w)
    L([19 - 1, 19, 20, 21, f["toe"][1]], "#c33"); L([14, 15, 16, 17], "#e88", 3); L([0, 1, 2, 3, 4, 5, f["head"]], "#222", 5); L([10, 11, 12, 13, f["toe"][0]], "#27c"); L([6, 7, 8, 9], "#6ae", 3); g.ellipse([X(f["head"][2]) - 13, Y(f["head"][1]) - 14, X(f["head"][2]) + 13, Y(f["head"][1]) + 14], outline="#222", width=3)
    g.text((ox + 4, oy + 4), f"{f['t']:.2f} s  {'L' if f['down'][0] else '-'}{'R' if f['down'][1] else '-'}  {f['at'][1]:.2f} m", fill="#000")
im.save(sys.argv[2])
