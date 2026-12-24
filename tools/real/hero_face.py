"""The finer shape of the two main characters' faces, on top of human.py's shapes: eyelids of a real person's size that lie on the
eyeball, lips with a drawn edge, and small pushes here and there. Used by hero_body.py; all lengths in millimetres."""
import sys, os, json, gzip, numpy as np
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
from human import D
LAY = lambda n: [int(k) for k in json.load(gzip.open(D + f"uv_layers/{n}.json.gz"))]
N_ = 13380; FACE = dict(
    # the opening of the eye, from the eyeball's middle: inner and outer corner (x outwards, y), the highest and the lowest point of the
    # lids and where they are (0 inner to 1 outer corner), how full the curves are; `ball`: the eyeball moved (out, up, ahead) and its radius
    man=dict(inner=(-16.0, -3.4), outer=(15.4, -1.5), top=(3.7, .47, .64), low=(-5.2, .60, .74), ball=(1.7, 0, -1.7), r=13.4, crease=(3.3, 1.15), left=dict(top=(3.4, .47, .64), crease=(3.7, 1.15)),
             lips=dict(half=27.2, corner=2.0, upper=[(0, 5.0), (6.2, 6.4), (11, 5.4), (17, 3.1), (23, 1.2)], lower=[(0, -10.2), (7, -9.9), (13.5, -8.2), (19.5, -5.2), (24.5, -1.9)], line=[(0, -.5), (5, .05), (12, .15), (20, .7)], full=(.3, .7))),
    woman=dict(inner=(-15.6, -3.7), outer=(15.4, -1.0), top=(4.05, .46, .60), low=(-5.15, .62, .76), ball=(1.3, 0, -.6), r=13.4, crease=(4.7, .95), right=dict(top=(3.75, .46, .60), crease=(5.1, .95)),
             lips=dict(half=25.6, corner=2.4, upper=[(0, 6.7), (6.2, 8.1), (11, 6.9), (16.5, 4.4), (22, 1.7)], lower=[(0, -10.8), (7, -10.5), (13.5, -8.7), (19, -5.6), (24, -1.9)], line=[(0, -.6), (5, .1), (12, .2), (19, .7)], full=(.7, 1.0))))
def face(who):
    """FACE with what tools/real/face/hero.py has read off the pictures (face/<who>.json): lids, eyeballs, lips."""
    f = __file__.rsplit("/", 1)[0] + f"/face/{who}.json"; return {**FACE[who], **(json.load(open(f)) if os.path.exists(f) else {})}
def neighbours(top=N_):
    nb = [set() for _ in range(top)]
    for q in BASE_F:
        if max(q) >= top: continue
        for i in range(len(q)): a, b = q[i], q[(i + 1) % len(q)]; nb[a].add(b); nb[b].add(a)
    return nb
NB = neighbours()
def rims(faces):
    """The closed lines round a set of faces."""
    c = {}
    for k in faces:
        q = BASE_F[k]
        for i in range(len(q)): e = tuple(sorted((q[i], q[(i + 1) % len(q)]))); c[e] = c.get(e, 0) + 1
    nb = {}
    for (a, b), n in c.items():
        if n == 1: nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
    out, seen = [], set()
    for s in nb:
        if s in seen: continue
        st, L = [s], []
        while st:
            v = st.pop()
            if v in seen: continue
            seen.add(v); L.append(v); st += nb[v]
        out.append(L)
    return out
def rings(start, inside, n):
    """Line after line of points, from a closed line inwards over the points `inside`."""
    out, seen = [list(start)], set(start)
    for _ in range(n): nx = sorted({j for i in out[-1] for j in NB[i] if j in inside} - seen); seen |= set(nx); out.append(nx)
    return out
def settle(P, fixed, area, soft=0):
    """Moves the points of `area` with those of `fixed` (point -> move) as a thin sheet would: smooth everywhere, still at the edge."""
    ids = sorted(area); at = {v: k for k, v in enumerate(ids)}; n = len(ids); L = np.zeros((n, n)); edge = [v for v in ids if any(j not in at for j in NB[v]) and v not in fixed]
    for v in ids:
        q = [j for j in NB[v] if j in at]; w = np.array([1 / (np.linalg.norm(P[v] - P[j]) + .05) for j in q]); w /= w.sum()
        for j, x in zip(q, w): L[at[v], at[j]] = -x
        L[at[v], at[v]] = 1
    A = L.T @ L + soft * L; hold = dict(fixed); hold.update({v: np.zeros(3) for v in edge}); ring2 = {j for v in edge for j in NB[v] if j in at and j not in fixed}; hold.update({v: np.zeros(3) for v in ring2}); k = np.array([at[v] for v in hold]); u = np.setdiff1d(np.arange(n), k); D_ = np.zeros((n, 3)); D_[k] = np.array(list(hold.values())); D_[u] = np.linalg.solve(A[np.ix_(u, u)], -A[np.ix_(u, k)] @ D_[k]); return ids, D_
def bow(t, peak, full):
    """0 at both ends, 1 at `peak`; `full` below 1 is rounder."""
    x = np.clip(t, 0, 1); x = np.where(x < peak, x / peak, (1 - x) / (1 - peak)); return np.clip(np.sin(x * np.pi / 2), 0, 1) ** (2 * full)
class Eye:
    """One side's eyelids: `s` 1 left, -1 right."""
    def __init__(o, P, s, F, c0):
        o.P0 = P  # (which point belongs to the upper and which to the lower lid is told by this body, before its last moves)
        LID = LAY("eyelids_solid"); L = [x for x in rims(LID) if P[x, 0].mean() * s > 0]; L.sort(key=lambda x: np.ptp(P[x, 0])); o.s, o.F = s, F; o.c0 = c0; o.c = c0 + np.array([s * F["ball"][0], F["ball"][1], F["ball"][2]]); on = {i for k in LID for i in BASE_F[k]}; o.R = rings(L[0], on, 9); o.In = rings(L[0], set(range(N_)) - on, 5)[1:]
        e = o.loc(P[o.R[0]]); o.x0, o.x1 = e[:, 0].min(), e[:, 0].max(); a = o.R[0][int(e[:, 0].argmin())], o.R[0][int(e[:, 0].argmax())]; o.base = lambda x: np.interp(x, [o.x0, o.x1], [e[e[:, 0].argmin(), 1], e[e[:, 0].argmax(), 1]])
    def loc(o, p): q = p - o.c0; return np.stack([q[:, 0] * o.s, q[:, 1], q[:, 2]], 1)
    def lids(o, t, shut=0.0):
        F = o.F; b = F["inner"][1] + (F["outer"][1] - F["inner"][1]) * t; mid = F["inner"][1] * .5 + F["outer"][1] * .5; up = b + (F["top"][0] - mid) * bow(t, F["top"][1], F["top"][2]); lo = b + (F["low"][0] - mid) * bow(t, F["low"][1], F["low"][2]); line = lo + (up - lo) * .12; return up + (line - up) * shut, lo + (line - lo) * shut
    def place(o, P, shut=0.0):
        """Where the lids' first lines of points belong."""
        F, out = o.F, {}; r = F["r"]
        for k, ring in enumerate(o.R[:4]):
            e = o.loc(o.P0[ring]); t = np.clip((e[:, 0] - o.x0) / (o.x1 - o.x0), 0, 1); up = e[:, 1] > o.base(np.clip(e[:, 0], o.x0, o.x1)); yu, yl = o.lids(t, shut); x = F["inner"][0] + (F["outer"][0] - F["inner"][0]) * t; far = [0, .55, 1.15, 1.75][k]; w = np.minimum(1, 4 * t * (1 - t) * 1.6)
            # (each line lies a little further out, and a little further from the opening)
            y = np.where(up, yu + far * .42 * w, yl - far * .42 * w); x = x + np.where(t < .06, -far * .5, np.where(t > .94, far * .5, 0)); d2 = (r + .35 + far) ** 2 - x ** 2 - y ** 2; corner = np.interp(t, [0, .12, .88, 1], [6.4, 0, 0, 3.0]) + far * .75; z = np.maximum(np.sqrt(np.maximum(d2, 0)), corner)
            for v, a, b, c in zip(ring, x, y, z): out[v] = np.array([o.c[0] + o.s * a, o.c[1] + b, o.c[2] + c]) - P[v]
        for k, ring in enumerate(o.In[:3]):  # (the inner side of the lids: behind them, round the ball)
            e = o.loc(o.P0[ring]); t = np.clip((e[:, 0] - o.x0) / (o.x1 - o.x0), 0, 1); up = e[:, 1] > o.base(np.clip(e[:, 0], o.x0, o.x1)); yu, yl = o.lids(t, shut); x = F["inner"][0] + (F["outer"][0] - F["inner"][0]) * t; y = np.where(up, yu + 1.2 * (k + 1), yl - 1.2 * (k + 1)); rr = r + .5 + .25 * k; z = np.sqrt(np.maximum(rr ** 2 - x ** 2 - y ** 2, 1.0))
            for v, a, b, c in zip(ring, x, y, z): out[v] = np.array([o.c[0] + o.s * a, o.c[1] + b, o.c[2] + c]) - P[v]
        return out
    def area(o, P): a, up, low = o.F.get("area", (33, 33, 33)); q = P[:N_] - o.c; on = np.linalg.norm(q * np.stack([np.full(N_, 33 / a), np.where(q[:, 1] > 0, 33 / up, 33 / low), np.full(N_, .8)], 1), axis=1) < 33; return set(np.where(on & (P[:N_, 0] * o.s > 1.5))[0].tolist())
def curve(T, half, corner, x):
    a = np.abs(x); X = [p for p, _ in T] + [half]; Y = [q for _, q in T] + [corner]; from scipy.interpolate import PchipInterpolator; return PchipInterpolator(X, Y)(np.clip(a, 0, half))
def mouth_lines():
    """The closed lines of points round the mouth: 0 out on the skin, 3 the lips' edge, 8 where they meet, then inside."""
    LIP = LAY("lips_solid"); on = {i for k in LIP for i in BASE_F[k]}; R = rims(LIP); front = max(R, key=lambda x: BASE_V[x, 2].mean()); return rings(front, on, 11)
def charm(who):
    """What is meant to be a little other than in the pictures (face/<who>-points.json, "charm"; mm): nothing of it while the heads are being fitted (HERO_PLAIN=1), or the fit would take it back."""
    f = __file__.rsplit("/", 1)[0] + f"/face/{who}-points.json"; return {} if os.environ.get("HERO_PLAIN") or not os.path.exists(f) else json.load(open(f)).get("charm", {})
def across():
    """The lines that run across the lips: 38 of them, each from the edge on the skin inwards (rings 3 to 9); 0 and 16 are the corners, 1 to 15 the lower lip, 17 to 37 the upper one."""
    R = mouth_lines(); S = [set(r) for r in R]; q = [max(R[3], key=lambda v: BASE_V[v, 0])]; q.append(min((j for j in NB[q[0]] if j in S[3]), key=lambda j: BASE_V[j, 1]))
    while True:
        n = [j for j in NB[q[-1]] if j in S[3] and j not in q]
        if not n: break
        q.append(n[0])
    out = [[v] for v in q]
    for c in out:
        for k in range(4, 10): c.append(next(j for j in NB[c[-1]] if j in S[k]))
    return R, np.array(out)
def sheet(P, D, held, area):
    """The points of `area` as a thin sheet that keeps the bends of P: held at `held` (point -> its move), at its rim (two rows) moved along with D."""
    ids = sorted(area); at = {v: k for k, v in enumerate(ids)}; n = len(ids); L = np.zeros((n, n)); edge = [v for v in ids if any(j not in at for j in NB[v]) and v not in held]
    for v in ids:
        q = [j for j in NB[v] if j in at]; w = np.array([1 / (np.linalg.norm(P[v] - P[j]) + .05) for j in q]); w /= w.sum()
        for j, x in zip(q, w): L[at[v], at[j]] = -x
        L[at[v], at[v]] = 1
    hold = {**held, **{v: D[v] for v in edge}, **{v: D[v] for v in {j for v in edge for j in NB[v] if j in at and j not in held}}}; A = L.T @ L; k = np.array([at[v] for v in hold]); u = np.setdiff1d(np.arange(n), k); M = np.zeros((n, 3)); M[k] = np.array(list(hold.values())); M[u] = np.linalg.solve(A[np.ix_(u, u)], -A[np.ix_(u, k)] @ M[k]); return ids, M
def smooth(P, B, area, near, passes=24, both=.4):
    """`area` (points) as a thin sheet with the bends of the clean head `B`, going along with the skin round it; that skin's moves P - B are evened out first, over the points beside each other and between the
    two sides (`near`: how much, for every point): single points were pulled there. Returns the new P."""
    D = P[:N_] - B[:N_]; rim_ = {v for v in area if any(j not in area for j in NB[v])}; rim_ |= {j for v in rim_ for j in NB[v] if j in area}; inner = area - rim_; D = D + (D[MIR] * [-1, 1, 1] - D) * (both * near)[:, None]; ids = [int(v) for v in np.where(near > 0)[0] if int(v) not in inner and any(j not in inner for j in NB[v])]
    for _ in range(passes): m = {v: np.mean([D[j] for j in NB[v] if j not in inner], 0) for v in ids}; [D.__setitem__(v, D[v] + (x - D[v]) * .5 * near[v]) for v, x in m.items()]
    Q = P.copy(); Q[ids] = B[ids] + D[ids]; ids, M = sheet(B, D, {}, area); Q[ids] = B[ids] + M; return Q
OPPOSITE = {1: ((4, 35), (5, 34), (6, 32), (7, 30)), -1: ((12, 19), (11, 20), (10, 22), (9, 24))}  # (lines of the lower and of the upper lip that meet)
def lips(P, F, B):
    """Draws the mouth. Its natural shape is that of `B`, the head before its points were moved one by one towards the pictures (that suits the skin further out, but it tears the fine net of the lips); it is
    stretched so that the corners, the lips' edges and the line between them lie where the pictures have them (F["lips"], each side by itself: dict(l=, r=), or both alike; "ahead": all of it further out), and the
    skin round it goes along as a thin sheet would. Moves of all points (mm)."""
    R, C = across(); K = C.shape[1]; o, st = B[C[[8, 27], 5]].mean(0), P[C[[8, 27], 5]].mean(0); X, Y, Z = (B[C][:, :, k] - o[k] for k in range(3)); T = np.zeros(C.shape + (3,)); ch = F.get("charm", {}); up_, wide_, full_, tall_ = ch.get("corner", 0), ch.get("wide", 0), ch.get("full", [0, 0]), ch.get("tall", [1, 1]); ss = np.linspace(0, 1, 200); ahead = F["lips"].get("ahead", 0)
    for s, cor, low, up in ((1, 0, range(1, 9), range(27, 38)), (-1, 16, range(8, 16), range(17, 28))):
        L = F["lips"]; L = L["l" if s > 0 else "r"] if "l" in L else L; half = L["half"] + wide_; k = half / L["half"]; ln, u_, d_ = (curve([[a * k, b + up_ * (a / L["half"]) ** 2] for a, b in L[n]], half, L["corner"] + up_, ss * half) for n in ("line", "upper", "lower")); u_, d_ = ln + (u_ - ln) * tall_[0], ln + (d_ - ln) * tall_[1]
        hB = X[cor, 0] * s; m = lambda c: np.abs(X[c]) / hB; xs = np.r_[0, [(abs(X[a, 5]) + abs(X[b, 5])) / 2 for a, b in OPPOSITE[s]], abs(X[cor, 5])] / hB; ys = np.r_[0, [(Y[a, 5] + Y[b, 5]) / 2 for a, b in OPPOSITE[s]], Y[cor, 5]]; i = np.argsort(xs); from scipy.interpolate import PchipInterpolator; line = PchipInterpolator(xs[i], ys[i], extrapolate=True)  # (0 in the middle, 1 at the corner; `line`: where the clean mouth's lips meet)
        for cs, edge, n in ((list(up), u_, 0), (list(low), d_, 1)):
            q = m(cs)[:, 0]; far = Y[cs, 0] - line(np.minimum(q, .98)); ok = (np.abs(far) > .5) & (q < .93); g = np.polyval(np.polyfit(q[ok] ** 2, (np.interp(q, ss, edge - ln)[ok] / far[ok]), 1 + n), np.minimum(q, .93) ** 2)  # (how much less high a lip is than the clean one, evenly along it)
            for c, h in zip(cs, g): a = np.minimum(m(c), 1.02); b = np.clip(1 - m(c) ** 2, 0, 1); T[c, :, 0] = X[c] * half / hB; T[c, :, 1] = np.interp(a, ss, ln) + (Y[c] - line(np.minimum(a, xs.max()))) * h; T[c, :, 2] = Z[c] + ahead * b + full_[n] * np.sin(np.pi * np.clip(np.arange(K) / 5. * .9 + .02, 0, 1)) * b
        T[cor, :, 0] = X[cor] * half / hB; T[cor, :, 1] = np.interp(1, ss, ln) + (Y[cor] - Y[cor, 0]) * .8; T[cor, :, 2] = Z[cor]
    T[[8, 27], :, 0] = 0; q = np.clip((np.abs(T[:, 0, 0]) / np.abs(T[[0, 16], 0, 0]).mean() - .40) / .40, 0, 1); q = q * q * (3 - 2 * q); T[17:, :, 1] -= (.60 * q)[17:, None] * [0, 0, .1, .4, .8, 1, 1.]; T[1:16, :, 1] += (.25 * q)[1:16, None] * [0, 0, 0, 0, .3, 1, 1.]; T[1:16, :, 2] -= (.7 * q)[1:16, None] * [0, 0, 0, 0, .4, 1, 1.]  # (closed to the corners, the upper lip over the lower one)
    # (without small steps across the lips, and closed all along: the upper lip's inner edge a trace below the line, the lower one's a trace above it, behind)
    for _ in range(2): z = T[:, :, 2].copy(); m = (np.roll(z, 1, 0) + np.roll(z, -1, 0)) / 2; m[:, 1:-1] = m[:, 1:-1] * .5 + (z[:, 2:] + z[:, :-2]) * .25; T[:, 1:6, 2] += ((m - z) * (.55 * (1 - q))[:, None])[:, 1:6]
    LN = {s: curve([[a * ((L["half"] + wide_) / L["half"]), b + up_ * (a / L["half"]) ** 2] for a, b in L["line"]], L["half"] + wide_, L["corner"] + up_, np.linspace(0, L["half"] + wide_, 200)) for s, L in ((s, F["lips"]["l" if s > 0 else "r"] if "l" in F["lips"] else F["lips"]) for s in (1, -1))}
    for c in range(1, 38):
        if c == 16: continue
        s = 1 if T[c, 5, 0] >= 0 else -1; L = F["lips"]["l" if s > 0 else "r"] if "l" in F["lips"] else F["lips"]; g = T[c, 5, 1] - np.interp(abs(T[c, 5, 0]), np.linspace(0, L["half"] + wide_, 200), LN[s]); T[c, :, 1] += (min(0, -.15 - g) if c > 16 else max(0, .30 - g)) * np.array([0, 0, .15, .5, .85, 1, 1.])
    T += [st[0], st[1], o[2]]; held = {int(v): T[c, k] - B[v] for c in range(len(C)) for k, v in enumerate(C[c])}; ed = C[:, 6]
    for r in R[10:]:
        for v in r: w = np.exp(-(np.linalg.norm(B[ed] - B[v], axis=1) / 3.) ** 2) + 1e-9; held[v] = (np.array([held[int(i)] for i in ed]) * w[:, None]).sum(0) / w.sum()
    # the skin round it: its moves are evened out first, over the points beside each other and between the two sides (single points were pulled there too)
    q = B[:N_] - o; D = P[:N_] - B[:N_]; on = (np.abs(q[:, 0]) < 50) & (q[:, 1] < 20) & (q[:, 1] > -30) & (q[:, 2] > -44); area = set(np.where(on)[0].tolist()) | set(held); rim_ = {v for v in area if any(j not in area for j in NB[v]) and v not in held}; rim_ |= {j for v in rim_ for j in NB[v] if j in area and j not in held}; inner = area - rim_
    w = np.clip((74 - np.linalg.norm(q * [1, 1, .8], axis=1)) / 16, 0, 1); w = w * w * (3 - 2 * w); ids = [int(v) for v in np.where((w > 0) & (q[:, 2] > -60))[0] if int(v) not in inner and any(j not in inner for j in NB[v])]; D = D + (D[MIR] * [-1, 1, 1] - D) * (.4 * w)[:, None]
    for _ in range(24): m = {v: np.mean([D[j] for j in NB[v] if j not in inner], 0) for v in ids}; [D.__setitem__(v, D[v] + (x - D[v]) * .5 * w[v]) for v, x in m.items()]
    out = np.zeros_like(P); out[ids] = B[ids] + D[ids] - P[ids]; ids, M = sheet(B, D, held, area); out[ids] = B[ids] + M - P[ids]; return out
def push(P, D_, at, r, by, n=None):
    """A soft push of everything within `r` of `at`, the same on both sides."""
    for s in (1, -1):
        if s < 0 and abs(at[0]) < .5: break
        w = np.exp(-(((P - np.array([at[0] * s, at[1], at[2]])) / r) ** 2).sum(1)); D_ += w[:, None] * np.array([by[0] * s, by[1], by[2]])
# The shape of the two heads, in mm from the height of the pupils and the front of the eye: the middle line from the hairline down to
# the neck (up, ahead), in two pieces that meet where the lips do; and how far the face reaches out from the middle at each height,
# seen from in front (it stands in the picture as from 1.5 m away). `at`: single places (out, up, ahead), None: as it is.
SHAPE = dict(
    man=dict(line=[(67.7, 2.7), (62.4, 4.8), (51.7, 8.5), (41, 11.7), (30.4, 16), (24, 17.4), (14.4, 15.5), (9, 14.6), (3.2, 14.0), (-1.6, 15.2), (-6.9, 18.9), (-12.3, 22.7), (-17.6, 26.0), (-22.9, 29.5), (-28.3, 33.1), (-33.6, 36.7), (-40, 39.4), (-44.2, 38), (-49.6, 30.8), (-52.2, 23.5), (-57.6, 22.4), (-62.9, 23), (-68.2, 24.3), (-74.6, 18.9)],
             marks=[(0, 0), (237, 24), (132, 3.2), (294, -40), (343, -52.2), (455, -68.2), (474, -74.6)],
             low=[(-74.6, 18.9), (-80.5, 22.4), (-85.3, 20), (-93.3, 14.4), (-100.2, 16.6), (-106.6, 17.6), (-113.5, 15.5), (-118.4, 10.5), (-120.5, 1.6), (-120, -12), (-119, -28), (-121.5, -35), (-129.5, -38), (-140, -41)],
             out=[(-20.5, 66.4), (-36, 65.6), (-46.2, 64.7), (-56.4, 63.5), (-66.7, 62.0), (-71.8, 61.3), (-76.9, 60), (-82, 58.1), (-87.2, 55.6), (-92.3, 51), (-98.5, 44.6), (-104, 37.2), (-112.8, 26.7), (-118, 16.4), (-120, 0)],
             at={358: (20.8, -42.5, 9.5), 291: (28.0, -72.4, 5.0)},
             ear=dict(top=12.6, low=-47.2, back=-121, out=88.5, lobe=(-42, 80.0), front=-84.5)),
    woman=dict(line=[(66.7, -2.4), (60.5, .9), (55.3, 3.8), (50.2, 5.8), (45, 7.6), (39.8, 8.9), (34.7, 10.5), (29.5, 12), (24.3, 12.6), (19.1, 12.3), (14, 10.5), (7.8, 8.9), (3.6, 9.2), (-1.6, 10.9), (-6.7, 14), (-11.9, 17.6), (-17.1, 21.1), (-22.2, 25), (-28, 29.4), (-33.6, 32), (-38.6, 30.1), (-43, 25), (-46, 19.4), (-49.5, 17.8), (-54.5, 18.3), (-60.5, 20.9), (-65, 18.8), (-68, 15.4)],
               marks=[(0, 0), (237, 24.3), (132, 6.2), (297, -33.6), (343, -46), (455, -60.5), (474, -68)],
               low=[(-68, 15.4), (-74.6, 19), (-79.7, 15.8), (-85.4, 11.3), (-94, 12.6), (-99.8, 11.0), (-105.6, 6.6), (-109.8, -1.0), (-109.2, -16), (-107.4, -26.5), (-105.5, -37), (-110.5, -46.6), (-120.5, -52), (-128, -55)],
               out=[(-14, 67.0), (-23.9, 66.7), (-39, 62.9), (-49.2, 60.7), (-54.3, 59.3), (-59.4, 58), (-64.5, 56.2), (-69.5, 54.0), (-74.6, 51.6), (-79.7, 48.8), (-84.8, 45.8), (-89.8, 41.8), (-94.9, 36.6), (-100, 30.0), (-105, 20.4), (-109.8, 0)],
               at={358: (19.6, -38.5, 8.0), 291: (26.2, -64.0, 1.6)},
               ear=dict(top=4.0, low=-48.0, back=-121.3, out=84.5, lobe=(-40, 76.0), front=-92)))
_FP = np.load(__file__.rsplit("/", 1)[0] + "/face_points.npz"); FP_I, FP_B = _FP["I"].astype(int), _FP["B"].astype(float)
def middle(P, o):
    """The points on the middle line from the forehead to the upper lip, and from the lower lip down to the neck."""
    Q = P[:N_] - o; mid = {i for i in range(N_) if abs(P[i, 0]) < .05 and -190 < Q[i, 1] < 130 and Q[i, 2] > -75}; out = []
    for st, end in ((max(mid, key=lambda i: Q[i, 1]), 474), (FP_I[17][FP_B[17].argmax()], None)):
        path = [st]; seen = {st}
        while path[-1] != end:
            nx = [j for j in NB[path[-1]] if j in mid and j not in seen]
            if not nx: break
            j = min(nx, key=lambda j: Q[j, 1] if len(path) < 2 else -(Q[j] - Q[path[-1]]) @ (Q[path[-1]] - Q[path[-2]])); path.append(j); seen.add(j)
        out.append(path)
    return out
_E = np.array(sorted({tuple(sorted((q[i], q[(i + 1) % len(q)]))) for q in BASE_F if max(q) < N_ for i in range(len(q)) if q[i] != q[(i + 1) % len(q)]}))
_EAR = np.maximum(*[np.linalg.norm(target(f"ears/{s}-ear-wing-incr")[:N_], axis=1) * 100 for s in "lr"]) > .5
def outline(Q, y, head):
    """How far the face reaches out at a height, seen from 1.5 m in front (without the ears, and without the neck behind the jaw)."""
    a, b = Q[_E[:, 0]], Q[_E[:, 1]]; k = ((a[:, 1] - y) * (b[:, 1] - y) <= 0) & (np.abs(a[:, 1] - b[:, 1]) > 1e-6) & (head[_E[:, 0]] > .3) & ~_EAR[_E[:, 0]] & ~_EAR[_E[:, 1]] & (a[:, 2] > np.interp(y, [-105, -85, -70, -50, -40], [-34, -46, -70, -88, -100])); a, b = a[k], b[k]
    if not len(a): return 0
    t = ((y - a[:, 1]) / (b[:, 1] - a[:, 1]))[:, None]; p = a + (b - a) * t; return float((p[:, 0] * 1500 / (1500 - p[:, 2])).max())
def fit(P, who, head, o, share=1.0):
    """Moves the whole head so that its middle line, its outline and a few places come where SHAPE has them (mm); the rest goes along as a
    bent sheet of thin metal would. Ears, skull and the foot of the neck stay."""
    S = SHAPE[who]; V = P[:N_].copy(); up, low = middle(P, o); L = lambda T, y: np.interp(-np.asarray(y, float), [-a for a, _ in T], [b for _, b in T])
    eyes = [v for s in (1, -1) for v in rims_of_lids(P, s)]; cam = lambda x, z: x * 1500 / (1500 - z)  # (what lies further back looks smaller)
    over = {}
    for turn in range(5):
        Q = V - o; C, W = [], []
        if turn:
            for h in range(-23, -2):  # (what the outline still lacks at each height, all the net's lines counted)
                y = h * 5.0; w = outline(Q, y, head)
                if w and L(S["out"], y) > 8: over[h] = np.clip(over.get(h, 0) + (L(S["out"], y) - w) * .8, -6, 7)
        # the middle line: between the marks, points keep their share of the way
        y = Q[up, 1]; at = {i: k for k, i in enumerate(up)}; my = [y[at[i]] for i, _ in S["marks"][1:] if i in at]; ty = [t for i, t in S["marks"][1:] if i in at]; top = S["line"][0][0]
        for i, a in zip(up, y):
            if a > top + 16: continue
            b = np.interp(-a, [-top - 16] + [-m for m in my], [-top - 16] + [-t for t in ty]); b = -b; z = L(S["line"], min(b, top)) + (Q[i, 2] - np.interp(-top, -y, Q[up, 2]) if b > top else 0); C.append(i); W.append((0, b - Q[i, 1], (z - Q[i, 2]) * (1 if b < top else max(0, 1 - (b - top) / 16))))
        yl = Q[low, 1]; lm = [FP_I[k][FP_B[k].argmax()] for k in (17, 200, 152)]; arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q[low][:, 1:], axis=0), axis=1))]); T = np.array(S["low"], float); ta = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(T, axis=0), axis=1))]); chin = int(yl[:12].argmin()) if len(yl) > 12 else int(yl.argmin()); tc = int(T[:, 0][:9].argmin()); k0 = 2  # (the lower lip's lower edge)
        for k, i in enumerate(low):
            a = arc[k]; b = np.interp(a, [0, arc[chin], arc[chin] + 60], [ta[k0], ta[tc], ta[tc] + 60]); b = min(b, ta[-1] + 0) if k <= chin + 6 else None
            if b is None: break
            C.append(i); W.append((0, np.interp(b, ta, T[:, 0]) - Q[i, 1], np.interp(b, ta, T[:, 1]) - Q[i, 2]))
        # the outline: the points that reach furthest out at each height
        f = (head[:N_] > .3) & (Q[:, 2] > np.interp(Q[:, 1], [-60, -40], [-66, -100])) & ~_EAR & (Q[:, 1] < -14); k = S["low"][tc][0] / Q[low[chin], 1]
        for yy in np.arange(-18, Q[low[chin], 1] + 6, -7.0):
            m = np.where(f & (np.abs(Q[:, 1] - yy) < 5.5) & (Q[:, 0] > 5))[0]
            if len(m) < 3: continue
            i = m[cam(Q[m, 0], Q[m, 2]).argmax()]; y2 = Q[i, 1] * k; x2 = L(S["out"], y2) * (1500 - Q[i, 2]) / 1500
            for s in (1, -1): j = MIR[i] if s < 0 else i; C.append(j); W.append((s * (x2 - Q[i, 0] + over.get(int(round(y2 / 5)), 0)), (y2 - Q[i, 1]) * .8, 0))
        for n, t in S["at"].items():
            i = FP_I[n][FP_B[n].argmax()]; c = (V[FP_I[n]] * FP_B[n][:, None]).sum(0) - o
            for s in (1, -1): j = MIR[i] if s < 0 else i; C.append(j); W.append((s * (t[0] - c[0]), t[1] - c[1], t[2] - c[2]))
        # what stays: the lids, the ears, the skull behind and above, the neck's foot
        still = eyes[::2] + [i for i in range(0, N_, 9) if head[i] > .5 and (Q[i, 2] < -88 or Q[i, 1] > 84)] + [i for i in range(0, N_, 9) if .02 < head[i] < .35 and Q[i, 1] < -150]
        C += still; W += [(0, 0, 0)] * len(still); C, ix = np.unique(C, return_index=True); W = np.array(W, float)[ix]
        A = V[C]; r = np.linalg.norm(A[:, None] - A[None], axis=2); n = len(C); M = np.zeros((n + 4, n + 4)); M[:n, :n] = -r - np.eye(n) * .6; M[:n, n] = 1; M[:n, n + 1:] = A / 100; M[n:, :n] = M[:n, n:].T; w = np.linalg.solve(M, np.r_[W, np.zeros((4, 3))])
        near = np.where((head[:N_] > .004))[0]; G = V[near]; D = np.zeros_like(G)
        for a in range(0, len(near), 2000): g = G[a:a + 2000]; D[a:a + 2000] = -np.linalg.norm(g[:, None] - A[None], axis=2) @ w[:n] + w[n] + g / 100 @ w[n + 1:]
        part = np.clip(head[near] / .30, 0, 1); part = part * part * (3 - 2 * part); V[near] += D * part[:, None] * (share if turn == 0 else share * .9)
    print("  outline lacks (mm)", {int(y): round(float(L(S["out"], y) - outline(V - o, y, head)), 1) for y in (-15, -30, -45, -60, -70, -80, -90, -100)})
    return V
def ears(V, who, o):
    """Turns, scales and moves the ears as a whole to where SHAPE has them (highest and lowest point, back edge, how far they stand off,
    lobe, front edge); the skin round them goes along softly. Rim and hollows get a little deeper."""
    T = SHAPE[who]["ear"]
    for s, sd in ((1, "l"), (-1, "r")):
        w = np.linalg.norm(target(f"ears/{sd}-ear-trans-backward")[:N_], axis=1); w = np.clip(w / np.percentile(w[w > 0], 97), 0, 1); w = w * w * (3 - 2 * w); Q = (V - o) * [s, 1, 1]; hard = np.linalg.norm(target(f"ears/{sd}-ear-wing-incr")[:N_], axis=1) * 100
        E = np.where(hard > .8)[0]; w = np.maximum(w, np.clip(hard / 3, 0, 1)); c = np.array([np.percentile(Q[E, 0], 8), Q[E, 1].mean(), Q[E, 2].max()])  # (it turns about where it is joined to the head in front)
        soft = lambda a, k=1.5: np.log(np.exp((a - a.max()) * k).sum()) / k + a.max()
        def move(x, q):
            a, b, sy, sz, ty, tz = x[0], x[1], 1 + x[2], 1 + x[3], x[4] * 10, x[5] * 10; p = (q - c) * [1, sy, sz]; ca, sa = np.cos(a), np.sin(a); p = np.stack([p[:, 0] * ca + p[:, 2] * sa, p[:, 1], -p[:, 0] * sa + p[:, 2] * ca], 1); cb, sb = np.cos(b), np.sin(b); return np.stack([p[:, 0], p[:, 1] * cb - p[:, 2] * sb, p[:, 1] * sb + p[:, 2] * cb], 1) + c + [0, ty, tz]
        def away(x): q = move(x, Q[E]); lob = q[np.abs(q[:, 1] - T["lobe"][0]) < 6]; return np.r_[soft(q[:, 1]) - T["top"], -soft(-q[:, 1]) - T["low"], -soft(-q[:, 2]) - T["back"], soft(q[:, 0]) - T["out"], ((lob[:, 0].max() if len(lob) else T["lobe"][1]) - T["lobe"][1]) * .6, (soft(q[:, 2]) - T["front"]) * .4, x[:4] * 2]
        x = _LS(away, np.zeros(6), diff_step=1e-3, bounds=([-.1, -.2, -.1, -.12, -1.3, -1.8], [.45, .2, .2, .25, 1.3, 1.8])).x; D = (move(x, Q) - Q) * w[:, None]
        # deeper relief: every point of the ear goes on from the mean of its neighbours
        q = Q + D; e = [int(i) for i in np.where(hard > 1.5)[0]]; m = {i: q[i] for i in e}
        for _ in range(3): m = {i: (m[i] + np.mean([m.get(j, q[j]) for j in NB[i]], 0)) / 2 for i in e}
        for i in e: D[i] += np.clip((q[i] - m[i]) * .55, -1.1, 1.1) * w[i]
        V = V + D * [s, 1, 1]; print("  ear", sd, "turn", np.degrees(x[0]).round(1), "tilt", np.degrees(x[1]).round(1), "size", (1 + x[2]).round(3), (1 + x[3]).round(3), "move", (x[4:] * 10).round(1), "was", (away(np.zeros(6))[:4] + [T["top"], T["low"], T["back"], T["out"]]).round(1), "off by", away(x)[:6].round(1)) if s > 0 else 0
    return V
from scipy.optimize import least_squares as _LS
NOSTRIL = {**{i: 1.0 for i in (7153, 7154, 7155, 7156, 7157, 7158)}, **{i: .55 for i in (7141, 7142, 7143, 7144, 7145, 7146, 7147, 7148, 7149, 7150, 7151, 7152)}}
def rims_of_lids(P, s):
    LID = LAY("eyelids_solid"); L = [x for x in rims(LID) if P[x, 0].mean() * s > 0]; L.sort(key=lambda x: np.ptp(P[x, 0])); on = {i for k in LID for i in BASE_F[k]}; return [v for r in rings(L[0], on, 2) for v in r]
from scipy.spatial import cKDTree as _T
MIR = _T(BASE_V[:N_]).query(BASE_V[:N_] * [-1, 1, 1])[1]
LID_ = {}
for _s in (1, -1):
    _L = [x for x in rims(LAY("eyelids_solid")) if BASE_V[x, 0].mean() * _s > 0]; _L.sort(key=lambda x: np.ptp(BASE_V[x, 0])); _on = set(_L[0])
    for _ in range(7): _on |= {j for i in _on for j in NB[i]}
    LID_[_s] = {i for i in _on if BASE_V[i, 0] * _s > .06}
def sculpt(P0, who, head):
    """P0: the body at rest (m), `head`: how much each point belongs to the head. Returns moves (m) and the shut eyes' moves (m)."""
    F = face(who); P = P0 * 1000.; D_ = np.zeros_like(P); el = {s: group(f"helper-{n}-eye") for s, n in ((1, "l"), (-1, "r"))}; c = {s: (P[g].max(0) + P[g].min(0)) / 2 for s, g in el.items()}; r0 = np.ptp(P[el[1]][:, 1]) / 2; EYE = c[1]
    o = np.array([0, EYE[1], EYE[2] + r0 + .5]); V = fit(P, who, head, o)
    V = ears(V, who, o)
    # his skull was too deep: under hair of a real thickness its back has to lie 9 mm further in
    if who == "man": z, y = V[:, 2] - o[2], V[:, 1] - o[1]; t = np.clip((y + 66) / 44, 0, 1); V[:, 2] += np.minimum(0, z + 125) * -.135 * t * t * (3 - 2 * t) * head[:N_]
    D_[:N_] = V - P[:N_]; seam = [i for i in (474, FP_I[14][FP_B[14].argmax()])]; go = D_[seam].mean(0) * [0, 1, 1]
    for nm in ("helper-upper-teeth", "helper-lower-teeth", "helper-tongue"): D_[group(nm)] += go
    P = P + D_; shut = np.zeros_like(P)
    # the nostrils: the net has only two dents there
    for i, w in NOSTRIL.items():
        for j in {i, int(MIR[i])}: m = np.array([0, 3.0 * w, -.6 * w]); P[j] += m; D_[j] += m
    # the rest of the way to the face in the pictures, spot by spot (tools/real/face/hero.py)
    before = P.copy(); f = __file__.rsplit("/", 1)[0] + f"/face/{who}.npz"
    if os.path.exists(f): m = np.load(f)["d"].astype(float); P[:N_] += m; D_[:N_] += m
    # (how the holes of the nose are seen from in front, by hand: `top` mm lower at their upper edge, `in` mm lower inside)
    f = f.replace(".npz", "-points.json"); hand = json.load(open(f)) if os.path.exists(f) else {}; h = hand.get("nostril")
    if h:
        for s in (1, -1):
            ring, deep = ([(i if BASE_V[i, 0] * s > 0 else int(MIR[i])) for i, w in NOSTRIL.items() if (w < 1) == e] for e in (True, False)); y = P[ring, 1]; t = np.clip((y - y.min()) / max(np.ptp(y), 1e-6), 0, 1)
            for v, m in [*((v, -h["top"] * k) for v, k in zip(ring, t)), *((v, -h["in"]) for v in deep)]: P[v, 1] += m; D_[v, 1] += m
    # (a slimmer nose, and less of a hollow between the eye and the cheek)
    ch = charm(who)
    if ch:
        x, y, z = P[:N_, 0], P[:N_, 1] - EYE[1], P[:N_, 2]; ay = np.abs(x); st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); g = lambda v, c, r: np.exp(-((v - c) / r) ** 2); tip = z[(ay < 4) & (y < -20) & (y > -50)].max(); m = np.zeros((N_, 3)); hw = head[:N_]
        nose = st(np.interp(y, [-26, -12], [27, 15]), np.interp(y, [-26, -12], [18, 8]), ay) * st(-60, -50, y) * st(17, 7, y) * st(tip - 46, tip - 32, z)  # (between the eyes only the ridge: the lids stay)
        if "nose" in ch: k = np.array(ch["nose"], float); m[:, 0] += x * (np.interp(y, k[:, 0], k[:, 1]) - 1) * nose
        if "tip" in ch: up_, back = ch["tip"]; m[:, 1] += up_ * g(y, -38, 10) * g(x, 0, 16) * st(tip - 30, tip - 14, z); m[:, 2] -= back * g(y, -36, 8) * g(x, 0, 10) * st(tip - 16, tip - 5, z)
        if "hollow" in ch: m[:, 2] += ch["hollow"] * g(ay, 24, 14) * g(y, -17, 8) * st(tip - 62, tip - 44, z)
        if "cheek" in ch: c_ = ch["cheek"]; q = st(tip - 76, tip - 50, z); m[:, 2] += c_ * .9 * g(ay, 41, 15) * g(y, -25, 10) * q; m[:, 1] += c_ * .7 * g(ay, 42, 16) * g(y, -30, 14) * q; w_ = g(ay, 42, 15) * g(y, -52, 13) * q; m[:, 2] -= c_ * .45 * w_; m[:, 0] -= np.sign(x) * c_ * .7 * w_
        if "jaw" in ch: m[:, 0] += x * (np.interp(y, [-108, -90, -72, -54], [ch["jaw"], ch["jaw"], (1 + ch["jaw"]) / 2, 1.]) - 1) * hw * st(-132, -114, y) * st(tip - 118, tip - 84, z)
        P[:N_] += m; D_[:N_] += m; before[:N_] += m
    # the net round the eyes, too, was torn by the points pulled one by one: it takes the bends of the clean head again
    if not os.environ.get("NOSMOOTH"):
        for s in (1, -1):
            q = (P[:N_] - c[s]) * [s, 1, 1]; e = (before[:N_] - c[s]) * [s, 1, 1]; L = LID_[s]; area = {int(v) for v in np.where((e[:, 0] > -21) & (e[:, 0] < 27) & (e[:, 1] > -19) & (e[:, 1] < 19) & (e[:, 2] > -14))[0]} | L; l = np.linalg.norm(e * [.85, 1, .7], axis=1); w = np.clip((44 - l) / 14, 0, 1); w = w * w * (3 - 2 * w) * (np.abs(before[:N_, 0]) > 5); Q = smooth(P, before, area, w); D_ += Q - P; P = Q
    # ---- lids
    for s in (1, -1):
        F = {**face(who), **face(who).get("left" if s > 0 else "right", {})}; ch = charm(who); op = ch.get("open", 0); out_ = hand.get("eyes", {}); F = {**F, "ball": [F["ball"][0], F["ball"][1], F["ball"][2] + out_.get("ahead", 0)], "area": out_.get("area", [33, 33, 33]), "top": [F["top"][0] + op, *F["top"][1:]], "low": [F["low"][0] - op * .25, *F["low"][1:]]}; hood, dip = ch.get("hood", 1.), ch.get("dip", 1.); E = Eye(before, s, F, c[s]); fx = E.place(P); ar = E.area(P); ids, d = settle(P, fx, ar | set(fx)); Q = P.copy(); Q[ids] += d
        # (no skin inside the ball)
        q = Q[ids] - E.c; l = np.linalg.norm(q, axis=1); near = (l < F["r"] + .4) & (q[:, 2] > 1); Q[ids] = np.where(near[:, None], E.c + q / l[:, None] * (F["r"] + .4), Q[ids]); g = el[s]; Q[g] = E.c + (P[g] - c[s]) / r0 * F["r"]
        # (from the lids' lines to brow, temple, cheek and nose the skin is spanned anew, line by line: the points pulled one by one had made a shelf of the brow bone and folds under the eye. Then it is softened,
        # and it lies on the ball where that stands out, a lid's thickness over it)
        R_ = [list(r) for r in E.R]; seen = {v for r in R_ + E.In for v in r}
        for _ in range(8): nx = sorted({j for i in R_[-1] for j in NB[i]} - seen); seen |= set(nx); R_.append(nx)
        S_ = [set(r) for r in R_]; q0 = Q[:N_].copy(); up_k, low_k, side_k = out_.get("rows", [12, 11, 11.5]); soft_ = set()
        for v in R_[0]:
            q = [v]
            for k in range(1, 17):
                n = [j for j in NB[q[-1]] if j in S_[k]]
                if len(n) != 1: break
                q.append(n[0])
            e = (q0[q[9]] - E.c) * [s, 1, 1]; e[1] -= (F["inner"][1] + F["outer"][1]) / 2; h = e[1] / np.hypot(e[0] * .8, e[1]); K = side_k + (up_k - side_k) * max(0, h) ** 1.5 + (low_k - side_k) * max(0, -h) ** 1.5; K = min(K, len(q) - 1.001); f = int(K); end = q0[q[f]] * (1 - K + f) + q0[q[f + 1]] * (K - f)
            for k in range(4, f + 1): u = (k - 3) / (K - 3); Q[q[k]] = q0[q[3]] * (1 - u) + end * u; soft_.add(q[k])
            soft_.add(q[f + 1])
        soft_ = sorted(soft_ - {v for r in R_[:4] for v in r}); all_ = sorted(set(soft_) | {j for v in soft_ for j in NB[v]}); at = {v: k for k, v in enumerate(all_)}; W_ = np.zeros((len(soft_), len(all_)))
        for k, v in enumerate(soft_): W_[k, [at[j] for j in NB[v]]] = 1 / len(NB[v])
        X = Q[all_].copy(); i_ = np.array([at[v] for v in soft_])
        for _ in range(out_.get("even", 8)): X[i_] += (W_ @ X - X[i_]) * .5; e = X[i_] - E.c; l = np.linalg.norm(e, axis=1); m = F["r"] + .5 + 1.5 * np.clip((13.5 - np.abs(e[:, 0])) / 5, 0, 1); near = (l < m) & (e[:, 2] > 0); X[i_] = np.where(near[:, None], E.c + e / l[:, None] * m[:, None], X[i_])
        Q[all_] = X
        # a fold over the upper lid
        up, k = F["crease"]; e = Q[ids] - E.c; x = e[:, 0] * s; t = np.clip((x - F["inner"][0]) / (F["outer"][0] - F["inner"][0]), 0, 1); yu, yl = E.lids(t); h = e[:, 1] - yu; w = np.sin(np.pi * np.clip(t * .92 + .04, 0, 1)) ** .6 * (e[:, 2] > 2); line = up * (.50 + .50 * bow(t, .52, .6)); far = np.clip((t - .50) / .35, 0, 1); far = far * far * (3 - 2 * far) * hood
        Q[ids, 2] += (-k * np.exp(-((h - line) / 1.4) ** 2) + (.55 + .75 * far) * np.exp(-((h - line - 2.6) / 2.1) ** 2) + .30 * np.exp(-((h - line + 2.4) / 1.6) ** 2)) * w; Q[ids, 1] -= (.35 + .75 * far) * np.exp(-((h - line - 1.6) / 1.7) ** 2) * w  # (the skin over the fold hangs a little over it, more so outside)
        # under the lower lid: a soft roll, then a shallow dip that runs out towards the cheekbone
        h2 = yl - e[:, 1]; w = np.sin(np.pi * np.clip(t * .90 + .05, 0, 1)) ** .7 * (e[:, 2] > -2); Q[ids, 2] += (.50 * np.exp(-((h2 - 2.6) / 1.7) ** 2) - .85 * dip * (1 - .65 * far) * np.exp(-((h2 - 6.8) / 2.3) ** 2)) * w
        # (once more: fold, roll and dip must not cut into the ball; the skin is thicker away from the lids' edge)
        e = Q[ids] - E.c; l = np.linalg.norm(e, axis=1); t = np.clip((e[:, 0] * s - F["inner"][0]) / (F["outer"][0] - F["inner"][0]), 0, 1); yu, yl = E.lids(t); d2 = np.maximum(np.maximum(e[:, 1] - yu, yl - e[:, 1]), 0); m = F["r"] + .4 + .9 * np.clip((d2 - .8) / 2.4, 0, 1); near = (l < m) & (e[:, 2] > 1); Q[ids] = np.where(near[:, None], E.c + e / l[:, None] * m[:, None], Q[ids])
        # lashes go with the edge they grow from
        for nm in ("1", "2"):
            g2 = group(f"helper-{'l' if s > 0 else 'r'}-eyelashes-{nm}"); ed = np.array(E.R[0]); dv = Q[ed] - P[ed]
            for v in g2: w_ = np.exp(-(np.linalg.norm(P[ed] - P[v], axis=1) / 2.2) ** 2) + 1e-9; Q[v] += (dv * w_[:, None]).sum(0) / w_.sum()
        # shut: the upper lid comes down over the ball
        fx2 = E.place(P, 1.0); fx2 = {v: P[v] + m - Q[v] for v, m in fx2.items()}; ids2, d2 = settle(Q, fx2, ar | set(fx2)); shut[ids2] += d2; q = Q[ids2] + d2 - E.c; l = np.linalg.norm(q, axis=1); near = (l < F["r"] + .9) & (q[:, 2] > 1); shut[ids2] += np.where(near[:, None], q / l[:, None] * (F["r"] + .9 - l)[:, None], 0)
        # (the lid's skin unrolls: line by line evenly from the edge up to the fold, on the ball all the way, the cornea's bulge counted; stretched straight it would cut into the ball)
        S = Q[:N_] + shut[:N_]; un = set(); out_r = lambda e: F["r"] + 1.3 + .75 * np.exp(-((e[:, 0] ** 2 + e[:, 1] ** 2) / 6.5 ** 2) ** 2)
        for v in R_[0]:
            e0 = E.loc(E.P0[[v]])[0]
            if e0[1] <= E.base(np.clip(e0[0], E.x0, E.x1)): continue
            q = [v]
            for k in range(1, 9):
                n = [j for j in NB[q[-1]] if j in S_[k]]
                if len(n) != 1: break
                q.append(n[0])
            K = len(q) - 1
            if K < 5: continue
            a, b = S[q[3]] - E.c, Q[q[K]] - E.c
            for k in range(4, K + 1): u = (k - 3) / (K - 3); S[q[k]] = E.c + a * (1 - u) + b * u; un.add(q[k]) if k < K else None
        un = sorted(un); nb = [np.array(sorted(NB[v])) for v in un]
        for z in range(9): m = np.array([S[n].mean(0) for n in nb]); S[un] += (m - S[un]) * (.5 if z else 0); e = S[un] - E.c; l = np.linalg.norm(e, axis=1); m = out_r(e); near = (l < m) & (e[:, 2] > 0); S[un] = np.where(near[:, None], E.c + e / l[:, None] * m[:, None], S[un])
        ed_ = [v for r in E.R[1:4] for v in r]; e = S[ed_] - E.c; l = np.linalg.norm(e, axis=1); m = out_r(e) - .5; near = (l < m) & (e[:, 2] > 1); S[ed_] = np.where(near[:, None], E.c + e / l[:, None] * m[:, None], S[ed_]); shut[:N_] = S - Q[:N_]
        for nm in ("1", "2"):
            g2 = group(f"helper-{'l' if s > 0 else 'r'}-eyelashes-{nm}"); ed = np.array(E.R[0])
            for v in g2: w_ = np.exp(-(np.linalg.norm(Q[ed] - Q[v], axis=1) / 2.2) ** 2) + 1e-9; shut[v] += (shut[ed] * w_[:, None]).sum(0) / w_.sum()
        D_ += Q - P; P = Q; c[s] = E.c
    d = lips(P, {**F, "lips": {**F["lips"], "ahead": hand.get("ahead", 0)}, "charm": charm(who)}, before); D_ += d; P = P + d
    # teeth: the edge of the upper ones some way below the upper lip's, so that they show as soon as it lifts (and not the gum); the lower ones close behind them; the tongue lies low (one sees it only when the jaw is down)
    st = P[across()[1][[8, 27], 5]].mean(0); show = 3.4 if who == "woman" else 3.2
    for nm, edge, back in (("helper-upper-teeth", -show, 6.0), ("helper-lower-teeth", 2.0 - show, 8.4)):
        g = group(nm); q = P[g]; f = np.abs(q[:, 0]) < 8; y = q[f, 1].min() if "upper" in nm else q[f, 1].max(); m = np.array([0, st[1] + edge - y, st[2] - back - q[f, 2].max()]); P[g] += m; D_[g] += m
    g = group("helper-tongue"); q = P[g]; m = np.array([0, st[1] - 7.0 - q[:, 1].max(), st[2] - 19 - q[:, 2].max()]); P[g] += m; D_[g] += m
    return D_ / 1000., shut / 1000.
def lively(P, M):
    """The mouth's movements on these heads (P: the finished body, M: name -> move, all in m). The base targets pull the skin beside the corners together within a centimetre, which showed as a sharp crease: there every
    move is evened out over the cheek now. The smile is made anew: corners more outwards than up and back round the teeth, lips a little thinner, the cheeks rise and come forward, a soft fold from the nose to beside the mouth."""
    P = P * 1000.; R, C = across(); M = dict(M); st = P[C[[8, 27], 5]].mean(0); Q = P[:N_] - st; e = P[group("helper-l-eye")]; e = (e.max(0) + e.min(0)) / 2; mouth_ = {v for r in R[3:] for v in r}; bag = list(R[11]); seen = {v for r in R for v in r}; deep_ = set(R[11])
    while bag: bag = sorted({j for i in bag for j in NB[i]} - seen); seen |= set(bag); deep_ |= set(bag)
    in_ = mouth_ | deep_; l = np.linalg.norm(Q * [.9, 1, .8], axis=1); w = np.clip((46 - l) / 20, 0, 1); w = w * w * (3 - 2 * w); ids = [int(v) for v in np.where((w > 0) & (Q[:, 2] > -46))[0] if int(v) not in in_ and NB[v]]; nb = [np.array(sorted(NB[v])) for v in ids]
    for n in ("open", "wide", "round", "press"):
        D = M[n] * 1000.
        for _ in range(16): m = np.array([D[q].mean(0) for q in nb]); D[ids] += (m - D[ids]) * (.5 * w[ids])[:, None]
        M[n] = D / 1000.
    half = np.abs(P[C[[0, 16], 0], 0] - st[0]).mean(); D = np.zeros_like(P); held = {}
    for c in range(38):
        for k, v in enumerate(C[c]):
            x = P[v, 0] - st[0]; t = min(abs(x) / half, 1.04); f = 1 - min(k, 5) / 5; b = max(0, 1 - t * t); held[int(v)] = np.array([np.sign(x) * 6.6 * t ** 1.15, 5.8 * t ** 2.2 - .4 * b + (-.9 if c >= 17 else 1.2 if c not in (0, 16) else 0) * b * f, -1.0 - 2.9 * t ** 1.6])
    out = [v for v in range(N_) if v not in in_ and Q[v, 2] > -46 and NB[v]]; ring = [int(v) for v in C[:, 0]]  # (the skin next to the corners goes along with them, less and less, so that nothing folds there)
    for v in out:
        d = np.array([min(np.linalg.norm(P[v] - P[C[c, 0]]) for c in (0, 1, 2, 37, 36)), min(np.linalg.norm(P[v] - P[C[c, 0]]) for c in (15, 16, 17, 18, 14))]); c = 0 if d[0] < d[1] else 16
        if d.min() < 13: held[v] = held[int(C[c, 0])] * np.exp(-(d.min() / 15.) ** 1.6)
    ed = C[:, 6]
    for v in deep_ | set(R[10]):
        d = np.linalg.norm(P[ed] - P[v], axis=1); g = np.exp(-(d / 4.) ** 2) + 1e-9; held[int(v)] = (np.array([held[int(i)] for i in ed]) * g[:, None]).sum(0) / g.sum()
    y, z, ax = P[:N_, 1] - e[1], P[:N_, 2], np.abs(P[:N_, 0]); front = np.where(z > e[2] - 45)[0]; lids_ = set()
    for s in (1, -1): lids_ |= {int(v) for v in np.where((np.linalg.norm((P[:N_] - e * [s, 1, 1]) * [1, 1, .6], axis=1) < 19) & (y > -12))[0]}
    for px, py, m in ((40, -31, (1.3, 3.6, 2.4)), (31, -26, (.7, 2.6, 1.7)), (49, -37, (1.4, 2.6, 1.2)), (29, -17, (0, 1.4, .6)), (42, -14, (.3, 1.3, .4)), (18, -37, (.8, .9, -.3)), (30, -92, (.6, .5, 0)), (12, -92, (0, .3, -.2)), (57, -72, (.9, .3, 0))):
        for s in (1, -1): v = int(front[np.argmin((P[front, 0] - s * px) ** 2 + (y[front] - py) ** 2 + (z[front] < e[2] - 40) * 1e4)]); held.setdefault(v, np.array(m, float) * [s, 1, 1])
    area = {int(v) for v in np.where((ax < 70) & (y < -5) & (y > -116) & (z > e[2] - 62) & ~((ax < 13) & (y > -50)))[0] if NB[v]} - lids_ | set(held); ids, m = sheet(P, D, held, area); D[ids] = m
    # the fold: the cheek comes to lie over the upper lip's side
    q = P[:N_, :2] - [0, e[1]]; a_, b_ = np.array([19., -36.]), np.array([st[0] + half + 9.5, st[1] - e[1] + 3.]); u = b_ - a_; L = np.linalg.norm(u); u = u / L; p2 = np.stack([ax, q[:, 1]], 1) - a_; al = np.clip(p2 @ u / L, -.3, 1.3); off = p2 @ np.array([-u[1], u[0]]) * np.sign(-u[1]); ends = np.clip((al + .12) / .3, 0, 1) * np.clip((.98 - al) / .45, 0, 1); f = ends * (1.7 * np.exp(-((off - 4.6) / 4.2) ** 2) - 1.1 * np.exp(-((off + 1.8) / 3.) ** 2)) * (z > e[2] - 45); f[list(in_)] = 0; D[:N_, 2] += f; M["smile"] = D / 1000.
    return M
def rim(P):
    """The lids' edges as they are drawn (P in m): for each side the upper and the lower one, points in order from the nose outwards."""
    out = {}; LID = LAY("eyelids_solid")
    for sd, s in (("l", 1), ("r", -1)):
        L = [x for x in rims(LID) if P[x, 0].mean() * s > 0]; L.sort(key=lambda x: np.ptp(P[x, 0])); r = L[0]; inn, far = min(r, key=lambda v: P[v, 0] * s), max(r, key=lambda v: P[v, 0] * s); on = set(r); path = {}
        for st in [j for j in NB[inn] if j in on]:
            q = [inn, st]
            while q[-1] != far: n = [j for j in NB[q[-1]] if j in on and j not in q]; q.append(n[0]) if n else q.append(far)
            path[float(P[q, 1].mean())] = q
        out[sd] = dict(up=path[max(path)], low=path[min(path)])
    return out
def lines(P, P0=None):
    """For the paint (mm): how far inside the lips' edge each point lies (less than 0: outside), and how far from the lids' inner edge
    (on the skin round the eye; 25 where that is far away). And what lies inside the nostrils or the mouth (0 to 1)
    or belongs to an ear (0 to -1)."""
    P = P * 1000.; R = mouth_lines(); near = lambda pts, ring: np.linalg.norm(P[pts][:, None] - P[np.array(ring)][None], axis=2).min(1); lip = np.full(N_, -99.); inn = [v for r in R[4:] for v in r]; lip[R[3]] = 0; lip[inn] = near(inn, R[3]); out = np.where((np.linalg.norm(P[:N_] - P[R[3]].mean(0), axis=1) < 60))[0]; out = np.setdiff1d(out, inn + R[3]); lip[out] = -near(out, R[3]); lid = np.full(N_, 25.); LID = LAY("eyelids_solid")
    for s in (1, -1):
        L = [x for x in rims(LID) if P[x, 0].mean() * s > 0]; L.sort(key=lambda x: np.ptp(P[x, 0])); r = L[0]; ids = np.where((P[:N_, 0] * s > 0) & (np.linalg.norm(P[:N_] - P[r].mean(0), axis=1) < 45))[0]; lid[ids] = np.minimum(near(ids, r), 25)
    nos = np.zeros(N_)
    for i, w in NOSTRIL.items(): nos[[i, MIR[i]]] = 1
    for j in {j for i in NOSTRIL for j in NB[i]} - set(NOSTRIL): nos[[j, MIR[j]]] = .30
    # (the inside of the mouth is as dark as that of the nostrils)
    bag = list(R[11]); seen = {v for r in R for v in r}
    while bag: nos[bag] = .95; bag = sorted({j for i in bag for j in NB[i]} - seen); seen |= set(bag)
    nos[R[10]] = .85; nos[R[9]] = .50; nos[R[8]] = np.maximum(nos[R[8]], .10)
    for sd in "lr": nos -= np.clip((np.linalg.norm(target(f"ears/{sd}-ear-wing-incr")[:N_], axis=1) * 100 - .6) / 2, 0, 1)
    return lip, lid, nos
