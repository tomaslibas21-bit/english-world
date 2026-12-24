"""Long hair as in somebody's photo-like picture (the sheet of four views, PHOTO_DIR/ID/look.png): some hundred and fifty locks on bands that wear the pictures of real locks (hair_sheet.py).
Every band is rooted at the parting or under it, runs over the head to where it hangs, and falls between the head and the outline that the hair has in the picture.
    python3 hair_cards.py ID OUT_DIR [PHOTO_DIR]     writes OUT/ID-hair.bin; after cast_wear.py (it lies on what they wear)
What is different from person to person is in heads.py: HAIR[ID]."""
import sys, os, json, gzip, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cast_hair as CH
from cast_hair import Scalp, ss, nearly
from heads import HAIR, HEADS
HERE = os.path.dirname(os.path.abspath(__file__))
SHEETS = json.load(open(HERE + "/hair_sheet.json"))
def table(T, y): T = np.array(T, float); o = np.argsort(T[:, 0]); return np.interp(y, T[o, 0], T[o, 1])
class Outline:
    """How far the hair reaches from the head's middle line, round it and at every height: from its silhouettes (mm over the eyes -> mm)."""
    def __init__(o, H, k=1.): o.H = H; o.k = k
    def at(o, th, y):
        """`th`: way round (0 in front, + to their left), `y`: over the eyes (m) -> m"""
        H = o.H; ym = np.asarray(y) * 1000 / o.k; W = np.where(np.sin(th) > 0, table(H["left"], ym), table(H["right"], ym)); B = np.where(np.cos(th) < 0, table(H["back"], ym), table(H.get("front", [(-300, 96), (0, 96), (60, 92), (100, 60), (118, 0)]), ym)); s, c = np.abs(np.sin(th)), np.abs(np.cos(th)); p = 2.3; return o.k / 1000 / ((s / np.maximum(W, 1)) ** p + (c / np.maximum(B, 1)) ** p) ** (1 / p)
def measured(who):
    """What is said of their hair in heads.py, and how far it reaches and hangs as measured in the four views (hair_photo.py), a little less so that the hairs end there and not the locks' middle lines."""
    H = dict(HAIR[who]); p = f"{HERE}/heads/{who}-locks.json"; J = json.load(open(p)) if os.path.exists(p) else {}
    if "outline" not in J or H.get("own_outline"): return H
    m = H.get("inside", 8); T = J["outline"]; top = J["top"] - 4
    for k in ("right", "left", "back"): H[k] = [(top, 0)] + [(min(y, top - 4), max(12, x - m)) for y, x in T[k] if y < top - 3]
    H["front"] = [(top, 0)] + [(y, max(12, x - m)) for y, x in T["front"] if 40 <= y < top - 3] + [(0, 96), (-300, 100)]; H["ends"] = [(a, e - 6) for a, e in J["ends"]]; H["lowest"] = (max(e for _, e in J["ends"]) - 2) / 1000; return H
def put(path, who, sets, mid, tie=None, core=None):
    """Writes locks as curls.ts reads them. `sets`: lists of (line, which way is out, how far skin and clothes are, how it curls), each list with lines of one length."""
    al = np.concatenate([q[0] for S in sets for q in S]); lo, hi = al.min(0), al.max(0); arrays, head, I = [], {}, []
    def arr(name, a, t): a = np.asarray(a).astype(t); off = sum(len(b) for b in arrays); raw = a.tobytes(); raw += b"\0" * (-len(raw) % 4); arrays.append(raw); head[name] = [off, int(a.size), t]
    for z, S in enumerate(sets):
        arr(f"c{z}", np.round((np.array([q[0] for q in S]) - lo) / (hi - lo) * 65535).transpose(2, 0, 1), "uint16"); arr(f"g{z}", np.round(np.array([nearly(np.asarray(q[1], float)) for q in S]) * 127).transpose(2, 0, 1), "int8"); arr(f"d{z}", np.round(np.clip(np.array([q[2] for q in S]), 0, .0255) * 1e4), "uint8"); I.append(dict(locks=len(S), points=len(S[0][0]), ways=[[round(float(v), 5) for v in q[3]] for q in S]))
    if core: X, ok = core; clo, chi = X.reshape(-1, 3).min(0), X.reshape(-1, 3).max(0); arr("core", np.round((X - clo) / (chi - clo) * 65535).reshape(-1, 3).T, "uint16"); arr("core_ok", np.packbits(ok.ravel()), "uint8"); more = {"core": dict(n=list(ok.shape), lo=clo.round(5).tolist(), size=(chi - clo).round(5).tolist())}
    else: more = {}
    j = json.dumps(dict(**more, sets=I, lo=lo.round(5).tolist(), size=(hi - lo).round(5).tolist(), mid=np.round(mid, 4).tolist(), arrays=head, **({"tie": {k: np.round(v, 5).tolist() for k, v in tie.items()}} if tie else {})), separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); z = gzip.compress(len(j).to_bytes(4, "little") + j + b"".join(arrays), 9); open(path, "wb").write(z); print(who, sum(len(S) for S in sets), "locks", len(z), "bytes; from", lo.round(3), "to", hi.round(3)); return sets
def laid(o, G, R0, L, sd, H):
    """The plait's middle line: from the nape round over the collar to the front, then down the chest; everywhere outside what is worn there."""
    ey, cz = o.ey, o.hc[2]; P = [G]
    def side_on(th, y):  # (seen from outside at that way round and height: the first cloth or skin, and the plait's half thickness over it)
        d = np.array([np.sin(th), 0, np.cos(th)]); r = np.linspace(.20, .03, 180); q = np.array([0, y, cz - .01]) + d * r[:, None]; s, _ = o.far(q); i = int(np.argmax(s < R0 * .82)); return q[i]
    for a, y in H.get("round", [(-150, -.112), (-118, -.136), (-88, -.160), (-62, -.184), (-46, -.206)]): P.append(side_on(np.radians(a * (1 if sd < 0 else -1)), ey + y))
    x1, x2 = H.get("down", (.094, .098)); y0 = P[-1][1]
    for i in range(1, 9):
        y = y0 - .30 * i / 9; z = np.linspace(.28, .02, 200); q = np.stack([np.full(200, sd * np.interp(i, [1, 8], [x1, x2])), np.full(200, y), z], 1); s, _ = o.far(q); P.append(q[int(np.argmax(s < R0 * .86))])
    P = np.array(P); from scipy.interpolate import PchipInterpolator
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; C = np.stack([PchipInterpolator(t, P[:, a])(np.linspace(0, min(t[-1], L), 90)) for a in range(3)], 1)
    for _ in range(14): C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4; s, g = o.far(C); C[2:] += (g * np.maximum(0, R0 * .78 - s)[:, None])[2:]
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; return np.stack([np.interp(np.linspace(0, t[-1], 44), t, C[:, a]) for a in range(3)], 1)
def plaited(who, out, seed=5):
    """Hair drawn back to a plait over one shoulder (cast_hair.py, plait, lays it), as locks of single hairs."""
    H = HAIR[who]; work = os.environ.get("CAST_WORK", "/home/claude/work/cast"); wear = CH.worn(work, who); q = np.load(f"{HERE}/heads/{who}.npz"); S = CH.plait(who, dict(H, front_z=q["o"][2] / 1000, laid=lambda o, G, R0, L: laid(o, G, R0, L, H.get("over", 1), H)), wear, seed); o = Scalp(who, {}, wear, seed); rs = np.random.RandomState(seed); C = np.array([0, q["o"][1] / 1000 + .030, q["o"][2] / 1000 + float(q["zc"]) / 1000]); sets = []; w0, w1 = H.get("wide", (.0095, .0075))
    X = S[0]["X"]; back = []
    for x in X: d, g = o.far(x); far = float(np.median(d[3:-3])); back.append((x, nearly(g), d, [.0006 + .0008 * rs.rand(), .075 + .03 * rs.rand(), 6.28 * rs.rand(), rs.choice([-1, 1]), w0 * (.8 + .4 * rs.rand()), .01, .5, .0016, np.clip(.30 + far * 70, .3, 1), 0.]))
    sets.append(back); X, O = S[1]["X"], S[1]["out"]; sets.append([(x, g, np.full(len(x), .0255), [.0004, .09, 6.28 * rs.rand(), rs.choice([-1, 1]), w1 * (.85 + .3 * rs.rand()), 0, .5, .0012, .95, 1.]) for x, g in zip(X, O)])
    X = S[2]["X"]; tail = []
    for x in X: d, g = o.far(x); tail.append((x, nearly(g), d, [.0016 + .002 * rs.rand(), .06 + .03 * rs.rand(), 6.28 * rs.rand(), rs.choice([-1, 1]), .0065 * (.7 + .6 * rs.rand()), .01, .3, .002, .8, 0.]))
    sets.append(tail); return put(f"{out}/{who}-hair.bin", who, sets, C, S[0].get("tie"))
def make(who, out, dir_=None, seed=3):
    H = measured(who); work = os.environ.get("CAST_WORK", "/home/claude/work/cast"); wear = CH.worn(work, who); Z = np.load(f"{work}/{who}-wear.npz", allow_pickle=True) if wear else {"names": []}; high = max([float(Z[f"{n}_v"][:, 1].max()) for n in Z["names"] if n in ("collar", "band_collar")], default=-9); o = Scalp(who, {}, wear, seed); rs = np.random.RandomState(seed); k = o.k; q = np.load(f"{HERE}/heads/{who}.npz"); ey, ez = q["o"][1] / 1000, q["o"][2] / 1000; C = np.array([0, ey + .030, ez + float(q["zc"]) / 1000]); O = Outline(H); M = H.get("points", 27); S = SHEETS[H["sheet"]]; SW, SH = S["size"]; KINDS = [a for a in S if a != "size"]; AT = [q for a in KINDS for q in S[a]]; IDS = {a: [AT.index(q) for q in S[a]] for a in KINDS}
    dirs = lambda th, ph: np.stack([np.sin(th) * np.sin(ph), np.cos(ph), np.cos(th) * np.sin(ph)], -1)
    def inner(d, far=.22):
        """How far out the skin, or what is worn, is in direction `d`."""
        r = np.linspace(far, .02, 100); x = C + d[..., None, :] * r[:, None]; s, _ = o.far(x); i = np.argmax(s < .0008, -1); return np.where((s < .0008).any(-1), r[i], .05)
    def outer(th, ph):
        """How far out the hair's outline is in direction (th, ph)."""
        lo, hi = np.full(np.shape(th), .02), np.full(np.shape(th), .30)
        for _ in range(22): m = (lo + hi) / 2; y_ = C[1] - ey + m * np.cos(ph); f = np.where(y_ * 1000 > max(q_[0] for q_ in H["left"]), 1, m * np.sin(ph) - O.at(th, y_)); hi = np.where(f > 0, m, hi); lo = np.where(f > 0, lo, m)
        return lo
    cards = []; locks = []; curl = H.get("curl"); LP = 30
    part = H.get("part", .010)
    def way(th0, ph0, th1, end, lam, wob, lie=.13, dip=.30):
        """One lock's middle line: from its root (th0, ph0) over the head to `th1`, then down to `end` (m under the eyes); `lam`: 0 on the skin .. 1 on the outline."""
        P = []; a = np.linspace(ph0, np.pi / 2, 26); u = (a - ph0) / max(1e-3, np.pi / 2 - ph0); turn = H.get("turn", 1.25); th = th0 + (th1 - th0) * ss(0, 1, np.clip(u * turn, 0, 1)) ; d = dirs(th, a); ri, ro = inner(d), np.maximum(outer(th, a), .03); ro = np.maximum(ro, ri + .004); arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(d * ri[:, None], axis=0), axis=1))]; rise = (lie + (1 - lie) * ss(0, H.get("rise", .040), arc)) * (dip + (1 - dip) * ss(0, .014, arc)) if not curl else np.sin(np.pi / 2 * np.clip(arc / H.get("rise", .024), 0, 1)) ** .8; P.append(C + d * (ri + .0012 + (ro - ri - .0012) * lam * rise)[:, None]); r_end = (ro[-1] - ri[-1]) * lam * rise[-1]
        n = 40; y = np.linspace(C[1], ey - end, n)[1:]; t = np.linspace(0, 1, n)[1:]; th_ = th1 + wob[0] * np.sin(t * 2.6 + wob[1]) * t; Ro = O.at(th_, y - ey); x0 = np.stack([np.sin(th_), 0 * t, np.cos(th_)], 1); base = np.r_[[np.linalg.norm((P[0][-1] - C)[[0, 2]])], Ro]; neck = .060; Rl = neck + (Ro - neck) * (lam if lam > .5 else lam * .9 + .05); Rl = base[0] + (Rl - base[0]) * ss(0, .30, t) - (.016 * t if end < .05 else 0); near_ = (y > high - .050) & (y < high + .014); q_ = np.linspace(.140, .045, 60); pr = np.stack([x0[:, 0:1] * q_, np.broadcast_to(y[:, None], (len(y), 60)), C[2] + x0[:, 2:3] * q_], -1); s_, _ = o.far(pr); hit = s_ < .002; rc = np.where(hit.any(1), q_[hit.argmax(1)], 0) * near_; rc = np.convolve(np.pad(rc, 2, mode="edge"), np.ones(5) / 5, "valid"); Rl = np.maximum(Rl, np.where(rc > .03, rc + .006, 0)); X = np.stack([x0[:, 0] * Rl, y, C[2] + x0[:, 2] * Rl], 1); P.append(X);  # (hair hangs outside a collar, never into it)
        X = np.concatenate(P)
        L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; amp = H.get("swing", .006) * ss(.06, .16, L_) * (.6 + .8 * wob[3]); w_ = L_ / H.get("wave", .075) * 2 * np.pi * (.85 + .3 * wob[2]) + wob[1]; tn = nearly(np.gradient(X, axis=0)); rd = X - C; rd[:, 1] = 0; rd = nearly(rd); la_ = np.cross(tn, rd); X = X + la_ * (np.sin(w_) * amp)[:, None] + rd * (np.cos(w_) * amp * .8)[:, None]
        for _ in range(3):
            s, g = o.far(X); X = X + g * np.maximum(0, .004 + .010 * lam + (.004 * ss(.05, .15, L_) if curl else 0) - s)[:, None] * (np.arange(len(X)) > 3)[:, None]; X[1:-1] = (X[:-2] + 2 * X[1:-1] + X[2:]) / 4
        low = np.r_[False, X[1:, 1] > X[:-1, 1] - .0004] & (X[:, 1] < C[1]); i = int(np.argmax(low)) if low.any() else len(X); X = X[:max(i, 30)]
        for _ in range(60):  # (whatever turns too sharply is drawn straight)
            u = nearly(np.diff(X, axis=0)); bad = np.where((u[1:] * u[:-1]).sum(1) < .90)[0] + 1
            if not len(bad): break
            for j in bad: a, b = max(1, j - 2), min(len(X) - 1, j + 3); X[a:b] = (X[a - 1:b - 1] + X[a:b] + X[a + 1:b + 1]) / 3
        return X
    def root(x, y):
        """Where the hairline's place (x to their left, y over the eyes, mm: read off the front view) is on the head: degrees round, degrees from the crown."""
        z = np.linspace(.16, -.05, 420); s, _ = o.far(np.stack([np.full(420, x / 1000), np.full(420, ey + y / 1000), z], 1)); p = np.array([x / 1000, ey + y / 1000, z[int(np.argmax(s < .0010))]]) - C; return abs(float(np.degrees(np.arctan2(p[0], p[2])))) * np.sign(p[0]), float(np.degrees(np.arccos(p[1] / np.linalg.norm(p))))
    ang = rs.rand(5) * 6.2832; alike = lambda th, lam: (2.2 * np.sin(2.1 * th + ang[0]) + 1.7 * np.sin(4.7 * th + ang[1]) + 2.4 * lam + H.get("own_way", .55) * rs.randn(), np.sign(np.sin(5.1 * th + ang[2] + 2.2 * lam)) * (1 if rs.rand() < .75 else -1))  # (locks that hang side by side wave alike)
    def temple(sd, th0, ph0, th1, end, lam, lift=0.):
        """A lock from the hairline at the temple back over the ear's upper edge: root (degrees round, degrees from the crown), then where it hangs behind the ear."""
        a = np.linspace(0, 1, 26); th = np.radians(sd * (th0 + (th1 - th0) * a ** .92)); ph = np.radians(ph0 + (88 - ph0) * a ** 1.25 - lift * np.sin(np.pi * np.clip(a / .5, 0, 1))); d = dirs(th, ph); ri, ro = inner(d), np.maximum(outer(th, ph), .03); ro = np.maximum(ro, ri + .004); h = lam * (.25 + .75 * ss(0, .5, a)); q = C + d * (ri + .0014 + (ro - ri - .0014) * h)[:, None]; n = 30; t = np.linspace(0, 1, n)[1:]; y = q[-1, 1] + (ey - end - q[-1, 1]) * t; Ro = O.at(np.full(n - 1, np.radians(sd * th1)), y - ey); r0 = np.linalg.norm((q[-1] - C)[[0, 2]]); Rl = r0 + ((.060 + (Ro - .060) * max(lam, .35)) - r0) * ss(0, .5, t); X = np.concatenate([q, np.stack([np.sin(np.radians(sd * th1)) * Rl, y, C[2] + np.cos(np.radians(th1)) * Rl], 1)])
        i_ = np.where((X[:, 1] > high - .055) & (X[:, 1] < high + .014))[0]
        if len(i_):  # (outside a collar, never into it)
            q_ = np.linspace(.140, .045, 60); u_ = X[i_] - C; u_[:, 1] = 0; u_ = nearly(u_); s_, _ = o.far(np.stack([u_[:, 0:1] * q_, np.broadcast_to(X[i_, 1:2], (len(i_), 60)), C[2] + u_[:, 2:3] * q_], -1)); hit = s_ < .002; rc = np.where(hit.any(1), q_[hit.argmax(1)], 0); rc = np.where(rc > .03, rc + .007, 0); r_ = np.linalg.norm((X[i_] - C)[:, [0, 2]], axis=1); add_ = np.maximum(0, rc - r_); full = np.zeros(len(X)); full[i_] = add_; full = np.convolve(np.pad(full, 4, mode="edge"), np.ones(9) / 9, "valid") * 1.15; full[i_] = np.maximum(full[i_], add_); w_ = X - C; w_[:, 1] = 0; X = X + nearly(w_) * full[:, None]
        near_ear = .0045 * (np.abs(X[:, 0]) > .056) * (np.abs(X[:, 1] - ey + .02) < .05)
        for _ in range(4): s, g = o.far(X); X = X + g * np.maximum(0, .0035 + .006 * lam + near_ear - s)[:, None] * (np.arange(len(X)) > 2)[:, None]; X[1:-1] = (X[:-2] + 2 * X[1:-1] + X[2:]) / 4
        return X
    def later(X, l):
        """A lock begins this far behind the hairline: the short hairs at the line itself are in the skin's picture, and no frayed root lies on the forehead."""
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; i = int(np.argmax(L > l * (.7 + .8 * rs.rand()))); return X[i:]
    def add(X, lock, scale, psi, ao, flip, face=0., near=0.):
        """A band along `X` that wears lock `lock`: `scale`: mm of hair to a dot of the sheet's height, `psi`: how far it is turned round its own line where it hangs."""
        if curl:  # (no pictures: the lock's own line, how far skin and clothes are from it and where they are, and how it curls; cards.ts makes some fifty hairs of it)
            i = np.where(X[:, 1] < ey - H.get("lowest", .3))[0]; X = X[:max(8, i[0])] if len(i) else X; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; s = np.linspace(0, L[-1], LP); c = np.stack([np.interp(s, L, X[:, a]) for a in range(3)], 1); d, g = o.far(c); g = nearly(g); r, dr = curl["r"]; w, dw = curl["wave"]; W, dW = curl["wide"]; size = scale
            locks.append((c, np.clip(d, 0, .0255), g, [max(.0005, (r + dr * rs.randn()) * size ** .5) / 1000, max(.018, (w + dw * rs.randn()) * size ** .5 / 1000), *alike(np.arctan2(X[-1, 0], X[-1, 2] - C[2]), ao), max(2.5, (W + dW * rs.randn()) * size) / 1000, curl.get("start", .04) * (.6 + .8 * rs.rand()), curl.get("flat", .2), curl.get("thick", .003) * (.7 + .6 * rs.rand()), float(ao), near])); return
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; x0, x1, tip = AT[lock]; long = tip * scale / 1000; wide = (x1 - x0) * scale / 1000; all_ = L[-1]; s = np.linspace(0, all_, M); c = np.stack([np.interp(s, L, X[:, a]) for a in range(3)], 1); t = nearly(np.gradient(c, axis=0)); rad = c - C; rad[:, 1] = np.where(c[:, 1] > C[1], rad[:, 1], 0); g = nearly(rad); g = nearly(g - t * (g * t).sum(1, keepdims=True)); lat = np.cross(t, g); hang = ss(C[1] + .055, C[1] - .09, c[:, 1]); w = wide / 2 * (H.get("root", .62) + (1 - H.get("root", .62)) * ss(0, .07, s)); a = (psi - np.sign(c[:, 0]) * face * np.abs(np.sin(np.arctan2(c[:, 0], c[:, 2] - C[2]))) ** .7) * hang; side = lat * np.cos(a)[:, None] + g * np.sin(a)[:, None]; n = np.cross(side, t); n = n * np.where((n * g).sum(1, keepdims=True) < -.2, -1, 1); c = c - g * (np.maximum(0, np.abs(np.sin(a)) * w - .006) * H.get("inward", .5) * ss(high + .01, high + .05, c[:, 1]))[:, None]
        for _ in range(3):  # (neither edge of it goes into a collar, a shoulder or the neck)
            d_ = np.min([o.far(c + side * (w * e)[:, None])[0] for e in (-1, -.5, .5, 1)], 0); p_ = np.maximum(0, .0035 - d_) * hang; p_ = np.minimum(np.convolve(np.pad(p_, 3, mode="edge"), [.08, .15, .17, .2, .17, .15, .08], "valid") * 1.3, .016); c = c + g * p_[:, None]
        cards.append(dict(c=c, h=side * w[:, None], n=nearly(n * .55 + g), ao=np.clip(ao, .08, 1) * np.ones(M), lock=lock, flip=int(flip), v=tip / SH * (1 - (lambda x, A: x if A <= 1 else x - (A - 1) / A ** 2 * x * x)((all_ - s) / long, all_ / long))))  # (its lower end as large as it is, stretched towards the root)
    # ---- which locks: `rows` from the outside in: how many, how far out, from how high on the head, how large the pictures are
    ends = lambda th: table(H["ends"], np.degrees(th)) / 1000; stop = H.get("crown_end", -10) / 1000
    for row in H["rows"]:
        n, lam, up, kind, scale, psi = row[:6]; ths = []; only = row[6] if len(row) > 6 else None; till = row[7] if len(row) > 7 else None; hang = H["hang"] if only is None else (only if isinstance(only[0], tuple) else (only, (0, 0)))
        for sd, (a, b) in ((1, hang[0]), (-1, hang[1])):
            if b <= a: continue
            a = a + (H.get("under", 24) if lam < .6 and only is None else 0)  # (what lies deep begins further back)
            m = max(1, round(n * (b - a) / sum(q[1] - q[0] for q in hang))); ths += [(sd, np.radians(a + (b - a) * (i + .5 + .55 * (rs.rand() - .5)) / m), (i + .5) / m) for i in range(m)]
        for sd, th, qq in ths:
            f = qq ** .85; z = np.interp(f, [0, 1], H.get("line", (.092, -.030))); x = part * (1 - .6 * f) + sd * (.0015 + .002 * rs.rand() if curl else .004); d0 = np.array([x, 0, z]); hgt = .11 if z > .05 else .13; top = np.array([d0[0], np.interp(f, [0, .12, .3, 1], [.056, .082, .110, .130]) if curl else hgt if f > .12 else .078, d0[2]]); d0 = nearly(top); d1 = dirs(np.array(sd * th), np.array(np.radians(80.))); d = nearly(d0 * up + d1 * (1 - up)); th0, ph0 = float(np.arctan2(d[0], d[2])), float(np.arccos(d[1])); th1 = sd * th
            if th1 - th0 > np.pi: th0 += 2 * np.pi
            if th1 - th0 < -np.pi: th0 -= 2 * np.pi
            lie = H.get("lie", .86) * min(1, up) * (.55 if qq < .06 else 1); la = np.clip(lam + .10 * rs.randn(), .12, 1.06); e = ends(np.array(th1)) * (1 + .11 * rs.randn()) - .012 * (lam < .7); e = min(e, till / 1000 + .035 * (rs.rand() - .5)) if till is not None else stop + .03 * rs.rand() if kind == "crown" else e; X = way(th0, min(ph0, 1.35), th1, e, la, (.16 * rs.randn(), 6.3 * rs.rand(), rs.rand(), rs.rand()), lie, .30 + .70 * ss(.12, .40, f)); lock = 0 if curl else IDS[kind][rs.randint(len(IDS[kind]))]; add(X, lock, scale * (1 + .10 * rs.randn()), np.radians(psi) * rs.choice([-1, 1]) * (.35 + .65 * rs.rand()) if psi else 0., (.30 + .70 * la ** 1.6) * (.72 if kind == "crown" else 1), rs.rand() < .5, np.radians(H.get("face", 48) if not H.get("faces") else H["faces"][rs.randint(len(H["faces"]))]), 2. * (up > .9))
    for sd, a0, p0, a1, e, lam, kind, scale in H.get("temple", []): e = min(e, ends(np.radians(sd * a1)) * 1000 + 4); X = later(temple(sd, a0 + 3 * rs.randn(), p0 + 2 * rs.randn(), a1 + 4 * rs.randn(), e / 1000 * (1 + .08 * rs.randn()), lam), .006); add(X, 0 if curl else IDS["wide" if kind not in IDS else kind][rs.randint(len(IDS["wide" if kind not in IDS else kind]))], scale if curl or "dot" not in H else scale * H["dot"], 0., .62 + .3 * lam, rs.rand() < .5, 0.)
    full_ = {tuple(q[:3]) for q in H.get("behind_edge", [])}
    for sd, x, y, a1, e, lam, scale in H.get("edge", []) + H.get("behind_edge", []):  # (rooted at the hairline itself: up and back a little, then over to where they hang)
        e = min(e, ends(np.radians(sd * a1)) * 1000 + 4); a0, p0 = root(x + 1.5 * rs.randn(), y); X = temple(sd, sd * a0, p0, a1 + 4 * rs.randn(), e / 1000 * (1 + .08 * rs.randn()), lam, 6 + 4 * rs.rand()); X = later(X, H.get("from_edge", .009)); add(X, 0 if curl else IDS["wide"][rs.randint(len(IDS["wide"]))], scale if curl else scale * H["dot"], 0., .5 + .45 * lam, not curl and rs.rand() < .5, 0. if curl else np.radians(H["faces"][rs.randint(len(H["faces"]))]), 2. * ((sd, x, y) in full_))
    def core(nth=60, up=13, step=.009):
        """What is under the outer locks, as one closed surface (so that no wall shines through the hair): round the head from the crown to where the hair hangs, some millimetres inside the locks."""
        S = np.concatenate([np.c_[np.interp(np.linspace(0, 1, 120), np.linspace(0, 1, len(q[0])), q[0][:, 0]), np.interp(np.linspace(0, 1, 120), np.linspace(0, 1, len(q[0])), q[0][:, 1]), np.interp(np.linspace(0, 1, 120), np.linspace(0, 1, len(q[0])), q[0][:, 2]), np.full(120, i)] for i, q in enumerate(locks if curl else [(q["c"], None, None, [0] * 8 + [float(np.mean(q["ao"]))]) for q in cards]) if q[3][8] > .45]); d = S[:, :3] - C; top = d[:, 1] > 0; r = np.where(top, np.linalg.norm(d, axis=1), np.hypot(d[:, 0], d[:, 2])); th = np.arctan2(d[:, 0], d[:, 2]); v = np.where(top, np.pi / 2 - np.arccos(np.clip(d[:, 1] / np.maximum(r, 1e-6), -1, 1)), 0) * .1 + np.where(top, 0, d[:, 1]); wide = np.where(top, np.sin(np.arccos(np.clip(d[:, 1] / np.maximum(r, 1e-6), -1, 1))), 1.); low = v.min()
        V = np.r_[np.linspace(np.pi / 2, 0, up)[:-1] * .1, np.arange(0, low, -step)]; X = np.zeros((nth, len(V), 3)); ok = np.zeros((nth, len(V)), bool); R = np.zeros((nth, len(V))); Sk = np.full((nth, len(V)), np.nan)
        for i in range(nth):
            t = -np.pi + 2 * np.pi * i / nth; dt = np.abs((th - t + np.pi) % (2 * np.pi) - np.pi)
            for j, y in enumerate(V):
                w = max(.12, np.cos(max(0, y) / .1)); m = (np.abs(v - y) < .009) & (dt * w < .17); n = len(np.unique(S[m, 3])) if m.any() else 0; ph = np.pi / 2 - max(0, y) / .1; dd = np.array([np.sin(t) * np.sin(ph), np.cos(ph), np.cos(t) * np.sin(ph)]); skin = float(inner(dd[None])[0]) if y > 0 else 0.; Sk[i, j] = skin if skin else np.nan
                if n >= 3: R[i, j] = max(np.percentile(r[m], 62) - .0045, skin + .0015); ok[i, j] = True
                else: R[i, j] = skin + .0008 if skin else .05
                X[i, j] = C + dd * R[i, j] if y > 0 else C + np.array([np.sin(t) * R[i, j], y, np.cos(t) * R[i, j]])
        for i in range(nth): j = np.where(ok[i] & (V < 0))[0]; ok[i, j[-5:]] = False  # (it ends before the locks do)
        for _ in range(3):  # (even, and tucked in at its rims)
            A = np.where(ok, R, np.nan); N = np.stack([np.roll(A, 1, 0), np.roll(A, -1, 0), np.c_[A[:, :1], A[:, :-1]], np.c_[A[:, 1:], A[:, -1:]], A, A]); R = np.where(ok, np.nanmean(N, 0), R)
        rim = np.zeros_like(ok); g = np.pad(ok, ((1, 1), (0, 0)), mode="wrap"); g = np.c_[g[:, :1], g, np.zeros((len(g), 1), bool)]; rim = ok & ~(g[:-2, 1:-1] & g[2:, 1:-1] & g[1:-1, :-2] & g[1:-1, 2:]); R = np.where(rim, R - .004, R); g2 = np.pad(rim, ((1, 1), (0, 0)), mode="wrap"); g2 = np.c_[g2[:, :1], g2, np.zeros((len(g2), 1), bool)]; next_ = ok & ~rim & (g2[:-2, 1:-1] | g2[2:, 1:-1] | g2[1:-1, :-2] | g2[1:-1, 2:]); on_ = np.isfinite(Sk) & (V > 0)[None]; R = np.where(rim & on_, np.nan_to_num(Sk) - .004, np.where(next_ & on_, np.nan_to_num(Sk) + .30 * (R - np.nan_to_num(Sk)), R))  # (at the hairline it goes into the scalp)
        for i in range(nth):
            t = -np.pi + 2 * np.pi * i / nth
            for j, y in enumerate(V): ph = np.pi / 2 - max(0, y) / .1; X[i, j] = C + np.array([np.sin(t) * np.sin(ph), np.cos(ph), np.cos(t) * np.sin(ph)]) * R[i, j] if y > 0 else C + np.array([np.sin(t) * R[i, j], y, np.cos(t) * R[i, j]])
        return X, ok
    if H.get("views"): return dict(locks=[np.asarray(q[0]) for q in locks] if curl else [np.asarray(q["c"]) for q in cards], wide=None if curl else [np.asarray(q["h"]) for q in cards], core=core(), mid=C, far=o.far, eyes=(ey, ez))  # (hair_relief.py lays the pictures over them)
    if curl: return put(f"{out}/{who}-hair.bin", who, [[(q[0], q[2], q[1], q[3]) for q in locks]], C, core=core() if H.get("core", 1) else None)
    n = len(cards); c = np.array([q["c"] for q in cards]); h = np.array([q["h"] for q in cards]); nn = np.array([q["n"] for q in cards]); lo, hi = c.min((0, 1)), c.max((0, 1)); cq = np.round((c - lo) / (hi - lo) * 65535).astype(np.uint16); hs = np.abs(h).max() / 127; it = [("c", cq.transpose(2, 0, 1), "uint16"), ("h", np.round(h / hs).transpose(2, 0, 1), "int8"), ("n", np.round(nn * 127).transpose(2, 0, 1), "int8"), ("ao", np.round(np.array([q["ao"] for q in cards]) * 255), "uint8"), ("lock", [q["lock"] * 2 + q["flip"] for q in cards], "uint8"), ("v", np.round(np.array([q["v"] for q in cards]) * 65535), "uint16")]; more = {}
    if H.get("core") and H.get("dot"): X, ok = core(); clo, chi = X.reshape(-1, 3).min(0), X.reshape(-1, 3).max(0); it += [("core", np.round((X - clo) / (chi - clo) * 65535).reshape(-1, 3).T, "uint16"), ("core_ok", np.packbits(ok.ravel()), "uint8")]; more = {"core": dict(n=list(ok.shape), lo=clo.round(5).tolist(), size=(chi - clo).round(5).tolist())}
    arrays, head = [], {}
    for name, a, t in it: a = np.asarray(a).astype(t); off = sum(len(b) for b in arrays); raw = a.tobytes(); raw += b"\0" * (-len(raw) % 4); arrays.append(raw); head[name] = [off, int(a.size), t]
    j = json.dumps(dict(**more, mid=np.round(C, 4).tolist(), cards=n, points=M, sheet=H["sheet"], at=[[round(a / SW, 5), round(b / SW, 5), round(c / SH, 5)] for a, b, c in AT], lo=lo.round(5).tolist(), size=(hi - lo).round(5).tolist(), half=float(hs), arrays=head), separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); z = gzip.compress(len(j).to_bytes(4, "little") + j + b"".join(arrays), 9); open(f"{out}/{who}-hair.bin", "wb").write(z); print(who, n, "locks", len(z), "bytes; from", lo.round(3), "to", hi.round(3)); return cards
if __name__ == "__main__": plaited(sys.argv[1], sys.argv[2]) if HAIR[sys.argv[1]].get("kind") == "plait" else make(sys.argv[1], sys.argv[2], *(sys.argv[3:4]))
