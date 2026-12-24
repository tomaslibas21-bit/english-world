"""One of the townspeople as a body (folk.py dresses it): MakeHuman's free shapes (human.py) mixed after folk_people.py, a face by its
measures (face_shape.py), as tall as they are, in the three ways it is needed: arms held off (`raised`, for clothes to be cut and put
on), hanging (`up`: standing, walking) and sitting (`sit`: thighs level, knees bent, forearms ahead). Bent joints keep their flesh:
what the bones alone would pinch is given back from the body as it was (`mush`)."""
import numpy as np, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
import mocap, face_shape
from scipy.sparse import coo_matrix, diags
N = 13380; FINGERS = ["thumb", "index", "middle", "ring", "pinky"]
# the recordings' bones, two for each finger, the upper lids (they turn about the eyes' middle: a blink) and the lower jaw
BONES = mocap.BONES + [f"{f}_0{i}_{s}" for s in "lr" for f in FINGERS for i in (1, 2)] + ["lids", "jaw"]
def parent(b): return "head" if b in ("lids", "jaw") else (b.replace("_02_", "_01_") if "_02_" in b else "hand_" + b[-1]) if b not in mocap.PARENT else mocap.PARENT[b]
PAR = [BONES.index(parent(b)) if parent(b) else -1 for b in BONES]
def owner(b):
    while b not in BONES: b = RIG[b]["parent"] or "pelvis"
    return BONES.index(b)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
BODY = [f for f, g in zip(BASE_F, BASE_G) if g == "body"]; TIGHTS = [f for f, g in zip(BASE_F, BASE_G) if g == "helper-tights"]; TG = group("helper-tights")
def net(fs, n):
    a = np.array([f[i] for f in fs for i in range(len(f))]); b = np.array([f[(i + 1) % len(f)] for f in fs for i in range(len(f))]); A = coo_matrix((np.ones(len(a) * 2), (np.r_[a, b], np.r_[b, a])), (n, n)).tocsr(); A.data[:] = 1; d = np.asarray(A.sum(1)).ravel(); return A, d
_A, _D = net(BODY + TIGHTS, len(BASE_V)); _S = diags(1 / np.maximum(_D, 1)) @ _A; _ON = _D > 0
def even(v, k, how=.5):
    for _ in range(k): v = np.where(_ON[:, None], v + (_S @ v - v) * how, v)
    return v
def nrm(v, fs=None):
    n = np.zeros_like(v); f4 = _F4 if fs is None else fs; c = np.cross(v[f4[:, 2]] - v[f4[:, 0]], v[f4[:, 3]] - v[f4[:, 1]]); [np.add.at(n, f4[:, i], c) for i in range(4)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
_F4 = np.array([list(f) + [f[-1]] if len(f) == 3 else list(f) for f in BODY + TIGHTS]); _NB = np.zeros(len(BASE_V), int); _co = _A.tocoo(); _NB[_co.row] = _co.col
def frames(v): n = nrm(v); t = v[_NB] - v; t -= n * (t * n).sum(1, keepdims=True); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; return np.stack([t, np.cross(n, t), n], -1)
def mush(rest, posed, part, k=14):
    """`posed`: what the bones make of `rest`; where `part` is 1 the skin keeps the relief it had at rest over a softly bent form."""
    r, q = even(rest, k), even(posed, k); d = np.einsum("nji,nj->ni", frames(r), rest - r); return posed + (q + np.einsum("nij,nj->ni", frames(q), d) - posed) * part[:, None]
def chain(turns, J):
    """Each bone's whole move for `turns` (bone: turn from rest) about the joints `J`."""
    M = {}
    def solve(b):
        if b not in M: p = RIG[b]["parent"]; A = np.eye(4); R = turns.get(b, np.eye(3)); A[:3, :3] = R; A[:3, 3] = J[b] - R @ J[b]; M[b] = (solve(p) if p else np.eye(4)) @ A
        return M[b]
    for b in RIG: solve(b)
    return M
def bend(V, W, names, M): H = np.c_[V, np.ones(len(V))]; o = sum(W[:, i:i + 1] * (H @ M[b].T)[:, :3] for i, b in enumerate(names)); none = W.sum(1) == 0; o[none] = V[none]; return o

def some(R, t):
    """A part of a turn."""
    from scipy.spatial.transform import Rotation as Q; return Q.from_rotvec(Q.from_matrix(R).as_rotvec() * t).as_matrix()

class Figure:
    """`raised`, `up`, `sit`: all points three times over (m, y up, z ahead, feet at 0); `J`: the joints as they hang; `G`, `at`: how each
    of the page's bones is turned and where it is in `sit`; `W`: the page's bones on every point; `seat`: how high the seat is under `sit`."""
    def __init__(s, S):
        s.S, s.man = S, S["sex"] == "male"; man = s.man; race = S["race"]; det = {"torso/measure-shoulder-dist-decr": .45, "arms/l-upperarm-shoulder-muscle-decr": .2} if man else {"breast/breast-volume-vert-up": .15, "hip/hip-scale-horiz-incr": .1}; det.update(S.get("d", {}))
        V = compose(dict(sex=S["sex"], old=S["old"], muscle=S.get("muscle", .5), weight=S["weight"], height=S.get("height", 0), ideal=S.get("ideal", .6), race=race, detail=det)); f = S.get("face", {}); V = V if S.get("plain") else face_shape.shape(V, man, f.get("more", {}), **f.get("own", {}))
        V = V + expr({}, race) if S.get("plain") else V + expr({"mouth-corner-puller": .22, "eyebrows-left-extern-up": .08, "eyebrows-right-extern-up": .08, **S.get("rest", {})}, race); J0 = joints(V); names, W = weights(); none = W.sum(1) == 0; W[none & (V[:, 1] > J0["neck_01"][1]), names.index("head")] = 1; W[none & (V[:, 1] <= J0["neck_01"][1]), names.index("pelvis")] = 1; s.names = names; T = {}
        for sd, k in (("l", 1), ("r", -1)):
            T[f"upperarm_{sd}"] = rot([1, 0, 0], 2) @ rot([0, 0, 1], -k * (30 - 9 * S["weight"] - S.get("off", 0))); T[f"lowerarm_{sd}"] = rot([0, 0, 1], -k * 8) @ rot([1, 0, 0], 20); T[f"hand_{sd}"] = rot([0, 0, 1], -k * 4) @ rot([1, 0, 0], 10); T[f"clavicle_{sd}"] = rot([0, 0, 1], -k * 6)
            h, a, b, th = J0[f"hand_{sd}"], J0[f"index_01_{sd}"], J0[f"pinky_01_{sd}"], J0[f"thumb_03_{sd}"]; n = np.cross(a - h, b - h); n /= np.linalg.norm(n); n *= np.sign(np.dot(th - h, n)) or 1
            for f_, c in (("index", 14), ("middle", 20), ("ring", 25), ("pinky", 27)):
                for i in (1, 2, 3): d = J0[f"{f_}_0{min(i + 1, 3)}_{sd}"] - J0[f"{f_}_0{max(1, min(i, 2))}_{sd}"]; T[f"{f_}_0{i}_{sd}"] = rot(np.cross(d, n), c * (.8 if i == 1 else 1.1))
        # ---- as tall as they are, soles at 0
        gy = V[:N, 1].min(); up = S["tall"] / np.ptp(V[:N, 1]); V = (V - [0, gy, 0]) * up; J0 = {b: (j - [0, gy, 0]) * up for b, j in J0.items()}; s.scale = up; A = lambda *n: sum(W[:, names.index(b)] for b in names if b.split("_")[0] in n); s.ARM, s.LEG, s.HEAD = A("upperarm", "lowerarm", "hand", *FINGERS), A("thigh", "calf", "foot", "ball"), A("head"); s.HAND = A("hand", *FINGERS)
        joint = lambda J, b, r: np.clip(1.5 - np.linalg.norm(V - J[b], axis=1) / r, 0, 1); calm = np.zeros(len(V))
        for sd in "lr":
            for b, r in ((f"upperarm_{sd}", .12), (f"lowerarm_{sd}", .075), (f"thigh_{sd}", .20), (f"calf_{sd}", .13)): calm = np.maximum(calm, joint(J0, b, r))
        calm *= (s.HAND < .3) * (s.HEAD < .3); arms = np.zeros(len(V)); [arms.__setitem__(slice(None), np.maximum(arms, joint(J0, f"upperarm_{sd}", .12))) for sd in "lr"]; arms *= (s.HAND < .3) * (s.HEAD < .3)
        s.raised, s.J0, s.W0, s.T, s.calm, s.arms = V, J0, W, T, calm, arms; s.up, M1 = s._first(1.); s._first_moves = M1; dy = s.low = s.up[:N, 1].min(); s.up = s.up - [0, dy, 0]; J = {b: (M1[b] @ np.r_[J0[b], 1])[:3] - [0, dy, 0] for b in names}; s.J = J
        # ---- sitting: the hips tipped back a little, the back bent softly, knees apart
        apart = S.get("apart", 9 if man else 3); R = {"pelvis": rot([1, 0, 0], -11), "spine_01": rot([1, 0, 0], 7), "spine_02": rot([1, 0, 0], 5), "spine_03": rot([1, 0, 0], 3), "neck_01": rot([1, 0, 0], -1), "head": rot([1, 0, 0], -3)}
        for sd, k in (("l", 1), ("r", -1)): R[f"thigh_{sd}"] = rot([0, 1, 0], k * apart) @ rot([1, 0, 0], -77); R[f"calf_{sd}"] = rot([1, 0, 0], 86); R[f"foot_{sd}"] = rot([1, 0, 0], 2); R[f"upperarm_{sd}"] = rot([0, 0, 1], k * 5) @ rot([1, 0, 0], -30); R[f"lowerarm_{sd}"] = rot([1, 0, 0], -44)
        s.R = R; q, M2 = s._then(1.); s._then_moves = M2; g = {b: M2[b][:3, :3] for b in names}; at = {b: (M2[b] @ np.r_[J[b], 1])[:3] for b in names}
        # (flat on the seat: what would sink into it spreads)
        under = (s.ARM < .3) & (np.arange(len(V)) < N) & (np.abs(q[:, 2] - at["pelvis"][2]) < .30); low = np.percentile(q[under][:, 1], 1.0); seat = low + (.022 + .012 * S["weight"]); shin = sum(W[:, names.index(b)] for b in names if b.split("_")[0] in ("calf", "foot", "ball")); t = (s.ARM < .3) & (shin < .5) & (s.HEAD < .1); sink = np.where(t, np.maximum(0, seat + .006 - q[:, 1]), 0); side = np.where(t, smooth(seat + .10, seat, q[:, 1]) * .012, 0); hx = np.where(q[:, 0] > 0, at["thigh_l"][0], at["thigh_r"][0]); q[:, 1] += np.where(sink > 0, sink - .004 * np.tanh(sink / .02), 0); q[:, 0] += np.sign(q[:, 0] - hx) * side * smooth(.02, .08, np.abs(q[:, 0] - hx)); s.sit, s.seat = q, seat; s.J = J
        # ---- the page's bones
        WB = np.zeros((len(V), len(BONES)))
        for i, b in enumerate(names): WB[:, owner(b)] += W[:, i]
        s.W = WB; HD, LD, JW = BONES.index("head"), BONES.index("lids"), BONES.index("jaw"); jaw = face_shape.jaw_part(); jaw = np.where(np.arange(len(V)) < N, jaw, 0) * WB[:, HD]; lid = np.zeros(len(V))
        for j in (22, 23, 24, 25, 26, 27, 0, 1, 2, 3, 4, 5, 6, 7):
            for k_, v in enumerate(face_shape.SPOKES[j]):
                w = [1, 1, .97, .90, .78, .62, .46, .32, .20, .12, .06, .03, 0][k_] * (.55 if j in (22, 7) else 1)
                for v_ in (int(v), int(face_shape.MIRROR[v])): lid[v_] = max(lid[v_], w)
        done = np.where(lid > 0)[0]; eyes = [V[group(f"helper-{x}-eye")].mean(0) for x in "lr"]; near = np.setdiff1d(np.where((np.linalg.norm(V[:N] - eyes[0], axis=1) < .030) | (np.linalg.norm(V[:N] - eyes[1], axis=1) < .030))[0], done); all_ = np.unique(np.concatenate([np.r_[x, face_shape.MIRROR[x]] for x in face_shape.SPOKES])).astype(int); d2 = ((V[near][:, None] - V[all_][None]) ** 2).sum(-1); w = 1 / (d2 + 1e-9) ** 2; lid[near] = (w * lid[all_][None]).sum(1) / w.sum(1) * np.exp(-d2.min(1) / 1.2e-5)
        ins = np.r_[face_shape.INSIDE, face_shape.MIRROR[face_shape.INSIDE]]; ey = np.where(V[ins, 0] > 0, eyes[0][1], eyes[1][1]); lid[ins] = smooth(-.001, .002, V[ins, 1] - ey); WB[:, LD] = lid * WB[:, HD]; WB[:, JW] = jaw * (1 - lid); WB[:, HD] -= WB[:, LD] + WB[:, JW]
        e = V[group("helper-l-eye")]; s.eye = (e.max(0) + e.min(0)) / 2; s.eye_r = np.ptp(e[:, 1]) / 2; move = lambda M, x: (M["head"] @ np.r_[x, 1])[:3]; s.eye = move(M1, s.eye) - [0, dy, 0]; ear = s.up[:N][touched("ears/l-ear-scale-incr", .03)[:N]]; tmj = np.array([0, ear[:, 1].mean() - .004, ear[:, 2].max() + .006]); J = dict(J, lids=np.array([0, s.eye[1], s.eye[2]]), jaw=tmj); s.J = J; g.update(lids=g["head"], jaw=g["head"])
        for b in ("lids", "jaw"): at[b] = move(M2, J[b])
        s.G, s.at = g, at; s.joints = np.array([J[b] for b in BONES]); s.turned = np.array([g[b] for b in BONES]); s.sat = np.array([at[b] for b in BONES]); s.k = S["tall"] / 1.66
        s.PEL, s.NECK, s.SH, s.KNEE, s.ANK = J0["pelvis"][1], J0["neck_01"], J0["upperarm_l"], J0["calf_l"][1], J0["foot_l"][1]
        s.tips = np.array([[(lambda q: q[np.argsort(-((q - J[f"{f}_02_{x}"]) ** 2).sum(1))[:6]].mean(0))(s.up[:N][WB[:N, BONES.index(f"{f}_02_{x}")] > .9]) for f in FINGERS] for x in "lr"]); s.palms = np.array([s.up[:N][WB[:N, [i for i, b in enumerate(BONES) if (b.split("_")[0] in ("hand", *FINGERS)) and b.endswith("_" + x)]].sum(1) > .9].mean(0) for x in "lr"])
    def rest(s, more):
        """What the face does at rest (after the clothes are on: they don't mind)."""
        d = expr(more, s.S["race"])[:len(s.up)] * s.scale; a = s._first_moves["head"][:3, :3]; b = s._then_moves["head"][:3, :3] @ a
        for v, m in ((s.raised, np.eye(3)), (s.up, a), (s.sit, b)): v += d @ m.T
    def wears(s, H):
        """A head after a portrait (folk_heads.py) in the place of their own, after the clothes are on: from the collar down everything stays as it was."""
        i = H["i"].astype(int); d = H["d"] / 1e5; W = s.W0[i] / np.maximum(s.W0[i].sum(1, keepdims=True), 1e-9); A = np.array([s._first_moves[b][:3, :3] for b in s.names]); B = np.array([s._then_moves[b][:3, :3] for b in s.names]) @ A
        s.raised[i] += d
        for v, M in ((s.up, A), (s.sit, B)): v[i] += np.einsum("nb,bij,nj->ni", W, M, d)  # (each point as its own bones turn it: standing and sitting the neck goes over into the chest at the same place)
        e = s.up[group("helper-l-eye")]; s.eye = (e.max(0) + e.min(0)) / 2; s.eye_r = np.ptp(e[:, 1]) / 2; ear = s.up[:N][touched("ears/l-ear-scale-incr", .03)[:N]]; J = s.J; J["lids"] = np.array([0, s.eye[1], s.eye[2]]); J["jaw"] = np.array([0, ear[:, 1].mean() - .004, ear[:, 2].max() + .006])
        for x in ("lids", "jaw"): s.at[x] = (s._then_moves["head"] @ np.r_[J[x], 1])[:3]
        s.joints = np.array([J[x] for x in BONES]); s.sat = np.array([s.at[x] for x in BONES]); s.head_ = H
    head_ = None
    def _first(s, t):
        """The arms come down, `t` of the way."""
        M = chain({b: some(r, t) for b, r in s.T.items()}, s.J0); return mush(s.raised, bend(s.raised, s.W0, s.names, M), s.arms), M
    def _then(s, t):
        """They sit down, `t` of the way."""
        M1 = s._first_moves; down = np.eye(4); down[1, 3] = -s.low; M2 = chain({b: some(r, t) for b, r in s.R.items()}, s.J); return mush(s.raised, bend(s.raised, s.W0, s.names, {b: M2[b] @ down @ M1[b] for b in s.names}), s.calm, 16), M2
    def steps(s):
        """The way from raised arms to hanging ones, for cloth to follow: (picture number, all points)."""
        return [(1, s.raised), (3, s.raised), (9, s._first(.5)[0] - [0, s.low * .5, 0]), (16, s.up)]
    @property
    def skin_frames(s):
        if not hasattr(s, "_fr"): s._fr = (frames(s.up), frames(s.sit))
        return s._fr
    def pose(s, how): return {"up": s.up, "sit": s.sit, "raised": s.raised}[how]
