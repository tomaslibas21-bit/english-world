"""Packs the townspeople (folk.py) for the page:  python3 pack_folk.py FOLK_DIR OUT_DIR [CLIPS]
OUT_DIR/folk.bin: what all share, the recorded movements, and everybody's light shape for afar, standing and sitting; it comes first.
OUT_DIR/folk/<id>.bin (head, hair, hands, shoes), <id>-up.bin, <id>-sit.bin (clothes, standing and sitting), …-s.bin for phones: one person as seen
from near; each comes when somebody gets there.
CLIPS: a folk.bin with the recorded movements in it (CMU Graphics Lab Motion Capture Database, see mocap.py), by default the one that is there: they
are kept, turned to how the new bodies hang their arms. (How they were first cut out of the recordings: this file as it was on 23 December.)"""
import numpy as np, sys, json, gzip, glob, os
sys.path.insert(0, __file__.rsplit("/", 1)[0])
import mocap
from folk_people import FOLK; from scipy.spatial import cKDTree
SRC, OUT = sys.argv[1:3]; CLIPS = sys.argv[3] if len(sys.argv) > 3 else OUT + "/folk.bin"; B22 = mocap.BONES; S = 22
KINDS = ["skin", "eye", "hair", "cloth", "trim", "straw", "smooth", "dark", "gold", "lash", "fur"]; PAGE = dict(skin=0, hair=2, cloth=3, trim=4, straw=5, eye=6, dark=7, gold=8, smooth=9, lash=10, fur=11)  # (the numbers the page and the cars' passengers know)
FING = [f"{f}_0{i}_{s}" for s in "lr" for f in ("thumb", "index", "middle", "ring", "pinky") for i in (1, 2)]; ALL = B22 + FING + ["lids", "jaw"]; up_ = lambda b: "head" if b in ("lids", "jaw") else (b.replace("_02_", "_01_") if "_02_" in b else "hand_" + b[-1]) if b not in mocap.PARENT else mocap.PARENT[b]
MEAN = [.5163, .2512, .1380]
def openbin(path): raw = gzip.decompress(open(path, "rb").read()); n = int.from_bytes(raw[:4], "little"); I = json.loads(raw[4:4 + n]); return I, lambda k: (lambda o, c, t: np.frombuffer(raw, t, c, 4 + n + o))(*I["arrays"][k])
# ---- the movements, turned to the new resting pose: each bone still points where the recorded person's did
ids = sorted({os.path.basename(p)[:-4].rsplit("-", 1)[0] for p in glob.glob(SRC + "/*-*.npz")}); I0, get0 = openbin(CLIPS); some = np.load(f"{SRC}/{'luis' if os.path.exists(SRC + '/luis-up.npz') or os.path.exists(SRC + '/luis-sit.npz') else ids[0]}-{'up' if os.path.exists(SRC + '/luis-up.npz') else 'sit'}.npz") if ids else None
def clips():
    J0 = {b: np.array(I0["folk"]["luis"]["joints"][i]) for i, b in enumerate(B22)}; J1 = {b: some["J"][i] for i, b in enumerate(B22)}; out = {}; turned = I0.get("rest", 0)
    R = {b: mocap.between(J1[mocap.NEXT[b]] - J1[b], J0[mocap.NEXT[b]] - J0[b]) if b in mocap.NEXT and not turned else np.eye(3) for b in B22}
    for s in "lr": R[f"hand_{s}"] = R[f"lowerarm_{s}"]
    for k in ("pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "foot_l", "foot_r", "ball_l", "ball_r", "clavicle_l", "clavicle_r"): R[k] = np.eye(3)
    for k, c in I0["moves"].items():
        n = c["n"]; a = np.cumsum(get0("mv_" + k).astype(np.int64) - 32768) % 65536; a = np.where(a > 32767, a - 65536, a) / 32767; q = a.reshape(S, 4, n).transpose(2, 0, 1); m = (get0("mm_" + k).astype(float).reshape(3, n).T - 32768) / 10000; W = {}
        L = mocap.mat(q / np.linalg.norm(q, axis=-1, keepdims=True))
        for i, b in enumerate(B22): p = mocap.PARENT[b]; W[b] = L[:, i] if p is None else W[p] @ L[:, i]
        W = {b: W[b] @ R[b] for b in B22}; r = np.stack([mocap.quat(W[b] if mocap.PARENT[b] is None else np.swapaxes(W[mocap.PARENT[b]], 1, 2) @ W[b]) for b in B22], 1)
        for i in range(1, n): r[i] *= np.sign((r[i] * r[i - 1]).sum(-1, keepdims=True)) + (np.sign((r[i] * r[i - 1]).sum(-1, keepdims=True)) == 0)
        out[k] = (r, m, c["sec"], c["metres"])
    return out
class Pack:
    def __init__(s, info): s.info, s.a, s.h = info, [], {}
    def put(s, name, a, t): a = np.asarray(a).astype(t); raw = a.tobytes(); raw += b"\0" * (-len(raw) % 4); s.h[name] = [sum(map(len, s.a)), int(a.size), t]; s.a.append(raw)
    def write(s, path): s.info["arrays"] = s.h; j = json.dumps(s.info, separators=(",", ":")).encode(); j += b" " * (-(4 + len(j)) % 4); z = gzip.compress(len(j).to_bytes(4, "little") + j + b"".join(s.a), 9); open(path, "wb").write(z); return len(z)
def oct_(n): n = n / (np.abs(n).sum(1, keepdims=True) + 1e-12); a = n[:, :2].copy(); m = n[:, 2] < 0; a[m] = (1 - np.abs(n[m][:, [1, 0]])) * np.where(n[m][:, :2] >= 0, 1, -1); return np.round(a * 127).astype(np.int64)
LIFT = .0042  # (how far a strap lies off the shoulder, in metres)
LOOK = 64  # (how far back the page looks for an open edge)
def walk(tris):
    """Triangles one after the other as they hang together, told by a step each: 0 a new point beyond the last open edge, 1 nothing there,
    2 and 3 the edge before or after it closes, 4 a new start (three points: 0 new, else how far back), 5 an old point (how far back)."""
    E = {}
    for t, (a, b, c) in enumerate(tris):
        for e, w in (((a, b), c), ((b, c), a), ((c, a), b)): E.setdefault(e, (t, w))
    done, at, ops, refs, par, old = np.zeros(len(tris), bool), {}, [], [], [], []
    def point(v, how):
        at[v] = len(old); old.append(v); par.append(how)
    for t0, tri in enumerate(tris):
        if done[t0]: continue
        done[t0] = True; ops.append(4); n0 = len(old)
        for k, v in enumerate(tri):
            if v in at: refs.append(len(old) - at[v])
            else: refs.append(0); point(v, (-1, -1, -1))
        a, b, c = (at[v] for v in tri); S = [[c, a, b], [b, c, a], [a, b, c]]
        while S:
            u, v, d = S.pop()
            if u < 0: continue
            t, w0 = E.get((old[v], old[u]), (-1, -1))
            if t < 0 or done[t]: ops.append(1); continue
            done[t] = True
            if w0 not in at: ops.append(0); w = len(old); point(w0, (u, v, d)); S += [[w, v, u], [u, w, v]]; continue
            w = at[w0]; top = range(len(S) - 1, max(-1, len(S) - 1 - LOOK), -1); r = next((S[i][0] for i in top if S[i][0] >= 0 and S[i][1] == u), -1); l = next((S[i][1] for i in top if S[i][0] == v), -1)
            if r == w: ops.append(2)
            elif l == w: ops.append(3)
            else: ops.append(5); refs.append(len(old) - w)
            for x, y, o in ((w, v, u), (u, w, v)):
                i = next((i for i in range(len(S) - 1, max(-1, len(S) - 1 - LOOK), -1) if S[i][0] == y and S[i][1] == x), -1)
                if i >= 0: S[i][0] = S[i][1] = -1
                else: S.append([x, y, o])
    return ops, refs, par, old
def small(P, name, r):
    """Small whole numbers a byte each, the few big ones apart."""
    r = np.asarray(r).ravel(); big = np.abs(r) > 126; P.put(name, np.where(big, 127, r), "int8"); P.big.append(r[big])
def parts(z, l):
    """Which triangles belong to what is the same sitting and standing (head, hands, hair, shoes) and which to the clothes and what shows of the rest."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    idx = z[f"{l}_idx"].reshape(-1, 3).astype(int); n = len(z[f"{l}_pos"]); c = connected_components(coo_matrix((np.ones(len(idx) * 2), (np.r_[idx[:, 0], idx[:, 1]], np.r_[idx[:, 1], idx[:, 2]])), (n, n)), False)[1]; w = z[f"{l}_w"]; col = lambda *b: w[:, [i for i, x in enumerate(ALL) if any(x.startswith(q) for q in b)]].sum(1); m = lambda x: np.bincount(c, x) / np.maximum(np.bincount(c), 1)
    head, hand, foot, shin = m(col("head", "neck", "lids", "jaw")), m(col("hand", *("thumb", "index", "middle", "ring", "pinky"))), m(col("foot", "ball")), m(col("calf", "foot", "ball")); k = np.array([KINDS.index("skin")]); kind, slot = z[f"{l}_kind"], z[f"{l}_slot"]; first = np.zeros(c.max() + 1, int); first[c] = np.arange(n); K, S_ = kind[first], slot[first]; name = np.array(KINDS)[K]
    same = np.isin(name, ("hair", "fur", "lash", "eye", "dark", "gold", "straw")) | ((name == "smooth") & (S_ == 1)) | ((name == "skin") & ((head > .5) | (hand > .5))) | (~np.isin(name, ("skin", "hair")) & (S_ == 4) & ((head > .5) | (foot > .5) | (shin > .9))); return idx, same[c[idx[:, 0]]]
def shape(P, nm, z, l, step, tri):
    """Some of one person's triangles in one fineness, piece after piece (each piece: one kind of surface in one of the person's colours)."""
    kind, slot = np.array([PAGE[KINDS[k]] for k in z[f"{l}_kind"]]), z[f"{l}_slot"].astype(int); part = kind * 8 + slot; O, R, A, back, runs = [], [], [], [], []; P.big = []
    for p in np.unique(part[tri[:, 0]]): o, r, a, v = walk(tri[part[tri[:, 0]] == p].tolist()); b = len(back); O += o + [6]; R += r; A += [[x + b if x >= 0 else -1 for x in q] for q in a]; back += v; runs.append([int(p) // 8, int(p) % 8, len(v)])
    back = np.array(back); A = np.array(A); n = len(back); start = A[:, 0] < 0; prev = np.maximum(np.arange(n) - 1, 0); a, b, d = np.where(start, prev, A[:, 0]), np.where(start, prev, A[:, 1]), np.where(start, prev, A[:, 2]); P.put(nm + "o", O, "uint8"); P.put(nm + "r", R, "uint16")
    def far(q, name):  # (a point lies about where the triangle before it, turned over, would have it)
        q = q.astype(np.int64); g = q[a] + q[b] - q[d]; g[0] = 0; small(P, nm + name, (q - g).T)
    def mid(q, name): q = q.astype(np.int64); g = (q[a] + q[b]) >> 1; g[0] = 0; small(P, nm + name, (q - g).T)
    pos = z[f"{l}_pos"][back]; lo = pos.min(0); far(np.round((pos - lo) / step), "p"); k, s = kind[back], slot[back]; uv = z[f"{l}_uv"][back]; flat = np.isin(k, (3, 4)); afar = l == "far"; fine_ = 8 if afar else 1; far(np.round(np.where(flat[:, None], np.clip((uv + 2) / 4, 0, 1), np.clip(uv, 0, 1)) * 4095 / fine_) * fine_, "u"); fa = 4 if afar else 1; mid(np.minimum(63, np.round(np.clip(z[f"{l}_ao"][back], 0, 1) * 63 / fa)[:, None] * fa), "a")
    if not afar: mid(oct_(z[f"{l}_nor"][back]), "n")  # (afar the page works them out from the triangles)
    col = z[f"{l}_col"][back]; g = np.where((k == 0)[:, None], col * 255, np.where((s < 4)[:, None], col * 100, col / .5 * 100)); g = np.round(np.clip(g, 0, 255)).astype(np.int64); grey = (g[:, 0] == g[:, 1]) & (g[:, 1] == g[:, 2]); mid(g[:, :1], "c"); mid(np.where(grey[:, None], 0, g[:, 1:] - g[:, :1]), "d")
    w = z[f"{l}_w"][back]
    if l == "far": w = w.copy(); w[:, 5] += w[:, 42] + w[:, 43]; w[:, 42:] = 0
    w4 = np.maximum(0, w - np.sort(w, 1)[:, -4][:, None]); w = np.where(w4.sum(1, keepdims=True) > .02, w4, w)  # (three bones a point: the fourth fades out, so that neighbours never jump from one three to another: a seam in the cloth would tear)
    wi = np.argsort(-w, 1, kind="stable")[:, :3]; x = np.take_along_axis(w, wi, 1); x /= x.sum(1, keepdims=True); fw = 7 if afar else 1; x = np.round(x * 63 / fw) * fw; x[:, 0] = np.maximum(0, 63 - x[:, 1] - x[:, 2]); x[:, 1] = 63 - x[:, 0] - x[:, 2]; wi[x == 0] = 63; own = np.sort(wi, 1); od = np.argsort(wi, 1); x = np.take_along_axis(x, od, 1).astype(np.int64)
    same = (own == own[a]).all(1); same[0] = False; P.put(nm + "b", ~same, "uint8"); P.put(nm + "i", own[~same].ravel(), "uint8"); g = np.where(same[:, None], x[a], 0); small(P, nm + "w", (x - g)[:, 1:].T)
    P.put(nm + "e", np.concatenate(P.big) if P.big else [], "int16"); return dict(n=int(n), t=len(tri), runs=runs, lo=[round(float(v), 5) for v in lo], st=step)
def clear(z, how):
    """How far the body with its clothes reaches, for hands that must not go through it: round the trunk by height (from 0.30 m, every 2.5 cm) and direction (24, from ahead to the left), in cm / 4 from the pelvis' upright; sitting, too, how high the lap is, by place."""
    v, w, k = z["fine_pos"], z["fine_w"], z["fine_kind"]; arm = w[:, [i for i, b in enumerate(ALL) if b.split("_")[0] in ("upperarm", "lowerarm", "hand", "thumb", "index", "middle", "ring", "pinky")]].sum(1); head = w[:, [i for i, b in enumerate(ALL) if b in ("head", "lids", "jaw")]].sum(1); leg = w[:, [i for i, b in enumerate(ALL) if b.split("_")[0] in ("calf", "foot", "ball")]].sum(1); t = z["fine_idx"].reshape(-1, 3); ok = (arm[t].max(1) < .55) & (head[t].max(1) < .5) & ~np.isin(k[t[:, 0]], (KINDS.index("hair"), KINDS.index("fur"))); q = t[ok]; r = np.random.RandomState(1); u = r.rand(len(q), 6, 2); u = np.where(u.sum(-1, keepdims=True) > 1, 1 - u, u); P_ = np.concatenate([v[q[:, 0]][:, None] * (1 - u.sum(-1, keepdims=True)) + v[q[:, 1]][:, None] * u[..., :1] + v[q[:, 2]][:, None] * u[..., 1:], v[q]], 1).reshape(-1, 3); c = (z["at"] if how == "sit" else z["J"])[0]
    if how == "sit": hip = z["at"][0]; T = P_[(P_[:, 1] > hip[1] - .02) | (P_[:, 2] < hip[2] + .10)]
    else: T = P_
    R = np.zeros((50, 24)); y = np.floor((T[:, 1] - .30) / .025).astype(int); a = np.arctan2(T[:, 0], T[:, 2] - c[2]) % (2 * np.pi); j = np.round(a / (2 * np.pi) * 24).astype(int) % 24; m = (y >= 0) & (y < 50); np.maximum.at(R, (y[m], j[m]), np.hypot(T[m, 0], T[m, 2] - c[2])); R = np.maximum(R, np.maximum(np.roll(R, 1, 1), np.roll(R, -1, 1)) * .97) * (R.max(1, keepdims=True) > 0); out = [np.clip(np.ceil(R * 400), 0, 255)]
    if how == "sit": L = np.zeros((20, 16)); x = np.floor((P_[:, 0] + .32) / .04).astype(int); zz = np.floor((P_[:, 2] - c[2]) / .04).astype(int); m = (x >= 0) & (x < 16) & (zz >= 0) & (zz < 20) & (P_[:, 1] < c[1] + .20); np.maximum.at(L, (zz[m], x[m]), P_[m, 1]); out.append(np.clip(np.ceil(L * 200), 0, 255))
    return np.concatenate([o.ravel() for o in out])
r5 = lambda a: np.round(np.asarray(a, float), 5).tolist()
def about(z, how, sat=False):
    """Where things are on somebody, for the page: joints as they hang, and how the bones are turned in the shape itself."""
    d = dict(joints=r5(z["J"]), man=bool(z["man"]), bases=r5(z["bases"]), hands=r5(z["hands"]), tips=r5(z["tips"]), eye=round(float(z["eye"]), 5), eyes=r5(z["eyes"]), tall=round(float(z["tall"]), 4), lift=round(float(z["lift"]), 4), look=r5(z["look"]), **({"fur": r5(z["fur"])} if "fur" in z else {})); d.update(measures(z, sat)); d.update(dict(head=str(z["head"]), tone=r5(z["tone"]), lids=[round(float(x), 3) for x in z["lids"]], mouth=r5(z["mouth"])) if "head" in z else {}); return d
FNG = ("thumb", "index", "middle", "ring", "pinky")
def measures(z, sat):
    """`paw`: for each hand how thick the palm is from the bones to the skin at the knuckles and at the wrist, and how thick a finger and the thumb are, and how far the pads at the root of the hand stand out; `mouth`: where the lips meet (up, ahead); `ear`: how far out an ear is, hair and all, how high and how far ahead."""
    from PIL import Image
    v, w, k, J = z["fine_pos"], z["fine_w"], z["fine_kind"], z["J"]; v = sum(w[:, i:i + 1] * ((v - z["at"][i]) @ z["G"][i] + J[i]) for i in range(len(ALL))) if sat else v; b = lambda n: ALL.index(n); paw = []; sk = k == KINDS.index("skin"); hd = w[:, [b("head"), b("lids"), b("jaw")]].sum(1) > .5
    for s_ in "lr":
        h, ix, md, pk = J[b(f"hand_{s_}")], J[b(f"index_01_{s_}")], J[b(f"middle_01_{s_}")], J[b(f"pinky_01_{s_}")]; al = md - h; deep = np.linalg.norm(al); al /= deep; n = np.cross(ix - h, pk - h); n -= al * (n @ al); n /= np.linalg.norm(n); tip = z["tips"][0 if s_ == "l" else 1][2] - J[b(f"middle_02_{s_}")]; n *= np.sign(tip @ n) or 1; hb = w[:, b(f"hand_{s_}")]; q = v[sk & (hb > .5)] - h; t, o = q @ al / deep, q @ n; m = (t > .72) & (t < 1.05); q2 = v[sk & (hb + w[:, b(f"lowerarm_{s_}")] > .95)] - h; t2, o2 = q2 @ al / deep, q2 @ n; e = (t2 > -.05) & (t2 < .22)
        def fat(f): a, c = J[b(f"{f}_02_{s_}")], z["tips"][0 if s_ == "l" else 1][FNG.index(f)]; d = c - a; l = np.linalg.norm(d); d /= l; nf = n - d * (n @ d); nf /= np.linalg.norm(nf); x = v[sk & (w[:, b(f"{f}_02_{s_}")] > .6)] - a; u = x @ d; x = x[(u > .35 * l) & (u < .9 * l)]; return np.percentile(x @ nf, 88) if len(x) else .009  # (from the bone to the skin on the palm's side)
        paw.append([np.percentile(o[m], 92), np.percentile(o2[e], 97), max(fat("index"), fat("middle")), fat("thumb"), np.percentile(np.r_[o2[(t2 > .08) & (t2 < .62)], (v[sk & (w[:, b(f"thumb_01_{s_}")] > .5)] - h) @ n], 95)])
    # (how thick each finger is on the palm's side along its two parts, in tenths of a millimetre: at the knuckle of the middle there is far more than at the tip)
    pads = []; h, al, n = [(J[b("hand_l")]), None, None]; al = J[b("middle_01_l")] - h; al /= np.linalg.norm(al); n = np.cross(J[b("index_01_l")] - h, J[b("pinky_01_l")] - h); n -= al * (n @ al); n /= np.linalg.norm(n); n *= np.sign((z["tips"][0][2] - J[b("middle_02_l")]) @ n) or 1
    for fi, f in enumerate(FNG[1:], 1):
        row = []; j1, j2 = b(f"{f}_01_l"), b(f"{f}_02_l"); on = sk & (w[:, j1] + w[:, j2] > .5); t3 = z["fine_idx"].reshape(-1, 3).astype(int); t3 = t3[on[t3].all(1)]; mix = np.array([(i, j, 6 - i - j) for i in range(7) for j in range(7 - i)]) / 6; vf = np.einsum("ma,taj->tmj", mix, v[t3]).reshape(-1, 3)  # (its skin, closely sampled)
        for a, c, us in ((J[j1], J[j2], (.45, .7, .95)), (J[j2], z["tips"][0][fi], (.15, .4, .65, .85, 1.))):
            d = c - a; l = np.linalg.norm(d); d /= l; nf = n - d * (n @ d); nf /= np.linalg.norm(nf); x = vf - a; u, q, sd = x @ d / l, x @ nf, np.abs(x @ np.cross(d, nf)); got = [np.percentile(q[(np.abs(u - t) < .10) & (sd < .006)], 97) if ((np.abs(u - t) < .10) & (sd < .006)).sum() > 5 else np.nan for t in us]; ok = ~np.isnan(got); row += list(np.interp(us, np.array(us)[ok], np.array(got)[ok])) if ok.any() else [.009] * len(us)
        pads.append([int(np.clip(round(x * 1e4), 30, 170)) for x in row])
    im = np.asarray(Image.open(OUT + "/folk-marks.webp").convert("RGB")) if os.path.exists(OUT + "/folk-marks.webp") else np.asarray(Image.open(__file__.rsplit("/", 1)[0] + "/../../public/real/folk-marks.webp").convert("RGB")); H, W_ = im.shape[:2]; uv = z["fine_uv"]; r = im[np.clip(((.5 - .5 * uv[:, 1]) * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W_).astype(int), 0, W_ - 1), 0]; q = v[sk & hd & (r > 120)]; e = float(z["eye"]); q = q[(np.abs(q[:, 0]) < .012) & (q[:, 1] < e - .03)] if len(q) else q; mouth = [float(q[:, 1].mean()), float(np.percentile(q[:, 2], 80))] if len(q) else [e - .07, float(z["eyes"][2]) + .02]
    side = v[(sk | (k == KINDS.index("hair")) | (k == KINDS.index("fur"))) & (np.abs(v[:, 1] - e + .012) < .03)]; er = v[sk & hd & (np.abs(v[:, 1] - e + .012) < .03)]; i = np.argmax(er[:, 0]); g = side[np.abs(side[:, 2] - er[i, 2]) < .03]; return dict(paw=r5(paw), pads=pads, mouth=r5(mouth), ear=r5([np.percentile(np.abs(g[:, 0]), 97), er[i, 1], er[i, 2]]))
def bind(z): return dict(q=r5(mocap.quat(z["G"])), at=r5(z["at"]), seat=round(float(z["seat"]), 5))
os.makedirs(OUT + "/folk", exist_ok=True); every = {}; near = {"": [], "-s": []}
far_ = Pack(dict(folk={})); main = {s: Pack(dict(bones=ALL, parents=[ALL.index(up_(b)) if up_(b) else -1 for b in ALL], mean=dict(man=MEAN, woman=MEAN), rest=1, folk={}, moves={})) for s in ("",)}
for k, (q, m, sec, met) in clips().items():
    for P in main.values(): x = np.round(q * 32767).astype(np.int64); P.put("mv_" + k, (np.diff(x.transpose(1, 2, 0).reshape(-1), prepend=0) + 32768) % 65536, "uint16"); P.put("mm_" + k, np.round(m.T * 10000) + 32768, "uint16"); P.info["moves"][k] = dict(n=len(q), sec=round(float(sec), 4), metres=round(float(met), 4))
ORD = dict(fine=.0003, mid=.0005, far=.0014)
def moved(z, l, tri, Zs):
    """Where the standing person's head, hands and shoes are when they sit (the page does the same)."""
    v = z[f"{l}_pos"]; w = z[f"{l}_w"]; J, G, at = z["J"], Zs["G"], Zs["at"]; return sum(w[:, i:i + 1] * ((v - J[i]) @ G[i].T + at[i]) for i in range(len(ALL)))
def shell(z, i):
    """From afar hair is one solid shape round its locks: single locks are too fine there, and the people in the traffic's cars, who have few triangles, would wear shreds."""
    import bpy; from scipy.ndimage import gaussian_filter, binary_closing, binary_fill_holes; from scipy.spatial import cKDTree; from skimage.measure import marching_cubes, label
    K = lambda l: np.isin(z[f"{l}_kind"], (KINDS.index("hair"), KINDS.index("fur"))) & (z[f"{l}_slot"] == 1); on = K("fine"); t = z["fine_idx"].reshape(-1, 3).astype(int); v = z["fine_pos"]; t = t[on[t].all(1)]
    if len(t) < 60: return
    m = np.array([(a, b, 4 - a - b) for a in range(5) for b in range(5 - a)]) / 4; P = np.einsum("ma,taj->tmj", m, v[t]).reshape(-1, 3); sk = (z["fine_kind"] == KINDS.index("skin")) & (z["fine_w"][:, [ALL.index(b) for b in ("head", "neck_01", "lids", "jaw")]].sum(1) > .6); h = .0065; lo = P.min(0) - .035; dim = np.ceil((P.max(0) + .035 - lo) / h).astype(int); D = np.zeros(dim)
    np.add.at(D, tuple(((P - lo) / h).astype(int).T), 1); G = gaussian_filter(np.minimum(D, 4.), 1.15); M = binary_closing(G > .30, iterations=2); M = np.stack([binary_fill_holes(s) for s in M.transpose(1, 0, 2)], 1); L, k = label(M, return_num=True); c = np.bincount(L.ravel()); c[0] = 0; M = np.isin(L, np.where(c > .04 * c.max())[0]) if k else M
    x, f, _, _ = marching_cubes(gaussian_filter(M.astype(float), 1.0), .5); x = lo + (x + .5) * h; f = f[:, ::-1] if np.einsum("ij,ij->i", np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]), x[f].mean(1) - x.mean(0)).mean() < 0 else f
    d, j = cKDTree(v[sk]).query(x[f].mean(1)); s = ((x[f].mean(1) - v[sk][j]) * z["fine_nor"][sk][j]).sum(1); f = f[~((s < -.001) & (d < .06))]; u, f = np.unique(f, return_inverse=True); x = x[u]; f = f.reshape(-1, 3)
    n = int(170 + 150 * min(1, np.ptp(P[:, 1]) / .42)); me = bpy.data.meshes.new("s"); me.from_pydata([tuple(q) for q in x], [], f.tolist()); me.update(); o = bpy.data.objects.new("s", me); bpy.context.scene.collection.objects.link(o); mod = o.modifiers.new("d", "DECIMATE"); mod.ratio = min(1, n / len(f)); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); q.calc_loop_triangles(); X = np.array([p.co for p in q.vertices]); F = np.array([p.vertices for p in q.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(o)
    dd, jj = cKDTree(v[on]).query(X, 6); a = 1 / (dd + .003); a /= a.sum(1, keepdims=True); mean = lambda q: (q[on][jj] * a.reshape(a.shape + (1,) * (q.ndim - 1))).sum(1); far = ~K("far"); keep = np.cumsum(far) - 1; ti = z["far_idx"].reshape(-1, 3).astype(int); ti = keep[ti[far[ti].all(1)]]; b = int(far.sum()); add = dict(pos=X, nor=np.zeros_like(X), uv=np.full((len(X), 2), .5), col=mean(z["fine_col"]) * (.90 + .2 * np.random.RandomState(3).rand(len(X)))[:, None], ao=np.clip(mean(z["fine_ao"]) * 1.15, 0, 1), w=mean(z["fine_w"]), kind=np.full(len(X), KINDS.index("smooth")), slot=np.full(len(X), 1))
    for k_, y in add.items(): z[f"far_{k_}"] = np.concatenate([z[f"far_{k_}"][far], y])
    z["far_idx"] = np.r_[ti, F + b]
def clear_hair(Zu, Zs, i):
    """The hair is the same shape sitting and standing, whichever way the head looks; the clothes are not: it is laid so that it goes through them in none of these."""
    from folk_hair import Solid
    b = ALL.index; HD, NK, CH = b("head"), b("neck_01"), b("spine_03"); J = Zu["J"]; skip = [KINDS.index(x) for x in ("hair", "fur", "lash", "eye", "gold", "dark")]; H = KINDS.index("hair"); worst = 0
    if not (Zu["fine_kind"] == H).any(): return
    hang = float(Zu["fine_pos"][Zu["fine_kind"] == H][:, 1].min()) < J[NK][1] - .02; Zu["look"] = np.r_[Zu["look"][:3], float(hang)]; Zs["look"] = np.r_[Zs["look"][:3], float(hang)]
    def rot(yaw, pitch): c, s_, d, e = np.cos(yaw), np.sin(yaw), np.cos(-pitch), np.sin(-pitch); return np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]]) @ np.array([[1, 0, 0], [0, d, -e], [0, e, d]])
    def part_(A, B, t): R = A.T @ B; a = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1)); K = (R - R.T) / (2 * np.sin(a) + 1e-9); return A @ (np.eye(3) + np.sin(a * t) * K + (1 - np.cos(a * t)) * K @ K)
    wide = .55 if hang else .75; turns = [None] + [(y, x, 0.) for y in (-wide, 0., wide) for x in (-.62, -.25, .12)] + [(y, -.25, .9) for y in (-wide, 0., wide)]; P = []; ARMS = [(b(f"upperarm_{s_}"), [k for k, n in enumerate(ALL) if n.endswith("_" + s_) and not n.startswith(("clavicle", "thigh", "calf", "foot", "ball"))]) for s_ in "lr"]
    for z in (Zu, Zs):
        sit = z is Zs; G0 = Zs["G"] if sit else np.repeat(np.eye(3)[None], len(ALL), 0); at0 = Zs["at"] if sit else J; k = z["fine_kind"]; use = ~np.isin(k, skip); f = z["fine_idx"].reshape(-1, 3).astype(int); f = f[use[f].all(1)]; v = z["fine_pos"]; key = np.round(v * 2e4).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); f = first[inv.ravel()][f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; hv, hw = Zu["fine_pos"][Zu["fine_kind"] == H], Zu["fine_w"][Zu["fine_kind"] == H]
        for q in turns:
            G, at = G0.copy(), at0.copy()
            if q and q[2]:  # (arms lifted to a table)
                for u, own in ARMS: X_ = rot(0., q[2]) @ (np.eye(3)); S0 = at0[u]; at[own] = (at0[own] - S0) @ X_.T + S0; G[own] = np.einsum("ij,bjk->bik", X_, G0[own])
            if q: R = rot(*q[:2]); G[NK] = part_(G0[CH], R, .45); at[HD] = G[NK] @ (J[HD] - J[NK]) + at[NK]; G[HD] = R; [(G.__setitem__(b(x), R), at.__setitem__(b(x), R @ (J[b(x)] - J[HD]) + at[HD])) for x in ("lids", "jaw")]
            M = np.einsum("bij,bkj->bik", G, G0); vp = np.einsum("nb,nbi->ni", z["fine_w"], np.einsum("bij,nbj->nbi", M, v[:, None] - at0[None]) + at[None]) if q else v; T = at - np.einsum("bij,bj->bi", G, J); h = np.einsum("nb,bij,nj->ni", hw, G, hv) + hw @ T; lo, hi = h.min(0) - .04, h.max(0) + .04; m = vp[f].mean(1); P.append((Solid(vp, f[((m > lo - .03) & (m < hi + .03)).all(1)], lo, hi), G, T, sit, q is None))
    for l in ("fine", "mid", "far"):
        on = Zu[f"{l}_kind"] == H; w = Zu[f"{l}_w"][on]; p = Zu[f"{l}_pos"][on].copy(); p0 = p.copy(); low = p[:, 1] < J[HD][1] + .01
        def lay_(p):
            for S, G, T, sit, still in P:
                A = np.einsum("nb,bij->nij", w, G); q = np.einsum("nij,nj->ni", A, p) + w @ T; d = S.off(q, np.where(low, (.0070 if sit else .004) if still else .0028, .0008)) - q; d *= np.minimum(1, .02 / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)); d = np.where(low[:, None] | sit, d, 0); p = p + np.einsum("nji,nj->ni", A, d)
            return p
        for n in range(4):
            p = lay_(p)
            # (each lock moves as a whole: neighbours go nearly as far, and nothing goes further than it may)
            x = Zu[f"{l}_idx"].reshape(-1, 3).astype(int); at_ = np.cumsum(on) - 1; x = at_[x[on[x].all(1)]]; g = p - p0
            for _ in range(3):
                s_, c_ = g.copy(), np.ones(len(g))
                for e, o in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2)): np.add.at(s_, x[:, e], g[x[:, o]]); np.add.at(c_, x[:, e], 1)
                m_ = s_ / c_[:, None]; g = np.where((np.linalg.norm(m_, axis=1) > np.linalg.norm(g, axis=1))[:, None], m_, .7 * g + .3 * m_)
            L_ = np.linalg.norm(g, axis=1, keepdims=True); p = p0 + g * np.minimum(1, .016 / np.maximum(L_, 1e-9))
        for n in range(4): p = lay_(p)
        g = p - p0; p = p0 + g * np.minimum(1, .022 / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9))
        worst = max(worst, np.linalg.norm(p - p0, axis=1).max()); v = Zu[f"{l}_pos"].copy(); v[on] = p; Zu[f"{l}_pos"] = v
    print(f"  {i}: hair moved off the clothes, at most {worst * 1000:.0f} mm" + (" (it hangs)" if hang else ""))
def lone(z, l):
    """A single point that goes with another bone than all its neighbours (a sleeve that touches the ribs, the inner side of a forearm under a shawl's edge)
    is drawn out like a thorn when the arm moves: it goes with its neighbours."""
    v, w, t = z[f"{l}_pos"], z[f"{l}_w"].copy(), z[f"{l}_idx"].reshape(-1, 3).astype(int); inv = np.unique(np.c_[np.round(v * 1e4).astype(np.int64), z[f"{l}_kind"], z[f"{l}_slot"]], axis=0, return_index=True, return_inverse=True); first, inv = inv[1], inv[2].ravel(); W = w[first]; t = inv[t]
    a, b = np.r_[t[:, 0], t[:, 1], t[:, 2], t[:, 1], t[:, 2], t[:, 0]], np.r_[t[:, 1], t[:, 2], t[:, 0], t[:, 0], t[:, 1], t[:, 2]]; ok = a != b; a, b = a[ok], b[ok]; n = np.maximum(np.bincount(a, minlength=len(W)), 1)[:, None]; done = 0
    for _ in range(3):
        m = np.zeros_like(W); np.add.at(m, a, W[b]); m /= n; far = lambda x, y: .5 * np.abs(x - y).sum(1); spread = np.bincount(a, far(W[b], m[a]), len(W)) / n[:, 0]; odd = (far(W, m) > .5) & (spread < .34)
        if not odd.any(): break
        W[odd] = m[odd]; done += int(odd.sum())
    z[f"{l}_w"] = W[inv]; return done
def right(z, l):
    """Thinned out, a hem's or a placket's front sometimes ends in a point of its back: it looked away from the light there and was dark, a small shard.
    Each point of cloth and skin looks where its own triangles look; one that is used from both sides becomes two."""
    v, t, n, ao, k = z[f"{l}_pos"], z[f"{l}_idx"].reshape(-1, 3).astype(int).copy(), z[f"{l}_nor"].copy(), z[f"{l}_ao"].copy(), z[f"{l}_kind"]; g = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); size = np.linalg.norm(g, axis=1); g /= np.maximum(size, 1e-12)[:, None]; on = np.isin(k, [KINDS.index(q) for q in ("skin", "cloth", "trim")]) & (z[f"{l}_w"][:, [ALL.index(b) for b in ("head", "lids", "jaw")]].sum(1) < .5)
    d = np.stack([(g * n[t[:, c]]).sum(1) for c in range(3)], 1); bad = (d < -.55) & on[t] & (size > 1e-9)[:, None]; good = (d > .10) & on[t]; tri, c = np.where(bad); one = t[tri, c]; who, inv = np.unique(one, return_inverse=True)
    if not len(who): return 0
    N = np.zeros((len(who), 3)); np.add.at(N, inv, g[tri] * size[tri][:, None]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); s, m = np.zeros(len(who)), np.zeros(len(who)); np.add.at(s, inv, (ao[t[tri]] * good[tri]).sum(1)); np.add.at(m, inv, good[tri].sum(1)); light = np.where(m > 0, s / np.maximum(m, 1), ao[who]); at = len(v) + np.arange(len(who))
    for q in ("pos", "uv", "col", "w", "kind", "slot"): z[f"{l}_{q}"] = np.concatenate([z[f"{l}_{q}"], z[f"{l}_{q}"][who]])
    z[f"{l}_nor"] = np.r_[n, N]; z[f"{l}_ao"] = np.r_[ao, light]; t[tri, c] = at[inv]; z[f"{l}_idx"] = t.reshape(z[f"{l}_idx"].shape).astype(z[f"{l}_idx"].dtype); return len(who)
for i in ids:
    Z = {h: np.load(f"{SRC}/{i}-{h}.npz") for h in ("up", "sit") if os.path.exists(f"{SRC}/{i}-{h}.npz")}; Z = {h: {k: z[k] for k in z.files} for h, z in Z.items()}
    if "sit" in Z:  # (what they sit on is flat: nothing hangs lower than the seat)
        z = Z["sit"]; c, y0 = z["at"][0], float(z["seat"])
        for l in ("fine", "mid", "far"): v, w = z[f"{l}_pos"].copy(), z[f"{l}_w"]; on = (w[:, [ALL.index(b) for b in ("calf_l", "calf_r", "foot_l", "foot_r", "ball_l", "ball_r")]].sum(1) < .35) & (np.abs(v[:, 0]) < .30) & (v[:, 2] < c[2] + .27) & (v[:, 2] > c[2] - .30); v[on, 1] = np.maximum(v[on, 1], y0 + .0003 * np.arange(on.sum()) / max(1, on.sum())); z[f"{l}_pos"] = v
    if len(Z) == 2:  # (5 s each: kept beside the shapes until one of them, or how it is done, changes)
        import hashlib, inspect; h = hashlib.sha1(inspect.getsource(clear_hair).encode()); [h.update(Z[q][k].tobytes()) for q in ("up", "sit") for k in ("fine_pos", "fine_kind", "fine_w", "mid_pos", "far_pos", "G", "at", "J") if k in Z[q]]; kept = f"{SRC}/laid/{i}-{h.hexdigest()[:16]}.npz"; pick = ("fine_pos", "mid_pos", "far_pos", "look")
        if os.path.exists(kept): c = np.load(kept); [Z["up"].__setitem__(k, c[k]) for k in pick]; Z["sit"]["look"] = c["look"]
        else: clear_hair(Z["up"], Z["sit"], i); os.makedirs(f"{SRC}/laid", exist_ok=True); [os.remove(f"{SRC}/laid/{f}") for f in os.listdir(f"{SRC}/laid") if f.rsplit("-", 1)[0] == i]; np.savez(kept, **{k: Z["up"][k] for k in pick})
    if i in FOLK and FOLK[i]["top"][0] in ("tank", "dress"):  # (straps lie on the shoulder like cloth of some thickness: when the arm comes forward, the shoulder rises under them)
        for h, z in Z.items():
            J_ = z["J"] if h == "up" else z["at"]; y0 = J_[ALL.index("upperarm_l")][1]
            for l in ("fine", "mid"):
                v, k = z[f"{l}_pos"].copy(), z[f"{l}_kind"]; sk = np.where(k == KINDS.index("skin"))[0]; on = np.where((k == KINDS.index("cloth")) & (z[f"{l}_slot"] == 2) & (v[:, 1] > y0 - .06))[0]; d, j = cKDTree(v[sk]).query(v[on]); up = np.clip((v[on, 1] - y0 + .06) / .05, 0, 1) * np.clip((np.abs(v[on, 0]) - .035) / .03, 0, 1) * np.clip((.020 - d) / .010, 0, 1); v[on] += z[f"{l}_nor"][sk[j]] * (LIFT * up)[:, None]; z[f"{l}_pos"] = v
    odd = [sum(lone(z, l) for z in Z.values()) for l in ("fine", "mid", "far")]; back = [sum(right(z, l) for z in Z.values()) for l in ("fine", "mid")]; print(f"  {i}: put right: {odd} single points that went with another bone (computers, phones, afar), {back} that looked backwards (computers, phones)")
    for z in Z.values():  # (arms are not always where they were made: no dark side beside the chest)
        for l in ("fine", "mid", "far"): m = (z[f"{l}_kind"] == KINDS.index("skin")) & (z[f"{l}_w"][:, [ALL.index(f"{b}_{e}") for b in ("upperarm", "lowerarm") for e in "lr"]].sum(1) > .5); a_ = z[f"{l}_ao"].copy(); a_[m] = .42 + .58 * a_[m]; z[f"{l}_ao"] = a_
    first = "up" if "up" in Z else "sit"; shell(Z[first], i); a = about(Z[first], first, first == "sit")
    for h, z in Z.items():
        for P in main.values(): P.put(f"{i}_{h}_R", clear(z, h), "uint8")
    main[""].info["folk"][i] = dict(a, **({"sit": bind(Z["sit"])} if "sit" in Z else {})); lod = {}
    # (seen from afar: all of them in one file for the town; in a room each comes with the finer one)
    for h in ["all", *Z]: z = Z[first if h == "all" else h]; idx, same = parts(z, "far"); lod[h] = shape(far_, f"{i}_{h}_", z, "far", ORD["far"], idx[same if h == "all" else ~same]); lod[h]["of"] = first if h == "all" else h
    far_.info["folk"][i] = lod
    for s, l in (("", "fine"), ("-s", "mid")):
        for h in ["all", *Z]: z = Z[first if h == "all" else h]; idx, same = parts(z, l); P = Pack({}); P.info["lod"] = shape(P, "", z, l, ORD[l], idx[same if h == "all" else ~same]); P.info["lod"]["of"] = first if h == "all" else h; idx, same = parts(z, "far"); P.info["far"] = shape(P, "far_", z, "far", ORD["far"], idx[same if h == "all" else ~same]); P.info["far"]["of"] = P.info["lod"]["of"]; near[s].append(P.write(f"{OUT}/folk/{i}{'' if h == 'all' else '-' + h}{s}.bin"))
size = main[""].write(f"{OUT}/folk.bin"), far_.write(f"{OUT}/folk-far.bin")
print(f"folk.bin {size[0] // 1024} KB (movements and measures), folk-far.bin {size[1] // 1024} KB (everybody from afar, for the town), {len(ids)} people")
for s, n in (("", "computers"), ("-s", "phones")): print(f"{n}: {len(near[s])} files for near, {sum(near[s]) // 1024} KB in all, {sum(near[s]) / 1024 / len(ids):.0f} KB a person")
