"""The people one talks to indoors: a body of their own for everybody in CAST, all on one net of points, so that skin,
clothes, hair and movement are made in the page by one method (src/game/real/cast.ts, cast/). Only the left half is
kept; the page mirrors it.
python3 cast.py OUT_DIR WORK_DIR [id ...]    writes OUT/cast.bin (what all share) and OUT/<id>.bin (one person's points),
                                             and WORK/template.npz for skin_cast.py. With ids: only those people."""
import sys, json, gzip, os, numpy as np
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
import mocap
from cast_people import CAST, RACE
N = 13380; FINGERS = ["thumb", "index", "middle", "ring", "pinky"]
BONES = mocap.BONES + [f"{f}_0{i}_{s}" for s in "lr" for f in FINGERS for i in (1, 2)]
up_ = lambda b: (b.replace("_02_", "_01_") if "_02_" in b else "hand_" + b[-1]) if b not in mocap.PARENT else mocap.PARENT[b]
PAR = [BONES.index(up_(b)) if up_(b) else -1 for b in BONES]
def owner(b):
    while b not in BONES: b = RIG[b]["parent"] or "pelvis"
    return BONES.index(b)
SW = [BONES.index(b.replace("_l", "_#").replace("_r", "_l").replace("_#", "_r")) for b in BONES]
SUIT, TU, TL, TG = group("helper-tights"), group("helper-upper-teeth"), group("helper-lower-teeth"), group("helper-tongue")
IDS = np.concatenate([np.arange(N), SUIT, TU, TL, TG]); B = BASE_V[IDS]
from scipy.spatial import cKDTree
KIND = np.concatenate([np.full(len(x), i) for i, x in enumerate((np.arange(N), SUIT, TU, TL, TG))])
mir = np.zeros(len(B), int)
for k in range(5): j = np.where(KIND == k)[0]; mir[j] = j[cKDTree(B[j]).query(B[j] * [-1, 1, 1])[1]]
print("mirror error", np.abs(B[mir] * [-1, 1, 1] - B).max(0))
half = np.where(B[:, 0] >= -1e-6)[0]; pos = -np.ones(len(B), int); pos[half] = np.arange(len(half)); back = -np.ones(len(BASE_V), int); back[IDS] = np.arange(len(IDS))

# ---- a person: the body, arms hanging, fingers loose, as tall as they are
def make(S):
    man = S["sex"] == "male"; race = RACE[S.get("race", "mx")]
    det = {"torso/measure-shoulder-dist-decr": .45, "arms/l-upperarm-shoulder-muscle-decr": .2} if man else {"breast/breast-volume-vert-up": .15, "hip/hip-scale-horiz-incr": .1}
    det.update(S.get("d", {})); spec = dict(sex=S["sex"], old=S["old"], muscle=S.get("muscle", .5), weight=S["weight"], height=S.get("height", 0), ideal=S.get("ideal", .6), race=race, detail=det)
    V0 = compose(spec) + expr({"mouth-corner-puller": .16, "eyebrows-left-extern-up": .1, "eyebrows-right-extern-up": .1, **S.get("rest", {})}, race); J0 = joints(V0); turns = {}
    for s, k in (("l", 1), ("r", -1)):
        turns[f"upperarm_{s}"] = rot([1, 0, 0], 2) @ rot([0, 0, 1], -k * (30 - 9 * S["weight"])); turns[f"lowerarm_{s}"] = rot([0, 0, 1], -k * 12) @ rot([1, 0, 0], 2); turns[f"hand_{s}"] = rot([0, 0, 1], -k * 4) @ rot([1, 0, 0], 10); turns[f"clavicle_{s}"] = rot([0, 0, 1], -k * 6)
        h, a, b, th = J0[f"hand_{s}"], J0[f"index_01_{s}"], J0[f"pinky_01_{s}"], J0[f"thumb_03_{s}"]; n = np.cross(a - h, b - h); n /= np.linalg.norm(n); n *= np.sign(np.dot(th - h, n)) or 1
        for f, c in (("index", 14), ("middle", 20), ("ring", 25), ("pinky", 27)):
            for i in (1, 2, 3): d = J0[f"{f}_0{min(i + 1, 3)}_{s}"] - J0[f"{f}_0{max(1, min(i, 2))}_{s}"]; turns[f"{f}_0{i}_{s}"] = rot(np.cross(d, n), c * (.8 if i == 1 else 1.1))
    V, J, names, W = pose(V0, turns); P = V * .1; J = {k: v * .1 for k, v in J.items()}; gy = P[:N, 1].min(); up = S["tall"] / np.ptp(P[:N, 1]); P = (P - [0, gy, 0]) * up; J = {k: (v - [0, gy, 0]) * up for k, v in J.items()}
    # (arms brought down push the shoulder's corner up and out: it is rounded off again)
    a, b = [], []
    for f in BASE_F:
        for i in range(len(f)): a.append(f[i]); b.append(f[(i + 1) % len(f)])
    a, b = np.array(a + b), np.array(b + a); n = np.bincount(a, minlength=len(P)).astype(float); on = n > 0; n[~on] = 1; w = np.zeros(len(P))
    for s in "lr": w = np.maximum(w, np.clip(1.35 - np.linalg.norm(P - J[f"upperarm_{s}"] - [0, .01, 0], axis=1) / (.118 if man else .10), 0, 1))
    for _ in range(8 if man else 6): m = np.stack([np.bincount(a, P[b, c], len(P)) for c in range(3)], 1) / n[:, None]; P = P + (m - P) * (w * .5)[:, None] * on[:, None]
    return P, J, names, W, up, race

# the one everything is painted and placed on: between a man and a woman, thirty years old
P1 = make(dict(sex="female", old=.12, weight=.46, muscle=.5, tall=1.66)); P2 = make(dict(sex="male", old=.12, weight=.46, muscle=.5, tall=1.66)); T = (P1[0] + P2[0]) / 2; TJ = {k: (P1[1][k] + P2[1][k]) / 2 for k in P1[1]}; names, W = P1[2], P1[3]
WB = np.zeros((len(BASE_V), len(BONES)))
for i, b in enumerate(names): WB[:, owner(b)] += W[:, i]
HEAD = BONES.index("head")
for g in (TU, TL, TG): WB[g] = 0; WB[g, HEAD] = 1
# ---- which faces: the left half; the body's own only where skin can be seen (clothes hide the rest)
def along(p, a, b): a, b = TJ[a], TJ[b]; d = b - a; return (p - a) @ d / (d @ d)
is_ = lambda *n: WB[:, [i for i, b in enumerate(BONES) if b.split("_")[0] in n]].sum(1); arm = is_("upperarm", "lowerarm", "hand", *FINGERS); leg = is_("thigh", "calf", "foot", "ball")
seen = (arm > .3) | ((leg > .5) & (along(T, "thigh_l", "calf_l") > .55)) | (T[:, 1] > TJ["neck_01"][1] - .20)
G = {"body": [], "helper-tights": [], "helper-upper-teeth": [], "helper-lower-teeth": [], "helper-tongue": []}
for f, t, g in zip(BASE_F, BASE_FT, BASE_G):
    if g in G and all(pos[back[i]] >= 0 for i in f) and B[back[list(f)]][:, 0].max() > 1e-6 and (g != "body" or any(seen[i] for i in f)): f, t = (list(x) + [x[-1]] if len(x) == 3 else list(x) for x in (f, t)); G[g].append((f, t))
print({g: len(x) for g, x in G.items()}); F = np.array([f for f, _ in G["body"]]); FT = np.array([t for _, t in G["body"]])
# ---- the picture: half the face large on the left, the limbs beside it
par = {}
def root(a):
    while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
    return a
for q in FT:
    for x in q[1:]: par[root(x)] = root(q[0])
isl = {}
for i, q in enumerate(FT): isl.setdefault(root(q[0]), []).append(i)
UV = np.zeros_like(BASE_VT); bx = []
for ks in isl.values():
    u = np.unique(FT[ks]); a, b = BASE_VT[u].min(0), BASE_VT[u].max(0); v = np.unique(F[ks]); part = np.argmax([WB[v][:, HEAD].mean(), is_("hand", *FINGERS)[v].mean(), is_("foot", "ball", "calf")[v].mean(), .3]); face = part == 0 and len(ks) > 600
    bx.append((2.0 if face else [.8, 1.45, .55, 1.0][part], u, a, b, len(ks), "face" if face else ["mouth", "hand", "foot", "body"][part]))
bx.sort(key=lambda b: (b[5] != "face", -max(b[3] - b[2]) * b[0])); K = 1.
def lay(K):
    """Every piece as low and as far left as it goes, on a grid of 1/256."""
    g = np.zeros((256, 256), bool); out = []
    for k, u, a, b, n, nm in bx:
        w, h = np.ceil((b - a) * k * K * 256 + 1.6).astype(int); best = None
        if max(w, h) > 256: return None
        c = np.pad(g.cumsum(0).cumsum(1), ((1, 0), (1, 0))); s = c[h:, w:] - c[:-h, w:] - c[h:, :-w] + c[:-h, :-w]; y, x = np.where(s == 0)
        if not len(y): return None
        i = np.argmin(y + x * .3); g[y[i]:y[i] + h, x[i]:x[i] + w] = True; out.append((x[i], y[i], k * K))
    return out
while not (at := lay(K)): K *= .98
for (x, y, k), (_, u, a, *_r) in zip(at, bx): UV[u] = (BASE_VT[u] - a) * k + (np.array([x, y]) + .8) / 256
print("sheet scale", round(K, 2), [(b[5], b[4], ((b[3] - b[2]) * b[0] * K).round(2).tolist()) for b in bx][:7])
# ---- how much light from all round reaches each point (without clothes), once for everybody
import bpy
from mathutils.bvhtree import BVHTree
def nrm(v, f): n = np.zeros_like(v); c = np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3]] - v[f[:, 1]]); [np.add.at(n, f[:, j], c) for j in range(4)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
four = lambda g: np.array([list(f) + [f[-1]] if len(f) == 3 else list(f) for f, q in zip(BASE_F, BASE_G) if q == g]); allf, tf = four("body"), four("helper-tights")
tree = BVHTree.FromPolygons([tuple(x) for x in T[:N]], [list(dict.fromkeys(f.tolist())) for f in allf]); nn = nrm(T, allf) + nrm(T, tf); ii = np.arange(48) + .5; ph = ii * 2.39996; rr = np.sqrt(ii / 48); HEMI = np.stack([rr * np.cos(ph), rr * np.sin(ph), np.sqrt(1 - ii / 48)], 1); ao = np.full(len(half), 255, np.uint8)
for q, h in enumerate(half):
    i = IDS[h]; n = nn[i]
    if KIND[h] > 1 or not n.any(): continue
    a = np.array([0, 1., 0]) if abs(n[1]) < .9 else np.array([1., 0, 0]); x = np.cross(a, n); x /= np.linalg.norm(x); s = 0.
    for d in HEMI @ np.stack([x, np.cross(n, x), n]): r = tree.ray_cast(tuple(T[i] + n * .004), tuple(d), .4)[3]; s += 1. if r is None else min(1., (r / .4) ** .7) * .75
    ao[q] = round(min(1, s / 48 * 1.06) * 255)
# ---- expressions, the same for everybody (each person's are scaled to their height)
MORPHS = {
    "open": {"mouth-open": 1.0}, "wide": {"mouth-retraction": 1.0, "mouth-part-later": .45}, "round": {"mouth-protusion": .75, "mouth-pursing": .55, "mouth-open": .16},
    "press": {"mouth-compression": .9}, "teeth": {"mouth-part-later": .8, "mouth-upward-retraction": .5}, "smile": {"mouth-corner-puller": .85, "eye-left-slit": .18, "eye-right-slit": .18},
    "grin": {"mouth-corner-puller": .95, "mouth-part-later": .75, "mouth-upward-retraction": .55, "eye-left-slit": .3, "eye-right-slit": .3},
    "blink": {"eye-left-closure": 1., "eye-right-closure": 1.}, "squint": {"eye-left-slit": 1., "eye-right-slit": 1.}, "brows": {"eyebrows-left-up": 1.4, "eyebrows-right-up": 1.4, "eyebrows-left-extern-up": .6, "eyebrows-right-extern-up": .6},
    "care": {"eyebrows-left-inner-up": 1.3, "eyebrows-right-inner-up": 1.3}, "frown": {"eyebrows-left-down": 1.1, "eyebrows-right-down": 1.1},
}
M = {k: expr(e, RACE["mx"]) * P1[4] * .1 for k, e in MORPHS.items()}
# ---- packed
def pack(path, info, items):
    arrays, head = [], {}
    for name, a, dtype in items: a = np.asarray(a).astype(dtype); off = sum(len(b) for b in arrays); raw = a.tobytes(); raw += b"\0" * (-len(raw) % 4); arrays.append(raw); head[name] = [off, int(a.size), dtype]
    h = json.dumps({**info, "arrays": {**head, **info.pop("q", {})}}, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); z = gzip.compress(len(h).to_bytes(4, "little") + h + b"".join(arrays), 9); open(path, "wb").write(z); print(os.path.basename(path), len(z))
dl = lambda f: ((np.diff(np.asarray(f).ravel().astype(int), prepend=0) + 32768) % 65536).astype(np.uint16); loc = lambda f: pos[back[np.asarray(f)]]
FS = [np.array([f for f, _ in G[g]]) for g in ("helper-tights", "helper-upper-teeth", "helper-lower-teeth", "helper-tongue")]; seq = np.concatenate([loc(F).ravel()] + [loc(f).ravel() for f in FS]); _, k0 = np.unique(seq, return_index=True); first = seq[np.sort(k0)]; half, ao = half[first], ao[first]; pos[:] = -1; pos[half] = np.arange(len(half)); print("points kept", len(half))
r5 = lambda v: [round(float(x), 5) for x in v]
def quant(h, bits=16383): lo, hi = h.min(0), h.max(0); q = np.round((h - lo) / (hi - lo) * bits).astype(np.int64); return ((np.diff(q, axis=0, prepend=0) + 32768) % 65536).T, [r5(lo), r5(hi - lo)]
STEP = .00012; tq_, tr_ = quant(T[IDS[half]]); TQ = np.cumsum((tq_.T.astype(np.int64) - 32768), axis=0) % 65536 / 16383 * np.array(tr_[1]) + np.array(tr_[0])
os.makedirs(sys.argv[1], exist_ok=True); os.makedirs(sys.argv[2], exist_ok=True); OUT, WORK, only = sys.argv[1], sys.argv[2], sys.argv[3:]
def head_of(P): hd = WB[:N, HEAD] > .95; ey = P[group("helper-l-eye")].mean(0)[1]; hz = P[:N][hd][:, 2]; return [0, ey + .035, (hz.min() + np.percentile(hz, 97)) / 2 - .012]
def marks(P, J):
    """Where things are on somebody: eyes, ears, the ends of the fingers."""
    eye = P[group("helper-l-eye")]; ear = P[:N][np.linalg.norm(target("ears/l-ear-scale-incr")[:N], axis=1) > .05]; ends = [P[:N][WB[:N, BONES.index(f"{f}_02_l")] > .9] for f in FINGERS]
    return dict(joints=[r5(J[b]) for b in BONES], hc=r5(head_of(P)), eye=dict(c=r5((eye.max(0) + eye.min(0)) / 2), r=float(np.ptp(eye[:, 1]) / 2)), lobe=r5(ear[np.argsort(ear[:, 1])[:6]].mean(0)), ear=dict(lo=r5(ear.min(0)), hi=r5(ear.max(0))), top=float(P[:N, 1].max()),
                tips=[r5(q[np.argsort(-((q - J[f"{f}_02_l"]) ** 2).sum(1))[:6]].mean(0)) for q, f in zip(ends, FINGERS)], foot=dict(lo=r5(P[:N][WB[:N, [BONES.index("foot_l"), BONES.index("ball_l")]].sum(1) > .6].min(0)), hi=r5(P[:N][WB[:N, [BONES.index("foot_l"), BONES.index("ball_l")]].sum(1) > .6].max(0))))
if not only or "shared" in only:
    w = WB[IDS[half]]; i3 = np.argsort(-w, 1)[:, :3]; x3 = np.take_along_axis(w, i3, 1); x3 /= np.maximum(x3.sum(1, keepdims=True), 1e-9)
    _, k0 = np.unique(FT.ravel(), return_index=True); ut = FT.ravel()[np.sort(k0)]; mt = -np.ones(len(UV), int); mt[ut] = np.arange(len(ut)); uvq = np.round(UV[ut] * 16383).astype(np.int64); tq, tr = quant(T[IDS[half]])
    it = [("skin_f", dl(loc(F)), "uint16"), ("skin_t", dl(mt[FT]), "uint16")] + [(n + "_f", dl(loc(f)), "uint16") for n, f in zip(("suit", "teethU", "teethL", "tongue"), FS)] + [("uv", ((np.diff(uvq, axis=0, prepend=0) + 32768) % 65536).T, "uint16"), ("wi", i3.T, "uint8"), ("ww", np.round(x3 * 255).T, "uint8"), ("ao", ao, "uint8"), ("mid", np.packbits(np.abs(B[half][:, 0]) < 1e-6), "uint8"), ("p", tq, "uint16")]; mo = {}
    for k, d in M.items(): d = d[IDS[half]]; i = np.where(np.linalg.norm(d, axis=1) > 1.0e-4)[0]; s = np.abs(d).max(); it += [(f"m_{k}_i", np.diff(i, prepend=0), "uint16"), (f"m_{k}", np.round(d[i] / s * 127).T, "int8")]; mo[k] = float(s) / 127
    # (how the townspeople wait, talk and sit: the same recordings, folk.bin)
    z = gzip.open(f"{OUT}/../folk.bin").read(); n = int.from_bytes(z[:4], "little"); I = json.loads(z[4:4 + n]); mv = {}
    for k in ("wait", "shift", "talkA", "talkB", "sit", "sitTalk"):
        mv[k] = {x: I["moves"][k][x] for x in ("n", "sec")}
        for q in ("mv_", "mm_"): o, c, _ = I["arrays"][q + k]; it.append((q + k, np.frombuffer(z, np.uint16, c, 4 + n + o), "uint16"))
    jaw = {n: r5(M["open"][g].mean(0)) for n, g in (("teethL", TL), ("tongue", TG))}
    pack(f"{OUT}/cast.bin", dict(bones=BONES, parents=PAR, swap=SW, half=len(half), morphs=mo, moves=mv, jaw=jaw, tall=1.66, q={"p_q": tr}, **{"template": marks(T, TJ)}), it)
    np.savez(f"{WORK}/template.npz", V=T, F=F, FT=FT, UV=UV, WB=WB, W=W, names=np.array(names), J=np.array([TJ[b] for b in names]), hc=np.array(head_of(T)), **{"m_" + k: d for k, d in M.items()})
for who, S in CAST.items():
    if only and who not in only: continue
    P, J, _, _, up, _ = make(S)
    # (kept as what differs from the shared one, in steps of a tenth of a millimetre, face finer: that packs to half the size)
    k = S["tall"] / 1.66; d = np.round((P[IDS[half]] - TQ * k) / STEP).astype(np.int64); d = (np.diff(d, axis=0, prepend=0) + 128); wide = np.where((d < 0) | (d > 254)); big = d[wide] - 128; low = d.copy(); low[wide] = 255
    pack(f"{OUT}/{who}.bin", dict(man=S["sex"] == "male", tall=S["tall"], step=STEP, **marks(P, J)), [("d", low.T, "uint8"), ("e", (big[np.lexsort((wide[0], wide[1]))] + 32768), "uint16")])
