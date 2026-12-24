"""For the town's animals (life.py): bodies out of round pieces that flow into each other, each piece belonging to a bone. From them come
the skin (a net of triangles, coarser ones for afar), how it follows the bones, how dark it is in its folds, which way the coat lies.
x = to its left, y = up, z = ahead, metres; `mir` makes a piece for both sides (bones "legL" -> "legR")."""
import numpy as np
from skimage import measure

F = np.float32
def v(*a): return np.array(a, F)
def nrm(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)

class Piece:
    def __init__(s, kind, bone, k, sub, skin, flow, fur, inv=None): s.kind, s.bone, s.k, s.sub, s.skin, s.flow, s.fur, s.inv = kind, bone, k, sub, skin, flow, fur, inv
class Cone(Piece):
    """From a to b, ra and rb thick; `flat`: (sx, sy, sz) how much thinner it is across x, y, z than round."""
    def __init__(s, a, b, ra, rb, flat, *r): super().__init__(*r); s.a, s.b, s.ra, s.rb, s.flat = np.array(a, F), np.array(b, F), ra, rb, np.array(flat, F)
    def d(s, p):
        q, f = (p - s.a) / s.flat, float(s.flat.min()); ab = (s.b - s.a) / s.flat; L = max(float(ab @ ab), 1e-9); t = np.clip((q @ ab) / L, 0, 1); return (np.linalg.norm(q - t[:, None] * ab, axis=1) - (s.ra + (s.rb - s.ra) * t)) * f
    def box(s): r = max(s.ra, s.rb) * s.flat; return np.minimum(s.a, s.b) - r, np.maximum(s.a, s.b) + r
class Ell(Piece):
    """An egg: middle, half its size, turned by rx, ry, rz (radians)."""
    def __init__(s, c, r, rot, *q):
        super().__init__(*q); s.c, s.r = np.array(c, F), np.array(r, F); a, b, g = rot; X = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]]); Z = np.array([[np.cos(g), -np.sin(g), 0], [np.sin(g), np.cos(g), 0], [0, 0, 1]]); s.R = (Y @ X @ Z).astype(F)
    def d(s, p): q = (p - s.c) @ s.R; k0 = np.linalg.norm(q / s.r, axis=1); k1 = np.linalg.norm(q / (s.r * s.r), axis=1); return np.where(k0 < 1e-4, -s.r.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-9))
    def box(s): r = np.abs(s.R) @ s.r; return s.c - r, s.c + r

class Body:
    """One closed skin. `name`: for the parts of a mouth that only touch each other make a Body each."""
    def __init__(s, step=0.004, lod=1.0): s.P, s.step, s.lod, s.o = [], step, lod, dict(k=0.02, skin=0, flow=(0, -0.3, -1), fur=1.0)
    def set(s, **o): s.o = {**s.o, **o}
    def _add(s, make, bone, o):
        q = {**s.o, **o}; mir = q.pop("mir", False)
        for m in ([1, -1] if mir else [1]):
            b = bone if m > 0 else bone.replace("L", "R") if bone.endswith("L") or "L_" in bone else bone; fl = np.array(q["flow"], F) * [m, 1, 1]; s.P.append(make(m, (0, b, q["k"], q.get("sub", False), q["skin"], fl, q["fur"])))
    def cone(s, bone, a, b, ra, rb=None, flat=(1, 1, 1), **o): s._add(lambda m, r: Cone([a[0] * m, a[1], a[2]], [b[0] * m, b[1], b[2]], ra, ra if rb is None else rb, flat, *r), bone, o); return s
    def ell(s, bone, c, r, rot=(0, 0, 0), **o): s._add(lambda m, q: Ell([c[0] * m, c[1], c[2]], r, (rot[0], rot[1] * m, rot[2] * m), *q), bone, o); return s
    def chain(s, bones, pts, rs, flat=(1, 1, 1), **o):
        for i in range(len(pts) - 1): s.cone(bones[min(i, len(bones) - 1)], pts[i], pts[i + 1], rs[i], rs[i + 1], flat, **o)
        return s
    def field(s, p, who=False):
        """How far from the skin; `who`: also each piece's own distance."""
        d = np.full(len(p), 9, F); each = np.full((len(s.P), len(p)), 9, F) if who else None
        for i, q in enumerate(s.P):
            lo, hi = q.box(); m = np.all((p > lo - q.k - 0.03) & (p < hi + q.k + 0.03), axis=1) if not who else np.ones(len(p), bool)
            if not m.any(): continue
            e = q.d(p[m]).astype(F); w = d[m]; k = max(q.k, 1e-5)
            if who: each[i, m] = e
            if q.sub: h = np.maximum(k - np.abs(w + e), 0) / k; d[m] = np.maximum(w, -e) + h * h * k * 0.25
            else: h = np.maximum(k - np.abs(w - e), 0) / k; d[m] = np.minimum(w, e) - h * h * k * 0.25
        return (d, each) if who else d
    def net(s):
        lo = np.min([q.box()[0] for q in s.P if not q.sub], axis=0) - s.step * 4; hi = np.max([q.box()[1] for q in s.P if not q.sub], axis=0) + s.step * 4; B = 8; n = (np.ceil((hi - lo) / s.step / B).astype(int) + 1) * B; G = np.full(n + 1, 9, F)
        c = np.stack(np.meshgrid(*[np.arange(0, m, B) for m in n], indexing="ij"), -1).reshape(-1, 3); mid = lo + (c + B / 2) * s.step; near = np.abs(s.field(mid.astype(F))) < s.step * B * 1.15; far = s.field(mid.astype(F)); off = np.stack(np.meshgrid(*[np.arange(B + 1)] * 3, indexing="ij"), -1).reshape(-1, 3)
        for q, f in zip(c[~near], far[~near]): G[q[0]:q[0] + B + 1, q[1]:q[1] + B + 1, q[2]:q[2] + B + 1] = np.sign(f) * s.step * 4
        C = c[near]
        for i in range(0, len(C), 400):
            b = C[i:i + 400]; idx = (b[:, None] + off[None]).reshape(-1, 3); G[idx[:, 0], idx[:, 1], idx[:, 2]] = s.field((lo + idx * s.step).astype(F))
        V, f, _, _ = measure.marching_cubes(G, 0.0); V = (lo + V * s.step).astype(F)
        for _ in range(2): V = V - s.normal(V) * s.field(V)[:, None]
        return V, f[:, ::-1].astype(np.int64) if s._inside(V, f) else f.astype(np.int64)
    def _inside(s, V, f): a, b, c = V[f[:, 0]], V[f[:, 1]], V[f[:, 2]]; return np.mean(np.sum(np.cross(b - a, c - a) * s.normal((a + b + c) / 3), 1)) < 0
    def normal(s, p, e=0.0012): return nrm(np.stack([s.field(p + v(*[e if j == i else 0 for j in range(3)])) - s.field(p - v(*[e if j == i else 0 for j in range(3)])) for i in range(3)], 1))

def reduce(V, f, n, keep=None):
    """Fewer triangles; `keep`: 0 to 1, how much each point should rather stay."""
    import bpy
    if len(f) <= n: return V, f
    me = bpy.data.meshes.new("a"); me.from_pydata(V.tolist(), [], f.tolist()); me.update(); ob = bpy.data.objects.new("a", me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new("d", "DECIMATE"); m.ratio = n / len(f); m.use_collapse_triangulate = True
    if keep is not None:
        g = ob.vertex_groups.new(name="k")
        for lv in range(1, 11): ix = np.nonzero(np.round(np.clip(keep, 0, 1) * 10) == lv)[0].tolist(); (g.add(ix, lv / 10, "REPLACE") if ix else None)
        m.vertex_group = "k"; m.invert_vertex_group = True; m.vertex_group_factor = 1.0
    dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg).to_mesh(); W = np.empty(len(e.vertices) * 3, F); e.vertices.foreach_get("co", W); e.calc_loop_triangles(); t = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get("vertices", t); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return W.reshape(-1, 3), t.reshape(-1, 3).astype(np.int64)

class Skin:
    """Points with all they need: place, normal, bones and weights, folds' shade, coat's way and length, kind of surface."""
    def __init__(s, P, N, I, B, W, O, D, L, K, U=None): s.P, s.N, s.I, s.B, s.W, s.O, s.D, s.L, s.K, s.U = P, N, I, B, W, O, D, L, K, np.zeros((len(P), 2), F) if U is None else U
    @staticmethod
    def join(a):
        o = np.cumsum([0] + [len(q.P) for q in a]); return Skin(*[np.concatenate([getattr(q, k) + (o[i] if k == "I" else 0) for i, q in enumerate(a)]) for k in "PNIBWODLKU"])

def dress(body, V, f, bones, soft=0.02, others=()):
    """The net with what belongs to it, from the pieces near each point."""
    _, E = body.field(V, True); N = body.normal(V); nb = len(bones); pos = [i for i, q in enumerate(body.P) if not q.sub]; X = np.exp(-np.maximum(E[pos], -0.004) / soft); X /= np.maximum(X.sum(0), 1e-12)
    W = np.zeros((nb, len(V)), F); D = np.zeros((len(V), 3), F); L = np.zeros(len(V), F)
    for w, i in zip(X, pos): q = body.P[i]; W[bones.index(q.bone)] += w; D += w[:, None] * nrm(q.flow); L += w * q.fur
    # (which surface: the piece that is nearest)
    A = E.copy()
    for i, q in enumerate(body.P):
        if q.sub: A[i] = np.where(np.abs(E[i]) < body.step * .45, -0.5, 9) if q.skin else 9
    K = np.array([q.skin for q in body.P])[A.argmin(0)]; D = nrm(D - N * np.sum(D * N, 1, keepdims=True)); T = np.argsort(-W, axis=0)[:3].T; w3 = np.take_along_axis(W.T, T, 1); w3 /= w3.sum(1, keepdims=True); O = np.ones(len(V), F)
    for b in (body, *others):
        for h, k in ((0.004, 5), (0.01, 9), (0.022, 9), (0.045, 6), (0.09, 2.6)): O -= np.clip(h - b.field(V + N * h), 0, h * 1.6) * k
    return Skin(V, N, f, T.astype(np.uint8), w3, np.clip(O, 0.12, 1), D, L, K.astype(np.uint8))

def sheet(rows, bone, kind, fur=0.0, thick=0.0, uv=True, flow=None, two=True):
    """A thin piece (ear, feather, wing) through rows of points: both sides; `bone`: a name's number, or a list of (number, number, weight) for each row."""
    R = np.array(rows, F); m, n = R.shape[:2]; du = np.gradient(R, axis=1); dv = np.gradient(R, axis=0); N = nrm(np.cross(du, dv).reshape(-1, 3)); P = R.reshape(-1, 3); I = []
    for j in range(m - 1):
        for i in range(n - 1): q = j * n + i; I += [[q, q + 1, q + n], [q + 1, q + n + 1, q + n]]
    I = np.array(I); U = np.stack(np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m)), -1).reshape(-1, 2).astype(F); B = np.zeros((m * n, 3), np.uint8); W = np.zeros((m * n, 3), F); W[:, 0] = 1
    if np.isscalar(bone): B[:] = bone
    else:
        for j, (a, b, w) in enumerate(bone): B[j * n:(j + 1) * n] = [a, b, a]; W[j * n:(j + 1) * n] = [1 - w, w, 0]
    D = nrm(dv.reshape(-1, 3)) if flow is None else np.broadcast_to(nrm(np.array(flow, F)), P.shape); mk = lambda s, t: Skin(P + N * s * t, N * s, I if s > 0 else I[:, ::-1], B, W, np.ones(len(P), F) * (1 if s > 0 else 0.8), D, np.full(len(P), fur, F), np.full(len(P), kind, np.uint8), U); return Skin.join([mk(1, thick / 2), mk(-1, thick / 2)]) if two else mk(1, 0)
def ball(c, r, bone, kind, n=10, squash=(1, 1, 1), look=(0, 0, 1)):
    """An eye: `look`: where its pupil points (U: 0 at the middle of the pupil, 1 behind)."""
    a = nrm(np.array(look, F)); u = nrm(np.cross(a, [0, 1, 0.01])); w = np.cross(u, a); P, N, U = [], [], []
    for j in range(n + 1):
        t = np.pi * j / n
        for i in range(2 * n + 1): g = np.pi * i / n; d = a * np.cos(t) + (u * np.cos(g) + w * np.sin(g)) * np.sin(t); P.append(np.array(c) + d * r * np.array(squash)); N.append(d); U.append([j / n, i / (2 * n)])
    I = [];
    for j in range(n):
        for i in range(2 * n): q = j * (2 * n + 1) + i; I += [[q, q + 2 * n + 1, q + 1], [q + 1, q + 2 * n + 1, q + 2 * n + 2]]
    P, N, I = np.array(P, F), nrm(np.array(N, F)), np.array(I); x = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); I = I[np.linalg.norm(x, axis=1) > 1e-12]; x = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); I = I if np.sum(x * N[I[:, 0]]) > 0 else I[:, ::-1]; k = len(P); W = np.zeros((k, 3), F); W[:, 0] = 1
    return Skin(P, N, I, np.full((k, 3), bone, np.uint8), W, np.ones(k, F), np.tile(v(0, 0, 1), (k, 1)), np.zeros(k, F), np.full(k, kind, np.uint8), np.array(U, F))
