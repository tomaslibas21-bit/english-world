"""Makes the cenote's stone (rock.c, cen.py) into the game's file, with its skin laid out flat for the light map:
  python3 tools/real/cenote/shape.py [step 0.045] [triangles 200000]   ->  public/real/west-rock.bin, west-rock-s.bin (phones: 84,000)
After any change of rock.c or cen.py run it again, then bake the light again (tools/real/west-export.mjs says how). `fine` as a third word keeps the
fine shape of the last run. Needs numpy, scipy, scikit-image, meshoptimizer and pyfqmr (PYFQMR=folder it was installed in)."""
import ctypes as C, gzip, json, struct, sys, time, numpy as np
import cen as G
import pyfqmr
step = float(sys.argv[1]) if len(sys.argv) > 1 else .045; N = int(sys.argv[2]) if len(sys.argv) > 2 else 200000; PH = 84000; t = time.time(); say = lambda *a: print(*a, round(time.time() - t), "s", flush=True)
prims = G.furnish()
if "fine" in sys.argv: d = np.load(f"{G.TMP}/fine.npz"); V, F = d["V"].astype(float), d["F"]
else:
    V, F = G.mesh((-14.9, 9.6, -13.9, 10.1), -8.6, 7.6, step); c = V[F].mean(1); r = np.hypot(c[:, 0], c[:, 2]); ro = np.hypot(c[:, 0] - G.OJO[0], c[:, 2] - G.OJO[1]); cave = (c[:, 0] < -4) & (np.abs(c[:, 2]) < 3.4); tn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); g = G.field(c + tn / np.linalg.norm(tn, axis=1, keepdims=True).clip(1e-9) * .01) ; F = F[:, ::-1] if g.mean() < 0 else F
    # (the ground's own sheet lies over the rest: west/cenote.ts)
    west = (np.cos(np.arctan2(c[:, 2], c[:, 0])) < .3) & (r < 8.4); drop = ((c[:, 1] < -.035) & (r > 7.35) & ~cave & (ro > np.where(c[:, 1] < -.25, 3.0, 1.75)) & ~west) | (c[:, 1] < -7.4) | (r > 9.75) & ~cave & (ro > 3.05) & ~((c[:, 0] < -7) & (np.abs(c[:, 2]) < 3.3)) | (cave & (c[:, 1] < -.05) & (np.abs(c[:, 2]) > 2.0) & (r > 8.9)) | ((ro > 3.0) & (ro < 3.2)) | ((c[:, 0] < -11.6) & (c[:, 1] < -.04)); V, F = G.crumbs(*G.clean(V, F[~drop]), 160); np.savez(f"{G.TMP}/fine.npz", V=V.astype(np.float32), F=F.astype(np.int32))
say("fine", len(V), len(F))
# finest where one stands before it, simpler under water, at the back and where it is dark
c = V[F].mean(1); r = np.hypot(c[:, 0], c[:, 2]); ro = np.hypot(c[:, 0] - G.OJO[0], c[:, 2] - G.OJO[1]); y = c[:, 1]; stair = (c[:, 0] < -5) & (np.abs(c[:, 2]) < 1.8) & (y > .02)
kind = np.where(stair & (y > 9), 3, np.where((ro < 3.1) & (y > -.8), 1, np.where((y < -1.1) | ((c[:, 0] < -7) & (np.abs(c[:, 2]) < 2.6) & (y < 2.2)) | (ro < 3.1), 0, np.where((r < 7.0) | (c[:, 0] > 0), 2, 1)))); share = {0: .19, 1: .17, 2: .63, 3: .01}; VV, FF, nv = [], [], 0
for k in range(4):
    v, f = G.clean(V, F[kind == k]); s = pyfqmr.Simplify(); s.setMesh(v.astype(np.float64), f.astype(np.int32)); s.simplify_mesh(target_count=int(N * share[k]), aggressiveness=4.4, max_iterations=220, preserve_border=True, verbose=False); v, f, _ = s.getMesh(); print("part", k, (kind == k).sum(), "->", len(f), flush=True); VV.append(np.asarray(v)); FF.append(np.asarray(f) + nv); nv += len(v)
v, f = np.concatenate(VV), np.concatenate(FF); key = np.round(v * 2048).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); v, f = v[first], inv.reshape(-1)[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; v, f = G.clean(v, f); say("simple", len(v), len(f))
# (each point's direction is taken over as much of the stone as its faces cover)
el = np.zeros(len(v)); cn = np.zeros(len(v))
for a_, b_ in ((0, 1), (1, 2), (2, 0)): l_ = np.linalg.norm(v[f[:, a_]] - v[f[:, b_]], axis=1); np.add.at(el, f[:, a_], l_); np.add.at(cn, f[:, a_], 1); np.add.at(el, f[:, b_], l_); np.add.at(cn, f[:, b_], 1)
e = np.clip(.42 * el / np.maximum(cn, 1), .02, .14)[:, None]; g = 0
for w_ in (.5, 1.): g = g + np.stack([(G.field(v + d * e * w_) - G.field(v - d * e * w_)) / (2 * e[:, 0] * w_) for d in np.eye(3)], -1)
fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); vn_ = np.zeros_like(v); [np.add.at(vn_, f[:, k], fn) for k in range(3)]; vn_ /= np.linalg.norm(vn_, axis=1, keepdims=True) + 1e-9
n = g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6) + vn_ * .7; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; m = G.field(v + n * .004, True)[1]
# the skin cut into few large pieces and laid out on one sheet (grotto/charts.c)
S = 1400; q = lambda a: a.ctypes.data_as(C.c_void_p); ch = G.so("charts", f"{G.GROTTO}/charts.c"); v, f = v.astype(np.float32), f.astype(np.int32).copy(); c = np.zeros(len(f), np.int32); uv = np.zeros((len(f) * 3, 2), np.float32); ch.charts(q(v), len(v), q(f), len(f), q(c), q(uv), C.c_float(.36))
uv = np.nan_to_num(uv); _, c = np.unique(c, return_inverse=True); ct = v[f].mean(1); cy = np.bincount(c, ct[:, 1]) / np.bincount(c); cr = np.bincount(c, np.hypot(ct[:, 0], ct[:, 2])) / np.bincount(c); sc = np.interp(cy, [-7, -3, -.5, 0, 6], [.35, .5, .85, 1.1, 1.05]) * np.interp(cr, [7.2, 8.2], [1, .75]); uv *= np.repeat(sc[c], 3)[:, None]
key, first, inv = np.unique(np.stack([f.ravel(), np.repeat(c, 3)], 1), axis=0, return_index=True, return_inverse=True); vm = key[:, 0]; uv = uv[first]; f = inv.reshape(-1, 3).astype(np.int32); v, n, m = v[vm], n[vm], m[vm]; say("charts", c.max() + 1, "points", len(v))
lo = np.full((c.max() + 1, 2), 1e9); np.minimum.at(lo, key[:, 1], uv); uv = uv - lo[key[:, 1]]; e1, e2 = uv[f[:, 1]] - uv[f[:, 0]], uv[f[:, 2]] - uv[f[:, 0]]; area = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2; tpu = (.84 * S ** 2 / area) ** .5
cid = np.ascontiguousarray(key[:, 1], np.int32); uv = np.ascontiguousarray(uv, np.float32); f = np.ascontiguousarray(f); out = np.zeros_like(uv)
while not ch.layout(q(uv), q(cid), len(uv), q(f), len(f), int(cid.max()) + 1, C.c_float(tpu), S, C.c_float(1.5), q(out)): tpu *= .97
area = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1).sum() / 2; say("texels a metre", round(tpu, 1), "area", round(area), "tris", len(f))
# ---- packed: near ones together (four parts that are drawn or left out one by one), numbers that stay small
sys.path.insert(0, G.GROTTO)
def octa(n): n = n / np.abs(n).sum(1, keepdims=True); f = n[:, 1:2] < 0; xz = n[:, [0, 2]]; s = np.where(xz >= 0, 1, -1); return np.clip(np.round(np.where(f, (1 - np.abs(xz[:, ::-1])) * s, xz) * 127), -127, 127).astype(np.int16)
def walk(F):
    adj = {}; done = np.zeros(len(F), bool); out = []
    for i, t in enumerate(F.tolist()):
        for a, b in ((0, 1), (1, 2), (2, 0)): adj.setdefault((min(t[a], t[b]), max(t[a], t[b])), []).append(i)
    for s in range(len(F)):
        st = [s]
        while st:
            i = st.pop()
            if done[i]: continue
            done[i] = True; t = F[i].tolist(); out.append(t)
            for a, b in ((0, 1), (1, 2), (2, 0)): st += [j for j in adj[(min(t[a], t[b]), max(t[a], t[b]))] if not done[j]]
    return np.array(out)
if (np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) * n[f[:, 0]]).sum() < 0: f = f[:, ::-1]
def save(v, n, m, out, f, x):
    ct = v[f].mean(1); ro = np.hypot(ct[:, 0] - G.OJO[0], ct[:, 2] - G.OJO[1]); part = np.where(ro < 3.2, 3, np.where(ct[:, 1] < -.05, 0, np.where(ct[:, 0] > -.5, 1, 2))); ff, cut = [], [0]
    for k in range(4): w = walk(f[part == k]); ff.append(w); cut.append(cut[-1] + len(w))
    f = np.concatenate(ff); i = f.ravel(); _, first = np.unique(i, return_index=True); order = i[np.sort(first)]; mm = np.full(len(v), -1); mm[order] = np.arange(len(order)); f = mm[f]; v, n, m, out = v[order], n[order], m[order], out[order]
    lo, hi = v.min(0), v.max(0); Q = np.round((v - lo) / (hi - lo) * 16383).astype(np.int32); T = np.clip(np.round(out / S * 8192), 0, 8191).astype(np.int32); idx = f.ravel(); high = np.maximum.accumulate(np.concatenate([[-1], idx]))[:-1] + 1; back = (high - idx).astype(np.int32)
    delta = lambda a: np.diff(a.astype(np.int32), axis=0, prepend=a[:1] * 0).astype(np.int32)
    def split(a): u = (np.where(a >= 0, a * 2, -a * 2 - 1)).astype(np.uint16); return np.concatenate([(u & 255).astype(np.uint8), (u >> 8).astype(np.uint8)])
    arrays = {"p": np.concatenate([split(delta(Q[:, k])) for k in range(3)]), "uv": np.concatenate([split(delta(T[:, k])) for k in range(2)]), "n": (delta(octa(n)) & 255).astype(np.uint8).T.ravel(), "m": (delta(np.round(m * 15)) & 255).astype(np.uint8).T.ravel(), "i": np.concatenate([(back >> b & 255).astype(np.uint8) for b in (0, 8, 16)])}
    info = {"n": len(v), "t": len(f), "lo": lo.round(4).tolist(), "size": (hi - lo).round(4).tolist(), "parts": [int(x) * 3 for x in cut], "arrays": {}}; at, blob = 0, []
    for k, a in arrays.items(): b = a.tobytes(); info["arrays"][k] = [at, len(b)]; blob.append(b); at += len(b)
    j = json.dumps(info, separators=(",", ":")).encode(); z = gzip.compress(struct.pack("<I", len(j)) + j + b"".join(blob), 9); o = f"{G.HERE}/../../../public/real/west-rock{x}.bin"; open(o, "wb").write(z); say("file", len(z) // 1024, "KB; parts", info["parts"])
save(v, n, m, out, f, "")
# for phones fewer faces between the same points: the light map stays right for both
import meshoptimizer as mo, meshoptimizer.simplifier as ms
ms.lib.meshopt_simplifyWithAttributes.argtypes = [C.c_void_p, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_size_t, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_float, C.c_uint, C.c_void_p]; ms.lib.meshopt_simplifyWithAttributes.restype = C.c_size_t
F = np.zeros(f.size, np.uint32); at = np.ascontiguousarray(np.concatenate([n * .5, m[:, [2, 3, 4, 5]] * .3], 1), np.float32); k = mo.simplify_with_attributes(F, np.ascontiguousarray(f.ravel(), np.uint32), np.ascontiguousarray(v, np.float32), at, np.ones(at.shape[1], np.float32) * .12, target_index_count=PH * 3, target_error=1.); g = F[:k].reshape(-1, 3).astype(np.int64)
use = np.unique(g); mm = np.full(len(v), -1); mm[use] = np.arange(len(use)); save(v[use], n[use], m[use], out[use], mm[g], "-s")
