"""Packs Don Rigo for the web: his control mesh (the page rounds it off by subdivision), expressions, joints, clothes, and
his painted skin. python3 pack_rigo.py rigo.npz ao.npy|- out-dir"""
import numpy as np, sys, json, gzip, os
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
from PIL import Image
Z = np.load(sys.argv[1], allow_pickle=False); V, W, names, J = Z["V"], Z["W"], list(Z["names"]), Z["J"]; OUT = sys.argv[3]; VPT = float(Z["vpt"])
BONES = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "clavicle_l", "upperarm_l", "lowerarm_l", "hand_l", "clavicle_r", "upperarm_r", "lowerarm_r", "hand_r"]; PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12]
def owner(b):
    while b not in BONES: b = RIG[b]["parent"] or "pelvis"
    return BONES.index(b)
WB = np.zeros((len(V), len(BONES)))
for i, b in enumerate(names): WB[:, owner(b)] += W[:, i]
jn = lambda n: J[names.index(n)]; arm = WB[:, [BONES.index(b) for b in BONES if "arm" in b or "hand" in b]].sum(1)
def along(p, s): a, b = jn(f"upperarm_{s}"), jn(f"lowerarm_{s}"); d = b - a; return (p - a) @ d / (d @ d)
low = np.array([along(p, "l" if p[0] > 0 else "r") for p in V]); hd = WB[:, 4] + WB[:, 5]
use = (hd > 0.02) | ((V[:, 1] > VPT - 0.03) & (V[:, 2] > 0.02) & (np.abs(V[:, 0]) < 0.15)) | ((arm > 0.5) & (low > 0.6))
fi = [i for i, g in enumerate(BASE_G) if g == "body" and use[BASE_F[i]].all()]; F = np.array([BASE_F[i] for i in fi]); FT = np.array([BASE_FT[i] for i in fi])
# ---- the skin's sheet laid out again: the head as large as it goes, the rest beside it
par = {}
def root(a):
    while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
    return a
for q in FT:
    for t in q[1:]: par[root(t)] = root(q[0])
isl = {}
for k, q in enumerate(FT): isl.setdefault(root(q[0]), []).append(k)
UV = np.zeros_like(BASE_VT); boxes = []
for r, ks in isl.items():
    t = np.unique(FT[ks]); a, b = BASE_VT[t].min(0), BASE_VT[t].max(0); big = len(ks) > 1200 and a[0] > 0.6; mouth = a[0] > 0.7 and b[1] < 0.16; boxes.append([big, mouth, t, a, b, len(ks)])
boxes.sort(key=lambda b: (not b[0], -(b[4] - b[3])[1])); x, y, row = 0.545, 0.005, 0
for big, mouth, t, a, b, n in boxes:
    if big: UV[t] = (BASE_VT[t] - a) / (b - a) * [0.53, 0.99] + 0.005; print("head", n, (b - a)); continue
    k = 0.75 if mouth else 1.0; w, h = (b - a) * k
    if x + w > 0.997: x = 0.545; y += row + 0.006; row = 0
    UV[t] = (BASE_VT[t] - a) * k + [x, y]; x += w + 0.006; row = max(row, h)
print("sheet used to", round(y + row, 3), "islands", len(boxes)); assert y + row < 1
np.savez(sys.argv[1].replace("rigo.npz", "skin-uv.npz"), F=F, FT=FT, UV=UV)
if len(sys.argv) > 4: sys.exit()  # (only the layout, for the shade picture)
# ---- write the shapes
used = np.unique(F); mp = -np.ones(len(V), int); mp[used] = np.arange(len(used)); ut = np.unique(FT); mt = -np.ones(len(UV), int); mt[ut] = np.arange(len(ut)); arrays, head = [], {}
def put(name, a, dtype):
    a = np.asarray(a).astype(dtype); off = sum(len(b) for b in arrays); raw = a.tobytes(); raw += b"\0" * (-len(raw) % 4); arrays.append(raw); head[name] = [off, int(a.size), dtype]
def quant(name, p): lo, hi = p.min(0), p.max(0); head[name + "_q"] = [lo.tolist(), (hi - lo).tolist()]; q = np.round((p - lo) / (hi - lo) * 65535).astype(np.int64); d = np.diff(q, axis=0, prepend=0); put(name, ((d + 32768) % 65536).T, "uint16")
dl = lambda f: ((np.diff(f.ravel().astype(int), prepend=0) + 32768) % 65536).astype(np.uint16)
def wts(name, w): i = np.argsort(-w, 1)[:, :3]; x = np.take_along_axis(w, i, 1); x /= x.sum(1, keepdims=True); put(name + "_wi", i.T, "uint8"); put(name + "_ww", np.round(x * 255).T, "uint8")
quant("skin", V[used]); put("skin_f", dl(mp[F]), "uint16"); put("skin_t", dl(mt[FT]), "uint16"); put("skin_uv", np.round(UV[ut] * 65535).T, "uint16"); wts("skin", WB[used])
morphs = {}
for k in Z.files:
    if k.startswith("m_"):
        d = Z[k][used]; n = np.linalg.norm(d, axis=1); i = np.where(n > 4e-5)[0]; s = np.abs(d).max(); put(k + "_i", np.diff(i, prepend=0), "uint16"); put(k, np.round(d[i] / s * 127).T, "int8"); morphs[k[2:]] = float(s) / 127
parts = {}
for g, nm in (("helper-upper-teeth", "teethU"), ("helper-lower-teeth", "teethL"), ("helper-tongue", "tongue")):
    f = np.array([x for x, q in zip(BASE_F, BASE_G) if q == g]); u = np.unique(f); m = -np.ones(len(V), int); m[u] = np.arange(len(u)); quant(nm, V[u]); put(nm + "_f", m[f], "uint16"); parts[nm] = Z["m_open"][u].mean(0).tolist()
def cloth(nm, v, f, sl=None):
    quant(nm, v); put(nm + "_f", dl(f), "uint16"); t = V[group("helper-tights")]; tw = WB[group("helper-tights")]; w = np.zeros((len(v), len(BONES))); ta = tw[:, [i for i, b in enumerate(BONES) if "arm" in b or "hand" in b]].sum(1); sl = np.zeros(len(v)) if sl is None else sl
    for i, p in enumerate(v): d = ((t - p) ** 2).sum(1) + 4 * np.maximum(0, np.abs(ta - sl[i]) - 0.35); n = np.argsort(d)[:4]; d = ((t - p) ** 2).sum(1); k = 1 / (d[n] + 1e-5); w[i] = (tw[n] * k[:, None]).sum(0) / k.sum()
    wts(nm, w)
cloth("shirt", Z["shirt_v"], Z["shirt_f"], Z["shirt_a"]); cloth("pants", Z["pants_v"], Z["pants_f"]); cloth("shoes", Z["shoes_v"], Z["shoes_f"])
eye = {s: V[group(f"helper-{s}-eye")] for s in "lr"}; lips = np.unique(np.concatenate([np.where(touched("mouth/mouth-upperlip-volume-incr", 0.03))[0], np.where(touched("mouth/mouth-lowerlip-volume-incr", 0.03))[0]])); lips = lips[lips < 13380]
hv = V[:13380][(WB[:13380, 5] > 0.6)]; ears = {s: V[:13380][touched(f"ears/{s}-ear-scale-incr", 0.03)[:13380]] for s in "lr"}
info = dict(bones=BONES, parents=PAR, joints=[jn(b).tolist() for b in BONES], morphs=morphs, parts=parts, eye={s: dict(c=((e.max(0) + e.min(0)) / 2).tolist(), r=float((e.max(0) - e.min(0)).mean() / 2)) for s, e in eye.items()}, mouth=dict(lo=V[lips].min(0).tolist(), hi=V[lips].max(0).tolist()), head=dict(lo=hv.min(0).tolist(), hi=hv.max(0).tolist()), ears={s: dict(lo=e.min(0).tolist(), hi=e.max(0).tolist(), c=e.mean(0).tolist()) for s, e in ears.items()}, belt=float(Z["belt"]), vpt=VPT, neck=jn("neck_01").tolist(), verts=len(used), arrays=head)
h = json.dumps(info).encode(); h += b" " * (-(len(h) + 4) % 4); raw = len(h).to_bytes(4, "little") + h + b"".join(arrays); z = gzip.compress(raw, 9); open(OUT + "/rigo.bin", "wb").write(z)
print("skin", len(used), "verts", len(F), "quads; shirt", len(Z["shirt_v"]), "pants", len(Z["pants_v"]), "; file", len(raw), "->", len(z)); print({k: np.round(v, 3).tolist() if isinstance(v, list) else v for k, v in info.items() if k in ("mouth", "head", "eye", "belt", "vpt")}, info["ears"]["l"])
