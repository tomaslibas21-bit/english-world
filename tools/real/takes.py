"""Single moments of the two main characters, cut from recorded people (CMU's database, see README.md): braking out of a run, turning right round, a leap.
python3 takes.py BVH_DIR ../../src/game/real/hero-takes.ts      (the takes as SSS_TT.bvh, https://github.com/una-dinosauria/cmu-mocap)
What comes out fits any body: turns of the bones in the world (the way at the beginning is ahead), lengths as a share of the leg of whoever was recorded. hero-take.ts plays it.
Every number is a short one, 30 pictures a second; per picture: the hips' place (3), 16 turns (x, y, z), each foot's ankle from its own hip joint (3) and its turn (3)."""
import sys, os, base64, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mocap
SRC = {"pel": "Hips", "s1": "LowerBack", "s2": "Spine", "s3": "Spine1", "neck": "Neck1", "head": "Head"}; TURNS = ["pel", "s1", "s2", "s3", "neck", "head"]
for d, S in (("l", "Left"), ("r", "Right")): SRC.update({f"cla_{d}": S + "Shoulder", f"up_{d}": S + "Arm", f"low_{d}": S + "ForeArm", f"hand_{d}": S + "Hand", f"thigh_{d}": S + "UpLeg"}); TURNS += [f"cla_{d}", f"up_{d}", f"low_{d}", f"hand_{d}", f"thigh_{d}"]
FPS = 30; T_ = lambda R: np.swapaxes(R, -1, -2); Yr = lambda a: mocap.axis("Y", np.atleast_1d(a))[0]
def hann(x, n):
    k = np.hanning(n + 2)[1:-1]; k /= k.sum(); p = np.pad(x, [(n // 2, n // 2)] + [(0, 0)] * (x.ndim - 1), mode="edge"); return np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 0, p)
class Take:
    """One recording: turns against the pose it was measured in, places in units of the straight leg, everything with the feet flat and the back upright as they stand (`stand`: seconds in `ref` when they do)."""
    def __init__(s, folder, take, ref, stand):
        s.G, s.P, s.ft = s.read(folder, take); g, p, ft = (s.G, s.P, s.ft) if ref == take else s.read(folder, ref); a, b = int(stand[0] / ft), int(stand[1] / ft); m = slice(a, b); s.C = {}
        yaw = lambda R: np.arctan2(R[0, 2], R[2, 2]); mean = lambda k: mocap._mean(g[k][m]); chest = Yr(yaw(mean("s3")))
        for k in TURNS:
            if k[:2] in ("pe", "s1", "s2", "s3", "ne", "he"): R = mean(k); s.C[k] = R.T @ Yr(yaw(R))
            elif k[:3] == "cla": s.C[k] = mean(k).T @ chest
            else: s.C[k] = np.eye(3)
        s.up = 0; H = []; s.floor = []
        for d, S in (("l", "Left"), ("r", "Right")):
            R = mean("foot_" + d); f = (p[S + "ToeBase"][m] - p[S + "Foot"][m]).mean(0); s.C["foot_" + d] = R.T @ Yr(np.arctan2(f[0], f[2])); H.append((p[S + "UpLeg"][m, 1] - p[S + "Foot"][m, 1]).mean()); s.floor.append(p[S + "Foot"][m, 1].mean())
        s.H = float(np.mean(H)); s.floor = float(np.mean(s.floor)); s.name = take
    @staticmethod
    def read(folder, take):
        J, D, ft = mocap.load(f"{folder}/{take}.bvh"); G, P = mocap.world(J, D); g = {k: hann(mocap.quat(G[j][1:] @ G[j][0].T), 5) for k, j in {**SRC, "foot_l": "LeftFoot", "foot_r": "RightFoot"}.items()}; return {k: mocap.mat(q / np.linalg.norm(q, axis=1, keepdims=True)) for k, q in g.items()}, {k: hann(v[1:], 5) for k, v in P.items()}, ft
    def cut(s, a, b, way=None, face=0, end=None):
        """from second a to b. `way`: seconds in which the way ahead is measured; `face`: degrees taken off the way they face by the end"""
        t = np.arange(int(round((b - a) * FPS)) + 1) / FPS + a; x = t / s.ft; i = np.minimum(x.astype(int), len(s.P["Hips"]) - 2); f = (x - i)[:, None]; at = lambda v: v[i] * (1 - f) + v[i + 1] * f; h = s.P["Hips"]; w0, w1 = [int(q / s.ft) for q in (way or (a, a + .1))]; d = h[w1] - h[w0]; w = np.arctan2(d[0], d[2]); Y = Yr(-w)[None] if Yr(-w).ndim == 2 else Yr(-w)
        u = np.clip((t - t[0]) / (t[-1] - t[0]), 0, 1); e = u * u * (3 - 2 * u); Yt = np.stack([Yr(-w - np.radians(face) * q) for q in e]); hip = (at(h) - at(h)[0]) @ Y[0].T / s.H; J = {q: at(s.P[S + "UpLeg"]) for q, S in (("l", "Left"), ("r", "Right"))}; hip[:, 1] = ((J["l"] + J["r"])[:, 1] / 2 - s.floor) / s.H; o = [hip]
        turn = lambda k: np.einsum("nij,njk->nik", Yt, np.array([_near(s.G[k], q) for q in x])) @ s.C[k]
        for k in TURNS: o.append(mocap.quat(turn(k)))
        for q, S in (("l", "Left"), ("r", "Right")): r = np.einsum("nij,nj->ni", Yt, at(s.P[S + "Foot"]) - J[q]) / s.H; r[:, 1] = (at(s.P[S + "Foot"])[:, 1] - s.floor) / s.H; o += [r, mocap.quat(turn("foot_" + q))]
        return t, np.concatenate([v[:, :3] for v in o], 1)
def _near(G, x):
    i = min(int(x), len(G) - 2); f = x - i; a, b = mocap.quat(G[i][None])[0], mocap.quat(G[i + 1][None])[0]; b = b if a @ b >= 0 else -b; q = a * (1 - f) + b * f; return mocap.mat((q / np.linalg.norm(q))[None])[0]
# name: take, from, to (s), when they stand (take, from, to), when each foot is on the ground (s), what `cut` takes besides
PIECES = {
    # braking: the left foot well ahead, the right one a longer step further, the left one beside it
    "stopA": ("127_17", .23, 1.17, ("127_17", 1.10, 1.20), dict(l=[(.352, .600), (.858, 9)], r=[(0, .262), (.583, 9)]), dict(way=(.25, .55), face=5)),
    # out of a faster run: right, left, and the right one down beside it at once
    "stopB": ("143_02", .36, 1.02, ("143_42", 4.10, 4.40), dict(l=[(.383, .452), (.717, 9)], r=[(.558, .625), (.750, 9)]), dict(way=(.36, .60), face=4)),
    # out of a jog: left, right, the left one beside it
    "stopC": ("143_42", 3.33, 4.02, ("143_42", 4.10, 4.40), dict(l=[(3.522, 3.580), (3.785, 9)], r=[(3.352, 3.420), (3.655, 9)]), dict(way=(3.33, 3.55), face=-20)),
    # one long step onto the heel, the other foot beside it
    "stopD": ("16_08", .50, 1.36, ("16_08", 1.35, 1.60), dict(l=[(.592, .885), (1.225, 9)], r=[(.888, 9)]), dict(way=(.50, .80), face=1)),
    # turning right round to the left out of a run, the only one of its kind in the database: right foot, left, right to brake, both turn, a small step of the left one, off it the new way
    "round": ("143_42", 1.90, 3.04, ("143_42", 4.10, 4.40), dict(l=[(1.918, 1.975), (2.170, 2.500), (2.655, 2.845)], r=[(2.085, 2.145), (2.262, 2.655), (2.932, 3.035)]), dict(way=(1.80, 2.10), face=0)),
    # a leap out of a run: off the right foot, the left knee high, both legs folded, both reach for the ground, knees and hips give
    "leap": ("127_26", .50, 1.64, ("127_17", 1.10, 1.20), dict(l=[(1.150, 1.580)], r=[(.500, .545), (1.158, 1.275)]), dict(way=(.36, .52), face=0)),
}
if __name__ == "__main__":
    folder, out = sys.argv[1:3]; only = sys.argv[3].split(",") if len(sys.argv) > 3 else None; J = mocap.load(f"{folder}/143_42.bvh"); _, P0 = mocap.world(J[0], J[1][:1]); rest = {}
    for d, S in (("l", "Left"), ("r", "Right")):
        for k, a, b in (("up", "Arm", "ForeArm"), ("low", "ForeArm", "Hand"), ("thigh", "UpLeg", "Leg")): v = P0[S + b][0] - P0[S + a][0]; rest[f"{k}_{d}"] = [round(float(x), 4) for x in v / np.linalg.norm(v)]
    L = []; total = 0
    for name, (take, a, b, (ref, c, d), on, more) in PIECES.items():
        if only and name not in only: continue
        T = Take(folder, take, ref, (c, d)); t, X = T.cut(a, b, **more); n = len(t); q = np.clip(np.round(X * 1e4 * np.where(np.arange(X.shape[1]) < 0, 1, 1)), -32767, 32767).astype("<i2"); D = np.diff(np.concatenate([np.zeros((1, q.shape[1]), "<i2"), q]), axis=0).astype("<i2").T.tobytes(); raw = base64.b64encode(D).decode(); total += len(raw); fr = lambda v: round((min(v, b) - a) * FPS, 2) if v < 9 else 99
        L.append(f'  {name}: {{ from: "{take}", n: {n}, on: [{", ".join("[" + ", ".join(f"[{fr(p)}, {fr(e)}]" for p, e in on[s]) + "]" for s in "lr")}], data: "{raw}" }},'); print(name, take, n, "pictures", len(raw), "bytes; leg", round(T.H, 3), "hips", " ".join(f"{(v - 1) * 100:.0f}" for v in X[:, 1]), "way", round(float(X[-1, 2] - X[0, 2]), 2))
    open(out, "w").write("// Made by tools/real/takes.py from recordings of real people (CMU Graphics Lab Motion Capture Database, free to use; `from`: subject and take). Not written by hand.\n// 30 pictures a second; `on`: from which picture to which each foot is on the ground (left, right).\nexport interface Packed { from: string; n: number; on: [number, number][][]; data: string }\n/** which way the bones of whoever was recorded point in the pose they were measured in */\nexport const REST: Record<string, [number, number, number]> = " + repr(rest).replace("'", '"') + ";\nexport const TAKES: Record<string, Packed> = {\n" + "\n".join(L) + "\n};\n"); print(total, "bytes in all")
