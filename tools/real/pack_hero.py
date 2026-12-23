"""Packs one of the two people the learner can be: python3 pack_hero.py man.npz mocap-dir out-dir [layout]"""
import numpy as np, sys, json, gzip
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
import mocap
from scipy.spatial import cKDTree
Z = np.load(sys.argv[1]); V, W, names, Jm = Z["V"], Z["W"], list(Z["names"]), Z["J"]; MAN = bool(Z["man"]); WHO = "man" if MAN else "woman"; OUT = sys.argv[3]; BONES = mocap.BONES; PAR = [BONES.index(mocap.PARENT[b]) if mocap.PARENT[b] else -1 for b in BONES]; J = {b: Jm[names.index(b)] for b in names}
def owner(b):
    while b not in BONES: b = RIG[b]["parent"] or "pelvis"
    return BONES.index(b)
WB = np.zeros((len(V), len(BONES)))
for i, b in enumerate(names): WB[:, owner(b)] += W[:, i]
col = lambda *n: WB[:, [i for i, b in enumerate(BONES) if b.split("_")[0] in n]].sum(1); arm, leg, hd = col("upperarm", "lowerarm", "hand"), col("thigh", "calf", "foot", "ball"), WB[:, BONES.index("head")] + WB[:, BONES.index("neck_01")]
def along(p, s): a, b = J[f"upperarm_{s}"], J[f"lowerarm_{s}"]; d = b - a; return (p - a) @ d / (d @ d)
t = np.where(V[:, 0] > 0, along(V, "l"), along(V, "r")); SH, PEL, KN, NK = J["upperarm_l"][1], J["pelvis"][1], J["calf_l"][1], J["neck_01"]; y = V[:, 1]
use = (hd > .02) | ((arm > .5) & (t > (.62 if MAN else .48))) | ((y > SH - .20) & (V[:, 2] > NK[2] + .01) & (np.abs(V[:, 0]) < (.13 if MAN else .16)) & (arm < .3)) | ((leg > .5) & (y < KN + .12) & (y > .082) if MAN else (y > PEL + .06) & (y < PEL + .215) & (arm < .3))
fi = [i for i, g in enumerate(BASE_G) if g == "body" and use[BASE_F[i]].all()]; F = np.array([BASE_F[i] for i in fi]); FT = np.array([BASE_FT[i] for i in fi])
# ---- the skin's sheet: the head large, the rest in rows beside it
par = {}
def root(a):
    while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
    return a
for q in FT:
    for x in q[1:]: par[root(x)] = root(q[0])
isl = {}
for k, q in enumerate(FT): isl.setdefault(root(q[0]), []).append(k)
UV = np.zeros_like(BASE_VT); bx = []
for ks in isl.values(): u = np.unique(FT[ks]); a, b = BASE_VT[u].min(0), BASE_VT[u].max(0); big = len(ks) > 1200 and a[0] > .6; bx.append((big, u, a, b, len(ks)))
bx.sort(key=lambda b: (not b[0], -(b[3] - b[2])[1])); K = .95
while True:
    x, z, row, ok = .505, .004, 0, True
    for big, u, a, b, n in bx:
        if big: UV[u] = (BASE_VT[u] - a) / (b - a) * [.49, .99] + .005; continue
        w, h = (b - a) * K
        if x + w > .997: x = .505; z += row + .005; row = 0
        ok &= z + h < .998; UV[u] = (BASE_VT[u] - a) * K + [x, z]; x += w + .005; row = max(row, h)
    if ok: break
    K *= .95
print(WHO, "sheet scale", round(K, 2), "islands", len(bx)); np.savez(sys.argv[1].replace(".npz", "-uv.npz"), F=F, FT=FT, UV=UV, WB=WB)
if len(sys.argv) > 4: sys.exit()
used = np.unique(F); mp = -np.ones(len(V), int); mp[used] = np.arange(len(used)); ut = np.unique(FT); mt = -np.ones(len(UV), int); mt[ut] = np.arange(len(ut)); arrays, head = [], {}
def put(name, a, dtype): a = np.asarray(a).astype(dtype); off = sum(len(b) for b in arrays); raw = a.tobytes(); raw += b"\0" * (-len(raw) % 4); arrays.append(raw); head[name] = [off, int(a.size), dtype]
def quant(name, p): lo, hi = p.min(0), p.max(0); head[name + "_q"] = [lo.tolist(), (hi - lo).tolist()]; q = np.round((p - lo) / (hi - lo) * 65535).astype(np.int64); put(name, ((np.diff(q, axis=0, prepend=0) + 32768) % 65536).T, "uint16")
dl = lambda f: ((np.diff(f.ravel().astype(int), prepend=0) + 32768) % 65536).astype(np.uint16)
def wts(name, w): i = np.argsort(-w, 1)[:, :3]; x = np.take_along_axis(w, i, 1); x /= x.sum(1, keepdims=True); put(name + "_wi", i.T, "uint8"); put(name + "_ww", np.round(x * 255).T, "uint8")
quant("skin", V[used]); put("skin_f", dl(mp[F]), "uint16"); put("skin_t", dl(mt[FT]), "uint16"); put("skin_uv", np.round(UV[ut] * 65535).T, "uint16"); wts("skin", WB[used]); morphs = {}
for k in Z.files:
    if k.startswith("m_"): d = Z[k][used]; i = np.where(np.linalg.norm(d, axis=1) > 6e-5)[0]; s = np.abs(d).max(); put(k + "_i", np.diff(i, prepend=0), "uint16"); put(k, np.round(d[i] / s * 127).T, "int8"); morphs[k[2:]] = float(s) / 127
# ---- clothes take the bones of the suit under them; what hangs free follows the hips, not a leg
tg = group("helper-tights"); T, TW = V[tg], WB[tg]; ta = arm[tg]; cl = {}
for k in ("shirt", "collar", "tank", "shorts", "top", "trousers"):
    if k + "_v" not in Z.files: continue
    v, f, sl = Z[k + "_v"], Z[k + "_f"], Z[k + "_l"][:, 0]; w = np.zeros((len(v), len(BONES)))
    for on in (True, False):
        m = (sl > .5) == on; s = (ta > .35) if on else (ta < .65)
        if not m.any(): continue
        n = 14 if k == "trousers" else 6; d, i = cKDTree(T[s]).query(v[m], n); q = 1 / (d ** 2 + (4e-4 if k == "trousers" else 6e-5)); w[m] = (TW[s][i] * q[..., None]).sum(1) / q.sum(1, keepdims=True)
    if k in ("shirt", "collar"): L = [i for i, b in enumerate(BONES) if b.split("_")[0] in ("thigh", "calf", "foot", "ball")]; w[:, 0] += w[:, L].sum(1); w[:, L] = 0
    quant(k, v); put(k + "_f", dl(f), "uint16"); wts(k, w); put(k + "_s", np.round(np.clip(sl, 0, 1) * 255), "uint8"); cl[k] = len(v)
if len(Z["guides"]): g = Z["guides"]; quant("hair", g[..., :3].reshape(-1, 3))
# ---- how much light from all round reaches each point (creases, armpits, under the hair), worked out once at rest
import bpy; from mathutils.bvhtree import BVHTree
def soup():
    vs, fs, n = [], [], 0
    for v, f in [(V[used], mp[F])] + [(Z[k + "_v"], Z[k + "_f"]) for k in cl]: vs.append(v); fs += (np.asarray(f) + n).tolist(); n += len(v)
    if len(Z["guides"]):
        for g in Z["guides"][::2]: p = g[:, :3]; t = np.gradient(p, axis=0); s = np.cross(t, g[:, 3:6]); s /= np.linalg.norm(s, axis=1, keepdims=True) + 1e-9; q = np.concatenate([p - s * .013, p + s * .013]); m = len(p); vs.append(q); fs += [[n + i, n + i + 1, n + m + i + 1, n + m + i] for i in range(m - 1)]; n += 2 * m
    return BVHTree.FromPolygons([tuple(x) for x in np.concatenate(vs)], [f[:3] if len(f) == 4 and f[2] == f[3] else f for f in fs])
def nrm(v, f): f = np.asarray(f); n = np.zeros_like(v); c = np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3]] - v[f[:, 1]]); [np.add.at(n, f[:, j], c) for j in range(4)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
TREE = soup(); K, FAR = 44, .55; ii = np.arange(K) + .5; ph = ii * 2.39996; rr = np.sqrt(ii / K); HEMI = np.stack([rr * np.cos(ph), rr * np.sin(ph), np.sqrt(1 - ii / K)], 1)
def light(v, f, both=False):
    if both: return np.maximum(light(v, f), light(v, np.asarray(f)[:, ::-1])) if not isinstance(both, int) or both else None
    n = nrm(v, f); a = np.where(np.abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); x = np.cross(a, n); x /= np.linalg.norm(x, axis=1, keepdims=True); y = np.cross(n, x); o = np.zeros(len(v)); P0 = v + n * .005
    for i in range(len(v)):
        D = HEMI @ np.stack([x[i], y[i], n[i]]); s = 0.
        for d in D: h = TREE.ray_cast(tuple(P0[i]), tuple(d), FAR)[3]; s += 1. if h is None else min(1., (h / FAR) ** .7) * .75
        o[i] = s / K
    return np.round(np.clip(o * 1.06, 0, 1) * 255).astype(np.uint8)
put("skin_ao", light(V[used], mp[F]), "uint8"); [put(k + "_ao", light(Z[k + "_v"], Z[k + "_f"], k == "collar"), "uint8") for k in cl]
# ---- movement
clips = {}
WALKS = os.environ.get("WALK", "07_01" if MAN else "02_01")
BEAR = dict(walk=dict(pelvis=(2, 0, 0), hips=(.8, 1.15, 1.25), chest=(-2.5, 0, 0), chestmove=(.7, 1.35, .9), head=(1, 0, 0), headmove=(.4, .35, .4), shoulder=.7, arm=(3, 5), swing=(1.05, .7, .8), elbow=22, bend=.85) if MAN else dict(pelvis=(3, 0, 0), hips=(.8, 1.5, 2.1), chest=(-3, 0, 0), chestmove=(.7, 1.15, .7), head=(0, 0, 0), headmove=(.35, .3, .4), shoulder=.7, arm=(4, 6), swing=(1.15, .7, .7), elbow=25, bend=.8),
    run=dict(pelvis=(6, 0, 0), hips=(1, 1, 1), chest=(5, 0, 0), chestmove=(.8, 1, .8), head=(-1, 0, 0), headmove=(.5, .4, .4), shoulder=.8, arm=(12, 6), swing=(1.15, .7, .7), elbow=-42, bend=.9))
for nm, f, n, lean in (("walk", WALKS, 30, 0), ("run", "35_17", 20, 0)):
    q, m, sec, met, _ = mocap.clip(f"{sys.argv[2]}/{f}.bvh", J, n); q = mocap.style(q, m, J, BEAR[nm]); print(nm, mocap.report(q, m, J)); Wd, X = mocap.forward(q, m, J)
    if lean:  # a recording that stoops is stood up again, a little in each part of the back
        zed = Wd["spine_03"].mean(0)[:, 1]; a = np.arctan2(zed[2], zed[1]) * lean / 3; R = mocap.axis("X", np.array([-a]))[0]; M = mocap.mat(q)
        for b in ("spine_01", "spine_02", "spine_03"): i = BONES.index(b); M[:, i] = R @ M[:, i]
        i = BONES.index("neck_01"); M[:, i] = np.linalg.matrix_power(R.T, 2) @ M[:, i]; q = mocap.quat(M); Wd, X = mocap.forward(q, m, J)
    low = np.minimum(np.minimum(X["ball_l"][:, 1], X["ball_r"][:, 1]) - J["ball_l"][1], np.minimum(X["foot_l"][:, 1], X["foot_r"][:, 1]) - J["foot_l"][1]); m[:, 1] -= np.percentile(low, 12); put(nm + "_q", np.round(q * 32767).reshape(-1), "int16"); put(nm + "_m", np.round(m * 1e4).reshape(-1), "int16"); clips[nm] = dict(n=n, sec=sec, metres=met); print(nm, round(sec, 2), "s", round(met, 2), "m", "low", round(low.min(), 3))
eye = {s: V[group(f"helper-{s}-eye")] for s in "lr"}; ear = {s: V[:13380][touched(f"ears/{s}-ear-scale-incr", .03)[:13380]] for s in "lr"}; hv = V[:13380][WB[:13380, BONES.index("head")] > .9]
info = dict(bones=BONES, parents=PAR, joints=[J[b].tolist() for b in BONES], morphs=morphs, parts={}, cloth=cl, locks=[int(x) for x in Z["guides"].shape[:2]], clips=clips, man=MAN, hc=Z["hc"].tolist(), eye={s: dict(c=((e.max(0) + e.min(0)) / 2).tolist(), r=float((e.max(0) - e.min(0)).mean() / 2)) for s, e in eye.items()}, ears={s: dict(lo=e.min(0).tolist(), hi=e.max(0).tolist()) for s, e in ear.items()}, head=dict(lo=hv.min(0).tolist(), hi=hv.max(0).tolist()), belt=float(PEL + .05), vpt=float(SH), neck=NK.tolist(), arrays=head)
h = json.dumps(info).encode(); h += b" " * (-(len(h) + 4) % 4); raw = len(h).to_bytes(4, "little") + h + b"".join(arrays); z = gzip.compress(raw, 9); open(f"{OUT}/{WHO}.bin", "wb").write(z); print("skin", len(used), len(F), cl, "file", len(raw), "->", len(z))
