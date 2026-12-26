"""Maple Harbor's October (SEASON=fall python3 hero_wear.py man|woman DIR; it runs inside hero_wear.py, with all its tools): straight
jeans over leather boots (the boots are made in the game: src/editions/en/game/real/maple/dress.ts), for her a loose cable knit with a ribbed
neck, for him a close fine knit with a stand-up collar, a zip half open and the edge of a white T-shirt. Lengths in metres, on the body at rest."""
HEMK, BAND = PEL - (.076 if MAN else .066), (.052 if MAN else .060)  # (where the knit ends and how high its ribbing is)
CUFF, ENDS = (1.76, 2.010) if MAN else (1.76, 2.030)                 # (where the ribbed cuff begins and ends: 1 the elbow, 2 the wrist)
LOWJ, RISE = (.036, .040) if MAN else (.086, .012)                   # (the hem of the jeans behind, how much higher it lies on the boot in front)
OUT_ = P + (PH - P) * .45                                            # (how the arms hang while the knit falls)
ZC = .024 if MAN else .020; YS, YF, YB = [NECK[1] + d for d in ((-.010, -.048, -.006) if MAN else (-.011, -.056, -.005))]
round_ = lambda v: np.arctan2(v[:, 0], v[:, 2] - ZC); wide_ = lambda v: np.hypot(v[:, 0], v[:, 2] - ZC)
def neckline(v):
    """How high the hole for the neck lies: deep in front, up to the root of the neck at the sides and behind."""
    c = np.cos(round_(v)); return YS + (YF - YS) * np.maximum(0, c) ** 1.4 + (YB - YS) * np.maximum(0, -c)
# ---- jeans: they lie on seat and thighs, and fall straight from there
WAIST = PEL + (.056 if MAN else .070); crotch_ = J0["thigh_l"][2]; TUBE = ([-.05, .04, .10, KNEE - .14, KNEE, KNEE + .16], [.0610, .0610, .0620, .0670, .0740, .0810]) if MAN else ([-.05, .08, .14, KNEE - .14, KNEE, KNEE + .14], [.0530, .0530, .0540, .0585, .0630, .0730])
def straight(v, L):
    v = v.copy()
    for k, s_ in ((1, "l"), (-1, "r")):
        m = (v[:, 0] * k > 0) & (v[:, 1] < KNEE + .16); y = v[m, 1]; a, b_, c = J0[f"thigh_{s_}"], J0[f"calf_{s_}"], J0[f"foot_{s_}"]; t = np.clip((a[1] - y) / (a[1] - b_[1]), 0, 1); u = np.clip((b_[1] - y) / (b_[1] - c[1]), 0, 1); mid = np.where((y > b_[1])[:, None], a[[0, 2]] * (1 - t[:, None]) + b_[[0, 2]] * t[:, None], b_[[0, 2]] * (1 - u[:, None]) + c[[0, 2]] * u[:, None]) + np.array([0, -.012 if MAN else -.010]) * smooth(KNEE + .1, KNEE - .1, y)[:, None] + np.array([0, .010]) * smooth(.16, .06, y)[:, None]
        d = v[m][:, [0, 2]] - mid; r = np.linalg.norm(d, axis=1); q = smooth(KNEE + .16, KNEE + .04, y); n = r + (np.maximum(np.interp(y, *TUBE), r + .003) - r) * q; v[np.ix_(m, [0, 2])] = mid + d / np.maximum(r, 1e-6)[:, None] * n[:, None]
    return v
hemj = lambda v: LOWJ + RISE * smooth(.020, .080, v[:, 2])
bump = lambda y, at, w: np.exp(-((y - at) / w) ** 2)
G["jeans"] = dict(keep=(P0[:, 1] < WAIST + .03) & (ARM < .3), out=(lambda p, a, t: .0045 + .009 * smooth(PEL + .02, PEL - .12, p[:, 1])) if MAN else (lambda p, a, t: .0036 + .0065 * smooth(PEL + .04, PEL - .14, p[:, 1])), cuts=[lambda v, L: Y(v) - hemj(v), lambda v, L: WAIST - Y(v)], seams=[lambda v, L: v[:, 2] - (crotch_ + .004), lambda v, L: v[:, 0]], soft=5, shape=straight, shod=.0120,
    pin=lambda v, L: smooth(Y(v).max() - .035, Y(v).max() - .012, Y(v)), bend=2.6, stiff=38, mass=.42, snug=.0030, hem=lambda *a: turnups(*a), loose=lambda v, L: .008 + (.016 if MAN else .010) * bump(Y(v), KNEE, .09) + (.034 if MAN else .012) * bump(Y(v), LOWJ + .05, .055) + .010 * bump(Y(v), PEL - .1, .06))
def waves(f, s, n, deg=2):
    """Functions that run round smoothly (`n` waves) and change softly from bottom to top."""
    c = [np.ones_like(f)] + [w(k * f) for k in range(1, n + 1) for w in (np.cos, np.sin)]; return np.stack([a * s ** j for a in c for j in range(deg + 1)], 1)
def fitted(A, y, w):
    """The best such line through what fell there; what lies far off it (a fold, a tuck) counts less."""
    w = w.copy()
    for _ in range(4): q = np.sqrt(w)[:, None]; x = np.linalg.lstsq(A * q, y * q[:, 0], rcond=None)[0]; e = np.abs(A @ x - y); w = np.minimum(w, .003 / np.maximum(e, .003)) * (w > 0)
    return A @ x
def ring(r, on, k, c, s, n, room, most, least):
    """Lays the cloth of a hem on such a line: `k` how much, `c` the middle, `room(p, d)`: how far what is under it reaches there."""
    d = r[on][:, [0, 2]] - c; f, h = np.arctan2(d[:, 0], d[:, 1]), np.linalg.norm(d, axis=1); A = waves(f, s[on], n); w = ((s[on] > -.2) & (s[on] < 1.25)).astype(float); y, h2 = fitted(A, r[on][:, 1], w), fitted(A, h, w); u = np.array([room(np.array([c[0], yy, c[1]]), np.array([np.sin(a), 0, np.cos(a)])) for a, yy in zip(f, y)]); h2 = np.where(u > 0, np.clip(h2, u + least, u + most), h2); q = np.stack([c[0] + np.sin(f) * h2, y, c[1] + np.cos(f) * h2], 1); r = r.copy(); r[on] += (q - r[on]) * k[on][:, None]; return r
def reach(T):
    def far(p, d):
        h = T.ray_cast(tuple(p + d * .30), tuple(-d), .30)[3]; return .30 - h if h is not None else 0.
    return far
def waistband(r, f, v, L):
    """The ribbing at the hem holds on to the hips all round, in one calm line, a little deeper behind."""
    on = np.where((L[:, 0] < .4) & (Y(v) < HEMK + BAND * 1.7))[0]; s = (Y(v) - HEMK) / BAND; k = smooth(1.45, .98, s); T = tree(DONE["jeans"]); r = ring(r, on, k, np.array([0, ZC]), s, 3, reach(T), .0115 if MAN else .0135, .0050); return calm(r, f, 3, .45, hold=1 - smooth(1.9, 1.2, s) * smooth(.75, 1.1, s) * (L[:, 0] < .4))
def turnups(r, f, v, L):
    """The hems of the jeans: an even ring round each boot, higher where they lie on it in front."""
    s = (Y(v) - hemj(v)) / .045; Q_ = [tuple(x) for x in P[:13380] + booted(.0125)]
    for k_, s_ in ((1, "l"), (-1, "r")):
        B_ = BVHTree.FromPolygons(Q_, [list(q) for q in body_f if all(P[j, 0] * k_ > 0 for j in q)]); on = np.where((v[:, 0] * k_ > 0) & (s < 1.9))[0]; low = on[s[on] < .3]; c = (r[low][:, [0, 2]].max(0) + r[low][:, [0, 2]].min(0)) / 2; k = smooth(1.8, .5, s); r = ring(r, on, k, c, s, 2, reach(B_), .0125, .0035)
    return r
# ---- the knit
def padded():
    """What wool lies on is smoother than skin: the bust in a bra, no tips."""
    q = P[:13380].copy(); t = (0 if MAN else 1); m = smooth(SH[1] - .23, SH[1] - .19, q[:, 1]) * smooth(SH[1] - .04, SH[1] - .08, q[:, 1]) * smooth(.045, .075, q[:, 2]) * (ARM[:13380] < .4) * smooth(.15, .13, np.abs(q[:, 0])); e = np.array([(f[i], f[(i + 1) % len(f)]) for f in body_f for i in range(len(f))]); a, b = np.concatenate([e[:, 0], e[:, 1]]), np.concatenate([e[:, 1], e[:, 0]]); d = np.maximum(np.bincount(a, minlength=13380), 1); w = q.copy()
    for _ in range(26 if t else 8): w += (np.stack([np.bincount(a, w[b, j], 13380) for j in range(3)], 1) / d[:, None] - w) * (.6 * m)[:, None]
    n = yup(normal(zup(w), body_f)); return w + n * (.0055 * t * m)[:, None] - q
on_body = lambda L: smooth(.45, .30, L[:, 0]); hemband = lambda v, L: smooth(HEMK + BAND + .010, HEMK + BAND - .006, Y(v)) * (L[:, 0] < .4)
ribbed = lambda v, L: np.maximum(hemband(v, L), smooth(CUFF - .005, CUFF + .035, L[:, 1]) * (L[:, 0] > .5))
heavy = lambda v, L: .08 * on_body(L) if MAN else np.maximum(.42 * hemband(v, L), .26 * on_body(L))  # (body and hem hang more stiffly than the sleeves)
arm_ = lambda L: L[:, 0] > .5
def pull(v, L):
    """How much longer the cloth is than it was cut, and shorter where it is ribbed: there it holds on to wrist and hip, and what is above it blouses a little."""
    a = arm_(L); cu, bd = smooth(CUFF - .01, CUFF + .04, L[:, 1]) * a, smooth(HEMK + BAND + .010, HEMK + BAND - .006, Y(v)) * (L[:, 0] < .4); on = 1 - np.maximum(cu, bd)
    if MAN: s = np.where(a, .014 + .020 * bump(L[:, 1], 1.05, .16) + .040 * bump(L[:, 1], CUFF - .09, .08), .006 + .034 * bump(Y(v), HEMK + BAND + .040, .034) + .012 * bump(Y(v), PEL + .13, .06)); return s * on - .13 * cu - .07 * bd
    s = np.where(a, .020 + .020 * bump(L[:, 1], 1.05, .18) + .060 * bump(L[:, 1], CUFF - .09, .09), .006 + .024 * bump(Y(v), HEMK + BAND + .040, .034)); return s * on - .16 * cu - .13 * bd
if MAN: VEEK, ZEND = SH[1] + .012, SH[1] - .080; slit = lambda y: .0335 * np.clip((y - VEEK) / (YF - VEEK), 0, 1.4) ** .85; open_ = lambda v, L: -np.where((v[:, 2] > ZC) & (L[:, 0] < .5) & (Y(v) > VEEK - .02), slit(Y(v)) + (Y(v) - VEEK) * .02 - np.abs(v[:, 0]) - .0005, -1.0)
G["knit"] = dict(keep=(P0[:, 1] > HEMK - .06) & ((ARM < .5) | (ARMT < 2.12)) & (P0[:, 1] < NECK[1] + .03),
    out=(lambda p, a, t: np.where(a > .4, .0052 + .0030 * smooth(.05, .8, t) + .0040 * smooth(.9, 1.4, t) - .0062 * smooth(CUFF - .06, CUFF + .02, t), .0062 + .0060 * smooth(SH[1] - .06, PEL + .03, p[:, 1]) - .0040 * smooth(HEMK + BAND + .02, HEMK + BAND - .01, p[:, 1]))) if MAN else (lambda p, a, t: np.where(a > .4, .0080 + .0055 * smooth(.05, .7, t) + .0030 * smooth(1.0, 1.4, t) - .0105 * smooth(CUFF - .06, CUFF + .02, t), .0078 + .0028 * smooth(SH[1] - .03, HEMK + .05, p[:, 1]) - .0045 * smooth(HEMK + BAND + .02, HEMK + BAND - .01, p[:, 1]))),
    cuts=[lambda v, L: np.where(L[:, 0] < .5, Y(v) - HEMK, 1.0), lambda v, L: np.where(arm_(L), (ENDS - L[:, 1]) * .25, 1.0), lambda v, L: -np.where(L[:, 0] < .45, np.minimum((.100 if MAN else .081) - wide_(v), Y(v) - neckline(v)), -1.0)] + ([open_] if MAN else []), seams=[side_seam, armhole], soft=3,
    shape=lambda v, L: v + (hang(v, L, SH[1] - .13, .22, 0) - v if MAN else hang(v, L, SH[1] - .10, .80, 0) - v) * smooth(HEMK + BAND - .010, HEMK + BAND + .040, Y(v))[:, None], firm=heavy, rib=ribbed, hem=lambda *a: waistband(*a),
    pin=lambda v, L: np.maximum(np.where(L[:, 0] < .45, smooth(.034, .008, neckline(v) - Y(v)) * (wide_(v) < .13), 0), np.maximum(.45 * smooth(ENDS - .10, ENDS - .03, L[:, 1]) * arm_(L), (0 if MAN else .50) * smooth(HEMK + .030, HEMK + .004, Y(v)) * (L[:, 0] < .4))), bend=1.1 if MAN else 2.0, stiff=20 if MAN else 15, mass=.28 if MAN else .42, over=["jeans"], loose=pull, wrist=2.11, calm=3 if MAN else 5)
# ---- what is sewn onto it
def open_edge(c):
    """The edge of the hole for the neck, point after point; from the middle of the back over their left side and the front."""
    f = c["f1"]; cnt = {}
    for q in f.tolist():
        m = 3 if q[2] == q[3] else 4
        for i in range(m): e = tuple(sorted((q[i], q[(i + 1) % m]))); cnt[e] = cnt.get(e, 0) + 1
    nb = {}
    for (a, b), n in cnt.items():
        if n == 1: nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
    loops, seen = [], set()
    for s in nb:
        if s in seen: continue
        l, p, q = [s], None, s
        while True:
            seen.add(q); n = [x for x in nb[q] if x != p and (x not in seen or x == s)]
            if not n or n[0] == s: break
            p, q = q, n[0]; l.append(q)
        loops.append(l)
    l = max(loops, key=lambda l: c["v"][l][:, 1].mean() if len(l) > 20 else -9); v = c["v"][l]; i = np.argmin(v[:, 2] + 9 * (np.abs(v[:, 0]) > .02)); v = np.roll(v, -i, 0); return v if v[len(v) // 4, 0] > 0 else np.roll(v[::-1], 1, 0)
def even(v, n, closed=True, soft=6):
    """The same line in `n` equal steps, a little calmer."""
    w = np.concatenate([v, v[:1]]) if closed else v; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(w, axis=0), axis=1))]); t = np.linspace(0, s[-1], n + 1); r = np.stack([np.interp(t, s, w[:, k]) for k in range(3)], 1); r = r[:-1] if closed else r
    for _ in range(soft):
        if closed: r = (np.roll(r, 1, 0) + 2 * r + np.roll(r, -1, 0)) / 4
        else: r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4
    return r
def neck_out(f, y):
    """How far the skin of the neck is from its middle there."""
    O = (np.sin(f), 0, np.cos(f)); r = 0
    for dy in (-.008, 0, .008): h = SKIN.ray_cast((0, y + dy, ZC), O, .14); r = max(r, h[3] or 0)
    return r or .06
def band(knit):
    """Her neck: a ribbed band of two and a half centimetres that stands up from the edge and leans on the neck, folded over inside."""
    N = 72; E = even(open_edge(knit), N); T = tree(knit); C_ = Lay(); H = .024
    prof = [(-.16, .0008), (-.10, .0034), (0, .0046), (.30, .0050), (.62, .0046), (.88, .0036), (.99, .0014), (1.0, -.0012), (.93, -.0032), (.66, -.0040), (.30, -.0040), (-.08, -.0036)]
    top = []
    for p in E:
        f = np.arctan2(p[0], p[2] - ZC); fr_ = max(0, np.cos(f)); h = H * (1 - .16 * fr_); y = p[1] + h; r0 = np.hypot(p[0], p[2] - ZC); r1 = max(neck_out(f, y) + .0078 + .0030 * fr_, r0 - h * 1.15); r1 = min(r1, r0 + .004); q = np.array([np.sin(f) * r1, y, ZC + np.cos(f) * r1]); top.append(p + (q - p) * (h / np.linalg.norm(q - p)))
    top = even(np.array(top), N, soft=10)
    def at(u, w):
        i = int(round(u * N)) % N; p, q = E[i], top[i]; s, o = prof[int(round(w * (len(prof) - 1)))]; d = q - p; d /= np.linalg.norm(d); t = E[(i + 1) % N] - E[i - 1]; n = np.cross(d, t); n /= np.linalg.norm(n); n = n if n @ np.array([p[0], 0, p[2] - ZC]) > 0 else -n
        if s < 0 and o > 0: x, _ = lay_on(T, p + (q - p) * s - n * .002, o); return x
        return p + (q - p) * s + n * (o + .0014 * np.sin(np.pi * np.clip(s, 0, 1)))
    C_.sheet(at, N, len(prof) - 1, 0, closed=True); return C_.done()
def stand(knit):
    """His collar: five centimetres of the same knit, doubled, standing round the neck and falling a little open in front. Returns it and the line of its two front edges with the slit below them."""
    E = open_edge(knit); up_ = E[:, 1] > YF - .010; i0 = np.where(~up_)[0]; a, b = i0.min(), i0.max(); neck = np.concatenate([E[b + 1:], E[:a]]); vl, vr = E[a - 1:], None  # (the neck's edge from their right corner round the back to the left one)
    N = 64; B_ = even(neck, N, False, 4); T = tree(knit); C_ = Lay(); H = .052; prof = [(-.09, .0010), (-.05, .0030), (.02, .0038), (.25, .0040), (.55, .0038), (.82, .0034), (.96, .0022), (1.0, 0), (.965, -.0022), (.80, -.0032), (.50, -.0034), (.20, -.0034), (-.02, -.0030)]
    TOP = []
    for i, p in enumerate(B_):
        e = min(i, N - i) / N; f = np.arctan2(p[0], p[2] - ZC); lo_ = 1 - smooth(.0, .20, e); h = H * (1 - .10 * lo_); y = p[1] + h; r0 = np.hypot(p[0], p[2] - ZC); r1 = np.clip(neck_out(f, y) + .0095 + .020 * lo_, r0 - h * .62, r0 + .006); q = np.array([np.sin(f) * r1, y, ZC + np.cos(f) * r1]) + np.array([np.sign(p[0]) * .013 * lo_, -.006 * lo_, .002 * lo_]); TOP.append(p + (q - p) * (h / np.linalg.norm(q - p)))
    TOP = even(np.array(TOP), N, False, 8)
    def nrm_at(i): t = B_[min(N, i + 1)] - B_[max(0, i - 1)]; d = TOP[i] - B_[i]; n = np.cross(d, t); n /= np.linalg.norm(n); return n if n @ np.array([B_[i, 0], 0, B_[i, 2] - ZC]) > 0 else -n
    def at(u, w):
        i = int(round(u * N)); p, q = B_[i], TOP[i]; s, o = prof[int(round(w * (len(prof) - 1)))]; n = nrm_at(i)
        if s < 0 and o > 0: x, _ = lay_on(T, p + (q - p) * s - n * .002, o); return x
        return p + (q - p) * s + n * (o + .0022 * np.sin(np.pi * np.clip(s, 0, 1)))
    C_.sheet(at, N, len(prof) - 1, 0); c = C_.done(); V_ = E[a - 1:b + 2]; m = np.argmin(V_[:, 1]); left, right = V_[:m + 1], V_[m:][::-1]
    lines = [np.concatenate([[TOP[i] + nrm_at(i) * .0004, (TOP[i] * 2 + B_[i]) / 3 + nrm_at(i) * .0006, (TOP[i] + 2 * B_[i]) / 3 + nrm_at(i) * .0006], x]) for i, x in ((N, left), (0, right))]; return c, lines
def zipper(knit, lines):
    """The zip: its two rows of teeth along collar and slit, one row further down where it is closed; and where its slider sits (place, direction)."""
    T = tree(knit); C_ = Lay(); n = 40
    for k, l in zip((1, -1), lines):
        P_ = even(l, n, False, 3)
        def at(u, w, P_=P_, k=k):
            i = int(round(u * n)); p = P_[i]; t = P_[min(n, i + 1)] - P_[max(0, i - 1)]; t /= np.linalg.norm(t); o = np.array([p[0], 0, p[2] - ZC]); o /= np.linalg.norm(o); s = np.cross(t, o) ; s /= np.linalg.norm(s); s = s if s[0] * k < 0 else -s; o = np.cross(s, t); o = o if o[2] + .2 * o[1] > 0 else -o; x, h = [(-.0045, -.0006), (-.0004, .0004), (.0006, .0016), (.0030, .0018), (.0040, .0008), (.0042, -.0012), (.0004, -.0020)][int(round(w * 6))]; close = smooth(.86, 1.0, u); return p + s * x * (1 - .35 * close) + o * h
        C_.sheet(at if k > 0 else (lambda u, w, at=at: at(1 - u, w)), n, 6, 0)
    y0, y1 = max(lines[0][-1][1], lines[1][-1][1]) + .003, ZEND
    def low(u, w): x, h = [(-.0036, .0002), (-.0030, .0016), (0, .0021), (.0030, .0016), (.0036, .0002)][int(round(w * 4))]; y = y0 + (y1 - y0) * u; c, _, _, _ = T.find_nearest((x, y, NECK[2] + .2)); q, _ = lay_on(T, np.array([x, y, c[2]]), h); return q
    C_.sheet(low, 28, 4, 1); c, _, _, _ = T.find_nearest((0, y0 - .004, NECK[2] + .2)); q, n_ = lay_on(T, np.array([0, y0 - .004, c[2]]), .0024); return C_.done(), np.concatenate([q, n_])
def tee():
    """What one sees of the white T-shirt: its round neck with a narrow ribbed band, and the front as far down as the zip is open."""
    C_ = Lay(); W_ = 1.75; y_ = lambda f: YS + .004 + (YF + .008 - YS) * max(0, np.cos(f)) ** 1.5
    def on(f, y, off): r = neck_out(f, y); return np.array([np.sin(f) * (r + off), y, ZC + np.cos(f) * (r + off)])
    def patch(u, w): f = W_ * (1 - 2 * u); a = y_(f); lo = max(VEEK - .030, a - .10 - .05 * abs(np.cos(f))); y = a + (lo - a) * w; x, _ = lay_on(SKIN, on(f, y, .003), .0030); return x
    def rib(u, w): f = W_ * (1 - 2 * u); s, h = [(-.30, .0032), (-.24, .0048), (.4, .0052), (.92, .0046), (1.0, .0026), (.96, .0006)][int(round(w * 5))]; a = y_(f); x, n = lay_on(SKIN, on(f, a - .0165 * (1 - s), .003), h); return x
    C_.sheet(patch, 30, 10, 2); C_.sheet(rib, 44, 5, 0); return C_.done()
