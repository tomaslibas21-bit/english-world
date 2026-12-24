"""Bakes how much light gets everywhere on a car (Blender), makes the rougher ones for further off, and packs them small.
A file for each car (public/real/cars/NAME.bin, the phone's NAME-s.bin): gzip of a length, a JSON text and the numbers."""
import numpy as np, json, gzip, os
import bpy
from cars_kit import A, M, join, unit
B = lambda p: np.c_[p[:, 0], -p[:, 2], p[:, 1]]
def mesh(name, V, T, me=None): me = bpy.data.meshes.new(name); me.from_pydata(B(V).tolist(), [], T.tolist()); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); return me
def bake(l, ground=True, samples=48, far=1.1, blind=("glass", "lens", "cover")):
    """light on each point of each sheet (0 to 1); l: (kind, sheet); glass lets it through, what lies on something has the light of what it lies on"""
    from scipy.spatial import cKDTree
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = samples; W = bpy.data.worlds.new("w"); sc.world = W; W.light_settings.distance = far; sc.cycles.use_denoising = False; own = [k not in blind and not m.thin for k, m in l]
    x = [m for (k, m), o in zip(l, own) if o]; V = np.concatenate([m.V for m in x]); N = np.concatenate([m.N for m in x]); n = np.cumsum([0] + [len(m.V) for m in x]); T = np.concatenate([m.T + a for m, a in zip(x, n)])
    # (both halves become one: a point on an open edge would get no light from the missing side)
    _, one, back_ = np.unique(np.c_[np.round(V, 5), np.round(N, 2)], axis=0, return_index=True, return_inverse=True); back_ = back_.ravel(); V0, V, N, T = V, V[one], N[one], back_[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; T = T[np.unique(np.sort(T, 1), axis=0, return_index=True)[1]]
    me = mesh("car", V, T); me.normals_split_custom_set_from_vertices(B(N).tolist()); o = bpy.data.objects.new("car", me); sc.collection.objects.link(o); m = bpy.data.materials.new("m"); m.use_nodes = True; me.materials.append(m); me.color_attributes.new("ao", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = me.color_attributes["ao"]
    if ground: bpy.ops.mesh.primitive_plane_add(size=30)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; sc.render.bake.target = "VERTEX_COLORS"; bpy.ops.object.bake(type="AO"); a = np.zeros(len(V) * 4, np.float32); me.color_attributes["ao"].data.foreach_get("color", a); a = a.reshape(-1, 4)[:, 0][back_]; V = V0; out, i = [], 0; tree = cKDTree(V)
    for (k, m), o in zip(l, own):
        if k in blind: out.append(np.ones(len(m.V)))
        elif not o: d, j = tree.query(m.V, 4); w = 1 / (d + .01); out.append((a[j] * w).sum(1) / w.sum(1))
        else: out.append(a[n[i]:n[i + 1]]); i += 1
    return out
def order(T, nv):
    """faces so that neighbours follow each other (the graphics card and gzip both like that)"""
    from collections import deque; of = [[] for _ in range(nv)]
    for f, t in enumerate(T.tolist()):
        for v in t: of[v].append(f)
    T_ = T.tolist(); live = [len(x) for x in of]; done = np.zeros(len(T), bool); time = np.zeros(nv, int); s = 20; out = []; dead = []; cur = 0; f = 0
    while f >= 0:
        near = []
        for t in of[f]:
            if done[t]: continue
            for v in T_[t]:
                near.append(v); dead.append(v); live[v] -= 1
                if s - time[v] > 16: time[v] = s; s += 1
            out.append(t); done[t] = True
        best, f = -1, -1
        for v in near:
            if live[v] > 0: p = s - time[v] if s - time[v] + 2 * live[v] <= 16 else 0
            else: continue
            if p > best: best, f = p, v
        while f < 0 and dead: v = dead.pop(); f = v if live[v] > 0 else -1
        while f < 0 and cur < nv: f = cur if live[cur] > 0 else -1; cur += 1
    return T[out]
def even(m, a, n=3):
    """light without the grain of few rays: each point a little like its neighbours that look the same way"""
    E = np.unique(np.sort(np.stack([m.T, np.roll(m.T, -1, 1)], -1).reshape(-1, 2), 1), axis=0); E = E[(m.N[E[:, 0]] * m.N[E[:, 1]]).sum(1) > .9]; a = np.asarray(a, float)
    for _ in range(n): s, k = a.copy(), np.ones(len(a)); np.add.at(s, E[:, 0], a[E[:, 1]]); np.add.at(s, E[:, 1], a[E[:, 0]]); np.add.at(k, E[:, 0], 1); np.add.at(k, E[:, 1], 1); a = s / k
    return a
zig = lambda v: np.where(v < 0, -2 * v - 1, 2 * v)
class Box:
    """numbers for one file; each list low bytes first, then the high ones"""
    def __init__(s): s.b, s.n, s.at = [], 0, {}
    def put(s, name, a): b = a.tobytes(); s.at[name] = [s.n, len(a)]; s.b.append(b); s.n += len(b)
    def planes(s, name, a): a = a.astype(np.uint32); s.put(name, np.r_[(a & 255).astype(np.uint8), (a >> 8).astype(np.uint8)]); s.at[name][1] = len(a)
STEP = .0004
def oct(N):
    l = np.abs(N).sum(1, keepdims=True); N = np.where(l > 1e-6, N, [[0, 1, 0]]); n = N / np.abs(N).sum(1, keepdims=True); assert np.isfinite(n).all(), "a normal that is no number (it would spoil all that come after it)"; p = n[:, :2].copy(); f = n[:, 2] < 0; p[f] = (1 - np.abs(n[f][:, [1, 0]])) * np.where(n[f, :2] >= 0, 1, -1); return p
def put(box, key, l, kinds, bits=10, step=STEP):
    """one sheet of all of l: (kind, sheet, light)"""
    m = join([x[1] for x in l]); K = np.concatenate([np.full(len(x[1].V), kinds.index(x[0])) for x in l]); O = np.concatenate([np.clip(x[2], 0, 1) for x in l]); P = np.round(m.V / step).astype(int); N = np.round(oct(m.N) * (2 ** bits / 2 - 1)).astype(int); U = np.round(np.clip(m.uv, 0, 1) * 4095).astype(int); O = np.round(O * 31).astype(int)
    u, i = np.unique(np.c_[P, N, U, K, O], axis=0, return_inverse=True); T = i.ravel()[m.T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; T = order(T, len(u)); f = T.ravel(); _, first = np.unique(f, return_index=True); o = f[np.sort(first)]; to = np.full(len(u), -1); to[o] = np.arange(len(o)); u = u[o]; f = to[f]; hw = np.maximum.accumulate(np.r_[-1, f])[:-1]
    # (a new point is told as the step from where one would expect it: across the edge it hangs on)
    g = np.zeros((len(u), 3), int); far = {}; n = 0
    for t in f.reshape(-1, 3).tolist():
        for e in range(3):
            if t[e] == n:
                a, b = t[(e + 1) % 3], t[(e + 2) % 3]
                if a < n and b < n: g[n] = (a, b, far.get((a, b), -1))
                elif n: q = a if a < n else b if b < n else n - 1; g[n] = (q, q, -1)
                else: g[n] = (-1, -1, -1)
                n += 1
        for e in range(3): far[t[(e + 1) % 3], t[e]] = t[(e + 2) % 3]
    # (a normal as the step from what the faces round the point say: small nearly everywhere)
    F = f.reshape(-1, 3); W = u[:, :3].astype(float); fn = np.cross(W[F[:, 1]] - W[F[:, 0]], W[F[:, 2]] - W[F[:, 0]]); vn = np.zeros_like(W); [np.add.at(vn, F[:, e], fn) for e in range(3)]; told = np.round(oct(vn) * (2 ** bits / 2 - 1)).astype(int)
    a, b, c = g.T; pre = np.where(c[:, None] >= 0, u[a] + u[b] - u[c], (u[a] + u[b]) >> 1); pre[:, 3:] = (u[a][:, 3:] + u[b][:, 3:]) >> 1; pre[0] = 0; pre[:, 3:5] = told; d = u - pre
    box.planes(key + "f", hw + 1 - f); box.planes(key + "p", zig(d[:, :3]).T.ravel()); box.planes(key + "n", zig(d[:, 3:5]).T.ravel()); box.planes(key + "u", zig(d[:, 5:7]).T.ravel()); box.put(key + "k", u[:, 7].astype(np.uint8)); box.put(key + "o", (d[:, 8] & 255).astype(np.uint8)); return len(f) // 3
