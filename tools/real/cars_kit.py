"""Tools for making cars (cars.py): master surfaces that are smooth all over and know their exact normals, sheets of
triangles laid on them, cuts along curves with real gaps and rolled edges, and the round, bent and stuffed parts.
Everything in the car's own room: x to its left, y up, z ahead, metres. Bodies are made for x >= 0 and mirrored later."""
import numpy as np
from scipy.interpolate import CubicSpline

A = np.array
WHOLE = [0] # 1: panels without gaps and rolled edges, each edge exactly on its neighbour's: for the shapes further off, where a gap is thinner than a point of the picture
def lerp(a, b, t): return a + (b - a) * t
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def hinge(x, w):
    """0 before 0, x after it, round the corner over about w"""
    return (x + np.sqrt(x * x + w * w)) / 2
def line(*pts):
    """a smooth curve through points (t, value); straight on beyond its ends"""
    p = A(sorted(pts), float); f = CubicSpline(p[:, 0], p[:, 1], bc_type="natural"); a, b = p[0, 0], p[-1, 0]; da, db = f(a, 1), f(b, 1)
    x = np.linspace(a, b, 3001); y = f(x) # (read from a table: a tenth of the time)
    return lambda t: np.interp(t, x, y) + np.minimum(t - a, 0) * da + np.maximum(t - b, 0) * db
def smax(a, b, r, p=2.4):
    """the larger of two, with a round corner of about r whose curve begins softly (no kink in the mirrored lines)"""
    u, v = np.maximum(a + r, 0), np.maximum(b + r, 0); return np.where((u > 0) & (v > 0), (u ** p + v ** p + 1e-30) ** (1 / p) - r, np.maximum(a, b))
def smin(a, b, r, p=2.4): return -smax(-a, -b, r, p)
def crisp(*pts):
    """straight pieces through points (t, value, w) with the corners rounded over about w: how a pressed panel runs"""
    p = A(pts, float); s = np.diff(p[:, 1]) / np.diff(p[:, 0]); return lambda t: p[0, 1] + s[0] * (t - p[0, 0]) + sum((s[i] - s[i - 1]) * hinge(t - p[i, 0], p[i, 2]) for i in range(1, len(s)))

class Surf:
    """a closed surface: f(x, y, z) is below 0 inside, about the distance near the surface; x comes in as |x|"""
    def __init__(s, f): s.fn = f
    def f(s, P): return s.fn(np.abs(P[..., 0]), P[..., 1], P[..., 2])
    def grad(s, P, e=1e-4): d = np.eye(3).reshape((3,) + (1,) * (P.ndim - 1) + (3,)) * e; F = s.f(np.concatenate([P[None] + d, P[None] - d])); return np.moveaxis((F[:3] - F[3:]) / (2 * e), 0, -1)
    def normal(s, P): return unit(s.grad(P, 4e-4))
    def settle(s, P, n=4):
        for _ in range(n): g = s.grad(P); P = P - g * (s.f(P) / np.maximum((g * g).sum(-1), 1e-9))[..., None]
        return P
    def shoot(s, C, D, T=3.0):
        """from inside outwards to the surface"""
        D = unit(D); lo, hi = np.zeros(C.shape[:-1]), np.full(C.shape[:-1], T)
        for _ in range(44): m = (lo + hi) / 2; o = s.f(C + D * m[..., None]) > 0; hi = np.where(o, m, hi); lo = np.where(o, lo, m)
        return C + D * hi[..., None]
    def hit(s, O, D, T=3.0, n=240):
        """from outside inwards: the first place met"""
        D = np.broadcast_to(unit(A(D, float)), O.shape); t = np.linspace(0, T, n); F = s.f(O[None] + D[None] * t.reshape((-1,) + (1,) * O.ndim)); i = np.maximum(np.argmax(F < 0, 0), 1); lo, hi = t[i - 1], t[i]
        for _ in range(30): m = (lo + hi) / 2; o = s.f(O + D * m[..., None]) > 0; lo = np.where(o, m, lo); hi = np.where(o, hi, m)
        return O + D * hi[..., None]
    def off(s, d): return Surf(lambda x, y, z: s.fn(x, y, z) - d)
    # curves drawn in a view, laid on the surface
    def side(s, zy, sx=1): p = A(zy, float); return s.hit(np.stack([np.full(len(p), 1.6 * sx), p[:, 1], p[:, 0]], -1), [-sx, 0, 0])
    def top(s, xz): p = A(xz, float); return s.hit(np.stack([p[:, 0], np.full(len(p), 3.4), p[:, 1]], -1), [0, -1, 0], 4)
    def front(s, xy, sz=1): p = A(xy, float); return s.hit(np.stack([p[:, 0], p[:, 1], np.full(len(p), 6.0 * sz)], -1), [0, 0, -sz], 8, 800)

class M:
    """a sheet of triangles: points, normals, faces, places on the sheet of pictures"""
    def __init__(s, V, N, T, uv=None): s.V, s.N, s.T = A(V, float).reshape(-1, 3), A(N, float).reshape(-1, 3), A(T, int).reshape(-1, 3); s.uv = np.zeros((len(s.V), 2)) if uv is None else A(uv, float).reshape(-1, 2); s.thin = False; s.keep = 1. # (thin: lies on something, throws no shade on it; keep: how much more it counts than its like when triangles go)
    def copy(s): return M(s.V.copy(), s.N.copy(), s.T.copy(), s.uv.copy())
    def __add__(s, o): return join([s, o])
    def move(s, d): return M(s.V + A(d, float), s.N, s.T, s.uv)
    def turn(s, R, at=(0, 0, 0)): at = A(at, float); return M((s.V - at) @ R.T + at, s.N @ R.T, s.T if np.linalg.det(R) > 0 else s.T[:, ::-1], s.uv)
    def scale(s, k): k = np.broadcast_to(A(k, float), 3); return M(s.V * k, unit(s.N / k), s.T if np.prod(k) > 0 else s.T[:, ::-1], s.uv)
    def mirror(s): m = s.scale([-1, 1, 1]); m.thin = s.thin; return m
    def lies(s): s.thin = True; return s
    def dear(s, k): s.keep = k; return s
    def flip(s): return M(s.V, -s.N, s.T[:, ::-1], s.uv)
    def use(s, keep):
        """only these faces, and only the points they need"""
        T = s.T[keep]; u, i = np.unique(T, return_inverse=True); return M(s.V[u], s.N[u], i.reshape(-1, 3), s.uv[u])
    def where(s, fn): return s.use(fn(s.V[s.T].mean(1)))
def join(l):
    l = [m for m in l if len(m.T)]
    if not l: return M(np.zeros((0, 3)), np.zeros((0, 3)), np.zeros((0, 3), int))
    n = np.cumsum([0] + [len(m.V) for m in l]); return M(np.concatenate([m.V for m in l]), np.concatenate([m.N for m in l]), np.concatenate([m.T + k for m, k in zip(l, n)]), np.concatenate([m.uv for m in l]))
def rot(axis, a): a, axis = float(a), unit(A(axis, float)); K = A([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K

# ---- sheets on a master surface
def edges(T):
    """each edge once (a < b), which edge each side of a face is, how many faces it has"""
    E = np.stack([T, np.roll(T, -1, 1)], -1).reshape(-1, 2); u, i, c = np.unique(np.sort(E, 1), axis=0, return_inverse=True, return_counts=True); return u, i.reshape(-1, 3), c
def quads(idx, P):
    """a net of points as triangles, each square cut along its shorter way"""
    a, b, c, d = idx[:-1, :-1].ravel(), idx[1:, :-1].ravel(), idx[1:, 1:].ravel(), idx[:-1, 1:].ravel(); s = np.linalg.norm(P[a] - P[c], axis=1) <= np.linalg.norm(P[b] - P[d], axis=1)
    T = np.r_[np.where(s[:, None], np.c_[a, b, c], np.c_[a, b, d]), np.where(s[:, None], np.c_[a, c, d], np.c_[b, c, d])]; ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); return T[ok]
def shell(S, lo, hi, xs, ys, zs, faces="stfb"):
    """the surface as a net: points on a box round it, drawn in towards a smaller box inside it (lo (y, z), hi (x, y, z); x from 0)"""
    lo, hi = A([0, *lo], float), A(hi, float); Q, I = [], []; k = 0
    y, z = np.meshgrid(ys, zs, indexing="ij"); x1, z1 = np.meshgrid(xs, zs, indexing="ij"); x2, y2 = np.meshgrid(xs, ys, indexing="ij"); full = np.full_like
    for f, P, fl in (("s", (full(y, xs[-1]), y, z), 0), ("t", (x1, full(x1, ys[-1]), z1), 1), ("f", (x2, y2, full(x2, zs[-1])), 0), ("b", (x2, y2, full(x2, zs[0])), 1)):
        if f not in faces: continue
        P = np.stack(P, -1); i = np.arange(k, k + P[..., 0].size).reshape(P.shape[:2]); Q.append(P.reshape(-1, 3)); I.append(i.T if fl else i); k += i.size
    Q = np.concatenate(Q); u, inv = np.unique(np.round(Q, 6), axis=0, return_inverse=True); inv = inv.ravel(); C = np.clip(u, lo, hi); P = S.shoot(C, u - C); P[u[:, 0] == 0, 0] = 0
    return M(P, S.normal(P), np.concatenate([quads(inv[i], P) for i in I]))
def cutfaces(T, n, V):
    """faces with new points (or -1) in the middle of their edges"""
    k = (n >= 0).sum(1); out = [T[k == 0]]; t, q = T[k == 3], n[k == 3]; out += [np.c_[t[:, 0], q[:, 0], q[:, 2]], np.c_[q[:, 0], t[:, 1], q[:, 1]], np.c_[q[:, 2], q[:, 1], t[:, 2]], q]
    for j in range(3):
        s = (k == 1) & (n[:, j] >= 0); a, b, c, p = T[s, j], T[s, (j + 1) % 3], T[s, (j + 2) % 3], n[s, j]; out += [np.c_[a, p, c], np.c_[p, b, c]]
        s = (k == 2) & (n[:, j] < 0); a, b, c, p, q = T[s, j], T[s, (j + 1) % 3], T[s, (j + 2) % 3], n[s, (j + 1) % 3], n[s, (j + 2) % 3]; d = np.linalg.norm(V[a] - V[p], axis=1) < np.linalg.norm(V[b] - V[q], axis=1); out += [np.c_[p, c, q], np.where(d[:, None], np.c_[a, b, p], np.c_[a, b, q]), np.where(d[:, None], np.c_[a, p, q], np.c_[b, p, q])]
    return np.concatenate(out)
def refine(m, S, L=None, tol=None, turn=None, most=6, bend=None):
    """cuts long edges in two: longer than L (a number, or a function of places), further than `tol` from the surface, turning more than `turn`, or whose middle looks another way (`bend`) than its ends say"""
    for _ in range(most):
        E, F, c = edges(m.T); a, b = m.V[E[:, 0]], m.V[E[:, 1]]; mid = (a + b) / 2; far = np.linalg.norm(a - b, axis=1); on = np.zeros(len(E), bool)
        if L is not None: on |= far > (L(mid) if callable(L) else L)
        if tol is not None: on |= (np.linalg.norm(S.settle(mid, 2) - mid, axis=1) > tol) & (far > .006)
        if turn is not None: on |= ((m.N[E[:, 0]] * m.N[E[:, 1]]).sum(1) < np.cos(turn)) & (far > .007)
        if bend is not None: o = far > .02; q = np.zeros(len(E)); mm = mid[o]; q[o] = np.linalg.norm(unit(m.N[E[o, 0]] + m.N[E[o, 1]]) - S.normal(S.settle(mm, 2)), axis=1); on |= q > bend
        if not on.any(): break
        # (long thin faces along a round edge may stay, needles may not)
        l = far[F]; big = F[np.arange(len(F)), l.argmax(1)]; on[big[on[F].any(1) & (l.max(1) > 3.2 * np.where(on[F], l, 0).max(1))]] = True; new = np.full(len(E), -1); new[on] = len(m.V) + np.arange(on.sum()); P = S.settle(mid[on], 3); P[mid[on][:, 0] < 1e-9, 0] = 0; V = np.r_[m.V, P]; m = M(V, np.r_[m.N, S.normal(P)], cutfaces(m.T, new[F], V))
    return m
def split(m, g, S, snap=.32):
    """cuts a sheet along g = 0 (g: a function of places): (the part where g < 0, the rest)"""
    if not len(m.T): return m, m
    V, N = m.V.copy(), m.N.copy(); s = g(V)
    if (s < 0).all() or (s >= 0).all(): e = m.use(np.zeros(len(m.T), bool)); return (m, e) if s[0] < 0 else (e, m)
    def root(a, b, sa):
        lo, hi = np.zeros(len(a)), np.ones(len(a))
        for _ in range(16): t = (lo + hi) / 2; q = g(S.settle(lerp(a, b, t[:, None]), 2)); same = (q < 0) == (sa < 0); lo = np.where(same, t, lo); hi = np.where(same, hi, t)
        return S.settle(lerp(a, b, ((lo + hi) / 2)[:, None]), 3)
    E, F, c = edges(m.T); rim = np.zeros(len(V), bool); rim[E[c == 1].ravel()] = True; x = np.nonzero(s[E[:, 0]] * s[E[:, 1]] < 0)[0]
    # points almost on the line are moved onto it
    if len(x):
        a, b = E[x, 0], E[x, 1]; t = s[a] / (s[a] - s[b]); R = root(V[a], V[b], s[a]); best = np.full(len(V), 9.); to = np.full(len(V), -1)
        for v, d in ((a, t), (b, 1 - t)):
            ok = (d < snap) & (~rim[v] | (c[x] == 1)); o = np.argsort(-d[ok]); vv, dd, ii = v[ok][o], d[ok][o], np.nonzero(ok)[0][o]; l = dd < best[vv]; best[vv[l]] = dd[l]; to[vv[l]] = ii[l]
        mv = np.nonzero(to >= 0)[0]; V[mv] = R[to[mv]]; V[mv[m.V[mv, 0] == 0], 0] = 0; N[mv] = S.normal(V[mv]); s = g(V); s[mv] = 0
    x = s[E[:, 0]] * s[E[:, 1]] < 0; new = np.full(len(E), -1); new[x] = len(V) + np.arange(x.sum()); P = root(V[E[x, 0]], V[E[x, 1]], s[E[x, 0]]); P[(V[E[x, 0], 0] == 0) & (V[E[x, 1], 0] == 0), 0] = 0
    s = np.r_[s, np.zeros(len(P))]; V = np.r_[V, P]; N = np.r_[N, S.normal(P)] if len(P) else N; T = m.T; n = new[F]; k = (n >= 0).sum(1); out = [T[k == 0]]
    for j in range(3): # one side cut: through the point across from it; two: a corner comes off
        q = (k == 1) & (n[:, j] >= 0); out += [np.c_[T[q, j], n[q, j], T[q, (j + 2) % 3]], np.c_[n[q, j], T[q, (j + 1) % 3], T[q, (j + 2) % 3]]]
        q = (k == 2) & (n[:, j] < 0); a, b, d, p, r = T[q, j], T[q, (j + 1) % 3], T[q, (j + 2) % 3], n[q, (j + 1) % 3], n[q, (j + 2) % 3]; w = np.linalg.norm(V[a] - V[p], axis=1) < np.linalg.norm(V[b] - V[r], axis=1); out += [np.c_[p, d, r], np.where(w[:, None], np.c_[a, b, p], np.c_[a, b, r]), np.where(w[:, None], np.c_[a, p, r], np.c_[b, p, r])]
    T = np.concatenate(out); o = M(V, N, T); v = s[T]; ins = np.where(np.abs(v).max(1) == 0, g(V[T].mean(1)) < 0, v.min(1) < 0); return o.use(ins), o.use(~ins)
def weld(m):
    """points at one place become one"""
    _, a, i = np.unique(np.round(m.V, 6), axis=0, return_index=True, return_inverse=True); T = i.ravel()[m.T]; return M(m.V[a], m.N[a], T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])], m.uv[a])
def score(m, S, *lines):
    """edges along lines (functions of places that are 0 there), so that a pressed crease runs clean and not in steps"""
    for g in lines: m = weld(join(split(m, g, S)))
    return m
def fit(m, d, S, k=1.7, least=.009):
    """smaller faces where a cut's line turns a corner (d.p: its points)"""
    p = d.p; l = np.linalg.norm(np.roll(p, -1, 0) - p, axis=1); l = np.minimum(l, np.roll(l, 1)); ok = l < .06
    if not ok.any(): return m
    p, l = p[ok], np.maximum(l[ok], least)
    def L(P): q = np.linalg.norm(_at(P, d.view)[:, None] - p[None], axis=2); return np.where((q < np.maximum(1.5 * l, .014)) & (np.abs(d(P)) < .03)[:, None], k * l, 9.).min(1)
    return refine(m, S, L)
def cut(m, d, S, also=None):
    """takes out what lies inside a line (`also`: only where this is below 0)"""
    m = fit(m, d, S); return split(m, d if also is None else lambda P: np.maximum(d(P), also(P)), S)[1]
def true(d, S):
    """a line drawn in a view as a distance on the surface itself: where that runs away from the eye the gap would be too wide"""
    def g(P):
        v = d(P).astype(float); n = np.abs(v) < .02
        if n.any(): Q = P[n]; e = 5e-4; E = np.eye(3)[:, None] * e; F = d(np.concatenate([Q[None] + E, Q[None] - E]).reshape(-1, 3)).reshape(6, -1); G = ((F[:3] - F[3:]) / (2 * e)).T; N = S.normal(Q); G = G - N * (G * N).sum(1, keepdims=True); v[n] /= np.clip(np.linalg.norm(G, axis=1), .1, 1.)
        return v
    return g
def part(m, d, S, h=.0038, also=None):
    """along the curve d = 0 into two panels with a gap: h is half of it, with the rounding of an edge (`rim` takes its r off again: 4 mm stay)"""
    if hasattr(d, "p"): m = fit(m, d, S)
    if also is not None: d0 = d; d = lambda P: np.maximum(d0(P), also(P))
    if WHOLE[0]: return split(m, d, S)
    d = true(d, S); a, b = split(m, lambda P: d(P) + h, S); _, r = split(b, lambda P: d(P) - h, S); return a, r
# ---- curves in a view, as distances
def outline(pts, r=0., n=4):
    """a closed line through corners, each rounded by r (or by its own third number)"""
    out = []; P = [A(p[:2], float) for p in pts]; R = [p[2] if len(p) > 2 else r for p in pts]; K = len(P)
    for i in range(K):
        a, b, c = P[i - 1], P[i], P[(i + 1) % K]; u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); u, v = u / lu, v / lv; ang = np.arccos(np.clip(u @ v, -1, 1)); q = min(R[i] / np.tan(ang / 2) if R[i] else 0, lu * .49, lv * .49)
        if q < 1e-5 or ang > 3.1: out.append(b); continue
        rr = q * np.tan(ang / 2); m = b + unit(u + v) * np.hypot(q, rr); s, e = b + u * q - m, b + v * q - m; w = np.arccos(np.clip(unit(s) @ unit(e), -1, 1))
        for t in np.linspace(0, 1, n + 1): out.append(m + (np.sin((1 - t) * w) * s + np.sin(t * w) * e) / max(np.sin(w), 1e-9))
    return A(out)
VIEW = {"side": (2, 1), "top": (0, 2), "front": (0, 1)}
def _at(P, view): i, j = VIEW[view]; return np.stack([np.abs(P[:, 0]) if i == 0 else P[:, i], P[:, j]], -1)
def inside(pts, view):
    """distance to a closed line drawn in a view (inside: below 0)"""
    p = A(pts, float); q = np.roll(p, -1, 0); e = q - p
    def d(P):
        X = _at(P, view); w = X[:, None] - p[None]; t = np.clip((w * e).sum(-1) / np.maximum((e * e).sum(-1), 1e-12), 0, 1); r = np.sqrt((((w - e * t[..., None])) ** 2).sum(-1)).min(1)
        c = (p[:, 1] <= X[:, 1:2]) != (q[:, 1] <= X[:, 1:2]); xx = p[:, 0] + (X[:, 1:2] - p[:, 1]) / np.where(np.abs(e[:, 1]) < 1e-12, 1e-12, e[:, 1]) * e[:, 0]; return np.where(((X[:, :1] < xx) & c).sum(1) % 2 == 1, -r, r)
    d.p, d.view = p, view; return d
def along(pts, view):
    """distance to an open line drawn in a view, straight on beyond its ends; below 0 on its left"""
    p = A(pts, float); p = np.r_[[p[0] + unit(p[0] - p[1]) * 9], p[1:-1], [p[-1] + unit(p[-1] - p[-2]) * 9]]; e = p[1:] - p[:-1]
    def d(P):
        X = _at(P, view); w = X[:, None] - p[None, :-1]; t = np.clip((w * e).sum(-1) / np.maximum((e * e).sum(-1), 1e-12), 0, 1); r = np.sqrt((((w - e * t[..., None])) ** 2).sum(-1)); k = r.argmin(1); a = np.arange(len(X)); return np.where(e[k, 0] * w[a, k, 1] - e[k, 1] * w[a, k, 0] > 0, -1, 1) * r[a, k]
    d.p, d.view = p[1:-1], view; return d
def even(p, step=.02, closed=False):
    p = A(p, float); p = np.r_[p, p[:1]] if closed else p; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; n = max(6 if closed else 2, int(round(s[-1] / step)) + (0 if closed else 1)); t = np.linspace(0, s[-1], n, endpoint=not closed); return np.stack([np.interp(t, s, p[:, k]) for k in range(p.shape[1])], -1)
def smooth(pts, step=.02):
    """a smooth line through points (2 or 3 numbers each), a point every `step`"""
    p = A(pts, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1) ** .5)]; return even(CubicSpline(t, p)(np.linspace(0, t[-1], 400)), step)
# ---- edges
def border(m, also=None):
    """the open edges (not the middle of the car): from, to"""
    T = m.T; E = np.stack([T, np.roll(T, -1, 1)], -1).reshape(-1, 2); _, i, c = np.unique(np.sort(E, 1), axis=0, return_inverse=True, return_counts=True); E = E[c[i.ravel()] == 1]; E = E[~((m.V[E[:, 0], 0] < 1e-6) & (m.V[E[:, 1], 0] < 1e-6))]; return E if also is None else E[also(m.V[E].mean(1))]
def calm(m, tol=.0005, far=.13, keep=None):
    """fewer points along the open edges where these run straight (`keep`: places to leave alone)"""
    if WHOLE[0]: return m
    V, T = m.V, m.T.copy(); of = [set() for _ in V]; live = np.ones(len(T), bool); [of[v].add(i) for i, t in enumerate(T.tolist()) for v in t]; E = np.stack([T, np.roll(T, -1, 1)], -1).reshape(-1, 2); _, i, c = np.unique(np.sort(E, 1), axis=0, return_inverse=True, return_counts=True); E = E[c[i.ravel()] == 1]; nxt, pre = {}, {}; bad = set()
    for a, b in E.tolist():
        if a in nxt: bad.add(a)
        if b in pre: bad.add(b)
        nxt[a] = b; pre[b] = a
    hold = set() if keep is None else set(np.nonzero(keep(V))[0].tolist()); fn = lambda t: np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]])
    for lim in (.02, .05, far):
        for v in list(nxt):
            if v not in nxt or v not in pre or v in bad or v in hold: continue
            p, n = pre[v], nxt[v]
            if p in bad or n in bad or p == n or nxt.get(n) == p or (V[v, 0] < 1e-6) != (V[p, 0] < 1e-6 and V[n, 0] < 1e-6): continue
            d = V[n] - V[p]; l = np.linalg.norm(d)
            if l > lim or l < 1e-9 or np.linalg.norm(V[v] - V[p] - d * np.clip((V[v] - V[p]) @ d / (l * l), 0, 1)) > tol: continue
            for to in ((p, n) if np.linalg.norm(V[v] - V[p]) < np.linalg.norm(V[v] - V[n]) else (n, p)):
                ts = [t for t in of[v]]; ok = True; new = []
                for t in ts:
                    a = T[t].copy()
                    if to in a: continue
                    f0 = fn(a); a[a == v] = to; f1 = fn(a); w = max(np.linalg.norm(V[a[i]] - V[a[i - 1]]) for i in range(3))
                    if np.linalg.norm(f1) < .12 * w * w * .5 or f0 @ f1 < .8 * np.linalg.norm(f0) * np.linalg.norm(f1): ok = False; break
                    new.append((t, a))
                if not ok: continue
                # (the two may not touch one another anywhere else)
                ring = lambda q: {x for t in of[q] for x in T[t].tolist()} - {q}
                if len(ring(v) & ring(to)) != 1: continue
                for t in ts:
                    if to in T[t]: live[t] = False; [of[x].discard(t) for x in T[t].tolist()]
                for t, a in new: T[t] = a; of[to].add(t)
                of[v] = set(); nxt[p] = n; pre[n] = p; del nxt[v], pre[v]; break
    return M(V, m.N, T[live], m.uv).use(np.ones(int(live.sum()), bool))
def rims(m, E):
    """the points on open edges: which, the way out of the sheet there (longer round a corner), where each stands in the list"""
    V, N = m.V, m.N; o = unit(np.cross(unit(V[E[:, 1]] - V[E[:, 0]]), N[E].mean(1))); acc = np.zeros_like(V); np.add.at(acc, E[:, 0], o); np.add.at(acc, E[:, 1], o); u = np.unique(E); n = N[u]; a = acc[u]; a = a - n * (a * n).sum(1, keepdims=True); a[V[u, 0] < 1e-6, 0] = 0; a = unit(a)
    pos = np.full(len(V), -1); pos[u] = np.arange(len(u)); k = np.full(len(u), 1.)
    for j in (0, 1): np.minimum.at(k, pos[E[:, j]], (o * a[pos[E[:, j]]]).sum(1))
    return u, a / np.clip(k, .6, 1)[:, None], pos
def rim(m, r=.0018, depth=.014, n=1, flange=0., also=None, down=None):
    """rolls a sheet's open edges inwards and closes the gap's side; `flange`: a ledge under the neighbour; `down`: which way in"""
    E = border(m, also)
    if not len(E) or WHOLE[0]: return m
    u, o, pos = rims(m, E); P, N = m.V[u], m.N[u]; D = -N if down is None else np.broadcast_to(unit(A(down, float)), N.shape); rows, nor = [], []
    for a in np.linspace(0, np.pi / 2, n + 1)[1:]: rows.append(P + o * r * np.sin(a) - N * r * (1 - np.cos(a))); nor.append(unit(N * np.cos(a) + unit(o) * np.sin(a)))
    rows.append(rows[-1] + D * depth); nor.append(unit(o)); K = len(u); b = len(m.V); V, NN, T = [m.V, *rows], [m.N, *nor], [m.T]; pa, pb = pos[E[:, 0]], pos[E[:, 1]]; A0, B0 = E[:, 0], E[:, 1]
    for i in range(len(rows)): A1, B1 = b + i * K + pa, b + i * K + pb; T += [np.c_[A0, A1, B0], np.c_[B0, A1, B1]]; A0, B0 = A1, B1
    if flange: i = len(rows); V += [rows[-1], rows[-1] + unit(o) * flange]; NN += [N, N]; A0, B0, A1, B1 = b + i * K + pa, b + i * K + pb, b + (i + 1) * K + pa, b + (i + 1) * K + pb; T += [np.c_[A0, A1, B0], np.c_[B0, A1, B1]]
    V = np.concatenate(V); uv = np.zeros((len(V), 2)); uv[:len(m.V)] = m.uv; uv[b + (len(rows) - 2) * K:b + (len(rows) - 1) * K, 0] = .22; uv[b + (len(rows) - 1) * K:, 0] = .9; return M(V, np.concatenate(NN), np.concatenate(T), uv)
def thick(m, r=.0025, depth=.05, down=(-1, 0, 0), n=2):
    """a sheet with a back: (outside with its rolled edge, the back)"""
    D = unit(A(down, float)); u, o, _ = rims(m, border(m)); V = m.V + D * depth; V[u] = m.V[u] + o * r - m.N[u] * r + D * depth; return rim(m, r, depth, n, down=down), M(V, -m.N, m.T[:, ::-1])
def back(m, d):
    """the same sheet seen from inside, d further in"""
    return M(m.V - m.N * d, -m.N, m.T[:, ::-1])

# ---- parts
def grid(P, uv=None, flip=False, wrap=(False, False)):
    """a net of points (rows, columns) as a smooth sheet; it shows the side from which the rows run on to the right of the columns; `flip`: the other"""
    P = A(P, float); a, b = P.shape[:2]; I = np.arange(a * b).reshape(a, b); du = np.gradient(P, axis=0) if not wrap[0] else np.roll(P, -1, 0) - np.roll(P, 1, 0); dv = np.gradient(P, axis=1) if not wrap[1] else np.roll(P, -1, 1) - np.roll(P, 1, 1); N = np.cross(du, dv)
    # (a net that closes to a point has no way across there: the neighbour's is taken)
    bad = np.linalg.norm(N, axis=-1) < 1e-10
    if bad.any(): N[0][bad[0]] = N[1][bad[0]]; N[-1][bad[-1]] = N[-2][bad[-1]]; N[:, 0][bad[:, 0]] = N[:, 1][bad[:, 0]]; N[:, -1][bad[:, -1]] = N[:, -2][bad[:, -1]]
    if wrap[0]: I = np.r_[I, I[:1]]
    if wrap[1]: I = np.c_[I, I[:, :1]]
    V = P.reshape(-1, 3); m = M(V, unit(N).reshape(-1, 3), quads(I, V), None if uv is None else A(uv).reshape(-1, 2)); return m.flip() if flip else m
def creased(m, ang=.6):
    """normals from the faces themselves: smooth across blunt edges, sharp across others"""
    V, T = m.V, m.T; _, inv = np.unique(np.round(V, 6), axis=0, return_inverse=True); inv = inv.ravel(); fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-12; T, fn = T[ok], fn[ok]; un = unit(fn); c = T.ravel(); f = np.repeat(np.arange(len(T)), 3); g = inv[c]; o = np.argsort(g, kind="stable"); st = np.r_[0, np.nonzero(np.diff(g[o]))[0] + 1, len(o)]; N = np.zeros((len(c), 3)); cs = np.cos(ang)
    for a, b in zip(st[:-1], st[1:]): j = o[a:b]; q = un[f[j]]; N[j] = ((q @ q.T) > cs) @ fn[f[j]]
    N = unit(N); _, first, i = np.unique(np.c_[np.round(V[c], 6), np.round(N, 3), np.round(m.uv[c], 5)], axis=0, return_index=True, return_inverse=True); return M(V[c][first], N[first], i.reshape(-1, 3), m.uv[c][first])
def corners(sec, ring, ang):
    """a section's points with their normals, a sharp corner twice; which points a stretch between two runs from and to"""
    k = len(sec); a = np.arange(k if ring else k - 1); b = (a + 1) % k; d = sec[b] - sec[a]; n = unit(np.c_[d[:, 1], -d[:, 0]]); l = np.linalg.norm(d, axis=1); P, N, F, T = [], [], [], []; last = first = None
    for i in range(k):
        pre = (i - 1) % k if ring or i else None; nxt = i if ring or i < k - 1 else None
        if pre is not None and nxt is not None and n[pre] @ n[nxt] > np.cos(ang): j = (len(P), len(P)); P.append(sec[i]); N.append(unit(n[pre] / max(l[pre], 1e-6) + n[nxt] / max(l[nxt], 1e-6)))
        else:
            j = [None, None]
            for q, e in enumerate((pre, nxt)):
                if e is not None: j[q] = len(P); P.append(sec[i]); N.append(n[e])
        T.append(j[0]); F.append(j[1])
    return A(P), A(N), A([F[i] for i in a]), A([T[i] for i in b])
def sweep(path, sec, up=(0, 1, 0), closed=False, ring=True, caps=True, size=None, ang=.6):
    """a section (its own right, its own up; anticlockwise as one looks back along the path) drawn along a path; `ring`: it is closed"""
    P, sec = A(path, float), A(sec, float)
    n = len(P); t = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0)); U = np.broadcast_to(A(up, float), P.shape); U = unit(U - t * (U * t).sum(1, keepdims=True)); W = np.cross(U, t); s = np.ones((n, 2)) if size is None else np.broadcast_to(A(size, float).reshape(n, -1), (n, 2))
    Q, M_, f0, f1 = corners(sec, ring, ang); k = len(Q); V = P[:, None] + W[:, None] * (Q[None, :, :1] * s[:, None, :1]) + U[:, None] * (Q[None, :, 1:] * s[:, None, 1:]); N = W[:, None] * (M_[None, :, :1] / s[:, None, :1]) + U[:, None] * (M_[None, :, 1:] / s[:, None, 1:]); e = unit(np.roll(V, -1, 0) - np.roll(V, 1, 0) if closed else np.gradient(V, axis=0)); N = unit(unit(N) - e * (unit(N) * e).sum(-1, keepdims=True))
    a = np.arange(n if closed else n - 1); b = (a + 1) % n; I = lambda r, c: (r[:, None] * k + c[None]).ravel(); p, q, r, u = I(a, f0), I(a, f1), I(b, f1), I(b, f0); V = V.reshape(-1, 3); N = N.reshape(-1, 3); T = np.r_[np.c_[p, q, r], np.c_[p, r, u]]; m = M(V, N, T)
    if caps and not closed and ring:
        c = [m]; g = len(sec); i = np.arange(g)
        for r, sg in ((0, -1), (n - 1, 1)): v = P[r] + W[r] * sec[:, :1] * s[r, 0] + U[r] * sec[:, 1:] * s[r, 1]; v = np.r_[v, v.mean(0)[None]]; c.append(M(v, np.broadcast_to(t[r] * sg, v.shape), np.c_[np.full(g, g), i, (i + 1) % g] if sg > 0 else np.c_[np.full(g, g), (i + 1) % g, i]))
        m = join(c)
    return m
def circle(r, n=10, a0=0., a1=2 * np.pi, ry=None): a = np.linspace(a0, a1, n, endpoint=a1 - a0 < 6.28); return np.c_[np.cos(a) * r, np.sin(a) * (ry or r)]
def tube(path, r, n=8, closed=False, caps=True, up=(0, 1, 0)):
    p = A(path, float); d = unit(np.gradient(p, axis=0)); up = A(up, float)
    if np.abs(d @ up).max() > .95: up = A([1, 0, 0.]) if np.abs(d[:, 0]).max() < .9 else A([0, 0, 1.])
    return sweep(p, circle(r, n), up, closed, True, caps, ang=1.2 if n > 5 else .5)
def lathe(prof, n=32, at=(0, 0, 0), axis=(1, 0, 0), ang=.5, part=None):
    """a profile (how far along the axis, how far from it) turned round the axis; it shows the side on the left of its way"""
    ax = unit(A(axis, float)); e = unit(np.cross(ax, [0, 1, 0.]) if abs(ax[1]) < .9 else np.cross(ax, [1, 0, 0.])); g = np.cross(ax, e); Q, N, f0, f1 = corners(A(prof, float), False, ang); a = np.linspace(0, 2 * np.pi, n, endpoint=False) if part is None else np.linspace(part[0], part[1], n); d = np.cos(a)[:, None] * e + np.sin(a)[:, None] * g; k = len(Q)
    V = A(at, float) + (Q[None, :, :1] * ax + Q[None, :, 1:] * d[:, None]); N = -(N[None, :, :1] * ax + N[None, :, 1:] * d[:, None]); r0 = np.arange(n if part is None else n - 1); r1 = (r0 + 1) % n; I = lambda r, c: (r[:, None] * k + c[None]).ravel(); p, q, r, u = I(r0, f0), I(r0, f1), I(r1, f1), I(r1, f0); T = np.r_[np.c_[p, r, q], np.c_[p, u, r]]; V = V.reshape(-1, 3); ar = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1); return M(V, unit(N).reshape(-1, 3), T[ar > 1e-9])
def slab(size, at):
    """a plain box"""
    s = A(size, float) / 2; V, N, T = [], [], []
    for k in range(3):
        for g in (1, -1): i, j = (k + 1) % 3, (k + 2) % 3; n = np.zeros(3); n[k] = g; b = len(V); V += [A(at) + A([{k: g, i: u, j: v}[e] * s[e] for e in range(3)]) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; N += [n] * 4; T += [(b, b + 1, b + 2), (b, b + 2, b + 3)] if g > 0 else [(b, b + 2, b + 1), (b, b + 3, b + 2)]
    return M(V, N, T)
def rbox(size, r=.01, n=(1, 1, 1), seg=2, warp=None, at=(0, 0, 0), ang=.6):
    """a box with round edges, n: how often each side is parted, warp: bends its points"""
    s = A(size, float) / 2; r = min(r, *(s * .999)); lines = []
    for k in range(3): c = s[k] - r; o = c + r * np.tan(np.linspace(0, np.pi / 4, seg + 1)[1:]); lines.append(np.r_[-o[::-1], np.linspace(-c, c, n[k] + 1), o])
    Q, I, b = [], [], 0
    for k in range(3):
        for sg in (1, -1): i, j = (k + 1) % 3, (k + 2) % 3; u, v = np.meshgrid(lines[i], lines[j], indexing="ij"); q = np.zeros(u.shape + (3,)); q[..., k] = sg * s[k]; q[..., i] = u; q[..., j] = v; d = np.arange(b, b + u.size).reshape(u.shape); Q.append(q.reshape(-1, 3)); I.append(d if sg > 0 else d.T); b += u.size
    u, inv = np.unique(np.round(np.concatenate(Q), 7), axis=0, return_inverse=True); inv = inv.ravel(); c = np.clip(u, -(s - r), s - r); P = c + unit(u - c) * r; P = warp(P) if warp else P; T = np.concatenate([quads(inv[i], P) for i in I]); return creased(M(P + A(at, float), P * 0, T), ang)
def flat(pts, holes=()):
    """a flat outline (2 numbers a point) filled with triangles"""
    import bpy; from mathutils.geometry import delaunay_2d_cdt; from mathutils import Vector; P, E = [], []
    for l in (pts, *holes): k = len(P); P += [Vector((float(p[0]), float(p[1]))) for p in l]; E += [(k + i, k + (i + 1) % len(l)) for i in range(len(l))]
    v, _, f, *_ = delaunay_2d_cdt(P, E, [], 2 if holes else 1, 1e-7); v = A([[a.x, a.y] for a in v]); f = A([list(t) for t in f], int); a, b = v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]; return v, np.where((a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0] > 0)[:, None], f, f[:, ::-1])
def plate(pts, h, at, right, up, bevel=.002, backside=False, uv=None):
    """a flat piece h thick with a small chamfer, standing out of `at` along right x up"""
    r, u = unit(A(right, float)), unit(A(up, float)); n = np.cross(r, u); at = A(at, float); p = A(pts, float); p = p if (p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]).sum() > 0 else p[::-1]
    e = np.roll(p, -1, 0) - np.roll(p, 1, 0); q = p - unit(np.c_[e[:, 1], -e[:, 0]]) * bevel; v, f = flat(q); to = lambda x, z: at + x[:, :1] * r + x[:, 1:] * u + n * z; k = len(p); lo, hi = p.min(0), p.max(0)
    T = [M(to(v, h), np.broadcast_to(n, (len(v), 3)), f, None if uv is None else np.c_[lerp(uv[0], uv[2], (v[:, 0] - lo[0]) / (hi[0] - lo[0])), lerp(uv[1], uv[3], (v[:, 1] - lo[1]) / (hi[1] - lo[1]))])]
    V = np.r_[to(q, h), to(p, h - bevel), to(p, 0.)]; i = np.arange(k); j = (i + 1) % k; F = np.concatenate([np.r_[np.c_[i + s, i + s + k, j + s], np.c_[j + s, i + s + k, j + s + k]] for s in (0, k)]); T.append(creased(M(V, V * 0, F), .5))
    if backside: T.append(M(to(v, 0.), np.broadcast_to(-n, (len(v), 3)), f[:, ::-1]))
    return join(T)
def strip(S, pts, w, h, n=5, closed=False, sink=.001, taper=0.):
    """a bright strip lying on a surface along points on it: a flat arch w wide and h high; `taper`: over how many points it runs out at its ends"""
    P = A(pts, float); a = np.linspace(0, np.pi, n); sec = np.c_[np.cos(a) * w / 2, np.sin(a) ** .7 * h - sink]; size = None
    if taper: s = np.arange(len(P)); k = np.clip(np.minimum(s, len(P) - 1 - s) / taper, .04, 1) ** .5; size = np.c_[k, k]
    return sweep(P, sec, S.normal(P), closed, ring=False, size=size, ang=1.0 if n > 4 else .5).lies()
def mould(S, pts, w, h, sink=.003, ends=True):
    """a moulding along points on a surface: even in height, with round edges and cut ends"""
    P = A(pts, float); return sweep(P, [(w / 2, -sink), (w / 2, h * .45), (w * .42, h * .85), (w * .30, h), (-w * .30, h), (-w * .42, h * .85), (-w / 2, h * .45), (-w / 2, -sink)], S.normal(P), ang=.75, caps=ends).lies()
def patch(S, view, box, n=(2, 2), off=.0015, uv=(0, 0, 1, 1), sign=1, turn=0.):
    """a picture laid on a surface: box = (from, from, to, to) in the view, uv = the same corners on the sheet of pictures"""
    a, b = np.meshgrid(np.linspace(box[0], box[2], n[0] + 1), np.linspace(box[1], box[3], n[1] + 1), indexing="ij"); q = np.c_[a.ravel(), b.ravel()]
    if turn: c = A([box[0] + box[2], box[1] + box[3]]) / 2; k = np.cos(turn), np.sin(turn); q = (q - c) @ A([[k[0], k[1]], [-k[1], k[0]]]) + c
    P = S.side(q, sign) if view == "side" else S.front(q, sign) if view == "front" else S.top(q); N = S.normal(P); U, W = np.meshgrid(np.linspace(uv[0], uv[2], n[0] + 1), np.linspace(uv[1], uv[3], n[1] + 1), indexing="ij"); P = P + N * off; T = quads(np.arange(len(P)).reshape(n[0] + 1, n[1] + 1), P); f = np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]]) @ N[T[0, 0]]; return M(P, N, T if f > 0 else T[:, ::-1], np.c_[U.ravel(), W.ravel()]).lies()
