"""Shapes one cell of the grotto (0 to 4) and lays its skin out for the light map:
GROTTO=dir python3 shape.py CELL [step 0.06] [triangles 100000]   ->  dir/fine-CELL.npz (for the bake), dir/cell-CELL.npz; a fourth word -s: the same for phones"""
import sys, time, numpy as np
import cave as G
import pyfqmr
i = int(sys.argv[1]); step = float(sys.argv[2]) if len(sys.argv) > 2 else .06; N = int(sys.argv[3]) if len(sys.argv) > 3 else 185000; t = time.time()
SFX = sys.argv[4] if len(sys.argv) > 4 else ""  # ("-s": a simpler one for phones, from the fine shape that is there already)
G.place(G.furnish())
if SFX: d = np.load(f"{G.TMP}/fine-{i}.npz"); V, F = d["V"].astype(np.float64), d["F"]
else: V, F = G.cell(i, step); np.savez(f"{G.TMP}/fine-{i}.npz", V=V.astype(np.float32), F=F.astype(np.int32))
print("fine", len(V), len(F), round(time.time() - t), "s", flush=True)
T = V[F]; c = T.mean(1); tn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); g = np.stack([G.field(c + e) - G.field(c - e) for e in np.eye(3) * .02], -1); F = F[:, ::-1] if (tn * g).sum() < 0 else F
# simpler where nobody comes near, finer along the way, finest on cut stone (their seams stay as they are)
_, m = G.field(c, True); xz = np.array(G.P["sacbe"]); pd = np.full(len(c), 99.)
for (ax, az), (bx, bz) in zip(xz, xz[1:]): dx, dz = bx - ax, bz - az; q = np.clip(((c[:, 0] - ax) * dx + (c[:, 2] - az) * dz) / (dx * dx + dz * dz), 0, 1); pd = np.minimum(pd, np.hypot(c[:, 0] - ax - dx * q, c[:, 2] - az - dz * q))
kind = np.where((m[:, 4] > .5) & (m[:, 5] < .3), 2, np.where((c[:, 1] < 4.2) & (c[:, 1] > -.6) & (np.array([G.inside(x, z) for x, z in c[:, [0, 2]].astype(float)]) > -1.6), 1, 0)); share = {0: .36, 1: .59, 2: .05}; VV, FF, nv = [], [], 0
for k in (0, 1, 2):
    if not (kind == k).any(): continue
    v, f = G.clean(V, F[kind == k]); s = pyfqmr.Simplify(); s.setMesh(v.astype(np.float64), f.astype(np.int32)); s.simplify_mesh(target_count=int(N * share[k]), aggressiveness=4.4, max_iterations=220, preserve_border=True, verbose=False); v, f, _ = s.getMesh(); print("part", k, (kind == k).sum(), "->", len(f), flush=True); VV.append(np.asarray(v)); FF.append(np.asarray(f) + nv); nv += len(v)
v, f = np.concatenate(VV), np.concatenate(FF); key = np.round(v * 2048).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); v, f = v[first], inv.reshape(-1)[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; v, f = G.clean(v, f); print("simple", len(v), len(f), round(time.time() - t), "s", flush=True)
# (back onto the rock itself, and its true normals)
# (each point's own direction is taken over as much of the rock as its faces cover: fine grain between them would only make them flicker)
el = np.zeros(len(v)); cn = np.zeros(len(v))
for a_, b_ in ((0, 1), (1, 2), (2, 0)): l_ = np.linalg.norm(v[f[:, a_]] - v[f[:, b_]], axis=1); np.add.at(el, f[:, a_], l_); np.add.at(cn, f[:, a_], 1); np.add.at(el, f[:, b_], l_); np.add.at(cn, f[:, b_], 1)
e = np.clip(.45 * el / np.maximum(cn, 1), .025, .16)[:, None]; g = 0
for w_ in (.5, 1.): g = g + np.stack([(G.field(v + d * e * w_) - G.field(v - d * e * w_)) / (2 * e[:, 0] * w_) for d in np.eye(3)], -1)
fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); vn_ = np.zeros_like(v); [np.add.at(vn_, f[:, k], fn) for k in range(3)]; vn_ /= np.linalg.norm(vn_, axis=1, keepdims=True) + 1e-9
n = g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6) + vn_ * .8; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; m = G.field(v, True)[1]
# the skin cut into pieces (charts.c), nearer the eye with more light map than under the roof, and laid out on one sheet
import ctypes as C, os, subprocess
if not os.path.exists(f"{G.TMP}/charts.so") or os.path.getmtime(f"{G.TMP}/charts.so") < os.path.getmtime(f"{G.HERE}/charts.c"): subprocess.check_call(["gcc", "-O3", "-march=native", "-ffast-math", "-shared", "-fPIC", "-o", f"{G.TMP}/charts.so", f"{G.HERE}/charts.c", "-lm"])
q = lambda a: a.ctypes.data_as(C.c_void_p); v, f = v.astype(np.float32), f.astype(np.int32).copy(); c = np.zeros(len(f), np.int32); uv = np.zeros((len(f) * 3, 2), np.float32); C.CDLL(f"{G.TMP}/charts.so").charts(q(v), len(v), q(f), len(f), q(c), q(uv), C.c_float(.42))
uv = np.nan_to_num(uv); _, c = np.unique(c, return_inverse=True); cy = np.bincount(c, v[f].mean(1)[:, 1]) / np.bincount(c); sc = np.interp(cy, [-2.5, -.6, -.1, 2.5, 5, 9], [.45, .6, 1.2, 1.15, .85, .62]); uv *= np.repeat(sc[c], 3)[:, None]
key, first, inv = np.unique(np.stack([f.ravel(), np.repeat(c, 3)], 1), axis=0, return_index=True, return_inverse=True); vm = key[:, 0]; uv = uv[first]; f = inv.reshape(-1, 3).astype(np.int32); v, n, m = v[vm], n[vm], m[vm]; print("charts", c.max() + 1, "points", len(v), flush=True)
lo = np.full((c.max() + 1, 2), 1e9); np.minimum.at(lo, key[:, 1], uv); uv = uv - lo[key[:, 1]]
e1, e2 = uv[f[:, 1]] - uv[f[:, 0]], uv[f[:, 2]] - uv[f[:, 0]]; area = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2; tpu = (.80 * 2048 ** 2 / area) ** .5
cid = np.ascontiguousarray(key[:, 1], np.int32); uv = np.ascontiguousarray(uv, np.float32); f = np.ascontiguousarray(f); lib = C.CDLL(f"{G.TMP}/charts.so"); out = np.zeros_like(uv); tpu *= 1.02; assert tpu > 1
while not lib.layout(q(uv), q(cid), len(uv), q(f), len(f), int(cid.max()) + 1, C.c_float(tpu), 2048, C.c_float(1.6), q(out)): tpu *= .97
print("texels a metre", round(tpu, 1), round(time.time() - t), "s", flush=True); vm, F2, uv = np.arange(len(v)), f, out / 2048.; area = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1).sum() / 2
np.savez(f"{G.TMP}/cell-{i}{SFX}.npz", V=v[vm].astype(np.float32), N=n[vm].astype(np.float32), M=m[vm].astype(np.float32), UV=uv.astype(np.float32), F=F2.astype(np.int32)); print("area", round(area), "verts", len(vm), "tris", len(F2), round(time.time() - t), "s")
if SFX: sys.exit()
# the air's own light is worked out at places so far apart (metres), over the whole cell
import json
a, b = v[f].reshape(-1, 3).min(0), v[f].reshape(-1, 3).max(0); a[1], b[1] = -.4, min(b[1], G.P["chambers"][i]["ceil"] + 3.4); st = np.array([1.2, 1.15, 1.2]); num = np.ceil((b - a) / st).astype(int); json.dump({"n": num.tolist(), "o": [round(float(x), 3) for x in a], "s": st.tolist()}, open(f"{G.TMP}/room-{i}.json", "w")); print("room", num)
