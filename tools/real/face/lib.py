"""Cameras, projections and rays for fitting a head to pictures. All lengths in metres, the head as the game has it: x its left, y up, z ahead.
A camera: dict(eye=(x, y, z), rot=3x3 (rows: right, up, back), f=focal length in pixels, w, h): as three.js has it, looking along its own -z."""
import numpy as np, cv2
from landmarks import points as _points
def look(eye, at, fov, w, h, up=(0, 1, 0)):
    """A camera from where it stands and what it looks at; `fov`: from top to bottom, in degrees."""
    eye, at = np.array(eye, float), np.array(at, float); b = eye - at; b /= np.linalg.norm(b); r = np.cross(up, b); r /= np.linalg.norm(r); return dict(eye=eye, rot=np.stack([r, np.cross(b, r), b]), f=h / 2 / np.tan(np.radians(fov) / 2), w=w, h=h)
def for_page(c):
    """The same camera as the page takes it: cam, look, up, fov."""
    e, R = c["eye"], c["rot"]; return dict(cam=e.tolist(), look=(e - R[2]).tolist(), up=R[1].tolist(), fov=float(np.degrees(2 * np.arctan(c["h"] / 2 / c["f"]))), w=int(c["w"]), h=int(c["h"]))
def project(c, X):
    q = (np.asarray(X, float) - c["eye"]) @ c["rot"].T; z = -q[..., 2]; return np.stack([c["w"] / 2 + c["f"] * q[..., 0] / z, c["h"] / 2 - c["f"] * q[..., 1] / z], -1)
def rays(c, uv): uv = np.asarray(uv, float); d = np.stack([(uv[:, 0] - c["w"] / 2) / c["f"], -(uv[:, 1] - c["h"] / 2) / c["f"], -np.ones(len(uv))], 1) @ c["rot"]; return d / np.linalg.norm(d, axis=1)[:, None]
def turn(v):
    a = np.linalg.norm(v)
    if a < 1e-12: return np.eye(3)
    k = v / a; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def moved(c, p):
    """The camera changed by p: turn (3, radians), shift to its right, up and back (3, m), log of the focal length."""
    return {**c, "rot": turn(p[:3]) @ c["rot"], "eye": c["eye"] + p[3:6] @ c["rot"], "f": c["f"] * np.exp(p[6])}
def triangles(F): F = np.asarray(F); return F if F.shape[1] == 3 else np.concatenate([F[:, [0, 1, 2]], F[F[:, 2] != F[:, 3]][:, [0, 2, 3]]])
def hit(V, T, eye, D):
    """Where rays from `eye` first meet the triangles: triangle (-1: none) and the shares of its corners."""
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; e1, e2, s = b - a, c - a, eye - a; q = np.cross(s, e1); out, bary = -np.ones(len(D), int), np.zeros((len(D), 3))
    for i, d in enumerate(D):
        p = np.cross(d, e2); det = (e1 * p).sum(1); ok = np.abs(det) > 1e-14; inv = np.where(ok, 1 / np.where(ok, det, 1), 0); u = (s * p).sum(1) * inv; v = (q @ d) * inv; t = (e2 * q).sum(1) * inv; m = ok & (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 1e-6)
        if m.any(): j = np.where(m)[0][t[m].argmin()]; out[i] = j; bary[i] = (1 - u[j] - v[j], u[j], v[j])
    return out, bary
def find(img, box=None, n=24, seed=1):
    """The 468 points, the mean of many slightly different cuts out of the picture (one cut alone wavers by a third of a millimetre). img: BGR as cv2 reads it, or a file."""
    im = cv2.imread(img) if isinstance(img, str) else img; im = cv2.cvtColor(im[:, :, :3], cv2.COLOR_BGR2RGB); from landmarks import run; q, sc = _points(im, box); lo, hi = q[:, :2].min(0), q[:, :2].max(0); c = (lo + hi) / 2; s = max(hi - lo) * 1.5; e = q[263, :2] - q[33, :2]; a = np.arctan2(e[1], e[0]); r = np.random.default_rng(seed); Q = [q[:, :2]]
    for _ in range(n): Q.append(run(im, c[0] + s * r.uniform(-.025, .025), c[1] + s * r.uniform(-.025, .025), s * r.uniform(.94, 1.06), a + r.uniform(-.05, .05))[0][:, :2])
    return np.median(Q, 0), sc
def iris(img, c, r):
    """The ring between iris and white near to c (pixels), about r wide: middle and radius. It is looked for beside the pupil only, where no lid covers it."""
    g = cv2.GaussianBlur(img[:, :, :3].astype(np.float32) @ np.float32([.5, .4, .1]), (0, 0), max(.8, r * .04)); a = np.radians(np.r_[np.arange(-32, 25, 4), 180 + np.arange(-24, 33, 4)]); best = (-9,)
    for step, span in ((r * .06, .45), (r * .015, .08)):
        c1, r1 = (best[1], best[2]) if best[0] > -9 else (np.array(c, float), r); best = (-9,)
        for dx in np.arange(-span, span + .01, step / r) * r:
            for dy in np.arange(-span, span + .01, step / r) * r * .8:
                for q in np.arange(1 - span * .55, 1 + span * .55 + .01, step / r) * r1:
                    p = lambda k: cv2.remap(g, np.float32(c1[0] + dx + np.cos(a) * k)[None], np.float32(c1[1] + dy + np.sin(a) * k)[None], cv2.INTER_LINEAR)[0]; v = np.sort(p(q * 1.10) - p(q * .90)); v = v[: len(v) // 2].mean() + v.mean()
                    if v > best[0]: best = (v, c1 + [dx, dy], q)
    return best[1], best[2]
def outline(img):
    """Where the head ends towards the right, row by row (pixels, NaN: nowhere), in a picture from the side before a plain ground. Lashes and single hairs do not count."""
    g = cv2.GaussianBlur(img[:, :, :3].astype(np.float32), (0, 0), 1.); h, w = g.shape[:2]; bg = cv2.GaussianBlur(np.median(g[:, -5:], 1)[:, None], (0, 0), 25.); d = np.linalg.norm(g - bg, axis=2); d = np.median(np.stack([np.roll(d, k, 0) for k in range(-3, 4)]), 0); o = np.full(h, np.nan)
    for y in range(h):
        r = d[y]; m = np.convolve(r > 26, np.ones(14), "valid"); k = np.where(m >= 13)[0]
        if len(k): x = k[-1] + 13; lv = .5 * np.median(r[max(0, x - 22):max(1, x - 8)]); i = x - 8; i += int(np.argmax(r[i:] < lv)) if (r[i:] < lv).any() else 0; o[y] = i - 1 + (r[i - 1] - lv) / max(1e-6, r[i - 1] - r[i]) if i > 0 else np.nan
    return o
def outline_mesh(V, T, c):
    """The same of our mesh seen from a camera, and the place in space that makes it."""
    E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); q = project(c, V); a, b = q[E[:, 0]], q[E[:, 1]]; sw = a[:, 1] > b[:, 1]; E[sw] = E[sw][:, ::-1]; a, b = q[E[:, 0]], q[E[:, 1]]; h = int(c["h"]); o, P = np.full(h, -np.inf), np.zeros((h, 3)); keep = (b[:, 1] > 0) & (a[:, 1] < h)
    for i in np.where(keep)[0]:
        y = np.arange(max(0, int(np.ceil(a[i, 1]))), min(h - 1, int(np.floor(b[i, 1]))) + 1)
        if len(y): t = (y - a[i, 1]) / max(1e-9, b[i, 1] - a[i, 1]); x = a[i, 0] + (b[i, 0] - a[i, 0]) * t; m = x > o[y]; o[y[m]] = x[m]; P[y[m]] = V[E[i, 0]] + (V[E[i, 1]] - V[E[i, 0]]) * t[m][:, None]
    return np.where(np.isinf(o), np.nan, o), P
def profile(o, mm, n=(7, 4, 3, 3, 3, 4)):
    """Rows of a head's outline that mean the same in every head: the hollow over the nose, its tip, under it, upper lip, where the lips meet, lower lip, the groove, the chin, and `n` rows between each two of them, at even lengths along the outline. mm: pixels a mm."""
    from scipy.ndimage import gaussian_filter1d as gs; y = np.arange(len(o)); ok = ~np.isnan(o); f = gs(np.interp(y, y[ok], o[ok]), .35 * mm); at = lambda a, b, s: a + int((s * f[a:b]).argmax()); tip = at(int(len(o) * .35), int(len(o) * .80), 1); r = [at(int(tip - 58 * mm), int(tip - 22 * mm), -1), tip]; top, s = tip, -1
    for _ in range(6):  # (each next turning point: the first one that stands out by a third of a mm)
        k = top + 1; best = top
        while k < len(o) - 2:
            if s * f[k] > s * f[best]: best = k
            if s * (f[best] - f[k]) > .30 * mm and best > top: break
            k += 1
        r.append(best); top, s = best, -s
    out = []
    for a, b, m in zip(r[:-1], r[1:], (n[0], n[1], n[2], n[3], n[3], n[4], n[5])): L = np.r_[0, np.cumsum(np.hypot(np.diff(f[a:b + 1]), 1))]; out += [np.interp(L[-1] * j / (m + 1), L, np.arange(a, b + 1)) for j in range(m + 1)]
    return np.array(out + [r[-1]]), r, f
# marks on the ear of the MakeHuman body's mesh, the right one: three points and their shares; the same in every head made of it
EAR = {'top': [5435, 5413, 5416, 0.46, 0.06, 0.48], 'up1': [5438, 5416, 5422, 0.462, 0.007, 0.531], 'up2': [5417, 5444, 5422, 0.466, 0.514, 0.02], 'up3': [5423, 5445, 5439, 0.446, 0.452, 0.102], 'back': [5441, 5467, 5445, 0.914, 0.004, 0.082], 'out1': [5462, 5440, 5452, 0.242, 0.284, 0.474], 'out2': [5453, 5571, 5569, 0.038, 0.284, 0.678], 'out3': [5454, 5475, 5453, 0.627, 0.064, 0.309], 'out4': [5428, 5450, 5451, 0.007, 0.148, 0.845], 'lob1': [5428, 5450, 5451, 0.421, 0.31, 0.269], 'lobe': [5732, 5420, 5428, 0.399, 0.247, 0.354], 'lob2': [5732, 5752, 5731, 0.648, 0.33, 0.022], 'front': [5761, 866, 5752, 0.343, 0.12, 0.537], 'rim1': [5460, 5466, 5614, 0.15, 0.323, 0.527], 'rim2': [5479, 5611, 5660, 0.288, 0.337, 0.375], 'rim3': [5611, 5479, 5481, 0.315, 0.009, 0.676], 'rim4': [5672, 5481, 5491, 0.106, 0.134, 0.76], 'rim5': [5491, 5711, 5492, 0.311, 0.109, 0.58], 'scap': [5463, 5659, 5653, 0.172, 0.044, 0.784], 'scap2': [5596, 5518, 5506, 0.692, 0.281, 0.027], 'scap3': [5498, 5700, 5710, 0.375, 0.004, 0.621], 'con1': [5662, 5632, 5612, 0.068, 0.005, 0.927], 'con2': [5633, 5626, 5645, 0.038, 0.776, 0.186], 'con3': [5644, 5541, 5529, 0.103, 0.515, 0.382], 'con4': [5527, 5629, 5528, 0.024, 0.287, 0.689], 'con5': [5700, 5584, 5583, 0.089, 0.79, 0.121], 'con6': [5508, 5539, 5531, 0.477, 0.414, 0.109], 'con7': [5712, 5587, 5600, 0.106, 0.172, 0.722], 'trag': [5487, 5616, 5478, 0.031, 0.798, 0.171], 'trat': [5582, 5581, 5521, 0.277, 0.654, 0.069], 'crus': [5663, 5627, 5613, 0.425, 0.462, 0.113]}
def on_mesh(V, m): return (V[m[:3]] * np.array(m[3:])[:, None]).sum(0)
# which numbers are what
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 146, 91, 181, 84, 17, 314, 405, 321, 375, 78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 95, 88, 178, 87, 14, 317, 402, 318, 324]
EYES = dict(r=dict(up=[246, 161, 160, 159, 158, 157, 173], low=[7, 163, 144, 145, 153, 154, 155], out=33, inn=133), l=dict(up=[466, 388, 387, 386, 385, 384, 398], low=[249, 390, 373, 374, 380, 381, 382], out=263, inn=362))
MOUTH = dict(r=dict(up=[185, 40, 39, 37, 0], low=[146, 91, 181, 84, 17], iu=[191, 80, 81, 82, 13], il=[95, 88, 178, 87, 14], corner=61, inn=78), l=dict(up=[409, 270, 269, 267, 0], low=[375, 321, 405, 314, 17], iu=[415, 310, 311, 312, 13], il=[324, 318, 402, 317, 14], corner=291, inn=308))
BROWS = dict(r=dict(up=[70, 63, 105, 66, 107], low=[46, 53, 52, 65, 55]), l=dict(up=[300, 293, 334, 296, 336], low=[276, 283, 282, 295, 285]))
