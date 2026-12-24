# Makes a room's picture for the street's windows out of what sample/room.ts `pano` saw (called by peek.mjs):   peek_pack.py SEEN.png OUT WIDTH,HEIGHT,DEPTH (of the room)
# OUT.webp (computers): three pictures in one file, one right behind the other (town/peek.ts takes them apart):
#   1. the colours;  2. without loss: how far one sees, as a share of the way to the room's walls, without hairs and thin legs (too thin to be followed);
#   3. small: the room's walls and floor as they would be without the things before them, for what comes into view when one looks past something.
# OUT-s.webp (phones): the colours alone.
import io, sys
import numpy as np
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB"); w, h = im.size; col = im.crop((0, 0, w, h * 2 // 3)); far = np.array(im.crop((0, h * 2 // 3, w, h)))[..., 1]
def squeeze(a, ky, kx, f):  # the largest (or smallest) in a window
    from scipy.ndimage import maximum_filter, minimum_filter
    return (maximum_filter if f == "max" else minimum_filter)(a, size=(ky, kx), mode="nearest")
from scipy.ndimage import median_filter
f = median_filter(far, size=(3, 5), mode="nearest")
# What stands on the floor becomes one piece down to the floor, legs and what is between them included: else tables and chairs fall to bits when one looks from the side.
RW, RH, RD = map(float, sys.argv[3].split(",")); A0 = max(2, .22 * RW); fh, fw = f.shape; X = ((np.arange(fw) + .5) / fw * 2 - 1) * RW / 2; Y = RH * (1 - (np.arange(fh) + .5) / fh) - 1.65
t1 = np.minimum(np.minimum(RW / 2 / np.maximum(abs(X), 1e-4)[None], (np.where(Y > 0, RH - 1.65, 1.65) / np.maximum(abs(Y), 1e-4))[:, None]), (RD + A0) / A0); T = 1 + f / 255 * (t1 - 1); up = Y[:, None] * T + 1.65 # (T: how far, 1 at the front wall; up: how high)
stands = (up < 1.42) & (up > .07) & (f < 244); ground = np.where(Y < 0, 1.65 / np.maximum(-Y, 1e-4), 1e9); m = np.full(fw, 1e9)
for y in range(fh):
    m[ground[y] <= m] = 1e9 # (here the thing above has come down to the floor)
    m = np.where(stands[y], np.minimum(m, T[y]), m); T[y] = np.minimum(T[y], m)
f = np.clip((T - 1) / np.maximum(t1 - 1, 1e-4) * 255, 0, 255).round().astype(np.uint8)
f = squeeze(squeeze(f, 3, 9, "max"), 3, 9, "min"); f = median_filter(f, size=(7, 13), mode="nearest") # (smooth outlines: looked at from the side every little step in them grows long)
# the walls behind: where something stands before them, filled from round about, coarse first (a pyramid that only knows what is seen)
W, H = 512, 192; a = np.array(col.resize((W, H), Image.BOX), float); m = np.array(Image.fromarray(squeeze(far, 3, 5, "min")).resize((W, H), Image.BOX), float) > 243
def fill(a, m):
    k = m[..., None].astype(float)
    if min(a.shape[:2]) <= 3 or m.all(): s = max(k.sum(), 1); return np.where(k > 0, a, (a * k).sum((0, 1)) / s)
    y, x = a.shape[0] // 2 * 2, a.shape[1] // 2 * 2; q = lambda v: v[:y, :x].reshape(y // 2, 2, x // 2, 2, -1).sum((1, 3)); n = q(k); up = fill(q(a * k) / np.maximum(n, 1), n[..., 0] > 0)
    from PIL import Image as I
    b = np.dstack([np.array(I.fromarray(up[..., c].astype(np.float32)).resize((a.shape[1], a.shape[0]), I.BILINEAR)) for c in range(3)]); return np.where(k > 0, a, b)
from scipy.ndimage import gaussian_filter
b = fill(a, m); soft = gaussian_filter(b, (3, 5, 0)); k = gaussian_filter((~m).astype(float), 1.5)[..., None]; b = Image.fromarray(np.clip(b + (soft - b) * np.minimum(1, k * 1.6), 0, 255).astype(np.uint8)) # (what is made up is soft)
def webp(i, **o):
    s = io.BytesIO(); i.save(s, "WEBP", method=6, **o); s = s.getvalue(); return s + b"\0" * (len(s) % 2)
A, F, B = webp(col, quality=70), webp(Image.fromarray(np.dstack([f] * 3)), lossless=True, quality=100), webp(b, quality=70); open(sys.argv[2] + ".webp", "wb").write(A + F + B)
S = webp(col.resize((768, 288), Image.LANCZOS), quality=60); open(sys.argv[2] + "-s.webp", "wb").write(S); print(sys.argv[2], (len(A) + len(F) + len(B)) // 1024, "kB (how far:", len(F) // 1024, "walls:", len(B) // 1024, "), phones", len(S) // 1024, "kB")
