"""The desert's rocks, made once: mesas and buttes (hard beds stand as cliffs, soft ones lie as slopes, rain has cut them
and spread them out below), a chain of mountains all round, boulders. Heights are worked out on fine grids, worn down by
desert_rain.c, thinned with Blender and packed small.   python3 desert.py ../../public/real [SHOW_DIR]
desert.bin / desert-s.bin: 'DROC', how many; for each: points, triangles, box (6 floats); then the points (3 x uint16 in the
box, normal as 2 x int8 on an octahedron, open to the sky uint8, 0) and the triangles (3 x uint16)."""
import ctypes, os, subprocess, sys
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
import bpy
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]; SHOW = sys.argv[2] if len(sys.argv) > 2 else None
TMP = os.environ.get("TMP_DIR", "/tmp"); so = os.path.join(TMP, "desert_rain.so")
subprocess.check_call(["gcc", "-O3", "-march=native", "-ffast-math", "-shared", "-fPIC", os.path.join(HERE, "desert_rain.c"), "-o", so, "-lm"]); LIB = ctypes.CDLL(so); F = ctypes.POINTER(ctypes.c_float)
def rain(h, soft, drops, seed, cell, carry=5.0, take=0.35, leave=0.28, dry=0.018, life=90):
    h = np.ascontiguousarray(h, np.float32); s = np.ascontiguousarray(soft, np.float32); c = ctypes.c_float
    LIB.rain(h.ctypes.data_as(F), s.ctypes.data_as(F), h.shape[1], h.shape[0], 0, int(drops), ctypes.c_uint32(seed), c(carry), c(take), c(leave), c(dry), life, c(cell)); return h
RND = np.random.default_rng(7).random((256, 256)).astype(np.float32)
def vn(x, y):
    i, j = np.floor(x), np.floor(y); u, v = x - i, y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); i, j = i.astype(int), j.astype(int); g = lambda a, b: RND[(j + b) & 255, (i + a) & 255]
    return (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v
def fbm(x, y, n):
    s = t = 0; a = .5
    for k in range(n): s = s + a * vn(x + k * 17.3, y + k * 5.9); t += a; a *= .5; x = x * 2.03; y = y * 2.03
    return s / t
def ridge(x, y, n):
    s = t = 0; a = .5; w = 1
    for k in range(n): q = (1 - abs(vn(x + k * 11.7, y + k * 7.1) * 2 - 1)) ** 2; s = s + a * q * w; t += a; w = np.minimum(1, q * 1.6); a *= .5; x = x * 2.07; y = y * 2.07
    return s / t
def ss(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def mesa(seed, N, cell, plan, H, talus, beds, flute=1.0):
    """plan(x, y): how far inside the rock's outline a point lies (metres). beds: from the foot of the rock up: (share of the height, step back before it, how steep it stands)."""
    a = (np.arange(N) - N / 2) * cell; x, y = np.meshgrid(a, a); o = seed * 13.7
    d = plan(x + (fbm(x / 60 + o, y / 60, 4) - .5) * 46, y + (fbm(x / 60, y / 60 + o + 5, 4) - .5) * 46)
    d = d + (fbm(x / 26 + o, y / 26, 3) - .5) * 17
    joints = ridge(x / 13 + o, y / 13 + 3, 3) * 5.2 * flute + ridge(x / 5.1, y / 5.1 + o, 2) * 1.5 * flute # buttresses and the cracks between them
    T = H * talus; z = np.where(d < 0, T * np.clip(1 + d / (T * 2.0), 0, 1) ** 1.5, T); hard = np.zeros_like(z); back = 0; h0 = T
    for i, (share, step, lean) in enumerate(beds):
        back += step; e = d - back - joints * (.6 + .4 * vn(x / 31 + i * 9, y / 31)) + (vn(x / 9 + i * 7, y / 9) - .5) * 1.6; th = H * share; k = ss(0, max(lean * th, cell * 1.3), e); z = z + th * k; hard = np.maximum(hard, (k > .02) & (k < .98)); h0 += th; back += lean * th
        if step: z = z + np.clip(e + 1, 0, step * 1.6) * .22 * (k > .97)
    top = z > T + H * .1; z = z + top * (fbm(x / 21, y / 21 + o, 3) - .5) * 3.2 + (z > 0.3) * (fbm(x / 8, y / 8, 4) - .5) * 1.5 * ~top
    soft = np.where(hard > 0, .004, np.where(top, .04, 1.0)); soft = gaussian_filter(soft.astype(np.float32), .5)
    z = rain(z, soft, N * N * .42, seed * 31 + 7, cell, carry=2.2, take=.10, leave=.16); z = np.maximum(z, 0); return x, y, z.astype(np.float64)

def ao(z, cell, dirs=14, steps=(1, 2, 3, 5, 8, 13, 21, 34)):
    o = np.zeros_like(z); H, W = z.shape; j, i = np.mgrid[0:H, 0:W].astype(np.float32)
    for k in range(dirs):
        a = k / dirs * 2 * np.pi; m = np.zeros_like(z)
        for s in steps: q = map_coordinates(z, [np.clip(j + np.sin(a) * s, 0, H - 1), np.clip(i + np.cos(a) * s, 0, W - 1)], order=1); m = np.maximum(m, (q - z) / (s * cell))
        o += 1 - np.sin(np.arctan(m))
    return o / dirs

def thin(V, T, tris):
    """Blender's decimation, keeping the silhouette."""
    me = bpy.data.meshes.new("m"); me.from_pydata(V.tolist(), [], T.tolist()); ob = bpy.data.objects.new("m", me); bpy.context.scene.collection.objects.link(ob); mod = ob.modifiers.new("d", "DECIMATE"); mod.ratio = min(1, tris / len(T)); mod.use_collapse_triangulate = True
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v = np.empty(len(e.vertices) * 3); e.vertices.foreach_get("co", v); e.calc_loop_triangles(); t = np.empty(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get("vertices", t); bpy.data.objects.remove(ob); return v.reshape(-1, 3), t.reshape(-1, 3)
def grid_mesh(x, y, z, keep):
    H, W = z.shape; V = np.stack([x, y, z], -1).reshape(-1, 3); q = np.arange(H * W).reshape(H, W); a, b, c, d = q[:-1, :-1], q[:-1, 1:], q[1:, :-1], q[1:, 1:]; k = keep.reshape(H, W); f = k[:-1, :-1] | k[:-1, 1:] | k[1:, :-1] | k[1:, 1:]
    T = np.concatenate([np.stack([a, b, d], -1)[f], np.stack([a, d, c], -1)[f]]); u = np.unique(T); m = np.full(len(V), -1); m[u] = np.arange(len(u)); return V[u], m[T]
def finish(x, y, z, keep, cell, sizes, sink, origin):
    """The finely shaded grid thinned to each of `sizes` triangles; normals and shade come from the fine one."""
    o = ao(z, cell); gy, gx = np.gradient(gaussian_filter(z, .6), cell); V, T = grid_mesh(x, y, z - sink, keep); out = []
    for n in sizes:
        v, t = thin(V, T, n); i, j = (v[:, 0] - origin[0]) / cell, (v[:, 1] - origin[1]) / cell; s = lambda g: map_coordinates(g, [j, i], order=1, mode="nearest"); N = np.stack([-s(gx), -s(gy), np.ones(len(v))], -1); N /= np.linalg.norm(N, axis=1, keepdims=True); out.append((v, N, s(o), t))
    return out
def pack(L, path):
    b = [b"DROC", np.uint32(len(L)).tobytes()]
    for v, n, a, t in L: # (Blender's z is up: here y is, and y ahead is -z)
        p = np.stack([v[:, 0], v[:, 2], -v[:, 1]], -1); m = np.stack([n[:, 0], n[:, 2], -n[:, 1]], -1); lo, hi = p.min(0), p.max(0); q = np.round((p - lo) / np.maximum(hi - lo, 1e-6) * 65535).astype(np.uint16); m /= np.abs(m).sum(1, keepdims=True); e = m[:, [0, 2]]; w = m[:, 1] < 0; f = (1 - np.abs(e[:, ::-1])) * np.where(e >= 0, 1, -1); e = np.where(w[:, None], f, e); assert len(p) < 65536
        r = np.zeros(len(p), np.dtype([("p", "<u2", 3), ("n", "i1", 2), ("a", "u1"), ("x", "u1")])); r["p"] = q; r["n"] = np.round(np.clip(e, -1, 1) * 127); r["a"] = np.round(np.clip(a, 0, 1) * 255)
        # triangles seen from outside, in an order the graphics card likes
        c = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); g = (c * m[t].sum(1)).sum(1) < 0; t = t.copy(); t[g] = t[g][:, ::-1]; b += [np.uint32([len(p), len(t)]).tobytes(), np.float32([*lo, *hi]).tobytes(), r.tobytes(), t.astype("<u2").tobytes(), b"\0" * (-(len(p) * 10 + len(t) * 6) % 4)]
    open(path, "wb").write(b"".join(b)); print(path, os.path.getsize(path) // 1024, "KB", [len(q[3]) for q in L])

box = lambda x, y, a, b, r=0: np.minimum(a - abs(x * np.cos(r) + y * np.sin(r)), b - abs(-x * np.sin(r) + y * np.cos(r)))
BIG, SMALL = [], []
def add(name, x, y, z, cell, pc, ph, sink=2.2, keep=None):
    a, b = finish(x, y, z, z > .12 if keep is None else keep, cell, (pc, ph), sink, (x[0, 0], y[0, 0])); BIG.append(a); SMALL.append(b); print(name, z.max().round(1), len(a[3]), len(b[3]), flush=True)
    if SHOW:
        import cv2; gy, gx = np.gradient(z, cell); s = np.clip((.5 * -gx - .6 * -gy + .55) / np.sqrt(gx ** 2 + gy ** 2 + 1), 0, 1); cv2.imwrite(f"{SHOW}/{name}.png", (np.clip(s * .8 + .2, 0, 1) * ao(z, cell) * 255).astype(np.uint8))
Q = float(os.environ.get("QUICK", 1)) # (QUICK=2: coarser, to try things out)
n = lambda v: int(v / Q)
add("butte", *mesa(1, n(460), .62 * Q, lambda x, y: 44 - np.hypot(x * 1.05, y * .85), 74, .36, [(.12, 0, .12), (.06, 5, .7), (.46, 3, .05)]), .62 * Q, 5200, 1700)
add("mesa", *mesa(2, n(560), 1.05 * Q, lambda x, y: box(x, y, 165, 62, .1), 56, .38, [(.10, 0, .1), (.12, 7, .9), (.30, 4, .06), (.10, 5, .1)]), 1.05 * Q, 7000, 2300)
add("table", *mesa(3, n(560), 1.3 * Q, lambda x, y: np.maximum(np.minimum(box(x, y, 190, 130, -.3), np.hypot(x - 120, y + 110) - 85), 60 - np.hypot(x + 150, y - 60)), 66, .40, [(.14, 0, .1), (.10, 9, .9), (.36, 5, .06)]), 1.3 * Q, 7500, 2400)
add("towers", *mesa(4, n(520), .7 * Q, lambda x, y: np.maximum(np.maximum(26 - np.hypot(x + 46, y * .8), 17 - np.hypot(x - 22, y - 12)), 8.5 - np.hypot(x - 62, y + 6)), 82, .34, [(.10, 0, .12), (.05, 4, .8), (.52, 1.5, .035)], .8), .7 * Q, 5600, 1800)
add("fin", *mesa(5, n(520), .72 * Q, lambda x, y: np.minimum(box(x, y, 118, 15, .12), 9 + 14 * np.sin(x / 19 + 1) + 10 * np.sin(x / 8.3)), 40, .42, [(.16, 0, .1), (.38, 2.5, .05)], .8), .72 * Q, 5200, 1700)
def hill(seed, N, cell, R, H):
    a = (np.arange(N) - N / 2) * cell; x, y = np.meshgrid(a, a); d = np.hypot(x * .8, y * 1.15) + (fbm(x / 50 + seed, y / 50, 4) - .5) * R * 1.1; z = H * ss(R, R * .1, d) * (.55 + .75 * ridge(x / 58 + seed, y / 58, 4)); z = rain(z, np.ones_like(z), N * N * .7, seed, cell, carry=3, take=.14, leave=.18); return x, y, np.maximum(z.astype(float), 0)
add("hill", *hill(9, n(420), .8 * Q, 118, 40), .8 * Q, 4200, 1400)
# ---- the mountains all round: 3 to 7 km off, lower where the sun goes down (ahead, a little to the right)
N, cell = n(1024), 14.5 * Q; a = (np.arange(N) - N / 2) * cell; x, y = np.meshgrid(a, a); r = np.hypot(x, y); az = np.arctan2(x, y); band = ss(2900, 4300, r + (fbm(x / 1500, y / 1500 + 7, 3) - .5) * 1500) * ss(7350, 6300, r); low = np.exp(-((az - .1) / .42) ** 2)
h = band * (70 + 470 * (ridge(x / 2100 + 3, y / 2100 + 1, 6) ** 1.25) * (.5 + .75 * fbm(x / 3100, y / 3100 + 4, 3))) * (1 - .42 * low) * (.75 + .35 * ss(3000, 6500, r)); h = rain(h, np.ones_like(h), N * N * .8, 3, cell, carry=3, take=.16, leave=.18, life=70); h = gaussian_filter(h, .45)
print("highest seen from the road", np.degrees(np.arctan((h / np.maximum(r, 1))[r > 2500].max())).round(2), "deg; where the sun sets", np.degrees(np.arctan((h / np.maximum(r, 1))[abs(az - .22) < .06].max())).round(2)); add("range", x, y, h.astype(float), cell, 15000, 5200, sink=14, keep=h > 5)

# ---- boulders: a ball broken along a few planes, its edges worn
for k in range(5):
    m = 40; u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 2 * m + 1)[:-1], np.linspace(-np.pi / 2, np.pi / 2, m + 1)); D = np.stack([np.cos(v) * np.cos(u), np.cos(v) * np.sin(u), np.sin(v)], -1).reshape(-1, 3); g = np.random.default_rng(k + 40); R = np.ones(len(D)) * 1.25
    for _ in range(15): p = g.normal(size=3); p[2] = p[2] * .8; p /= np.linalg.norm(p); c = D @ p; cut = g.uniform(.58, 1.0); R = np.where(c > .05, -np.log(np.exp(-14 * R) + np.exp(-14 * cut / np.maximum(c, .05))) / 14, R)
    R = np.minimum(R, 3); P = D * R[:, None] * [1.15, .9, .72]; bump = (fbm(P[:, 0] * 2.6 + k, P[:, 1] * 2.6 + P[:, 2] * 1.9, 4) - .5) * .13; P = P * (1 + bump)[:, None]; W = 2 * m; q = np.arange(len(D)).reshape(m + 1, W); aa, bb, cc, dd = q[:-1], np.roll(q[:-1], -1, 1), q[1:], np.roll(q[1:], -1, 1); T = np.concatenate([np.stack([aa, bb, dd], -1).reshape(-1, 3), np.stack([aa, dd, cc], -1).reshape(-1, 3)])
    out = []
    for size in (420, 130):
        vv, tt = thin(P, T, size); fn = np.cross(vv[tt[:, 1]] - vv[tt[:, 0]], vv[tt[:, 2]] - vv[tt[:, 0]]); nn = np.zeros_like(vv); [np.add.at(nn, tt[:, i], fn) for i in range(3)]; nn *= np.sign((nn * vv).sum(1).mean()); nn /= np.linalg.norm(nn, axis=1, keepdims=True); out.append((vv, nn, np.clip(.45 + .55 * (vv[:, 2] + .5) + nn[:, 2] * .2, .25, 1), tt))
    BIG.append(out[0]); SMALL.append(out[1])
pack(BIG, os.path.join(OUT, "desert.bin")); pack(SMALL, os.path.join(OUT, "desert-s.bin"))
