"""The clothes of the cast, as the main characters' are made (hero_wear.py): cut from panels round the raised arms, sewn, and draped
over each one's own body by Blender's cloth simulation while the arms come down; what is made up (collars, cuffs, straps, bands) is
laid on afterwards. What somebody wears is a short list (WEAR in cast_people.py); every kind of garment is one function here.
python3 cast_wear.py OUT_DIR WORK_DIR ID ...    writes OUT/<id>-wear.bin (hero-pack.ts reads it) and WORK/<id>-wear.npz (for cast_hair.py); first
cast_pose.mjs, which writes how they stand in the game into WORK. LOOK=file.jpg: a quick picture as well"""
import bpy, bmesh, sys, os, math, time, json, gzip, numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from cast_body import *
from scipy.spatial import cKDTree
zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); yup = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1); smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); Y = lambda v: v[:, 1]
import re as _re
WORK = os.environ.get("CAST_WORK", "/home/claude/work/cast")
_src = open(__file__.rsplit("/", 1)[0] + "/hero_wear.py").read(); _a, _b = _src.index("quads = lambda fs"), _src.index("# ---- cutting out"); exec(_src[_a:_b])  # (rounding, exactly as the page does it)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mesh(name, v, f): me = bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v], [], [list(dict.fromkeys(int(i) for i in q)) for q in f]); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def evaluated(o): d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", v); f = [list(p.vertices) for p in me.polygons]; e.to_mesh_clear(); return v.reshape(-1, 3), f
def normal(v, f): t = mesh("n", v, f); n = np.empty(len(v) * 3); t.data.vertices.foreach_get("normal", n); bpy.data.objects.remove(t); return n.reshape(-1, 3)
TIGHTS = [f for f, g in zip(BASE_F, BASE_G) if g == "helper-tights"]; BODY = [f for f, g in zip(BASE_F, BASE_G) if g == "body"]; TG = group("helper-tights")
def tree(c): return BVHTree.FromPolygons([tuple(x) for x in c["v"]], [list(dict.fromkeys(f)) for f in np.asarray(c["f1"]).tolist()])
def lay_on(T, x, off): c, n, _, _ = T.find_nearest(tuple(x)); c, n = np.array(c), np.array(n); return x + n * (off - (x - c) @ n), n
def edges_of(f): f = np.asarray(f); a = np.concatenate([f[:, 0], f[:, 1], f[:, 2], f[:, 3]]); b = np.concatenate([f[:, 1], f[:, 2], f[:, 3], f[:, 0]]); ok = a != b; return np.unique(np.sort(np.c_[a[ok], b[ok]], 1), axis=0, return_counts=True)
def calm(v, f, n, k=.35, hold=None):
    """Takes the fine tremble out of draped cloth, its edges along themselves."""
    E, c = edges_of(f); rim = np.zeros(len(v), bool); rim[E[c == 1].ravel()] = True; x, y = E[:, 0], E[:, 1]; X, Y_ = np.concatenate([x, y]), np.concatenate([y, x]); C2 = np.concatenate([c, c]); use = ~rim[X] | (C2 == 1); X, Y_ = X[use], Y_[use]; d = np.bincount(X, minlength=len(v)).astype(float); d[d == 0] = 1
    for i in range(n * 2): m = np.stack([np.bincount(X, v[Y_, j], len(v)) for j in range(3)], 1) / d[:, None]; g = k if i % 2 == 0 else -k * 1.04; v = v + (m - v) * g * (1 if hold is None else (1 - hold))[:, None] if hold is not None else v + (m - v) * g
    return v
def trim(v, f, n):
    """Open edges run on smoothly; what lies next to them goes along."""
    E, c = edges_of(f); R = E[c == 1]; x, y = np.concatenate([R[:, 0], R[:, 1]]), np.concatenate([R[:, 1], R[:, 0]]); d = np.bincount(x, minlength=len(v)); on = d == 2; w = v.copy()
    for i in range(n * 2): m = np.stack([np.bincount(x, w[y, j], len(v)) for j in range(3)], 1) / np.maximum(d, 1)[:, None]; w = np.where(on[:, None], w + (m - w) * (.5 if i % 2 == 0 else -.52), w)
    mv = w - v; X, Y_ = np.concatenate([E[:, 0], E[:, 1]]), np.concatenate([E[:, 1], E[:, 0]]); dd = np.maximum(np.bincount(X, minlength=len(v)), 1)
    for _ in range(3): q = np.stack([np.bincount(X, mv[Y_, j], len(v)) for j in range(3)], 1) / dd[:, None]; mv = np.where(d[:, None] > 0, mv, q * .8)
    return v + mv
class Lay:
    """A few sheets as one piece."""
    def __init__(o): o.v, o.uv, o.p = [], [], []
    def sheet(o, at, nu, nv, smooth_=2, closed=False):
        b = len(o.v); g = np.array([[at(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)], float)
        for _ in range(smooth_):
            h = g.copy(); h[1:-1, 1:-1] = (g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:] + 2 * g[1:-1, 1:-1]) / 6; h[0, 1:-1] = (g[0, :-2] + 2 * g[0, 1:-1] + g[0, 2:]) / 4; h[-1, 1:-1] = (g[-1, :-2] + 2 * g[-1, 1:-1] + g[-1, 2:]) / 4
            if closed: m = (g[:, -2] + g[:, 1] + 2 * g[:, 0]) / 4; h[:, 0] = h[:, -1] = m
            g = h
        ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g[nv // 2], axis=0), axis=1))]); wd = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g[:, nu // 2], axis=0), axis=1))]); n = nu + (0 if closed else 1); o.v.extend(g[:, :n].reshape(-1, 3)); o.uv.append(np.array([[ln[i] - ln[-1] / 2, -wd[j]] for j in range(nv + 1) for i in range(nu + 1)])); o.p.append((nu, nv, closed, b))
    def done(o):
        fs, ft, piece, base = [], [], [], 0
        for k, (nu, nv, cl, b) in enumerate(o.p):
            n = nu + (0 if cl else 1)
            for j in range(nv):
                for i in range(nu): i2 = (i + 1) % n if cl else i + 1; fs.append([b + j * n + i, b + j * n + i2, b + (j + 1) * n + i2, b + (j + 1) * n + i]); m = nu + 1; ft.append([base + j * m + i, base + j * m + i + 1, base + (j + 1) * m + i + 1, base + (j + 1) * m + i])
            piece += [k] * ((nu + 1) * (nv + 1)); base += (nu + 1) * (nv + 1)
        v, fs, ft = np.array(o.v), np.array(fs), np.array(ft); uv = np.concatenate(o.uv); own = np.zeros(len(uv), int); own[ft.ravel()] = fs.ravel(); f1, (r,) = refine(fs, [v]); return dict(v=r, f=fs, f1=f1, L=np.zeros((len(r), 3)), n=len(v), uv=uv, ft=ft, piece=np.array(piece), own=own)

def rigs(A, B, W, names):
    """How each bone has moved between two states of the body: (turn, shift) by bone."""
    r = {}
    for i, b in enumerate(names):
        m = W[:, i] > .72
        if m.sum() < 8: m = W[:, i] > .35
        if m.sum() < 8: continue
        a, c = A[m], B[m]; ma, mc = a.mean(0), c.mean(0); U, _, Vt = np.linalg.svd((a - ma).T @ (c - mc)); d = np.sign(np.linalg.det(Vt.T @ U.T)); R = Vt.T @ np.diag([1, 1, d]) @ U.T; r[i] = (R, mc - R @ ma)
    return r
def carried(v, w, M):
    """Points moved by the bones they hang on (`M`: 3 x 4 for each bone)."""
    X = np.einsum("nb,bij->nij", w, M); return np.einsum("nij,nj->ni", X[:, :, :3], v) + X[:, :, 3], X
class Dresser:
    """Somebody to be dressed: their body with arms down, half way and raised, and as they stand in the game, and where things are on it."""
    def __init__(s, who_, pose=None):
        S = CAST[who_]; s.who, s.S, s.man, s.k = who_, S, S["sex"] == "male", S["tall"] / 1.66; s.P, s.J, s.names, s.W, _, _ = make(S); s.P0, s.J0 = make(S, 0.)[:2]; s.PH = make(S, .5)[0]; A = lambda *n: sum(s.W[:, s.names.index(b)] for b in s.names if b.split("_")[0] in n); s.ARM, s.LEG, s.HEAD = A("upperarm", "lowerarm", "hand", "index", "middle", "ring", "pinky", "thumb"), A("thigh", "calf", "foot", "ball"), A("head"); J0 = s.J0; s.PEL, s.NECK, s.SH, s.KNEE = J0["pelvis"][1], J0["neck_01"], J0["upperarm_l"], J0["calf_l"][1]
        # their bones as the page has them; how each stands in the game (cast_pose.mjs)
        nb = len(BONES); s.WB = np.zeros((len(s.P), nb))
        for i, b in enumerate(s.names): s.WB[:, owner(b)] += s.W[:, i]
        JB = np.array([s.J[b] for b in BONES]); eye = np.tile(np.eye(3, 4), (nb, 1, 1)); mat = lambda r: np.array([np.c_[r[i][0], r[i][1]] if i in r else np.eye(3, 4) for i in range(nb)])
        def back(M): return np.array([np.c_[np.linalg.inv(m[:, :3]), -np.linalg.inv(m[:, :3]) @ m[:, 3]] for m in M])
        def then(B, A): return np.array([np.c_[b[:, :3] @ a[:, :3], b[:, :3] @ a[:, 3] + b[:, 3]] for a, b in zip(A, B)])
        up = mat(rigs(s.P, s.P0, s.WB, BONES)); half = mat(rigs(s.P, s.PH, s.WB, BONES)); s.desk = None; s.poses = []
        for i in range(nb):  # (whatever carries nothing goes with its parent)
            q = i
            while (s.WB[:, q] > .35).sum() < 8 and PAR[q] >= 0: q = PAR[q]
            up[i], half[i] = up[q], half[q]
        s.start = back(up)  # from raised arms to the resting body
        s.steps = [then(half, s.start), s.start]  # (from raised arms to: half way, hanging, on the way to the pose, the pose)
        if pose:
            G = np.array([np.array(pose["bones"][b]).reshape(4, 4).T[:3] for b in BONES]); s.desk = (pose.get("place") or {}).get("desk"); L_ = []
            for i in range(nb): p = PAR[i]; L_.append((G[p][:, :3].T @ G[i][:, :3] if p >= 0 else G[i][:, :3]))
            from scipy.spatial.transform import Rotation as Ro, Slerp
            def at(t):
                M = np.zeros((nb, 3, 4))
                for i in range(nb):
                    p = PAR[i]; R = Ro.from_rotvec(Ro.from_matrix(L_[i]).as_rotvec() * t).as_matrix(); o = (JB[i] - JB[p]) if p >= 0 else JB[i] + (G[i][:, 3] - JB[i]) * t; M[i, :, :3] = M[p][:, :3] @ R if p >= 0 else R; M[i, :, 3] = M[p][:, :3] @ o + M[p][:, 3] if p >= 0 else o
                return np.array([np.c_[m[:, :3], m[:, 3] - m[:, :3] @ j] for m, j in zip(M, JB)])
            s.pose = at(1.0); s.steps += [then(at(t), s.start) for t in (.34, .67, 1.0)]
        else: s.pose = eye
        s.states = [s.PH, s.P] + ([carried(s.P, s.WB, at(t))[0] for t in (.34, .67, 1.0)] if pose else []); s.PP = s.states[-1]
        def along(p, a, b): a, b = J0[a], J0[b]; d = b - a; return ((p - a) @ d) / (d @ d)
        up = np.where(s.P0[:, 0] > 0, along(s.P0, "upperarm_l", "lowerarm_l"), along(s.P0, "upperarm_r", "lowerarm_r")); fo = np.where(s.P0[:, 0] > 0, along(s.P0, "lowerarm_l", "hand_l"), along(s.P0, "lowerarm_r", "hand_r")); w = A("lowerarm", "hand", "index", "middle", "ring", "pinky", "thumb"); s.ARMT = np.where(w > .02, np.where(fo > 0, 1 + fo, np.minimum(up, 1)), np.minimum(up, 1.0)); skin = lambda P: BVHTree.FromPolygons([tuple(x) for x in P[:N]], [list(q) for q in BODY]); s.skin, s.skin0, s.skinP = skin(s.P), skin(s.P0), skin(s.PP); s.made = {}; s.look = {}
    def take_stance(s):
        """From here on everything is laid on as they stand in the game, seen from the chest, which stays upright."""
        C = s.C = s.pose[BONES.index("spine_03")]; back = lambda p: (p - C[:, 3]) @ C[:, :3]; J = {b: s.pose[i][:, :3] @ s.J[b] + s.pose[i][:, 3] for i, b in enumerate(BONES)}; s.P = back(s.PP); s.J = {b: back(p[None])[0] for b, p in J.items()}; s.NECK = s.J["neck_01"]; s.skin = BVHTree.FromPolygons([tuple(x) for x in s.P[:N]], [list(q) for q in BODY])
        for c in s.made.values(): c["side"] = np.sign(c["v"][:, 0]) if "side" not in c else c["side"]; c["v"] = back(c["pv"])
    def hold(s, v, L, f, n=14):
        """What each point of a piece hangs on: the bones of the body under it while the arms are raised, sleeves on arms only; smoothed along the cloth."""
        w = np.zeros((len(v), len(BONES)))
        for on in (True, False):
            q = (L[:, 0] > .5) == on; a = s.ARM[TG]; g = TG[(a > .35) if on else (a < .65)]
            if q.any(): d, i = cKDTree(s.P0[g]).query(v[q], 7); x = 1 / (d ** 2 + 8e-5); w[q] = (s.WB[g][i] * x[..., None]).sum(1) / x.sum(1, keepdims=True)
        w[:, [i for i, b in enumerate(BONES) if b.split("_")[0] in ("head",)]] = 0; hands = [i for i, b in enumerate(BONES) if b.split("_")[0] in ("hand", "thumb", "index", "middle", "ring", "pinky")]; w[:, BONES.index("lowerarm_l")] += w[:, [i for i in hands if BONES[i].endswith("_l")]].sum(1); w[:, BONES.index("lowerarm_r")] += w[:, [i for i in hands if BONES[i].endswith("_r")]].sum(1); w[:, hands] = 0
        E, c = edges_of(f); X, Y_ = np.concatenate([E[:, 0], E[:, 1]]), np.concatenate([E[:, 1], E[:, 0]]); d = np.maximum(np.bincount(X, minlength=len(v)), 1)[:, None]
        for _ in range(n): w = .5 * w + .5 * np.stack([np.bincount(X, w[Y_, j], len(v)) for j in range(w.shape[1])], 1) / d
        w /= w.sum(1, keepdims=True); return w
    def unpose(s, v, w): X = np.einsum("nb,bij->nij", w, s.pose); return np.linalg.solve(X[:, :, :3], (v - X[:, :, 3])[..., None])[..., 0]
    def posed(s, v, w): return carried(v, w, s.pose)[0]
    def arm_round(s, side, t, raised=True, wide=.014):
        """How thick a lower arm is at `t` (0 the elbow, 1 the wrist), all round: its middle line, two ways across it, and how far the skin is at an angle."""
        J, P = (s.J0, s.P0) if raised else (s.J, s.P); a, b = J[f"lowerarm_{side}"], J[f"hand_{side}"]; ln = np.linalg.norm(b - a); d = (b - a) / ln; e1 = np.cross(d, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1); I = [BONES.index(f"{n}_{side}") for n in (("lowerarm", "upperarm") if raised else ("lowerarm",))]; q = P[:N][s.WB[:N, I].sum(1) > (.6 if raised else .5)] - a; z = q @ d; q = q[np.abs(z - t * ln) < wide]; q = q - np.outer(q @ d, d); th, r = np.arctan2(q @ e2, q @ e1), np.linalg.norm(q, axis=1); K = 48; R = np.array([(lambda w: r[w].max() if w.any() else 0)(np.abs((th - i / K * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi) < .30) for i in range(K)]); R = np.where(R == 0, R[R > 0].mean(), R)
        for _ in range(4): R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
        return a, d, ln, e1, e2, lambda an: np.interp(np.mod(an, 2 * np.pi) / (2 * np.pi) * K, np.arange(K + 1), np.r_[R, R[0]])
    def neckline(s, how):
        """Where the shirt is open (`vee`, `gap`, `neck` of `shirt`)."""
        V, g, n1 = how.get("vee", 1.20) * s.k, how.get("gap", .060), s.J0["neck_01"][1] - .045; s.VEE, s.RN, s.gap = V, how.get("neck", .062), lambda y: g * np.clip((y - V) / (n1 - V), 0, 1.25) ** .85
    fr = lambda s, v: v[:, 2] - s.NECK[2] - .004
    axis = lambda s, v: np.hypot(v[:, 0], (v[:, 2] - s.NECK[2] + .004) * .95)
    def clear_skin(s, x, d): c, n, _, _ = s.skin.find_nearest(tuple(x)); c, n = np.array(c), np.array(n); q = (x - c) @ n; return x + n * max(0, d - q)
    # ---- cutting out: a piece of the smooth suit over the body, held off it, cut along lines (cloth goes where a line's field is > 0)
    def cut(s, keep, out, cuts=(), seams=(), soft=3, shape=None):
        fs = [f for f in TIGHTS if all(keep[i] for i in f)]; used = sorted({i for f in fs for i in f}); m = {v: k for k, v in enumerate(used)}; f = [[m[i] for i in q] for q in fs]; u = np.array(used); g = s.P0[u].copy(); nn = yup(normal(zup(g), f)); g = g + nn * out(s.P0[u], s.ARM[u], s.ARMT[u])[:, None]; att = np.stack([s.ARM[u], s.ARMT[u], s.LEG[u]], 1)
        def up(x): t = mesh("t", x, f); t.modifiers.new("s", "SUBSURF").levels = 1; r = evaluated(t); bpy.data.objects.remove(t); return r
        v, q = up(g); L = up(att)[0]
        if shape: v = shape(v, L)
        for c, clear in [(c, True) for c in cuts] + [(c, False) for c in seams]:
            t = mesh("t", np.stack([v[:, 0], v[:, 1], c(v, L)], 1), q); bm = bmesh.new(); bm.from_mesh(t.data); bpy.data.objects.remove(t); lay = [bm.verts.layers.float.new(f"k{i}") for i in range(6)]; bm.verts.ensure_lookup_table(); full = np.concatenate([v, L], 1)
            for x, r in zip(bm.verts, full):
                for l, y in zip(lay, r): x[l] = y
            bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_outer=False, clear_inner=clear, dist=2e-4 if clear else 6e-4); bmesh.ops.delete(bm, geom=[x for x in bm.verts if not x.link_faces], context="VERTS"); bm.verts.index_update(); full = np.array([[x[l] for l in lay] for x in bm.verts]); q = [[x.index for x in fc.verts] for fc in bm.faces]; bm.free(); v, L = full[:, :3], full[:, 3:]
        for _ in range(soft):  # (slivers left by the cuts are drawn into their neighbours)
            nb, rn, cnt = [[] for _ in v], [[] for _ in v], {}
            for fc in q:
                for i in range(len(fc)): e = tuple(sorted((fc[i], fc[(i + 1) % len(fc)]))); cnt[e] = cnt.get(e, 0) + 1
            for (a, b), n in cnt.items():
                nb[a].append(b); nb[b].append(a)
                if n == 1: rn[a].append(b); rn[b].append(a)
            w = v.copy(); on = np.zeros(len(v), bool)
            for c in seams: on |= np.abs(c(v, L)) < 1e-4
            for i in range(len(v)):
                if rn[i]:
                    if len(rn[i]) == 2: w[i] = v[i] * .6 + v[rn[i]].mean(0) * .4
                elif not on[i] and nb[i]: w[i] = v[i] * .5 + v[nb[i]].mean(0) * .5
            v = w
        return v, quads(q), L
    def hang(s, v, L, y0, share, slack):
        """A straight cut: below the chest the cloth keeps the chest's distance from the middle."""
        t = L[:, 0] < .4; c = np.array([0, s.NECK[2] - .02]); d = v[:, [0, 2]] - c; r = np.linalg.norm(d, axis=1); a = np.arctan2(d[:, 0], d[:, 1]); top = t & (v[:, 1] > y0 - .05) & (v[:, 1] < y0 + .07); K = 48; far = np.zeros(K)
        for i in range(K): q = np.abs((a[top] - (i + .5) / K * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi) < .2; far[i] = r[top][q].max() if q.any() else 0
        far = np.where(far == 0, far[far > 0].mean(), far); far = np.array([far[np.arange(i - 1, i + 2) % K].mean() for i in range(K)]); x = (a / (2 * np.pi) * K - .5) % K; i = x.astype(int); f = far[i % K] * (1 - (x - i)) + far[(i + 1) % K] * (x - i); low = smooth(y0, y0 - .10, v[:, 1]) * t; want = f * (1 - .05 * np.abs(np.sin(a))) + slack * smooth(y0 - .1, y0 - .4, v[:, 1]); n = np.maximum(r, r + (want - r) * share * low); v = v.copy(); v[:, [0, 2]] = c + d * (n / np.maximum(r, 1e-6))[:, None]; return v
    # ---- draping: the body lowers its arms and takes its stance while the cloth falls
    def drape(s, name, v, f, pin, keys, frames=60, bend=.6, stiff=22, mass=.25, gap=.0035, quality=5, own=False, still=False, over=(), loose=None, arms=True, body=None, desk=False, each=8):
        """`v`: points as cut; `pin`: how firmly each is led; `keys`: where to, state by state (the last one's shape is what stays); `over`: what is worn under it (points,
        faces); `loose`: how much longer the cloth is than cut; `still`: nothing moves; `body`: the body's states (first the one the piece is cut on), None: no body."""
        t0 = time.time(); col = None
        def key(o, L2, base):
            o.shape_key_add(name="Basis"); at = 3
            for n, k in enumerate(L2):
                q = o.shape_key_add(name=f"k{n}"); q.data.foreach_set("co", zup(k).ravel()); q.value = 0; q.keyframe_insert("value", frame=at + n * each); q.value = 1; q.keyframe_insert("value", frame=at + (n + 1) * each)
                if n + 1 < len(L2): q.value = 0; q.keyframe_insert("value", frame=at + (n + 2) * each)
        if body is not None:
            keep = [q for q in BODY if max(s.ARM[j] * (s.ARMT[j] > (1.75 if arms else -9)) for j in q) < .5 and max(s.HEAD[j] for j in q) < .6]; col = mesh("body", zup(body[0][:N]), keep)
            if len(body) > 1: key(col, [b[:N] for b in body[1:]], body[0])
            col.modifiers.new("c", "COLLISION"); col.collision.thickness_outer = gap; col.collision.thickness_inner = .02; col.collision.cloth_friction = 6; col.collision.damping = .3
        under = []
        for k_, (ov, of_) in enumerate(over): u_ = mesh(f"under{k_}", zup(ov), of_); u_.modifiers.new("c", "COLLISION"); u_.collision.thickness_outer = gap; u_.collision.thickness_inner = .012; u_.collision.cloth_friction = 8; under.append(u_)
        if desk and s.desk: y, z = s.desk["y"], s.desk["z"]; b = np.array([[x, h, d] for x in (-.7, .7) for h in (y - .12, y) for d in (z, z + .7)]); u_ = mesh("desk", zup(b), [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]); u_.modifiers.new("c", "COLLISION"); u_.collision.thickness_outer = gap; under.append(u_)
        o = mesh(name, zup(v), f); (still and np.allclose(keys[-1], v)) or key(o, keys, v); vg = o.vertex_groups.new(name="pin")
        for j, x in enumerate(pin):
            if x > .01: vg.add([j], float(x), "REPLACE")
        c = o.modifiers.new("cloth", "CLOTH"); q = c.settings; q.quality = quality; q.mass = mass; q.tension_stiffness = q.compression_stiffness = stiff; q.shear_stiffness = stiff * .35; q.bending_stiffness = bend; q.bending_model = "ANGULAR"; q.tension_damping = q.compression_damping = 8; q.shear_damping = 8; q.bending_damping = .6; q.air_damping = 1.6; q.vertex_group_mass = "pin"; q.pin_stiffness = 2
        if loose is not None:
            lo = float(min(0, -loose.max())); q.shrink_min = 0; q.shrink_max = lo; vl = o.vertex_groups.new(name="loose"); q.vertex_group_shrink = "loose"
            for j, x in enumerate(loose):
                if x > 1e-4: vl.add([j], float(x / -lo), "REPLACE")
        k = c.collision_settings; k.use_collision = bool(col or under); k.collision_quality = 3; k.distance_min = gap; k.use_self_collision = own; k.self_distance_min = .0022; k.self_friction = 3; c.point_cache.frame_start, c.point_cache.frame_end = 1, frames; sc.frame_start, sc.frame_end = 1, frames
        for fno in range(1, frames + 1): sc.frame_set(fno)
        r, _ = evaluated(o); r = yup(r); bpy.data.objects.remove(o); col and bpy.data.objects.remove(col); [bpy.data.objects.remove(u_) for u_ in under]; mv = np.linalg.norm(r - keys[-1], axis=1); print(f"  {name}: draped in {time.time() - t0:.0f} s, moved {mv.mean() * 100:.1f} cm, most {mv.max() * 100:.1f}", flush=True); return r
    # ---- unrolled flat, as the pattern pieces a tailor would cut: the cloth's own metres
    def unroll(s, v, f, cut):
        t = mesh("u", zup(v), f); me = t.data; e = np.empty(len(me.edges) * 2, int); me.edges.foreach_get("vertices", e); e = e.reshape(-1, 2); me.edges.foreach_set("use_seam", [(min(a, b), max(a, b)) in cut for a, b in e.tolist()]); bpy.context.view_layer.objects.active = t; t.select_set(True); me.uv_layers.new(name="u"); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.unwrap(method="ANGLE_BASED", margin=0.0); bpy.ops.object.mode_set(mode="OBJECT"); u = np.empty(len(t.data.uv_layers[0].data) * 2); t.data.uv_layers[0].data.foreach_get("uv", u); u = u.reshape(-1, 2); polys = [list(p.loop_indices) for p in t.data.polygons]; vs = np.empty(len(t.data.loops), int); t.data.loops.foreach_get("vertex_index", vs); bpy.data.objects.remove(t); key, idx, uv, own, ft = {}, np.zeros(len(vs), int), [], [], []
        for l in range(len(vs)):
            k = (vs[l], round(u[l, 0], 5), round(u[l, 1], 5)); idx[l] = key.setdefault(k, len(key))
            if idx[l] == len(uv): uv.append(u[l]); own.append(vs[l])
        uv, own = np.array(uv), np.array(own); par = np.arange(len(uv))
        def root(a):
            while par[a] != a: par[a] = par[par[a]]; a = par[a]
            return a
        for p in polys:
            q = [int(idx[l]) for l in p]; ft.append(q + [q[-1]] if len(q) == 3 else q)
            for x in q[1:]: par[root(x)] = root(q[0])
        piece = np.array([root(a) for a in range(len(uv))]); nm = np.unique(piece); piece = np.searchsorted(nm, piece); ft = np.array(ft); fp = piece[ft[:, 0]]; X = v[own]
        for k in range(len(nm)):
            m = piece == k; F = ft[fp == k]; a3 = np.linalg.norm(np.cross(X[F[:, 2]] - X[F[:, 0]], X[F[:, 3]] - X[F[:, 1]]), axis=1).sum(); d1, d2 = uv[F[:, 2]] - uv[F[:, 0]], uv[F[:, 3]] - uv[F[:, 1]]; cr = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; q = uv[m] - uv[m].mean(0); q *= np.sqrt(a3 / np.abs(cr).sum()); g = np.linalg.lstsq(np.c_[q, np.ones(len(q))], X[m][:, 1], rcond=None)[0][:2]; an = np.arctan2(g[0], g[1]); c, z = np.cos(an), np.sin(an); uv[m] = q @ np.array([[c, z], [-z, c]])
        return uv, own, ft, piece
    def along_arm(s, v, L):
        """How far in front of the arm's bones each point is, and how far above them (across the arm)."""
        F, U = np.zeros(len(v)), np.zeros(len(v))
        for s_, k in (("l", 1), ("r", -1)):
            for x, y, far in (("upperarm", "lowerarm", False), ("lowerarm", "hand", True)): a = s.J0[f"{x}_{s_}"]; d = s.J0[f"{y}_{s_}"] - a; d = d / np.linalg.norm(d); u = np.array([0, 1., 0]) - d * d[1]; u /= np.linalg.norm(u); f = np.cross(d, u) * k; m = (v[:, 0] * k > 0) & ((L[:, 1] > 1) == far); F[m] = (v[m] - a) @ f; U[m] = (v[m] - a) @ u
        return F, U
    def side_seam(s, v, L):
        """Front and back meet on top of the shoulders and down the sides; the sleeves close under the arms."""
        w = smooth(.15, .75, L[:, 0]); return (v[:, 2] - (s.NECK[2] - .012)) * (1 - w) + s.along_arm(v, L)[0] * w
    def armhole(s, v, L):
        """Where the sleeves are sewn in: a plane through the end of the shoulder and the armpit."""
        r = np.full(len(v), -1.0)
        for s_, k in (("l", 1), ("r", -1)): a, b = s.J0[f"upperarm_{s_}"], s.J0[f"lowerarm_{s_}"]; d = (b - a) / np.linalg.norm(b - a); n = d * .62 + np.array([k * .55, 0, 0]); n /= np.linalg.norm(n); m = v[:, 0] * k > 0; q = v[m] - a; t = q @ d; r[m] = np.where((L[m, 1] > .8) & (L[m, 0] > .5), .05, np.minimum((q - d * (.016 if s.man else .012)) @ n, (.108 if s.man else .092) - np.linalg.norm(q - np.outer(t, d), axis=1)))
        return r
    def seams_of(s, v, f, L, fields):
        """The edges between faces that lie on different sides of a seam."""
        X, l = v[f].mean(1), L[f].mean(1); side = np.stack([c(X, l) > 0 for c, _ in fields], 1) if fields else np.zeros((len(f), 0), bool); e, r = {}, set()
        for i, q in enumerate(f.tolist()):
            for j in range(4):
                a, b = q[j], q[(j + 1) % 4]
                if a == b: continue
                k = (min(a, b), max(a, b)); o = e.setdefault(k, i)
                if o != i and any(side[o][j_] != side[i][j_] and (wh is None or wh((v[a] + v[b])[None] / 2, (L[a] + L[b])[None] / 2)[0]) for j_, (c, wh) in enumerate(fields)): r.add(k)
        return r
    def sew(s, name, g):
        """Cuts, sews and drapes one garment: twice, the second time finer. It comes back on the resting body, but hangs as it does in the game's pose."""
        sm = g.get("seams", []); v, f, L = s.cut(g["keep"], g["out"], g["cuts"], [c for c, _ in sm], g.get("soft", 3), g.get("shape")); uv, own, ft, piece = s.unroll(v, f, s.seams_of(v, f, L, sm)); print(f"  {name}: {len(v)} points, pieces", [np.ptp(uv[piece == k], axis=0).round(2).tolist() for k in np.unique(piece)], flush=True); w = s.hold(v, L, f); lead = g.get("lead") or (lambda v, L: v); led = lead(v, L)
        keys = [carried(led, w, M)[0] for M in s.steps]; lo = g.get("loose"); kw = dict(bend=g["bend"], stiff=g["stiff"], over=[(s.made[k]["pv"], s.made[k]["f1"]) for k in g.get("over", [])], arms=g.get("arms", True), mass=g.get("mass", .25), desk=True); each = g.get("each", 8)
        if g.get("fit"): keys = [g["fit"](k, v, L, i) for i, k in enumerate(keys)]
        a = s.drape(name, v, f, g["pin"](v, L), keys, loose=lo(v, L) if lo else None, frames=3 + each * len(keys) + g.get("settle", 46), body=[s.P0] + s.states, own=g.get("own", False), each=each, **kw); f1, (r1, v1, L1, w1, uv1) = refine(f, [a, v, L, w, np.zeros((len(v), 1))]); w1 /= w1.sum(1, keepdims=True)
        r = s.drape(name + " fine", r1, f1, g["pin"](v1, L1), [r1], frames=26, still=True, loose=lo(v1, L1) * .55 if lo else None, body=[s.PP], own=g.get("own", False), **{**kw, "bend": g["bend"] * g.get("finer", .4)}); r = trim(calm(r, f1, g.get("calm", 2), .45), f1, 10); return dict(v=s.unpose(r, w1), pv=r, w=w1, f=f, f1=f1, L=L1, n=len(v), uv=uv, ft=ft, piece=piece, own=own)

# ================================================================ the garments. Heights are given for a body of 1.66 m
def many(parts): vs, fs, n = [], [], 0; [(vs.append(p["v"]), fs.append(np.asarray(p["f1"]) + sum(len(q["v"]) for q in parts[:i]))) for i, p in enumerate(parts)]; return dict(v=np.concatenate(vs), f1=np.concatenate(fs))
def shirt(D, sleeve=1.16, hem=.93, vee=1.20, gap=.060, neck=.062, ease=.0, waist=None, soft=.5, puff=1.0, cuff=None, room=.009, own=False):
    """A blouse or shirt, open down to `vee`; `sleeve`: how far down the arm it is cut (1 the elbow, 2 the wrist), `cuff`: where its end is held there by a cuff (`room`:
    how far off the skin); `waist`: gathered at that height by what is tied over it."""
    k, NK, SH, PEL = D.k, D.NECK, D.SH, D.PEL; VEE = vee * k; back = lambda v: smooth(-.02, -.06, v[:, 2] - NK[2]); gap_ = D.gap; wy = None if waist is None else waist * k
    hole = lambda v, L: np.where(L[:, 0] < .4, np.minimum(neck - D.axis(v), (Y(v) - (NK[1] - .075 + .062 * back(v))) * 2), -1.0); slit = lambda v, L: np.where((D.fr(v) > -.005) & (L[:, 0] < .5) & (Y(v) > VEE - .02), gap_(Y(v)) - np.abs(v[:, 0]) - .0005, -1.0)
    def neck_cut(v, L): a, b = hole(v, L), slit(v, L); q = .030; h = np.clip(q - np.abs(a - b), 0, None) / q; return -(np.maximum(a, b) + h * h * q * .25)
    hem_cut = lambda v, L: np.where(L[:, 0] < .5, Y(v) - hem * k, 1.0); arm_cut = lambda v, L: np.where(L[:, 0] > .5, (sleeve - L[:, 1]) * .25, 1.0); end = lambda L: 0 if cuff is None else np.where(L[:, 0] > .5, smooth(sleeve - .15, sleeve - .05, L[:, 1]), 0)
    out = lambda p, a, t: ease + np.where(a > .4, .010 + .016 * puff * smooth(.05, .8, t) + .007 * puff * smooth(.8, 1.2, t), .0085 + .010 * smooth(SH[1] - .03, PEL + .1, p[:, 1])); pin = lambda v, L: np.maximum(np.maximum(np.where(L[:, 0] < .4, smooth(neck + .035, neck + .004, D.axis(v)) * (Y(v) > NK[1] - .13), 0), end(L)), 0 if wy is None else np.where(L[:, 0] < .5, .9 * np.exp(-((Y(v) - wy) / .014) ** 4), 0))
    def lead(v, L):  # (a sleeve's end goes up to where its cuff sits)
        r = v.copy()
        if cuff is None: return r
        e = end(L)
        for s_, x in (("l", 1), ("r", -1)):
            a, d, ln, e1, e2, R = D.arm_round(s_, cuff - 1); m = (e > 0) & (v[:, 0] * x > 0); q = v[m] - a; t = q @ d; rad = q - np.outer(t, d); n = rad / np.linalg.norm(rad, axis=1, keepdims=True); to = a + np.outer(t - (sleeve - cuff) * ln, d) + n * (R(np.arctan2(rad @ e2, rad @ e1)) + room)[:, None]; r[m] = v[m] * (1 - e[m, None]) + to * e[m, None]
        return r
    def fit(q, v, L, i):  # (where something is tied round it, it is drawn in)
        if wy is None: return q
        T = BVHTree.FromPolygons([tuple(x) for x in D.states[i][:N]], [list(f) for f in BODY]); q = q.copy()
        for j in np.where((L[:, 0] < .5) & (np.abs(Y(v) - wy) < .035))[0]: c, n, _, _ = T.find_nearest(tuple(q[j])); c, n = np.array(c), np.array(n); q[j] += n * ((.0055 - (q[j] - c) @ n) * np.exp(-((v[j, 1] - wy) / .02) ** 4))
        return q
    return D.sew("shirt", dict(keep=(D.P0[:, 1] > hem * k - .08) & ((D.ARM < .5) | (D.ARMT < sleeve + .25)) & (D.P0[:, 1] < NK[1] + .03), out=out, cuts=[hem_cut, arm_cut, neck_cut], seams=[(D.side_seam, lambda v, L: (D.armhole(v, L) <= 0) | (D.along_arm(v, L)[1] < 0)), (D.armhole, None)], shape=lambda v, L: D.hang(v, L, SH[1] - .10, .50, .003), pin=pin, lead=lead, fit=fit, bend=soft, stiff=20, mass=.22, own=own,
                               loose=lambda v, L: np.where(L[:, 0] > .5, .030 + .040 * puff * smooth(.35, 1.0, L[:, 1]), .012 + (.045 * np.exp(-((Y(v) - wy - .075) / .05) ** 2) if wy is not None else .003 + .01 * smooth(SH[1] - .1, PEL, Y(v))))))
def opening(sh, k=1.0, n=240):
    """The open edge round the neck and down the front, from its lowest point in front up their left side, round behind and down again: places, the way along it, the
    way over the cloth away from it, the way out of the cloth; evenly spaced."""
    f, v = np.asarray(sh["f1"]), sh["v"]; E, c = edges_of(f); R = E[c == 1]; nb = {}
    for a, b in R.tolist(): nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
    left, best = set(nb), None
    while left:
        s0 = next(iter(left)); loop = [s0]; left.discard(s0); cur = s0
        while True:
            q = [x for x in nb[cur] if x in left]
            if not q: break
            cur = q[0]; loop.append(cur); left.discard(cur)
        if best is None or v[loop][:, 1].max() > v[best][:, 1].max(): best = loop
    P = v[best]; fr = np.where(P[:, 2] > np.median(P[:, 2]), P[:, 1], 9); i = int(np.argmin(fr)); P = np.roll(P, -i, 0); Pc = np.r_[P, P[:1]]; t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Pc, axis=0), axis=1))]
    if P[len(P) // 4, 0] < 0: Pc = Pc[::-1]; t = t[-1] - t[::-1]
    u = np.linspace(0, t[-1], n + 1); X = np.stack([np.interp(u, t, Pc[:, a]) for a in range(3)], 1)
    for _ in range(10): X[1:-1] = (X[:-2] + 2 * X[1:-1] + X[2:]) / 4
    T = tree(sh); tn = np.gradient(X, axis=0); tn /= np.linalg.norm(tn, axis=1, keepdims=True); nn = np.array([np.array(T.find_nearest(tuple(x))[1]) for x in X])
    for _ in range(12): nn[1:-1] = (nn[:-2] + 2 * nn[1:-1] + nn[2:]) / 4
    nn /= np.linalg.norm(nn, axis=1, keepdims=True); D = np.cross(tn, nn); D /= np.linalg.norm(D, axis=1, keepdims=True); C = f[(np.isin(f, best)).any(1)]; mid = v[np.unique(C)]; d, i = cKDTree(mid).query(X, 12); inw = mid[i].mean(1) - X; sg = np.sign((D * inw).sum(1)); D *= np.sign(np.median(sg))
    for _ in range(14): D[1:-1] = (D[:-2] + 2 * D[1:-1] + D[2:]) / 4
    D /= np.linalg.norm(D, axis=1, keepdims=True); return X, tn, D, nn, t[-1]
def over(c, T, gap, far=.022):
    """What is laid on stays over what it lies on (`T`), `gap` off it: where it has to give way, its neighbours give way with it."""
    v = c["v"]; E, _ = edges_of(c["f1"]); a, b = E[:, 0], E[:, 1]; n = np.zeros_like(v); up = np.zeros(len(v))
    for i in range(len(v)): p, no, _, _ = T.find_nearest(tuple(v[i])); p, n[i] = np.array(p), np.array(no); h = (v[i] - p) @ n[i]; up[i] = max(0, gap - h) if abs(h) < far else 0
    own = up.copy(); d = np.maximum(np.bincount(np.r_[a, b], minlength=len(v)), 1)
    for _ in range(3): m = up.copy(); np.maximum.at(m, a, up[b]); np.maximum.at(m, b, up[a]); up = m
    for _ in range(10): up = .5 * up + .5 * (np.bincount(a, up[b], len(v)) + np.bincount(b, up[a], len(v))) / d
    for _ in range(12): n = .5 * n + .5 * np.stack([np.bincount(a, n[b, j], len(v)) + np.bincount(b, n[a, j], len(v)) for j in range(3)], 1) / d[:, None]
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; c["v"] = v + n * np.maximum(up, own)[:, None]
def collar(D, notch=1.350, stand=(.016, .027), wide=(.066, .060), tip=.078, slant=.42, lapel=(.034, .008), close=.007):
    """A soft open collar: it stands up from the neck's edge, folds over and lies on the shoulders; below its front ends the shirt's fronts turn back as lapels. `notch`: how
    high its front ends sit; `stand`, `wide`: beside the neck, behind it; `tip`: how long its points are."""
    sh, k = D.made["shirt"], D.k; T = tree(many([D.made[n] for n in ("shirt", "straps") if n in D.made])); X, tn, Dn, nn, L = opening(sh); n = len(X) - 1; C_ = Lay(); hlf = n // 2; side = [int(np.where(X[:hlf, 1] > notch * k)[0][0]), int(hlf + np.where(X[hlf:, 1] > notch * k)[0][-1])]; print("  opening", round(L, 3), "m, collar from", [round(i / n, 2) for i in side]); NK = D.J["neck_01"]
    def path(i, d, W_, m=16, off=lambda b: .003):
        """over the cloth from edge point `i`, `W_` metres along `d`"""
        x = X[i].copy(); d = d.copy(); r = [x + nn[i] * off(0)]
        for q in range(m): y = x + d * W_ / m; y, no = lay_on(T, y, 0); d = d - no * (d @ no); d /= np.linalg.norm(d); x = y; r.append(y + no * off((q + 1) / m))
        return np.array(r)
    # the collar: how far along from its front end (m) says how wide it is, how high it stands
    a0, a1 = side; idx = np.arange(a0, a1 + 1); arc = L / n; e = np.minimum(idx - a0, a1 - idx) * arc; back = smooth(.05, .13, np.minimum(np.abs(idx - (a0 + a1) / 2) * 0 + e, 9)); st = (stand[0] * smooth(0, .055, e) * (1 - back) + stand[1] * back) * k; wd = (tip + (wide[0] - tip) * smooth(0, .055, e)) * (1 - back) * k + wide[1] * back * k; rows, m = [], 16; inner = []
    for q, i in enumerate(idx):
        s_ = 1 if i < n / 2 else -1; th = slant * (1 - smooth(0, .06, e[q])); d = Dn[i] * np.cos(th) - tn[i] * s_ * np.sin(th); d /= np.linalg.norm(d); base = path(i, d, wd[q], m, off=lambda b: .0030 + .0030 * np.sin(np.pi * min(1, b * 1.05)) * smooth(0, .3, b)); up = np.array([0, 1., 0]) + nn[i] * .15; up /= np.linalg.norm(up); h = st[q]; F = X[i] + up * h - Dn[i] * .10 * h; F = D.clear_skin(F, close); row = []
        for b in range(m + 1): t = b / m; c = base[b]; lift = h * (1 - t) ** 1.55; r = np.array([c[0], c[1], c[2]]) + up * lift; w = (1 - t) ** 3; row.append(r * (1 - w) + (F + Dn[i] * .0032 * min(1, b * .9)) * w)
        e0 = np.array(row[-1]); dn = base[-1] - base[-2]; dn /= np.linalg.norm(dn); no = np.cross(tn[i] * s_, dn); no *= np.sign(no @ nn[i]) or 1; row += [e0 + dn * .0006 - no * .0008, e0 - no * .0015, e0 - dn * .008 - no * .0016]; rows.append(row); inner.append([F + (X[i] - Dn[i] * .0008 - F) * g + np.array([0, 0, 0]) for g in np.linspace(0, 1, 6)])
    rows, inner = np.array(rows), np.array(inner); nu = 84; pick = lambda A, u, b: (lambda x: A[int(x)][b] * (1 - (x - int(x))) + A[min(int(x) + 1, len(A) - 1)][b] * (x - int(x)))(u * (len(A) - 1)); warp = lambda u: u - .10 * np.sin(2 * np.pi * u) / (2 * np.pi) * 1.2
    C_.sheet(lambda u, w: pick(rows, warp(u), int(round(w * (m + 3)))), nu, m + 3, 1); C_.sheet(lambda u, w: D.clear_skin(pick(inner, warp(u), int(round(w * 5))), .0035), nu, 5, 1)
    # the lapels: the fronts' own edge, turned back
    for s_ in (1, -1):
        z = np.arange(1, a0 + 5) if s_ > 0 else np.arange(n - 1, a1 - 5, -1); g = np.linspace(0, 1, len(z)); R_ = []
        for q, i in enumerate(z): w = (lapel[1] + (lapel[0] - lapel[1]) * smooth(.0, .85, g[q])) * k; th = -.35 * smooth(.75, 1, g[q]); d = Dn[i] * np.cos(th) - tn[i] * s_ * np.sin(th); pr = path(i, d, w, 8, off=lambda b: .0012 + .0030 * np.sin(np.pi * b ** .8) + .0008); pr[0] = X[i] - Dn[i] * .0012 - nn[i] * .0006; pr[1] = X[i] - Dn[i] * .0010 + nn[i] * .0030 + (pr[1] - X[i]) * .2; dn = pr[-1] - pr[-2]; dn /= np.linalg.norm(dn); R_.append(np.r_[pr, [pr[-1] + dn * .0005 - nn[i] * .0007, pr[-1] - nn[i] * .0013, pr[-1] - dn * min(.007, w * .6) - nn[i] * .0014]])
        R_ = np.array(R_); f_ = lambda u, w, R_=R_: pick(R_, u, int(round(w * 11))); C_.sheet(f_ if s_ > 0 else (lambda u, w, f_=f_: f_(1 - u, w)), 26, 11, 1)
    r = C_.done(); r["inward"] = (1,)
    over(r, T, .0030); return r
def cuffs(D, wide=.050, thick=1.0, seed=3, cuff=1.17, room=.010):
    """The rolled up ends of the sleeves: two or three turns of cloth round the lower arm, never quite even."""
    C_ = Lay(); rs = np.random.RandomState(seed)
    for s_, k in (("l", 1), ("r", -1)):
        a, ax, ln, e1, e2, R = D.arm_round(s_, cuff - 1, raised=False, wide=.024); end = (cuff - 1) * ln + .006; c1, c2, c3, c4 = rs.rand(4) * 6.28; W_, h_ = wide / .0515, thick; prof = [(-.008, -.0058), (-.0005, -.0052), (.0036, -.0022), (.0046, .0016), (.0026, .0052), (-.005, .0074), (-.014, .0082), (-.0215, .0076), (-.0255, .0052), (-.0272, .0060), (-.034, .0078), (-.042, .0074), (-.0485, .0050), (-.0505, .0008), (-.046, -.0030)]; n = len(prof) - 1
        def at(u, w): f = u * 2 * np.pi; z, h = prof[int(round(w * n))]; z *= W_; h = h * h_ if h > 0 else h; wv = .0045 * np.sin(f + c1) + .0030 * np.sin(2 * f + c2) + .0016 * np.sin(5 * f + c2) * (z < -.01); cr = .0015 * np.sin(6 * f + c3 + z * 130) + .0011 * np.sin(11 * f + c1 + z * 260) + .0020 * np.sin(3 * f + c4 + z * 60); rad = R(f) + room + h + (cr if h > .003 else 0) + .0012 * np.sin(2 * f + c3) - z * .05; return a + ax * (end + z + wv) + (e1 * np.cos(f) + e2 * np.sin(f)) * rad
        C_.sheet(at if k > 0 else (lambda u, w: at(1 - u, w)), 64, n, 0, closed=True)
    r = C_.done(); r["L"][:] = [1, 1.15, 0]; return r
def girdle(P, y, n=721):
    """The outline of something round at height `y`, as a tailor's tape lies on it: places by how far they are from the middle in front (m, + to their left)."""
    from scipy.spatial import ConvexHull
    q = P[np.abs(P[:, 1] - y) < .012][:, [0, 2]]; h = q[ConvexHull(q).vertices]; h = np.r_[h, h[:1]]; t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(h, axis=0), axis=1))]; u = np.linspace(0, t[-1], n)[:-1]; c = np.stack([np.interp(u, t, h[:, a]) for a in (0, 1)], 1)
    for _ in range(12): c = (np.roll(c, 1, 0) + 2 * c + np.roll(c, -1, 0)) / 4
    i = int(np.argmin(np.abs(c[:, 0]) + (c[:, 1] < c[:, 1].mean()) * 9)); c = np.roll(c, -i, 0); c = c if c[5, 0] > 0 else np.roll(c[::-1], 1, 0); d = np.r_[c, c[:1]]; t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(d, axis=0), axis=1))]; al = t[-1]
    return lambda s_: np.stack([np.interp(np.mod(s_, al), t, d[:, a]) for a in (0, 1)], -1)
def bib(D, top=1.292, low=1.055, w0=.104, w1=.140, sag=.004, bust=1.195, loose=.006):
    """The upper part of an apron: held by its two upper corners and at the waist, it falls over the chest; its sides come round a little."""
    k = D.k; sh = D.made["shirt"]; T = tree(sh); body = sh["v"][sh["L"][:, 0] < .5]; bd = TG[D.ARM[TG] < .4]; nu, nv = 32, 32; yt, yl, yb = top * k, low * k, bust * k; pts = np.r_[body, D.P[bd]]; G = {}
    u = np.linspace(-1, 1, nu + 1); V, UV = [], []; A, B = girdle(pts, yb), girdle(pts, yl)
    for j in range(nv + 1):
        v = j / nv; y = yt + (yl - yt) * v; w = (w0 + (w1 - w0) * smooth(0, .8, v) + .004 * np.sin(np.pi * v)) * k; q = girdle(pts, y)(u * w)
        if y < yb: g = (y - yl) / (yb - yl); m = A(u * w) * g + B(u * w) * (1 - g); c = np.array([0, D.NECK[2]]); r0, r1 = np.linalg.norm(q - c, axis=1), np.linalg.norm(m - c, axis=1); q = c + (q - c) * (np.maximum(r0, r1) / r0)[:, None]
        n = q - [0, D.NECK[2]]; n /= np.linalg.norm(n, axis=1, keepdims=True); q = q + n * .009; yy = y - sag * (1 - u ** 2) * (1 - v); V.append(np.stack([q[:, 0], yy, q[:, 1]], 1)); UV.append(np.stack([u * w, yy - yt], 1))
    v = np.concatenate(V); uv = np.concatenate(UV); g = lambda j, i: j * (nu + 1) + i; f = np.array([[g(j, i), g(j + 1, i), g(j + 1, i + 1), g(j, i + 1)] for j in range(nv) for i in range(nu)]); uu, ww = np.tile(u, nv + 1), np.repeat(np.linspace(0, 1, nv + 1), nu + 1); hold = lambda u, w: np.maximum(smooth(.70, .84, np.abs(u)) * smooth(.05, .0, w), smooth(.955, 1, w)); pin = hold(uu, ww); keys = v.copy()
    for i in np.where(pin > .01)[0]: x, _ = lay_on(T, v[i], .0040); keys[i] = x
    over = [(sh["v"], sh["f1"])]; a = D.drape("bib", v, f, pin, [v * .5 + keys * .5, keys], frames=70, bend=1.1, stiff=30, mass=.32, over=over, body=[D.P], loose=np.full(len(v), loose)); f1, (r1, w1_, u1) = refine(f, [a, ww, uu]); r = D.drape("bib fine", r1, f1, hold(u1, w1_), [r1], frames=26, still=True, bend=.5, stiff=30, mass=.32, over=over, body=[D.P], loose=np.full(len(r1), loose)); r = calm(r, f1, 2, .4)
    return dict(v=r, f=f, f1=f1, L=np.zeros((len(r), 3)), n=len(v), uv=uv, ft=f, piece=np.zeros(len(uv), int), own=np.arange(len(uv)), nu=nu)
def band(T, way, wide, thick=.0022, off=.0008, m=60):
    """A strap laid along `way` on what is worn there: it stays flat, its cross-section has a thickness of its own."""
    from scipy.interpolate import CubicSpline
    P = np.array([lay_on(T, np.array(p, float), off)[0] for p in way]); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; S = CubicSpline(t, P); u = np.linspace(0, t[-1], m + 1); C, tn = S(u), S(u, 1); tn /= np.linalg.norm(tn, axis=1, keepdims=True); N_ = np.array([lay_on(T, c, 0)[1] for c in C])
    for _ in range(10): N_[1:-1] = (N_[:-2] + 2 * N_[1:-1] + N_[2:]) / 4
    X = np.cross(tn, N_); X /= np.linalg.norm(X, axis=1, keepdims=True); N_ = np.cross(X, tn); up = np.zeros(m + 1)
    for i in range(m + 1): up[i] = max((lay_on(T, C[i] + X[i] * e * wide / 2, off)[0] - C[i]) @ N_[i] for e in (-1, -.5, 0, .5, 1))
    up = np.maximum(up, np.r_[up[1:], up[-1]]); up = np.maximum(up, np.r_[up[0], up[:-1]])
    for _ in range(6): up[1:-1] = (up[:-2] + 2 * up[1:-1] + up[2:]) / 4
    prof = [(-1, -.0010), (-1, .0006), (-.94, thick * .92), (-.5, thick), (0, thick), (.5, thick), (.94, thick * .92), (1, .0006), (1, -.0010)]
    def at(a, b): i = int(round(a * m)); e, h = prof[int(round(b * 8))]; return C[i] + X[i] * e * wide / 2 + N_[i] * (up[i] * (1 - .25 * abs(e)) + h)
    return at, m
def straps(D, top=1.292, wide=.027):
    """From the bib's corners up over the shoulders, close by the neck, and down the back towards each other."""
    k = D.k; sh = D.made["shirt"]; B = D.made["bib"]; T = tree(many([sh, B])); C_ = Lay(); nu = B["nu"]
    for s in (1, -1):
        i = nu - 3 if s > 0 else 3; c = B["v"][i]; low = B["v"][2 * (nu + 1) + i]; way = [low, c, c + [-s * .001, .022 * k, -.004], (s * .094 * k, 1.325 * k, .062 * k), (s * .090 * k, 1.355 * k, .020 * k), (s * .087 * k, 1.352 * k, -.025 * k), (s * .083 * k, 1.310 * k, -.065 * k), (s * .074 * k, 1.250 * k, -.090 * k), (s * .058 * k, 1.170 * k, -.105 * k), (s * .042 * k, 1.090 * k, -.10 * k), (s * .036 * k, 1.050 * k, -.095 * k)]; at, seg = band(T, way, wide * k); C_.sheet(lambda a, b, at=at: at(1 - a, b), seg, 8, 0)
    return C_.done()
def sash(D, y=1.055, wide=.052, side=.075, long=.26):
    """The apron's band, tied to a knot at the side, two ends hanging down."""
    k = D.k; on = many([D.made["shirt"], D.made["bib"]]); v = on["v"]; y0 = y * k; arm_ = np.r_[D.made["shirt"]["L"][:, 0], np.zeros(len(D.made["bib"]["v"]))]; q = v[(np.abs(v[:, 1] - y0) < .012) & (arm_ < .5)]; bd = TG[D.ARM[TG] < .4]; q = np.concatenate([q, D.P[bd][np.abs(D.P[bd][:, 1] - y0) < .02]]); c = np.array([0, (q[:, 2].max() + q[:, 2].min()) / 2]); d = q[:, [0, 2]] - c; th, r = np.arctan2(d[:, 0], d[:, 1]), np.linalg.norm(d, axis=1); N_ = 96; R = np.array([(lambda w: r[w].max() if w.any() else 0)(np.abs((th - i / N_ * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi) < .09) for i in range(N_)]); R = np.where(R == 0, R[R > 0].mean(), R)
    for _ in range(6): R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
    C_ = Lay(); prof = [(0, .0000), (-.001, .0020), (.06, .0045), (.25, .0040), (.42, .0058), (.60, .0042), (.80, .0060), (.95, .0040), (1.0, .0018), (1, .0000)]; rr = lambda f: np.interp((f / (2 * np.pi) % 1) * N_, np.arange(N_ + 1), np.r_[R, R[0]]); rs = np.random.RandomState(2); c1, c2 = rs.rand(2) * 6
    def ring(u, w): t, h = prof[int(round(w * 9))]; f = u * 2 * np.pi; rad = rr(f) + h + .0030 + .0012 * np.sin(9 * f + c1 + t * 5) * (0 < t < 1); return np.array([np.sin(f) * rad, y0 - wide * k / 2 + wide * k * t + .003 * np.sin(2 * f + c2), c[1] + np.cos(f) * rad])
    C_.sheet(ring, 96, 9, 0, closed=True); f = math.atan2(side, .13); K = np.array([np.sin(f) * (rr(f) + .010), y0, c[1] + np.cos(f) * (rr(f) + .010)]); O = np.array([np.sin(f), 0, np.cos(f)]); X = np.array([np.cos(f), 0, -np.sin(f)])
    def knot(u, w): a, b = u * 2 * np.pi, (w - .5) * np.pi; q = np.array([np.cos(b) * np.cos(a), np.sin(b), np.cos(b) * np.sin(a)]); return K + X * q[0] * .019 * (1 + .10 * np.sin(3 * a)) + np.array([0, q[1] * .021, 0]) + O * (q[2] * .012 + .004)
    C_.sheet(knot, 18, 8, 1, closed=True); hang_ = tree(dict(v=D.P[:N], f1=quads(BODY)))
    for l, dx, tw in ((long, -.018, .3), (long * .82, .022, -.25)):
        def tail(a, b, l=l, dx=dx, tw=tw): y_ = -.010 - l * k * a; w = .044 * k * (.45 + .55 * smooth(0, .25, a)); p = K + X * (dx * k * smooth(0, .4, a) + (b - .5) * w) + np.array([0, y_, 0]) + O * (.010 + .004 * np.sin(b * 6 + a * 3) * smooth(.05, .3, a)); q, n = lay_on(hang_, p, .030 * k); s_ = (p - q) @ n; return p + n * max(0, -s_)
        C_.sheet(tail, 8, 16, 1)
    return C_.done()
def skirt(D, y=1.055, hem=.60, wrap=2.35):
    """The apron's lower part: from the band round the hips, open behind."""
    k = D.k; y0, y1 = y * k, hem * k; ang = lambda v: np.abs(np.arctan2(v[:, 0], v[:, 2] - .0)); D_ = D
    def lead(v, L):
        r = v.copy()
        for j in np.where(Y(v) > y0 - .03)[0]: c, n, _, _ = D.skin.find_nearest(tuple(r[j])); c, n = np.array(c), np.array(n); r[j] += n * ((.0125 - (r[j] - c) @ n) * smooth(y0 - .03, y0 - .008, v[j, 1]))
        return [r, r]
    def tube(v, L): m = v[:, 1] < D.PEL - .02; q = v.copy(); cz = .012; d = np.stack([v[:, 0], v[:, 2] - cz], 1); r = np.linalg.norm(d, axis=1); want = .178 * k + .02 * smooth(D.PEL, y1, v[:, 1]); s = np.maximum(r, want * np.where(True, 1 / np.sqrt((d[:, 0] / r) ** 2 + (d[:, 1] / r / .82) ** 2), 1)); q[m, 0] = d[m, 0] / r[m] * s[m]; q[m, 2] = cz + d[m, 1] / r[m] * s[m]; return q
    # (a sheet round the hips, not two legs)
    nu, nv = 56, 34; a = np.linspace(-wrap, wrap, nu + 1); V = []
    for j in range(nv + 1):
        yy = y0 + (y1 - y0) * j / nv; bd = TG[D.ARM[TG] < .4]; sh_ = D.made["shirt"]; tl = sh_["v"][sh_["L"][:, 0] < .5]; w = np.r_[D.P[bd][np.abs(D.P[bd][:, 1] - yy) < .02], tl[np.abs(tl[:, 1] - yy) < .02]]; hx, hz0, hz1 = np.abs(w[:, 0]).max(), w[:, 2].min(), w[:, 2].max(); hx = max(hx, V[0][3] if V else 0) if j else hx
        for t in a: rx, rz = hx + .016 + .010 * j / nv, (hz1 - hz0) / 2 + .018 + .012 * j / nv; V.append((np.sin(t) * rx, yy, (hz0 + hz1) / 2 + np.cos(t) * rz, hx))
    V = np.array(V); top = V[:, 3].copy(); v = V[:, :3]; g = lambda j, i: j * (nu + 1) + i
    hips = [v[j * (nu + 1):(j + 1) * (nu + 1)] for j in range(nv + 1)]; big = np.maximum.accumulate(np.array([np.linalg.norm(h[:, [0, 2]] - [0, .012], axis=1) for h in hips]), axis=0)
    for j, h in enumerate(hips): d = h[:, [0, 2]] - [0, .012]; h[:, [0, 2]] = [0, .012] + d / np.linalg.norm(d, axis=1, keepdims=True) * big[j][:, None]
    f = np.array([[g(j, i), g(j + 1, i), g(j + 1, i + 1), g(j, i + 1)] for j in range(nv) for i in range(nu)]); w = np.repeat(np.linspace(0, 1, nv + 1), nu + 1); pin = smooth(.06, .02, w); r = lead(v, None)[1]; a_ = D.drape("skirt", v, f, pin, [v * .5 + r * .5, r], frames=80, bend=1.4, stiff=30, mass=.32, arms=False, body=[D.P], over=[(D.made["shirt"]["v"], D.made["shirt"]["f1"])], loose=np.full(len(v), .012)); f1, (r1, w1) = refine(f, [a_, w]); r = calm(r1, f1, 2, .4); arc = np.linspace(-wrap, wrap, nu + 1) * .17 * k; uv = np.stack([np.tile(arc, nv + 1), (np.repeat(np.linspace(0, 1, nv + 1), nu + 1)) * (y1 - y0)], 1); return dict(v=r, f=f, f1=f1, L=np.zeros((len(r), 3)), n=len(v), uv=uv, ft=f, piece=np.zeros(len(uv), int), own=np.arange(len(uv)))
# ================================================================ packed, as the main characters' (hero_pack.py), for hero-pack.ts
_src = open(__file__.rsplit("/", 1)[0] + "/hero_pack.py").read(); _pk = _src[_src.index("arrays, head = {}, {}"):_src.index("import importlib.util")]
def soften(v, f, w, n):
    E, c = edges_of(f); X, Y_ = np.concatenate([E[:, 0], E[:, 1]]), np.concatenate([E[:, 1], E[:, 0]]); d = np.maximum(np.bincount(X, minlength=len(v)), 1)[:, None]
    for _ in range(n): w = .5 * w + .5 * np.stack([np.bincount(X, w[Y_, j], len(v)) for j in range(w.shape[1])], 1) / d
    return w / w.sum(1, keepdims=True)
def hang_on(D, n, c):
    """The bones of what is laid on: those of the shirt or the body under it."""
    v = c["v"]; I = {b: i for i, b in enumerate(BONES)}; w = np.zeros((len(v), len(BONES)))
    if n == "cuffs": w[v[:, 0] > 0, I["lowerarm_l"]] = 1; w[v[:, 0] <= 0, I["lowerarm_r"]] = 1; return w
    sh = D.made.get("shirt"); trunk = sh["L"][:, 0] < .5 if sh else None
    if n in ("collar", "straps", "bib", "sash") and sh: d, i = cKDTree(sh["v"][trunk]).query(v, 9); x = 1 / (d ** 2 + 2e-4); w = (sh["w"][trunk][i] * x[..., None]).sum(1) / x.sum(1, keepdims=True)
    else: g = TG[D.ARM[TG] < .4]; d, i = cKDTree(D.P[g]).query(v, 24); x = 1 / (d ** 2 + 1e-3); w = (D.WB[g][i] * x[..., None]).sum(1) / x.sum(1, keepdims=True)
    legs = [i for i, b in enumerate(BONES) if b.split("_")[0] in ("thigh", "calf", "foot", "ball")]
    if n != "skirt": w[:, 0] += w[:, legs].sum(1); w[:, legs] = 0
    w[:, I["head"]] = 0; return soften(v, c["f1"], w, 60 if n == "skirt" else 10)
def tuck(D, cuff=1.17, room=.010):
    """A sleeve's end goes into its cuff: whatever is as far down the arm as the cuff lies inside it."""
    sh = D.made["shirt"]; L = sh["L"]; v = sh["v"]
    for s_, k in (("l", 1), ("r", -1)):
        a, ax, ln, e1, e2, R = D.arm_round(s_, cuff - 1, raised=False, wide=.024); end = (cuff - 1) * ln + .006; m = np.where((L[:, 0] > .5) & (sh["side"] * k > 0) & (L[:, 1] > 1.06))[0]; q = v[m] - a; z = q @ ax; rad = q - np.outer(z, ax); r = np.linalg.norm(rad, axis=1); n = rad / np.maximum(r, 1e-6)[:, None]; t = smooth(end - .064, end - .047, z) * smooth(1.06, 1.17, L[m, 1]); lim = R(np.arctan2(rad @ e2, rad @ e1)) + room - .0050; r2 = np.where(r > lim, r + (lim - r) * t, r); z2 = np.minimum(z, end - .002); v[m] = a + np.outer(z2, ax) + n * r2[:, None]
def settle(D):
    """All that was laid on in the stance is hung on its bones and taken back to the resting body."""
    for n, c in D.made.items(): c["w"] = c["w"] if "w" in c else hang_on(D, n, c); c["pv"] = c["v"] @ D.C[:, :3].T + D.C[:, 3]; c["bv"] = D.unpose(c["pv"], c["w"])
def packed(D, path, looks_):
    """`looks_`: for each garment its colour, its fabric (hero-wear.ts F), how thick its edges are, which seams it has."""
    ns = {"np": np, "gzip": gzip, "json": json}; exec(_pk, ns); quant, planes, back, wts, tidy, edges, put, zig, arrays, head = (ns[k] for k in ("quant", "planes", "back", "wts", "tidy", "edges", "put", "zig", "arrays", "head")); cl, M = {}, D.made; W_ = {n: c["w"] for n, c in M.items()}; soup = [(c["pv"], c["f1"]) for c in M.values()]
    all_ = many([dict(v=v, f1=f) for v, f in soup] + [dict(v=D.PP[:N], f1=quads(BODY))]); T = tree(all_); cloth = tree(many([dict(v=v, f1=f) for v, f in soup])); ii = np.arange(40) + .5; ph = ii * 2.39996; rr = np.sqrt(ii / 40); HE = np.stack([rr * np.cos(ph), rr * np.sin(ph), np.sqrt(1 - ii / 40)], 1)
    def light(p, n):
        a = np.where(np.abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); x = np.cross(a, n); x /= np.linalg.norm(x, axis=1, keepdims=True); y = np.cross(n, x); o = np.zeros(len(p))
        for i in range(len(p)):
            q = Vector(p[i] + n[i] * .0025); e = 0.
            for h in HE: r = T.ray_cast(q, Vector(x[i] * h[0] + y[i] * h[1] + n[i] * h[2]), .30)[3]; e += 1. if r is None else (r / .30) ** .6 * .85
            o[i] = e / 40
        return o
    for k, c in M.items():
        f, n, fine, uv, ft, piece, w = np.array(c["f"]), c["n"], c["bv"], c["uv"], np.array(c["ft"]), c["piece"].copy(), W_[k]
        # (every piece faces away from the body, the inside of a collar towards the neck)
        pc = piece[ft[:, 0]]; mid = c["pv"][:n][f].mean(1); fn = np.cross(c["pv"][f[:, 2]] - c["pv"][f[:, 0]], c["pv"][f[:, 3]] - c["pv"][f[:, 1]]); near = np.array([D.skinP.find_nearest(tuple(x))[0] for x in mid]); side = (np.sign(((mid - near) * fn).sum(1)) * np.linalg.norm(fn, axis=1))
        if k == "cuffs": side = np.abs(side)
        for q in np.unique(pc):
            m = pc == q
            if (side[m].sum() < 0) != (q in c.get("inward", ())): f[m] = f[m][:, ::-1]; ft[m] = ft[m][:, ::-1]
        # (three-cornered faces end in the same point twice)
        for a in (f, ft): t = a[:, 0] == a[:, 1]; a[t] = a[t][:, [1, 2, 3, 3]]
        e, em = edges(f); order, vo, m = tidy(f, n, piece[ft[:, 0]]); f2 = m[f[order]]; n2 = len(vo); e2, _ = edges(f2); mp = np.concatenate([vo, [n + em[(min(vo[a], vo[b]), max(vo[a], vo[b]))] for a, b in e2], n + len(e) + order]).astype(int)
        o0, _ = edges(np.asarray(c["f"])); at0 = {q: i for i, q in enumerate(o0)}; mp[n2:n2 + len(e2)] = [n + at0[(min(vo[a], vo[b]), max(vo[a], vo[b]))] for a, b in e2]  # (the finer points keep the numbers they were made with)
        fine2 = fine[mp]; v = fine2[:n2]; ff, (r,) = refine(f2, [v]); nn = nrm(r, ff); d = ((fine2 - r) * nn).sum(1); st = max(np.percentile(np.abs(d), 99.8) / 40, 2.5e-5)
        t2 = ft[order]; u = t2.ravel(); _, i0 = np.unique(u, return_index=True); to = u[np.sort(i0)]; mt = -np.ones(len(uv), int); mt[to] = np.arange(len(to)); wv = w[mp][:n2]; pv = c["pv"][mp]; pn = nrm(pv, ff)
        quant(k, v, 13); cf = back(f2); planes(k + "_f", cf); planes(k + "_t", zig(back(mt[t2]) - cf)); quant(k + "_uv", uv[to], 11); put(k + "_p", piece[to] % 250, "uint8"); wts(k, wv, 3); put(k + "_d", np.clip(np.round(d / st), -127, 127), "int8"); o1 = light(pv[:n2], pn[:n2]); put(k + "_ao", np.round(np.clip(o1 * 1.06, 0, 1) * 63) * 4, "uint8"); cl[k] = dict(n=n2, d=float(st)); print(f"  {k}: {n2} points, light {o1.mean():.2f}", flush=True)
    # the skin nobody sees under all this
    Zt = np.load(f"{WORK}/template.npz"); net = Zt["net"]; hid = np.zeros(len(D.P), bool); bn = nrm(D.PP[:N], quads(BODY)); cone = np.array([[0, 0, 1.]] + [[.75 * np.cos(a), .75 * np.sin(a), .66] for a in np.arange(6) * np.pi / 3]); ok = (D.HEAD[:N] < .3) & (D.P[:N, 1] > D.PEL - .05)
    for i in np.where(ok)[0]: n = bn[i]; a = np.array([0, 1., 0]) if abs(n[1]) < .9 else np.array([1., 0, 0]); x = np.cross(a, n); x /= np.linalg.norm(x); y = np.cross(n, x); hid[i] = all(cloth.ray_cast(Vector(D.PP[i] - n * .002), Vector(x * h[0] + y * h[1] + n * h[2]), .16)[0] is not None for h in cone)
    put("hid", np.packbits(hid[net]), "uint8"); print("  skin points hidden", int(hid.sum()))
    info = dict(bones=BONES, parents=PAR, cloth=cl, looks=looks_, pose=[[round(float(x), 5) for x in m.ravel()] for m in D.pose[:22]], points=len(net), arrays={}); off = 0; blobs = []
    for nm, (raw, n, t) in arrays.items(): info["arrays"][nm] = [off, n, t]; blobs.append(raw); off += len(raw)
    info["arrays"].update(head); h = json.dumps(info, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); z = gzip.compress(len(h).to_bytes(4, "little") + h + b"".join(blobs), 9); open(path, "wb").write(z); print(os.path.basename(path), len(z))
def looks(D, path, posed=False, at=(0, 35, 180), dist=3, wide=.80, y=1.22):
    """Quick pictures of what is made so far (for building): on the resting body, or in their stance."""
    import cv2; sys.path.insert(0, "/home/claude/src3d/mp"); import show; C = dict(shirt=(.78, .72, .62), collar=(.80, .74, .64), cuffs=(.80, .74, .64), bib=(.030, .10, .085), straps=(.030, .10, .085), sash=(.030, .10, .085), skirt=(.030, .10, .085)); out = []; P = D.PP if posed else D.P
    for frm in at:
        s = show.setup(620, 760, 10); show.head(s, P, brow=(0, 0, 0)) if not posed else None; show.mesh(s, "body", zup(P[:N]), BODY, show.mat("sk", .5, (.42, .19, .095)), sub=1)
        for n, c in D.made.items(): v = (c.get("pv") if c.get("pv") is not None else D.posed(c["v"], c["w"]) if "w" in c else None) if posed else c["v"]; v is not None and show.mesh(s, n, zup(v), [list(dict.fromkeys(q)) for q in np.asarray(c["f1"]).tolist()], show.mat(n, .85, C.get(n, (.3, .3, .35))), sub=0)
        ey = np.array([0, y * D.k, .1 + (.13 if posed else 0)]); show.light(s, ey); show.shoot(s, ey, "/tmp/w.png", dist=dist, wide=wide, dy=0, frm=frm); out.append(cv2.imread("/tmp/w.png"))
    cv2.imwrite(path, np.concatenate(out, 1))

# ================================================================ dressing somebody by their list
CUT = 1  # (one more when the way of cutting, draping or laying on changes in general: everything is made anew then)
SEWN = ("shirt", "jacket")  # (cut and draped round the body while the arms come down; all the rest is laid on afterwards)
def dressed(who_, out, fresh=()):
    """Everything on `who_`'s list (WEAR in cast_people.py: garment, what is particular about it, colour and fabric), one after the other. What has not changed since
    the last time is taken from WORK."""
    import hashlib, inspect, pickle
    from cast_people import WEAR
    pf = f"{WORK}/{who_}-pose.json"; pose = json.load(open(pf)) if os.path.exists(pf) else None; pose or print("  no pose yet (cast_pose.mjs): as they stand at rest"); D = Dresser(who_, pose); L = WEAR[who_]; store = f"{WORK}/{who_}-made.pkl"; old = pickle.load(open(store, "rb")) if os.path.exists(store) else {}; new = {}; code = lambda *f: "".join(inspect.getsource(x) for x in f); sig = hashlib.md5((str(CUT) + repr(CAST[who_]) + repr(pose)).encode()).hexdigest(); laid = False; looks_ = {}
    def made(n, fn, key):
        o = old.get(n)
        if o and o[0] == key and n not in fresh: c = o[1]; print(f"  {n}: as it was", flush=True)
        else: t = time.time(); c = fn(); print(f"  {n}: {len(c['v'])} points, {time.time() - t:.0f} s", flush=True)
        new[n] = (key, {k: np.array(v) if isinstance(v, np.ndarray) else v for k, v in c.items()}); D.made[n] = c
    for n, how, look in L:
        f = globals()[n]; sig = hashlib.md5((sig + n + repr(how) + code(f)).encode()).hexdigest()
        if n not in SEWN and not laid: laid = True; D.take_stance(); tuck(D)
        if n == "shirt": D.neckline(how)
        made(n, lambda: f(D, **how), sig); c, fab, *more = look.split(); looks_[n] = dict(c=c, fab=fab, thick=next((float(x) for x in more if x != "fine"), 0), **({"fine": True} if "fine" in more else {}))
    laid or D.take_stance(); pickle.dump({**old, **new}, open(store, "wb")); settle(D); packed(D, f"{out}/{who_}-wear.bin", looks_); np.savez(f"{WORK}/{who_}-wear.npz", names=np.array(list(D.made)), **{n + "_v": c["bv"] for n, c in D.made.items()}, **{n + "_f": np.asarray(c["f1"]) for n, c in D.made.items()}); return D
if __name__ == "__main__" and len(sys.argv) > 3:
    WORK = sys.argv[2]; at = os.environ.get("LOOK")  # LOOK=file.jpg: a quick picture, too; FRESH=bib,sash: these anew in any case
    for w in sys.argv[3:]:
        t = time.time(); print(w, flush=True); D = dressed(w, sys.argv[1], (os.environ.get("FRESH") or "").split(","))
        if at: looks(D, at if len(sys.argv) == 4 else at.replace(".", f"-{w}."))
        print(f"  {w}: {time.time() - t:.0f} s", flush=True)
