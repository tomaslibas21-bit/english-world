"""Puts the grotto's shapes and light into the game's files: python3 pack.py OUT_DIR WHAT...
  shape0 … shape4 (skins), light0 … (their light); the same with -s: for phones, room0 … (light in the air), field, dress0 …"""
import gzip, json, numpy as np, os, struct, sys
from PIL import Image
from scipy.ndimage import gaussian_filter
import cave as G
OUT = sys.argv[1] if len(sys.argv) > 1 else "."
def octa(n): n = n / np.abs(n).sum(1, keepdims=True); f = n[:, 1:2] < 0; xz = n[:, [0, 2]]; s = np.where(xz >= 0, 1, -1); return np.clip(np.round(np.where(f, (1 - np.abs(xz[:, ::-1])) * s, xz) * 63), -63, 63).astype(np.int8)
def write(name, info, arrays):
    at, blob = 0, []; info["arrays"] = {}
    for k, a in arrays.items(): b = np.ascontiguousarray(a).tobytes(); info["arrays"][k] = [at, len(a), a.dtype.name]; blob.append(b); at += len(b); pad = -at % 4; blob.append(b"\0" * pad); at += pad
    j = json.dumps(info, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); raw = struct.pack("<I", len(j)) + j + b"".join(blob); z = gzip.compress(raw, 9); open(f"{OUT}/{name}", "wb").write(z); print(name, len(raw) // 1024, "KB,", len(z) // 1024, "KB to download")
delta = lambda a: np.concatenate([a[:1], np.diff(a.astype(np.int32), axis=0)]).astype(np.int32)
def split(a): u = (np.where(a >= 0, a * 2, -a * 2 - 1)).astype(np.uint16); return np.concatenate([(u & 255).astype(np.uint8), (u >> 8).astype(np.uint8)])
def shape(i, x=""):
    d = np.load(f"{G.TMP}/cell-{i}{x}.npz"); V, N, M, UV, F = d["V"], d["N"], d["M"], d["UV"], d["F"]; c = V[F].mean(1); T = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = F[:, ::-1] if (T * N[F[:, 0]]).sum() < 0 else F
    # pieces of the hall that are drawn or left out together, near ones first in the list by place; inside them the faces stay in the light map's order
    a = V.min(0); g = np.floor((c - a) / [13, 9, 13]).astype(int); key = g[:, 0] + 50 * g[:, 2] + 5000 * g[:, 1]; uvc = UV[F].mean(1); cu = np.floor(uvc * 24).astype(int); o = np.lexsort((uvc[:, 0], cu[:, 0], cu[:, 1], key)); F = F[o]; key = key[o]; cut = np.concatenate([[0], np.flatnonzero(np.diff(key)) + 1, [len(F)]])
    # (triangles in a walk from neighbour to neighbour, so the numbers in the file stay small)
    out = []
    for s, e in zip(cut, cut[1:]): out.append(walk(F[s:e]))
    F = np.concatenate(out); r = F.ravel(); _, first = np.unique(r, return_index=True); order = r[np.sort(first)]; m = np.full(len(V), -1); m[order] = np.arange(len(order)); F = m[F]; V, N, M, UV = V[order], N[order], M[order], UV[order]
    lo, hi = V.min(0), V.max(0); q = np.round((V - lo) / (hi - lo) * 8191).astype(np.int32); t = np.clip(np.round(UV * 8192), 0, 8191).astype(np.int32); idx = F.ravel(); high = np.maximum.accumulate(np.concatenate([[-1], idx]))[:-1] + 1; back = (high - idx).astype(np.int32)
    wrap = lambda x: ((x + 32768) % 65536) - 32768
    write(f"grotto-{i}{x}.bin", {"n": len(V), "lo": lo.round(4).tolist(), "size": (hi - lo).round(4).tolist(), "room": json.load(open(f"{G.TMP}/room-{i}.json")), "eyes": [[round(float(k), 3) for k in e] for e in G.EYES if G.cell_of(e[0], e[1]) == i], "dress": {k: v for k, v in (json.load(open(f"{G.TMP}/dress-{i}.json")) if os.path.exists(f"{G.TMP}/dress-{i}.json") else {}).items() if k != "glow"}, "parts": [[int(s) * 3, int(e - s) * 3] for s, e in zip(cut, cut[1:])]},
      {"p": np.concatenate([split(wrap(delta(q[:, k]))) for k in range(3)]), "uv": np.concatenate([split(delta(t[:, k])) for k in range(2)]), "n": delta(octa(N)).astype(np.int8).T.ravel(), "m": delta(np.round(M * 15)).astype(np.int8).T.ravel(), "ilo": (back & 255).astype(np.uint8), "ihi": (back >> 8).astype(np.uint16)})
def walk(F):
    adj = {}
    for i, t in enumerate(F.tolist()):
        for a, b in ((0, 1), (1, 2), (2, 0)): adj.setdefault((min(t[a], t[b]), max(t[a], t[b])), []).append(i)
    done = np.zeros(len(F), bool); out = []
    for s in range(len(F)):
        if done[s]: continue
        st = [s]
        while st:
            i = st.pop()
            if done[i]: continue
            done[i] = True; t = F[i].tolist(); out.append(t)
            for a, b in ((0, 1), (1, 2), (2, 0)): st += [j for j in adj[(min(t[a], t[b]), max(t[a], t[b]))] if not done[j]]
    return np.array(out)
SCALE = 3.0
# one's eyes get used to the darker halls: their light is written down this much stronger (light, room and field alike)
GAIN = [1., 2.5, 3.2, 1.9, 1.45]
def fill(L, lit, sizes):
    for s in sizes: w = gaussian_filter(lit, s); f = np.stack([gaussian_filter(L[..., c] * lit, s) for c in range(3)], -1) / np.maximum(w, 1e-5)[..., None]; g = (lit == 0) & (w > .01); L = np.where(g[..., None], f, L); lit = np.where(g, 1, lit)
    return L.astype(np.float32), lit
enc = lambda L: (np.clip(np.clip(L / SCALE, 0, 1) ** (1 / 3), 0, 1) * 255 + .5).astype(np.uint8)
def denoise(L):
    import subprocess; np.save(f"{G.TMP}/_in.npy", L); import light as K; subprocess.check_call(f"{K.OIDN} python3 {G.HERE}/clean.py {G.TMP}/_in.npy {G.TMP}/_out.npy", shell=True); return np.load(f"{G.TMP}/_out.npy")
def light(i, x=""):
    L = np.load(f"{G.TMP}/light-{i}{x}.npy").astype(np.float32) * GAIN[i]; S = L.shape[0]; lit = (L.sum(-1) > 0).astype(np.float32); L, lit = fill(L, lit, (1., 2.5, 7.)); D = denoise(L); L = np.where(lit[..., None] > 0, np.maximum(D, 0), L); im = Image.fromarray(enc(L)); f = f"{OUT}/grotto-light-{i}{x}.webp"; im.save(f, quality=86, method=6); print("light", i, x, S, "mean", L[lit > 0].mean(0).round(4), os.path.getsize(f) // 1024, "KB")
def solid(a, air, passes=6):
    # places inside the rock take their neighbours' light
    w = air.astype(np.float32); a = a * w[..., None]
    for _ in range(passes):
        sa, sw = np.zeros_like(a), np.zeros_like(w)
        for ax in range(w.ndim):
            for d in (-1, 1):
                r = np.roll(a, d, ax); q = np.roll(w, d, ax); sl = [slice(None)] * w.ndim; sl[ax] = 0 if d == 1 else -1; r[tuple(sl)] = 0; q[tuple(sl)] = 0; sa += r; sw += q
        g = (w == 0) & (sw > 0); a[g] = sa[g] / sw[g][:, None]; w[g] = 1
    return a
def room(i):
    r = json.load(open(f"{G.TMP}/room-{i}.json")); nx, ny, nz = r["n"]; A = np.load(f"{G.TMP}/room-{i}.npy") * GAIN[i]; air = np.load(f"{G.TMP}/room-{i}-air.npy").reshape(nz, ny, nx); A = A.reshape(6, ny, nz, nx, 3).transpose(0, 2, 1, 3, 4)
    A = np.stack([solid(a, air) for a in A]); A = np.stack([gaussian_filter(a, (.55, .55, .55, 0), mode="nearest") for a in A])
    # one sheet: six blocks one under the other, each with its heights side by side
    B = A.transpose(0, 1, 2, 3, 4).reshape(6 * nz, ny * nx, 3); Image.fromarray(enc(B)).save(f"{OUT}/grotto-room-{i}.webp", quality=90, method=6); print("room", i, r["n"], "mean", A[:, air].mean((0, 1)).round(4), os.path.getsize(f"{OUT}/grotto-room-{i}.webp") // 1024, "KB")
def field():
    B = G.P["bounds"]; nx, nz = int((B["maxX"] - B["minX"]) * 2), int((B["maxZ"] - B["minZ"]) * 2); X, Z = np.meshgrid(B["minX"] + (np.arange(nx) + .5) / 2, B["minZ"] + (np.arange(nz) + .5) / 2); A = np.load(f"{G.TMP}/field.npy").reshape(6, nz, nx, 3) * gaussian_filter(np.array(GAIN, np.float32)[G.cell_of(X, Z)], 3)[None, ..., None]; air = np.load(f"{G.TMP}/field-air.npy").reshape(nz, nx); A = np.stack([gaussian_filter(solid(a, air, 8), (.8, .8, 0), mode="nearest") for a in A]); Image.fromarray((np.clip(np.clip((A / SCALE) ** (4 / 3) * 1.73, 0, 1) ** .5, 0, 1) * 255 + .5).astype(np.uint8).reshape(6 * nz, nx, 3)).save(f"{OUT}/grotto-field.webp", quality=92, method=6); print("field", A[:, air].mean((0, 1)).round(4), os.path.getsize(f"{OUT}/grotto-field.webp") // 1024, "KB")
if __name__ == "__main__":
    for w in sys.argv[2:]: x = "-s" * w.endswith("-s"); w = w.removesuffix("-s"); n, i = w.rstrip("01234"), w[-1]; globals()[n](*([int(i)] + [x] * bool(x) if i.isdigit() else []))
