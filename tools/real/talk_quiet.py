#!/usr/bin/env python3
# A listening clip of a talk film (talk_clips.py) in which somebody parts their lips for a moment, as if to say something:
# their closed mouth from just before and just after is laid over it, going with the head.
#   talk_quiet.py DIR/NAME-hear.mp4 FIRST-LAST[,FIRST-LAST…]      (pictures, 24 a second) -> DIR/NAME-hear.mp4; the clip as it was: DIR/loud/
# Needs the face's points talk_clips.py keeps (DIR/NAME-hear.npy); they are taken away, for the mouth in them is no longer right.
import sys, os, shutil, subprocess, cv2, numpy as np
f, parts = sys.argv[1], [tuple(map(int, p.split("-"))) for p in sys.argv[2].split(",")]; keep = os.path.join(os.path.dirname(f), "loud", os.path.basename(f)); P = np.load(f[:-4] + ".npy"); c = cv2.VideoCapture(f); F = []
while True:
    ok, x = c.read()
    if not ok: break
    F.append(x)
H, W = F[0].shape[:2]; O = [x.copy() for x in F]; STILL = [33, 133, 362, 263, 168, 6, 197, 195, 5, 4, 1, 98, 327, 129, 358, 234, 454, 127, 356, 116, 345]  # (points a jaw doesn't move)
def lay(r, t): M, _ = cv2.estimateAffinePartial2D(P[r][STILL][:, :2].astype(np.float32), P[t][STILL][:, :2].astype(np.float32), method=cv2.LMEDS); return cv2.warpAffine(F[r], M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
for a, b in parts:
    A, B = a - 3, b + 3
    for t in range(A, B + 1):
        s = np.clip(((t - A) / (B - A) - .3) / .4, 0, 1); s = s * s * (3 - 2 * s); w = lay(A, t) * (1 - s) + lay(B, t) * s; q = P[t]; x, y = (q[61, :2] + q[291, :2]) / 2; h = abs(q[152, 1] - q[10, 1])
        m = np.zeros((H, W), np.float32); cv2.ellipse(m, (int(x), int(y + h * .055)), (int(h * .24), int(h * .20)), 0, 0, 360, 1, -1); m = (cv2.GaussianBlur(m, (0, 0), h * .035) * min(1, (t - A) / 3, (B - t) / 3))[..., None]; O[t] = np.clip(F[t] * (1 - m) + w * m + .5, 0, 255).astype(np.uint8)
os.makedirs(os.path.dirname(keep), exist_ok=True)
if not os.path.exists(keep): shutil.copy(f, keep)
p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "24", "-i", "-", "-i", keep, "-map", "0:v", "-map", "1:a?", "-c:a", "copy", "-c:v", "libx264", "-crf", "10", "-pix_fmt", "yuv420p", f], stdin=subprocess.PIPE)
for x in O: p.stdin.write(cv2.cvtColor(x, cv2.COLOR_BGR2RGB).tobytes())
p.stdin.close(); p.wait(); os.remove(f[:-4] + ".npy"); print(f, len(O), "pictures,", ", ".join(f"{a} to {b} closed" for a, b in parts))
