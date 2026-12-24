"""Draws the joints that gait.ts writes down as stick figures side by side: python3 gait.py IN.json OUT.png [side|front|back] [per row]
Left limbs warm, right limbs blue; a green bar under a foot that stands. The first look at a movement, a second instead of a minute."""
import json, sys
from PIL import Image, ImageDraw
F = json.load(open(sys.argv[1])); view = sys.argv[3] if len(sys.argv) > 3 else "side"; per = int(sys.argv[4]) if len(sys.argv) > 4 else 10
W, H, K = 210, 330, 150; rows = -(-len(F) // per); im = Image.new("RGB", (W * min(per, len(F)), H * rows), "white"); d = ImageDraw.Draw(im)
for i, f in enumerate(F):
    ox, oy = (i % per) * W + W // 2, (i // per) * H + H - 26; at = (lambda p: (ox - p[2] * K, oy - p[1] * K)) if view == "side" else (lambda p: (ox + p[0] * K * (1 if view == "front" else -1), oy - p[1] * K))
    P = f["p"]; d.line([(ox - W // 2, oy), (ox + W // 2, oy)], fill="#ccc"); d.text((ox - W // 2 + 4, oy + 8), f"{f['t']:.2f}", fill="#555")
    y = lambda a, b, c, w=5: d.line([at(P[a]), at(P[b])], fill=c, width=w)
    for s, c, k in ((1, "#2c6fbb", "#1d4a7d"), (0, "#d9662b", "#a4461a")):
        o = 8 * s
        if s == 0: y(0, 1, "#333", 8); y(1, 2, "#333", 8); y(2, 3, "#333", 8); y(3, 4, "#333", 8); y(4, 5, "#333", 6); d.line([at(P[5]), at(f["head"])], fill="#333", width=18)
        y(4, 6 + o, k, 4); y(6 + o, 7 + o, k); y(7 + o, 8 + o, c); y(8 + o, 9 + o, c); y(0, 10 + o, k); y(10 + o, 11 + o, c, 8); y(11 + o, 12 + o, c, 6); y(12 + o, 13 + o, k, 6); d.line([at(P[13 + o]), at(f["toe"][s])], fill=k, width=5)
        if f["down"][s]: x = at(P[12 + o])[0]; d.line([(x - 22, oy + 3 + 4 * s), (x + 14, oy + 3 + 4 * s)], fill="#2a9d4a", width=3)
im.save(sys.argv[2])
