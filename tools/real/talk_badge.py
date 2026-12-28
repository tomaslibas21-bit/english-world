#!/usr/bin/env python3
"""    python3 talk_badge.py IN.mp4 OUT.mp4 x0 y0 x1 y1      before talk_clips.py
The letters on a name badge go, the badge stays (both games use the same films, and the people have other names there).
The box is where the letters stand in the first picture; in every other picture the badge is looked for near its last place."""
import sys, subprocess, numpy as np, cv2
src, dst = sys.argv[1:3]; x0, y0, x1, y1 = map(int, sys.argv[3:7]); W, H = 720, 1280; n = W * H * 3
r = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", src, "-vf", "scale=flags=bicubic+full_chroma_inp+full_chroma_int+accurate_rnd", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE)
w = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "24", "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "9", "-pix_fmt", "yuv444p", dst], stdin=subprocess.PIPE)
P = 14; first = None; px = py = 0.; far = 0.
while True:
    b = r.stdout.read(n)
    if len(b) < n: break
    im = np.frombuffer(b, np.uint8).reshape(H, W, 3).copy()
    if first is None: first = im[y0 - P:y1 + P, x0 - P:x1 + P].copy()
    ax, ay = int(round(x0 - P + px)) - 9, int(round(y0 - P + py)) - 9; s = cv2.matchTemplate(im[ay:ay + first.shape[0] + 18, ax:ax + first.shape[1] + 18], first, cv2.TM_CCOEFF_NORMED); _, v, _, (mx, my) = cv2.minMaxLoc(s); mx = min(max(mx, 1), 17); my = min(max(my, 1), 17)
    c = s[my, mx]; dx = (s[my, mx - 1] - s[my, mx + 1]) / (2 * (s[my, mx - 1] + s[my, mx + 1] - 2 * c) + 1e-9); dy = (s[my - 1, mx] - s[my + 1, mx]) / (2 * (s[my - 1, mx] + s[my + 1, mx] - 2 * c) + 1e-9); px, py = ax + mx + dx - (x0 - P), ay + my + dy - (y0 - P); far = max(far, np.hypot(px, py))
    X0, Y0, X1, Y1 = int(round(x0 + px)), int(round(y0 + py)), int(round(x1 + px)), int(round(y1 + py)); q = im[Y0 - 6:Y1 + 6, X0 - 6:X1 + 6]; k = np.ones((7, 9), np.uint8); pad = cv2.copyMakeBorder(q[5:-5, 5:-5], 12, 12, 12, 12, cv2.BORDER_REFLECT)
    f = cv2.GaussianBlur(cv2.erode(cv2.dilate(pad, k), k), (0, 0), 2.2)[7:-7, 7:-7]; m = np.zeros(q.shape[:2], np.float32); m[6:-6, 6:-6] = 1; m = cv2.GaussianBlur(m, (0, 0), 1.0)[..., None]; q[:] = np.clip(q * (1 - m) + f * m, 0, 255).astype(np.uint8); w.stdin.write(cv2.cvtColor(im, cv2.COLOR_BGR2RGB).tobytes())
w.stdin.close(); w.wait(); print(dst.split("/")[-1], "the badge moves by up to", round(far, 1), "dots")
