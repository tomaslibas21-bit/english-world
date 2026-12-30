#!/usr/bin/env python3
"""A talk film out of clips made in the small size (360 x 640: 10 credits instead of 30), when the credits reach no further: Sofía's speaking clip (kate) and Mariana's both (mia), 30 December.
    python3 talk_half.py mix SMALL.mp4 ENLARGED.mp4 OUT.mp4 [part=.55] [like=OTHER.mp4]
        SMALL: the clip as it was made, ENLARGED: Flow's own enlargement to 720 x 1280, crisp but harsh, the face a little another. Colours and light from the first, a part of the fine lines from the second: as crisp as the clips made at 720.
        like=: laid exactly where the first picture of the other clip stands (the two clips of one person have to lie on each other).
    python3 talk_half.py split CLIP.mp4 HEAR.mp4 SAY.mp4
        One clip in which she listens for five seconds and speaks for five -> the two clips of 240 pictures that talk_clips.py needs. Listening walks to and fro over the quiet pictures and turns in the middle of a blink; speaking runs twice, and its end
        goes over into its beginning in four pictures of rest. The numbers in `split` are read off this one clip (mouth, lids and nose of every picture).
Needs numpy, opencv, ffmpeg. Then talk_clips.py as for everybody."""
import sys, subprocess, cv2, numpy as np
def read(p):
    c = cv2.VideoCapture(p)
    while True:
        ok, f = c.read()
        if not ok: return
        yield f
def write(p, F):
    w = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", "720x1280", "-r", "24", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "7", "-pix_fmt", "yuv420p", p], stdin=subprocess.PIPE); n = 0
    for f in F: w.stdin.write(np.clip(f.astype(np.float32) + .5, 0, 255).astype(np.uint8).tobytes()); n += 1
    w.stdin.close(); w.wait(); print(p, n, "pictures")
def mix(small, large, out, part=.55, like=None):
    lo = lambda x: cv2.GaussianBlur(x, (0, 0), 6)
    def one(a, b): a = cv2.resize(a, (720, 1280), interpolation=cv2.INTER_CUBIC).astype(np.float32); b = b.astype(np.float32); return lo(a) + (1 - part) * (a - lo(a)) + part * (b - lo(b))
    M = None
    if like:
        g = lambda f, s: cv2.cvtColor(cv2.GaussianBlur(f, (0, 0), s), cv2.COLOR_BGR2GRAY); o = cv2.SIFT_create(5000); k1, d1 = o.detectAndCompute(g(next(read(like)), 1.5), None); k2, d2 = o.detectAndCompute(g(np.clip(one(next(read(small)), next(read(large))), 0, 255).astype(np.uint8), 1.2), None)
        m = [p for p, q in cv2.BFMatcher().knnMatch(d2, d1, k=2) if p.distance < .75 * q.distance]; M, same = cv2.estimateAffinePartial2D(np.float32([k2[i.queryIdx].pt for i in m]), np.float32([k1[i.trainIdx].pt for i in m]), method=cv2.RANSAC, ransacReprojThreshold=3.); print(int(same.sum()), "of", len(m), "points agree; size %.4f, moved %.1f %.1f" % (np.hypot(M[0, 0], M[1, 0]), M[0, 2], M[1, 2]))
    write(out, (f if M is None else cv2.warpAffine(f, M, (720, 1280), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) for f in (one(a, b) for a, b in zip(read(small), read(large)))))
def split(clip, hear, say, rest=112, shut=72, calm=80, begin=113, end=230):
    F = list(read(clip)); way = lambda a, b: list(range(a, b, 1 if b > a else -1)); blink = way(rest, shut + 2) + [shut + 2, shut + 1, shut + 1, shut, shut, shut + 1, shut + 1, shut + 2, shut + 2] + way(shut + 3, rest)
    H = blink + way(rest, calm) + [calm] + way(calm, rest) + blink; k = (240 - len(H)) // 2; H = way(rest, rest - k) + way(rest - k, rest) + H; H += [rest] * (240 - len(H)); write(hear, (F[i] for i in H))
    write(say, [F[i] for i in range(begin, end)] + [F[end + j].astype(np.float32) * (1 - (j + 1) / 5) + F[begin - 4 + j].astype(np.float32) * (j + 1) / 5 for j in range(4)] + [F[i] for i in range(begin, begin + 236 - (end - begin))])
if __name__ == "__main__":
    A = [a for a in sys.argv[2:] if "=" not in a]; K = dict(a.split("=", 1) for a in sys.argv[2:] if "=" in a)
    if sys.argv[1] == "mix": mix(*A, part=float(K.get("part", .55)), like=K.get("like"))
    else: split(*A)
