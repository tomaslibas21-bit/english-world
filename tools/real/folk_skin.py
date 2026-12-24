"""The townspeople's skin: one small set of pictures for all of them, from what skin_cast.py painted for the people one talks to, with brows
hair by hair; the page gives each their own tone, lips, brows, stubble and lines.
    python3 folk_skin.py WORK_DIR CAST_DIR OUT_DIR
WORK_DIR: template.npz (cast.py), CAST_DIR: skin.webp, marks.webp, lines.webp (skin_cast.py), OUT_DIR: gets folk-skin.webp (colour) and
folk-marks.webp (red: lips, green: where a beard grows, blue: brows; its lower half: red: lines of age, green: spots), each with an -s."""
import numpy as np, sys, math, cv2
from PIL import Image
W, CAST, OUT = sys.argv[1:4]; S = 1024; Z = np.load(W + "/template.npz"); V, F, FT, UV = (Z[k] for k in ("V", "F", "FT", "UV")); T = UV * S - .5
im = lambda n, s, m="RGB": np.asarray(Image.open(f"{CAST}/{n}.webp").convert(m).resize((s, s), Image.LANCZOS), float)[::-1] / 255  # (v upwards)
pos = np.zeros((S, S, 3), np.float32); hit = np.zeros((S, S), bool)
for q, t in zip(F, FT):
    if V[q][:, 1].max() < 1.5 or V[q][:, 1].min() > 1.62 or V[q][:, 2].max() < .05: continue
    for tri in ((0, 1, 2), (0, 2, 3)):
        p = T[t[list(tri)]]; x0, y0 = np.maximum(0, np.floor(p.min(0) - 1).astype(int)); x1, y1 = np.minimum(S - 1, np.ceil(p.max(0) + 1).astype(int)); d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b = ((gx - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (gy - p[0, 1])) / d; c = ((p[1, 0] - p[0, 0]) * (gy - p[0, 1]) - (gx - p[0, 0]) * (p[1, 1] - p[0, 1])) / d; ok = (b >= -.02) & (c >= -.02) & (b + c <= 1.02); k = q[list(tri)]; b, c = b[ok, None], c[ok, None]; pos[gy[ok], gx[ok]] = V[k[0]] * (1 - b - c) + V[k[1]] * b + V[k[2]] * c; hit[gy[ok], gx[ok]] = True
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); rs = np.random.RandomState(3); R = rs.rand(256, 256)
def noise(x, y): i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, g = x - i, y - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); r = lambda a, b: R[(i + a) & 255, (j + b) & 255]; return (r(0, 0) * (1 - f) + r(1, 0) * f) * (1 - g) + (r(0, 1) * (1 - f) + r(1, 1) * f) * g
# ---- the brow: where it runs, how thick, which way its hairs lie (up by the nose, outwards further on)
X, Y = pos[..., 0], pos[..., 1]; a0, a1 = .0118, .0590; y0 = 1.5535 + .0196; u = np.clip((X - a0) / (a1 - a0), 0, 1); mid = y0 + .0014 + .0024 * np.sin(u ** 1.12 * np.pi * .80) - .0034 * ss(.66, 1, u); h = .0050 * (.80 + .20 * ss(0, .16, u)) * (1 - .62 * ss(.44, 1, u)); v = (Y - mid) / h; th = np.radians(78 * (1 - ss(.02, .26, u)) + 14 - 24 * np.clip(v, -1, 1) - 10 * ss(.62, .95, u)); wob = (noise(X * 420, Y * 420) - .5) * .0006; along = X * np.cos(th) + Y * np.sin(th); across = -X * np.sin(th) + Y * np.cos(th) + wob
strokes = .55 * ss(.35, .75, noise(across / .00085, along / .0060)) + .45 * ss(.40, .80, noise(across / .00130 + 31, along / .0085 + 7)); dens = np.clip(1.35 - np.abs(v), 0, 1) * ss(a0 - .0024, a0 + .0040, X) * ss(a1 + .0024, a1 - .0050, X) * hit; brow = np.clip(dens * (.46 + .72 * strokes), 0, 1)
skin, marks, lines = im("skin", S), im("marks", S), im("lines", S, "L"); eye = hit * ss(.024, .017, np.abs(X - .0325)) * ss(.015, .010, np.abs(Y - 1.5535)); w = (ss(.56, .44, skin[..., 0]) * eye)[..., None]; skin = skin * (1 - w) + np.array([.63, .425, .355]) * w  # (the lids' own thickness: pale, not red)
M = np.stack([marks[..., 0], marks[..., 1], brow], -1); L = np.stack([lines, marks[..., 2], np.zeros((S, S))], -1)
save = lambda a, n, w, h_, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).resize((w, h_), Image.LANCZOS).save(f"{OUT}/{n}.webp", quality=q, method=6)
both = np.concatenate([L, M], 0)  # (first the lower half: v from 0 to .5)
save(skin, "folk-skin", S, S, 82); save(skin, "folk-skin-s", 512, 512, 80); save(both, "folk-marks", S, S * 2, 78); save(both, "folk-marks-s", 512, 1024, 74)
import os; print({n: os.path.getsize(f"{OUT}/{n}.webp") for n in ("folk-skin", "folk-skin-s", "folk-marks", "folk-marks-s")}, "brow texels", int((brow > .1).sum())); Image.fromarray((np.clip(M, 0, 1) * 255).astype(np.uint8)[::-1]).crop((250, 600, 1024, 1024)).save("/tmp/folk-marks.png")
