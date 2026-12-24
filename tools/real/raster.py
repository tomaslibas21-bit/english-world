"""Which triangle covers each dot of a picture, and where in it: a small z-buffer in C. For laying photographs on heads (head_skin.py) and quick looks.
    tri, bary, depth = raster(xy, z, faces, w, h)      xy: points in dots, z: more is nearer; tri: -1 where nothing is"""
import numpy as np, ctypes, subprocess, tempfile, os
SRC = r"""
#include <math.h>
void go(const float *p, const float *z, const int *f, int nf, int w, int h, int *tri, float *b, float *d) {
  for (int i = 0; i < w * h; i++) { tri[i] = -1; d[i] = -1e30f; }
  for (int t = 0; t < nf; t++) { const int *q = f + t * 3; const float *A = p + q[0] * 2, *B = p + q[1] * 2, *C = p + q[2] * 2; float ar = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (fabsf(ar) < 1e-9f) continue;
    int x0 = (int)floorf(fminf(A[0], fminf(B[0], C[0]))), x1 = (int)ceilf(fmaxf(A[0], fmaxf(B[0], C[0]))), y0 = (int)floorf(fminf(A[1], fminf(B[1], C[1]))), y1 = (int)ceilf(fmaxf(A[1], fmaxf(B[1], C[1]))); if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > w - 1) x1 = w - 1; if (y1 > h - 1) y1 = h - 1;
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) { float X = x + .5f, Y = y + .5f, u = ((X - A[0]) * (C[1] - A[1]) - (Y - A[1]) * (C[0] - A[0])) / ar, v = ((B[0] - A[0]) * (Y - A[1]) - (B[1] - A[1]) * (X - A[0])) / ar; if (u < -1e-4f || v < -1e-4f || u + v > 1.0001f) continue; float s = z[q[0]] * (1 - u - v) + z[q[1]] * u + z[q[2]] * v; int i = y * w + x; if (s > d[i]) { d[i] = s; tri[i] = t; b[i * 3] = 1 - u - v; b[i * 3 + 1] = u; b[i * 3 + 2] = v; } } } }
"""
_d = tempfile.mkdtemp(); open(_d + "/r.c", "w").write(SRC); subprocess.check_call(["gcc", "-O3", "-march=native", "-ffast-math", "-shared", "-fPIC", _d + "/r.c", "-o", _d + "/r.so", "-lm"]); _L = ctypes.CDLL(_d + "/r.so")
def raster(xy, z, f, w, h):
    f32 = lambda a: np.ascontiguousarray(a, np.float32); p, z, f = f32(xy), f32(z), np.ascontiguousarray(f, np.int32); tri, b, d = np.empty((h, w), np.int32), np.zeros((h, w, 3), np.float32), np.empty((h, w), np.float32); c = lambda a, t: a.ctypes.data_as(ctypes.POINTER(t)); _L.go(c(p, ctypes.c_float), c(z, ctypes.c_float), c(f, ctypes.c_int), len(f), w, h, c(tri, ctypes.c_int), c(b, ctypes.c_float), c(d, ctypes.c_float)); return tri, b, d
def pick(a, f, tri, b, none=0.):
    """What `a` (one row a point) is at every dot."""
    o = np.full(tri.shape + a.shape[1:], none, np.float32); m = tri >= 0; q = a[np.asarray(f)[tri[m]]]; o[m] = (q * b[m][(...,) + (None,) * (a.ndim - 1)]).sum(1); return o
