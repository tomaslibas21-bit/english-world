"""One person of the cast as a body: MakeHuman's free shapes (human.py) mixed after cast_people.py, arms hanging, fingers loose,
as tall as they are. cast.py packs it, cast_wear.py dresses it, cast_fit.py finds the shapes that make a face like its portrait."""
import sys, numpy as np
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
import mocap
import face_shape
from cast_people import CAST, RACE
N = 13380; FINGERS = ["thumb", "index", "middle", "ring", "pinky"]
BONES = mocap.BONES + [f"{f}_0{i}_{s}" for s in "lr" for f in FINGERS for i in (1, 2)]
up_ = lambda b: (b.replace("_02_", "_01_") if "_02_" in b else "hand_" + b[-1]) if b not in mocap.PARENT else mocap.PARENT[b]
PAR = [BONES.index(up_(b)) if up_(b) else -1 for b in BONES]
def owner(b):
    while b not in BONES: b = RIG[b]["parent"] or "pelvis"
    return BONES.index(b)
# ---- a person: the body, arms hanging, fingers loose, as tall as they are
def spec_of(S):
    man = S["sex"] == "male"; det = {} if S.get("kid") else {"torso/measure-shoulder-dist-decr": .45, "arms/l-upperarm-shoulder-muscle-decr": .2} if man else {"breast/breast-volume-vert-up": .15, "hip/hip-scale-horiz-incr": .1}
    det.update(S.get("d", {})); return dict(sex=S["sex"], old=S["old"], muscle=S.get("muscle", .5), weight=S["weight"], height=S.get("height", 0), ideal=S.get("ideal", .6), race=RACE[S.get("race", "mx")], detail=det, kid=S.get("kid", 0), baby=S.get("baby", 0))
# (children keep the free body's own child's face: the measures are grown-ups')
def shaped(S): F = S.get("face", {}); return compose(spec_of(S)) if S.get("kid") else face_shape.shape(compose(spec_of(S)), S["sex"] == "male", F.get("more", {}), **F.get("own", {}))
def make(S, arms=1.0):
    """`arms`: 1 hanging, 0 as the free body holds them, up to the sides (for clothes to be put on)."""
    man = S["sex"] == "male"; race = RACE[S.get("race", "mx")]
    V0 = shaped(S) + expr({"mouth-corner-puller": .16, "eyebrows-left-extern-up": .1, "eyebrows-right-extern-up": .1, **S.get("rest", {})}, race); J0 = joints(V0); turns = {}
    for s, k in (("l", 1), ("r", -1)):
        turns[f"upperarm_{s}"] = rot([1, 0, 0], 2 * arms) @ rot([0, 0, 1], -k * (30 - 9 * S["weight"]) * arms); turns[f"lowerarm_{s}"] = rot([0, 0, 1], -k * 12 * arms) @ rot([1, 0, 0], 2 * arms); turns[f"hand_{s}"] = rot([0, 0, 1], -k * 4 * arms) @ rot([1, 0, 0], 10 * arms); turns[f"clavicle_{s}"] = rot([0, 0, 1], -k * 6 * arms)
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
    for _ in range(round((8 if man else 6) * arms)): m = np.stack([np.bincount(a, P[b, c], len(P)) for c in range(3)], 1) / n[:, None]; P = P + (m - P) * (w * .5)[:, None] * on[:, None]
    return P, J, names, W, up, race
