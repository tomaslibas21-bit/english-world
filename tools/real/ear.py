"""Ears that are ears: one shape, read off a profile curve by curve, laid on everybody's own ear in their own profile picture (heads/README.md).
What the profile shows says where every part of it lies; how high each stands is known here. `shape()` gives the points, `fitted()` puts them on somebody's head,
`patch()` cuts the ear's own skin out of the profile. The body's old ear is laid flat under it.
The canvas: Mariana's ear, 20 dots a millimetre; how high: mm over a plane that goes from the cheek to the ear's back edge."""
import os, sys, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); W, H, K = 936, 1478, 20.
OUT = [(96, 262), (150, 235), (200, 192), (262, 160), (344, 140), (454, 132), (548, 154), (624, 200), (676, 254), (714, 310), (742, 368), (759, 430), (764, 482), (761, 534), (755, 588), (744, 640), (727, 700), (704, 760), (681, 816), (654, 870), (622, 922), (584, 970), (536, 1017), (484, 1060), (440, 1096), (394, 1130), (352, 1170), (314, 1210), (280, 1250), (244, 1290), (210, 1318), (174, 1340), (140, 1353), (104, 1360), (62, 1352), (24, 1332)]
RIM = [(238, 450), (243, 400), (258, 350), (283, 310), (318, 283), (364, 268), (410, 266), (460, 280), (514, 292), (560, 308), (596, 338), (620, 385), (636, 440), (646, 500), (650, 560), (648, 620), (638, 680), (622, 735), (598, 785), (566, 835), (530, 880), (486, 920), (440, 952), (390, 975)]  # (the rim's inner edge: from the front over the top and down behind)
BOWL = [(240, 455), (270, 475), (310, 500), (350, 520), (395, 545), (430, 580), (455, 620), (470, 665), (470, 710), (455, 750), (430, 790), (395, 822), (350, 845), (300, 855), (250, 862), (205, 878), (165, 902), (125, 930), (85, 940)]  # (the edge of the hollow)
GATE = [(188, 648), (164, 672), (150, 700), (143, 735), (140, 770), (128, 805), (105, 840), (80, 870), (62, 900), (60, 925)]  # (the small flap before the ear's opening)
HIGH = [(330, 340, -6.0), (370, 390, -4.4), (300, 400, -4.2), (430, 330, -3.4), (260, 425, -3.4), (300, 445, -2.1), (350, 470, -1.2), (400, 490, -.8), (450, 515, -.3), (480, 345, -2.3), (500, 400, -.9), (520, 470, -.2), (540, 540, .2), (550, 610, .2), (545, 680, .1), (525, 740, 0), (490, 790, -.1), (440, 830, -.2), (380, 862, -.1), (590, 430, -1.5), (605, 520, -1.6), (608, 600, -1.6), (598, 680, -1.5), (575, 750, -1.4), (535, 815, -1.4), (480, 870, -1.5), (430, 910, -1.6), (395, 940, -1.2),
        (300, 885, .3), (240, 895, .7), (190, 915, .6), (150, 940, .1), (330, 585, -10.2), (395, 645, -10.4), (415, 715, -9.6), (370, 640, -10.6), (170, 590, -1.0), (220, 615, -2.6), (270, 648, -5.4), (320, 690, -8.0), (370, 740, -9.4), (250, 545, -6.5), (285, 560, -9.0), (250, 760, -13), (300, 795, -11.6), (350, 790, -9.8), (220, 815, -12), (180, 850, -10.4), (125, 890, -7.4), (90, 910, -5.), (172, 735, -15.5), (190, 700, -13.5), (210, 665, -9.5),
        (100, 740, 1.6), (105, 690, 1.0), (92, 800, 1.3), (60, 760, .8), (60, 840, .6), (20, 760, 0), (20, 860, 0), (20, 650, 0), (200, 500, .2), (190, 420, .2), (215, 340, .1), (270, 262, .1), (330, 222, .3), (140, 450, -.3), (100, 400, -.7), (150, 560, -.4), (100, 600, -.5), (60, 600, -.1), (120, 330, -.5), (40, 480, 0), (40, 340, 0),
        (130, 1000, -.6), (200, 1000, -.4), (300, 1000, -.5), (100, 1100, -.6), (200, 1100, .1), (300, 1060, 0), (60, 1200, -.6), (130, 1230, .2), (200, 1230, -.1), (100, 1300, -.5), (46, 1060, -1.1), (20, 960, 0), (20, 1100, -.2), (20, 1220, -.3), (560, 935, .3), (500, 1005, .3), (420, 1062, .3), (350, 1115, .3), (270, 1180, .2)]
STEP = ([(0, -4.6), (.12, -5.2), (.3, -4.2), (.45, -2.6), (.6, -1.8), (.8, -1.5), (1, -.6)], [(0, -4.5), (.15, -5.5), (.4, -6.5), (.75, -6.2), (.9, -5.2), (1, -3.5)], [(0, -8), (.25, -11), (.6, -8.5), (1, -4)])  # (how deep it goes just behind the edge of RIM, BOWL, GATE, along each)
FLAT = .50  # (its hollows are half as deep as real ones: the skin's picture is taken from the side, and on steep walls it would be drawn out into streaks; the picture's own shade makes up for it)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def line(P, step=None, n=None):
    """A smooth line through places, evenly spaced; and which way is left of it."""
    from scipy.interpolate import PchipInterpolator
    P = np.array(P, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; f = PchipInterpolator(t, P); u = np.linspace(0, t[-1], n or max(3, int(round(t[-1] / step)) + 1)); q = f(u); d = np.gradient(q, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); return q, np.stack([d[:, 1], -d[:, 0]], 1), u / t[-1]
def relief():
    """How high the ear stands at every place of the canvas (every 4 dots)."""
    from scipy.interpolate import RBFInterpolator
    S = [np.array(HIGH, float)]; o, l, _ = line(OUT, 30); S.append(np.c_[o, np.full(len(o), -1.5)]); S.append(np.c_[o - l * 11, np.full(len(o), -.45)]); S.append(np.c_[o - l * 26, np.full(len(o), .1)]); S.append(np.c_[o - l * 44, np.full(len(o), .35)][4:-6]); S.append(np.c_[o + l * 30, np.full(len(o), -5.)])
    for C, st, sg, near, far in ((RIM, STEP[0], -1, -.5, 14), (BOWL, STEP[1], 1, -.8, 18), (GATE, STEP[2], 1, .7, 16)):
        q, l, t = line(C, 22); d = np.interp(t, *np.array(st).T); S += [np.c_[q - l * sg * 7, np.full(len(q), near)], np.c_[q + l * sg * 5, near + (d - near) * .45], np.c_[q + l * sg * far, d]]
    S = np.concatenate(S); _, i = np.unique(np.round(S[:, :2] / 6), axis=0, return_index=True); S = S[np.sort(i)]; gx, gy = np.meshgrid(np.arange(0, W, 4.), np.arange(0, H, 4.)); D = RBFInterpolator(S[:, :2], S[:, 2], neighbors=24, kernel="linear", smoothing=0)(np.stack([gx.ravel(), gy.ravel()], 1)).reshape(gx.shape); return cv2.GaussianBlur(D.astype(np.float32), (0, 0), 2.5) * FLAT
def at(D, p): return cv2.remap(D, (p[:, 0] / 4).astype(np.float32)[None], (p[:, 1] / 4).astype(np.float32)[None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0]
def off(p): return np.maximum(0, p[:, 0] - 110) / 650 * 16.5 * (1 - .38 * ss(900, 1300, p[:, 1])) * (1 - .25 * ss(420, 140, p[:, 1]))
def shape(step=25., creases=17.):
    """The front as a net of three-cornered faces, its back as a shell from the edge to where the ear grows out of the head. Returns places on the canvas (`uv`: where the skin is taken from; behind, that of the edge), how high they stand, how much light
    gets there, faces, and for the back how far each point is on its way to the head (0 in front)."""
    from scipy.spatial import Delaunay; from matplotlib.path import Path
    o, lo, _ = line(OUT, creases); rs = np.random.RandomState(2); D = relief(); P = [o]; Z = [np.full(len(o), -1.5)]; S_ = Path(np.r_[o, [(4, 1318), (4, 262)]])
    for C, st, sg, near in ((RIM, STEP[0], -1, -.5), (BOWL, STEP[1], 1, -.8), (GATE, STEP[2], 1, .7)): q, l, t = line(C, creases); d = np.interp(t, *np.array(st).T); P += [q - l * sg * 9, q + l * sg * 6, q + l * sg * 20]; Z += [np.full(len(q), near) * FLAT, (near + (d - near) * .5) * FLAT, d * FLAT]  # (three even rows along every edge, each as high as it is meant to be: no teeth)
    P += [o - lo * 11, o - lo * 27]; Z += [np.full(len(o), -.45), np.full(len(o), .1)]; rows = len(P); q = np.array([(x + (step / 2 if j % 2 else 0), y) for j, y in enumerate(np.arange(262, 1350, step * .87)) for x in np.arange(14, 770, step)]); P.append(q[S_.contains_points(q, radius=-10)]); q = []  # (the front border: straight down before the ear)
    P.append(np.stack([np.full(44, 6.), np.linspace(270, 1312, 44)], 1)); A = P[0]; z = Z[0]
    for j, g in enumerate(P[1:], 1):
        k = S_.contains_points(g, radius=2) & (np.linalg.norm(g[:, None] - A[None], axis=2).min(1) > (creases * .55 if j < rows else step * .62)); A = np.r_[A, g[k]]; z = np.r_[z, (Z[j] if j < rows else at(D, g))[k]]
    T = Delaunay(A).simplices; c = A[T].mean(1); a, b, c_ = (A[T[:, i]] for i in range(3)); ar = np.abs((b - a)[:, 0] * (c_ - a)[:, 1] - (b - a)[:, 1] * (c_ - a)[:, 0]); T = T[S_.contains_points(c) & (ar > 20)]; h = z; no = len(o); n = len(A)
    s = np.sign((A[T[:, 1]] - A[T[:, 0]])[:, 0] * (A[T[:, 2]] - A[T[:, 0]])[:, 1] - (A[T[:, 1]] - A[T[:, 0]])[:, 1] * (A[T[:, 2]] - A[T[:, 0]])[:, 0]); T[s > 0] = T[s > 0][:, ::-1]  # (seen from outside all turn the same way)
    back, bh, bt, F = [], [], [], []; mid = np.array([210., 640.]); prev = np.arange(no)
    under = cv2.GaussianBlur(cv2.erode(D, np.ones((13, 13))), (0, 0), 6.)  # (its back follows the hollows of its front)
    for j, (g, hh, tt) in enumerate(((.045, 2.0, .15), (.16, 2.8, .4), (.32, 3.0, .7), (.50, 3.2, 1.))):
        k = np.arange(no) + n + j * no; back.append(o + (mid - o) * g); bh.append(at(under, back[-1]) - hh); bt.append(np.full(no, tt)); F += [q for i in range(no - 1) for q in ((prev[i], prev[i + 1], k[i]), (prev[i + 1], k[i + 1], k[i]))]; prev = k  # (its back looks back: turned the other way one saw through it from behind)
    lp = lambda s: cv2.GaussianBlur(D, (0, 0), s); ao = np.clip(1 + (D - lp(14)) * .10 + (D - lp(40)) * .035, .25, 1.05); ao = at(ao.astype(np.float32), A); X = np.concatenate([A, *back]); h = np.r_[h, np.concatenate(bh)]; bk = np.r_[np.zeros(n), np.concatenate(bt)]; ao = np.r_[ao, .72 - .32 * np.concatenate(bt)]; f = np.r_[T, np.array(F)]
    row = np.floor(X[:n, 1] / 34).astype(int); od = np.r_[np.lexsort((np.where(row % 2, -X[:n, 0], X[:n, 0]), row)), np.arange(n, len(X))]; to = np.empty(len(X), int); to[od] = np.arange(len(X)); f = to[f]; f = f[np.lexsort((f.max(1), f.min(1)))]; q = dict(uv=np.r_[X[:n], np.tile(o - lo * 16, (4, 1))][od], xy=X[od], h=h[od], back=bk[od], ao=ao[od], f=f, front=n)
    # (which way each point looks: in front after the smooth relief, not after its faces, or an edge gets teeth of light; kept as what is to be added to the faces' own direction)
    G = cv2.GaussianBlur(D, (0, 0), 2.6); gx = cv2.Sobel(G, cv2.CV_32F, 1, 0, scale=1 / 32.); gy = cv2.Sobel(G, cv2.CV_32F, 0, 1, scale=1 / 32.); V = plain(q); m = turned(V, f); c = q["xy"][:n]; e = np.array([.5, 0]); fn = np.stack([np.ones(n), K * at(gy, c), K * (at(gx, c) + (off(c + e) - off(c - e)))], 1); fn /= np.linalg.norm(fn, axis=1, keepdims=True); k = np.ones(n); k[np.linalg.norm(c[:, None] - o[None], axis=2).min(1) < 6] = 0; q["n"] = np.zeros_like(V); q["n"][:n] = (fn - m[:n]) * k[:, None]; return q
def shut_in(q, e, p):
    """Which points `p` of a head lie quite closed in under the ear `e` (one side; metres): its front over them, its back all round them. Only those need not be drawn: what lies between its back and its edge is seen from behind, and there one looked into the head."""
    from matplotlib.path import Path
    c = q["xy"]; r = np.where(q["back"] > .95)[0]; at_ = lambda y: int(np.argmin(np.linalg.norm(c - [6, y], axis=1) + 9999 * (q["back"] > 0))); return Path(e[[*r, at_(c[r[-1], 1]), at_(c[r[0], 1])]][:, [2, 1]]).contains_points(p[:, [2, 1]]) & (p[:, 0] * e[r, 0].mean() > 0)
def plain(q): return np.c_[off(q["xy"]) + q["h"], -q["xy"][:, 1] / K, -q["xy"][:, 0] / K]
def turned(V, f): n = np.zeros_like(V); g = np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]); [np.add.at(n, f[:, i], g) for i in range(3)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
KEPT = []
def shape_():
    """`shape`, made once."""
    if not KEPT: KEPT.append(shape())
    return KEPT[0]
def crop(P):
    """Somebody's ear in their profile, brought to the canvas by its highest, lowest, hindmost place and the flap before its opening. Returns the picture, how a dot of the canvas goes to the profile."""
    e = P.H["ear"]; sy = (e["low"] - e["top"]) / (1360 - 132.); sx = (e["back"] - e["front"]) / (764 - 143.); A = np.array([[sx, 0, e["front"] - 143 * sx], [0, sy, e["top"] - 132 * sy]]); return cv2.warpAffine(P.im["side"], A, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE), A
def even(im): g = cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32); g = np.maximum(g, 60); m = cv2.GaussianBlur(g, (0, 0), 60); s = np.sqrt(cv2.GaussianBlur((g - m) ** 2, (0, 0), 60)) + 6; return np.clip(128 + (g - m) / s * 48, 0, 255).astype(np.uint8)
def like(P, ref):
    """How far each part of this ear lies from where it is on the canvas's own ear (dots), smooth: found by looking for the same light and shade."""
    im, A = crop(P); a, b = even(ref), even(im); f = None; d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(2); d.setPatchSize(16); a, b = (cv2.resize(i, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA) for i in (a, b))
    f = d.calc(a, b, None) * 2; f = cv2.resize(f, (W, H)); m = np.zeros((H, W), np.float32); cv2.fillPoly(m, [np.array(OUT + [(0, 1318), (0, 262)], np.int32)], 1.); m = cv2.erode(m, np.ones((15, 15))); n = lambda x: cv2.GaussianBlur(x, (0, 0), 34); f = np.stack([n(np.clip(f[..., i], -90, 90) * m) / (n(m) + .02) for i in (0, 1)], 2); return im, A, f
def spread(im, A, f, c):
    """Places of the canvas -> dots of the profile picture."""
    c = np.asarray(c, float); n = len(c); m = -(-n // 4096); u = np.resize(c.astype(np.float32), (m * 4096, 2)).reshape(m, 4096, 2); g = np.stack([cv2.remap(f[..., i], u[..., 0], u[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).ravel()[:n] for i in (0, 1)], 1); return (c + g) @ A[:, :2].T + A[:, 2]
def own(P):
    """This person's ear beside the canvas's own; kept, because it takes a second."""
    if not hasattr(P, "ear"): P.ear = like(P, cv2.imread(HERE + "/heads/ear.webp"))
    return P.ear
def fitted(r, who, as_is=False):
    """The ears of a head made by head_fit.py (mm from between the eyes): theirs left, theirs right. The body's own ears are laid flat under them (r["U"], r["M"])."""
    import hero_face as HF; from head_fit import BASE_F, BASE_G, N; from raster import raster, pick; from heads import HEADS
    P, U = r["P"], r["U"]; Hd = P.H; E = Hd["ear"]; q = shape_(); c = q["xy"]; im, A, f = own(P); px = spread(im, A, f, c); z = (Hd["cornea"][0] - px[:, 0]) * P.mms + Hd.get("ahead", (0, 0))[1]; y = (Hd["cornea"][1] - px[:, 1]) * P.mms; big, wide_, down = (1, 0, 0) if as_is else HEADS[who].get("ears", (1, 0, 0)); z0, y0 = np.percentile(z[c[:, 0] < 60], 50), y.max(); z, y = z0 + (z - z0) * big, y0 + (y - y0) * big - down  # (`ears`: how much larger, how much further out and lower than in the portraits, mm: as the photograph of the talk has them)
    hard = np.linalg.norm(HF.target("ears/l-ear-wing-incr")[:N], axis=1) * 100; L = np.where(hard > .10)[0]; F = np.array([list(g) + [g[-1]] if len(g) == 3 else list(g) for g, k in zip(BASE_F, BASE_G) if k == "body"]); most = max(len(n) for n in HF.NB); nb = np.array([list(n) + [i] * (most - len(n)) for i, n in enumerate(HF.NB[:N])]); cnt = np.array([len(n) for n in HF.NB[:N]])[:, None]; out = []; gone = []
    mean = lambda V, I: (V[nb[I]].sum(1) - V[I] * (most - cnt[I])) / cnt[I]
    for s in (1, -1):
        I = L if s > 0 else np.unique(HF.MIR[L]); V = U[:N].copy()
        for _ in range(900): V[I] = mean(V, I)  # (as a skin drawn over the place)
        V[:, 0] *= s; k = 8.; y1, z1 = y.max() + 12, z.max() + 14; w, h = int((z1 - z.min() + 14) * k), int((y1 - y.min() + 12) * k); xy = np.stack([(z1 - V[:, 2]) * k, (y1 - V[:, 1]) * k], 1); g = F[(V[F][:, :, 0].min(1) > 20) & ((xy[F] > -40) & (xy[F] < [w + 40, h + 40])).all((1, 2))]; tri = np.concatenate([g[:, [0, 1, 2]], g[:, [0, 2, 3]]]); t, b, D = raster(xy, V[:, 0], tri, w, h); X = np.where(t >= 0, pick(V[:, :1], tri, t, b)[..., 0], 0).astype(np.float32); X = cv2.GaussianBlur(X, (0, 0), 5)
        head = lambda y_, z_: cv2.remap(X, ((z1 - z_) * k).astype(np.float32)[None], ((y1 - y_) * k).astype(np.float32)[None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0]; xh = head(y, z)
        ln = np.stack([np.full(40, 70.), np.linspace(260, 1330, 40)], 1); pl = spread(im, A, f, ln); x0 = np.polyval(np.polyfit(ln[:, 1], head((Hd["cornea"][1] - pl[:, 1]) * P.mms, (Hd["cornea"][0] - pl[:, 0]) * P.mms + Hd.get("ahead", (0, 0))[1]), 2), c[:, 1]); go = ss(70, 210, c[:, 0]); low = ss(850, 1250, c[:, 1]); fr = q["back"] == 0; far = (E["out"][1] - P.c[0] if s > 0 else P.c[0] - E["out"][0]) * P.mm + wide_; lob = (E["lobe"][2] - P.c[0] if s > 0 else P.c[0] - E["lobe"][1]) * P.mm + wide_; yl = y0 + ((P.c[1] - E["lobe"][0]) * P.mm - y0) * big - down
        def lie(a, b): return xh * (1 - go) + (x0 + off(c) * (a * (1 - low) + b * low)) * go + q["h"] * np.where(q["h"] < 0, ss(50, 175, c[:, 0]), ss(6, 50, c[:, 0])) + .75 * ss(8, 40, c[:, 0]) * (1 - go) - .35 * ss(16, 6, c[:, 0])
        T = np.linspace(.45, 1.8, 55); a = T[np.argmin([abs(lie(t_, t_)[fr].max() - far) for t_ in T])]; at_ = fr & (np.abs(y - yl) < 4); b_ = T[np.argmin([abs(lie(a, t_)[at_].max() - lob) for t_ in T])] if at_.any() else a; x = lie(a, b_); x = np.where(q["back"] > .95, np.minimum(x, xh - 1.2), x); print("  ear", "l" if s > 0 else "r", "stands off", round(float(a), 2), round(float(b_), 2), "furthest", x.max().round(1), "wanted", round(far, 1)); out.append(np.c_[x * s, y, z])
        # (what the old one was lies under it now, deep enough for its hollows)
        ff = q["f"][(q["back"][q["f"]] == 0).all(1) & (c[q["f"]][:, :, 0].min(1) > 95)]; t, b, _ = raster(np.stack([(z1 - z) * k, (y1 - y) * k], 1), x, ff, w, h); Y = np.where(t >= 0, pick(x[:, None], ff, t, b)[..., 0], 999).astype(np.float32); Y = cv2.erode(Y, np.ones((9, 9))); near = np.where((V[:, 0] > 20) & (np.abs(V[:, 1] - y.mean()) < 60) & (np.abs(V[:, 2] - z.mean()) < 50))[0]; u = np.full(N, 999.); u[near] = cv2.remap(Y, ((z1 - V[near, 2]) * k).astype(np.float32)[None], ((y1 - V[near, 1]) * k).astype(np.float32)[None], cv2.INTER_NEAREST, borderValue=999)[0]; I = np.unique(np.r_[I, near[u[near] < 900]]); V[I, 0] = np.minimum(V[I, 0], u[I] - 3.2)
        for _ in range(3): m = mean(V, I); V[I, 0] = np.minimum(V[I, 0], .5 * V[I, 0] + .5 * m[:, 0])
        # (its front border goes down into what lies under it now: no gap to look into from the front)
        t, b, _ = raster(np.stack([(z1 - V[:, 2]) * k, (y1 - V[:, 1]) * k], 1), V[:, 0], tri, w, h); X2 = cv2.erode(cv2.GaussianBlur(np.where(t >= 0, pick(V[:, :1], tri, t, b)[..., 0], 0).astype(np.float32), (0, 0), 3), np.ones((9, 9))); lowest = cv2.remap(X2, ((z1 - z) * k).astype(np.float32)[None], ((y1 - y) * k).astype(np.float32)[None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0] - 1.; dive = ss(46, 4, c[:, 0]) * fr; x = x * (1 - dive) + np.minimum(x, lowest) * dive; out[-1] = np.c_[x * s, y, z]
        gone.append(near[(u[near] < 900) & (V[near, 0] < u[near] - 2.5)]); V[:, 0] *= s; r["M"][I] += V[I] - U[I]; U[I] = V[I]
    i = int(np.argmin(np.linalg.norm(c - [112, 1258], axis=1) + 999 * ~fr)); r["gone"] = np.concatenate(gone); return np.array(out), out[0][i] * [1, 1, 1] + [.3, 0, 0]
def inside(P, w, h, to=None, wide=0):
    """Where the ear is in a picture: a mask. `to`: how mm go to dots there (else: the profile)."""
    c = np.r_[line(OUT, 30)[0], [(4, 1318), (4, 262)]]; im, A, f = own(P); m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [spread(im, A, f, c).astype(np.int32)], 1); return cv2.dilate(m, np.ones((wide, wide))) if wide else m
def patch(P, size=(240, 380)):
    """The ear's own skin on the canvas: the same places for everybody. Beyond its edge the edge's colour goes on."""
    from head_skin import filled
    im, A, f = own(P); u, v = np.meshgrid((np.arange(size[0]) + .5) / size[0] * W, (np.arange(size[1]) + .5) / size[1] * H); p = spread(im, A, f, np.stack([u.ravel(), v.ravel()], 1)); g = cv2.remap(cv2.GaussianBlur(P.im["side"], (0, 0), .6), p[:, 0].astype(np.float32).reshape(u.shape), p[:, 1].astype(np.float32).reshape(u.shape), cv2.INTER_AREA).astype(np.float32); m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.r_[line(OUT, 20)[0], [(0, 1318), (0, 262)]].astype(np.int32)], 1); m = cv2.erode(m, np.ones((13, 13)), borderValue=1); m = cv2.resize(m.astype(np.float32), size, interpolation=cv2.INTER_AREA); l = g.mean(2); e = np.zeros((H, W), np.uint8); cv2.polylines(e, [np.r_[line(OUT, 20)[0]].astype(np.int32)], False, 1, 150); e = cv2.resize(e, size, interpolation=cv2.INTER_NEAREST) > 0; hair = cv2.dilate((e & (l < .62 * np.median(l[m > .9]))).astype(np.uint8), np.ones((7, 7))) > 0  # (hair that hangs over its edge is not its skin)
    g = filled(g, ((m > .9) & ~hair).astype(np.float32)); s = size[1] / 74.; lo = cv2.GaussianBlur(g, (0, 0), .9 * s); return lo + (g - lo) * .70, u, v  # (its own folds make light and shade: what the profile has of them is held back, or one sees them twice from every other side)
if __name__ == "__main__":  # (a look at the shape itself)
    from raster import raster, pick
    q = shape(); V = plain(q); print(len(V), "points", len(q["f"]), "faces", q["front"], "in front")
    f = q["f"]; n = turned(V, f) + q["n"]; o = []
    for a in (0, -35, -65):
        a = np.radians(a); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); v = V @ R.T; m = n @ R.T; xy = np.stack([-v[:, 2] * K * .6 + 60, -v[:, 1] * K * .6], 1); t, b, _ = raster(xy, v[:, 0], f, 600, 900); M = pick(m, f, t, b); M /= np.linalg.norm(M, axis=2, keepdims=True) + 1e-9; L = (np.clip(M @ np.array([.62, .55, .5]), 0, 1) * .7 + .28) * np.clip(pick(q["ao"][:, None], f, t, b)[..., 0], .2, 1); o.append((np.where(t >= 0, L, 0) * 255).astype(np.uint8))
    cv2.imwrite("/tmp/ear.jpg", np.concatenate(o, 1))
