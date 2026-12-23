"""Recorded walks and runs for our people, from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu; free to
use, also inside products that are sold; BVH conversion by B. Hahne). One step cycle is cut out, made to loop and carried
over to our skeleton."""
import numpy as np, sys
MAP = {"pelvis": "Hips", "spine_01": "LowerBack", "spine_02": "Spine", "spine_03": "Spine1", "neck_01": "Neck1", "head": "Head"}
for s, S in (("l", "Left"), ("r", "Right")): MAP.update({f"clavicle_{s}": S + "Shoulder", f"upperarm_{s}": S + "Arm", f"lowerarm_{s}": S + "ForeArm", f"hand_{s}": S + "Hand", f"thigh_{s}": S + "UpLeg", f"calf_{s}": S + "Leg", f"foot_{s}": S + "Foot", f"ball_{s}": S + "ToeBase"})
NEXT = {f"{a}_{s}": f"{b}_{s}" for s in "lr" for a, b in (("upperarm", "lowerarm"), ("lowerarm", "hand"), ("thigh", "calf"), ("calf", "foot"), ("foot", "ball"))}
BONES = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head"] + [f"{b}_{s}" for s in "lr" for b in ("clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf", "foot", "ball")]
PARENT = {"pelvis": None, "spine_01": "pelvis", "spine_02": "spine_01", "spine_03": "spine_02", "neck_01": "spine_03", "head": "neck_01"}
for s in "lr": PARENT.update({f"clavicle_{s}": "spine_03", f"upperarm_{s}": f"clavicle_{s}", f"lowerarm_{s}": f"upperarm_{s}", f"hand_{s}": f"lowerarm_{s}", f"thigh_{s}": "pelvis", f"calf_{s}": f"thigh_{s}", f"foot_{s}": f"calf_{s}", f"ball_{s}": f"foot_{s}"})
def load(path):
    T = open(path).read().split(); i = 0; J, stack = [], []; name = None
    while T[i] != "MOTION":
        t = T[i]
        if t in ("ROOT", "JOINT"): J.append(dict(name=T[i + 1], parent=stack[-1] if stack else -1, ch=[])); stack.append(len(J) - 1); i += 2
        elif t == "End": stack.append(-9); i += 2
        elif t == "}": stack.pop(); i += 1
        elif t == "OFFSET": 
            if stack[-1] >= 0: J[stack[-1]]["off"] = np.array([float(x) for x in T[i + 1:i + 4]])
            i += 4
        elif t == "CHANNELS": n = int(T[i + 1]); J[stack[-1]]["ch"] = T[i + 2:i + 2 + n]; i += 2 + n
        else: i += 1
    n = int(T[i + 2]); ft = float(T[i + 5]); D = np.array(T[i + 6:], float).reshape(n, -1); return J, D, ft
def axis(a, r): c, s = np.cos(r), np.sin(r); o, z = np.ones_like(c), np.zeros_like(c); m = {"X": [[o, z, z], [z, c, -s], [z, s, c]], "Y": [[c, z, s], [z, o, z], [-s, z, c]], "Z": [[c, -s, z], [s, c, z], [z, z, o]]}[a]; return np.moveaxis(np.array(m), -1, 0)
def world(J, D):
    n = len(D); G, P = {}, {}; k = 0
    for j in J:
        R = np.tile(np.eye(3), (n, 1, 1)); t = np.tile(j["off"], (n, 1))
        for c in j["ch"]:
            if c.endswith("position"): t[:, "XYZ".index(c[0])] = D[:, k] + 0
            else: R = R @ axis(c[0], np.radians(D[:, k]))
            k += 1
        if j["parent"] < 0: G[j["name"]], P[j["name"]] = R, t
        else: p = J[j["parent"]]["name"]; G[j["name"]] = G[p] @ R; P[j["name"]] = P[p] + np.einsum("nij,nj->ni", G[p], t)
    return G, P
def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def quat(M):
    q = np.empty(M.shape[:-2] + (4,)); K = np.empty(M.shape[:-2] + (4, 4)); m = lambda i, j: M[..., i, j]
    K[..., 0, 0] = m(0, 0) - m(1, 1) - m(2, 2); K[..., 1, 1] = m(1, 1) - m(0, 0) - m(2, 2); K[..., 2, 2] = m(2, 2) - m(0, 0) - m(1, 1); K[..., 3, 3] = m(0, 0) + m(1, 1) + m(2, 2)
    for (i, j), v in {(0, 1): m(0, 1) + m(1, 0), (0, 2): m(0, 2) + m(2, 0), (1, 2): m(1, 2) + m(2, 1), (0, 3): m(2, 1) - m(1, 2), (1, 3): m(0, 2) - m(2, 0), (2, 3): m(1, 0) - m(0, 1)}.items(): K[..., i, j] = K[..., j, i] = v
    w, v = np.linalg.eigh(K / 3); q = v[..., :, -1]; return q * np.where(q[..., 3:] < 0, -1, 1)
def mat(q): x, y, z, w = np.moveaxis(q, -1, 0); return np.moveaxis(np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]), (0, 1), (-2, -1))
def cycle(P, ft):
    """Frames from one left heel strike to the next, the pair that matches best, in the steady middle of the recording."""
    h = P["Hips"]; d = h[-1] - h[2]; d[1] = 0; d /= np.linalg.norm(d); f = ((P["LeftFoot"] - h) @ d); g = np.convolve(f, np.ones(5) / 5, "same"); n = len(f); pk = [i for i in range(int(.12 * n) + 3, int(.93 * n) - 3) if g[i] == g[max(0, i - 25):i + 26].max()]; best = None
    for a, b in zip(pk[:-1], pk[1:]):
        if not 0.45 < (b - a) * ft < 1.7: continue
        e = sum(np.linalg.norm((P[k][a] - h[a]) - (P[k][b] - h[b])) for k in ("LeftFoot", "RightFoot", "LeftHand", "RightHand", "Head")) + abs(h[a, 1] - h[b, 1]) * 3 + abs(np.linalg.norm(h[b] - h[a]) - np.median([np.linalg.norm(h[y] - h[x]) for x, y in zip(pk[:-1], pk[1:])])) * .5
        if best is None or e < best[0]: best = (e, a, b)
    return best
def clip(path, J, frames, arms=1.0, span=None):
    """Returns local turns (frames x bones x 4), the hips' moves (frames x 3, m), seconds and metres of a cycle."""
    B, D, ft = load(path); G, Q = world(B, D); e, a, b = cycle({k: v[1:] for k, v in Q.items()}, ft) if span is None else (0, *span); a, b = a + 1, b + 1; h = Q["Hips"]; go = h[b] - h[a]; yaw = np.arctan2(go[0], go[2]); Y = axis("Y", np.array([-yaw]))[0]
    leg = lambda f: sum(np.linalg.norm(x) for x in (f("thigh_l") - f("calf_l"), f("calf_l") - f("foot_l"))); s = leg(lambda k: J[k]) / leg(lambda k: Q[MAP[k]][0]); W = {}
    turn = lambda k: between(J[NEXT[k]] - J[k], Q[MAP[NEXT[k]]][0] - Q[MAP[k]][0]) if k in NEXT else np.eye(3)
    for k in BONES: j = MAP[k]; A = turn(k.replace("hand", "lowerarm")); W[k] = Y @ G[j][a:b + 1] @ G[j][0].T @ A
    n = b - a; u = np.arange(n + 1) / n; L = np.stack([quat(W[k] if PARENT[k] is None else np.swapaxes(W[PARENT[k]], 1, 2) @ W[k]) for k in BONES], 1); m = (h[a:b + 1] - h[a]) @ Y.T; m = m - u[:, None] * m[-1]; m -= m.mean(0); m[:, 1] += h[a:b, 1].mean() - h[0, 1] ; m *= s
    # closing the loop: what the end differs from the start is taken out bit by bit
    for i in range(1, n + 1): L[i] *= np.sign((L[i] * L[i - 1]).sum(-1, keepdims=True))
    E = quat(np.swapaxes(mat(L[-1]), -1, -2) @ mat(L[0])); I = np.array([0, 0, 0, 1.0]); fix = I + u[:, None, None] * (E[None] - I); fix /= np.linalg.norm(fix, axis=-1, keepdims=True); L = quat(mat(L) @ mat(fix)); t = np.linspace(0, n, frames + 1)[:-1]; i0 = np.floor(t).astype(int); f = (t - i0)[:, None, None]
    for i in range(1, n + 1): L[i] *= np.sign((L[i] * L[i - 1]).sum(-1, keepdims=True))
    q = L[i0] * (1 - f) + L[np.minimum(i0 + 1, n)] * f; q /= np.linalg.norm(q, axis=-1, keepdims=True); return q, m[i0] * (1 - f[:, 0]) + m[np.minimum(i0 + 1, n)] * f[:, 0], n * ft, float(np.linalg.norm(go) * s), (a, b, e)
def forward(q, m, J):
    M = mat(q); W, X = {}, {}
    for i, k in enumerate(BONES): p = PARENT[k]; W[k] = M[:, i] if p is None else W[p] @ M[:, i]; X[k] = J[k] + m if p is None else X[p] + np.einsum("nij,j->ni", W[p], J[k] - J[p])
    return W, X
if __name__ == "__main__":
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    J = {k: np.array(v) for k, v in np.load(sys.argv[1], allow_pickle=True)["J"].item().items()}; fs = sys.argv[3:]; F, ax = plt.subplots(len(fs), 1, figsize=(20, 3.1 * len(fs)))
    for a, f in zip(np.atleast_1d(ax), fs):
        q, m, sec, met, info = clip(f, J, 16); W, X = forward(q, m, J); print(f.split("/")[-1], "s", round(sec, 2), "m", round(met, 2), "m/s", round(met / sec, 2), info, "low", round(min(X["ball_l"][:, 1].min(), X["ball_r"][:, 1].min()), 3))
        for i in range(16):
            for v, off in ((2, i * .95), (0, 16 * .95 + i * .62)):
                if v == 0 and i % 2: continue
                for k, p in PARENT.items():
                    if p: a.plot([X[p][i, v] + off, X[k][i, v] + off], [X[p][i, 1], X[k][i, 1]], c="#c33" if k.endswith("_l") else "#36c" if k.endswith("_r") else "#333", lw=2)
        a.set_aspect("equal"); a.set_title(f.split("/")[-1], fontsize=9); a.axis("off")
    plt.tight_layout(); plt.savefig(sys.argv[2], dpi=60)
