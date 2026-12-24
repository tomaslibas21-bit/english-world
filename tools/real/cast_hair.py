"""Long loose hair for the cast: every lock is a soft rope that is rooted in the scalp, hangs, lies on shoulders and chest and
keeps off its neighbours, until all of it has come to rest. The ropes are as thick as their curls are wide, so the hair gets its
volume by itself. The page (src/game/real/cast/locks.ts) winds the curls round them and draws the hairs.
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
    def far(S, Nn): d, i = cKDTree(S).query(G, 4, workers=2, distance_upper_bound=.12); ok = np.isfinite(d[:, 3]); i = np.where(np.isfinite(d), i, 0); s = ((G[:, None] - S[i]) * Nn[i]).sum(-1).mean(1); return np.where(ok, np.where(s < 0, -1, 1) * np.minimum(d[:, 0], .12), .12)
    a = far(S[own], Nn[own]); b = far(S[~own], Nn[~own]) if (~own).any() else np.full(len(G), .12); d = np.minimum(a, b); tuckd = (b < 0) & (b > -.034) & (a < .036); d = np.where(tuckd, -np.minimum(-b, .012), np.where((b < 0) & (a > 0), a, d)); return d.reshape(dim).astype(np.float32), np.array(lo, np.float32), dim.astype(np.int32)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def edge_line(f, up=0, back=0, nape=0):
    """The hair's edge above or below the eyes (m), from the forehead (0) round to the nape (pi)."""
    return np.interp(f, [0, .30, .55, .75, .92, 1.05, 1.2, 1.5, 1.75, 2.1, 2.6, 3.15], [.0705, .0700, .0655, .0570, .0440, .0200, .000, -.022, -.032, -.058, -.080, -.084]) + up * ss(1.2, .5, f) + back * ss(.3, .65, f) * ss(1.15, .8, f) + nape * ss(1.9, 2.4, f)
def grow(who_, H, wear=None, seed=5):
    """`H`: from HAIR in cast_people.py. Returns the locks' lines (locks x points x 3) and what the page needs to know of each."""
    S = CAST[who_]; P, J, _, W, up, _ = make(S); k = S["tall"] / 1.66; rs = np.random.RandomState(seed); four = lambda g: np.array([list(f) + [f[-1]] if len(f) == 3 else list(f) for f, q in zip(BASE_F, BASE_G) if q == g]); body = four("body"); A = face_shape.at(P); ey = P[group("helper-l-eye")][:, 1]; ey = (ey.max() + ey.min()) / 2; names = [n for n in RIG]; hw = W[:, names.index("head")]; hd = P[:N][hw[:N] > .95]; hc = np.array([0, ey + .035, (hd[:, 2].min() + np.percentile(hd[:, 2], 97)) / 2 - .012]); lo, hi = np.array([-.30, ey - .52, -.26]), np.array([.30, ey + .24, .30]); parts = [(P, body)]
    if wear is not None: parts += wear
    else: tights = four("helper-tights"); n = np.zeros_like(P); c = np.cross(P[tights[:, 2]] - P[tights[:, 0]], P[tights[:, 3]] - P[tights[:, 1]]); [np.add.at(n, tights[:, j], c) for j in range(4)]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; parts.append((P + n * .007, tights))
    sd, go, gn = solid(parts, lo, hi, .005)
    # ---- where they are rooted: evenly over the scalp, closer along the edge and the parting
    f_ = np.array([q for q in body if hw[q].min() > .5]); f_ = f_[P[f_].mean(1)[:, 1] > ey - .10]; q = np.concatenate([P[f_[:, [0, 1, 2]]], P[f_[:, [0, 2, 3]]]]); ar = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1); nn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12; i = rs.choice(len(q), 40000, p=ar / ar.sum()); u, v = rs.rand(2, 40000); m = u + v > 1; u[m], v[m] = 1 - u[m], 1 - v[m]; R = q[i, 0] + (q[i, 1] - q[i, 0]) * u[:, None] + (q[i, 2] - q[i, 0]) * v[:, None]; Rn = nn[i]
    az = np.abs(np.arctan2(R[:, 0], R[:, 2] - hc[2])); ins = R[:, 1] - ey - edge_line(az, H.get("up", 0), H.get("back", 0), H.get("nape", 0)); ear = P[:N][np.linalg.norm(target("ears/l-ear-scale-incr")[:N], axis=1) > .02]; e0, e1 = ear.min(0), ear.max(0); on_ear = (np.abs(R[:, 0]) > e0[0] - .002) & (R[:, 1] < e1[1] + .004) & (R[:, 2] > e0[2] - .012) & (R[:, 2] < e1[2] + .012); ok = (ins > 0) & ~on_ear; R, Rn, ins, az = R[ok], Rn[ok], ins[ok], az[ok]; part = H.get("part", .012); NL = H["locks"]; gap = np.where(ins < .012, .72, 1.0) * np.where((np.abs(R[:, 0] - part) < .020) & (R[:, 2] > hc[2] - .03), .62, 1.0) * np.where(R[:, 1] > hc[1] + .03, .85, 1.0); pick = []; dist = np.full(len(R), 9.); cur = int(np.argmin(np.linalg.norm(R - [part, ey + .08, hc[2] + .05], axis=1)))
    for _ in range(NL): pick.append(cur); dist = np.minimum(dist, np.linalg.norm(R - R[cur], axis=1)); cur = int(np.argmax(dist / gap))
    free = H.get("free", []); pick += [int(np.argmin(np.linalg.norm(R[:, :2] - [fx * k / 1000, ey + fy * k / 1000], axis=1) + (R[:, 2] < hc[2]) * 9)) for fx, fy, _, _ in free]; NL += len(free); loose_ = np.zeros(NL, bool); loose_[NL - len(free):] = True  # (their roots, mm from between the eyes; how thick, mm; how long, m)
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
def shade(G):
    """How much light from all round reaches each point of the locks through the others (0 to 1)."""
    X, r = G["X"], G["r"]; h = .008; lo = X.min((0, 1)) - .05; n = np.ceil((X.max((0, 1)) + .05 - lo) / h).astype(int); D_ = np.zeros(n); seg = np.linalg.norm(np.diff(X, axis=1), axis=2); seg = np.c_[seg, seg[:, -1:]]
    for a in np.linspace(0, 1, 3, endpoint=False): q = X.copy(); q[:, :-1] += (X[:, 1:] - X[:, :-1]) * a; i = ((q - lo) / h).astype(int).reshape(-1, 3); np.add.at(D_, tuple(i.T), (seg * r * 2 / 3).ravel())
    from scipy.ndimage import gaussian_filter, map_coordinates
    D_ = gaussian_filter(D_, .8) / h ** 3; sd, go, gn = G["sd"]; ii = np.arange(26) + .5; y = 1 - 1.75 * ii / 26; ph = ii * 2.39996; q = np.sqrt(1 - y * y); dirs = np.stack([q * np.cos(ph), y, q * np.sin(ph)], 1); w = .55 + .45 * np.maximum(y, 0); P = X.reshape(-1, 3); out = np.zeros(len(P)); steps = np.arange(1, 22) * .010
    for d, w_ in zip(dirs, w):
        p = P[:, None] + d * steps[:, None]; t = map_coordinates(D_, ((p - lo) / h).reshape(-1, 3).T, order=1).reshape(len(P), -1).sum(1) * .010; body = (map_coordinates(sd, ((p - go) / .005).reshape(-1, 3).T, order=1, mode="nearest").reshape(len(P), -1) < 0).any(1); out += w_ * np.exp(-t * .30) * np.where(body, .22, 1)
    return (out / w.sum()).reshape(X.shape[:2])
def pack_hair(path, G):
    X, r = G["X"], G["r"]; ao = shade(G); lo, hi = X.min((0, 1)), X.max((0, 1)); q = np.round((X - lo) / (hi - lo) * 16383).astype(np.int64); d = np.diff(q, axis=1, prepend=0); d2 = d.copy(); d2[:, 1:] = np.diff(d, axis=1, prepend=0)[:, 1:]; arrays, head = [], {}
    def put(name, a, t): a = np.asarray(a).astype(t); raw = a.tobytes(); raw += b"\0" * (-len(raw) % 4); head[name] = [sum(map(len, arrays)), int(a.size), t]; arrays.append(raw)
    d1 = np.diff(q, axis=1, prepend=0); d1[:, 2:] = np.diff(d1, axis=1)[:, 1:]; put("x", (d1.transpose(2, 0, 1) + 32768) % 65536, "uint16"); put("r", np.round(r * 1e4), "uint8"); put("ao", np.round(np.clip(ao, 0, 1) * 255), "uint8"); put("kind", G["kind"], "uint8"); info = dict(n=X.shape[0], m=X.shape[1], lo=[round(float(v), 5) for v in lo], size=[round(float(v), 5) for v in hi - lo], arrays=head); h = json.dumps(info, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); z = gzip.compress(len(h).to_bytes(4, "little") + h + b"".join(arrays), 9); open(path, "wb").write(z); print(os.path.basename(path), len(z), "locks", X.shape[0], "light", ao.min().round(2), np.median(ao).round(2), ao.max().round(2))
def worn(work, who_):
    """What they wear, if cast_wear.py has draped it already."""
    p = f"{work}/{who_}-wear.npz"
    if not os.path.exists(p): return None
    Z = np.load(p, allow_pickle=True); return [(Z[f"{n}_v"], Z[f"{n}_f"]) for n in Z["names"]]
if __name__ == "__main__":
    from cast_people import HAIR
    for w in sys.argv[3:]: pack_hair(f"{sys.argv[1]}/{w}-hair.bin", grow(w, HAIR[w], worn(sys.argv[2], w)))
