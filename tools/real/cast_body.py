"""One person of the cast as a body: MakeHuman's free shapes (human.py) mixed after cast_people.py, arms hanging, fingers loose,
as tall as they are. cast.py packs it, cast_wear.py dresses it, cast_fit.py finds the shapes that make a face like its portrait."""
import sys, os, numpy as np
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
    if not S.get("kid"): det["hands/l-hand-fingers-diameter-incr"] = .40  # (the free body's fingers are thin)
    det.update(S.get("d", {})); return dict(sex=S["sex"], old=S["old"], muscle=S.get("muscle", .5), weight=S["weight"], height=S.get("height", 0), ideal=S.get("ideal", .6), race=RACE[S.get("race", "mx")], detail=det, kid=S.get("kid", 0), baby=S.get("baby", 0))
# (children keep the free body's own child's face: the measures are grown-ups')
HEADS_ = __file__.rsplit("/", 1)[0] + "/heads/"
def has_head(S): return not S.get("bare") and bool(S.get("head")) and os.path.exists(HEADS_ + S["head"] + ".npz")
# (whoever has a head after photo-like pictures, head_fit.py, starts from the free body's plain face)
def shaped(S):
    if S.get("bare") or has_head(S): return compose(spec_of({**S, "d": {k: v for k, v in S.get("d", {}).items() if k.split("/")[0] in ("arms", "torso", "stomach", "hip", "breast", "armslegs", "buttocks")}}))
    F = S.get("face", {}); return compose(spec_of(S)) if S.get("kid") else face_shape.shape(compose(spec_of(S)), S["sex"] == "male", F.get("more", {}), **F.get("own", {}))
def bones(P, J, up, man, thin):
    """What the free body leaves out under the skin: collarbones with the hollow above them, the little pit between them, the two cords of the neck. `thin`: 0 to 1."""
    ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); q = P[:N]; k = up; four = np.array([list(f) + [f[-1]] if len(f) == 3 else list(f) for f, g in zip(BASE_F, BASE_G) if g == "body"]); n = np.zeros_like(q); c = np.cross(q[four[:, 2]] - q[four[:, 0]], q[four[:, 3]] - q[four[:, 1]]); [np.add.at(n, four[:, j], c) for j in range(4)]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    x, y, z = np.abs(q[:, 0]) / k, (q[:, 1] - J["clavicle_l"][1]) / k, q[:, 2] / k; on = (z > J["neck_01"][2] / k - .004) & (y > -.03) & (y < .19) & (x < .18) & (np.abs(q[:, 0]) < abs(J["upperarm_l"][0]) + .02 * k); a = (.55 + .75 * thin) * (.8 if man else 1.); line = .033 + .016 * ss(.015, .08, x) - .008 * ss(.10, .165, x); d = y - line; along = ss(.006, .022, x) * ss(.165, .135, x)
    o = along * (.0030 * np.exp(-(d / .0066) ** 2) - .0036 * np.exp(-((d - .0170) / .0100) ** 2) * ss(.02, .05, x) * ss(.13, .09, x) - .0014 * np.exp(-((d + .0145) / .0090) ** 2)) - .0026 * np.exp(-(x / .0115) ** 2 - ((y - .041) / .0115) ** 2)
    t = np.clip((y - .040) / .110, 0, 1); zc = np.interp(y, [0, .073, .183], [J["neck_01"][2] / k - .004, J["neck_01"][2] / k, J["head"][2] / k]); az = np.degrees(np.arctan2(x, z - zc)); r = np.hypot(x, z - zc); s = np.radians(az - (13 + 88 * t ** .85)) * r; o += (.0021 * np.exp(-(s / .0072) ** 2) - .0009 * np.exp(-((s + .0135) / .0080) ** 2)) * ss(.0, .10, t) * ss(1.02, .72, t); return q + n * (o * a * 1.55 * k * on)[:, None]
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
    if S.get("smooth"):  # (under a close top: no tips that show through the cloth)
        t = np.linalg.norm(target("breast/nipple-size-incr"), axis=1)[:N]; w = np.zeros(len(P))
        for k in (1, -1): c = P[:N][(t > t.max() * .5) & (P[:N, 0] * k > 0)].mean(0); w = np.maximum(w, np.clip(1.6 - np.linalg.norm(P - c, axis=1) / .030, 0, 1))
        for _ in range(int(S["smooth"])): m = np.stack([np.bincount(a, P[b, c], len(P)) for c in range(3)], 1) / n[:, None]; P = P + (m - P) * (w * .5)[:, None] * on[:, None]
    P = P.copy(); P[:N] = bones(P, J, S["tall"] / 1.66, man, float(np.clip(1.35 - 1.5 * S["weight"], 0, 1)) if not S.get("kid") else 0)
    if has_head(S): q = np.load(HEADS_ + S["head"] + ".npz"); P = P.copy(); P[q["i"]] += q["m"] / 1e5
    return P, J, names, W, up, race
