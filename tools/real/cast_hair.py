"""Hair for the cast, lock by lock. Long loose hair (`grow`): every lock is a soft rope that is rooted in the scalp, hangs, lies on shoulders and chest and
keeps off its neighbours, until all of it has come to rest. The ropes are as thick as their curls are wide, so the hair gets its
volume by itself. The page (src/game/real/cast/locks.ts) winds the curls round them and draws the hairs.
Short hair is combed by a rule (`short`), a plait is drawn back, plaited and laid over the shoulder (`plait`).
python3 cast_hair.py OUT_DIR WORK_DIR ID ...     writes OUT/<id>-hair.bin (some 15 to 25 KB each); after cast_wear.py, if they have clothes"""
import sys, os, json, gzip, ctypes, subprocess, tempfile, numpy as np
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from cast_body import *
from scipy.spatial import cKDTree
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
/* x, o: places now and before (n x 3); r: how thick; m points a lock; seg: length between two; dir: which way a lock leaves the scalp, stiff: how long it keeps to it (m);
   pull: a gentle force on each point; soft: 1 = a point may lie on the face; face: its keep-out: height, half width, from how far forward; open: so much further back on their left, on their right */
void hang(F *x, F *o, const F *r, int locks, int m, const F *seg, const F *dir, const F *stiff, const F *pull, const unsigned char *soft, const F *gd, const F *go, F gh, const int *gn, const F *face, int nface, const F *open, const F *ball, int nball, int steps, F dt, F keep, F push, F springy) {
  Grid g = {{go[0], go[1], go[2]}, gh, {gn[0], gn[1], gn[2]}, gd}; int n = locks * m; const F cell = .022f; const int H = 1 << 15; int *head = malloc(H * sizeof(int)), *next = malloc(n * sizeof(int)); F *root = malloc(locks * 3 * sizeof(F)); for (int k = 0; k < locks; k++) memcpy(root + k * 3, x + k * m * 3, 12);
  for (int s = 0; s < steps; s++) { F warm = s < steps * .6f ? 1 : 1 - (s - steps * .6f) / (steps * .4f); F kp = keep * (.90f + .10f * warm);
    for (int k = 0; k < locks; k++) for (int j = 1; j < m; j++) { int i = k * m + j; for (int a = 0; a < 3; a++) { F v = (x[i * 3 + a] - o[i * 3 + a]) * kp; if (v > .012f) v = .012f; if (v < -.012f) v = -.012f; o[i * 3 + a] = x[i * 3 + a]; x[i * 3 + a] += v + (pull[i * 3 + a] + (a == 1 ? -9.8f : 0)) * dt * dt; } }
    /* locks keep off each other */
    memset(head, -1, H * sizeof(int)); for (int i = 0; i < n; i++) { int c[3]; for (int a = 0; a < 3; a++) c[a] = (int)floorf(x[i * 3 + a] / cell); unsigned h = (c[0] * 73856093u ^ c[1] * 19349663u ^ c[2] * 83492791u) & (H - 1); next[i] = head[h]; head[h] = i; }
    for (int i = 0; i < n; i++) { if (i % m == 0) continue; int c[3]; for (int a = 0; a < 3; a++) c[a] = (int)floorf(x[i * 3 + a] / cell); for (int dx = -1; dx < 2; dx++) for (int dy = -1; dy < 2; dy++) for (int dz = -1; dz < 2; dz++) { unsigned h = ((c[0] + dx) * 73856093u ^ (c[1] + dy) * 19349663u ^ (c[2] + dz) * 83492791u) & (H - 1); for (int q = head[h]; q >= 0; q = next[q]) { if (q <= i || q / m == i / m) continue; F d[3], l = 0; for (int a = 0; a < 3; a++) { d[a] = x[i * 3 + a] - x[q * 3 + a]; l += d[a] * d[a]; } F w = r[i] + r[q]; if (l > w * w || l < 1e-12f) continue; l = sqrtf(l); F k = push * (w - l) / l; int root_ = q % m == 0; for (int a = 0; a < 3; a++) { x[i * 3 + a] += d[a] * k * (root_ ? 1 : .5f); if (!root_) x[q * 3 + a] -= d[a] * k * .5f; } } } }
    for (int it = 0; it < 5; it++) for (int k = 0; k < locks; k++) { F *p = x + k * m * 3; const F *d = dir + k * 3; memcpy(p, root + k * 3, 12); F S = 0;
      for (int j = 1; j < m; j++) { S += seg[k]; F w = S < stiff[k] ? 1 : expf(-(S - stiff[k]) / (stiff[k] * .55f)); w *= .5f * springy; if (w > .004f) for (int a = 0; a < 3; a++) { F t = p[(j - 1) * 3 + a] + d[a] * seg[k]; p[j * 3 + a] += (t - p[j * 3 + a]) * w; } }
      for (int j = 1; j < m - 1; j++) for (int a = 0; a < 3; a++) { F c = (p[(j - 1) * 3 + a] + p[(j + 1) * 3 + a]) * .5f - p[j * 3 + a]; p[j * 3 + a] += c * .10f; }
      for (int j = 1; j < m; j++) { F *a_ = p + (j - 1) * 3, *b = p + j * 3, e[3], l = 0; for (int a = 0; a < 3; a++) { e[a] = b[a] - a_[a]; l += e[a] * e[a]; } l = sqrtf(l) + 1e-9f; F c = (l - seg[k]) / l, w = j == 1 ? 0 : .35f; for (int a = 0; a < 3; a++) { a_[a] += e[a] * c * w; b[a] -= e[a] * c * (1 - w); } }
      for (int j = 1; j < m; j++) { int i = k * m + j; F gr[3], *q = p + j * 3, d_ = at(&g, q, gr); if (d_ < r[i] + .0025f) { F e = r[i] + .0025f - d_; if (e > .012f) e = .012f; for (int a = 0; a < 3; a++) { q[a] += gr[a] * e; } if (it == 4) for (int a = 0; a < 3; a++) o[i * 3 + a] += (q[a] - o[i * 3 + a]) * .35f; }
        if (!soft[i]) { /* the face stays free: beside it, not over it */ F y = q[1]; if (y > face[0] && y < face[(nface - 1) * 3]) { int z = 0; while (z < nface - 2 && y > face[(z + 1) * 3]) z++; F t = (y - face[z * 3]) / (face[(z + 1) * 3] - face[z * 3]), hw = L(face[z * 3 + 1], face[(z + 1) * 3 + 1], t) + r[i] * .8f, zf = L(face[z * 3 + 2], face[(z + 1) * 3 + 2], t) - (q[0] > 0 ? open[0] : open[1]); { F out = fabsf(q[0]) - hw, lim = zf + (out > 0 ? out * .30f : 0); if (out > -.004f && out < .11f && q[2] > lim) { F e = q[2] - lim; q[2] -= e > .008f ? .008f : e; } } if (q[2] > zf && fabsf(q[0]) < hw) { F e = hw - fabsf(q[0]), up = q[2] - zf; if (up < e && up < .02f) q[2] -= up; else q[0] += (q[0] >= 0 ? 1 : -1) * (e > .006f ? .006f : e); } }
          for (int z = 0; z < nball; z++) { const F *B = ball + z * 6; F u[3], l = 0; for (int a = 0; a < 3; a++) { u[a] = (q[a] - B[a]) / (B[3 + a] + r[i] * .7f); l += u[a] * u[a]; } if (l < 1) { l = sqrtf(l) + 1e-6f; F e = (1 - l) / l; if (e > .5f) e = .5f; for (int a = 0; a < 3; a++) q[a] += (q[a] - B[a]) * e * (a == 2 ? 1 : .6f); } } } }
    } }
  free(head); free(next); free(root); }
"""
def lib():
    d = tempfile.mkdtemp(); open(d + "/h.c", "w").write(C_); subprocess.check_call(["gcc", "-O3", "-march=native", "-ffast-math", "-shared", "-fPIC", d + "/h.c", "-o", d + "/h.so", "-lm"]); return ctypes.CDLL(d + "/h.so")
LIB = lib(); fp = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); f32 = lambda a: np.ascontiguousarray(a, np.float32)
def solid(parts, lo, hi, h):
    """How far every place of a grid is from the surfaces (minus: inside). `parts`: points, faces (four corners)."""
    S, Nn = [], []
    skin = None
    for v, f in parts:
        f = np.asarray(f); a, b, c, d = (v[f[:, i]] for i in range(4)); n = np.cross(c - a, d - b); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; fine = np.median(np.linalg.norm(c - a, axis=1)) < .013
        if skin is None: skin = cKDTree((a + c) / 2); sk = (a + c) / 2
        else: m = (a + c) / 2; n = n * np.where(((m - sk[skin.query(m)[1]]) * n).sum(1) < 0, -1, 1)[:, None]  # (cloth: what lies between it and the body counts as inside)
        for s in ([.5] if fine else np.linspace(.1, .9, 4)):
            for t in ([.5] if fine else np.linspace(.1, .9, 4)): S.append((a * (1 - s) + b * s) * (1 - t) + (d * (1 - s) + c * s) * t); Nn.append(n)
    S, Nn = np.concatenate(S), np.concatenate(Nn); nb = sum(16 * len(f) for _, f in parts[:1]); own = np.arange(len(S)) < nb; m = np.all((S > np.array(lo) - .03) & (S < np.array(hi) + .03), 1); S, Nn, own = S[m], Nn[m], own[m]; dim = np.ceil((np.array(hi) - lo) / h).astype(int) + 1; G = np.stack(np.meshgrid(*[lo[i] + np.arange(dim[i]) * h for i in range(3)], indexing="ij"), -1).reshape(-1, 3); 
    def far(S, Nn): d, i = cKDTree(S).query(G, 4, workers=2, distance_upper_bound=.12); ok = np.isfinite(d[:, 3]); i = np.where(np.isfinite(d), i, 0); e_ = G[:, None] - S[i]; w_ = 1 / (np.where(np.isfinite(d), d, 9) ** 2 + 4e-6); s = ((e_ * Nn[i]).sum(-1) * w_).sum(1) / w_.sum(1); d0 = np.minimum(d[:, 0], .12); f_ = ss(.010, .026, d0); return np.where(ok, np.where(s < 0, -1, 1) * d0 * f_ + np.clip(s, -d0, d0) * (1 - f_), .12)  # (close by: how far from the surface, not from the nearest of its points)
    a = far(S[own], Nn[own]); b = far(S[~own], Nn[~own]) if (~own).any() else np.full(len(G), .12); d = np.minimum(a, b); tuckd = (b < 0) & (b > -.034) & (a < .036); d = np.where(tuckd, -np.minimum(-b, .012), np.where((b < 0) & (a > 0), a, d)); return d.reshape(dim).astype(np.float32), np.array(lo, np.float32), dim.astype(np.int32)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def edge_line(f, up=0, back=0, nape=0, man=False, burn=0):
    """The hair's edge above or below the eyes (m), from the forehead (0) round to the nape (pi); `burn`: sideburns so much longer."""
    if man: return np.interp(f, [0, .30, .55, .75, .92, 1.04, 1.12, 1.36, 1.5, 1.75, 2.1, 2.6, 3.15], [.0665, .0675, .0640, .0550, .0420, .0100, -.0200 - burn, -.0260 - burn, -.0240, -.032, -.052, -.066, -.070]) + up * ss(1.05, .5, f) + back * ss(.3, .65, f) * ss(1.0, .8, f) + nape * ss(1.9, 2.4, f)
    return np.interp(f, [0, .30, .55, .75, .92, 1.05, 1.2, 1.5, 1.75, 2.1, 2.6, 3.15], [.0705, .0700, .0655, .0570, .0440, .0200, .000, -.022, -.032, -.058, -.080, -.084]) + up * ss(1.2, .5, f) + back * ss(.3, .65, f) * ss(1.15, .8, f) + nape * ss(1.9, 2.4, f)
class Scalp:
    """Somebody's head and what they wear, how far every place is from it, and points spread over the scalp to root hair in."""
    def __init__(o, who_, H, wear=None, seed=5):
        S = o.S = CAST[who_]; P, J, _, W, up, _ = make(S); k = o.k = S["tall"] / 1.66; rs = o.rs = np.random.RandomState(seed); four = lambda g: np.array([list(f) + [f[-1]] if len(f) == 3 else list(f) for f, q in zip(BASE_F, BASE_G) if q == g]); body = four("body"); o.A = face_shape.at(P); ey = P[group("helper-l-eye")][:, 1]; ey = (ey.max() + ey.min()) / 2; names = [n for n in RIG]; hw = W[:, names.index("head")]; hd = P[:N][hw[:N] > .95]; hc = np.array([0, ey + .035, (hd[:, 2].min() + np.percentile(hd[:, 2], 97)) / 2 - .012]); lo, hi = np.array([-.30, ey - .52, -.26]), np.array([.30, ey + .24, .30]); parts = [(P, body)]; man = o.man = S["sex"] == "male"
        if wear is not None: parts += wear
        else: tights = four("helper-tights"); n = np.zeros_like(P); c = np.cross(P[tights[:, 2]] - P[tights[:, 0]], P[tights[:, 3]] - P[tights[:, 1]]); [np.add.at(n, tights[:, j], c) for j in range(4)]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; parts.append((P + n * .007, tights))
        o.sd, o.go, o.gn = solid(parts, lo, hi, .005); o.P, o.J, o.body, o.ey, o.hc, o.parts = P, J, body, ey, hc, parts
        # (evenly over the scalp, closer along the edge and the parting)
        f_ = np.array([q for q in body if hw[q].min() > .5]); f_ = f_[P[f_].mean(1)[:, 1] > ey - .10]; q = np.concatenate([P[f_[:, [0, 1, 2]]], P[f_[:, [0, 2, 3]]]]); nn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); ar = np.linalg.norm(nn, axis=1); nn /= ar[:, None] + 1e-12; i = rs.choice(len(q), 40000, p=ar / ar.sum()); u, v = rs.rand(2, 40000); m = u + v > 1; u[m], v[m] = 1 - u[m], 1 - v[m]; R = q[i, 0] + (q[i, 1] - q[i, 0]) * u[:, None] + (q[i, 2] - q[i, 0]) * v[:, None]; Rn = nn[i]
        az = np.abs(np.arctan2(R[:, 0], R[:, 2] - hc[2])); ins = R[:, 1] - ey - edge_line(az, H.get("up", 0), H.get("back", 0), H.get("nape", 0), man, H.get("burn", 0)); ear = P[:N][np.linalg.norm(target("ears/l-ear-scale-incr")[:N], axis=1) > .02]; e0, e1 = o.ear = ear.min(0), ear.max(0); on_ear = (np.abs(R[:, 0]) > e0[0] - .002) & (R[:, 1] < e1[1] + .004) & (R[:, 2] > e0[2] - .012 + (.010 if man else 0)) & (R[:, 2] < e1[2] + .012); ok = (ins > 0) & ~on_ear & (R[:, 1] < ey + H.get("cover", 9)); o.R, o.Rn, o.ins, o.az = R[ok], Rn[ok], ins[ok], az[ok]
    def far(o, x):
        """How far places are from skin and clothes, and which way is out."""
        from scipy.ndimage import map_coordinates
        q = ((x - o.go) / .005).reshape(-1, 3).T; at = lambda q: map_coordinates(o.sd, q, order=1, mode="nearest"); d = at(q); g = np.stack([at(q + np.eye(3)[a][:, None]) - at(q - np.eye(3)[a][:, None]) for a in range(3)], 1); g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9; return d.reshape(x.shape[:-1]), g.reshape(x.shape)
    def spread(o, n, gap):
        """`n` of the points, evenly; `gap`: how wide apart they are here compared with there."""
        R = o.R; pick = []; dist = np.full(len(R), 9.); cur = int(np.argmin(np.linalg.norm(R - [0, o.ey + .08, o.hc[2] + .05], axis=1)))
        for _ in range(n): pick.append(cur); dist = np.minimum(dist, np.linalg.norm(R - R[cur], axis=1)); cur = int(np.argmax(dist / gap))
        return np.array(pick)
    def pack(o, X, r, kind, out=None): return dict(X=X, r=r, kind=np.broadcast_to(kind, (len(X),)).astype(int), sd=(o.sd, o.go, o.gn), out=out)
def smoothed(X, n=2):
    X = X.copy()
    for _ in range(n): X[:, 1:-1] = (X[:, :-2] + 2 * X[:, 1:-1] + X[:, 2:]) / 4
    return X
def nearly(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def short(who_, H, wear=None, seed=5):
    """Short hair: every tuft leaves the scalp, rises and is combed over by a rule. `top`, `sides`, `nape`: how long (m); `high`: how far the top stands off the head in front and
    further back; `comb`: "side" (from the parting `part` over to the other side: `flow` 1 to their left, -1 to their right), "back", "curls" (every way), "crop" (forward);
    `fringe`: how many of the front ones fall over the forehead; `mess`; `thick` (root, middle; m); `up` .. as for edge_line."""
    o = Scalp(who_, H, wear, seed); rs, k, hc, ey = o.rs, o.k, o.hc, o.ey; comb = H.get("comb", "side"); part = H.get("part", 0); crown_ = lambda R: ss(.012, .062, R[:, 1] - hc[1]); NL = H["locks"]; pick = o.spread(NL, np.where(o.ins < .010, .70, 1.) * (1.12 - .30 * crown_(o.R))); R, Rn, ins, az = o.R[pick], o.Rn[pick], o.ins[pick], o.az[pick]; crown = crown_(R); front = ss(1.25, .55, az) * ss(.0, .04, R[:, 1] - hc[1]); back = ss(1.9, 2.6, az); M = H.get("points", 14); rnd = rs.randn(NL, 3)
    low = ss(0, H.get("fade_over", .055), np.where(az > 1.0, ins, 9)); side_len = H.get("nape", .010) * back + H.get("sides", .020) * (1 - back); L = (side_len * (H.get("fade", .45) + (1 - H.get("fade", .45)) * low) * (1 - crown) + H["top"] * (1 - .25 * (1 - front) * crown) * crown) * k * (1 + H.get("uneven", .18) * (rs.rand(NL) - .5) * 2); L = np.maximum(L, .004); f0, f1 = H.get("high", (.028, .014)); High = (f0 * front + f1 * (1 - front)) * crown + H.get("side_high", .006) * (1 - crown); ds = L / (M - 1); mess = H.get("mess", .25); flow = H.get("flow", 1); fall = front * (ins < .022) > 1 - 0 * ins; fall = (front > .5) & (ins < .026) & (rs.rand(NL) < H.get("fringe", 0))
    beyond = np.where((R[:, 0] - part) * flow > 0, 1., -1.) if comb == "side" else np.ones(NL); down = np.array([0, -1, 0.]); x = R + Rn * .0008; X = [x]
    if comb == "side": want = np.c_[flow * beyond * (.95 + .1 * rnd[:, 0]), np.zeros(NL) + .0, -.42 - .35 * (1 - front) + .15 * rnd[:, 1] * mess]; rise = np.c_[flow * beyond * .25, .9 * np.ones(NL), .55 * front]
    elif comb == "back": want = np.c_[.45 * R[:, 0] / .06, np.zeros(NL), -np.ones(NL)] + rnd * mess * .5; rise = np.c_[.15 * R[:, 0] / .06, np.ones(NL), .35 * front]
    elif comb == "crop": want = np.c_[.35 * flow + .3 * rnd[:, 0] * mess, np.zeros(NL), .8 * front - .1]; rise = np.c_[0 * front, np.ones(NL), .35 * front]
    else: want = nearly(rnd) * .9 + Rn * .55 + np.c_[0 * front, 0 * front - .15, .45 * front]; rise = Rn + rnd * .35
    sides = np.c_[.0 * az, -np.ones(NL), np.where(az > 1.2, -.45, -.10) * (1 - back)] + rnd * mess * .35 if comb != "curls" else np.c_[0 * az, -.5 * np.ones(NL), -.1 * np.ones(NL)] + nearly(rnd) * .8 + Rn * .35
    want = nearly(nearly(want) * crown[:, None] + nearly(sides) * (1 - crown[:, None])); lift = H.get("lift", .75) * crown + .22 * (1 - crown); d = nearly(nearly(rise) * lift[:, None] + Rn * .35 + want * (1 - lift[:, None])); want[fall] = nearly(np.c_[.35 * flow * np.ones(fall.sum()) + .4 * rnd[fall, 0], -.75 * np.ones(fall.sum()), .55 * np.ones(fall.sum())])
    for j in range(1, M):
        t = j / (M - 1); a = H.get("turn", .30) * (.6 + .8 * t); dist, g = o.far(x); w = want.copy(); tang = w - g * np.maximum(0, (w * g).sum(1, keepdims=True) * (.35 if comb == "curls" else .9)) - g * np.minimum(0, (w * g).sum(1, keepdims=True)) * np.where(dist[:, None] < .004, 1, .2); d = nearly(d * (1 - a) + nearly(tang) * a + down * (.10 * t * crown[:, None] * (0 if comb == "curls" else 1))); x = x + d * ds[:, None]; dist, g = o.far(x); h = .0022 + High * np.minimum(1, 1.9 * t) * (1 - .30 * t) + .002 * rnd[:, 2] * mess; h = np.where(fall, np.minimum(h, .0035 + .010 * np.sin(np.pi * min(1, t * 1.1))), h); q = h - dist; x = x + g * np.where(q > 0, np.minimum(q, ds * .9), np.maximum(q, -ds * .55))[:, None]; X.append(x)
    X = np.stack(X, 1); X = smoothed(X, 2); r0, r1 = H.get("thick", (.0022, .0034)); s = np.linspace(0, 1, M); r = np.broadcast_to((r0 + (r1 - r0) * ss(0, .3, s)) * (1 - .45 * ss(.65, 1, s)), (NL, M)) * (.55 + .45 * crown)[:, None]; return [o.pack(X, r, 3)]
def rope(o, way, L, r, M=44, pull=None, steps=700, stiff=.02):
    """One thick rope, first laid along `way`, that comes to rest on whatever is worn there: a braid's middle line."""
    way = np.array(way, float); r = np.broadcast_to(r, (M,)); s = np.linspace(0, 1, M)
    for _ in range(3):  # (evenly along, as long as it is, kept off what it lies on)
        t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(way, axis=0), axis=1))]; way = np.stack([np.interp(s * min(L, t[-1]), t, way[:, a]) for a in range(3)], 1); way = np.r_[way, way[-1:] + [[0, -max(0, L - t[-1]), 0]]] if L > t[-1] + 1e-3 else way
        for _ in range(8): way[1:-1] = (way[:-2] + 2 * way[1:-1] + way[2:]) / 4; dist, g = o.far(way); rr = np.interp(np.linspace(0, 1, len(way)), s, r) + .003; way[1:] += (g * np.maximum(0, rr - dist)[:, None])[1:]
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(way, axis=0), axis=1))]; X = f32(np.stack([np.interp(s * L, t, way[:, a]) for a in range(3)], 1)); O = X.copy(); d0 = nearly(X[2] - X[0]); face = f32([[0, 0, 0], [1, 0, 0]]); pl = f32(pull(s)) if pull else f32(np.zeros((M, 3))); sf = np.ones(M, np.uint8); rr = f32(np.broadcast_to(r, (M,))); u8 = ctypes.POINTER(ctypes.c_ubyte); ip = ctypes.POINTER(ctypes.c_int)
    LIB.hang(fp(X), fp(O), fp(rr), 1, M, fp(f32([L / (M - 1)])), fp(f32(d0[None])), fp(f32([stiff])), fp(pl), sf.ctypes.data_as(u8), fp(f32(o.sd)), fp(o.go), ctypes.c_float(.005), o.gn.ctypes.data_as(ip), fp(face), 2, fp(f32((0, 0))), fp(f32(np.zeros((1, 6)))), 0, steps, ctypes.c_float(1 / 100), ctypes.c_float(.97), ctypes.c_float(.35), ctypes.c_float(1.0)); return smoothed(X.reshape(1, M, 3).astype(float), 6)[0]
def plait(who_, H, wear=None, seed=5):
    """Hair drawn back from the parting to one side of the neck, plaited, and laid over the shoulder. `over`: 1 their left, -1 their right; `long`: the plait (m); `thick`: how
    thick it is; `full`: how high the hair lies on the head; `part`: metres to their left; `free`: a few that came loose beside the face, as in `grow`."""
    o = Scalp(who_, H, wear, seed); rs, k, hc, ey, P = o.rs, o.k, o.hc, o.ey, o.P; sd = H.get("over", 1); part = H.get("part", .004); G = np.array([H.get("from", .046) * sd * k, ey - H.get("low", .092) * k, hc[2] - .058 * k]); NL = H.get("locks", 230); pick = o.spread(NL, np.where(o.ins < .010, .62, 1.) * np.where((np.abs(o.R[:, 0] - part) < .014) & (o.R[:, 2] > hc[2] - .03), .6, 1.)); R, Rn, ins, az = o.R[pick], o.Rn[pick], o.ins[pick], o.az[pick]; M = 18
    if H.get("edge"):  # (and rooted at the hairline itself, as the front view shows it: x, y over the eyes in mm)
        E_ = np.array([(s_ * x_, y_) for x_, y_ in H["edge"] for s_ in (1, -1)], float) / 1000; z_ = np.linspace(.18, -.05, 460); s_, _ = o.far(np.stack([np.repeat(E_[:, :1], 460, 1), np.repeat(ey + E_[:, 1:], 460, 1), np.broadcast_to(z_, (len(E_), 460))], -1)); p_ = np.c_[E_[:, 0], ey + E_[:, 1], z_[np.argmax(s_ < .0008, 1)]]; _, n_ = o.far(p_); keep = ins > .006
        if H.get("behind"):  # (and behind the ear, as the side view shows it: how far behind the eye's front, y; mm)
            B_ = np.array(H["behind"], float) / 1000; x_ = np.linspace(.084, .02, 300); b_ = np.repeat(np.array([1, -1]), len(B_)); B_ = np.r_[B_, B_]; q_ = np.stack([x_[None] * b_[:, None], np.repeat(ey + B_[:, 1:], 300, 1), np.repeat(H["front_z"] + B_[:, :1], 300, 1)], -1); s_, _ = o.far(q_); p2 = q_[np.arange(len(B_)), np.argmax(s_ < .0008, 1)]; from scipy.spatial import cKDTree as KD_; p2 = p2[KD_(o.R).query(p2)[0] < .016]; p_ = np.r_[p_, p2]; _, n_ = o.far(p_)  # (none on a collar)
        if H.get("seam"):  # (and all along the parting, on both sides of it: from the hairline to the crown, how far ahead of the head's middle, m)
            zs = np.repeat(hc[2] + np.linspace(*H["seam"]), 2); xs = part * (1 - .5 * np.linspace(0, 1, len(zs))) + np.tile([.0014, -.0014], len(zs) // 2) + rs.randn(len(zs)) * .0004; y_ = np.linspace(ey + .16, ey + .05, 300); q_ = np.stack([np.repeat(xs[:, None], 300, 1), np.broadcast_to(y_, (len(zs), 300)), np.repeat(zs[:, None], 300, 1)], -1); s_, _ = o.far(q_); p3 = q_[np.arange(len(zs)), np.argmax(s_ < .0006, 1)]; p_ = np.r_[p_, p3]; _, n_ = o.far(p_)
        R, Rn, ins, az = np.r_[R[keep], p_], np.r_[Rn[keep], n_], np.r_[ins[keep], np.full(len(p_), .001)], np.r_[az[keep], np.abs(np.arctan2(p_[:, 0], p_[:, 2] - hc[2]))]; NL = len(R)
    dG = np.linalg.norm(R - G, axis=1); layer = np.argsort(np.argsort(dG)) / NL; crown = ss(.0, .07, R[:, 1] - hc[1]); front = ss(1.5, .5, az); behind = ss(-.005, -.045, R[:, 2] - hc[2]); side = np.where(R[:, 0] > part * (1 - behind) + (rs.rand(NL) - .5) * H.get("mess", .006), 1., -1.); full = H.get("full", 1.0)
    # (hair from the temples goes over the ears and behind them: a point there comes first)
    e0, e1 = o.ear; W = np.c_[side * (e0[0] * .30 + e1[0] * .70 - .004), np.full(NL, e1[1] + H.get("over_ears", .004)), np.full(NL, e0[2] + .006)]; first = (az < 1.62) & (R[:, 1] > e0[1]); w0 = np.linalg.norm(W - R, axis=1); dG = np.where(first, w0 + np.linalg.norm(G - W, axis=1) * 1.05, dG)
    x = R + Rn * .0006; X = [x]; sw_ = H.get("sweep", 1.); d = nearly(np.c_[side * (1.0 * sw_ * front + .12), -.10 - .40 * sw_ * front * (1 - .5 * crown), -.62 - .3 * crown - .4 * (1 - sw_)] + Rn * H.get("up_first", .25) * crown[:, None]); left0 = dG * 1.12; ds = left0 / (M - 1); done = ~first
    for j in range(1, M):
        u = j / (M - 1); done = done | (np.linalg.norm(W - x, axis=1) < .020) | (x[:, 2] < W[:, 2] + .004); to = np.where(done[:, None], G - x, W - x); left = np.linalg.norm(to, axis=1); a = ss(.05, .55, u + .22 * (1 - front))[:, None]; dip = np.zeros((NL, 3)); dip[:, 1] = -H.get("dip", .30) * front * (1 - u) * (1 - a[:, 0]); d = nearly(d * (1 - .62 * a) + nearly(to) * a + dip); x = x + d * np.where(done, np.minimum(left * 1.05 / (M - j), ds * 1.8), ds)[:, None]; dist, g = o.far(x); h = .0026 + (.0024 + .0092 * full * layer * (.45 + .55 * crown + .35 * front)) * min(1, H.get("rises", (.30, .22))[0] + j * H.get("rises", (.30, .22))[1]) * (1 - .35 * ss(.75, 1, u)); q = h - dist; x = x + g * np.where(q > 0, q, q * .7)[:, None]; X.append(x)
    X = np.stack(X, 1); X[:, -1] = G + (rs.rand(NL, 3) - .5) * .012; X = smoothed(X, 5); s = np.linspace(0, 1, M); r = np.broadcast_to(.0016 + .0022 * ss(0, .2, s), (NL, M)).copy(); sets = [o.pack(X, r, 4)]
    # the plait's middle line, then its three strands crossing each other, each of many locks round its own middle
    R0 = H.get("thick", .0215) * k; Lb = H.get("long", .44) * k; SH1 = o.J["upperarm_l"][1]; g0 = G + np.array([.006 * sd, -.010, 0]); xs = H.get("lies", .100); w_ = [g0, g0 + [.030 * sd, -.045 * k, .018], [.088 * sd * k, SH1 + .080 * k, .010 * k], [xs * 1.04 * sd * k, SH1 + .045 * k, .070 * k]]
    for i in range(1, 9):  # (down the chest)
        y = SH1 + .045 * k - Lb * i / 9; z = np.linspace(.26, .02, 60); q = np.stack([np.full(60, (xs - .012 * i / 9) * sd * k), np.full(60, y), z], 1); dist, _ = o.far(q); w_.append(q[int(np.argmax(dist < R0 * .9))])
    C = H["laid"](o, G, R0, Lb) if H.get("laid") else rope(o, w_, Lb, R0 * np.interp(np.linspace(0, 1, 44), [0, .1, .5, 1], [.7, .95, 1, .72]), pull=lambda s: np.c_[sd * np.interp(s, [0, .15, .35, 1], [3.5, 3.5, -1.2, -1.6]), 0 * s, np.interp(s, [0, .1, .22, .5, 1], [0, 2.5, 6, 3.5, 1.5])]); Mb = H.get("plait_points", 60); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; u = np.linspace(0, 1, Mb); c = np.stack([np.interp(u * t[-1], t, C[:, a]) for a in range(3)], 1); tn = nearly(np.gradient(c, axis=0)); _, g = o.far(c); g = nearly(smoothed(g[None], 12)[0]); g = nearly(g - tn * (g * tn).sum(1, keepdims=True)); si = np.cross(tn, g); end = .90; ue = u * end; at = lambda A, v: np.stack([np.interp(v, u, A[:, a]) for a in range(3)], -1); size = R0 * (.70 + .30 * ss(0, .12, u)) * (1 - .36 * ss(.35, 1, u)); turns = end * t[-1] / (H.get("turn", .062) * k * R0 / (.0215 * k)); XB, RB, OB = [], [], []
    c_, g_, s_ = at(c, ue), at(g, ue), at(si, ue)
    for st in range(3):
        w = u * turns * 2 * np.pi + st * 2 * np.pi / 3; end_ = 1 - .62 * ss(.90, .985, u); mid = c_ + s_ * (np.sin(w) * size * .80 * end_)[:, None] + g_ * (np.sin(2 * w) * size * .40 * end_)[:, None]; tt = nearly(np.gradient(mid, axis=0)); xx = nearly(np.cross(tt, g_)); yy = np.cross(xx, tt); K = H.get("strand", 11)
        for j in range(K): f = j / K * 2 * np.pi + st; wide, high = .54 * size * (.45 + .55 * end_), .40 * size * (.55 + .45 * end_); wob = 1 + .10 * np.sin(w * .5 + j * 2.1); XB.append(mid + xx * (np.cos(f) * wide * wob)[:, None] + yy * (np.sin(f) * high * wob)[:, None]); OB.append(nearly(xx * np.cos(f) * .85 + yy * np.sin(f))); RB.append(size * .17)
    sets.append(o.pack(np.array(XB), np.array(RB), 2, np.array(OB)))
    # its loose end below the tie, and a few that came loose beside the face
    e0, eg, es, et = c_[-1], g_[-1], s_[-1], tn[-1]; tz = size[-1]; nt = 34; f = rs.rand(nt) * 2 * np.pi; q = np.sqrt(rs.rand(nt)); Lt = H.get("tail", .075) * k * (.75 + .4 * rs.rand(nt)); v = np.linspace(0, 1, 12); w = .55 * tz + .70 * tz * np.sin(np.minimum(1, v * 1.35) * 2.5); XT = e0 + (es[None, None] * (np.cos(f) * q)[:, None, None] + eg[None, None] * (np.sin(f) * q * .7)[:, None, None]) * w[None, :, None] + (np.array([0, -1, 0]) * .75 + et * .25)[None, None] * (Lt[:, None] * v[None])[..., None]; dist, g2 = o.far(XT); XT = XT + g2 * np.maximum(0, .004 - dist)[..., None]; sets.append(o.pack(XT, np.broadcast_to(.0022 * (1 - .5 * v), (nt, 12)), 4)); sets[0]["tie"] = dict(c=e0, t=et, o=eg, s=es, r=float(tz))
    if H.get("free"): fr = grow(who_, dict(locks=1, long=.2, thick=(.002, .003), free=H["free"], part=part, only_free=True, points=18, **{a: H[a] for a in ("up", "back") if a in H}), wear, seed); sets.append(fr[0] if isinstance(fr, list) else fr)
    return sets
def grow(who_, H, wear=None, seed=5):
    """`H`: from HAIR in cast_people.py. Returns the locks' lines (locks x points x 3) and what the page needs to know of each."""
    o = Scalp(who_, H, wear, seed); rs, k, hc, ey, P, J, A, body, parts, (e0, e1) = o.rs, o.k, o.hc, o.ey, o.P, o.J, o.A, o.body, o.parts, o.ear; sd, go, gn = o.sd, o.go, o.gn; R, Rn, ins, az = o.R, o.Rn, o.ins, o.az; part = H.get("part", .012); NL = H["locks"]; pick = o.spread(NL, np.where(ins < .012, .72, 1.0) * np.where((np.abs(R[:, 0] - part) < .020) & (R[:, 2] > hc[2] - .03), .62, 1.0) * np.where(R[:, 1] > hc[1] + .03, .85, 1.0)).tolist()
    free = H.get("free", []); pick += [int(np.argmin(np.linalg.norm(R[:, :2] - [fx * k / 1000, ey + fy * k / 1000], axis=1) + (R[:, 2] < hc[2]) * 9)) for fx, fy, _, _ in free]; NL += len(free); loose_ = np.zeros(NL, bool); loose_[NL - len(free):] = True  # (their roots, mm from between the eyes; how thick, mm; how long, m)
    if H.get("only_free"): pick = pick[-len(free):]; NL = len(free); loose_ = np.ones(NL, bool)
    R, Rn, ins, az = R[pick], Rn[pick], ins[pick], az[pick]; front = ss(1.45, .55, az); crown = ss(.005, .075, R[:, 1] - hc[1]); back = ss(1.7, 2.5, az); behind = ss(-.005, -.045, R[:, 2] - hc[2]); side = np.where(R[:, 0] > part * (1 - behind) + (rs.rand(NL) - .5) * H.get("mess", .012), 1., -1.); wide = np.clip(np.abs(R[:, 0]) / .045, .12, 1)
    # ---- how they leave the scalp, how long they are, how thick
    tuck = np.where(side > 0, *H.get("tuck", (0, 0))) * front * ss(.10, .055, R[:, 1] - ey - .02 * (1 - front)) * ~loose_; mid = np.exp(-((R[:, 0] - part) / .020) ** 2) * crown * (1 - behind)
    lift = H.get("lift", .6); d = Rn * (.30 + lift * (.45 + .55 * crown) + H.get("rise", .3) * mid)[:, None] + np.c_[side * (.55 * front + .30 * crown + .10) * (1 - behind + behind * wide), -.15 - .45 * (1 - crown), -.30 * front * (1 - .5 * crown) - .15 * crown - .95 * behind * crown]; d[:, 1] += lift * .35 * front * crown; d[:, 2] -= .9 * tuck; d /= np.linalg.norm(d, axis=1, keepdims=True); L = H["long"] * k * (1 + H.get("uneven", .16) * (rs.rand(NL) - .55)) * (.86 + .16 * crown + .04 * front); r0, r1 = H["thick"]; M = H.get("points", 22); s = np.linspace(0, 1, M); seg = L / (M - 1); dist_ = s[None] * L[:, None]; r = r0 + (r1 - r0) * ss(.0, (.075 - .035 * crown)[:, None], dist_) * (1 - .25 * ss(.8, 1, s))[None]; stiff = np.full(NL, H.get("stiff", .022)) * (.6 + .8 * crown) * (.8 + .4 * rs.rand(NL))
    for i, (_, _, th, ln) in zip(np.where(loose_)[0], free): L[i] = ln * k; seg[i] = L[i] / (M - 1); dist_[i] = s * L[i]; r[i] = th / 1000 * (.45 + .55 * ss(0, .12, s)); stiff[i] = .008; d[i] = Rn[i] * .7 + np.array([side[i] * .1, -.5, .25]); d[i] /= np.linalg.norm(d[i])
    x = R[:, None] + d[:, None] * dist_[..., None] * .55; x[..., 1] += .05 * s[None] * crown[:, None]; x += rs.randn(*x.shape) * .001
    # ---- a gentle hand: which locks come forward over the shoulders, which stay behind
    fw = np.array(H.get("front", (.75, .35))); forward = np.where(side > 0, fw[0], fw[1]) * ss(1.75, .9, az) > rs.rand(NL) * (1 - .35 * front); neck = J["neck_01"][1]; pull = np.zeros((NL, M, 3)); low = s[None] * np.ones((NL, 1)); pull[..., 2] += (np.where(forward, 3.2, -3.4)[:, None] * ss(.10, .35, low) * ss(1.0, .55, low)); pull[..., 0] += side[:, None] * (np.where(forward, .5, .3)[:, None]) * ss(.0, .3, low) + side[:, None] * H.get("out", 0) * (1 - .85 * back)[:, None] * ss(.05, .3, low) * ss(1.0, .7, low); pull[..., 2] -= tuck[:, None] * 16 * ss(.02, .10, low) * ss(.60, .40, low)
    pull[loose_] = 0; pull[loose_, :, 2] = 1.0
    if H.get("in"): w = forward * (side > 0) * H["in"]; pull[..., 0] -= w[:, None] * (.6 * ss(.35, .6, low) + H.get("out", 0) * .8 * ss(.05, .3, low) * ss(1.0, .7, low)); pull[..., 2] += w[:, None] * 2.0 * ss(.25, .5, low)
    soft = np.zeros((NL, M), bool); soft[loose_] = True; chin = A[152][1]; face = f32([[chin - .012, .052 * k, P[:N][:, 2].min() + 9 * 0 + hc[2] + .030], [chin + .020, .064 * k, hc[2] + .034], [A[61][1], .0690 * k, hc[2] + .036], [ey, .0745 * k, hc[2] + .036], [ey + .035, .0660 * k, hc[2] + .052], [ey + .060, .046 * k, hc[2] + .072]]); balls = []
    for sg, show in zip((1, -1), H.get("ears", (.6, 1))):
        if show: c = np.array([(e0[0] + e1[0]) / 2 * sg + .010 * sg, e0[1] + .014, (e0[2] + e1[2]) / 2 + .014]); balls.append([*c, .026, .042 * show + .008, .026 * show])
    x = x.reshape(-1, 3); X = f32(x); O = X.copy(); pull = f32(pull.reshape(-1, 3)); sf = np.ascontiguousarray(soft.reshape(-1), np.uint8); B = f32(np.array(balls).reshape(-1, 6)) if balls else f32(np.zeros((1, 6))); r = f32(r.reshape(-1))
    LIB.hang(fp(X), fp(O), fp(r), NL, M, fp(f32(seg)), fp(f32(d)), fp(f32(stiff)), fp(pull), sf.ctypes.data_as(ctypes.POINTER(ctypes.c_ubyte)), fp(f32(sd)), fp(go), ctypes.c_float(.005), gn.ctypes.data_as(ctypes.POINTER(ctypes.c_int)), fp(face), len(face), fp(f32(H.get("open", (0, 0)))), fp(B), len(balls), H.get("steps", 900), ctypes.c_float(1 / 100), ctypes.c_float(.985), ctypes.c_float(.35), ctypes.c_float(H.get("springy", 1.0)))
    X = X.reshape(NL, M, 3).astype(float)
    for _ in range(2): X[:, 1:-1] = (X[:, :-2] + 2 * X[:, 1:-1] + X[:, 2:]) / 4
    r = r.reshape(NL, M).astype(float)
    # (a lock that got caught and does not hang is left out)
    good = (X[:, 0, 1] - X[:, -1, 1] > .62 * L) & (np.linalg.norm(X[:, -1, [0, 2]] - X[:, 0, [0, 2]], axis=1) < .60 * L) | loose_; print("  caught:", int((~good).sum())); X, r, L, side, az, crown, ins, loose_ = X[good], r[good], L[good], side[good], az[good], crown[good], ins[good], loose_[good]; NL = len(X); kind = loose_.astype(int)
    # ---- single ones laid by hand: a curl on the forehead, one before the ear (mm from between the eyes; how far off the skin)
    if H.get("extra"):
        import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
        vs = np.concatenate([v for v, _ in parts]); o = np.cumsum([0] + [len(v) for v, _ in parts]); tr = BVHTree.FromPolygons([tuple(q) for q in vs], [list(dict.fromkeys((q + o[i]).tolist())) for i, (_, f) in enumerate(parts) for q in np.asarray(f)]); xs, rr = [], []
        for th, way in H["extra"]:
            pts = []
            for px, py, off in way: h, nr, _, _ = tr.ray_cast(Vector((px * k / 1000, ey + py * k / 1000, .5)), Vector((0, 0, -1))); h = np.array(h) if h is not None else np.array([px * k / 1000, ey + py * k / 1000, hc[2]]); nr = np.array(nr) if nr is not None else np.array([0, 0, 1.]); pts.append(h + nr * off / 1000)
            pts = np.array(pts); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; from scipy.interpolate import PchipInterpolator; q = PchipInterpolator(t, pts)(np.linspace(0, t[-1], M)); xs.append(q); rr.append(np.full(M, th / 1000) * (.35 + .65 * ss(0, .15, np.linspace(0, 1, M))))
        X, r, kind = np.concatenate([X, xs]), np.concatenate([r, rr]), np.r_[kind, np.ones(len(xs), int)]
    return dict(X=X, r=r, kind=kind, L=L, side=side, az=az, crown=crown, hc=hc, ey=ey, P=P, body=body, parts=parts, ins=ins, sd=(sd, go, gn))
def shade(sets):
    """How much light from all round reaches each point of the locks through the others (0 to 1), set by set."""
    h = .008; lo = np.min([G["X"].min((0, 1)) for G in sets], 0) - .05; n = np.ceil((np.max([G["X"].max((0, 1)) for G in sets], 0) + .05 - lo) / h).astype(int); D_ = np.zeros(n); from scipy.ndimage import gaussian_filter, map_coordinates
    for G in sets:
        X, r = G["X"], G["r"]; seg = np.linalg.norm(np.diff(X, axis=1), axis=2); seg = np.c_[seg, seg[:, -1:]]
        for a in np.linspace(0, 1, 3, endpoint=False): q = X.copy(); q[:, :-1] += (X[:, 1:] - X[:, :-1]) * a; i = ((q - lo) / h).astype(int).reshape(-1, 3); np.add.at(D_, tuple(i.T), (seg * r * 2 / 3).ravel())
    D_ = gaussian_filter(D_, .8) / h ** 3; sd, go, gn = sets[0]["sd"]; ii = np.arange(26) + .5; y = 1 - 1.75 * ii / 26; ph = ii * 2.39996; q = np.sqrt(1 - y * y); dirs = np.stack([q * np.cos(ph), y, q * np.sin(ph)], 1); w = .55 + .45 * np.maximum(y, 0); steps = np.arange(1, 22) * .010; r_ = []
    for G in sets:
        P = G["X"].reshape(-1, 3); out = np.zeros(len(P))
        for d, w_ in zip(dirs, w): p = P[:, None] + d * steps[:, None]; t = map_coordinates(D_, ((p - lo) / h).reshape(-1, 3).T, order=1).reshape(len(P), -1).sum(1) * .010; body = (map_coordinates(sd, ((p - go) / .005).reshape(-1, 3).T, order=1, mode="nearest").reshape(len(P), -1) < 0).any(1); out += w_ * np.exp(-t * .30) * np.where(body, .22, 1)
        r_.append((out / w.sum()).reshape(G["X"].shape[:2]))
    return r_
def pack_hair(path, sets):
    sets = sets if isinstance(sets, list) else [sets]; AO = shade(sets); arrays, info = [], dict(sets=[]); u = 0
    head = info["arrays"] = {}
    for z, (G, ao) in enumerate(zip(sets, AO)):
        X, r = G["X"], G["r"]; lo, hi = X.min((0, 1)), X.max((0, 1)); q = np.round((X - lo) / np.maximum(hi - lo, 1e-6) * 16383).astype(np.int64)
        def put(name, a, t): a = np.asarray(a).astype(t); raw = a.tobytes(); raw += b"\0" * (-len(raw) % 4); head[f"{name}{z}"] = [sum(map(len, arrays)), int(a.size), t]; arrays.append(raw)
        d1 = np.diff(q, axis=1, prepend=0); d1[:, 2:] = np.diff(d1, axis=1)[:, 1:]; put("x", (d1.transpose(2, 0, 1) + 32768) % 65536, "uint16"); put("r", np.round(r * 1e4), "uint8"); put("ao", np.round(np.clip(ao, 0, 1) * 255), "uint8"); put("kind", G["kind"], "uint8")
        if G.get("out") is not None: put("out", np.round(G["out"] * 100) + 128, "uint8")
        info["sets"].append(dict(n=X.shape[0], m=X.shape[1], lo=[round(float(v), 5) for v in lo], size=[round(float(v), 5) for v in hi - lo])); u += X.shape[0]
        if G.get("tie"): info["tie"] = {a: ([round(float(x), 5) for x in v] if np.ndim(v) else round(v, 5)) for a, v in G["tie"].items()}
    h = json.dumps(info, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); zz = gzip.compress(len(h).to_bytes(4, "little") + h + b"".join(arrays), 9); open(path, "wb").write(zz); print(os.path.basename(path), len(zz), "locks", u, "light", np.round([np.median(a) for a in AO], 2))
def worn(work, who_):
    """What they wear, if cast_wear.py has draped it already."""
    p = f"{work}/{who_}-wear.npz"
    if not os.path.exists(p): return None
    Z = np.load(p, allow_pickle=True); return [(Z[f"{n}_v"], Z[f"{n}_f"]) for n in Z["names"]] + ears(who_)
def ears(who_):
    """Somebody's own ears (ear.py), if their head was made after photos: hair lies on them, not in them."""
    p = f"{os.path.dirname(os.path.abspath(__file__))}/heads/{who_}.npz"
    if not os.path.exists(p): return []
    import ear; q = np.load(p); f = ear.shape_()["f"]; f = np.c_[f, f[:, 2]]; o = q["o"] / 1000 * [0, 1, 1]; return [(q["ear"][i] / 1e5 + o, f if i == 0 else f[:, [0, 2, 1, 1]]) for i in (0, 1)] if "ear" in q else []
if __name__ == "__main__":
    from cast_people import HAIR
    for w in sys.argv[3:]: H = HAIR[w]; pack_hair(f"{sys.argv[1]}/{w}-hair.bin", dict(hung=grow, short=short, plait=plait)[H.get("kind", "hung")](w, H, worn(sys.argv[2], w)))
