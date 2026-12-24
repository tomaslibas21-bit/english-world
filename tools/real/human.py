"""A person's body from MakeHuman's base mesh and shape targets (CC0: github.com/makehumancommunity/mpfb2, src/mpfb/data)."""
import numpy as np, gzip, json, os
D = os.environ.get("MPFB_DATA", "/home/claude/src3d/mpfb2/src/mpfb/data/")
def load_obj(path):
    V, VT, F, FT, G, g = [], [], [], [], [], None
    for l in open(path):
        if l.startswith("v "): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith("vt "): VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith("g "): g = l.split()[1]
        elif l.startswith("f "):
            p = [q.split("/") for q in l.split()[1:]]; F.append([int(q[0]) - 1 for q in p]); FT.append([int(q[1]) - 1 for q in p]); G.append(g)
    return np.array(V), np.array(VT), F, FT, G
BASE_V, BASE_VT, BASE_F, BASE_FT, BASE_G = load_obj(D + "3dobjs/base.obj")
GROUPS = json.load(open(D + "mesh_metadata/basemesh_vertex_groups.json")); _c = {}
def target(name):
    if name not in _c:
        d = np.zeros_like(BASE_V)
        with gzip.open(D + "targets/" + name + ".target.gz", "rt") as f:
            for l in f:
                if l.strip() and l[0] != "#": a = l.split(); d[int(a[0])] = [float(x) for x in a[1:4]]
        _c[name] = d
    return _c[name]
def pair(k): return [k] if "/l-" not in k else [k, k.replace("/l-", "/r-")]
two = lambda v: (max(0, 1 - 2 * v), 1 - abs(2 * v - 1), max(0, 2 * v - 1))
def compose(spec):
    """`spec`: old (or kid, baby), muscle, weight, height (0 to 1; height -1 to 1), race (shares), detail (target: amount), sex, ideal (0 to 1)."""
    V = BASE_V.copy(); sex = spec.get("sex", "male"); m = dict(zip(("minmuscle", "averagemuscle", "maxmuscle"), two(spec["muscle"]))); w = dict(zip(("minweight", "averageweight", "maxweight"), two(spec["weight"])))
    kid, baby = spec.get("kid", 0), spec.get("baby", 0)  # (children: 1 is about eleven; `baby`: how much of a small child is in it)
    for a, aw in (("young", (1 - spec["old"]) * (1 - kid)), ("old", spec["old"] * (1 - kid)), ("child", kid * (1 - baby)), ("baby", kid * baby)):
        if aw <= 0: continue
        for r, rw in spec["race"].items(): V += target(f"macrodetails/{r}-{sex}-{a}") * aw * rw
        for mk, mw in m.items():
            for wk, ww in w.items():
                f = aw * mw * ww
                if f < 1e-4: continue
                V += target(f"macrodetails/universal-{sex}-{a}-{mk}-{wk}") * f; h = f"macrodetails/height/{sex}-{a}-{mk}-{wk}-{'min' if spec['height'] < 0 else 'max'}height"
                pr = f"macrodetails/proportions/{sex}-{a}-{mk}-{wk}-idealproportions"
                if spec.get("ideal") and os.path.exists(D + "targets/" + pr + ".target.gz"): V += target(pr) * f * spec["ideal"]
                if spec["height"] and os.path.exists(D + "targets/" + h + ".target.gz"): V += target(h) * f * abs(spec["height"])
    for k, v in spec["detail"].items():
        for n in pair(k): V += target(n) * v
    return V
def expr(names, race): return sum(target(f"expression/units/{r}/{n}") * rw * k for n, k in names.items() for r, rw in race.items())
def cube(V, name): a, b = GROUPS[name][0]; return V[a:b + 1].mean(0)
def group(name): return np.concatenate([np.arange(a, b + 1) for a, b in GROUPS[name]])
def touched(name, eps=0.02): return np.linalg.norm(sum(target(n) for n in pair(name)), axis=1) > eps
# ---- the skeleton: name -> parent, and the joint each bone turns about
RIG = json.load(open(D + "rigs/standard/rig.game_engine.json")); WTS = json.load(open(D + "rigs/standard/weights.game_engine.json"))["weights"]
def joints(V): return {b: (cube(V, r["head"]["cube_name"]) if "cube_name" in r["head"] else np.array(r["head"]["default_position"])) for b, r in RIG.items()}
def weights():
    names = list(RIG); W = np.zeros((len(BASE_V), len(names)))
    for b, l in WTS.items():
        if b in RIG:
            for i, w in l: W[int(i), names.index(b)] = w
    s = W.sum(1, keepdims=True); return names, np.where(s > 0, W / np.maximum(s, 1e-9), 0)
def rot(axis, deg):
    a = np.array(axis, float); a /= np.linalg.norm(a); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def pose(V, turns):
    """`turns`: bone -> rotation matrix (in the model's axes). Returns the posed vertices and joints."""
    J = joints(V); names, W = weights(); M = {}
    def solve(b):
        if b in M: return M[b]
        p = RIG[b]["parent"]; A = np.eye(4); A[:3, :3] = turns.get(b, np.eye(3)); T = np.eye(4); T[:3, 3] = J[b]; U = np.eye(4); U[:3, 3] = -J[b]; L = T @ A @ U; M[b] = (solve(p) if p else np.eye(4)) @ L; return M[b]
    for b in names: solve(b)
    H = np.concatenate([V, np.ones((len(V), 1))], 1); out = np.zeros_like(V)
    for i, b in enumerate(names): out += W[:, i:i + 1] * (H @ M[b].T)[:, :3]
    none = W.sum(1) == 0; out[none] = V[none]
    return out, {b: (M[b] @ np.append(J[b], 1))[:3] for b in names}, names, W
