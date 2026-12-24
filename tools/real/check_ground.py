"""Looks for bare ground: every place in town where nothing lies on the plain land (seen from straight above, under 0.9 m).
After export-bake.mjs:  python3 check_ground.py SHAPES_DIR [out.png]   (inside the airport's walls and past z 130 there is nothing on purpose)"""
import numpy as np, cv2, sys
D = sys.argv[1]; Z = ["east", "centre", "west", "south", "beach"]; X0, X1, Z0, Z1, C = -116, 186, -76, 134, .05
W, H = int((X1 - X0) / C), int((Z1 - Z0) / C); top = np.full((H, W), -9, np.float32)
for z in Z:
    p = np.fromfile(f"{D}/{z}.pos.f32", np.float32).reshape(-1, 3, 3); n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); a = np.linalg.norm(n, axis=1) + 1e-12
    q = p[(p[..., 1].max(1) < .9) & (np.abs(n[:, 1]) / a > .2)]
    for t in q[np.argsort(q[..., 1].max(1))]:
        xy = np.round(((t[:, [0, 2]] - [X0, Z0]) / C) * 16).astype(np.int32); y = float(t[:, 1].max()); x, v, w, h = cv2.boundingRect((xy // 16).reshape(-1, 1, 2)); x0, y0, x1, y1 = max(x - 1, 0), max(v - 1, 0), min(x + w + 2, W), min(v + h + 2, H)
        if x1 <= x0 or y1 <= y0: continue
        m = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.fillConvexPoly(m, (xy - [x0 * 16, y0 * 16]).astype(np.int32), 1, cv2.LINE_8, 4); s = top[y0:y1, x0:x1]; s[(m > 0) & (s < y)] = y
hole = cv2.morphologyEx((top < -5).astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)); n, _, st, _ = cv2.connectedComponentsWithStats(hole, connectivity=4)
for a, x, z, w, h in sorted(((s[4] * C * C, X0 + s[0] * C, Z0 + s[1] * C, s[2] * C, s[3] * C) for s in st[1:]), reverse=True)[:60]: print(f"{a:.2f} m2  x {x:.1f}..{x + w:.1f}  z {z:.1f}..{z + h:.1f}")
if len(sys.argv) > 2: im = np.full((H, W, 3), 90, np.uint8); im[top > .1] = 140; im[top > .2] = 190; im[hole > 0] = (255, 0, 255); cv2.imwrite(sys.argv[2], cv2.resize(im, None, fx=.33, fy=.33, interpolation=cv2.INTER_AREA))
