"""The townspeople's hair, lock by lock: every lock is a line that starts in the scalp and goes where that cut has it (combed to the
side, to a knot, into a braid) or hangs as a soft rope that lies on shoulders and chest (`hang`, after cast_hair.py); each becomes one
or two ribbons, which the page draws as many hairs (`folk/look.ts`). folk.py calls grow(D, H): D: folk_wear.py's Tailor, dressed, H:
folk_people.py's hair. Nothing of it goes into the head, the neck or the clothes: all lines are kept off by the distance to them."""
import ctypes, subprocess, tempfile, numpy as np
from folk_wear import *
C_ = r"""
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef float F; typedef struct { F o[3], h; int n[3]; const F *d; } Grid;
static F at(const Grid *g, const F *p, F *gr) { F q[3], f[3]; int i[3]; for (int a = 0; a < 3; a++) { q[a] = (p[a] - g->o[a]) / g->h; if (q[a] < 1 || q[a] > g->n[a] - 3) return 1e9f; i[a] = (int)q[a]; f[a] = q[a] - i[a]; }
  int sy = g->n[2], sx = g->n[1] * g->n[2]; const F *b = g->d + i[0] * sx + i[1] * sy + i[2]; F c[8]; for (int k = 0; k < 8; k++) c[k] = b[(k & 1) * sx + ((k >> 1) & 1) * sy + (k >> 2)];
  #define L(a,b,t) ((a) + ((b) - (a)) * (t))
  F x00 = L(c[0], c[1], f[0]), x10 = L(c[2], c[3], f[0]), x01 = L(c[4], c[5], f[0]), x11 = L(c[6], c[7], f[0]), y0 = L(x00, x10, f[1]), y1 = L(x01, x11, f[1]);
  if (gr) { gr[2] = y1 - y0; gr[1] = L(x10 - x00, x11 - x01, f[2]); F z00 = L(c[0], c[4], f[2]), z10 = L(c[2], c[6], f[2]), z01 = L(c[1], c[5], f[2]), z11 = L(c[3], c[7], f[2]); gr[0] = L(z01 - z00, z11 - z10, f[1]); F l = sqrtf(gr[0] * gr[0] + gr[1] * gr[1] + gr[2] * gr[2]) + 1e-9f; for (int a = 0; a < 3; a++) gr[a] /= l; } return L(y0, y1, f[2]); }
/* the nearest place of a triangle to p: its shares of the three corners */
static F tri(const F *p, const F *a, const F *b, const F *c, F *w) { F ab[3], ac[3], ap[3]; for (int i = 0; i < 3; i++) { ab[i] = b[i] - a[i]; ac[i] = c[i] - a[i]; ap[i] = p[i] - a[i]; }
  #define D(u,v) ((u)[0] * (v)[0] + (u)[1] * (v)[1] + (u)[2] * (v)[2])
  F d1 = D(ab, ap), d2 = D(ac, ap), v = 0, t = 0; F bp[3], cp[3]; for (int i = 0; i < 3; i++) { bp[i] = p[i] - b[i]; cp[i] = p[i] - c[i]; } F d3 = D(ab, bp), d4 = D(ac, bp), d5 = D(ab, cp), d6 = D(ac, cp), vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
  if (d1 <= 0 && d2 <= 0) { v = t = 0; } else if (d3 >= 0 && d4 <= d3) { v = 1; t = 0; } else if (vc <= 0 && d1 >= 0 && d3 <= 0) { v = d1 / (d1 - d3); t = 0; } else if (d6 >= 0 && d5 <= d6) { v = 0; t = 1; } else if (vb <= 0 && d2 >= 0 && d6 <= 0) { v = 0; t = d2 / (d2 - d6); } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { t = (d4 - d3) / ((d4 - d3) + (d5 - d6)); v = 1 - t; } else { F dn = va + vb + vc; if (fabsf(dn) < 1e-20f) dn = 1e-20f; v = vb / dn; t = vc / dn; }
  w[1] = v; w[2] = t; w[0] = 1 - v - t; F s = 0; for (int i = 0; i < 3; i++) { F e = p[i] - a[i] - ab[i] * v - ac[i] * t; s += e * e; } return s; }
/* how far each place of the grid is from the surface, less than 0 inside: exactly up to `reach`, roughly beyond */
void field(const F *P, const F *N, const int *T, int nt, F *d, const F *go, F h, const int *n, F reach) { long all = (long)n[0] * n[1] * n[2]; int sx = n[1] * n[2], sy = n[2]; for (long i = 0; i < all; i++) d[i] = 1e9f;
  for (int q = 0; q < nt; q++) { const F *a = P + T[q * 3] * 3, *b = P + T[q * 3 + 1] * 3, *c = P + T[q * 3 + 2] * 3; int lo[3], hi[3], ok = 1; for (int k = 0; k < 3; k++) { F l = fminf(a[k], fminf(b[k], c[k])) - reach, u = fmaxf(a[k], fmaxf(b[k], c[k])) + reach; lo[k] = (int)ceilf((l - go[k]) / h); hi[k] = (int)floorf((u - go[k]) / h); if (lo[k] < 0) lo[k] = 0; if (hi[k] > n[k] - 1) hi[k] = n[k] - 1; if (lo[k] > hi[k]) ok = 0; } if (!ok) continue;
    for (int x = lo[0]; x <= hi[0]; x++) for (int y = lo[1]; y <= hi[1]; y++) for (int z = lo[2]; z <= hi[2]; z++) { F p[3] = {go[0] + x * h, go[1] + y * h, go[2] + z * h}, w[3], s = tri(p, a, b, c, w), *o = d + (long)x * sx + y * sy + z; s = sqrtf(s); if (s >= fabsf(*o)) continue; F m = 0; for (int k = 0; k < 3; k++) { F nn = 0, at_ = 0; for (int e = 0; e < 3; e++) { nn += N[T[q * 3 + e] * 3 + k] * w[e]; at_ += P[T[q * 3 + e] * 3 + k] * w[e]; } m += nn * (p[k] - at_); } *o = m < 0 ? -s : s; } }
  /* (further off: from its neighbours, in all eight directions) */
  for (int t = 0; t < 8; t++) for (int xx = 0; xx < n[0]; xx++) for (int yy = 0; yy < n[1]; yy++) for (int zz = 0; zz < n[2]; zz++) { int x = t & 1 ? n[0] - 1 - xx : xx, y = t & 2 ? n[1] - 1 - yy : yy, z = t & 4 ? n[2] - 1 - zz : zz; F *o = d + (long)x * sx + y * sy + z, b = *o; if (fabsf(b) < reach * .8f) continue; int at_[3] = {x, y, z}, st[3] = {sx, sy, 1}; for (int k = 0; k < 3; k++) { int j = at_[k] + ((t >> k) & 1 ? 1 : -1); if (j < 0 || j >= n[k]) continue; F v = o[(t >> k) & 1 ? st[k] : -st[k]]; if (fabsf(v) > 1e8f) continue; F u = v < 0 ? v - h : v + h; if (fabsf(u) < fabsf(b)) b = u; } *o = b; } }
/* keeps points `r` off everything */
void keep(F *x, const F *r, int n, const F *gd, const F *go, F gh, const int *gn, int times) { Grid g = {{go[0], go[1], go[2]}, gh, {gn[0], gn[1], gn[2]}, gd}; for (int t = 0; t < times; t++) for (int i = 0; i < n; i++) { F gr[3], d = at(&g, x + i * 3, gr); if (d < r[i]) for (int a = 0; a < 3; a++) x[i * 3 + a] += gr[a] * (r[i] - d); } }
void far_(const F *x, F *d, int n, const F *gd, const F *go, F gh, const int *gn) { Grid g = {{go[0], go[1], go[2]}, gh, {gn[0], gn[1], gn[2]}, gd}; for (int i = 0; i < n; i++) d[i] = at(&g, x + i * 3, 0); }
/* x, o: places now and before; r: how thick; m points a lock; seg: length between two; dir: which way a lock leaves the scalp, stiff: how long it keeps to it (m); pull: a gentle force; face: the face's keep-out (height, half width, front) */
void hang(F *x, F *o, const F *r, int locks, int m, const F *seg, const F *dir, const F *stiff, const F *pull, const F *gd, const F *go, F gh, const int *gn, const F *face, int nface, const F *ball, int nball, int steps, F dt, F keepv, F push, F springy) {
  Grid g = {{go[0], go[1], go[2]}, gh, {gn[0], gn[1], gn[2]}, gd}; int n = locks * m; const F cell = .022f; const int H = 1 << 14; int *head = malloc(H * sizeof(int)), *next = malloc(n * sizeof(int)); F *root = malloc(locks * 3 * sizeof(F)); for (int k = 0; k < locks; k++) memcpy(root + k * 3, x + k * m * 3, 12);
  for (int s = 0; s < steps; s++) { F warm = s < steps * .6f ? 1 : 1 - (s - steps * .6f) / (steps * .4f); F kp = keepv * (.90f + .10f * warm);
    for (int k = 0; k < locks; k++) for (int j = 1; j < m; j++) { int i = k * m + j; for (int a = 0; a < 3; a++) { F v = (x[i * 3 + a] - o[i * 3 + a]) * kp; if (v > .012f) v = .012f; if (v < -.012f) v = -.012f; o[i * 3 + a] = x[i * 3 + a]; x[i * 3 + a] += v + (pull[i * 3 + a] + (a == 1 ? -9.8f : 0)) * dt * dt; } }
    memset(head, -1, H * sizeof(int)); for (int i = 0; i < n; i++) { int c[3]; for (int a = 0; a < 3; a++) c[a] = (int)floorf(x[i * 3 + a] / cell); unsigned h = (c[0] * 73856093u ^ c[1] * 19349663u ^ c[2] * 83492791u) & (H - 1); next[i] = head[h]; head[h] = i; }
    for (int i = 0; i < n; i++) { if (i % m == 0) continue; int c[3]; for (int a = 0; a < 3; a++) c[a] = (int)floorf(x[i * 3 + a] / cell); for (int dx = -1; dx < 2; dx++) for (int dy = -1; dy < 2; dy++) for (int dz = -1; dz < 2; dz++) { unsigned h = ((c[0] + dx) * 73856093u ^ (c[1] + dy) * 19349663u ^ (c[2] + dz) * 83492791u) & (H - 1); for (int q = head[h]; q >= 0; q = next[q]) { if (q <= i || q / m == i / m) continue; F d[3], l = 0; for (int a = 0; a < 3; a++) { d[a] = x[i * 3 + a] - x[q * 3 + a]; l += d[a] * d[a]; } F w = r[i] + r[q]; if (l > w * w || l < 1e-12f) continue; l = sqrtf(l); F k = push * (w - l) / l; int root_ = q % m == 0; for (int a = 0; a < 3; a++) { x[i * 3 + a] += d[a] * k * (root_ ? 1 : .5f); if (!root_) x[q * 3 + a] -= d[a] * k * .5f; } } } }
    for (int it = 0; it < 5; it++) for (int k = 0; k < locks; k++) { F *p = x + k * m * 3; const F *d = dir + k * 3; memcpy(p, root + k * 3, 12); F S = 0;
      for (int j = 1; j < m; j++) { S += seg[k]; F w = S < stiff[k] ? 1 : expf(-(S - stiff[k]) / (stiff[k] * .55f)); w *= .5f * springy; if (w > .004f) for (int a = 0; a < 3; a++) { F t = p[(j - 1) * 3 + a] + d[a] * seg[k]; p[j * 3 + a] += (t - p[j * 3 + a]) * w; } }
      for (int j = 1; j < m - 1; j++) for (int a = 0; a < 3; a++) { F c = (p[(j - 1) * 3 + a] + p[(j + 1) * 3 + a]) * .5f - p[j * 3 + a]; p[j * 3 + a] += c * .10f; }
      for (int j = 1; j < m; j++) { F *a_ = p + (j - 1) * 3, *b = p + j * 3, e[3], l = 0; for (int a = 0; a < 3; a++) { e[a] = b[a] - a_[a]; l += e[a] * e[a]; } l = sqrtf(l) + 1e-9f; F c = (l - seg[k]) / l, w = j == 1 ? 0 : .35f; for (int a = 0; a < 3; a++) { a_[a] += e[a] * c * w; b[a] -= e[a] * c * (1 - w); } }
      for (int j = 1; j < m; j++) { int i = k * m + j; F gr[3], *q = p + j * 3, d_ = at(&g, q, gr); if (d_ < r[i]) { F e = r[i] - d_; if (e > .012f) e = .012f; for (int a = 0; a < 3; a++) q[a] += gr[a] * e; if (it == 4) for (int a = 0; a < 3; a++) o[i * 3 + a] += (q[a] - o[i * 3 + a]) * .35f; }
        F y = q[1]; if (y > face[0] && y < face[(nface - 1) * 3]) { int z = 0; while (z < nface - 2 && y > face[(z + 1) * 3]) z++; F t = (y - face[z * 3]) / (face[(z + 1) * 3] - face[z * 3]), hw = L(face[z * 3 + 1], face[(z + 1) * 3 + 1], t) + r[i] * .8f, zf = L(face[z * 3 + 2], face[(z + 1) * 3 + 2], t); if (q[2] > zf && fabsf(q[0]) < hw) { F e = hw - fabsf(q[0]), up = q[2] - zf; if (up < e && up < .02f) q[2] -= up; else q[0] += (q[0] >= 0 ? 1 : -1) * (e > .006f ? .006f : e); } }
        for (int z = 0; z < nball; z++) { const F *B = ball + z * 6; F u[3], l = 0; for (int a = 0; a < 3; a++) { u[a] = (q[a] - B[a]) / (B[3 + a] + r[i] * .7f); l += u[a] * u[a]; } if (l < 1) { l = sqrtf(l) + 1e-6f; F e = (1 - l) / l; if (e > .5f) e = .5f; for (int a = 0; a < 3; a++) q[a] += (q[a] - B[a]) * e * (a == 2 ? 1 : .6f); } } } } }
  free(head); free(next); free(root); }
"""
def lib():
    d = tempfile.mkdtemp(); open(d + "/h.c", "w").write(C_); subprocess.check_call(["gcc", "-O3", "-march=native", "-ffast-math", "-shared", "-fPIC", d + "/h.c", "-o", d + "/h.so", "-lm"]); return ctypes.CDLL(d + "/h.so")
LIB = lib(); fp = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); ip = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_int)); f32 = lambda a: np.ascontiguousarray(a, np.float32); fl = ctypes.c_float; unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
class Solid:
    """How far every place near the head is from skin and clothes (less than 0: inside)."""
    def __init__(s, v, f, lo, hi, h=.005, reach=.024):
        f = np.asarray(f); t = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) if f.shape[1] == 4 else f; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; n = np.zeros_like(v); c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); [np.add.at(n, t[:, i], c) for i in range(3)]; dim = np.ceil((np.array(hi) - lo) / h).astype(np.int32) + 1; s.d = np.empty(dim, np.float32); s.o, s.n, s.h = np.array(lo, np.float32), dim, h; LIB.field(fp(f32(v)), fp(f32(unit(n))), ip(np.ascontiguousarray(t, np.int32)), len(t), fp(s.d), fp(s.o), fl(h), ip(s.n), fl(reach))
    def off(s, x, r, times=4): X = f32(x.reshape(-1, 3)); R = f32(np.broadcast_to(np.asarray(r, float), x.shape[:-1]).reshape(-1)); LIB.keep(fp(X), fp(R), len(X), fp(s.d), fp(s.o), fl(s.h), ip(s.n), times); return X.reshape(x.shape).astype(float)
    def far(s, x): X = f32(x.reshape(-1, 3)); d = np.empty(len(X), np.float32); LIB.far_(fp(X), fp(d), len(X), fp(s.d), fp(s.o), fl(s.h), ip(s.n)); return d.reshape(x.shape[:-1])
def edge_line(f, up=0, back=0):
    """The hair's edge above or below the eyes (m), from the forehead (0) round to the nape (pi)."""
    return np.interp(f, [0, .30, .55, .75, .92, 1.05, 1.2, 1.5, 1.75, 2.1, 2.6, 3.15], [.0690, .0688, .0655, .0570, .0430, .0180, -.004, -.026, -.034, -.058, -.080, -.084]) + .0016 * np.sin(f * 23 + 1) + .0012 * np.sin(f * 41) + up * smooth(1.2, .5, f) + back * smooth(.3, .65, f) * smooth(1.15, .8, f)
class Head:
    """Where hair can grow: the scalp's points with how far inside the hair's edge each is (m)."""
    def __init__(s, D, H):
        F = D.F; s.D, s.H = D, H; P = F.pose(D.how); s.P, s.k = P, F.k; e = P[group("helper-l-eye")]; g = F.G["head"] if D.how == "sit" else np.eye(3); s.turn = g; s.eye = (P[group("helper-l-eye")].mean(0) + P[group("helper-r-eye")].mean(0)) / 2; hd = P[:N][F.W0[:N, F.names.index("head")] > .95]; q = (hd - s.eye) @ g; s.hc = np.array([0, .035 * s.k, (q[:, 2].min() + np.percentile(q[:, 2], 97)) / 2 - .012]); s.at = lambda x: (np.asarray(x, float) - s.eye) @ g; s.to = lambda q: np.asarray(q, float) @ g.T + s.eye  # (the head's own room: the eyes' middle at 0)
        w = F.W0[:, F.names.index("head")]; f = quads([q for q in BODY if min(w[i] for i in q) > .5]); q = s.at(P[f].mean(1)); f = f[q[:, 1] > -.12 * s.k]; big = np.linalg.norm(sum(target(t) for t in pair("ears/l-ear-scale-incr")), axis=1)[:N]; e = s.at(P[:N][big > .34 * big.max()]); a = s.at(P[:N]); side = np.abs(a[(a[:, 1] > .022 * s.k) & (a[:, 1] < .045 * s.k) & (np.abs(a[:, 2] - s.hc[2]) < .035)][:, 0]).max(); s.ear = e[(np.abs(e[:, 0]) > side + .0012) & (e[:, 1] < .030 * s.k)];  # (what stands off the side of the head)
        T = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); A = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ar = np.linalg.norm(A, axis=1); s.tris, s.nn, s.ar = T, A / (ar[:, None] + 1e-15), ar; s.sol = None
    def inside(s, x):
        """How far a place on the head (its own room) lies within the hair's edge."""
        q = x - s.hc; az = np.abs(np.arctan2(q[..., 0], q[..., 2])); H = s.H; r = x[..., 1] - edge_line(az, H.get("up", 0), H.get("back", 0)) * s.k; e = s.ear; on = np.maximum(((x[..., 1] - (e[:, 1].max() + e[:, 1].min()) / 2) / (np.ptp(e[:, 1]) / 2 + .003)) ** 2 + ((x[..., 2] - (e[:, 2].max() + e[:, 2].min()) / 2) / (np.ptp(e[:, 2]) / 2 + .004)) ** 2, 0) < 1; return np.where(on & (np.abs(x[..., 0]) > .03), -1, r), az
    def roots(s, n, seed=5, dense=lambda x, ins, az: 1.0, only=None, band=0.):
        """`n` places, evenly over the scalp; `dense`: closer where it is less than 1."""
        rs = np.random.RandomState(seed); m = 26000; i = rs.choice(len(s.tris), m, p=s.ar / s.ar.sum()); u, v = rs.rand(2, m); b = u + v > 1; u[b], v[b] = 1 - u[b], 1 - v[b]; t = s.P[s.tris[i]]; R = t[:, 0] + (t[:, 1] - t[:, 0]) * u[:, None] + (t[:, 2] - t[:, 0]) * v[:, None]; R, Rn = s.at(R), s.nn[i] @ s.turn; ins, az = s.inside(R); ok = ins > band
        if only is not None: ok &= only(R, ins, az)
        R, Rn, ins, az = R[ok], Rn[ok], ins[ok], az[ok]; gap = np.broadcast_to(dense(R, ins, az), len(R)); pick, dist, cur = [], np.full(len(R), 9.), int(np.argmax(R[:, 1]))
        for _ in range(min(n, len(R))): pick.append(cur); dist = np.minimum(dist, np.linalg.norm(R - R[cur], axis=1)); cur = int(np.argmax(dist / gap))
        return R[pick], Rn[pick], ins[pick], az[pick]
    def solid(s, extra=()):
        if s.sol is None: v, f = s.D.worn(); lo = s.eye + [-.30, -.55, -.28]; hi = s.eye + [.30, .26, .30]; keep = np.all((v[f].mean(1) > lo - .02) & (v[f].mean(1) < hi + .02), 1); s.sol = Solid(v, f[keep], lo, hi)
        return s.sol
def resample(X, m):
    """Lines of `m` points, evenly along each."""
    o = np.empty((len(X), m, 3))
    for i, x in enumerate(X): l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x, axis=0), axis=1))]; t = np.linspace(0, l[-1], m); o[i] = np.stack([np.interp(t, l, x[:, c]) for c in range(3)], 1)
    return o
class Locks:
    """Hair on narrow strips. A lock is a line with a width; near by it is a few strips side by side that follow the line, each a little its own way."""
    def __init__(s, hd): s.h = hd; s.X, s.W, s.S, s.C, s.R, s.T, s.M, s.K = [], [], [], [], [], [], [], []
    def add(s, X, wide, shade=1., roll=.35, seed=3, taper=(.55, .35), seen=0, strips=1, plain=None):
        """`X`: lines (head's room), `wide`: m, `taper`: how wide at the root and at the end, `seen`: 0 always, 1 only close by, `strips`: how many side by side.
        `plain`: for curls, from a little further off: the same lines without their turns, how wide the turns are, from where to where each goes on the picture of painted curls."""
        rs = np.random.RandomState(seed)
        for x, w, c, a0 in zip(X, np.broadcast_to(wide, len(X)), np.broadcast_to(shade, len(X)), np.broadcast_to(taper[0], len(X))): s.X.append(np.asarray(x)); s.W.append(w * (1.0 if strips > 1 else 1.22) * (.85 + .3 * rs.rand())); s.C.append(c * (.93 + .14 * rs.rand())); s.R.append((rs.rand() - .5) * 2 * roll); s.S.append(rs.randint(8)); s.T.append((float(a0), taper[1], seen)); s.M.append(strips); s.K.append(None)
        if plain is not None: s.K[-len(X):] = [(np.asarray(x), w, *map(float, v)) for x, w, v in zip(plain[0], np.broadcast_to(plain[1], len(X)), plain[2])]
        return s
    def build(s, lod="fine"):
        """`fine`: all of them; `mid`, `far`: fewer, wider, with fewer bends, one strip each. Returns points (the figure's room), quads, uv (across, along), normals, shade."""
        V, Fq, U, Nn, C, o = [], [], [], [], [], 0; hc = s.h.hc; n = len(s.X); fine = lod == "fine"; own = [i for i in range(n) if s.T[i][2] == 0]; rs = np.random.RandomState(31); thin_ = [i for i in own if s.M[i] == 1]; lock = [i for i in own if s.M[i] > 1]; many = sum(round(len(s.X[i]) * .62) for i in lock) > 1150; card = [i for i in own if s.K[i] is not None]; pick = range(n) if fine else thin_[::2] + (lock[::2] if many else lock) if lod == "mid" else own[::max(2, round(len(own) / 60))]
        if card and not fine: pick = card[::max(1, round(len(card) / 125))] if lod == "mid" else card[::max(2, round(len(card) / 55))]
        for i in pick:
            wider = 1. if fine else (1.9 if s.M[i] == 1 else 1.55 if many else 1.12) if lod == "mid" else 1.35 * len(own) ** .5 / max(1, len(pick)) ** .5
            x = s.X[i]; flat = s.K[i] if card and not fine else None; x = resample([flat[0]], max(3, 1 + round(np.linalg.norm(np.diff(flat[0], axis=0), axis=1).sum() / (.024 if lod == "mid" else .05))))[0] if flat else x if fine else resample([x], max(3, round(len(x) * (.62 if lod == "mid" else .36))))[0]; m = len(x); t = unit(np.gradient(x, axis=0)); high = smooth(-.06, .0, x[:, 1]); out = x - np.c_[np.zeros(m), np.where(x[:, 1] > hc[1] - .02, hc[1] - .02, x[:, 1]), np.full(m, hc[2])]; out = unit(out + 1e-6); far_out = out; out = unit(out - t * (out * t).sum(1, keepdims=True)); sd = np.cross(t, out); a = s.R[i]; nn = unit(out * np.cos(a) + sd * np.sin(a)); sd = np.cross(t, nn); a0, a1, _ = s.T[i]; nc = s.M[i] if fine else 1; W = s.W[i] * wider if not flat else flat[1] * (1. if lod == "mid" else 1.5); long = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x, axis=0), axis=1))]; r_ = rs.rand(nc, 8)
            for c in range(nc):
                last = m if nc == 1 else max(4, int(round((m - 1) * (.84 + .20 * r_[c, 0])))) + 1; last = min(last, m); u = np.linspace(0, 1, last); l = long[:last]; y, w = x[:last], np.full(last, W / 2)
                if nc > 1: f = (.0004 + .0007 * r_[c, 1]) * (3. if r_[c, 7] < .16 else 1.) * (.4 + 2.2 * u * u); k1 = 6.28 / (.03 + .03 * r_[c, 2]); of = (((c + .5) / nc) * 2 - 1) * W * .41 + (r_[c, 3] - .5) * W * .16; y = y + sd[:last] * (of * (.75 + .25 * smooth(0, .03, l)) * (1 - .35 * smooth(.7, 1, u)) + f * np.sin(l * k1 + 6.28 * r_[c, 4]))[:, None] + nn[:last] * (((r_[c, 5] - .5) * .0040) * smooth(0, .02, l) + f * np.cos(l * k1 * .83 + 6.28 * r_[c, 6]))[:, None]; w = np.full(last, W / nc * .92)
                w = w * (a0 + (1 - a0) * smooth(0, .22, u)) * (1 - (1 - a1) * smooth(.62, 1, u)); k_ = (s.S[i] + c * 3) % 8 if not flat else 8 + s.S[i] % 4; v_ = u if not flat else flat[2] + (flat[3] - flat[2]) * u; w = w if not flat else np.full(last, W / 2) * (.62 + .38 * smooth(0, .3, u))
                for e in (-1, 1): V.append(y + sd[:last] * (w * e)[:, None]); Nn.append(unit(far_out[:last] * .90 + nn[:last] * .12 + sd[:last] * .24 * e)); U.append(np.c_[np.full(last, (k_ + .015 + .485 * (e + 1)) / 12), v_]); C.append(np.full(last, s.C[i] * (.94 + .12 * r_[c, 1])) * (.84 + .16 * smooth(0, .12, u)))
                q = np.arange(last - 1); Fq.append(np.stack([o + q, o + q + 1, o + last + q + 1, o + last + q], 1)); o += 2 * last
        V, Nn = np.concatenate(V), np.concatenate(Nn); return dict(v=s.h.to(V), f=np.concatenate(Fq), uv=np.concatenate(U), n=Nn @ s.h.turn.T, c=np.concatenate(C))
def curl(X, a, wave, seed, start=.02):
    """Winds each line round itself: `a` how wide, `wave` how long a turn is (m)."""
    rs = np.random.RandomState(seed); o = []
    for x in X:
        L = np.linalg.norm(np.diff(x, axis=0), axis=1).sum(); wv = wave * (.8 + .4 * rs.rand()); m = max(5, int(L / wv * 5.2) + 1); y = resample([x], m)[0]; t = unit(np.gradient(y, axis=0)); u = np.linspace(0, L, m); e = unit(np.cross(t, [0, .3, 1.])); g = np.cross(t, e); ph = 14. * x[0, 1] + 9. * x[0, 2] + (rs.rand() - .5) * 1.1; h = 1 if x[0, 0] > 0 else -1; w = ph + h * 2 * np.pi * u / wv; am = a * (.75 + .5 * rs.rand()) * smooth(0, start * 2, u); o.append(y + e * (np.cos(w) * am)[:, None] + g * (np.sin(w) * am)[:, None])
    return o
def turns_of(X, wave, short=False):
    """The painted curls have five turns: a lock shows its last ones, a very short one some in the middle, where they are full."""
    t = [min(1., np.linalg.norm(np.diff(x, axis=0), axis=1).sum() / (5 * wave)) for x in X]; return [(.24, .24 + max(.18, min(.52, q))) if short else (1 - max(.45, q), 1.) for q in t]
def loose(hd, H, seed=5):
    """Hair that hangs: ropes rooted in the scalp, lying on shoulders and chest, keeping off each other."""
    k = hd.k; rs = np.random.RandomState(seed); part = H.get("part", .012); R, Rn, ins, az = hd.roots(H["locks"], seed, lambda x, i, a: np.where(i < .012, .70, 1.) * np.where((np.abs(x[:, 0] - part) < .02) & (x[:, 2] > hd.hc[2] - .03), .62, 1.)); NL = len(R); hc = hd.hc; front = smooth(1.45, .55, az); crown = smooth(.005, .075, R[:, 1] - hc[1]); behind = smooth(-.005, -.045, R[:, 2] - hc[2]); side = np.where(R[:, 0] > part * (1 - behind) + (rs.rand(NL) - .5) * .012, 1., -1.); wide = np.clip(np.abs(R[:, 0]) / .045, .12, 1); tuck = np.where(side > 0, *H.get("tuck", (0, 0))) * front * smooth(.10, .055, R[:, 1] - .02 * (1 - front)); lift = H.get("lift", .10)
    d = Rn * (.30 + lift * (.45 + .55 * crown))[:, None] + np.c_[side * (.55 * front + .30 * crown + .10) * (1 - behind + behind * wide) * (np.clip(np.abs(R[:, 0] - part) / .045, .25, 1) if H["cut"] in ("curls", "mane") else 1.), -.15 - .45 * (1 - crown), -.30 * front * (1 - .5 * crown) - .15 * crown - .95 * behind * crown]; d[:, 1] += lift * .30 * front * crown; d[:, 2] -= .9 * tuck; d = unit(d); L = H["long"] * k * (1 + H.get("uneven", .16) * (rs.rand(NL) - .55)) * (.86 + .16 * crown + .04 * front); r0, r1 = H.get("thick", (.0030, .0070)); M = H.get("points", 12); s = np.linspace(0, 1, M); seg = L / (M - 1); dist = s[None] * L[:, None]; r = r0 + (r1 - r0) * smooth(.0, 1, dist / (.075 - .035 * crown)[:, None]) * (1 - .25 * smooth(.8, 1, s))[None]; stiff = np.full(NL, H.get("stiff", .012)) * (.6 + .8 * crown) * (.8 + .4 * rs.rand(NL))
    x = R[:, None] + d[:, None] * dist[..., None] * .55; x[..., 1] += .05 * s[None] * crown[:, None]; x += rs.randn(*x.shape) * .001; fw = np.array(H.get("front", (.6, .3))); forward = np.where(side > 0, fw[0], fw[1]) * smooth(1.75, .9, az) > rs.rand(NL) * (1 - .35 * front); low = s[None] * np.ones((NL, 1)); pull = np.zeros((NL, M, 3)); pull[..., 2] += np.where(forward, 3.2, -3.4)[:, None] * smooth(.10, .35, low) * smooth(1.0, .55, low); pull[..., 0] += side[:, None] * np.where(forward, .5, .3)[:, None] * smooth(0, .3, low) * (np.clip(np.abs(R[:, 0] - part) / .045, .25, 1)[:, None] if H["cut"] in ("curls", "mane") else 1.); pull[..., 2] -= tuck[:, None] * 16 * smooth(.02, .10, low) * smooth(.60, .40, low)
    # (the face stays free; the ears show or not)
    A = hd.at(face_shape.at(hd.P)); chin = A[152][1]; face = f32([[chin - .012, .052 * k, hc[2] + .030], [chin + .020, .064 * k, hc[2] + .034], [A[61][1], .0690 * k, hc[2] + .036], [0, .0745 * k, hc[2] + .036], [.035 * k, .0660 * k, hc[2] + .052], [.060 * k, .046 * k, hc[2] + .072]]); balls = []; e0, e1 = np.abs(hd.ear).min(0), np.abs(hd.ear).max(0); ez = hd.ear[:, 2]; ey = hd.ear[:, 1]
    for sg, show in zip((1, -1), H.get("ears", (0, 0))):
        if show: balls.append([(e0[0] + e1[0]) / 2 * sg + .010 * sg, ey.min() + .014, (ez.min() + ez.max()) / 2 + .014, .026, .042 * show + .008, .026 * show])
    S = hd.solid(); toW = lambda q: hd.to(q); X = f32(toW(x.reshape(-1, 3))); g = hd.turn; # (gravity is the world's: the ropes hang in the figure's room, the face's keep-out is moved there)
    fc = face.copy(); fc[:, 0] += hd.eye[1]; fc[:, 2] += hd.eye[2]; bl = np.array(balls).reshape(-1, 6); bl[:, :3] = hd.to(bl[:, :3]) if len(bl) else bl[:, :3]; B = f32(bl if len(bl) else np.zeros((1, 6))); O = X.copy(); rr = f32(r.reshape(-1)); LIB.hang(fp(X), fp(O), fp(rr), NL, M, fp(f32(seg)), fp(f32(d @ g.T)), fp(f32(stiff)), fp(f32((pull @ g.T).reshape(-1, 3))), fp(S.d), fp(S.o), fl(S.h), ip(S.n), fp(f32(fc)), len(fc), fp(B), len(bl), H.get("steps", 800), fl(1 / 100), fl(.985), fl(.35), fl(H.get("springy", 1.0))); X = X.reshape(NL, M, 3).astype(float)
    for _ in range(2): X[:, 1:-1] = (X[:, :-2] + 2 * X[:, 1:-1] + X[:, 2:]) / 4
    X = S.off(X, r * .9); return hd.at(X), dict(crown=crown, front=front, az=az, ins=ins, side=side, L=L)
def combed(hd, n, way, long, seed=5, m=6, lift=.004, band=0., dense=None, only=None, rise=.0):
    """Short or bound hair: each lock lies along the head the way `way(x, n, az)` has it, `long(x, ins, az)` metres; `lift`: how far off at its end."""
    R, Rn, ins, az = hd.roots(n, seed, dense or (lambda x, i, a: np.where(i < .012, .72, 1.)), only, band); rs = np.random.RandomState(seed + 1); L = long(R, ins, az) * (.8 + .4 * rs.rand(len(R))); X = [R]; x = R.copy(); nn = Rn.copy(); S = hd.solid(); lf = lift(R, ins, az) if callable(lift) else np.full(len(R), lift); rz = rise(R, ins, az) if callable(rise) else np.full(len(R), rise)
    for j in range(1, m):
        t = way(x, nn, az); t = t + rs.randn(*t.shape) * .10; t = unit(t - nn * (t * nn).sum(1, keepdims=True)); t = unit(t + nn * (rz * (1 - (j - 1) / (m - 1)))[:, None]); x = x + t * (L / (m - 1))[:, None]; y = hd.to(x); y = S.off(y, .0012 + lf * (j / (m - 1)) ** .8); x = hd.at(y); X.append(x.copy()); e = 2e-3; g = np.stack([S.far(y + np.eye(3)[c] * e) - S.far(y - np.eye(3)[c] * e) for c in range(3)], 1); nn = unit(g @ hd.turn)
    return np.stack(X, 1), dict(ins=ins, az=az, R=R)
def rope(way, rad, hd, turns=9, seg=34, sides=5):
    """A braid: three strands wound round each other along `way` (head's room); `rad`: how thick at each place (0 to 1)."""
    y = resample([np.asarray(way)], seg)[0]
    for _ in range(3): y[1:-1] = (y[:-2] + 2 * y[1:-1] + y[2:]) / 4
    t = unit(np.gradient(y, axis=0)); out = unit(y - np.c_[np.zeros(seg), y[:, 1], np.full(seg, hd.hc[2] - .02)]); e = unit(np.cross(t, out)); g = np.cross(e, t); V, Fq, Nn, U, C = [], [], [], [], []; o = 0; u = np.linspace(0, 1, seg); R = np.array([rad(a) for a in u])
    for s in range(3):
        w = 2 * np.pi * (turns * u + s / 3); c = y + e * (np.sin(w) * R * .62)[:, None] + g * (np.sin(2 * w) * R * .30)[:, None]; tt = unit(np.gradient(c, axis=0)); a = unit(np.cross(tt, g)); b = np.cross(a, tt); r = R * .62
        for i in range(sides): p = 2 * np.pi * i / sides; n = a * np.cos(p) + b * np.sin(p); V.append(c + n * r[:, None] * np.array([1.0])[None]); Nn.append(n); U.append(np.c_[np.full(seg, (s + .1 + .8 * abs(2 * i / sides - 1)) / 6), u * .8]); C.append(np.full(seg, .85 + .1 * s))
        j = np.arange(seg - 1)
        for i in range(sides): q = o + i * seg; z = o + ((i + 1) % sides) * seg; Fq.append(np.stack([q + j, z + j, z + j + 1, q + j + 1], 1))
        o += sides * seg
    V, Nn = np.concatenate(V), np.concatenate(Nn); return dict(v=hd.to(V), f=np.concatenate(Fq), uv=np.concatenate(U), n=Nn @ hd.turn.T, c=np.concatenate(C), solid=True)
def shade(parts, S, step=.008):
    """How much light from all round reaches each point of the hair through the rest of it."""
    from scipy.ndimage import gaussian_filter, map_coordinates
    X = np.concatenate([p["v"] for p in parts]); lo = X.min(0) - .06; n = np.ceil((X.max(0) + .06 - lo) / step).astype(int); G = np.zeros(n)
    for p in parts:
        q = p["v"][p["f"]]; A = np.linalg.norm(np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1]), axis=1) / 2
        for a in (.2, .5, .8):
            for b in (.25, .75): c = (q[:, 0] * (1 - a) + q[:, 1] * a) * (1 - b) + (q[:, 3] * (1 - a) + q[:, 2] * a) * b; np.add.at(G, tuple(((c - lo) / step).astype(int).T), A / 6)
    G = gaussian_filter(G, .8) / step ** 3; ii = np.arange(24) + .5; y = 1 - 1.75 * ii / 24; ph = ii * 2.39996; q = np.sqrt(1 - y * y); dirs = np.stack([q * np.cos(ph), y, q * np.sin(ph)], 1); w = .55 + .45 * np.maximum(y, 0); st = np.arange(1, 16) * .010; r = []
    for p in parts:
        P, o = p["v"], np.zeros(len(p["v"]))
        for d, w_ in zip(dirs, w): x = P[:, None] + d * st[:, None]; t = map_coordinates(G, ((x - lo) / step).reshape(-1, 3).T, order=1).reshape(len(P), -1).sum(1) * .010; body = (map_coordinates(S.d, ((x - S.o) / S.h).reshape(-1, 3).T, order=1, mode="nearest").reshape(len(P), -1) < 0).any(1); o += w_ * np.exp(-t * .55) * np.where(body, .25, 1)
        r.append(np.clip(.12 + 1.15 * o / w.sum(), 0, 1))
    return r
def over_edge(hd, x):
    """Hair that hangs down past a neckline lies over it, never between neck and cloth."""
    D = hd.D; g = D.made.get("neck") or D.made.get("collar")
    if g is None: return x
    if not hasattr(hd, "ring"):
        e = g["v"][g["edge"].ravel()]; c = np.array([0, 0, e[:, 2].mean()]); d = e - c; a = np.arctan2(d[:, 0], d[:, 2]); o = np.argsort(a); K = np.linspace(-np.pi, np.pi, 73); w = lambda q: np.interp(K, np.r_[a[o] - 2 * np.pi, a[o], a[o] + 2 * np.pi], np.tile(q[o], 3)); hd.ring = c, K, w(e[:, 1]), w(np.hypot(d[:, 0], d[:, 2]))
    c, K, Yr, Rr = hd.ring; y = hd.to(x); d = y - c; a = np.arctan2(d[:, 0], d[:, 2]); r = np.hypot(d[:, 0], d[:, 2]); want = np.interp(a, K, Rr) + .007; u = smooth(.026, -.002, y[:, 1] - np.interp(a, K, Yr)); r2 = np.maximum(r, r + (want - r) * u); y = c + np.c_[np.sin(a) * r2, y[:, 1], np.cos(a) * r2]; return hd.at(hd.solid().off(y, .0035))
# ================================================================ the cuts
CLOSE = dict(crop=(.0035, .0075, .0027), buzz=(.0025, .0035, .0022), short=(.0060, .0095, 0), side=(.0060, .0090, 0), fringe=(.0075, .0075, 0), curly=(.0070, .0150, .0060), pixie=(.0060, .0090, 0), mane=(.0040, .0050, 0), bob=(.0035, .0045, 0), wavy=(.0035, .0045, 0), long=(.0030, .0040, 0), curls=(.0080, .0120, .0070), tail=(.0030, .0035, 0), bun=(.0030, .0035, 0), braid=(.0030, .0035, 0), braids=(.0030, .0035, 0))
def close(hd, H, scalp, lod):
    """The hair right on the head: a few shells over the scalp, each a little further out; the page draws on each just the hairs that are that long. uv: how dense the hair is there, how far out the shell lies (0 to 1)."""
    st, k = H["cut"], hd.k; low, high, _ = CLOSE[st]; x = hd.at(hd.P[:N]); ins, az = hd.inside(x); dens = smooth(-.0020, .0125, ins)
    if st == "fringe": dens = dens * smooth(.062 * k, .044 * k, x[:, 1] - .010 * np.sin(x[:, 2] * 90) * .4) * smooth(.80, 1.05, np.abs(np.arctan2(x[:, 0], x[:, 2] - hd.hc[2])))
    w = hd.D.F.W0[:N, hd.D.F.names.index("head")]; f = quads([q for q in BODY if min(w[i] for i in q) > .3 and min(ins[i] for i in q) > -.012 and max(dens[i] for i in q) > .01]); u, f = np.unique(f, return_inverse=True); f = f.reshape(-1, 4); v = hd.P[u]; n = np.zeros_like(hd.P); q0 = quads(BODY); c = np.cross(hd.P[q0[:, 2]] - hd.P[q0[:, 0]], hd.P[q0[:, 3]] - hd.P[q0[:, 1]]); [np.add.at(n, q0[:, i], c) for i in range(4)]; n = unit(n[u] + 1e-12); d = dens[u]; y = x[u]
    for _ in range(3): m, g = n.copy(), np.ones(len(n)); [(np.add.at(m, f[:, i], n[f[:, (i + 1) % 4]]), np.add.at(g, f[:, i], 1), np.add.at(m, f[:, (i + 1) % 4], n[f[:, i]]), np.add.at(g, f[:, (i + 1) % 4], 1)) for i in range(4)]; n = unit(m)
    t = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
    if lod == "mid": v, t, n, d, y = fewer(v, t, n, d, y, 260)
    h = (low + (high - low) * smooth(.030 * k, .075 * k, y[:, 1])) * (.35 + .65 * smooth(.05, .8, d)); S = ((0, .25, .5, .75, 1.) if st in ("crop", "buzz", "curly") else (0, .5, 1.)) if lod == "fine" else (0, .45, 1.) if st in ("crop", "buzz", "curly") else (0, 1.); V = np.concatenate([v + n * (.0007 + h * e)[:, None] for e in S]); return dict(v=V, f=np.concatenate([t + i * len(v) for i in range(len(S))]), uv=np.concatenate([np.c_[d, np.full(len(d), e)] for e in S]), n=np.tile(n, (len(S), 1)), c=np.full(len(V), 1.), fur=True)
def fewer(v, t, n, d, y, most):
    import bpy
    me = bpy.data.meshes.new("c"); me.from_pydata([tuple(q) for q in v], [], t.tolist()); me.update(); o = bpy.data.objects.new("c", me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new("d", "DECIMATE"); m.ratio = min(1, most / len(t)); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); q.calc_loop_triangles(); X = np.array([p.co for p in q.vertices]); F_ = np.array([p.vertices for p in q.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(o)
    dd, j = cKDTree(v).query(X, 3); a = 1 / (dd + 1e-4); a /= a.sum(1, keepdims=True); mean = lambda z: (z[j] * a.reshape(a.shape + (1,) * (z.ndim - 1))).sum(1); return X, F_, unit(mean(n)), mean(d), mean(y)
def grow(D, H):
    """Returns the hair's pieces for near and for far (v, f, uv, n, c, ao) and how much of the scalp's own skin is hair (each point of the body)."""
    hd = Head(D, H); k = hd.k; st = H["cut"]; P = D.F.pose(D.how); ins, _ = hd.inside(hd.at(P[:N])); near_edge = .011; scalp = smooth(-.0015, near_edge, ins) ** 1.3 * (D.F.W0[:N, D.F.names.index("head")] > .5); L = Locks(hd); more = []; sg = np.sign(H.get("part", .02)) or 1.; hc = hd.hc; seed = H.get("seed", 5)
    c_ = H["colour"].lstrip("#"); S0 = 1 if sum(int(c_[i:i + 2], 16) for i in (0, 2, 4)) > 400 else None  # (grey and white hair: light and darker strips side by side)
    if st in ("long", "wavy", "bob", "curls", "mane"):
        P_ = dict(long=dict(long=.42, locks=150, thick=(.0024, .0060)), wavy=dict(long=.36, locks=146, thick=(.0028, .0072), lift=.22), bob=dict(long=.215, locks=150, thick=(.0028, .0066), front=(1, 1), points=12, lift=.16), curls=dict(long=.30, locks=130, thick=(.0045, .0125), lift=.50, stiff=.015), mane=dict(long=.17, locks=150, thick=(.0028, .0068), points=10, lift=.20))[st]; q = {**P_, **H}; X, I = loose(hd, q, seed); wd = np.where(I["ins"] < .012, .0095, .0140) * k * q.get("wide", 1); X0 = [hd.at(hd.solid().off(hd.to(x), .0075)) for x in X] if st == "curls" else None  # (from further off curls are painted on plain strips)
        if st in ("wavy", "curls", "mane") or H.get("curl"): a, wv = H.get("curl", dict(wavy=(.0055, .110), curls=(.0085, .046), mane=(.0045, .085)).get(st, (.004, .1))); X = curl(X, a, wv, seed); X = [hd.at(hd.solid().off(hd.to(x), .0035)) for x in X]
        # (it falls before and behind the shoulder, not over it: there the arm moves)
        nk = (D.F.J if D.how == "up" else D.F.at)["neck_01"]; fall = lambda X: [over_edge(hd, hd.at(hd.solid().off((lambda y: np.c_[np.sign(y[:, 0]) * np.where(np.abs(y[:, 0]) > .070 * k, np.abs(y[:, 0]) + (.070 * k + (np.abs(y[:, 0]) - .070 * k) * .22 - np.abs(y[:, 0])) * smooth(nk[1] + .045 * k, nk[1] - .025 * k, y[:, 1]), np.abs(y[:, 0])), y[:, 1:]])(hd.to(x)), .0035 + .0060 * smooth(nk[1] + .045 * k, nk[1] - .02 * k, hd.to(x)[:, 1])))) for x in X]; X = fall(X)  # (a little off the clothes: they move)
        if X0: X0 = fall(X0)
        # (no lock crosses the throat, none stands off in a loop)
        w_ = np.array([hd.to(x) for x in X], object) if len({len(x) for x in X}) > 1 else [hd.to(x) for x in X]; ok = []
        for x, y in zip(X, w_):
            y = np.asarray(y, float); d = np.diff(y, axis=0); d = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9); low = y[:, 1] < nk[1] + .035 * k; before = low & (y[:, 2] > nk[2] + .02); kink = (d[1:] * d[:-1]).sum(1).min() if st not in ("curls",) and len(d) > 1 else 1.; loop = (y[:, 1] > nk[1] - .015) & (y[:, 1] < nk[1] + .085 * k) & (np.abs(y[:, 0]) > (.125 if st == "curls" else .098) * k); ok.append(not (before & (np.abs(y[:, 0]) < .040 * k)).any() and not loop.any() and kink > (-.2 if st in ("wavy", "mane") else .1))
        X, wd = [x for x, o in zip(X, ok) if o], wd[np.array(ok)]; X0 = [x for x, o in zip(X0, ok) if o] if X0 else None
        L.add(X, wd, 1., seed=seed, roll=.4 if st == "curls" else .25, taper=(.5, .72), strips=2 if st == "curls" else 3, plain=(X0, a * 2.3 + wd * .5, turns_of(X0, wv)) if X0 else None); n0 = len(X); X2 = [x + np.array([0, .002, 0]) + (x - [0, x[len(x) // 2][1], hc[2]]) * .018 for x in list(X)[::2]]; L.add([x[: max(4, int(len(x) * .86))] for x in X2], wd[::2] * .8, 1.02, seed=seed + 9, roll=.25, seen=1, strips=2)
    elif st in ("short", "side", "crop", "curly", "fringe", "pixie", "buzz"):
        top_ = lambda x: smooth(.045, .085, x[:, 1]); fr = lambda x: smooth(hc[2] - .01, hc[2] + .06, x[:, 2])
        if st == "side": way = lambda x, n, az: np.c_[-sg * (.8 * top_(x) + .1), -.95 * (1 - top_(x)) - .05, -.35 * top_(x) - .10 - .5 * (1 - top_(x)) * smooth(1.0, 2.2, az)]; long = lambda x, i, a: k * (.015 + .036 * top_(x) + .010 * fr(x) * top_(x)); lift = lambda x, i, a: .003 + .010 * top_(x) + .006 * fr(x) * top_(x); rise = lambda x, i, a: .10 + .42 * top_(x)
        elif st == "short": way = lambda x, n, az: np.c_[-sg * .35 * top_(x), -.9 * (1 - top_(x)) - .02, .75 * top_(x) - .35 * (1 - top_(x)) * smooth(1.0, 2.2, az)]; long = lambda x, i, a: k * (.014 + .022 * top_(x)); lift = lambda x, i, a: .0025 + .007 * top_(x); rise = lambda x, i, a: .15 + .50 * top_(x)
        elif st == "curly": way = lambda x, n, az: np.c_[x[:, 0] * 6, -.5 * (1 - top_(x)), .35 * top_(x)]; long = lambda x, i, a: k * (.010 + .040 * top_(x)); lift = lambda x, i, a: .003 + .018 * top_(x); rise = lambda x, i, a: .3 + 1.2 * top_(x)
        elif st == "pixie": way = lambda x, n, az: np.c_[-sg * .7 * top_(x), -.95 * (1 - top_(x)) - .15, .35 * top_(x) - .5 * (1 - top_(x)) * smooth(1.0, 2.2, az)]; long = lambda x, i, a: k * (.028 + .034 * top_(x)); lift = lambda x, i, a: .010 + .006 * top_(x); rise = lambda x, i, a: .22 + .36 * top_(x)
        else: way = lambda x, n, az: np.c_[np.zeros(len(x)), -.9 * (1 - top_(x)) - .05, .4 * top_(x) - .3 * (1 - top_(x)) * smooth(1.0, 2.2, az)]; long = lambda x, i, a: k * ((.022 if st == "fringe" else .007) + .006 * top_(x)); lift = .0050 if st == "fringe" else .0018; rise = .2
        only = None
        if st == "fringe": bald = lambda x: (x[:, 1] > .052 * k) & True; only = lambda x, i, a: (x[:, 1] < .050 * k + .010 * np.sin(x[:, 2] * 90)) & (a > .95); q = hd.at(P[:N]); scalp = scalp * smooth(.060 * k, .046 * k, q[:, 1]) * smooth(.80, 1.0, np.abs(np.arctan2(q[:, 0], q[:, 2] - hc[2])))
        if st not in ("buzz", "crop"):
            n = dict(side=470, short=470, curly=330, fringe=360, pixie=460)[st]; X, I = combed(hd, n, way, long, seed, m=5, lift=lift, rise=rise, only=only, band=-.0015); wd = dict(side=.0030, short=.0030, curly=.0042, fringe=.0034, pixie=.0042)[st] * (1 + .35 * smooth(.03, .08, I["R"][:, 1])) * k
            X0 = [np.asarray(x) for x in X] if st == "curly" else None
            if st == "curly": X = curl(X, .0045, .026, seed, .006); X = [hd.at(hd.solid().off(hd.to(x), .002)) for x in X]
            e = smooth(.001, .014, I["ins"]); L.add(X, wd * (.70 + .30 * e), 1. if S0 is None else np.random.RandomState(seed + 7).choice([.72, 1., 1.18], len(X)), seed=seed, roll=.30, taper=(.50 + .30 * e, .45), plain=(X0, .0150 * k, turns_of(X0, .026, True)) if X0 else None)
    if st in ("tail", "bun", "braid", "braids"):
        kn = hc + np.array(H.get("knot", dict(tail=(0, .022, -.104), bun=(0, .028, -.100), braid=(-.020, -.078, -.078), braids=(0, 0, 0))[st])) * k; knots = [kn] if st != "braids" else [hc + np.array([s_ * .066, -.078, -.040]) * k for s_ in (1, -1)]; R, Rn, ins2, az = hd.roots(230, seed, lambda x, i, a: np.where(i < .012, .62, 1.)); S = hd.solid(); m = 8; pr = H.get("part", 0.); K = np.array([min(knots, key=lambda q: 0 if len(knots) == 1 else (0 if q[0] * (x[0] - pr) > 0 else 1)) for x in R]); x, nn, X = R.copy(), Rn.copy(), [R]
        for j in range(1, m):  # (up and back from the forehead, then along the head to the knot)
            d = K - x; far_ = np.linalg.norm(d, axis=1, keepdims=True); t = d / far_ + np.c_[(np.sign(x[:, 0] - pr) * .5 * (len(knots) > 1)), 1.5 * (1 - .4 * (len(knots) > 1)) * np.ones(len(x)), -.3 * np.ones(len(x))] * smooth(.10, .55, nn[:, 2])[:, None]; t = unit(t - nn * (t * nn).sum(1, keepdims=True)); x = x + t * far_ * (1.22 / (m - j + .22)); u = j / (m - 1); x = x + (K - x) * smooth(.80, 1., u); y = S.off(hd.to(x), .0014 + .0050 * np.sin(np.pi * min(1, u * 1.02)) + .0045 * u); x = hd.at(y); X.append(x.copy()); e = 2e-3; nn = unit(np.stack([S.far(y + np.eye(3)[c] * e) - S.far(y - np.eye(3)[c] * e) for c in range(3)], 1) @ hd.turn)
        X = list(np.stack(X, 1)); kn = hd.at(S.off(hd.to(kn)[None], .010))[0]; knots = [hd.at(S.off(hd.to(q)[None], .008))[0] for q in knots]
        e = smooth(.001, .016, ins2); L.add(X, .0058 * k * (.85 + .15 * e), 1., seed=seed, roll=.12, taper=(.62 + .20 * e, .6))
        if st == "tail":
            rs = np.random.RandomState(seed); n = 34; a = rs.rand(n) * 6.28; r = np.sqrt(rs.rand(n)) * .014; base = kn + np.c_[np.cos(a) * r, np.sin(a) * r, np.zeros(n)]; M = 14; Ln = H.get("long", .30) * k * (.75 + .3 * rs.rand(n)); s = np.linspace(0, 1, M); d = unit(np.c_[np.cos(a) * .35, .10 + np.sin(a) * .25, np.full(n, -1.)]); x = base[:, None] + d[:, None] * (s * .4)[None, :, None] * Ln[:, None, None]; Xw = f32(hd.to(x.reshape(-1, 3))); O = Xw.copy(); rr = f32(np.tile(.0035 + .0055 * smooth(0, .2, s) * (1 - .4 * smooth(.6, 1, s)), n)); fc = f32([[9, 0, 0], [10, 0, 0]]); LIB.hang(fp(Xw), fp(O), fp(rr), n, M, fp(f32(Ln / (M - 1))), fp(f32(d @ hd.turn.T)), fp(f32(np.full(n, .030))), fp(f32(np.zeros((n * M, 3)))), fp(S.d), fp(S.o), fl(S.h), ip(S.n), fp(fc), 2, fp(f32(np.zeros((1, 6)))), 0, 700, fl(1 / 100), fl(.985), fl(.35), fl(1.)); y = hd.at(S.off(Xw.reshape(n, M, 3).astype(float), rr.reshape(n, M))); y = curl(y, *H["curl"], seed) if H.get("curl") else y; L.add(y, .0165 * k, 1., seed=seed + 2, roll=.8, taper=(.6, .60), strips=4); more.append(("tie", kn, .016 * k))
        if st == "bun":
            rs = np.random.RandomState(seed); r = H.get("big", .030) * k; X = []
            for i in range(34): a0 = rs.rand() * 6.28; ax = unit(np.array([(rs.rand() - .5) * 2.1, (rs.rand() - .5) * 2.1, 1.])); u_ = unit(np.cross(ax, [.3, 1, .1])); v_ = np.cross(ax, u_); b = np.linspace(0, 2.2 + rs.rand() * 1.7, 10) + a0; rr = r * (.86 + .18 * rs.rand()); q = (np.cos(b)[:, None] * u_ + np.sin(b)[:, None] * v_) * rr * [1.04, .96, .92]; X.append(kn + [0, .006, -.62 * r] + q)  # (wound round and round)
            L.add(X, .0165 * k, 1., seed=seed + 2, roll=.15, taper=(.8, .7), strips=3)
        if st in ("braid", "braids"):
            v, f = D.worn(); T = tree(v, f)
            for K in knots:
                s_ = np.sign(K[0]) or -1.; R0 = H.get("thick", .0165) * k; w0 = hd.to(K); nk = D.F.J["neck_01"] if D.how == "up" else D.F.at["neck_01"]; way = [w0, w0 + [s_ * .020, -.035, -.004], [s_ * .078 * k, nk[1] - .010, nk[2] + .000]]; end = H.get("long", .30) * k
                for i, dy in enumerate(np.linspace(0, end, 9)): x, y = s_ * (.090 - .014 * i / 8) * k, nk[1] - .040 - dy; h = T.ray_cast(Vector((x, y, nk[2] + .5)), Vector((0, 0, -1)))[0]; way.append([x, y, (h[2] if h is not None else nk[2]) + R0 * (1 - .35 * i / 8) * .95])
                y = resample([np.array(way, float)], 30)[0]
                for _ in range(5): y[1:-1] = (y[:-2] + 2 * y[1:-1] + y[2:]) / 4; y[2:] = S.off(y[2:], R0 * (1.02 - .36 * np.linspace(0, 1, 28)))
                b = {l: rope(hd.at(y), lambda u: R0 * (1 - .38 * u), hd, turns=end / .052 + 2, seg=g_, sides=n_) for l, g_, n_ in (("fine", 34, 5), ("mid", 24, 4), ("far", 9, 3))}; more.append(("braid", b)); more.append(("tie", hd.at(y)[-2], R0 * .62)); e = hd.at(y)[-1]; L.add([e + np.c_[np.linspace(0, .006 * j, 4), -np.linspace(0, .030, 4), np.linspace(0, .003 * j, 4)] for j in (-1, 0, 1)], .010 * k, 1., seed=2, roll=.8, strips=2)
    out = {}
    if L.X or more:
        S = hd.solid()
        for lod in ("fine", "mid", "far"):
            ps = [L.build(lod)] if L.X else []; ps += [b[lod] for n_, b, *_ in more if n_ == "braid"]
            if not ps: continue
            for p in ps:
                far = S.far(p["v"]); p["v"] = np.where((far < .0007)[:, None], S.off(p["v"], .0007), p["v"])
            for p, a in zip(ps, shade(ps, S)): p["ao"] = a
            out[lod] = ps
    under = .72 if st in ("long", "wavy", "bob", "curls", "mane", "pixie") else 1.
    for lod in ("fine", "mid"): p = close(hd, H, scalp, lod); p["ao"] = under * (.50 + .30 * p["uv"][:, 1]); out.setdefault(lod, []).append(p)
    # (which way it lies: away from a pole, the crown, the front of the parting or, combed back, to the knot)
    pole = np.array(dict(tail=kn - hc, bun=kn - hc, braid=kn - hc).get(st) if st in ("tail", "bun", "braid") else [H.get("part", 0.) * 6, .80, .60] if st in ("long", "wavy", "bob", "curls", "mane", "pixie", "braids") else [.12 * sg, 1., -.42]); pole = unit(pole @ hd.turn.T); x_ = unit(np.cross(pole, np.array([.13, .2, .97]) @ hd.turn.T)); hd.lies = np.r_[hd.to(hc), pole, x_, 0. if st in ("tail", "bun", "braid") else 1., (.09 / CLOSE[st][2]) if CLOSE[st][2] else 0.]
    return out, scalp, [(hd.to(m[1]), m[2]) for m in more if m[0] == "tie"], hd
