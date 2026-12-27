"""The light and dark of somebody's hair out of their sheet of four views (front, three quarters, side, back; heads/README.md): every lock takes its colour from where it lies in the view
that is nearest to where one looks from, so curls are lit and shaded as in the picture. Where the page's locks reach further than the hair in the picture, that goes on mirrored.
    python3 hair_photo.py ID OUT_DIR [PHOTO_DIR]     writes OUT/ID-locks.webp (the four views side by side) and heads/ID-locks.json (how a place on the body goes to a dot of each; cast.py packs it)
after head_skin.py; the landmarks of the first two views are kept beside them (look0.npy, look1.npy)."""
import sys, os, json, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import head_fit as H, face_shape
from head_skin import filled, place
from scipy.optimize import least_squares
from heads import HAIR
HERE = os.path.dirname(os.path.abspath(__file__)); lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
def rot(a, b, c):
    ca, sa, cb, sb, cc, sc = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c); return np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cb, -sb], [0, sb, cb]]) @ np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]])
def cam(q):
    """turned by, nodding, leaning, dots a mm, where the eyes' middle is -> two rows that take a place (mm from between the eyes) to the picture."""
    R = rot(*q[:3]); s, x, y = q[3:]; return np.array([[*(R[0] * s), x], [*(-R[1] * s), y]])
to = lambda M, X: X @ M[:, :3].T + M[:, 3]
# (a camera is not endlessly far away: the talk's stands 2.7 m off, the sheet's pictures are taken from 3 m; what lies behind the face is a little smaller for it)
AXIS = np.array([0, -8., -90.]); away = lambda name: 2700. if name == "talk" else 3000.
def plane(q, X, D):
    """Places (mm from between the eyes) -> where a camera `D` mm away sees them: mm across and up on the plane through the eyes, and how far towards it they lie."""
    R = rot(*q[:3]); p = X @ R.T; e = (R @ AXIS)[:2]; return np.concatenate([e + (p[..., :2] - e) / (1 - p[..., 2:] / D), p[..., 2:]], -1)
def seen_at(q, X, D): u = plane(q, X, D); return np.stack([q[4] + q[3] * u[..., 0], q[5] - q[3] * u[..., 1]], -1)
def there(q, u, D):
    """The other way round: (across, up, towards it) -> the place."""
    R = rot(*q[:3]); e = (R @ AXIS)[:2]; return np.concatenate([e + (u[..., :2] - e) * (1 - u[..., 2:] / D), u[..., 2:]], -1) @ R
def cameras(who, dir_, r):
    im = cv2.imread(f"{dir_}/{who}/look.png"); W = im.shape[1] // 4; V = [im[:, i * W:(i + 1) * W].copy() for i in range(4)]; U = r["U"]; L = face_shape.at(U); keep = np.setdiff1d(np.arange(len(L)), OVAL); out = []
    for i, a in ((0, 0.), (1, -.75)):
        m = np.load(f"{dir_}/{who}/look{i}.npy")[:, :2][:len(L)]; f = lambda q: (seen_at(q, L[keep], away("look")) - m[keep]).ravel(); q = least_squares(f, [a, 0, 0, 1.9, *m[[33, 263]].mean(0)], loss="soft_l1", f_scale=2., x_scale=[.1, .1, .1, .1, 10, 10]).x; print(f"  view {i}: turned {np.degrees(q[0]):.1f} nods {np.degrees(q[1]):.1f} leans {np.degrees(q[2]):.1f}, {q[3]:.3f} dots a mm, off by {np.median(np.linalg.norm(f(q).reshape(-1, 2), axis=1)):.1f} dots"); out.append(q)
    fg = [np.abs(v.astype(int) - np.median(v[4:30, [*range(4, 60), *range(W - 60, W - 4)]].reshape(-1, 3), 0)).max(2) > 14 for v in V]; s = (out[0][3] + out[1][3]) / 2
    # (the side: its outline from the brow to the chin; the back: as high as the front, its middle that of its crown)
    y = np.arange(-108, 32, 2.); mid = np.abs(U[:, 0]) < 11; z = np.array([next((U[m][:, 2].max() for m in (mid & (np.abs(U[:, 1] - v) < h) for h in (3, 5, 8, 12)) if m.any()), np.nan) for v in y]); y, z = y[~np.isnan(z)], z[~np.isnan(z)]; C = np.stack([0 * y, y, z], 1); row = lambda v: np.array([np.argmax(fg[2][int(np.clip(j, 0, len(fg[2]) - 1))]) for j in v], float)
    f = lambda q: (lambda p: p[:, 0] - np.interp(p[:, 1], np.arange(len(fg[2])), edge))(seen_at([-np.pi / 2, 0, q[0], s, q[1], q[2]], C, away("look"))); edge = row(np.arange(len(fg[2]))); best = min((least_squares(f, [n, edge[int(out[0][5]) + 60] + 25 * s, out[0][5] + d], loss="soft_l1", f_scale=2., x_scale=[.1, 10, 10]) for n in (0., .1, -.1) for d in (-10, 0, 10)), key=lambda q: q.cost + (q.x[2] - out[0][5]) ** 2 * .05); print(f"  view 2: nods {np.degrees(best.x[0]):.1f}, off by {np.median(np.abs(best.fun)):.1f} dots"); out.append(np.array([-np.pi / 2, 0, best.x[0], s, best.x[1], best.x[2]])); eye = HAIR.get(who, {}).get("eye")
    if eye: out[2][[2, 4, 5]] = 0., *eye; print("  view 2: its eye read by hand")  # (`eye` in heads.py: the front of the eye in the side's picture, x and y. A profile that is not quite one slid 27 mm up its own outline)
    fg[3][:, :10] = False; fg[3][:, -10:] = False  # (the edge of the sheet itself is not somebody: the back of the head lay 4 cm beside the head)
    n_, lb_, st_, _ = cv2.connectedComponentsWithStats(fg[3].astype(np.uint8)); fg[3] = lb_ == 1 + int(np.argmax(st_[1:, 4]))
    def alone(m): m = m.copy(); m[:, :10] = False; m[:, -10:] = False; m[:6] = False; _, l_, t_, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); return l_ == 1 + int(np.argmax(t_[1:, 4]))
    top = [int(np.argmax(alone(m).sum(1) > 40)) for m in fg]; print("  tops", top); rows = range(top[3] + int(20 * s), top[3] + int(60 * s)); cx = np.median([np.where(fg[3][j])[0][[0, -1]].mean() for j in rows]); out.append(np.array([np.pi, 0, 0, s, cx, out[0][5] + top[3] - top[0]])); return V, fg, out, s
def hair_of(v, fg, q, i, U, L):
    """Which dots are hair: sure ones over the skull, sure others in the face and behind the person, the rest by their colour."""
    M = cam(q); h, w = v.shape[:2]; m = np.full((h, w), cv2.GC_PR_BGD, np.uint8); s = q[3]
    hull = lambda X, k: cv2.erode(cv2.fillConvexPoly(np.zeros((h, w), np.uint8), cv2.convexHull(to(M, X).astype(np.float32)).astype(np.int32), 1), np.ones((k, k)), borderValue=0) > 0
    skull = U[(U[:, 1] > (88 if i < 3 else -5)) & (U[:, 1] < 200)]; near = hull(U[(U[:, 1] > -60)], 1); big = cv2.dilate(near.astype(np.uint8), np.ones((int(56 * s), int(56 * s)))) > 0; m[big & fg] = cv2.GC_PR_FGD; m[int(q[5] + 330 * s):] = cv2.GC_BGD; m[~fg] = cv2.GC_BGD; m[hull(skull, 15) & fg] = cv2.GC_FGD
    if i < 3: f = L[OVAL]; c = L[OVAL].mean(0); f = c + (f - c) * .93; f = f[f[:, 1] < 42]; f = np.r_[f, L[[33, 263, 70, 300]]]; F = hull(f, 5); m[F] = cv2.GC_BGD
    b, f_ = np.zeros((1, 65)), np.zeros((1, 65)); cv2.grabCut(v, m, None, b, f_, 5, cv2.GC_INIT_WITH_MASK); o = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8); o = cv2.morphologyEx(o, cv2.MORPH_OPEN, np.ones((3, 3))); n, lab, st, _ = cv2.connectedComponentsWithStats(o); seed = np.unique(lab[hull(skull, 15) & (o > 0)]); return np.isin(lab, seed[seed > 0]) & (o > 0)
def clean(v, m):
    """Of the hair's dots those that show nothing but hair: no skin, no wall through it."""
    a = cv2.cvtColor(cv2.GaussianBlur(v, (0, 0), .8).astype(np.float32) / 255., cv2.COLOR_BGR2LAB); s = cv2.erode(m.astype(np.uint8), np.ones((15, 15))) > 0; c = np.median(a[s], 0); far = np.percentile(a[s][:, 0], 99) + 4; rim = np.percentile(a[s][:, 0], 80); d = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5); lim = rim + (far - rim) * np.clip((d - 4) / 14, 0, 1); return cv2.erode((m & (d > 2) & (a[..., 0] < lim) & (np.linalg.norm(a[..., 1:] - c[1:], axis=2) < 6.5 + .10 * a[..., 0])).astype(np.uint8), np.ones((3, 3))) > 0
def tame(c, hue, most):
    """No dot lighter than hair is, none of another colour (a wall, an earring, skin)."""
    l = c.mean(2, keepdims=True); r = c / np.maximum(l, 1e-4); r = np.clip(r, hue * .80, hue * 1.22); l = np.where(l > most * .8, most * .8 + (l - most * .8) * .15, l); return (r / r.mean(2, keepdims=True) * np.minimum(l, most)).astype(np.float32)
def goes_on(c, ok):
    """Beyond its edge the hair goes on as mirrored there."""
    h, w = ok.shape; d, lab = cv2.distanceTransformWithLabels((~ok).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(ok); qy, qx = np.zeros(lab.max() + 1, int), np.zeros(lab.max() + 1, int); qy[lab[ys, xs]], qx[lab[ys, xs]] = ys, xs; Y, X = np.mgrid[:h, :w]; ny, nx = qy[lab], qx[lab]; my, mx = np.clip(2 * ny - Y, 0, h - 1), np.clip(2 * nx - X, 0, w - 1); far = filled(c, cv2.erode(ok.astype(np.uint8), np.ones((3, 3))).astype(np.float32)); o = np.where(ok[..., None], c, np.where(ok[my, mx][..., None], c[my, mx], far)); k = np.clip((d - 60) / 60, 0, 1)[..., None]; e = cv2.GaussianBlur(o, (0, 0), 2.); seam = ((d > 0) & (d < 200)).astype(np.float32) * .35; return (o * (1 - seam[..., None]) + e * seam[..., None]) * (1 - k) + far * k
def outline(M, Q, zc):
    """How far the hair reaches at every height (mm over the eyes): to their right, to their left, behind and before the head's middle; and how far down it hangs, by the way round (0 in front, + to their left)."""
    def reach(m, k):
        s = k[3]; o = {}
        for y in range(140, -340, -8):
            j = int(k[5] - y * s)
            if not 4 <= j < len(m) - 5: continue
            c = cv2.blur(m[j - 4:j + 5].astype(np.float32).mean(0)[None], (9, 1))[0]; x = np.where(c > .45)[0]
            if len(x) > 3: o[y] = ((x[0] - k[4]) / s, (x[-1] - k[4]) / s)
        return o
    f, b, d = reach(M[0], Q[0]), reach(M[3], Q[3]), reach(M[2], Q[2]); top = float(np.median([(k[5] - np.argmax(m.sum(1) > 12)) / k[3] for m, k in zip(M, Q)])); T = dict(right=[], left=[], back=[], front=[])
    for y in range(140, -340, -8):
        r = [-f[y][0]] if y in f and f[y][0] < -20 else []; l = [f[y][1]] if y in f and f[y][1] > 20 else []; r += [b[y][1]] if y in b else []; l += [-b[y][0]] if y in b else []
        if r and l: T["right"].append([y, max(r) * .6 + min(r) * .4]); T["left"].append([y, max(l) * .6 + min(l) * .4])
        if y in d: T["back"].append([y, d[y][1] + zc]); T["front"].append([y, -zc - d[y][0]])
    low = {}  # (its lower edge, column by column: in front and behind)
    for m, k, sg in ((M[0], Q[0], 1), (M[3], Q[3], -1)):
        for x in range(-130, 131, 10):
            c = int(k[4] + x * k[3])
            if not 6 <= c < m.shape[1] - 6: continue
            j = np.where(m[:, c - 5:c + 6].mean(1) > .5)[0]
            if len(j): y = (k[5] - j[-1]) / k[3]; low[(sg, x * sg)] = y
    ends = []
    for a in range(-180, 181, 15):
        t = np.radians(a); front = np.cos(t) > 0; w = np.interp(-100, [q[0] for q in T["left"]][::-1], [q[1] for q in (T["left"] if a > 0 else T["right"])][::-1]) if T["left"] else 100; x = np.sin(t) * w * .92; q = [(abs(x - k[1]), v) for k, v in low.items() if k[0] == (1 if front else -1)]
        if q: ends.append([a, -min(q)[1]])
    return top, {k: [[float(y), round(float(x), 1)] for y, x in smooth(v)] for k, v in T.items()}, [[a, round(float(e), 1)] for a, e in ends]
def smooth(v): v = np.array(v, float); x = np.convolve(np.pad(v[:, 1], 1, mode="edge"), [.25, .5, .25], "valid") if len(v) > 2 else v[:, 1]; return np.c_[v[:, 0], x]
def make(who, out, dir_):
    r = H.fit(who, dir_); q_ = np.load(f"{HERE}/heads/{who}.npz"); U = r["U"][:H.N] if len(r["U"]) > H.N else r["U"]; L = face_shape.at(r["U"]); V, fg, Q, s = cameras(who, dir_, r); masks = [hair_of(v, f, q, i, U, L) for i, (v, f, q) in enumerate(zip(V, fg, Q))]
    # (as light as the skin is on its sheet: the same cheeks in both)
    face = cv2.imread(f"{out}/{who}-face.webp"); ck = [50, 280, 101, 330, 205, 425, 118, 347, 36, 266]; uv = place(L[ck], float(q_["zc"])); Hh, W = face.shape[:2]; a = lin(cv2.GaussianBlur(face, (0, 0), 6)[((1 - uv[:, 1]) * Hh).astype(int), (uv[:, 0] * W).astype(int)] / 255.); p = to(cam(Q[0]), L[ck]).astype(int); b = lin(cv2.GaussianBlur(V[0], (0, 0), 3)[p[:, 1], p[:, 0]] / 255.); gain = np.median(a / b, 0); print("  light", gain.round(2)); g = float(np.mean(gain)); gain = g + (gain - g) * .5
    # (the sky's light on the crown taken out again: the game puts its own there)
    up, down = [], []
    for v, m, q in zip(V, masks, Q): ok = clean(v, m); yy = (q[5] - np.arange(v.shape[0])) / q[3]; l = np.log(np.maximum(lin(v / 255.) @ np.array([.15, .55, .3]), .002)); up += l[(yy > 70)][ok[yy > 70]].tolist(); t_ = (yy < 30) & (yy > -90); down += l[t_][ok[t_]].tolist()
    sky = float(np.clip(np.median(up) - np.median(down), 0, 1.4)) if up and down else 0.; print("  crown lighter by", round(sky, 2))
    px = np.concatenate([lin(v[clean(v, m)] / 255.) * gain for v, m in zip(V, masks)]); hue = np.median(px / np.maximum(px.mean(1, keepdims=True), 1e-4), 0); most = float(np.percentile(px.mean(1), 99))
    k = min(1., 2.0 / s); box = []
    for m, q in zip(masks, Q): ys, xs = np.where(m); box.append([xs.min(), ys.min(), xs.max(), ys.max()])
    pad = int(26 * s); cw = max(b[2] - b[0] for b in box) + 2 * pad; ch = max(b[3] - b[1] for b in box) + 2 * pad; CW, CH = int(cw * k) // 8 * 8, int(ch * k) // 8 * 8; at = np.zeros((CH, CW * 4, 3), np.float32); rows = []; o = q_["o"] / 1000 * [0, 1, 1]
    for i, (v, m, q, b) in enumerate(zip(V, masks, Q, box)):
        yy = (q[5] - np.arange(v.shape[0])) / q[3]; t_ = np.clip((yy - 15) / 75, 0, 1); less = np.exp(-(sky * .8 + .48) * t_ * t_ * (3 - 2 * t_)).astype(np.float32)[:, None, None]
        c = goes_on(lin(v.astype(np.float32) / 255.).astype(np.float32) * gain.astype(np.float32) * less, clean(v, m)); c = tame(c, hue, most); x0, y0 = (b[0] + b[2] - cw) / 2, b[1] - pad; A = np.array([[k, 0, -x0 * k], [0, k, -y0 * k]]); at[:, i * CW:(i + 1) * CW] = cv2.warpAffine(c.astype(np.float32), A, (CW, CH), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); M = cam(q) * k; M[0, 3] += i * CW - x0 * k; M[1, 3] += -y0 * k; u = np.r_[M[0] / (CW * 4)]; w = np.r_[M[1] / CH]; w = np.r_[-w[:3], 1 - w[3]]; rows += [np.r_[e[:3] * 1000, e[3] - (e[:3] * 1000) @ o] for e in (u, w)]
        t = v.copy(); t[~m] = t[~m] // 3 + 150; cv2.imwrite(f"/tmp/hp-{who}-{i}.jpg", t)
    med = np.median(at[at.sum(2) > 0], 0); im = np.clip(srgb(at) * 255, 0, 255).astype(np.uint8); cv2.imwrite(f"{out}/{who}-locks.webp", im, [cv2.IMWRITE_WEBP_QUALITY, 82]); top, T, ends = outline(masks, Q, float(q_["zc"])); print("  top", round(top), "ends", ends); json.dump(dict(top=round(top, 1), outline=T, ends=ends, yaw=[round(float(np.degrees(q[0])), 1) for q in Q], cells=4, rows=[[float(f"{x:.6g}") for x in e] for e in rows]), open(f"{HERE}/heads/{who}-locks.json", "w")); print(who, "hair", im.shape, os.path.getsize(f"{out}/{who}-locks.webp"), "bytes, middle", (srgb(med) * 255).round()[::-1])
if __name__ == "__main__": make(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else os.environ.get("PHOTOS", "/home/claude/work/photo"))
