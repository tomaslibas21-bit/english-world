"""The townspeople's clothes, made as the main characters' are (hero_wear.py): cut from a smooth suit round the raised arms, sewn, and
draped over each one's own body by Blender's cloth simulation while the arms come down, and once more while they sit down, so that a
lap, a knee and an elbow have the folds they have in life. Collars, bands, belts, aprons are laid on what is worn afterwards.
folk.py calls `dress(F, how)`; F: folk_body.py's Figure, how: "up" or "sit"."""
import bpy, bmesh, math, time, numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from scipy.spatial import cKDTree
from folk_body import *
zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); yup = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1); Y = lambda v: v[:, 1]; quads = lambda fs: np.array([list(f) + [f[-1]] if len(f) == 3 else list(f) for f in fs]); bare = lambda f: [list(dict.fromkeys(int(i) for i in q)) for q in f]
def fresh(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(name, v, f): me = bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v], [], bare(f)); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def evaluated(o): d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", v); f = [list(p.vertices) for p in me.polygons]; e.to_mesh_clear(); return v.reshape(-1, 3), f
def normal(v, f): t = mesh("n", v, f); n = np.empty(len(v) * 3); t.data.vertices.foreach_get("normal", n); bpy.data.objects.remove(t); return n.reshape(-1, 3)
def tree(v, f): return BVHTree.FromPolygons([tuple(x) for x in v], bare(f))
def lay_on(T, x, off): c, n, _, _ = T.find_nearest(tuple(x)); c, n = np.array(c), np.array(n); return x + n * (off - (x - c) @ n), n
def edges_of(f): f = np.asarray(f); a = np.concatenate([f[:, i] for i in range(4)]); b = np.concatenate([f[:, (i + 1) % 4] for i in range(4)]); ok = a != b; return np.unique(np.sort(np.c_[a[ok], b[ok]], 1), axis=0, return_counts=True)
def near_mean(v, X, Yy, n): d = np.maximum(np.bincount(X, minlength=n), 1); return np.stack([np.bincount(X, v[Yy, j], n) for j in range(v.shape[1])], 1) / d[:, None]
def calm(v, f, n, k=.35):
    """Takes the fine tremble out of draped cloth, its edges along themselves."""
    E, c = edges_of(f); rim = np.zeros(len(v), bool); rim[E[c == 1].ravel()] = True; X, Yy, C2 = np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]], np.r_[c, c]; use = ~rim[X] | (C2 == 1); X, Yy = X[use], Yy[use]; has = np.bincount(X, minlength=len(v)) > 0
    for i in range(n * 2): v = np.where(has[:, None], v + (near_mean(v, X, Yy, len(v)) - v) * (k if i % 2 == 0 else -k * 1.04), v)
    return v
def trim(v, f, n):
    """Open edges run on smoothly; what lies next to them goes along."""
    E, c = edges_of(f); R = E[c == 1]; x, y = np.r_[R[:, 0], R[:, 1]], np.r_[R[:, 1], R[:, 0]]; d = np.bincount(x, minlength=len(v)); on = d == 2; w = v.copy()
    for i in range(n * 2): w = np.where(on[:, None], w + (near_mean(w, x, y, len(v)) - w) * (.5 if i % 2 == 0 else -.52), w)
    mv = w - v; X, Yy = np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]]
    for _ in range(3): mv = np.where(d[:, None] > 0, mv, near_mean(mv, X, Yy, len(v)) * .8)
    return v + mv
def press(v, f, trees, which=lambda p: True, deep=.050, n=18, once=0):
    """Hems are sewn double and pressed: they run on smoothly, and what is near them lies flat. `trees`: what is under the cloth, with how far it stays off; `which`: the open edges it is about (their points)."""
    R = [r for r in rings(f) if which(v[r])]
    if not R: return v
    E, _ = edges_of(f); X, Yy = np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]]; v = v.copy(); every = np.concatenate(R); d = cKDTree(v[every]).query(v)[0]; w = smooth(deep, .010, d)[:, None] * .62; rim = np.zeros(len(v), bool); rim[np.concatenate(rings(f))] = True; w[rim] = 0
    for i in range(n):
        for r in R:
            p = v[r]
            if i < 14:
                for c in (.5, -.53, .5): p = p + ((np.roll(p, 1, 0) + np.roll(p, -1, 0)) / 2 - p) * c
            v[r] = p
        v = v + (near_mean(v, X, Yy, len(v)) - v) * w
        if i % 5 == 4 or i == n - 1:
            on = np.where(d < deep * 1.4)[0]
            for T, gap in trees: v[on] = clear(v[on], T, gap)
    return v
def unstretch(v, f, rest, most=1.30, n=80):
    """No thread gets longer than cloth can be: a point that flew off comes back to its neighbours."""
    E, _ = edges_of(f); a, b = E[:, 0], E[:, 1]; l0 = np.linalg.norm(rest[a] - rest[b], axis=1) * most + 1e-4; v = v.copy()
    for _ in range(n):
        d = v[b] - v[a]; l = np.linalg.norm(d, axis=1); o = l > l0
        if not o.any(): break
        m = d[o] * ((l[o] - l0[o]) / l[o] * .5)[:, None]; mv = np.zeros_like(v); c = np.zeros(len(v)); np.add.at(mv, a[o], m); np.add.at(mv, b[o], -m); np.add.at(c, a[o], 1); np.add.at(c, b[o], 1); v += mv / np.maximum(c, 1)[:, None] * 1.4
    return v
def clear(v, T, gap=.0022, deep=.035):
    """What came too near the skin, or under it, is lifted off."""
    r = v.copy()
    for i, x in enumerate(v):
        h, n, _, d = T.find_nearest(tuple(x), deep)
        if h is None: continue
        h, n = np.array(h), np.array(n); q = (x - h) @ n
        if q < gap: r[i] = x + n * (gap - q)
    return r
def rings(f, least=5):
    """The open edges as rings of points in order, each with its cloth on the left."""
    f = np.asarray(f); go = {}; seen = set()
    for i in range(4):
        for a, b in zip(f[:, i].tolist(), f[:, (i + 1) % 4].tolist()):
            if a != b: seen.add((a, b))
    for a, b in seen:
        if (b, a) not in seen: go[a] = b
    out, left = [], set(go)
    while left:
        a = left.pop(); r = [a]; b = go.get(a)
        while b is not None and b != r[0] and b in left: left.discard(b); r.append(b); b = go.get(b)
        if len(r) > least: out.append(np.array(r))
    return out

def shut(g, most=.075):
    """Tiny holes, left where two cuts meet, are closed."""
    v, f, ft = g["v"], np.asarray(g["f"]), np.asarray(g["ft"]); place = {}
    for i, a in enumerate(g["own"].tolist()): place.setdefault(a, i)
    more, mt = [], []
    for r in rings(f, 2):
        if np.linalg.norm(v[r] - np.roll(v[r], 1, 0), axis=1).sum() > most: continue
        for i in range(1, len(r) - 1): q = [r[0], r[i + 1], r[i], r[i]]; more.append(q); mt.append([place[int(a)] for a in q])
    return dict(g, f=np.concatenate([f, more]), ft=np.concatenate([ft, mt])) if more else g
KEEP = [None]  # (a folder: finished drapings are kept there, so that hair, collars or hems can be changed without waiting for the cloth again)
def kept(make, *what, **more):
    """What `make()` gives, from the folder if the same was draped before."""
    if not KEEP[0]: return make()
    import hashlib, os, pickle
    h = hashlib.sha1()
    def feed(x):
        if isinstance(x, np.ndarray): h.update(np.ascontiguousarray(np.round(x, 6) if x.dtype.kind == "f" else x).tobytes())
        elif isinstance(x, (list, tuple)): [feed(y) for y in x]
        else: h.update(repr(x).encode())
    feed(what); feed(sorted(more.items())); p = f"{KEEP[0]}/{h.hexdigest()}.pkl"
    if os.path.exists(p): return pickle.load(open(p, "rb"))
    r = make(); os.makedirs(KEEP[0], exist_ok=True); pickle.dump(r, open(p + "~", "wb")); os.replace(p + "~", p); return r
class Tailor:
    """Somebody to be dressed, and what they wear so far (`made`: name -> v, f, L (arm, how far along it, leg), uv, look)."""
    def __init__(s, F, how):
        s.F, s.how, s.k, s.man = F, how, F.k, F.man; s.P0, J0 = F.raised, F.J0; s.J0 = J0; s.PEL, s.NECK, s.SH, s.KNEE, s.ANK = F.PEL, F.NECK, F.SH, F.KNEE, F.ANK; s.made = {}; s.order = []
        def along(p, a, b): a, b = J0[a], J0[b]; d = b - a; return ((p - a) @ d) / (d @ d)
        W, names, P0 = F.W, F.names, s.P0; up = np.where(P0[:, 0] > 0, along(P0, "upperarm_l", "lowerarm_l"), along(P0, "upperarm_r", "lowerarm_r")); fo = np.where(P0[:, 0] > 0, along(P0, "lowerarm_l", "hand_l"), along(P0, "lowerarm_r", "hand_r")); w = F.W[:, [i for i, b in enumerate(BONES) if b.split("_")[0] in ("lowerarm", "hand", *FINGERS)]].sum(1); s.ARM, s.LEG = F.ARM, F.LEG; s.ARMT = np.where(w > .02, np.where(fo > 0, 1 + fo, np.minimum(up, 1)), np.minimum(up, 1.0)); s.steps = F.steps()
        # the body as something to fall on: hands and head out of the way
        s.col = [q for q in BODY if max(F.HAND[j] for j in q) < .5 and max(F.HEAD[j] for j in q) < .6]
    axis = lambda s, v: np.hypot(v[:, 0], (v[:, 2] - s.NECK[2] + .004) * .95)
    front = lambda s, v: v[:, 2] - s.NECK[2] - .004
    back = lambda s, v: smooth(-.02, -.06, v[:, 2] - s.NECK[2])
    def neck_edge(s, wide, deep, nape):
        """A round neckline, as one cuts it: an oval seen from above, `wide` from the middle to the side, in front where the chest is `deep` under the neck's joint, behind `nape` under it. Returns how far outside of it a point is (m)."""
        P, NK = s.P0[:N], s.NECK; r = P[(np.abs(P[:, 1] - NK[1]) < .012) & (s.ARM[:N] < .2) & (np.hypot(P[:, 0], P[:, 2] - NK[2]) < .13)]; cz = (r[:, 2].min() + r[:, 2].max()) / 2; T = tree(P, BODY); wide = max(wide, np.abs(r[:, 0]).max() + .008); zf = T.ray_cast(Vector((0, NK[1] - deep, cz + .4)), Vector((0, 0, -1)))[0][2] + .0065; zb = T.ray_cast(Vector((0, NK[1] - nape, cz - .4)), Vector((0, 0, 1)))[0][2] - .0065; s.neck_c = np.array([0, NK[1], cz])
        def field(v):
            z = v[:, 2] - cz; b = np.where(z > 0, zf - cz, cz - zb); q = (np.abs(v[:, 0] / wide) ** 2.2 + np.abs(z / b) ** 2.2) ** (1 / 2.2); r = np.where(v[:, 1] > NK[1] - deep - .04, (q - 1) * np.minimum(wide, b), .05); return np.where((z > .015) & (np.abs(v[:, 0]) < .10), np.minimum(r, NK[1] - .022 - v[:, 1]), r)
        return field, wide
    # ---- cutting out: a piece of the smooth suit over the body, held off it, cut along lines (cloth goes where a line's field is > 0)
    def cut(s, keep, out, cuts=(), seams=(), soft=3, shape=None):
        fs = [f for f in TIGHTS if all(keep[i] for i in f)]; used = sorted({i for f in fs for i in f}); m = {v: k for k, v in enumerate(used)}; f = [[m[i] for i in q] for q in fs]; u = np.array(used); g = s.P0[u].copy(); g = g + yup(normal(zup(g), f)) * out(s.P0[u], s.ARM[u], s.ARMT[u])[:, None]; att = np.stack([s.ARM[u], s.ARMT[u], s.LEG[u]], 1)
        def up(x): t = mesh("t", x, f); t.modifiers.new("s", "SUBSURF").levels = 1; r = evaluated(t); bpy.data.objects.remove(t); return r
        v, q = up(g); L = up(att)[0]; v = shape(v, L) if shape else v
        for c, clear in [(c, True) for c in cuts] + [(c, False) for c in seams]:
            t = mesh("t", np.stack([v[:, 0], v[:, 1], c(v, L)], 1), q); bm = bmesh.new(); bm.from_mesh(t.data); bpy.data.objects.remove(t); lay = [bm.verts.layers.float.new(f"k{i}") for i in range(6)]; bm.verts.ensure_lookup_table(); full = np.concatenate([v, L], 1)
            for x, r in zip(bm.verts, full):
                for l, y in zip(lay, r): x[l] = y
            bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_outer=False, clear_inner=clear, dist=2e-4 if clear else 6e-4); bmesh.ops.delete(bm, geom=[x for x in bm.verts if not x.link_faces], context="VERTS"); bm.verts.index_update(); full = np.array([[x[l] for l in lay] for x in bm.verts]); q = [[x.index for x in fc.verts] for fc in bm.faces]; bm.free(); v, L = full[:, :3], full[:, 3:]
        f = quads([p[:4] for p in q] + [[p[0]] + p[3 + i:5 + i] for p in q for i in range(len(p) - 4)])
        # (one piece: a scrap that a cut leaves over would fall to the floor)
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        c = connected_components(coo_matrix((np.ones(len(f) * 3), (np.r_[f[:, 0], f[:, 1], f[:, 2]], np.r_[f[:, 1], f[:, 2], f[:, 3]])), (len(v), len(v))), False)[1]; own = c == np.bincount(c).argmax()
        if not own.all(): m = np.cumsum(own) - 1; f = m[f[own[f[:, 0]]]]; v, L = v[own], L[own]
        on = np.zeros(len(v), bool)
        for c in seams: on |= np.abs(c(v, L)) < 1e-4
        # (slivers left by the cuts are drawn into their neighbours)
        E, c = edges_of(f); rim = np.zeros(len(v), bool); rim[E[c == 1].ravel()] = True; X, Yy, C2 = np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]], np.r_[c, c]; use = np.where(rim[X], C2 == 1, True); X, Yy = X[use], Yy[use]
        for _ in range(soft): v = np.where((on & ~rim)[:, None], v, v + (near_mean(v, X, Yy, len(v)) - v) * .45)
        return v, f, L
    def hang(s, v, L, y0, share, slack):
        """A straight cut: below the chest the cloth keeps the chest's distance from the middle."""
        t = L[:, 0] < .4; c = np.array([0, s.NECK[2] - .02]); d = v[:, [0, 2]] - c; r = np.linalg.norm(d, axis=1); a = np.arctan2(d[:, 0], d[:, 1]); top = t & (v[:, 1] > y0 - .05) & (v[:, 1] < y0 + .07); K = 48; near = np.abs((a[top][None] - (np.arange(K)[:, None] + .5) / K * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi) < .2; far = np.where(near, r[top][None], 0).max(1); far = np.where(far == 0, far[far > 0].mean(), far); far = (np.roll(far, 1) + far + np.roll(far, -1)) / 3; x = (a / (2 * np.pi) * K - .5) % K; i = x.astype(int); f = far[i % K] * (1 - (x - i)) + far[(i + 1) % K] * (x - i); low = smooth(y0, y0 - .10, v[:, 1]) * t; want = f * (1 - .05 * np.abs(np.sin(a))) + slack * smooth(y0 - .1, y0 - .4, v[:, 1]); n = np.maximum(r, r + (want - r) * share * low)
        # (round the hips it is one tube, not two: across the hollow between the legs and behind)
        from scipy.spatial import ConvexHull
        y1 = s.PEL + .13 * s.k; hy_ = np.linspace(v[t][:, 1].min(), y1 + .02, 16); K2 = 72; an = (np.arange(K2) + .5) / K2 * 2 * np.pi; H = np.zeros((16, K2)); q2 = c + d * (n / np.maximum(r, 1e-6))[:, None]
        for j, y in enumerate(hy_):
            m = t & (np.abs(v[:, 1] - y) < .022); pts = (q2[m] - c); hl = pts[ConvexHull(pts).vertices]; e = np.roll(hl, -1, 0) - hl; nn = np.c_[e[:, 1], -e[:, 0]]; nn /= np.linalg.norm(nn, axis=1, keepdims=True); of = (nn * hl).sum(1); sg = np.sign(of); u = np.c_[np.sin(an), np.cos(an)]; k_ = u @ (nn * sg[:, None]).T; H[j] = np.where(k_ > 1e-6, (of * sg)[None] / np.maximum(k_, 1e-6), 9).min(1)
        fy = np.clip((v[:, 1] - hy_[0]) / (hy_[1] - hy_[0]), 0, 14.999); jy = fy.astype(int); wy = fy - jy; xa = (a / (2 * np.pi) * K2 - .5) % K2; ia = xa.astype(int); wa = xa - ia; g_ = lambda j: H[j, ia % K2] * (1 - wa) + H[j, (ia + 1) % K2] * wa; tube = g_(jy) * (1 - wy) + g_(np.minimum(jy + 1, 15)) * wy; n = np.maximum(n, n + (tube - n) * smooth(y1, s.PEL + .05 * s.k, v[:, 1]) * t); v = v.copy(); v[:, [0, 2]] = c + d * (n / np.maximum(r, 1e-6))[:, None]; return v
    # ---- draping: the arms come down (and they sit down) while the cloth falls
    def drape(s, name, v, f, pin, lead=None, over=(), **o): return kept(lambda: s.drape_(name, v, f, pin, lead=lead, over=over, **o), "drape", v, f, pin, [s.made[n]["steps"] for n in over], [p for _, p in s.steps], bool(lead), **o)
    def settle(s, name, v, up, f, L, pin, over=(), held=None, start=None, pads=(), **o): return kept(lambda: s.settle_(name, v, up, f, L, pin, over=over, held=held, start=start, pads=pads, **o), "settle", v, up, f, L, pin, [s.made[n]["v"] for n in over], s.F.sit, 0 if start is None else start, [list(p) for p in pads], bool(held), **o)
    def drape_(s, name, v, f, pin, bend=.6, stiff=20, mass=.25, gap=.0035, quality=5, own=False, over=(), loose=None, rest=14, lead=None):
        """`pin`: how firmly each point goes with the body; `over`: what is worn under it, by name; `loose`: how much longer the cloth is than cut."""
        t0 = time.time(); TGp = [p[TG] for _, p in s.steps]; src = TGp[0]; d, i = cKDTree(src).query(v, 8); w = 1 / (d ** 2 + 2e-5); w /= w.sum(1, keepdims=True); keys = [v + ((T[i] - src[i]) * w[..., None]).sum(1) for T in TGp]; keys = lead(keys) if lead else keys; at = [fr for fr, _ in s.steps]; end = at[-1] + rest; sc = bpy.context.scene
        def key(o, L2):
            o.shape_key_add(name="Basis")
            for n, k in enumerate(L2[1:], 1):
                q = o.shape_key_add(name=f"k{n}"); q.data.foreach_set("co", zup(k).ravel())
                for fr_, val in ((at[n - 1], 0), (at[n], 1)) + (((at[n + 1], 0),) if n + 1 < len(at) else ()): q.value = val; q.keyframe_insert("value", frame=fr_)
            for c in o.data.shape_keys.animation_data.action.layers[0].strips[0].channelbags[0].fcurves if hasattr(o.data.shape_keys.animation_data.action, "layers") else o.data.shape_keys.animation_data.action.fcurves:
                for kp in c.keyframe_points: kp.interpolation = "LINEAR"
        solid = []
        def hard(nm, P_, fs, thick): o = mesh(nm, zup(P_[0]), fs); key(o, P_); o.modifiers.new("c", "COLLISION"); q = o.collision; q.thickness_outer = gap; q.thickness_inner = thick; q.cloth_friction = 6; q.damping = .3; solid.append(o)
        hard("body", [p[:N] for _, p in s.steps], s.col, .02)
        for nm in over:
            u = s.made[nm]; hard("under-" + nm, u["steps"], u["f"], .010)
        o = mesh(name, zup(v), f); key(o, keys); vg = o.vertex_groups.new(name="pin")
        for j in np.where(pin > .01)[0]: vg.add([int(j)], float(pin[j]), "REPLACE")
        s.cloth(o, vg, pin, loose, bend, stiff, mass, gap, quality, own, end); steps = []
        for fno in range(1, end + 1):
            sc.frame_set(fno)
            if fno in at: steps.append(yup(evaluated(o)[0]))
        r = yup(evaluated(o)[0]); steps[-1] = r; [bpy.data.objects.remove(x) for x in [o, *solid]]; print(f"    {name}: {len(v)} points, {time.time() - t0:.0f} s, moved {np.linalg.norm(r - keys[-1], axis=1).mean() * 100:.1f} cm", flush=True); return r, steps
    def cloth(s, o, vg, pin, loose, bend, stiff, mass, gap, quality, own, end):
        c = o.modifiers.new("cloth", "CLOTH"); q = c.settings; q.quality = quality; q.mass = mass; q.tension_stiffness = q.compression_stiffness = stiff; q.shear_stiffness = stiff * .35; q.bending_stiffness = bend; q.bending_model = "ANGULAR"; q.tension_damping = q.compression_damping = 8; q.shear_damping = 8; q.bending_damping = .6; q.air_damping = 1.6; q.vertex_group_mass = "pin"; q.pin_stiffness = 2
        if loose is not None:
            lo = float(min(0, -loose.max())); q.shrink_min = 0; q.shrink_max = lo; vl = o.vertex_groups.new(name="loose"); q.vertex_group_shrink = "loose"
            for j in np.where(loose > 1e-4)[0]: vl.add([int(j)], float(loose[j] / -lo), "REPLACE")
        k = c.collision_settings; k.use_collision = True; k.collision_quality = 4; k.distance_min = gap; k.use_self_collision = own; k.self_distance_min = .0022; k.self_friction = 3; c.point_cache.frame_start, c.point_cache.frame_end = 1, end; bpy.context.scene.frame_start, bpy.context.scene.frame_end = 1, end; return q
    def along(s, x, arm):
        """Points round the standing body, taken along as it sits down (each goes with the skin near it, as it lies and as it turns)."""
        A, B = s.F.up, s.F.sit; Ra, Rb = s.F.skin_frames; k0 = np.r_[np.arange(N), TG]; k0 = k0[(s.F.HAND[k0] < .3) & (s.F.HEAD[k0] < .5)]; out = np.zeros_like(x); g = smooth(.35, .65, arm)[:, None]
        for sleeve in (0, 1):
            k = k0[(s.ARM[k0] > .35) if sleeve else (s.ARM[k0] < .65)]; d, i = cKDTree(A[k]).query(x, 10); i = k[i]; w = 1 / (d ** 2 + 6e-5); w /= w.sum(1, keepdims=True); q = np.einsum("nkji,nkj->nki", Ra[i], x[:, None] - A[i]); out += ((B[i] + np.einsum("nkij,nkj->nki", Rb[i], q)) * w[..., None]).sum(1) * (g if sleeve else 1 - g)
        return out
    def lap(s):
        """How high the thighs reach at each place ahead of the hips (sitting)."""
        F = s.F; q = F.sit[:N][(F.LEG[:N] > .5) & (F.sit[:N, 2] < F.at["foot_l"][2] + .05)]; z = np.linspace(F.at["pelvis"][2] + .02, F.at["calf_l"][2] + .02, 24); top = np.array([q[np.abs(q[:, 2] - a) < .018][:, 1].max() if (np.abs(q[:, 2] - a) < .018).any() else F.seat for a in z]); return z, top
    def tent(s, high):
        """Sitting: the form of both legs together, as a skirt goes round them: across the lap, over the knees, flat on the seat. Rings from the waist down (`high` over the hips), each from the front's middle round to the left."""
        F, k = s.F, s.k; P = F.sit[:N]; q = [f for f in BODY if max(F.HAND[i] for i in f) < .3 and max(F.ARM[i] for i in f) < .3]; E, _ = edges_of(quads(q)); A, B = P[E[:, 0]], P[E[:, 1]]; at = F.at; hip, kn, ft = (((at[f"{b}_l"] + at[f"{b}_r"]) / 2) for b in ("thigh", "calf", "foot")); z_, top = s.lap(); w0 = at["pelvis"][1] + high; p1 = np.array([hip[2] + .085 * k, float(np.interp(hip[2] + .085 * k, z_, top)) + .004]); p1[1] = min(p1[1], w0 - .02); under = F.seat; p2 = np.array([kn[2] - .058 * k, under + .012]); nu = 72; R = []
        from scipy.spatial import ConvexHull
        def ring(o, n, u, half):  # (the plane through `o` with normal `n`; `u`: which way is the front in it; both in (z, y))
            da, db = (A[:, [2, 1]] - o) @ n, (B[:, [2, 1]] - o) @ n; c = da * db < 0; t = (da[c] / (da[c] - db[c]))[:, None]; X = A[c] * (1 - t) + B[c] * t; X = X[X[:, 1] < (p1[1] + .010 if half or u[0] == 0 else 9)]; h = (X[:, [2, 1]] - o) @ u; m = np.ones(len(X), bool) if not half else h * half > -.002; Q = np.c_[X[m, 0], h[m]]
            if half: Q = np.r_[Q, [[-.02, 0], [.02, 0]]]
            H = Q[ConvexHull(Q).vertices]; H = np.r_[H, H[:1]]; ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(H, axis=0), axis=1))]; g = np.linspace(0, ln[-1], 721); D_ = np.c_[np.interp(g, ln, H[:, 0]), np.interp(g, ln, H[:, 1])][:-1]
            f0 = np.argmax(D_[:, 1] - np.abs(D_[:, 0]) * 2); D_ = np.roll(D_, -f0, 0); D_ = D_ if D_[40, 0] > 0 else np.roll(D_[::-1], 1, 0); D_ = D_[::10]; R.append(np.c_[D_[:, 0], o[1] + D_[:, 1] * u[1], o[0] + D_[:, 1] * u[0]])
        for y in np.linspace(w0, p1[1], 5)[:-1]: ring(np.array([p1[0], y]), np.array([0, -1.]), np.array([1., 0]), 0)
        for a in np.linspace(0, np.pi / 2, 11): ring(p1, np.array([np.sin(a), -np.cos(a)]), np.array([np.cos(a), np.sin(a)]), -1)
        for z in np.linspace(p1[0], p2[0], 14)[1:-1]: ring(np.array([z, under]), np.array([1., 0]), np.array([0, 1.]), 0)
        for a in np.linspace(0, np.pi / 2, 10): ring(p2, np.array([np.cos(a), -np.sin(a)]), np.array([np.sin(a), np.cos(a)]), 1)
        for y in np.linspace(p2[1], ft[1] + .02, 16)[1:]: ring(np.array([p2[0], y]), np.array([0, -1.]), np.array([1., 0]), 0)
        R = np.array(R)
        for _ in range(3): R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
        for _ in range(2): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
        return R
    def settle_(s, name, v, up, f, L, pin, bend=.6, stiff=20, mass=.25, gap=.0035, quality=6, own=False, over=(), loose=None, frames=34, held=None, lap=True, start=None, pads=()):
        """Sitting: the cloth as it hung (`up`) goes along with the body, then finds its folds; it keeps the lengths it was cut with (`v`)."""
        t0 = time.time(); F = s.F; x = s.along(up, L[:, 0]) if start is None else start.copy(); lap = lap and start is None; T = tree(F.sit[:N], s.col); z_, top = s.lap(); hip = F.J["thigh_l"]; front = lap & (L[:, 0] < .4) & (up[:, 2] > hip[2] + .02 + .9 * np.maximum(0, np.abs(up[:, 0]) - abs(hip[0]))) & (x[:, 2] > z_[0]) & (x[:, 2] < z_[-1]) & (np.abs(x[:, 0]) < abs(F.at["calf_l"][0]) + .02); c, y = F.at["pelvis"], F.seat; z0, z1 = c[2] - .24, c[2] + .29
        for j in range(len(x)):  # (nothing starts inside the body or in the seat)
            h, n, _, dd = T.find_nearest(tuple(x[j])); h, n = np.array(h), np.array(n); q = (x[j] - h) @ n
            if q < gap * 1.3 and dd < .07: x[j] += n * (gap * 1.3 - q)
        deep = np.where(front, np.maximum(0, np.interp(x[:, 2], z_, top) + .004 - x[:, 1]), 0); x[:, 1] += deep; x[:, 2] += deep * .75  # (what hung in front lies on the lap, not between the legs)
        for nm in over: Tu = tree(s.made[nm]["v"], s.made[nm]["f"]); x = np.array([(lambda h: a + np.array(h[1]) * max(0, gap * 1.2 - (a - np.array(h[0])) @ np.array(h[1])) if h[3] < .04 else a)(Tu.find_nearest(tuple(a))) for a in x])
        x[:, 1] = np.where((x[:, 2] < z1 + .01) & (x[:, 2] > z0 - .02) & (np.abs(x[:, 0]) < .24), np.maximum(x[:, 1], y + gap * 1.3), x[:, 1]); x = held(x) if held else x; solid = []
        def hard(nm, P_, fs, thick, rough=6): o = mesh(nm, zup(P_), fs); o.modifiers.new("c", "COLLISION"); q = o.collision; q.thickness_outer = gap; q.thickness_inner = thick; q.cloth_friction = rough; q.damping = .3; solid.append(o); return o
        hard("body", F.sit[:N], s.col, .02); [hard(f"pad{i}", pv, pf, .004) for i, (pv, pf) in enumerate(pads)]; [hard("under-" + nm, s.made[nm]["v"], s.made[nm]["f"], .010) for nm in over]; g = np.array([[a, y - .035 if h == 0 else y, z] for a in (-.225, .225) for h in (0, 1) for z in (z0, z1)]); m = mesh("seat", zup(g), [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]); m.modifiers.new("b", "BEVEL").width = .012; m.modifiers["b"].segments = 2; m.modifiers.new("c", "COLLISION"); m.collision.thickness_outer = gap; m.collision.cloth_friction = 10; solid.append(m)
        o = mesh(name, zup(v), f); o.shape_key_add(name="Basis"); q = o.shape_key_add(name="start"); q.data.foreach_set("co", zup(x).ravel()); q.value = 1.0; vg = o.vertex_groups.new(name="pin")
        for j in np.where(pin > .01)[0]: vg.add([int(j)], float(pin[j]), "REPLACE")
        q = s.cloth(o, vg, pin, loose, bend, stiff, mass, gap, quality, own, frames); q.rest_shape_key = o.data.shape_keys.key_blocks["Basis"]
        for fno in range(1, frames + 1): bpy.context.scene.frame_set(fno)
        r = yup(evaluated(o)[0]); [bpy.data.objects.remove(z) for z in [o, *solid]]; print(f"    {name}, sitting: {time.time() - t0:.0f} s, moved {np.linalg.norm(r - x, axis=1).mean() * 100:.1f} cm", flush=True); return r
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
            m = piece == k; F = ft[fp == k]; a3 = np.linalg.norm(np.cross(X[F[:, 2]] - X[F[:, 0]], X[F[:, 3]] - X[F[:, 1]]), axis=1).sum(); d1, d2 = uv[F[:, 2]] - uv[F[:, 0]], uv[F[:, 3]] - uv[F[:, 1]]; cr = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; q = uv[m] - uv[m].mean(0); q *= np.sqrt(a3 / max(np.abs(cr).sum(), 1e-12)); g = np.linalg.lstsq(np.c_[q, np.ones(len(q))], X[m][:, 1], rcond=None)[0][:2]; an = np.arctan2(g[0], g[1]); c, z = np.cos(an), np.sin(an); uv[m] = q @ np.array([[c, z], [-z, c]])
        return uv, own, ft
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
        """Cuts, sews and drapes one garment."""
        sm = g.get("seams", []); v, f, L = s.cut(g["keep"], g["out"], g["cuts"], [c for c, _ in sm], g.get("soft", 3), g.get("shape")); uv, own, ft = s.unroll(v, f, s.seams_of(v, f, L, sm)); lo = g.get("loose"); r, steps = s.drape(name, v, f, g["pin"](v, L), loose=lo(v, L) if lo else None, over=[o for o in g.get("over", []) if o in s.made], lead=g.get("lead") and (lambda K: g["lead"](v, L, K)), **{k: g[k] for k in ("bend", "stiff", "mass", "gap", "own", "rest", "quality") if k in g}); hung = r
        if s.how == "sit": r = s.settle(name, v, r, f, L, g.get("pin_sit", g["pin"])(v, L), loose=lo(v, L) if lo else None, over=[o for o in g.get("over", []) if o in s.made], held=g.get("held") and (lambda x: g["held"](v, L, x)), lap=g.get("lap", True), **{k: g[k] for k in ("bend", "stiff", "mass", "gap", "own") if k in g})
        sat = s.how == "sit"; r = trim(calm(unstretch(r, f, v), f, g.get("calm", 1) + sat, .4), f, 26 if sat else 22); r = clear(r, tree(s.F.pose(s.how)[:N], s.col))
        if name == "top": r = s.pressed(name, r, f, L)
        s.put(name, dict(v=r, f=f, L=L, uv=uv, own=own, ft=ft, steps=steps, cut=v, up=hung)); return s.made[name]
    def pressed(s, name, r, f, L):
        """Sleeves and the lower edge (not the neck: a band or a collar goes there)."""
        T = [(tree(s.F.pose(s.how)[:N], s.col), .0030)] + [(tree(s.made[n]["v"], s.made[n]["f"]), .0048) for n in ("bottom",) if name == "top" and n in s.made]; top = max((r[q][:, 1].mean() for q in rings(f)), default=0); ar = {tuple(np.round(r[q].mean(0), 5)): float(np.median(L[q][:, 0])) for q in rings(f)}
        low = lambda p: name != "top" or p[:, 1].mean() < top - .02 or ar.get(tuple(np.round(p.mean(0), 5)), 0) > .3
        return press(press(r, f, T, low), f, T, lambda p: not low(p), .028, 5)
    def put(s, name, g): s.made[name] = g; s.order.append(name)
    def under(s):
        """What lies under a collar, a band or a strap gives way a little, so that nothing shows through."""
        for n in s.order:
            g = s.made[n]
            if not g.get("made") or n == "button": continue
            T = tree(g["v"], g["f"])
            for m in g["on"]:
                b = s.made[m]; nn = cloth_frames(b["v"], b["f"])[:, :, 2]; v = b["v"].copy(); S = tree(s.F.pose(s.how)[:N], BODY)
                for i in range(len(v)):
                    h = T.find_nearest(tuple(v[i]), .012)
                    if h[0] is None: continue
                    q = (np.array(h[0]) - v[i]) @ nn[i]; side = np.linalg.norm(np.array(h[0]) - v[i] - nn[i] * q)
                    if side > .003 or q > .0055 or q < -.006: continue
                    x = v[i] - nn[i] * (.0040 - max(q, -.002)); c = S.find_nearest(tuple(x), .03)
                    if c[0] is not None: e = (x - np.array(c[0])) @ np.array(c[1]); x = x + np.array(c[1]) * max(0, .0012 - e)
                    v[i] = x
                b["v"] = v
    def worn(s, names=None):
        """All that is worn so far (or `names`) as one surface, with the skin."""
        v, f, o = [s.F.pose(s.how)[:N]], [quads([q for q in BODY])], N
        for n in names if names is not None else s.order: g = s.made[n]; v.append(g["v"]); f.append(np.asarray(g["f"]) + o); o += len(g["v"])
        return np.concatenate(v), np.concatenate(f)

# ================================================================ the garments. Heights are given for a body of 1.66 m, from the hips up
def trousers(D, low=.085, wide=1.0, high=.118, taper=1.0, bend=.9):
    """`low`: how high over the ground they end (shorts: above the knee), `wide`: how loose the leg is, `taper`: how narrow at the foot."""
    k = D.k; KNEE, PEL = D.KNEE, D.PEL; top = PEL + high * k; short = low > KNEE - .02; J0 = D.J0
    def legs(v, L):
        """Below the thigh a trouser leg is a straight tube, not the calf's shape."""
        v = v.copy()
        for kk, s_ in ((1, "l"), (-1, "r")):
            m = (v[:, 0] * kk > 0) & (v[:, 1] < KNEE + .22 * k); y = v[m, 1]; a, b_, c = J0[f"thigh_{s_}"], J0[f"calf_{s_}"], J0[f"foot_{s_}"]; t = np.clip((a[1] - y) / (a[1] - b_[1]), 0, 1); u = np.clip((b_[1] - y) / (b_[1] - c[1]), 0, 1.1); mid = np.where((y > b_[1])[:, None], a[[0, 2]] * (1 - t[:, None]) + b_[[0, 2]] * t[:, None], b_[[0, 2]] * (1 - u[:, None]) + c[[0, 2]] * u[:, None]) + np.array([0, -.010]) * smooth(KNEE + .1, KNEE - .1, y)[:, None]; d = v[m][:, [0, 2]] - mid; r = np.linalg.norm(d, axis=1); want = np.interp(y, [0, .10, KNEE - .12, KNEE, KNEE + .10, KNEE + .22], [.060 * taper, .061 * taper, .068 * (.5 + .5 * taper), .077, .084, .094]) * k * (1 + .22 * (wide - 1)) ; q = smooth(KNEE + .22 * k, KNEE + .10 * k, y); n = r + (np.maximum(want, r + .003) - r) * q; v[np.ix_(m, [0, 2])] = mid + d / np.maximum(r, 1e-6)[:, None] * n[:, None]
        return v
    crotch = J0["thigh_l"][2]; g = dict(keep=(D.P0[:, 1] < top + .05) & (D.P0[:, 1] > max(.03, low - .06)) & (D.ARM < .3), out=lambda p, a, t: .0045 + (.004 + .008 * wide) * smooth(PEL + .02, PEL - .12, p[:, 1]), cuts=[lambda v, L: Y(v) - low, lambda v, L: top - Y(v)], seams=[(lambda v, L: v[:, 2] - (crotch + .004), None), (lambda v, L: v[:, 0], None)], soft=5, lap=False, shape=legs, pin=lambda v, L: smooth(top - .035, top - .010, Y(v)), bend=bend, stiff=28, mass=.32,
        loose=lambda v, L: .010 + .018 * np.exp(-((Y(v) - KNEE) / .09) ** 2) * (not short) + .02 * np.exp(-((Y(v) - low) / .06) ** 2) * (not short) + .012 * np.exp(-((Y(v) - PEL + .1) / .06) ** 2), calm=1); r = D.sew("bottom", g); r["top"] = top; return r
def shirt(D, sleeve=.72, hem=-.06, vee=None, neck=None, drop=.060, nape=.012, ease=1.0, soft=.5, square=0, over=("bottom",), puff=0, tuck=False, strap=None, stiff=20):
    """Everything worn above: `sleeve`: how far down the arm (1 the elbow, 2 the wrist; None: none), `hem`: over the hips (m), `vee`: open in front down to there
    (m under the neck), `neck`: how wide the neckline is (from the neck's middle), `drop`: how deep it goes in front, `strap`: half the width between the straps."""
    k, NK, SH, PEL, man = D.k, D.NECK, D.SH, D.PEL, D.man; Rn = (neck or (.066 if man else .062)) * k; hy = PEL + hem * k; VEE = NK[1] - vee * k if vee else None; back = D.back; D.RN, D.VEE = Rn, VEE
    dp, np_ = drop * k, nape * k; line = lambda v: NK[1] - (dp + (np_ - dp) * back(v))
    if square: neck_cut = lambda v, L: -np.where(L[:, 0] < .45, np.minimum(Rn - np.abs(v[:, 0]), (Y(v) - line(v)) * 1.5), -1.)
    else: edge, Rn = D.neck_edge(Rn, dp, np_); neck_cut = lambda v, L: np.where(L[:, 0] < .45, edge(v), 1.)
    gap = lambda y: .058 * k * np.clip((y - VEE) / (NK[1] - .06 * k - VEE), 0, 1.25) ** .9; lap_ = D.how == "sit" and not tuck; hz = D.J0["thigh_l"][2]; hb = max(hy, PEL - .024 * k); line_ = lambda v: hb + (max(hb, PEL + .026 * k) - hb) * smooth(hz - .035 * k, hz + .055 * k, v[:, 2]) if lap_ else hy; cuts = [lambda v, L: np.where(L[:, 0] < .5, Y(v) - line_(v), 1.), neck_cut]; D.gap = gap
    if vee: cuts.append(lambda v, L: -np.where((D.front(v) > 0) & (L[:, 0] < .5) & (Y(v) > VEE - .02), gap(Y(v)) - np.abs(v[:, 0]) - .0005, -1.))
    if sleeve is not None: cuts.insert(1, lambda v, L: np.where(L[:, 0] > .5, (sleeve - L[:, 1]) * .25, 1.)); far = sleeve
    else: w = (strap or .145) * k; far = .2; cuts.insert(1, lambda v, L: np.minimum(np.where(L[:, 0] > .30, .33 - L[:, 0], 1.) * .1, (w + .036 * k * smooth(SH[1] - .035 * k, SH[1] - .125 * k, Y(v)) + .055 * smooth(SH[1] - .095 * k, SH[1] - .165 * k, Y(v))) - np.abs(v[:, 0])))
    slim = .0045 if sleeve is None else 0; out = lambda p, a, t: np.where(a > .4, .007 + (.004 + .012 * ease + .012 * puff) * smooth(.05, .8, t), .0065 - slim * .4 + .009 * ease * smooth(SH[1] - .03, PEL + .1, p[:, 1])); wide_neck = Rn > .085 * k
    pin = lambda v, L: np.maximum(np.where(L[:, 0] < .45, (smooth(Rn + .030, Rn + .004, D.axis(v)) if square else smooth(.030, .004, edge(v))) * (Y(v) > NK[1] - dp - .05), 0) * (.6 if wide_neck else 1), np.where((L[:, 0] < .5) & (Y(v) > SH[1] - .02 * k) & (np.abs(v[:, 2] - NK[2]) < .03), .35 if sleeve is not None else .9, 0)); pin2 = (lambda v, L: np.maximum(pin(v, L), np.where(L[:, 0] < .5, smooth(hy + .035, hy + .012, Y(v)), 0))) if tuck else pin
    held_ = (lambda v, L: np.maximum(pin2(v, L), np.where(L[:, 0] < .4, .45 * smooth(.034, .006, Y(v) - line_(v)) * smooth(hz - .01, hz + .03, v[:, 2]), 0))) if lap_ else pin2; lead = None
    if tuck:  # (held in at the waist by what is worn over it)
        def lead(v, L, K):
            r = []
            for (_, P), q in zip(D.steps, K):
                T = tree(P[:N], D.col); q = q.copy()
                for j in np.where((L[:, 0] < .5) & (Y(v) < hy + .035))[0]: x, _ = lay_on(T, q[j], .0045); q[j] += (x - q[j]) * smooth(hy + .035, hy + .012, v[j, 1])
                r.append(q)
            return r
    lo = lambda v, L: np.where(L[:, 0] > .5, .020 + (.020 * ease + .05 * puff) * smooth(.3, 1.0, L[:, 1]), .008 * ease + .010 * ease * smooth(SH[1] - .1, PEL, Y(v)) + (.035 * np.exp(-((Y(v) - hy - .07) / .05) ** 2) if tuck else 0))
    r = D.sew("top", dict(keep=(D.P0[:, 1] > hy - .08) & ((D.ARM < .5) | (D.ARMT < far + .25)) & (D.P0[:, 1] < NK[1] + .03), out=out, cuts=cuts, seams=[(D.side_seam, lambda v, L: (D.armhole(v, L) <= 0) | (D.along_arm(v, L)[1] < 0)), (D.armhole, None)] if sleeve is not None else [(D.side_seam, None)], shape=(lambda v, L: D.hang(v, L, SH[1] - .10 * k, .35 + .25 * min(ease, 1.6), .003 * ease)) if not tuck and ease > .3 else None, pin=pin2, pin_sit=held_, lead=lead, bend=soft, stiff=stiff, mass=.22, loose=lo, over=over)); r["hem"] = hy; return r
def skirt(D, hem=.46, flare=1.0, high=.10, waves=0, bend=.7, mass=.28, own=False, name="bottom", over=("top",), hold=.012):
    """A skirt from the waist down to `hem` (height over the ground as a share of the leg: 1 the hips, 0 the soles); `flare`: how wide it is cut."""
    sat = D.how == "sit"; flare = flare * (.50 if sat else 1); k = D.k; y0, y1 = D.PEL + high * k, D.PEL * hem; nu, nv = 72, max(16, int((y0 - y1) / .021)); a = np.arange(nu) / nu * 2 * np.pi; ring = lambda y: D.P0[TG][(np.abs(D.P0[TG][:, 1] - y) < .02 * k) & (D.ARM[TG] < .3)]; V, big = [], None; cz = D.J0["pelvis"][2]
    for j in range(nv + 1):
        t = j / nv; y = y0 + (y1 - y0) * t; w = ring(max(y, D.PEL - .16 * k)); an = np.arctan2(w[:, 0], w[:, 2] - cz); rr = np.hypot(w[:, 0], w[:, 2] - cz); R = np.array([(lambda q: rr[q].max() if q.any() else 0)(np.abs((an - x + np.pi) % (2 * np.pi) - np.pi) < .24) for x in a]); R = np.where(R == 0, R[R > 0].mean(), R)
        for _ in range(3): R = np.maximum(R, (np.roll(R, 1) + np.roll(R, -1)) / 2); R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
        big = R if big is None else np.maximum(R, big * (.995 if y > D.PEL - .05 else 1)); rad = big + hold + flare * (.02 + .10 * t ** 1.2) * smooth(0, .25, t) * k; V.append(np.stack([np.sin(a) * rad, np.full(nu, y), cz + np.cos(a) * rad], 1))
    v = np.concatenate(V); g = lambda j, i: j * nu + i % nu; f = np.array([[g(j, i), g(j + 1, i), g(j + 1, i + 1), g(j, i + 1)] for j in range(nv) for i in range(nu)]); L = np.zeros((len(v), 3)); L[:, 2] = .5; w = np.repeat(np.linspace(0, 1, nv + 1), nu); pin = smooth(.055, .015, w); arc = np.array([np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[r, r[:1]], axis=0), axis=1))] for r in V]); uv = np.stack([arc.ravel(), -np.repeat(np.linspace(0, y0 - y1, nv + 1), nu + 1)], 1); own_ = np.array([g(j, i) for j in range(nv + 1) for i in range(nu + 1)]); ft = np.array([[j * (nu + 1) + i, (j + 1) * (nu + 1) + i, (j + 1) * (nu + 1) + i + 1, j * (nu + 1) + i + 1] for j in range(nv) for i in range(nu)])
    def lead(K):
        r = []
        for (_, P), q in zip(D.steps, K):
            T = tree(P[:N], D.col); q = q.copy()
            for j in range(nu * 2): x, _ = lay_on(T, q[j], hold * .8); q[j] = x
            r.append(q)
        return r
    r, steps = D.drape(name, v, f, pin, bend=bend, stiff=22, mass=mass, over=[o for o in over if o in D.made], loose=np.full(len(v), .010), lead=lead, own=own, rest=20); hung = r; ov = [o for o in over if o in D.made]
    if sat:  # (laid round both legs, each thread as long as it is cut; a cushion between the thighs lets it sink in only a little)
        S = D.tent(high * k); C = S.mean(1, keepdims=True); d = S - C; out_ = d / np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-6); G = S + out_ * .010; V3 = v.reshape(nv + 1, nu, 3); cl = np.concatenate([np.zeros((1, nu)), np.cumsum(np.linalg.norm(np.diff(V3, axis=0), axis=2), 0)]); sl = np.concatenate([np.zeros((1, nu)), np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2), 0)]); st = np.zeros_like(V3)
        for i in range(nu):
            for c in range(3): st[:, i, c] = np.interp(cl[:, i], sl[:, i], G[:, i, c]) + (np.maximum(0, cl[:, i] - sl[-1, i]) * -1 if c == 1 else 0)
        rows = 5; wb = D.along(hung.reshape(nv + 1, nu, 3)[:rows].reshape(-1, 3), np.zeros(rows * nu)).reshape(rows, nu, 3); wt = np.array([1, .9, .6, .3, .1])[:, None, None]; st[:rows] = wb * wt + st[:rows] * (1 - wt)  # (the waistband tips back with the hips)
        xj = abs(D.F.at["calf_l"][0]) + .01; mid = np.cos(np.clip(S[..., 0] / xj, -1, 1) * np.pi / 2) ** 1.5; pad = S - out_ * (.004 + .011 * mid)[..., None]; m_ = len(S); pf = [[j * nu + i, (j + 1) * nu + i, (j + 1) * nu + (i + 1) % nu, j * nu + (i + 1) % nu] for j in range(3, m_ - 1) for i in range(nu)]
        r = D.settle(name, v, r, f, L, pin, bend=bend, stiff=22, mass=mass, over=ov, loose=np.full(len(v), .010), own=own, start=st.reshape(-1, 3), pads=[(pad.reshape(-1, 3), pf)])
    r = trim(calm(unstretch(r, f, v), f, 1 + sat, .4), f, 16 if sat else 8); D.put(name, dict(v=clear(r, tree(D.F.pose(D.how)[:N], D.col)), f=f, L=L, uv=uv, own=own_, ft=ft, steps=steps, cut=v, top=y0, up=hung)); return D.made[name]

# ================================================================ what is made up and laid on: built on what hangs (standing), then taken along
class Sheets:
    """A few grids as one piece."""
    def __init__(o): o.v, o.f, o.uv = [], [], []
    def add(o, at, nu, nv, even_=0, closed=False, uv=1.0):
        b = len(o.v); g = np.array([[at(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)], float)
        for _ in range(even_):
            h = g.copy(); h[1:-1, 1:-1] = (g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:] + 2 * g[1:-1, 1:-1]) / 6; h[0, 1:-1] = (g[0, :-2] + 2 * g[0, 1:-1] + g[0, 2:]) / 4; h[-1, 1:-1] = (g[-1, :-2] + 2 * g[-1, 1:-1] + g[-1, 2:]) / 4
            if closed: m = (g[:, -2] + g[:, 1] + 2 * g[:, 0]) / 4; h[:, 0] = h[:, -1] = m
            g = h
        n = nu if closed else nu + 1; ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(g[nv // 2], axis=0), axis=1))]; wd = np.r_[0, np.cumsum(np.linalg.norm(np.diff(g[:, nu // 2], axis=0), axis=1))]; o.v.extend(g[:, :n].reshape(-1, 3)); o.uv.extend([(ln[i] * uv, -wd[j] * uv) for j in range(nv + 1) for i in range(n)])
        for j in range(nv):
            for i in range(nu): a, c = b + j * n + i, b + j * n + (i + 1) % n; o.f.append([a, a + n, c + n, c])
        return o
    def done(o, **more): return dict(v=np.array(o.v), f=np.array(o.f), uv=np.array(o.uv), **more)
def standing(D, names):
    """What is worn, as it hangs on the standing body, with the skin."""
    v, f, o = [D.F.up[:N]], [quads(BODY)], N
    for n in names: g = D.made[n]; v.append(g["up"]); f.append(np.asarray(g["f"]) + o); o += len(g["up"])
    return np.concatenate(v), np.concatenate(f)
def follow(D, x, names, k=6, arms=False):
    """Points laid on the standing figure, taken along to how it is now: each goes with what is next to it."""
    if D.how == "up": return x
    A, B, fa = [], [], []; o = 0; body = np.where((D.F.HAND[:N] < .3) & (arms | (D.ARM[:N] < .3)))[0]; Fa, Fb = D.F.skin_frames; A.append(D.F.up[body]); B.append(D.F.sit[body]); RA, RB = [Fa[body]], [Fb[body]]
    for n in names: g = D.made[n]; A.append(g["up"]); B.append(g["v"]); RA.append(cloth_frames(g["up"], g["f"])); RB.append(cloth_frames(g["v"], g["f"]))
    A, B, RA, RB = map(np.concatenate, (A, B, RA, RB)); d, i = cKDTree(A).query(x, k); w = 1 / (d ** 2 + 4e-6); w /= w.sum(1, keepdims=True); q = np.einsum("nkji,nkj->nki", RA[i], x[:, None] - A[i]); return ((B[i] + np.einsum("nkij,nkj->nki", RB[i], q)) * w[..., None]).sum(1)
def walk(v, f, at, start):
    """How far each point is from some of them (`at`, which begin with `start`), along the surface."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra
    E, _ = edges_of(f); m = len(v); d = np.linalg.norm(v[E[:, 0]] - v[E[:, 1]], axis=1) + 1e-6; return dijkstra(coo_matrix((np.r_[d, start + 1e-6], (np.r_[E[:, 0], np.full(len(at), m)], np.r_[E[:, 1], at])), (m + 1, m + 1)).tocsr(), False, m)[:m]
def cloth_frames(v, f):
    f = np.asarray(f); n = np.zeros_like(v); c = np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3]] - v[f[:, 1]]); [np.add.at(n, f[:, i], c) for i in range(4)]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; E, _ = edges_of(f); nb = np.zeros(len(v), int); nb[E[:, 0]] = E[:, 1]; nb[E[:, 1]] = np.where(nb[E[:, 1]] == 0, E[:, 0], nb[E[:, 1]]); t = v[nb] - v; t -= n * (t * n).sum(1, keepdims=True); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; return np.stack([t, np.cross(n, t), n], -1)
def lay(D, name, g, on, arms=False, **more):
    """Puts a made up piece on: `on`: what it lies on."""
    up = g["v"]; x = follow(D, up, on, arms=arms)
    if D.how == "sit":  # (nowhere nearer to what it lies on than when they stood)
        for n in on:
            A, B = tree(D.made[n]["up"], D.made[n]["f"]), tree(D.made[n]["v"], D.made[n]["f"])
            for i in range(len(x)):
                h = A.find_nearest(tuple(up[i]), .012); g_ = B.find_nearest(tuple(x[i]), .02)
                if h[0] is None or g_[0] is None: continue
                q0 = (up[i] - np.array(h[0])) @ np.array(h[1]); q = (x[i] - np.array(g_[0])) @ np.array(g_[1]); want = min(q0, .0030)
                if q0 > 0 and q < want: x[i] = x[i] + np.array(g_[1]) * (want - q)
    D.put(name, dict(g, up=up, v=x, L=np.tile([0., 0, 0], (len(up), 1)), made=True, on=on, **more)); return D.made[name]
def neckline(D, name="top", key="up"):
    """The neck's edge as a ring of points (standing, or with `key="v"` as they are now), the way off the cloth there, and the cloth's own normal."""
    g = D.made[name]; r = max(rings(g["f"]), key=lambda r: g["up"][r][:, 1].mean()); v = g[key]; p = v[r]
    for _ in range(4): p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4
    t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = cloth_frames(v, g["f"])[r][:, :, 2]; n = (np.roll(n, 1, 0) + n + np.roll(n, -1, 0)); n /= np.linalg.norm(n, axis=1, keepdims=True); o = np.cross(t, n); m = v[np.unique(np.asarray(g["f"]))].mean(0); o *= np.sign((o * (p - m)).sum(1).mean()); return r, p, t, n, o
def band(D, h=.017, thick=.0016, name="neck", over="top"):
    """A knitted band round a neckline: it goes on up the neck a little, with its own thickness."""
    k = D.k; prof = [(-.0085, .0002), (-.0075, .0022), (0., .0026), (h * .5, thick * 1.2), (h, 0.), (h * .85, -thick * .6), (h * .2, -thick * .9)]; made = {}
    for key, body in (("up", D.F.up), ("v", D.F.pose(D.how)))[:1 if D.how == "up" else 2]:  # (sitting, it is laid on again: it always lies close)
        r, p, t, n, o = neckline(D, over, key); T = tree(body[:N], BODY); m = len(p); C_ = tree(D.made[over][key], D.made[over]["f"])
        def at(u, w):
            i = u * m; i0 = int(i) % m; a = i - int(i); i1 = (i0 + 1) % m; P, O, N_ = (x[i0] * (1 - a) + x[i1] * a for x in (p, o, n)); z, hh = prof[int(round(w * 6))]; x = P + O * z * k
            if z <= 0: return lay_on(C_, x, hh)[0]
            c, nn, _, _ = T.find_nearest(tuple(x)); c, nn = np.array(c), np.array(nn); q = (x - c) @ nn; x = x + nn * max(0, .0034 + hh - q) + nn * min(0, .0060 + hh - q) * smooth(0, h, z); return x + N_ * hh * .4
        made[key] = Sheets().add(at, min(72, m), 6, 0, closed=True).done()
    g = made["up"]; D.put(name, dict(g, up=g["v"], v=made.get("v", g)["v"].copy(), L=np.zeros((len(g["v"]), 3)), made=True, on=[over], edge=np.arange(4, 5)[:, None] * min(72, m) + np.arange(min(72, m)))); return D.made[name]
def collar(D, wide=.054, tip=.24, stand=.012, name="collar", over="top"):
    """An open collar: up from the neck's edge, folded over, lying on the shoulders; its points in front."""
    k = D.k; NK = D.F.J["neck_01"]; v, f = standing(D, D.order); T = tree(v, f); g = D.made[over]; r, p, t, n, o = neckline(D, over); ph = np.arctan2(p[:, 0], p[:, 2] - NK[2]); yl = p[:, 1]; low = yl.max() - (.052 if D.VEE else .075) * k; f0 = np.abs(ph[(yl > low) & (p[:, 2] > NK[2])]).min() if ((yl > low) & (p[:, 2] > NK[2])).any() else .35; f0 = float(np.clip(f0, .24, .8)); top = p[yl > low - .02 * k]; pt = np.arctan2(top[:, 0], top[:, 2] - NK[2])
    def rim(a): d = np.abs((pt - a + np.pi) % (2 * np.pi) - np.pi); w = np.exp(-(d / .12) ** 2) + 1e-12; return (top * w[:, None]).sum(0) / w.sum()
    S = Sheets()
    def leaf(a, b):
        fi = f0 + a * (2 * np.pi - 2 * f0); q = rim(fi); e = min(a, 1 - a); bk = smooth(.05, .35, e); d = np.array([np.sin(fi), 0, np.cos(fi)]) + np.array([0, -.30, .50]) * (1 - smooth(0, .22, e)); d /= np.linalg.norm(d); w = wide * k * (1 + tip * (1 - smooth(0, .15, e))) * (1 - .22 * bk); st = (stand + .012 * bk + .010 * smooth(.14, .47, e)) * k; x = q + d * w * b + np.array([0, -.026 * k * b * (1 - smooth(0, .12, e)), 0]); y, _ = lay_on(T, x, .0030 * min(1, b * 4) + .0036 * np.sin(np.pi * b) + .0018 * smooth(.45, 1, b)); return y + np.array([0, st * (1 - b) ** 1.8, 0]) - d * .005 * (1 - b) ** 3
    S.add(leaf, 44, 6, 2)
    def edge(a, b): x = leaf(a, 1.); c, nn, _, _ = T.find_nearest(tuple(x)); return x if b == 0 else np.array(c) - np.array(nn) * .0016 - (x - leaf(a, .9)) * .12  # (its edge is as thick as it stands off what it lies on)
    S.add(edge, 44, 1, 0)
    def inside(a, b): fi = f0 + a * (2 * np.pi - 2 * f0); d = np.array([np.sin(fi), 0, np.cos(fi)]); x = (leaf(a, 0) - d * .0014) * (1 - b) + (rim(fi) - d * .0030 - np.array([0, .004, 0])) * b; c, nn, _, _ = D_skin(D).find_nearest(tuple(x)); c, nn = np.array(c), np.array(nn); return x + nn * max(0, .003 - (x - c) @ nn)
    S.add(lambda a, b: inside(1 - a, b), 44, 2, 0); return lay(D, name, S.done(), [over], edge=np.arange(45))
def D_skin(D):
    if not hasattr(D, "_skin"): D._skin = tree(D.F.up[:N], BODY)
    return D._skin
def strip(D, way, wide, thick=.0018, off=.0018, n=16, name="strip", over=("top",), sides=True, **more):
    """A flat strip laid along `way` (points in front of the figure) on what is worn; `wide` may change along it."""
    from scipy.interpolate import CubicSpline
    v, f = standing(D, list(over)); T = tree(v, f); P = np.array([lay_on(T, np.array(p, float), off)[0] for p in way]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; C = CubicSpline(s, P); W = wide if callable(wide) else lambda a: wide; prof = [(-1, -.0006), (-1, thick * .6), (-.86, thick), (0, thick * 1.05), (.86, thick), (1, thick * .6), (1, -.0006)]
    def at(a, b): p, d = C(a * s[-1]), C(a * s[-1], 1); d /= np.linalg.norm(d); _, nn = lay_on(T, p, 0); x = np.cross(d, nn); x /= np.linalg.norm(x); u, h = prof[int(round(b * 6))]; return lay_on(T, p + x * u * W(a) / 2, off + h)[0]
    return lay(D, name, Sheets().add(at, n, 6).done(), list(over), **more)
def button(D, at, r=.0058, name="button", over=("top",), seg=9, **more):
    v, f = standing(D, list(over)); T = tree(v, f); S = Sheets()
    for p in at:
        c, n = lay_on(T, np.array(p, float), .0042); e = np.cross(n, [0, 1, 0]); e /= np.linalg.norm(e); g = np.cross(n, e); prof = [(r, -.0036), (r, .0014), (r * .74, .0021), (r * .02, .0014)]
        S.add(lambda a, b, c=c, n=n, e=e, g=g: c + (e * np.cos(a * 2 * np.pi) - g * np.sin(a * 2 * np.pi)) * prof[int(round(b * 3))][0] + n * prof[int(round(b * 3))][1], seg, 3, 0, closed=True)
    return lay(D, name, S.done(), list(over), **more)
def in_front(D, x, y, over=("top",)):
    """The place on what is worn at (x, y), seen from ahead (standing)."""
    v, f = standing(D, list(over)); h = tree(v, f).ray_cast(Vector((x, y, .8)), Vector((0, 0, -1)))[0]; return np.array(h) if h is not None else np.array([x, y, .1])
def belt(D, colour_name="belt", wide=.034, over="bottom", up=0.):
    """A belt or a waistband round the top of trousers or a skirt."""
    k = D.k; g = D.made[over]; r = max(rings(g["f"]), key=lambda r: g["up"][r][:, 1].mean()); p = g["up"][r]
    for _ in range(6): p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4
    c = p.mean(0); d = (p - c) * [1, 0, 1]; d /= np.linalg.norm(d, axis=1, keepdims=True); m = len(p); prof = [(.004, -.001), (.004, .0022), (0, .0032), (-wide * .5, .0034), (-wide, .0030), (-wide - .003, .0016), (-wide - .003, -.001)]; hgt = c[1]
    def at(u, w): i = u * m; i0 = int(i) % m; a = i - int(i); i1 = (i0 + 1) % m; P, O = p[i0] * (1 - a) + p[i1] * a, d[i0] * (1 - a) + d[i1] * a; z, h = prof[int(round(w * 6))]; return np.array([P[0], P[1] * .3 + hgt * .7 + (z + up) * k, P[2]]) + O * (h + .0012)
    S = Sheets().add(at, 56, 6, 0, closed=True).done(); return lay(D, colour_name, S, [over])

# ================================================================ shoes, on the feet as they stand; they go with the foot's and the ball's bones
def shoes(D, kind="sneaker"):
    """`kind`: sneaker, loafer, sandal, flat (a woman's low shoe), boot. Returns the pieces (name, v, f, uv, how much of the ball's bone) and how thick the sole is."""
    F = D.F; k = D.k; P = F.up[:N]; W = F.W; out = []; sole = dict(sneaker=.024, loafer=.018, sandal=.013, flat=.012, boot=.026)[kind] * k
    for sd, sg in (("l", 1), ("r", -1)):
        an, ba = F.J[f"foot_{sd}"], F.J[f"ball_{sd}"]; d = (ba - an) * [1, 0, 1]; d /= np.linalg.norm(d); o = np.array([d[2], 0, -d[0]]) * sg; w = W[:N, [BONES.index(f"foot_{sd}"), BONES.index(f"ball_{sd}"), BONES.index(f"calf_{sd}")]].sum(1) > .5; q = P[w & (P[:, 1] < an[1] + .10 * k)]; al, ac, hh = q @ d, q @ o, q[:, 1]; foot = hh < an[1] * .9; a0, a1 = al[foot].min() - .006 * k, al[foot].max() + .011 * k; mid = np.median(ac[foot]); nu, nv = 26, 18; th = np.linspace(0, np.pi, nv + 1); toe = lambda u: np.sqrt(np.clip(1 - np.maximum(0, (u - .80) / .20) ** 2.3, 0, 1)) * np.sqrt(np.clip(1 - np.maximum(0, (.10 - u) / .10) ** 2.3, 0, 1))
        us = .5 - .5 * np.cos(np.linspace(0.02, .98, nu + 1) * np.pi); us = us * .55 + np.linspace(0, 1, nu + 1) * .45; us = (us - us[0]) / (us[-1] - us[0]); hull = []; pad = dict(sneaker=.0085, loafer=.0055, sandal=.0012, flat=.0045, boot=.0095)[kind] * k; no_leg = W[:N][w & (P[:, 1] < an[1] + .10 * k)][:, BONES.index(f"calf_{sd}")] < (.30 if kind in ("sandal", "flat", "loafer") else .75)
        for u in us:  # (the foot's outline at each place from heel to toe, toes taken together: over it from one side of the sole to the other)
            a = np.clip(a0 + (a1 - a0) * u, al[foot].min() + .012, al[foot].max() - .014); m = (np.abs(al - a) < .013 * k) & no_leg; x, y = ac[m] - mid, np.maximum(hh[m], 0); lo_ = y < .035 * k; x = np.r_[x, x[lo_].min(), x[lo_].max()]; y = np.r_[y, 0, 0]; i = np.lexsort((y, x)); pts = np.c_[x, y][i]; up_ = []
            for q_ in pts[::-1]:
                while len(up_) > 1 and (lambda e, g: e[0] * g[1] - e[1] * g[0])(up_[-1] - up_[-2], q_ - up_[-2]) <= 0: up_.pop()
                up_.append(q_)
            c = np.array(up_); c = np.concatenate([[[c[0][0], 0]], c, [[c[-1][0], 0]]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; keep_ = np.r_[True, np.diff(l) > 1e-6]; c, l = c[keep_], l[keep_]; s_ = np.linspace(0, l[-1], nv + 1); c = np.c_[np.interp(s_, l, c[:, 0]), np.interp(s_, l, c[:, 1])]
            for _ in range(2): c[1:-1] = (c[:-2] + 2 * c[1:-1] + c[2:]) / 4
            t = np.gradient(c, axis=0); n_ = np.c_[t[:, 1], -t[:, 0]]; n_ /= np.linalg.norm(n_, axis=1, keepdims=True) + 1e-9; n_[0], n_[-1] = [1, 0], [-1, 0]; hull.append(np.c_[c, n_])
        hull = np.array(hull)
        for _ in range(2): hull[1:-1] = (hull[:-2] + 2 * hull[1:-1] + hull[2:]) / 4
        def at(i, j, off=0.): c = hull[i, j, :2] + hull[i, j, 2:] * (pad + off); u = us[i]; tt = toe(u); x, y = c; x *= .04 + .96 * tt; y *= (.30 + .70 * tt) if u > .5 else 1; return d * (a0 + (a1 - a0) * u) + o * (mid + x) + np.array([0, max(0, y), 0])
        ball = lambda v: smooth(ba @ d - .012, ba @ d + .022, v @ d)
        # ---- the sole: the outline on the ground, a little wider, with a rounded edge
        rim = [(us[i], +1) for i in range(nu + 1)] + [(us[i], -1) for i in range(nu, -1, -1)]; n = len(rim); g = []; ex = dict(sneaker=.0045, loafer=.003, sandal=.004, flat=.002, boot=.005)[kind] * k; prof = [(-.004, -sole), (ex, -sole + .004), (ex + .001, -sole * .45), (ex * .7, .001), (-.004, .004)]
        base = []
        for u, sgn in rim: i = np.interp(u, us, np.arange(nu + 1)); i0 = int(min(i, nu - 1)); f_ = i - i0; wd = lambda i: np.abs(hull[i][:3, 0] if sgn > 0 else hull[i][-3:, 0]).max(); t = toe(u); base.append(d * (a0 + (a1 - a0) * u) + o * (mid + sgn * ((wd(i0) * (1 - f_) + wd(i0 + 1) * f_) + pad) * (.10 + .90 * t)))
        base = np.array(base)
        for _ in range(2): base = (np.roll(base, 1, 0) + 2 * base + np.roll(base, -1, 0)) / 4
        t = np.roll(base, -1, 0) - np.roll(base, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; oo = np.cross(t, [0, 1., 0]); oo *= np.sign((oo * (base - base.mean(0))).sum(1).mean()); heel = kind in ("loafer", "boot")
        for e, y in prof: lift = np.where((us[np.r_[np.arange(nu + 1), np.arange(nu, -1, -1)]] > .36) & (y < -sole * .6) & heel, sole * .42, 0) * smooth(.36, .42, us[np.r_[np.arange(nu + 1), np.arange(nu, -1, -1)]]) * smooth(1.0, .75, us[np.r_[np.arange(nu + 1), np.arange(nu, -1, -1)]]); g.append(base + oo * e + np.array([0, 1., 0]) * (y + lift)[:, None])
        v = np.concatenate(g + [g[0].mean(0)[None], g[-1].mean(0)[None]]); fs = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(prof) - 1) for i in range(n)]; fs += [[(i + 1) % n, i, len(v) - 2, len(v) - 2] for i in range(n)] + [[(len(prof) - 1) * n + i, (len(prof) - 1) * n + (i + 1) % n, len(v) - 1, len(v) - 1] for i in range(n)]; c = np.array(v).mean(0); f0 = fs[0]; out_ = np.cross(v[f0[1]] - v[f0[0]], v[f0[3]] - v[f0[0]]) @ (v[f0[0]] - c); fs = [q[::-1] for q in fs] if out_ < 0 else fs; out.append(("sole", v, np.array(fs), np.c_[v @ d, v @ o], ball(v), sd))
        flip = sg < 0; face = lambda q: q[::-1] if flip else q
        if kind == "sandal":  # two bands over the foot and one round the heel
            for u0, wd, lo_, hi_ in ((.70, .050, 0, nv), (.40, .030, 0, nv)):
                S = []; m_ = 5; pr = [(-1, .0004), (-1, .0024), (0, .0032), (1, .0024), (1, .0004)]
                for j in range(nv + 1):
                    for e, h in pr: u = u0 + e * wd / 2 / (a1 - a0) * k; i = np.interp(u, us, np.arange(nu + 1)); i0 = int(min(i, nu - 1)); f_ = i - i0; x = at(i0, j, h * k) * (1 - f_) + at(i0 + 1, j, h * k) * f_; S.append(x)
                S = np.array(S); fs = [face([j * m_ + i, j * m_ + i + 1, (j + 1) * m_ + i + 1, (j + 1) * m_ + i]) for j in range(nv) for i in range(m_ - 1)]; out.append(("strap", S, np.array(fs), np.c_[S @ d, S @ o], ball(S), sd))
            continue
        # ---- the upper: over the toes closed, open round the ankle
        v = np.array([at(i, j) for i in range(nu + 1) for j in range(nv + 1)]); L_ = a1 - a0; low = dict(sneaker=(.070, .058, .088), loafer=(.058, .040, .060), flat=(.050, .022, .030), boot=(.125, .125, .135))[kind]; end = dict(sneaker=.47, loafer=.45, flat=.66, boot=.42)[kind]; fv = v @ d; uu = (fv - a0) / L_; edge = np.interp(uu, [0, .12, .30, end - .03, end], [low[0], low[0] * .97, low[1], low[2] * .96, low[2]]) * k; keep = np.where(uu > end, 1., edge - v[:, 1]); keep = np.maximum(keep, (uu - end + .02) * 3 * (kind != "flat")) if kind != "flat" else np.where((uu > end - .30) & (uu < end), np.maximum(edge - v[:, 1], (np.abs(v @ o - mid) - (.030 * k) * np.sqrt(np.clip(1 - ((uu - end + .30) / .30) ** 2, 0, 1)))), keep)
        fs = np.array([face([i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1]) for i in range(nu) for j in range(nv)]); fs = fs[::1]; v, fs = snip(v, fs, keep); cap = np.concatenate([v]); nn = cloth_frames(v, fs)[:, :, 2]; c = v.mean(0)
        if ((v - c) * nn).sum(1).mean() < 0: fs = fs[:, ::-1]; nn = -nn
        # (its edge has a thickness and an inside)
        add_v, add_f = [v], [fs]; b = len(v)
        for r in rings(fs):
            if v[r][:, 1].mean() < .02 * k: continue
            p = v[r]; m = len(r); t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; oo = np.cross(t, nn[r]); X = np.concatenate([p - nn[r] * .0018 + oo * .0012, p - nn[r] * .0036, p - nn[r] * .0050 - oo * .018]); add_v.append(X); idx = [r, b + np.arange(m), b + m + np.arange(m), b + 2 * m + np.arange(m)]
            for a_, b_ in zip(idx[:-1], idx[1:]): add_f.append(np.array([[a_[(i + 1) % m], a_[i], b_[i], b_[(i + 1) % m]] for i in range(m)]))
            b += 3 * m
        v2, f2 = np.concatenate(add_v), np.concatenate(add_f); out.append(("upper", v2, f2, np.c_[v2 @ d, v2 @ o], ball(v2), sd))
        if kind in ("sneaker", "boot"):  # laces over the tongue
            T = tree(v, fs); S = Sheets()
            for i in range(5):
                u = .47 + i * .055; a = a0 + L_ * u; w_ = (.021 - .001 * i) * k
                def lace(s_, t_, a=a, w_=w_): x = (s_ - .5) * 2 * w_; p = d * (a + (t_ - .5) * .0062 + .004 * np.sin(s_ * np.pi) ) + o * (mid - .004 * k + x) + np.array([0, .16, 0]); h = T.ray_cast(Vector(p), Vector((0, -1, 0)))[0]; return (np.array(h) if h is not None else p * [1, 0, 1] + [0, .05, 0]) + np.array([0, .0016 + .0012 * np.sin(t_ * np.pi), 0])
                S.add(lace if sg > 0 else (lambda s_, t_, l=lace: l(1 - s_, t_)), 6, 2)
            g = S.done(); out.append(("laces", g["v"], g["f"], g["uv"], ball(g["v"]), sd))
    return out, sole
def snip(v, f, val):
    """The faces where `val` is above 0, cut along its zero line."""
    t = mesh("t", np.c_[np.arange(len(v)), np.zeros(len(v)), val], f); bm = bmesh.new(); bm.from_mesh(t.data); bpy.data.objects.remove(t); lay_ = [bm.verts.layers.float.new(f"k{i}") for i in range(3)]; bm.verts.ensure_lookup_table()
    for x, r in zip(bm.verts, v):
        for l, y in zip(lay_, r): x[l] = y
    bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True, dist=1e-6); bmesh.ops.delete(bm, geom=[x for x in bm.verts if not x.link_faces], context="VERTS"); bm.verts.index_update(); q = [[x.index for x in fc.verts] for fc in bm.faces]; full = np.array([[x[l] for l in lay_] for x in bm.verts]); bm.free(); return full, quads([p[:4] for p in q] + [[p[0]] + p[3 + i:5 + i] for p in q for i in range(len(p) - 4)])
