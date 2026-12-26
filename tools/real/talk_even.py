#!/usr/bin/env python3
# A clip for the talks as film that jumps by a few dots somewhere (clips made by a machine do, where one of its pieces meets the next): spreads the jump over the pictures before and after it.
#   talk_even.py IN.mp4 OUT.mp4 [--at=156,…]   without --at it looks for them itself: steps of the shirt that are more than a dot and a half larger than its own movement just then
# Needs numpy, opencv, ffmpeg.
import sys, subprocess, cv2, numpy as np
src, out = sys.argv[1:3]; at = [int(v) for a in sys.argv if a.startswith("--at=") for v in a[5:].split(",")]; c = cv2.VideoCapture(src); L = []
while True:
    ok, x = c.read()
    if not ok: break
    L.append(x)
H, W = L[0].shape[:2]; G = [cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) for x in L]; flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); F = lambda i: flow.calc(G[i], G[i + 1], None)
if not at:
    V = np.array([np.median(F(i)[int(H * .52):int(H * .81), W // 6:W * 5 // 6].reshape(-1, 2), 0) for i in range(len(G) - 1)]); at = [i for i in range(3, len(V) - 3) if np.hypot(*(V[i] - (V[i - 1] + V[i + 1]) / 2)) > 1.5 and np.hypot(*V[i]) > 2]
N = 10; gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); g = np.median(L[0][20:120, 20:W - 20].reshape(-1, 3), 0); key = 1 if g[1] > g[0] else 0
for k in at:
    # the jump alone, without the movement that goes on through it; from what is solid only, carried on past the outline
    R = F(k) - (F(k - 1) + F(k + 1)) / 2; o = [q for q in (0, 1, 2) if q != key]; far = L[k][..., key].astype(np.float32) - np.maximum(L[k][..., o[0]], L[k][..., o[1]]); w = (far < 60).astype(np.float32); S = lambda a: cv2.GaussianBlur(a, (0, 0), 9); R = S(R * w[..., None]) / np.maximum(S(w), 1e-3)[..., None]
    for d in range(N):
        t = (1 + np.cos(np.pi * d / N)) / 4
        for i, s in ((k - d, t), (k + 1 + d, -t)):
            if 0 < i < len(L) - 1: L[i] = cv2.remap(L[i], gx - R[..., 0] * s, gy - R[..., 1] * s, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    print("evened out at picture", k, "(%.2f s): the shirt had gone %.1f, %.1f dots" % (k / 24, *np.median(R[int(H * .52):int(H * .81), W // 6:W * 5 // 6].reshape(-1, 2), 0)))
p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "24", "-i", "-", "-vf", "scale=out_color_matrix=bt601:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "8", "-colorspace", "smpte170m", "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-color_range", "tv", out], stdin=subprocess.PIPE)
for x in L: p.stdin.write(x.tobytes())
p.stdin.close(); p.wait()
