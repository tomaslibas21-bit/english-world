"""Packs the townspeople (folk.py) and their recorded movements (CMU Graphics Lab Motion Capture Database, see mocap.py)
for the page: python3 pack_folk.py FOLK_DIR MOCAP_DIR OUT_DIR   writes folk.bin (computers) and folk-s.bin (phones)"""
import numpy as np, sys, json, gzip, glob, os
sys.path.insert(0, __file__.rsplit("/", 1)[0])
import mocap
SRC, MOC, OUT = sys.argv[1:4]; BONES = mocap.BONES; KINDS = ["face", "skin", "hair", "cloth", "embroidery", "straw", "eye", "dark", "gold"]
ids = [os.path.basename(p)[:-4] for p in sorted(glob.glob(SRC + "/*.npz"))]; Z = {i: np.load(f"{SRC}/{i}.npz") for i in ids}
# ---- movements: (recording, from s, to s, pictures a second) for people who stay where they are; walks are one cycle
STILL = dict(wait=("40_10", .3, 6.3, 8, .8), shift=("40_10", 19, 27, 8, 1.2), hip=("40_11", 29.8, 36.6, 8, 1.), talkA=("18_08", 6.2, 16.6, 10), talkB=("19_08", 6.2, 16.6, 10), sit=("18_12", 4.0, 9.4, 8), sitTalk=("19_12", 5.3, 10.0, 10, .5), drink=("13_09", .5, 8.6, 10), phone=("80_25", 2.9, 6.6, 8), ground=("82_05", .6, 9.0, 8))
WALKS = dict(walkA=("07_02", 26), walkB=("39_01", 26), walkC=("35_01", 26), stroll=("91_31", 26))
J = {b: Z["luis"]["J"][i] for i, b in enumerate(BONES)}  # (the fingers come after these: folk.py)
def still(path, a, b, fps, w=1.3):
    """A stretch of a recording for someone who stays put: turned to face +z, looped where start and end are most alike."""
    B, D, ft = mocap.load(path); st = max(1, int(round(1 / ft / 30))); T = np.concatenate([D[:1], D[1:][::st]]); ft *= st; G, Q = mocap.world(B, T); h = Q["Hips"]; n0, n1 = int(a / ft) + 1, min(len(T) - 1, int(b / ft) + 1); w = int(w / ft)
    feat = np.concatenate([Q[mocap.MAP[k]] - h for k in ("hand_l", "hand_r", "head", "foot_l", "foot_r", "calf_l", "calf_r", "lowerarm_l", "lowerarm_r")], 1); best = min(((np.linalg.norm(feat[i] - feat[j]) + np.linalg.norm(h[i] - h[j]), i, j) for i in range(n0, n0 + w) for j in range(n1 - w, n1)), key=lambda x: x[0]); a, b = best[1:]
    lat = (Q["LeftUpLeg"][a:b] - Q["RightUpLeg"][a:b]).mean(0) + (Q["LeftArm"][a:b] - Q["RightArm"][a:b]).mean(0) * .5; lat[1] = 0; f = np.cross(lat, [0, 1, 0]); yaw = np.arctan2(f[0], f[2]); Y = mocap.axis("Y", np.array([-yaw]))[0]
    leg = lambda g: sum(np.linalg.norm(x) for x in (g("thigh_l") - g("calf_l"), g("calf_l") - g("foot_l"))); s = leg(lambda k: J[k]) / leg(lambda k: Q[mocap.MAP[k]][0]); W = {}; turn = lambda k: mocap.between(J[mocap.NEXT[k]] - J[k], Q[mocap.MAP[mocap.NEXT[k]]][0] - Q[mocap.MAP[k]][0]) if k in mocap.NEXT else np.eye(3)
    for k in BONES: j = mocap.MAP[k]; W[k] = Y @ G[j][a:b + 1] @ G[j][0].T @ turn(k.replace("hand", "lowerarm"))
    n = b - a; u = np.arange(n + 1) / n; q = np.stack([mocap.quat(W[k] if mocap.PARENT[k] is None else np.swapaxes(W[mocap.PARENT[k]], 1, 2) @ W[k]) for k in BONES], 1); m = (h[a:b + 1] - h[a:b + 1].mean(0)) @ Y.T; m[:, 1] = h[a:b + 1, 1] - h[0, 1]; m *= s
    for i in range(1, n + 1): q[i] *= np.sign((q[i] * q[i - 1]).sum(-1, keepdims=True))
    E = mocap.quat(np.swapaxes(mocap.mat(q[-1]), -1, -2) @ mocap.mat(q[0])); I = np.array([0, 0, 0, 1.]); fix = I + u[:, None, None] * (E[None] - I); fix /= np.linalg.norm(fix, axis=-1, keepdims=True); q = mocap.quat(mocap.mat(q) @ mocap.mat(fix)); m = m - u[:, None] * (m[-1] - m[0])
    for i in range(1, n + 1): q[i] *= np.sign((q[i] * q[i - 1]).sum(-1, keepdims=True))
    F = max(8, round(n * ft * fps)); t = np.linspace(0, n, F + 1)[:-1]; i0 = np.floor(t).astype(int); f = (t - i0)[:, None, None]; r = q[i0] * (1 - f) + q[np.minimum(i0 + 1, n)] * f; r /= np.linalg.norm(r, axis=-1, keepdims=True); mm = m[i0] * (1 - f[:, 0]) + m[np.minimum(i0 + 1, n)] * f[:, 0]; print(path.rsplit("/", 1)[1], f"{n * ft:.1f} s, {F} pictures, loop gap {best[0]:.1f}"); return r, mm, n * ft
moves = {}
for k, (f, *o) in STILL.items(): q, m, sec = still(f"{MOC}/{f}.bvh", *o); moves[k] = (q, m, sec, 0.)
for k, (f, n) in WALKS.items(): q, m, sec, met, _ = mocap.clip(f"{MOC}/{f}.bvh", J, n); moves[k] = (q, m, sec, met); print(k, f"{sec:.2f} s, {met:.2f} m, {met / sec:.2f} m/s")
# feet on the ground: the lowest ankle of each picture is as high as the resting one (not for whoever sits)
for k, (q, m, sec, met) in moves.items():
    if k in ("sit", "sitTalk", "ground"): continue
    W, X = mocap.forward(q, m, J); low = np.minimum(X["foot_l"][:, 1], X["foot_r"][:, 1]) - J["foot_l"][1]; toe = np.minimum(X["ball_l"][:, 1], X["ball_r"][:, 1]) - J["ball_l"][1]; d = np.minimum(low, toe); m[:, 1] -= np.convolve(np.concatenate([d[-3:], d, d[:3]]), np.ones(7) / 7, "valid") if met == 0 else d.mean()
np.savez("/tmp/folk-moves.npz", **{f"{k}_{n}": v for k, x in moves.items() for n, v in zip("qmst", x)})
from PIL import Image
def mean(who):
    im = np.asarray(Image.open(f"{OUT}/{who}-skin.webp").convert("RGB"), float) / 255; im = np.where(im <= .04045, im / 12.92, ((im + .055) / 1.055) ** 2.4); h, w, _ = im.shape; c = im[int(h * .36):int(h * .64), int(w * .19):int(w * .40)].reshape(-1, 3); l = c.mean(1); return np.median(c[(l > np.percentile(l, 30))], 0).round(4).tolist()
MEAN = dict(man=mean("man"), woman=mean("woman")); print("skin", MEAN)
def write(path, lods):
    arrays, head = [], {}
    def put(name, a, dtype): a = np.asarray(a).astype(dtype); off = sum(len(b) for b in arrays); raw = a.tobytes(); raw += b"\0" * (-len(raw) % 4); arrays.append(raw); head[name] = [off, int(a.size), dtype]
    ALL = BONES + [f"{f}_0{i}_{s}" for s in "lr" for f in ("thumb", "index", "middle", "ring", "pinky") for i in (1, 2)]; up = lambda b: (b.replace("_02_", "_01_") if "_02_" in b else "hand_" + b[-1]) if b not in mocap.PARENT else mocap.PARENT[b]
    info = dict(bones=ALL, parents=[ALL.index(up(b)) if up(b) else -1 for b in ALL], kinds=KINDS, mean=MEAN, folk={}, moves={}, arrays=head)
    for k, (q, m, sec, met) in moves.items(): x = np.round(q * 32767).astype(np.int64); put("mv_" + k, (np.diff(x, axis=0, prepend=0) + 32768 + 65536) % 65536 if False else ((np.diff(x.transpose(1, 2, 0).reshape(-1), prepend=0) + 32768) % 65536), "uint16"); put("mm_" + k, np.round(m.T * 10000) + 32768, "uint16"); info["moves"][k] = dict(n=len(q), sec=round(float(sec), 4), metres=round(float(met), 4))
    for i in ids:
        z = Z[i]; f = dict(joints=np.round(z["J"], 5).tolist(), man=bool(z["man"]), bases=np.round(z["bases"], 5).tolist(), hands=np.round(z["hands"], 5).tolist(), tips=np.round(z["tips"], 5).tolist(), eye=float(z["eye"]), tall=float(z["tall"]), lod={})
        for l in lods:
            if i == "vinnie" and l == "near": continue  # (close up he is Don Rigo himself)
            idx = z[f"{l}_idx"].reshape(-1, 3); kind = np.array([KINDS.index(k) for k in z[f"{l}_kind"]]); slot = z[f"{l}_slot"].astype(int); n = len(kind); part = kind * 8 + slot; order = -np.ones(n, int); c = 0; seq = np.argsort(part[idx[:, 0]], kind="stable"); idx = idx[seq]
            for v in idx.ravel():
                if order[v] < 0: order[v] = c; c += 1
            keep = order >= 0; back = np.argsort(np.where(keep, order, 1 << 30))[:c]; idx = order[idx]; part = part[back]; runs = []; s = 0
            for e in list(np.where(np.diff(part))[0] + 1) + [c]: runs.append([int(part[s]) // 8, int(part[s]) % 8, int(e - s)]); s = e
            p = z[f"{l}_pos"][back]; lo, hi = p.min(0), p.max(0); st = .0005 if l != "far" else .0015; q = np.round((p - lo) / st).astype(np.int64); nm = f"{i}_{l}"; put(nm + "_p", ((np.diff(q, axis=0, prepend=0) + 32768) % 65536).T, "uint16")
            hw = np.maximum.accumulate(np.concatenate([[-1], idx.ravel()[:-1]])); put(nm + "_i", hw + 1 - idx.ravel(), "uint16"); put(nm + "_a", np.round(np.clip(z[f"{l}_ao"][back], 0, 1) * 255), "uint8"); base = z["bases"][np.minimum(slot[back], 4)]; put(nm + "_c", np.round(np.clip(z[f"{l}_col"][back] / np.maximum(base, 1e-4) * 100, 0, 255)).T, "uint8")
            w = z[f"{l}_w"][back]; wi = np.argsort(-w, 1)[:, :3]; x = np.take_along_axis(w, wi, 1); x /= x.sum(1, keepdims=True); put(nm + "_wi", wi.T, "uint8"); put(nm + "_ww", np.round(x * 255).T, "uint8"); fc = part // 8 == 0
            if fc.any() and l != "far" or fc.any(): put(nm + "_u", np.round(z[f"{l}_uv"][back][fc] * 4095).T, "uint16")
            f["lod"][l] = dict(n=int(c), t=int(len(idx)), runs=runs, lo=np.round(lo, 5).tolist(), st=st)
        info["folk"][i] = f
    j = json.dumps(info, separators=(",", ":")).encode(); j += b" " * (-(4 + len(j)) % 4); raw = len(j).to_bytes(4, "little") + j + b"".join(arrays); b = gzip.compress(raw, 9); open(path, "wb").write(b); print(path.rsplit("/", 1)[1], len(b) // 1024, "KB packed", len(raw) // 1024, "KB open,", len(ids), "people")
write(OUT + "/folk.bin", ("near", "far")); write(OUT + "/folk-s.bin", ("mid",))
