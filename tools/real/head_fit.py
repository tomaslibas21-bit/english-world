"""A head after photo-like pictures of somebody invented: from the front, three quarters and in profile, hair tied back, flat light (how they are ordered: heads/README.md).
    python3 head_fit.py ID [PHOTO_DIR]     reads PHOTO_DIR/ID/{front,turn,side}.png with their landmarks (.npy, marks.py), writes heads/ID.npz: how every point of the head moves
What the pictures don't say by themselves (how many mm a dot is, where the front of the eye and the ear are in the profile) is in heads.py. The lids, the lips and the ears are made
as those of the main characters (hero_face.py). Lengths in mm, seen from the middle between the pupils: x to their left, y up, z ahead of the front of the eye."""
import sys, os, json, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from human import *
import hero_face as HF
from heads import HEADS
HERE = os.path.dirname(os.path.abspath(__file__)); N = 13380; FAR = 3000.
UPO, UPI = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291], [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308]; LOO, LOI = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291], [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308]
REYE, LEYE = [133, 173, 157, 158, 159, 160, 161, 246, 33, 7, 163, 144, 145, 153, 154, 155], [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382]  # (from the inner corner over the upper lid to the outer one and back below)
BLEND = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
def spline(x, y):
    from scipy.interpolate import PchipInterpolator
    o = np.argsort(x); return PchipInterpolator(np.asarray(x)[o], np.asarray(y)[o])
class Photo:
    """The three pictures in millimetres."""
    def __init__(s, who, dir_):
        s.who, H = who, HEADS[who]; s.H = H; s.im = {k: cv2.imread(f"{dir_}/{who}/{k}.png") for k in ("front", "turn", "side")}; L = {k: np.load(f"{dir_}/{who}/{k}.npy") for k in ("front", "turn", "side")}; s.mm = H["mm"]
        # the front: level, the pupils' middle at 0
        p = L["front"][:, :2].copy(); er, el = H.get("iris", (p[468], p[473])); er, el = np.array(er, float), np.array(el, float); d = el - er; a = np.arctan2(d[1], d[0]); s.roll = a; R = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]]); s.c = (er + el) / 2; s.R = R; s.P = ((p - s.c) @ R.T) * s.mm * [1, -1]; s.eyes = [((q - s.c) @ R.T * s.mm * [1, -1]) for q in (el, er)]; s.px = p; s.L = L
        s.mask = {k: s.figure(k) for k in s.im}
    def figure(s, k):
        """What is not the grey wall behind."""
        im = cv2.cvtColor(s.im[k], cv2.COLOR_BGR2LAB).astype(np.float32); h, w = im.shape[:2]; bg = np.median(np.concatenate([im[:h // 3, :40].reshape(-1, 3), im[:h // 3, -40:].reshape(-1, 3)]), 0); d = np.linalg.norm((im - bg) * [.6, 1.6, 1.6], axis=2); m = (cv2.GaussianBlur(d, (0, 0), 1.0) > 11).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(m); return lab == 1 + int(np.argmax(st[1:, 4]))
    def front(s, q):
        """mm (x, y, z) -> dots of the front picture"""
        q = np.asarray(q, float); k = FAR / (FAR - q[..., 2]); x = np.stack([q[..., 0] * k, -q[..., 1] * k], -1) / s.mm; return x @ s.R + s.c
    def side(s, y, z):
        """height, how far ahead -> dots of the profile (it looks to the left)"""
        return np.stack([s.H["cornea"][0] - np.asarray(z) / s.mms, s.H["cornea"][1] - np.asarray(y) / s.mms], -1)
def outline(P):
    """The profile's line: for every height (mm) how far ahead it reaches; the places one can find in both pictures give the profile's own scale."""
    m = P.mask["side"]; h = m.shape[0]; x = np.array([np.argmax(r) if r.any() else 9999 for r in m]); cx, cy = P.H["cornea"]; lo = int(P.H.get("chin", h * .62)); ys = np.arange(int(cy - 260), lo); xs = cv2.GaussianBlur(x[ys].astype(np.float32)[:, None], (1, 9), 0)[:, 0]
    tip = ys[np.argmin(xs[(ys > cy)]) + (ys <= cy).sum()]; P.mms = P.mm; F = P.P
    # (heights of tip, lips' meeting and chin in both pictures: the profile's scale, and where its eye's height is)
    s_ = P.H.get("prof"); a = np.array([[-(tip - cy), F[1][1] if s_ is None else 0]]); return ys, xs, tip
def base(who):
    import cast_body
    from cast_people import CAST
    S = {k: v for k, v in CAST[who].items() if k not in ("face", "head")}; S["bare"] = True; P, J, names, W, up, _ = cast_body.make(S); return P * 1000., W[:, names.index("head")], S
def profile(P):
    """The profile's line in mm: height, how far ahead of the eye's front."""
    H, m = P.H, P.mask["side"]; cx, cy = H["cornea"]; P.mms = P.mm * (H["side"] if "side" in H else getattr(P, "sc", 1.)); x = np.array([np.argmax(r) if r.any() else -1 for r in m]); T = []
    top = int(cy - 78 / P.mms); chin = None; last = None
    for y in range(top, m.shape[0]):
        if x[y] < 0: continue
        if last is not None and y > cy + 60 / P.mms and x[y] - last > 14: break  # (under the chin the line jumps back to the neck)
        last = x[y]; a, b = H.get("skip", (0, 0))
        if not a <= y <= b: T.append((x[y], y))
    T += H.get("line", []); T = np.array(sorted(T, key=lambda q: q[1]), float); y, z = (cy - T[:, 1]) * P.mms, (cx - T[:, 0]) * P.mms; u = np.arange(y.max(), y.min(), -.5); zz = np.interp(-u, -y, z)
    for _ in range(3): zz[1:-1] = (zz[:-2] + 2 * zz[1:-1] + zz[2:]) / 4
    if "side" not in H and not hasattr(P, "sc"):  # (the profile may be drawn a little smaller or larger than the front: foot of the nose, the lips' meeting and the fold under them say how much)
        h = u; tip = int(np.argmax(np.where((h < -8) & (h > -62), zz, -99))); q = zz.copy(); e = [i for i in range(tip + 4, len(q) - 3) if q[i] <= q[i - 1] and q[i] < q[i + 1] and q[i] <= q[max(tip, i - 5):i + 6].min()][:3]; f = [P.P[2][1], (P.P[13][1] + P.P[14][1]) / 2, P.P[18][1]]
        if len(e) == 3: g = np.array([h[i] for i in e]); P.sc = float(np.clip((g * f).sum() / (g * g).sum(), .88, 1.14)); print("  the profile is drawn", round(1 / P.sc, 3), "as large as the front:", g.round(1).tolist(), "for", np.round(f, 1).tolist())
        else: P.sc = 1.
        return profile(P)
    return u, zz
def under(P):
    """The chin's underside and the neck in front, in mm (height, ahead), from the chin's lowest place on."""
    cx, cy = P.H["cornea"]; m = P.mask["side"]; r = []
    x0 = int(cx - 10 / P.mms); 
    for x in range(x0, m.shape[1], 4):
        c = np.where(m[:, x])[0]; c = c[c > cy + 60 / P.mms]
        if not len(c): break
        gap = np.where(np.diff(c) > 3)[0]; y = c[gap[0]] if len(gap) else c[-1]
        if y > m.shape[0] - 8: break
        r.append(((cy - y) * P.mms, (cx - x) * P.mms))
    return np.array(r)
MIDDLE = [10, 151, 9, 8, 168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 164, 0, 13, 17, 18, 200, 199, 175, 152]
def middle_x(P):
    """Where the face's own middle line runs in the front view, by the height: nobody's nose, mouth and chin lie exactly between the eyes."""
    q = P.P[MIDDLE, :2]; o = np.argsort(q[:, 1]); y, x = q[o, 1], q[o, 0]; x = np.convolve(np.pad(x, 1, mode="edge"), [.25, .5, .25], "valid"); return lambda h: np.interp(h, np.r_[y[0] - 60, y, 40, 70], np.r_[0, x, x[-1] * .4, 0])
MOUTH = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 146, 91, 181, 84, 17, 314, 405, 321, 375, 78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 95, 88, 178, 87, 14, 317, 402, 318, 324, 76, 184, 74, 73, 72, 11, 302, 303, 304, 408, 306, 62, 183, 42, 41, 38, 12, 268, 271, 272, 407, 292, 77, 90, 180, 85, 16, 315, 404, 320, 307, 96, 89, 179, 86, 15, 316, 403, 319, 325]
def lifted(P, A0, u, zz, prof0):
    """How far ahead each of the 468 places lies: first after the free body and the profile, then as the three-quarter picture shows it."""
    X = np.c_[P.P[:468], np.zeros(468)]; b0 = np.interp(-A0[:, 1], -prof0[0], prof0[1]); t0 = np.interp(-X[:, 1], -u, zz); w = np.exp(-(np.abs(A0[:, 0]) / 46.) ** 2) * .75 + .25; X[:, 2] = A0[:, 2] + (t0 - b0) * w; X[:, :2] *= ((FAR - X[:, 2]) / FAR)[:, None]; Z0 = X[:, 2].copy(); P.Z0 = Z0; P.mx = middle_x(P); off = lambda: X[:, 0] - P.mx(X[:, 1]); STRAY = np.full(468, float(P.H.get("stray", 99))); STRAY[MOUTH] = P.H.get("mouth", STRAY[0])  # (how far a place may leave the shape that the free body and the profile say: made-up pictures don't always agree with each other)
    # ---- the head's turn in the three-quarter picture
    from scipy.optimize import least_squares
    t = P.L["turn"][:468, :2]; mir = P.mir; near = np.setdiff1d(np.where(A0[:, 0] > -6)[0], P.H.get("off", [])); inner = np.setdiff1d(near, BLEND)  # (the outline is another line from there)
    def cam(q, X): a, b, c, s, x, y = q; ca, sa, cb, sb, cc, sc = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c); Y = X @ np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]]) ; Y = np.stack([Y[:, 0], Y[:, 1] * cb - Y[:, 2] * sb, Y[:, 1] * sb + Y[:, 2] * cb], 1); k = FAR / (FAR - Y[:, 2]); p = np.stack([Y[:, 0] * k, -Y[:, 1] * k], 1) / s; return p @ np.array([[cc, sc], [-sc, cc]]) + [x, y], Y
    far = np.array([np.argmax(r_) if r_.any() else 0 for r_ in P.mask["turn"]], float)
    q = np.array([.65, 0, 0, P.mm, t[:, 0].mean() + 40, t[:, 1].mean() - 60]); cen = np.abs(A0[inner, 0]) < 4; line = np.abs(A0[:, 0]) < 4; X[line, 2] = np.interp(-X[line, 1], -u, zz); wt = np.where(cen, 4., 1.)[:, None]  # (the middle line is known from the profile: it says how far the head is turned)
    for turn in range(6):
        def beyond(q):  # (where the far cheek ends says, too, how far the head is turned)
            if not P.H.get("far") or turn < 1: return np.zeros(0)
            p = cam(q, X)[0]; r = []
            for h in np.arange(-20, max(-84, X[152, 1] + 24), -8.): y_ = cam(q, np.array([[-45., h, 0.]]))[0][0, 1]; r.append((p[:, 0] + ((p[:, 1] - y_) / 9.) ** 2).min() - 1.0 / P.mm - far[int(np.clip(y_, 0, len(far) - 1))])
            return np.array(r) * P.H["far"]
        q = least_squares(lambda q: np.r_[((cam(q, X[inner])[0] - t[inner]) * wt).ravel(), beyond(q)], q, x_scale=[.1, .1, .1, .01, 20, 20], loss="soft_l1", f_scale=4).x; p, _ = cam(q, X); e = (t - p)[:, 0] * q[3]; dz = np.clip(e / -np.sin(q[0]), -9, 9)
        # (smooth among neighbours; a place counts as far as it faces that camera)
        d = np.linalg.norm(A0[:, None, :2] - A0[None, inner, :2], axis=2); k = np.exp(-(d / P.H.get("soft", 9.)) ** 2); s = (k * dz[inner]).sum(1) / (k.sum(1) + .4); s[mir[A0[:, 0] > 0]] = s[A0[:, 0] > 0]; mid = np.exp(-(A0[:, 0] / 7.) ** 2); X[:, 2] = np.clip(X[:, 2] + s * .5 * (1 - mid), Z0 - STRAY, Z0 + STRAY); X[:, 2] = np.minimum(X[:, 2], np.interp(-X[:, 1], -u, zz) - .02 * np.abs(off()))  # (nothing is ahead of the profile's line)
        ox = off(); flat = (X[:, 1] < -49) & (np.abs(ox) < np.where(X[:, 1] < -84, 16, 9)) | (X[:, 1] > 16) & (np.abs(ox) < 40); X[flat, 2] = np.maximum(X[flat, 2], np.interp(-X[flat, 1], -u, zz) - ox[flat] ** 2 / np.where(X[flat, 1] > 0, 170, np.where(X[flat, 1] < -84, 62, 34)))  # (and chin, lips and forehead are no keel)
    err = np.linalg.norm(cam(q, X)[0] - t, axis=1)[inner] * q[3]; print("  three quarters: turned", np.degrees(q[:3]).round(1), "mm a dot", round(q[3], 4), "off by", err.mean().round(2), "most", err.max().round(1)); P.turn = q; P.cam = cam; return X
def plate(A, W, X, stiff=.6):
    """Moves places X as a sheet of thin metal goes that is held at A and moved there by W."""
    n = len(A); r = np.linalg.norm(A[:, None] - A[None], axis=2); M = np.zeros((n + 4, n + 4)); M[:n, :n] = -r + np.eye(n) * stiff; M[:n, n] = 1; M[:n, n + 1:] = A / 100; M[n:, :n] = M[:n, n:].T; w = np.linalg.solve(M, np.r_[W, np.zeros((4, 3))]); D = np.zeros_like(X)
    for a in range(0, len(X), 2000): g = X[a:a + 2000]; D[a:a + 2000] = -np.linalg.norm(g[:, None] - A[None], axis=2) @ w[:n] + w[n] + g / 100 @ w[n + 1:]
    return D
def lip_lines(P):
    """The lips' edges, moved from the found places to where the colour changes; the line where they meet."""
    lab = cv2.cvtColor(cv2.GaussianBlur(P.im["front"], (0, 0), 1.4), cv2.COLOR_BGR2LAB).astype(np.float32); red = lab[..., 1] - .25 * lab[..., 2] - .22 * lab[..., 0]; L = lab[..., 0]; p = P.px; back = lambda q: (np.asarray(q) - P.c) @ P.R.T * P.mm * [1, -1]
    def edge(ids, up):
        r = []
        for i in ids[1:-1]: x, y = p[i]; s = np.arange(-11, 8) if up else np.arange(-7, 9); c = np.array([red[int(round(y + k)) - 1:int(round(y + k)) + 2, int(round(x)) - 1:int(round(x)) + 2].mean() for k in s]); g = np.gradient(cv2.GaussianBlur(c[:, None], (1, 5), 0)[:, 0]) * (1 if up else -1); g = g * np.exp(-((s + (3 if up else 0)) / 7.) ** 2); k = s[int(np.argmax(g))]; r.append((x, y + k))
        r = np.array(r); y = r[:, 1].copy(); y[1:-1] = (r[:-2, 1] + 2 * r[1:-1, 1] + r[2:, 1]) / 4 if not up else r[1:-1, 1]; r[:, 1] = y; return back(np.r_[p[[ids[0]]], r, p[[ids[-1]]]])
    line = []
    for x in np.linspace(p[61, 0] + 5, p[291, 0] - 5, 25): y0 = np.interp(x, p[LOI, 0], p[LOI, 1]); s = np.arange(-9, 7); c = np.array([L[int(round(y0 + k)), int(round(x)) - 1:int(round(x)) + 2].mean() for k in s]); line.append((x, y0 + s[int(np.argmin(c + .06 * np.abs(s)))]))
    line = np.array(line); line[1:-1, 1] = (line[:-2, 1] + line[1:-1, 1] + line[2:, 1]) / 3; return edge(UPO, True), edge(LOO, False), back(line)
def lips(P0, up, low, line, full, V):
    """As hero_face.lips, but each side as it is in the picture. `P0`: the body's points (mm); the lines: (x, y) from the lips' middle."""
    P = P0; R = HF.mouth_lines(); m8 = [v for v in R[8] if abs(V[v, 0]) < .8]; st = P[m8].mean(0); fixed = {}; xl, xr = up[0, 0], up[-1, 0]; fu, fl, fm = (spline(q[:, 0], q[:, 1]) for q in (up, low, np.r_[up[:1], line[2:-2], up[-1:]])); o = 0
    # (which points belong to the upper lip: clear at its edge, then from ring to ring)
    e3 = P[R[3]]; i0, i1 = e3[:, 0].argmin(), e3[:, 0].argmax(); is_up = {v: P[v, 1] > np.interp(P[v, 0], [e3[i0, 0], e3[i1, 0]], [e3[i0, 1], e3[i1, 1]]) for v in R[3]}
    for a_, b_ in zip(R[3:9], R[4:9]):
        for v in b_: q = [is_up[j] for j in HF.NB[v] if j in is_up and j in a_]; is_up[v] = sum(q) * 2 > len(q) if q else P[v, 1] > st[1]
    for k, share in ((3, 1.0), (5, .50), (7, .12), (8, .0)):
        e = P[R[k]]; a, b = e[:, 0].min(), e[:, 0].max(); mid = (xl + xr) / 2; half = (xr - xl) / 2 * (1 - .022 * (k - 3)); t = (e[:, 0] - (a + b) / 2) / ((b - a) / 2); x = mid + t * half; xq = np.clip(mid + t * (xr - xl) / 2, xl, xr); upper = np.array([is_up[v] for v in R[k]]); yl = fm(xq); y = np.where(upper, yl + (fu(xq) - yl) * share, yl + (fl(xq) - yl) * share); c = np.clip(1 - t ** 2, 0, 1); z = np.where(upper, full[0], full[1]) * np.sin(np.pi * np.clip(share * .9 + .05, 0, 1)) * c
        if k == 8:  # (where they touch, both lie equally far ahead)
            f_ = lambda q: np.interp(t, *(lambda o_: (t[q][o_], e[q, 2][o_]))(np.argsort(t[q]))); z = (f_(upper) + f_(~upper)) / 2 - e[:, 2]
        for v, a_, b_, c_ in zip(R[k], x, y + o, z): fixed[v] = np.array([a_ - P[v, 0], b_ - P[v, 1], c_])
    ed = np.array(R[8])
    for r in R[9:]:
        for v in r: d = np.linalg.norm(P[ed] - P[v], axis=1); w = np.exp(-(d / 2.5) ** 2) + 1e-9; fixed[v] = (np.array([fixed[i] for i in ed]) * w[:, None]).sum(0) / w.sum()
    on = (np.abs(P[:N, 0]) < 50) & (P[:N, 1] < st[1] + 24) & (P[:N, 1] > st[1] - 32) & (P[:N, 2] > st[2] - 28); ids, d = HF.settle(P, fixed, set(np.where(on)[0].tolist()) | set(fixed)); D_ = np.zeros_like(P); D_[ids] = d; return D_
class Pts(np.ndarray): pass
def lid_shape(P, s, r):
    """One eye as hero_face.Eye wants it, read off the picture: `s` 1 their left. Heights and widths from the pupil."""
    from scipy.optimize import least_squares
    ids = LEYE if s > 0 else REYE; e = P.eyes[0 if s > 0 else 1]; q = (P.P[ids] - e) * [s, 1]; H = P.H.get("lids", {}).get("l" if s > 0 else "r", {}); inn, out = q[0].copy(), q[8].copy(); up, lo = q[1:8] + [0, H.get('up', .35)], q[9:16] + [0, H.get('lo', .85)]; res = {}
    for n, z in (("top", up), ("low", lo)):
        t = (z[:, 0] - inn[0]) / (out[0] - inn[0]); b = inn[1] + (out[1] - inn[1]) * t; mid = (inn[1] + out[1]) / 2; f = lambda w: (b + (w[0] - mid) * HF.bow(t, w[1], w[2]) - z[:, 1]) * np.where(z[:, 1] == z[:, 1], 1, 0); w = least_squares(f, [z[:, 1].max() if n == "top" else z[:, 1].min(), .5, .65], bounds=([-9, .35, .35], [9, .68, 1.1])).x; res[n] = tuple(float(v) for v in w)
    F = dict(inner=tuple(inn), outer=tuple(out), **res, ball=(0, 0, 0), r=r, crease=P.H.get("crease", (3.4, .8))); F.update(H); return F
def eyelids(P, D_, F, c, shut):
    """The lids of hero_face.sculpt, each side by its own measures; `c`: the balls' middles."""
    el = {s: group(f"helper-{n}-eye") for s, n in ((1, "l"), (-1, "r"))}
    for s in (1, -1):
        Fs, g = F[s], el[s]; c0 = (P[g].max(0) + P[g].min(0)) / 2; r0 = np.ptp(P[g][:, 1]) / 2; E = HF.Eye(P, s, Fs, c0); E.c0 = E.c = c[s]; e = E.loc(P[E.R[0]]); E.x0, E.x1 = e[:, 0].min(), e[:, 0].max(); i0, i1 = e[:, 0].argmin(), e[:, 0].argmax(); E.base = lambda x, a=(E.x0, E.x1), b=(e[i0, 1], e[i1, 1]): np.interp(x, a, b)
        fx = E.place(P); ar = E.area(P); ids, d = HF.settle(P, fx, ar | set(fx)); Q = P.copy(); Q[ids] += d; q = Q[ids] - E.c; l = np.linalg.norm(q, axis=1); near = (l < Fs["r"] + .4) & (q[:, 2] > 1); Q[ids] = np.where(near[:, None], E.c + q / l[:, None] * (Fs["r"] + .4), Q[ids]); Q[g] = E.c + (P[g] - c0) / r0 * Fs["r"]
        up, k = Fs["crease"]; e = Q[ids] - E.c; x = e[:, 0] * s; t = np.clip((x - Fs["inner"][0]) / (Fs["outer"][0] - Fs["inner"][0]), 0, 1); yu, yl = E.lids(t); h = e[:, 1] - yu; w = np.sin(np.pi * np.clip(t * .92 + .04, 0, 1)) ** .6 * (e[:, 2] > 2); ln = up * (.55 + .45 * HF.bow(t, .52, .6)); Q[ids, 2] += (-k * np.exp(-((h - ln) / 1.5) ** 2) + .55 * np.exp(-((h - ln - 3.2) / 2.2) ** 2) + .25 * np.exp(-((h - ln + 2.6) / 1.6) ** 2)) * w
        # (below: a small ledge, a soft roll, the hollow under its inner half)
        b = yl - e[:, 1]; w2 = np.sin(np.pi * np.clip(t, 0, 1)) ** .7 * (e[:, 2] > 1); Q[ids, 2] += (.45 * np.exp(-((b - 3.6) / 1.9) ** 2) - .55 * np.exp(-((b - 7.6) / 2.4) ** 2) * (1.15 - .8 * t)) * w2
        for nm in ("1", "2"):
            g2 = group(f"helper-{'l' if s > 0 else 'r'}-eyelashes-{nm}"); ed = np.array(E.R[0]); dv = Q[ed] - P[ed]
            for v in g2: w_ = np.exp(-(np.linalg.norm(P[ed] - P[v], axis=1) / 2.2) ** 2) + 1e-9; Q[v] += (dv * w_[:, None]).sum(0) / w_.sum()
        fx2 = E.place(P, 1.0); fx2 = {v: P[v] + m - Q[v] for v, m in fx2.items()}; ids2, d2 = HF.settle(Q, fx2, ar | set(fx2)); shut[ids2] += d2; q = Q[ids2] + d2 - E.c; l = np.linalg.norm(q, axis=1); near = (l < Fs["r"] + .9) & (q[:, 2] > 1); shut[ids2] += np.where(near[:, None], q / l[:, None] * (Fs["r"] + .9 - l)[:, None], 0); D_ += Q - P; P = Q
    return P, D_
def fit(who, dir_, look=None):
    P0, head, S = base(who); P = Photo(who, dir_); H = P.H; el = group("helper-l-eye"); c = (P0[el].max(0) + P0[el].min(0)) / 2; r0 = np.ptp(P0[el][:, 1]) / 2; o = np.array([0, c[1], c[2] + r0 + .5]); P.y0 = 0.; V = P0 - o; at = lambda V: (V[HF.FP_I] * HF.FP_B[:, :, None]).sum(1); A0 = at(V); from scipy.spatial import cKDTree; P.mir = cKDTree(A0).query(A0 * [-1, 1, 1])[1]
    u, zz = profile(P); ub = under(P); path = HF.middle(P0 / 1. , o); mid0 = V[path[0]]; first = [i for i in path[0]]; pr = np.array(sorted([(V[i, 1], V[i, 2]) for q in path for i in q], key=lambda a: -a[0])); X = lifted(P, A0, u, zz, (pr[:, 0], pr[:, 1]))
    # ---- the head follows its 468 places, then its middle line, the neck its outline
    f = np.linalg.norm(V[:, :2], axis=1); part = np.clip(head / .30, 0, 1); part = part * part * (3 - 2 * part); fade = np.clip((V[:, 1] + 188) / 46, 0, 1); part = np.maximum(part, fade * fade * (3 - 2 * fade) * (np.abs(V[:, 0]) < 78) * (V[:, 1] < -90)); on = np.where(part > .002)[0]; on = on[on < N]
    still = np.array([i for i in range(0, N, 9) if head[i] > .5 and (V[i, 2] < -98 or V[i, 1] > 100)] + [i for i in range(0, N, 7) if V[i, 1] < -186 and V[i, 1] > -230 and abs(V[i, 0]) < 120]); U = V.copy(); m = P.mask["front"]
    neck = []
    for h in (-128, -138, -148):
        y = int(round(P.front([0, h, -40])[1])); r = np.where(m[y])[0]
        if len(r): neck.append((h, (r.max() - P.c[0]) * P.mm, (P.c[0] - r.min()) * P.mm))
    # (where the far cheek ends in the three-quarter picture)
    mt = P.mask["turn"]; far = np.array([np.argmax(r_) if r_.any() else -1 for r_ in mt])
    for turn in range(4):
        A, W = [at(U)], [X - at(U)]; W[0][:, 2] *= .9
        ids = [i for q in path for i in q]; y = U[ids, 1]; hi, lo_ = u.max() - 1, X[152, 1] + 7; k = (y < hi) & (y > lo_); I = np.array(ids)[k]; A.append(U[I]); W.append(np.c_[P.mx(U[I, 1]) - U[I, 0], np.zeros(len(I)), np.interp(-U[I, 1], -u, zz) - U[I, 2]])
        # (from the chin back to the neck and down, by the way along it)
        low = path[1]; yl = U[low, 1]; j = int(np.argmin(yl[:14])); arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(U[low[j:]][:, 1:], axis=0), axis=1))]; T = ub[int(np.argmin(ub[:max(3, len(ub) // 3), 0])):]; T = T + [np.clip(X[152, 1] - T[0, 0], -6, 6), 0]; ta = np.r_[0, np.cumsum(np.linalg.norm(np.diff(T, axis=0), axis=1))]; J = [q for q in range(len(arc)) if arc[q] < ta[-1] - 2]; I = np.array(low[j:])[J]; tz = np.c_[np.zeros(len(J)), np.interp(arc[J], ta, T[:, 0]), np.interp(arc[J], ta, T[:, 1])]; A.append(U[I]); W.append((tz - U[I]) * .8)
        for h, l, r in neck:
            for s, w in ((1, l), (-1, r)): q = np.where((np.abs(U[:N, 1] - h) < 5) & (U[:N, 0] * s > 20) & (np.abs(U[:N, 0]) < 90))[0]; i = q[np.argmax(U[q, 0] * s)]; A.append(U[[i]]); W.append(np.array([[s * w * (FAR - U[i, 2]) / FAR - U[i, 0], 0, 0]]))
        if turn:
            q_ = np.where((head > .4)[:N] & (U[:N, 1] < -14) & (U[:N, 1] > X[152, 1] + 16) & (U[:N, 2] > -70))[0]; xy, _ = P.cam(P.turn, U[q_]); 
            for h in np.arange(-20, max(-84, X[152, 1] + 24), -7.):
                y_ = P.cam(P.turn, np.array([[-45., h, 0.]]))[0][0, 1]; b_ = np.where(np.abs(xy[:, 1] - y_) < 3.0 / P.mm)[0]
                if len(b_) < 3 or not 0 < y_ < len(far): continue
                j_ = b_[np.argmin(xy[b_, 0])]; i = q_[j_]; e = (far[int(xy[j_, 1])] - xy[j_, 0]) * P.turn[3]; dz = float(np.clip(-e / np.sin(P.turn[0]) * .75, -7, 7))
                for w_ in (i, HF.MIR[i]): A.append(U[[w_]]); W.append(np.array([[0, 0, dz]]))
                os.environ.get("SAY") and print("    far side", int(h), "off", round(float(e), 1), U[i].round(0).tolist())
        A.append(U[still]); W.append(V[still] - U[still]); A, W = np.concatenate(A), np.concatenate(W); _, ix = np.unique(np.round(A, 2), axis=0, return_index=True); D = plate(A[ix], W[ix], U[on], [6, 3, 1.5, 1][turn]); U[on] += D * part[on, None]
        if os.environ.get('SAY'): e = np.linalg.norm(at(U) - X, axis=1); w_ = np.argsort(-e)[:8]; print('   ', turn, e.mean().round(2), [(int(i), e[i].round(1), X[i].round(0).tolist(), at(U)[i].round(0).tolist()) for i in w_])
    print("  after the places: off by", np.linalg.norm(at(U) - X, axis=1).mean().round(2), "most", np.linalg.norm(at(U) - X, axis=1).max().round(1))
    # ---- ears, eyes, lips
    E = H["ear"]; cy = H["cornea"][1]; HF.SHAPE[who] = dict(ear=dict(top=(cy - E["top"]) * P.mms, low=(cy - E["low"]) * P.mms, back=(H["cornea"][0] - E["back"]) * P.mms, front=(H["cornea"][0] - E["front"]) * P.mms, out=(E["out"][1] - E["out"][0]) / 2 * P.mm * 1.03, lobe=((P.c[1] - E["lobe"][0]) * P.mm, (E["lobe"][2] - E["lobe"][1]) / 2 * P.mm * 1.03))); U[:N] = HF.ears(U[:N].copy(), who, np.zeros(3))
    seam = [i for i in (474, HF.FP_I[14][HF.FP_B[14].argmax()])]; go = (U - V)[seam].mean(0) * [0, 1, 1]
    for nm in ("helper-upper-teeth", "helper-lower-teeth", "helper-tongue"): U[group(nm)] += go
    for i, w in HF.NOSTRIL.items():
        for j in {i, int(HF.MIR[i])}: U[j] += np.array([0, 5.0 * w, -1.6 * w])
    r = H.get("ball", 12.3); F = {s: lid_shape(P, s, r) for s in (1, -1)}; ce = {s: np.array([s * (abs(P.eyes[0][0]) + abs(P.eyes[1][0])) / 2 * (FAR + r) / FAR, 0, -r - .3 + H.get("deep", 0)]) for s in (1, -1)}; shut = np.zeros_like(U); D_ = np.zeros_like(U)
    for s, nm in ((1, "l"), (-1, "r")): g = group(f"helper-{nm}-eye"); c0 = (U[g].max(0) + U[g].min(0)) / 2; mv = ce[s] - c0; [U.__setitem__(group(x), U[group(x)] + mv) for x in (f"helper-{nm}-eye", f"helper-{nm}-eyelashes-1", f"helper-{nm}-eyelashes-2")]
    U, D_ = eyelids(U, D_, F, ce, shut); a, b, l = lip_lines(P); k = lambda q: q * ((FAR - np.interp(-q[:, 1], -u, zz)) / FAR)[:, None]; a, b, l = k(a), k(b), k(l); D = lips(U, a, b, l, H.get("lips", (.5, .8)), V); U = U + D
    # (the lips' middle once more as far ahead as the profile says)
    R_ = HF.mouth_lines(); mid = [v for r_ in R_[2:9] for v in r_ if abs(V[v, 0]) < .8]; mid += [i for q in path for i in q if -100 < U[i, 1] < -46]; mid = np.array(sorted(set(mid), key=lambda i: -U[i, 1])); inner = [v for r_ in R_[8:9] for v in r_ if abs(V[v, 0]) < .8]; dz = np.interp(-U[mid, 1], -u, zz) - U[mid, 2]; dz[np.isin(mid, inner)] = np.interp(-U[inner, 1].mean(), -u, zz) - .6 - U[inner, 2].mean(); dz = np.clip(dz, -3, 3); q = np.where((np.abs(U[:N, 0]) < 40) & (U[:N, 1] < -44) & (U[:N, 1] > -102) & (U[:N, 2] > -4))[0]; d_ = np.array([np.interp(-U[q, 1], -U[mid, 1], dz)])[0]; edge = np.clip((U[q, 1] + 102) / 10, 0, 1) * np.clip((-44 - U[q, 1]) / 8, 0, 1); U[q, 2] += d_ * edge * np.exp(-((U[q, 0] - P.mx(U[q, 1])) / 15) ** 2)
    M = U - V; M[np.abs(M).max(1) < .01] = 0; print("  moved", (np.abs(M).max(1) > .01).sum(), "points, most", np.linalg.norm(M[:N], axis=1).max().round(1)); return dict(M=M, shut=shut, o=o, F=F, P=P, U=U, X=X, lines=(a, b, l), V=V, at=at)
def head_middle(U):
    """How far behind the eyes the middle of the head is: round it the skin's sheet is laid (head_skin.py)."""
    q = U[:N][(U[:N, 1] > 20)]; return float((q[:, 2].min() + np.percentile(q[:, 2], 97)) / 2 - 12)
def fuller(who, r):
    """A face seen from near by a game's camera looks narrower below than in a photograph from three metres: `jaw`, how much wider the cheeks' lower part and the chin are made for it."""
    from heads import HEADS
    a, b = HEADS[who].get("jaw", (0, 0)); U = r["U"]; ss = lambda p, q, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - p) / (q - p), 0, 1)); x = U[:, 0] - r["P"].mx(U[:, 1]); ax = np.abs(x); y = U[:, 1]; low = ss(-22, -62, y) * ss(-150, -112, y) * ss(-100, -70, U[:, 2]); d = x * a * low * ss(22, 44, ax) + x * b * ss(-80, -92, y) * ss(-150, -112, y) * ss(-60, -30, U[:, 2]) * ss(2, 12, ax) * ss(44, 26, ax); r["M"][:, 0] += np.where(np.abs(d) > .02, d, 0)
def save(who, r):
    import ear; r["ear"], hole = ear.fitted(r, who); fuller(who, r)
    F = r["F"]; lids = np.array([[*F[s]["inner"], *F[s]["outer"], *F[s]["top"], *F[s]["low"]] for s in (1, -1)], np.float32); i = np.where((np.abs(r["M"]).max(1) > .01) | (np.abs(r["shut"]).max(1) > .01))[0]; e = np.linalg.norm(target("ears/l-ear-scale-incr")[:N], axis=1); e = e > e.max() * .25; low = HF.SHAPE[who]["ear"]["low"]; q = r["U"][:N][e & (r["U"][:N, 0] > 40) & (r["U"][:N, 1] < low + 7) & (r["U"][:N, 1] > low - 2)]; lobe = hole; np.savez_compressed(f"{HERE}/heads/{who}.npz", gone=r["gone"].astype(np.uint16), ear=np.round(r["ear"] * 100).astype(np.int16), zc=head_middle(r["U"]), lids=lids, lobe=lobe, i=i.astype(np.uint16), m=np.round(r["M"][i] * 100).astype(np.int16), s=np.round(r["shut"][i] * 100).astype(np.int16), o=r["o"].astype(np.float32), lips=np.concatenate(r["lines"]).astype(np.float32), n=np.array([len(q) for q in r["lines"]]))
if __name__ == "__main__":
    who = sys.argv[1]; dir_ = sys.argv[2] if len(sys.argv) > 2 else os.environ.get("PHOTOS", "/home/claude/work/photo"); r = fit(who, dir_); save(who, r)
