"""The gym's jumping jacks and squats, cut from recorded people (CMU's database, see README.md): python3 takes_gym.py BVH_DIR ../../src/game/real/games/gym-takes.ts
What comes out fits any body: lengths as a share of the leg of whoever was recorded, turns in radians against how they stand. exercises.ts plays it. Every number is a short one, 30 pictures a second."""
import sys, os, base64, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mocap
from takes import hann
U = 0.056444; FPS = 30; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def curves(folder, take, stand, way):
    """Everything over time, in the room of whoever does it (to their left, up, ahead); `stand`: when they stand still, `way`: when their hips look ahead (s)."""
    J, D, ft = mocap.load(f"{folder}/{take}.bvh"); G, P = mocap.world(J, D); G = {k: v[1:] for k, v in G.items()}; P = {k: hann(v[1:] * U, 5) for k, v in P.items()}; cut = lambda q: slice(int(q[0] / ft), int(q[1] / ft) + 1); S, W = cut(stand), cut(way)
    a = (P["LeftUpLeg"] - P["RightUpLeg"])[W].mean(0); f = np.arctan2(-a[2], a[0]); B = np.array([[np.cos(f), 0, -np.sin(f)], [0, 1, 0], [np.sin(f), 0, np.cos(f)]]); L = lambda v: v @ B.T; mid = lambda a, b: L((P[a] + P[b]) / 2)
    leg = np.linalg.norm(P["LeftUpLeg"][0] - P["LeftLeg"][0]) + np.linalg.norm(P["LeftLeg"][0] - P["LeftFoot"][0]); hip, feet = mid("LeftUpLeg", "RightUpLeg"), mid("LeftFoot", "RightFoot"); of = lambda v: (v - v[S].mean()) / leg; C = {"hy": of(hip[:, 1]), "hz": of(hip[:, 2] - feet[:, 2])}
    def pitch(k): v = (B @ G[k] @ G[k][S].mean(0).T @ B.T) @ np.array([0, 1, 0]); return np.arctan2(v[:, 2], v[:, 1])
    C["pel"], ch, hd = pitch("Hips"), pitch("Spine1"), pitch("Head"); C["back"] = ch - C["pel"]; C["head"] = hd - ch
    for q, s, sd in (("l", "Left", 1), ("r", "Right", -1)):
        an, to = L(P[s + "Foot"]), L(P[s + "ToeBase"]); C["x" + q] = (an[:, 0] - hip[:, 0]) * sd / leg; C["y" + q] = of(to[:, 1]); C["p" + q] = np.arcsin(np.clip((of(an[:, 1]) - of(to[:, 1])) * leg / np.linalg.norm(an - to, axis=1), -1, 1))
        sh, el, wr = (L(P[s + k]) * [sd, 1, 1] for k in ("Arm", "ForeArm", "Hand")); d = wr - sh; r = np.linalg.norm(d, axis=1); d /= r[:, None]; C["th" + q] = np.arccos(np.clip(-d[:, 1], -1, 1)); C["ph" + q] = np.arctan2(d[:, 2], d[:, 0]); C["r" + q] = r / (np.linalg.norm(el[0] - sh[0]) + np.linalg.norm(wr[0] - el[0])); C["e" + q] = el - sh
    n = len(hip); return lambda t: (lambda x: (lambda i, f: {k: v[i] * (1 - f if v.ndim < 2 else (1 - f)[:, None]) + v[i + 1] * (f if v.ndim < 2 else f[:, None]) for k, v in C.items()})(np.minimum(x.astype(int), n - 2), x - np.minimum(x.astype(int), n - 2)))(np.asarray(t) / ft)
def jacks(folder):
    """14_14, a set of three: out of standing into the first (0.25 to 1.107 s: deepest with the feet apart), and one whole one from feet together to feet together (1.607 to 2.671 s), which can follow itself."""
    f = curves(folder, "14_14", (0, .2), (0, 2.6)); T = lambda a, n: a + np.arange(n) / FPS; A, B, C = f(T(.25, 26)), f(T(2.1433, 17)), f(T(1.61, 17)); O = {}
    for k in A:
        # (the way back takes over from the first landing, the next one from the way back, with nothing left of the difference after a sixth of a second)
        u = np.arange(17) / 30; w = 1 - ss(0, .17, u); w = w if A[k].ndim < 2 else w[:, None]; b = B[k] + (A[k][-1] - B[k][0]) * w; c = C[k] + (b[-1] - C[k][0]) * w; e = ss(.36, .54, u); e = e if A[k].ndim < 2 else e[:, None]; c = c + (b[0] - c[-1]) * e; O[k] = np.concatenate([A[k], b[1:], c[1:]])
    n = len(O["hy"]); R = [O["hy"], O["hz"], O["pel"], O["back"], O["head"]]; t = np.arange(n)
    for q in "lr":
        x, y, p = O["x" + q], O["y" + q], O["p" + q]; shut, wide = x[41:43].mean(), x[24:27].mean(); y = np.maximum(0, y - .0125) * 1.12; x = (x - shut) / (wide - shut)
        # (a foot stands where it came down until it leaves the mat again: the recorded ankles sway over it)
        on = y <= 0; at = np.where(t < 13, .2, np.where(t < 32, 1., np.where(t < 47, 0., 1.))); X = np.where(on, at, x); i = 0
        while i < n:
            if on[i]: i += 1; continue
            a, b = i - 1, i
            while not on[b]: b += 1
            j = np.arange(a + 1, b); X[a + 1:b] = at[a] + (at[b] - at[a]) * (np.interp(a + np.clip((j - a - .7) / (b - a - 1.5), 0, 1) * (b - a), t, x) - x[a]) / (x[b] - x[a]); i = b
        R += [X, y, np.maximum(0, p - .10) * 1.35]
        th, ph, r, e = O["th" + q], O["ph" + q], O["r" + q], O["e" + q]; d = lambda th: np.stack([np.sin(th) * np.cos(ph), -np.cos(th), np.sin(th) * np.sin(ph)], 1); lo = .13; top = th[24:27].max(); up = lo + (th - lo) * (3.34 - lo) / (top - lo)
        # (nobody in the database claps over the head: the arms go on beyond where they stopped, straighter, on the same way and at the same moments; the elbow goes round with them)
        a, b = d(th), d(up); ax = np.stack([-np.sin(ph), 0 * ph, np.cos(ph)], 1); g = up - th; rot = lambda v: v * np.cos(g)[:, None] + np.cross(ax, v) * np.sin(g)[:, None] + ax * (ax * v).sum(1)[:, None] * (1 - np.cos(g))[:, None]; assert np.abs(rot(a) - b).max() < 1e-6, np.abs(rot(a) - b).max(); e = rot(e); e -= b * (e * b).sum(1)[:, None]; e /= np.linalg.norm(e, axis=1)[:, None]
        R += [up, ph, 1 - (1 - r) * (1 - .62 * ss(1.2, 2.6, up)), e[:, 0], e[:, 1], e[:, 2]]
    return np.stack(R, 1)
def squats(folder):
    """86_08, the first of three: the hips go back before they go down, and come ahead last. As a share of the way (1: deepest), the turns as they are."""
    f = curves(folder, "86_08", (11.3, 11.45), (9.6, 11.4)); o = f(9.88 + np.arange(44) / FPS); w = ss(0, .2, np.arange(44) / FPS) * (1 - ss(1.30, 1.433, np.arange(44) / FPS)); own = lambda v: (v - np.interp(np.arange(44), [0, 43], [v[0], v[-1]])); y, z = own(o["hy"]), own(o["hz"]); return np.stack([y / y.min(), z / z.min(), own(o["pel"]), own(o["back"]), own(o["head"])], 1)
if __name__ == "__main__":
    folder, out = sys.argv[1:3]; L = []
    for name, take, X, note in (("JACK", "14_14", jacks(folder), "out of standing into the first landing (0 to 25), feet together again (41), out again (57, as 25)"), ("SQUAT", "86_08", squats(folder), "down and up")):
        q = np.clip(np.round(X * 1e4), -32767, 32767).astype("<i2"); raw = base64.b64encode(q.tobytes()).decode(); L.append(f'/** {take}: {note} */\nexport const {name} = {{ n: {len(q)}, of: {q.shape[1]}, data: "{raw}" }};'); print(name, take, q.shape, len(raw), "bytes")
        if len(sys.argv) > 3: np.set_printoptions(linewidth=260, precision=3, suppress=True); print(X)
    open(out, "w").write("// Made by tools/real/takes_gym.py from recordings of real people (CMU Graphics Lab Motion Capture Database, free to use). Not written by hand.\n// 30 pictures a second, short numbers, ten thousandths.\n" + "\n".join(L) + "\n")
