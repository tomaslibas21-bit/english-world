"""The finer shape of the two main characters' faces, on top of human.py's shapes: eyelids of a real person's size that lie on the
eyeball, lips with a drawn edge, and small pushes here and there. Used by hero_body.py; all lengths in millimetres."""
import sys, json, gzip, numpy as np
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
from human import D
LAY = lambda n: [int(k) for k in json.load(gzip.open(D + f"uv_layers/{n}.json.gz"))]
N_ = 13380; FACE = dict(
    # the opening of the eye, from the eyeball's middle: inner and outer corner (x outwards, y), the highest and the lowest point of the
    # lids and where they are (0 inner to 1 outer corner), how full the curves are; `ball`: the eyeball moved (out, up, ahead) and its radius
    man=dict(inner=(-14.6, -1.5), outer=(14.7, .5), top=(4.35, .44, .60), low=(-5.35, .60, .78), ball=(1.7, 0, 0), r=13.9, crease=(4.3, 1.1),
             lips=dict(half=26.6, corner=.6, upper=[(0, 6.3), (5.4, 7.4), (10, 6.4), (16, 4.2), (22, 1.7)], lower=[(0, -9.6), (7, -9.3), (13, -7.5), (18, -4.8), (23, -1.7)], line=[(0, -.45), (5, .15), (12, .1), (20, -.1)], full=(.2, .5))),
    woman=dict(inner=(-15.1, -1.6), outer=(15.4, 1.9), top=(4.65, .47, .58), low=(-5.45, .60, .80), ball=(1.3, 0, 0), r=13.9, crease=(5.9, .8),
             lips=dict(half=24.4, corner=.9, upper=[(0, 7.4), (4.8, 9.0), (9.5, 7.6), (15, 5.1), (20.5, 2.0)], lower=[(0, -10.8), (6.5, -10.4), (12, -8.4), (17, -5.2), (21.5, -1.9)], line=[(0, -.6), (4.6, .2), (11, .1), (18, 0)], full=(.7, 1.0))))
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
        LID = LAY("eyelids_solid"); L = [x for x in rims(LID) if P[x, 0].mean() * s > 0]; L.sort(key=lambda x: np.ptp(P[x, 0])); o.s, o.F = s, F; o.c0 = c0; o.c = c0 + np.array([s * F["ball"][0], F["ball"][1], F["ball"][2]]); on = {i for k in LID for i in BASE_F[k]}; o.R = rings(L[0], on, 9); o.In = rings(L[0], set(range(N_)) - on, 5)[1:]
        e = o.loc(P[o.R[0]]); o.x0, o.x1 = e[:, 0].min(), e[:, 0].max(); a = o.R[0][int(e[:, 0].argmin())], o.R[0][int(e[:, 0].argmax())]; o.base = lambda x: np.interp(x, [o.x0, o.x1], [e[e[:, 0].argmin(), 1], e[e[:, 0].argmax(), 1]])
    def loc(o, p): q = p - o.c0; return np.stack([q[:, 0] * o.s, q[:, 1], q[:, 2]], 1)
    def lids(o, t, shut=0.0):
        F = o.F; b = F["inner"][1] + (F["outer"][1] - F["inner"][1]) * t; mid = F["inner"][1] * .5 + F["outer"][1] * .5; up = b + (F["top"][0] - mid) * bow(t, F["top"][1], F["top"][2]); lo = b + (F["low"][0] - mid) * bow(t, F["low"][1], F["low"][2]); line = lo + (up - lo) * .12; return up + (line - up) * shut, lo + (line - lo) * shut
    def place(o, P, shut=0.0):
        """Where the lids' first lines of points belong."""
        F, out = o.F, {}; r = F["r"]
        for k, ring in enumerate(o.R[:4]):
            e = o.loc(P[ring]); t = np.clip((e[:, 0] - o.x0) / (o.x1 - o.x0), 0, 1); up = e[:, 1] > o.base(np.clip(e[:, 0], o.x0, o.x1)); yu, yl = o.lids(t, shut); x = F["inner"][0] + (F["outer"][0] - F["inner"][0]) * t; far = [0, .55, 1.15, 1.75][k]; w = np.minimum(1, 4 * t * (1 - t) * 1.6)
            # (each line lies a little further out, and a little further from the opening)
            y = np.where(up, yu + far * .42 * w, yl - far * .42 * w); x = x + np.where(t < .06, -far * .5, np.where(t > .94, far * .5, 0)); d2 = (r + .35 + far) ** 2 - x ** 2 - y ** 2; corner = np.interp(t, [0, .12, .88, 1], [5.6, 0, 0, 3.0]) + far * .75; z = np.maximum(np.sqrt(np.maximum(d2, 0)), corner)
            for v, a, b, c in zip(ring, x, y, z): out[v] = np.array([o.c[0] + o.s * a, o.c[1] + b, o.c[2] + c]) - P[v]
        for k, ring in enumerate(o.In[:3]):  # (the inner side of the lids: behind them, round the ball)
            e = o.loc(P[ring]); t = np.clip((e[:, 0] - o.x0) / (o.x1 - o.x0), 0, 1); up = e[:, 1] > o.base(np.clip(e[:, 0], o.x0, o.x1)); yu, yl = o.lids(t, shut); x = F["inner"][0] + (F["outer"][0] - F["inner"][0]) * t; y = np.where(up, yu + 1.2 * (k + 1), yl - 1.2 * (k + 1)); rr = r + .5 + .25 * k; z = np.sqrt(np.maximum(rr ** 2 - x ** 2 - y ** 2, 1.0))
            for v, a, b, c in zip(ring, x, y, z): out[v] = np.array([o.c[0] + o.s * a, o.c[1] + b, o.c[2] + c]) - P[v]
        return out
    def area(o, P, reach=33): on = np.linalg.norm((P[:N_] - o.c) * [1, 1, .8], axis=1) < reach; return set(np.where(on & (P[:N_, 0] * o.s > 1.5))[0].tolist())
def curve(T, half, corner, x):
    a = np.abs(x); X = [p for p, _ in T] + [half]; Y = [q for _, q in T] + [corner]; from scipy.interpolate import PchipInterpolator; return PchipInterpolator(X, Y)(np.clip(a, 0, half))
def mouth_lines():
    """The closed lines of points round the mouth: 0 out on the skin, 3 the lips' edge, 8 where they meet, then inside."""
    LIP = LAY("lips_solid"); on = {i for k in LIP for i in BASE_F[k]}; R = rims(LIP); front = max(R, key=lambda x: BASE_V[x, 2].mean()); return rings(front, on, 11)
def lips(P, F):
    """Draws the lips' edge along its curve, with its bow; sets how full they are and closes them. Moves of all points (mm)."""
    R = mouth_lines(); L = F["lips"]; m8 = [v for v in R[8] if abs(P[v, 0]) < .8]; stom = P[m8].mean(0); fixed = {}
    for k, share in ((3, 1.0), (5, .50), (7, .13), (8, -.035)):
        e = P[R[k]]; hw = np.abs(e[:, 0]).max(); w = L["half"] * (1 - .022 * (k - 3)); cy = e[np.abs(e[:, 0]).argmax(), 1]; up = e[:, 1] > np.interp(np.abs(e[:, 0]), [0, hw], [stom[1], cy]); x = e[:, 0] * w / hw; a = np.abs(x) * L["half"] / w; yl = stom[1] + curve(L["line"], L["half"], L["corner"], a); yu, yd = (stom[1] + curve(L[n], L["half"], L["corner"], a) for n in ("upper", "lower")); y = np.where(up, yl + (yu - yl) * share, yl + (yd - yl) * share); c = np.clip(1 - (a / L["half"]) ** 2, 0, 1); z = np.where(up, L["full"][0], L["full"][1]) * np.sin(np.pi * np.clip(share * .9 + .05, 0, 1)) * c
        if k == 8: z = z + np.where(up, stom[2] - e[:, 2], stom[2] - e[:, 2]) * .5 * c
        for v, a_, b_, c_ in zip(R[k], x, y, z): fixed[v] = np.array([a_ - P[v, 0], b_ - P[v, 1], c_])
    ed = np.array(R[8])
    for r in R[9:]:
        for v in r: d = np.linalg.norm(P[ed] - P[v], axis=1); w = np.exp(-(d / 2.5) ** 2) + 1e-9; fixed[v] = (np.array([fixed[i] for i in ed]) * w[:, None]).sum(0) / w.sum()
    on = (np.abs(P[:N_, 0]) < 46) & (P[:N_, 1] < stom[1] + 22) & (P[:N_, 1] > stom[1] - 30) & (P[:N_, 2] > stom[2] - 24); ids, d = settle(P, fixed, set(np.where(on)[0].tolist()) | set(fixed)); D_ = np.zeros_like(P); D_[ids] = d; return D_
def push(P, D_, at, r, by, n=None):
    """A soft push of everything within `r` of `at`, the same on both sides."""
    for s in (1, -1):
        if s < 0 and abs(at[0]) < .5: break
        w = np.exp(-(((P - np.array([at[0] * s, at[1], at[2]])) / r) ** 2).sum(1)); D_ += w[:, None] * np.array([by[0] * s, by[1], by[2]])
def sculpt(P0, who, head):
    """P0: the body at rest (m), `head`: how much each point belongs to the head. Returns moves (m) and the shut eyes' moves (m)."""
    F = FACE[who]; P = P0 * 1000.; D_ = np.zeros_like(P); el = {s: group(f"helper-{n}-eye") for s, n in ((1, "l"), (-1, "r"))}; c = {s: (P[g].max(0) + P[g].min(0)) / 2 for s, g in el.items()}; r0 = np.ptp(P[el[1]][:, 1]) / 2; EYE = c[1]
    def y(d): return EYE[1] - d
    on = (head > .5)[:, None]
    if who == "man":
        push(P, D_, (56, y(28), EYE[2] - 22), 17, (1.6, 0, 1.2)); push(P, D_, (47, y(58), EYE[2] - 20), 15, (-1.6, 0, -1.0)); push(P, D_, (52, y(88), EYE[2] - 44), 20, (2.6, -1.0, 0)); push(P, D_, (0, y(104), EYE[2] + 24), 17, (0, 0, 3.0)); push(P, D_, (0, y(89), EYE[2] + 24), 8, (0, 0, -.8)); push(P, D_, (0, y(42), EYE[2] + 43), 8, (0, .8, -1.6)); push(P, D_, (24, y(-17), EYE[2] + 18), 12, (0, -1.0, 2.0)); push(P, D_, (41, y(-15), EYE[2] + 10), 12, (.3, -.8, 1.7)); push(P, D_, (15, y(-2), EYE[2] + 12), 9, (0, 0, -1.0))
    else:
        push(P, D_, (54, y(26), EYE[2] - 18), 17, (1.3, .6, 1.5)); push(P, D_, (45, y(60), EYE[2] - 18), 16, (-2.6, 0, -.8)); push(P, D_, (46, y(80), EYE[2] - 40), 18, (-2.4, 0, 0)); push(P, D_, (0, y(91), EYE[2] + 24), 14, (0, 0, 2.6)); push(P, D_, (0, y(79), EYE[2] + 24), 7, (0, 0, -.9)); push(P, D_, (12, y(33), EYE[2] + 24), 7, (-.6, 0, 0))
    D_ *= on; P = P + D_; shut = np.zeros_like(P)
    # ---- lids
    for s in (1, -1):
        E = Eye(P, s, F, c[s]); fx = E.place(P); ar = E.area(P); ids, d = settle(P, fx, ar | set(fx)); Q = P.copy(); Q[ids] += d
        # (no skin inside the ball)
        q = Q[ids] - E.c; l = np.linalg.norm(q, axis=1); near = (l < F["r"] + .4) & (q[:, 2] > 1); Q[ids] = np.where(near[:, None], E.c + q / l[:, None] * (F["r"] + .4), Q[ids]); g = el[s]; Q[g] = E.c + (P[g] - c[s]) / r0 * F["r"]
        # a fold over the upper lid
        up, k = F["crease"]; e = Q[ids] - E.c; x = e[:, 0] * s; t = np.clip((x - F["inner"][0]) / (F["outer"][0] - F["inner"][0]), 0, 1); yu, _ = E.lids(t); h = e[:, 1] - yu; w = np.sin(np.pi * np.clip(t * .92 + .04, 0, 1)) ** .6 * (e[:, 2] > 2); line = up * (.55 + .45 * bow(t, .52, .6)); Q[ids, 2] += (-k * np.exp(-((h - line) / 1.5) ** 2) + .55 * np.exp(-((h - line - 3.2) / 2.2) ** 2) + .25 * np.exp(-((h - line + 2.6) / 1.6) ** 2)) * w
        # lashes go with the edge they grow from
        for nm in ("1", "2"):
            g2 = group(f"helper-{'l' if s > 0 else 'r'}-eyelashes-{nm}"); ed = np.array(E.R[0]); dv = Q[ed] - P[ed]
            for v in g2: w_ = np.exp(-(np.linalg.norm(P[ed] - P[v], axis=1) / 2.2) ** 2) + 1e-9; Q[v] += (dv * w_[:, None]).sum(0) / w_.sum()
        # shut: the upper lid comes down over the ball
        fx2 = E.place(P, 1.0); fx2 = {v: P[v] + m - Q[v] for v, m in fx2.items()}; ids2, d2 = settle(Q, fx2, ar | set(fx2)); shut[ids2] += d2; q = Q[ids2] + d2 - E.c; l = np.linalg.norm(q, axis=1); near = (l < F["r"] + .9) & (q[:, 2] > 1); shut[ids2] += np.where(near[:, None], q / l[:, None] * (F["r"] + .9 - l)[:, None], 0)
        for nm in ("1", "2"):
            g2 = group(f"helper-{'l' if s > 0 else 'r'}-eyelashes-{nm}"); ed = np.array(E.R[0])
            for v in g2: w_ = np.exp(-(np.linalg.norm(Q[ed] - Q[v], axis=1) / 2.2) ** 2) + 1e-9; shut[v] += (shut[ed] * w_[:, None]).sum(0) / w_.sum()
        D_ += Q - P; P = Q; c[s] = E.c
    d = lips(P, F); D_ += d; return D_ / 1000., shut / 1000.
def lines(P, P0=None):
    """For the paint (mm): how far inside the lips' edge each point lies (less than 0: outside), and how far from the lids' inner edge
    (on the skin round the eye; 25 where that is far away)."""
    P = P * 1000.; R = mouth_lines(); near = lambda pts, ring: np.linalg.norm(P[pts][:, None] - P[np.array(ring)][None], axis=2).min(1); lip = np.full(N_, -99.); inn = [v for r in R[4:] for v in r]; lip[R[3]] = 0; lip[inn] = near(inn, R[3]); out = np.where((np.linalg.norm(P[:N_] - P[R[3]].mean(0), axis=1) < 60))[0]; out = np.setdiff1d(out, inn + R[3]); lip[out] = -near(out, R[3]); lid = np.full(N_, 25.); LID = LAY("eyelids_solid")
    for s in (1, -1):
        L = [x for x in rims(LID) if P[x, 0].mean() * s > 0]; L.sort(key=lambda x: np.ptp(P[x, 0])); r = L[0]; ids = np.where((P[:N_, 0] * s > 0) & (np.linalg.norm(P[:N_] - P[r].mean(0), axis=1) < 45))[0]; lid[ids] = np.minimum(near(ids, r), 25)
    return lip, lid
