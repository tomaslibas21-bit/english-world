"""The clothes of the two main characters, cut and sewn from panels as real ones are and draped over the body by Blender's
cloth simulation: python3 hero_wear.py man|woman DIR [show]   (reads DIR/<who>-body.npz, writes DIR/<who>-wear.npz)
SEASON=fall: what they wear in Maple Harbor's October instead (hero_fall.py says how those are cut: jeans, a knit, its collar)"""
import bpy, bmesh, sys, os, math, time, numpy as np
from mathutils.bvhtree import BVHTree
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
WHO, DIR = sys.argv[1], sys.argv[2]; SHOW = len(sys.argv) > 3; MAN = WHO == "man"; FAST = os.environ.get("FAST"); FALL = os.environ.get("SEASON") == "fall"; B = np.load(f"{DIR}/{WHO}-body.npz"); NAMES = list(B["names"]); W = B["W"]; P = B["P"]; P0 = B["raised"]; PH = B["half"]; J = {b: B["J"][i] for i, b in enumerate(NAMES)}; J0 = {b: B["raisedJ"][i] for i, b in enumerate(NAMES)}
zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); yup = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1); smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mesh(name, v, f): me = bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v], [], [list(dict.fromkeys(int(i) for i in q)) for q in f]); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def evaluated(o): d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", v); f = [list(p.vertices) for p in me.polygons]; e.to_mesh_clear(); return v.reshape(-1, 3), f
def normal(v, f):
    t = mesh("n", v, f); n = np.empty(len(v) * 3); t.data.vertices.foreach_get("normal", n); bpy.data.objects.remove(t); return n.reshape(-1, 3)
A = lambda *n: sum(W[:, NAMES.index(b)] for b in NAMES if b.split("_")[0] in n); ARM = A("upperarm", "lowerarm", "hand", "index", "middle", "ring", "pinky", "thumb"); LEG = A("thigh", "calf", "foot", "ball"); tights = [f for f, g in zip(BASE_F, BASE_G) if g == "helper-tights"]; body_f = [f for f, g in zip(BASE_F, BASE_G) if g == "body"]
PEL, NECK, SH, KNEE, SPN = J0["pelvis"][1], J0["neck_01"], J0["upperarm_l"], J0["calf_l"][1], J0["spine_03"][1]
def down(p, s): a, b = J0[f"upperarm_{s}"], J0[f"lowerarm_{s}"]; d = b - a; return ((p - a) @ d) / (d @ d)
ARMT = np.where(P0[:, 0] > 0, down(P0, "l"), down(P0, "r"))
def fore(p, s): a, b = J0[f"lowerarm_{s}"], J0[f"hand_{s}"]; d = b - a; return ((p - a) @ d) / (d @ d)
_f = np.where(P0[:, 0] > 0, fore(P0, "l"), fore(P0, "r")); _w = A("lowerarm", "hand"); ARMT = np.where(_w > .02, np.where(_f > 0, 1 + _f, np.minimum(ARMT, 1)), np.minimum(ARMT, 1.0))
quads = lambda fs: np.array([q for f in fs for q in ([f + [f[-1]]] if len(f) == 3 else [f] if len(f) == 4 else [[f[0], f[i], f[i + 1], f[i + 1]] for i in range(1, len(f) - 1)])])
# ---- the same rounding as person.ts `refine`: points, then edges, then faces
def refine(f, sets, flat=False):
    f = np.asarray(f); nf = len(f); tri = f[:, 2] == f[:, 3]; n = max(int(f.max()) + 1, len(sets[0])); em, U, V, F0, F1, fe = {}, [], [], [], [], np.zeros((nf, 4), int)
    for i in range(nf):
        c = 3 if tri[i] else 4
        for j in range(c):
            a, b = int(f[i, j]), int(f[i, (j + 1) % c]); k = (a, b) if a < b else (b, a); e = em.get(k)
            if e is None: e = em[k] = len(U); U.append(a); V.append(b); F0.append(i); F1.append(-1)
            else: F1[e] = i
            fe[i, j] = e
    U, V, F0, F1 = map(np.array, (U, V, F0, F1)); ne = len(U); out = []
    for i in range(nf):
        c = 3 if tri[i] else 4
        for j in range(c): out.append([f[i, j], n + fe[i, j], n + ne + i, n + fe[i, (j + c - 1) % c]])
    val = np.bincount(U, minlength=n) + np.bincount(V, minlength=n); rimE = F1 < 0; rim = np.bincount(U[rimE], minlength=n) + np.bincount(V[rimE], minlength=n); res = []
    for a in sets:
        a = np.asarray(a, float); a2 = a.reshape(len(a), -1); w = np.where(tri, 3, 4); fc = np.stack([a2[f[:, j]] for j in range(4)], 0); fp = np.where(tri[:, None], fc[:3].sum(0) / 3, fc.sum(0) / 4); m = (a2[U] + a2[V]) / 2; ep = m.copy(); q = ~rimE; vp = a2.copy()
        if not flat:
            ep[q] = m[q] / 2 + (fp[F0[q]] + fp[F1[q]]) / 4; Q = np.zeros_like(a2); inner = (rim == 0)
            for j in range(4): ok = (~tri | (j < 3)) & inner[f[:, j]]; np.add.at(Q, f[ok, j], fp[ok])
            for x, y in ((U, V), (V, U)): e = q & inner[x]; np.add.at(Q, x[e], 2 * m[e]); e = rimE; np.add.at(Q, x[e], a2[y[e]])
            ok = inner & (val > 0); vp[ok] = (Q[ok] / val[ok, None] + (val[ok, None] - 3) * a2[ok]) / val[ok, None]; e2 = rim == 2; vp[e2] = a2[e2] * .75 + Q[e2] / 8
        res.append(np.concatenate([vp, ep, fp]).reshape((n + ne + nf,) + a.shape[1:]))
    return np.array(out), res
def nrm(v, f): f = np.asarray(f); n = np.zeros_like(v); c = np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3]] - v[f[:, 1]]); [np.add.at(n, f[:, j], np.where((f[:, 3] == f[:, 2])[:, None] & (j == 3), 0, c)) for j in range(4)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
# ---- cutting out: a piece of the smooth suit over the body, held off it, cut along lines (cloth goes where a line's field is > 0)
def garment(keep, out, cuts=(), seams=(), soft=3, shape=None):
    ok = keep; fs = [f for f in tights if all(ok[i] for i in f)]; used = sorted({i for f in fs for i in f}); m = {v: k for k, v in enumerate(used)}; f = [[m[i] for i in q] for q in fs]; u = np.array(used); g = P0[u].copy(); nn = yup(normal(zup(g), f)); g = g + nn * out(P0[u], ARM[u], ARMT[u])[:, None]; att = np.stack([ARM[u], ARMT[u], LEG[u]], 1)
    def up(x): t = mesh("t", x, f); t.modifiers.new("s", "SUBSURF").levels = 1; r = evaluated(t); bpy.data.objects.remove(t); return r
    v, q = up(g); L = up(att)[0]
    if shape: v = shape(v, L)
    for k, (c, clear) in enumerate([(c, True) for c in cuts] + [(c, False) for c in seams]):
        t = mesh("t", np.stack([v[:, 0], v[:, 1], c(v, L)], 1), q); bm = bmesh.new(); bm.from_mesh(t.data); bpy.data.objects.remove(t); lay = [bm.verts.layers.float.new(f"k{i}") for i in range(6)]; bm.verts.ensure_lookup_table(); full = np.concatenate([v, L], 1)
        for x, r in zip(bm.verts, full):
            for l, y in zip(lay, r): x[l] = y
        bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_outer=False, clear_inner=clear, dist=2e-4 if clear else 6e-4)
        bmesh.ops.delete(bm, geom=[x for x in bm.verts if not x.link_faces], context="VERTS"); bm.verts.index_update(); full = np.array([[x[l] for l in lay] for x in bm.verts]); q = [[x.index for x in fc.verts] for fc in bm.faces]; bm.free(); v, L = full[:, :3], full[:, 3:]
    # (slivers left by the cuts are drawn into their neighbours)
    for _ in range(soft):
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
    print("  cut", len(v), "points", len(q), "faces"); return v, quads(q), L
Y = lambda v: v[:, 1]; axis_d = lambda v: np.hypot(v[:, 0], (v[:, 2] - NECK[2] + .004) * .95); fr = lambda v: v[:, 2] - NECK[2] - .004; back = lambda v: smooth(-.02, -.06, v[:, 2] - NECK[2])
# ---- draping: the body lowers its arms while the cloth falls
def booted(thick):
    """How much further out feet and ankles are in boots."""
    if not thick: return 0
    n = yup(normal(zup(P[:13380]), body_f)); return n * (thick * smooth(.175, .150, P[:13380, 1]) * (LEG[:13380] > .5))[:, None]
def drape(name, v, f, L, pin, frames=60, bend=.6, stiff=22, mass=.25, gap=.0035, shrink=0.0, quality=5, own=False, still=False, over=(), loose=None, arms=True, shod=0.0, wrist=1.75, firm=None, rest=None):
    """`v`: points as cut, round the body with raised arms; `pin`: how firmly each point goes with the body (0 to 1). Returns them as they hang.
    `over`: clothes worn under it (points, faces); `loose`: how much longer the cloth is than it was cut (share, each point).
    `own`: the cloth also keeps off itself; `still`: the arms are down already (a finer cloth laid on from a coarser one).
    `loose` below 0: it draws together (ribbing); `shod`: how thick the boots are that it falls on (m); `wrist`: how far down the arm it lies; `firm`: where it hardly bends (0 to 1, each point); `rest`: how the body stands in the end (else P)."""
    END = P if rest is None else rest; t0 = time.time(); src = P0[TG]; from scipy.spatial import cKDTree; d, i = cKDTree(src).query(v, 8); w = 1 / (d ** 2 + 2e-5); w /= w.sum(1, keepdims=True); go = lambda T: v + ((T[TG][i] - src[i]) * w[..., None]).sum(1); keys = [go(PH), go(END)] if not still else [v, v]
    # the body as something to fall on: hands out of the way
    keep = [q for q in body_f if max(ARM[j] * (ARMT[j] > (wrist if arms else -9)) for j in q) < .5 and max(HEADW[j] for j in q) < .6]; feet = booted(shod) + (padded() if FALL and arms else 0); col = mesh("body", zup((END if still else P0)[:13380] + feet), keep)
    def key(o, base, L2):
        o.shape_key_add(name="Basis")
        for n, k in enumerate(L2):
            s = o.shape_key_add(name=f"k{n}"); s.data.foreach_set("co", zup(k).ravel()); a, b = (3, 14), (14, 26)
            for fr_, val in (((a[0], 0), (a[1], 1), (b[1], 0)) if n == 0 else ((b[0], 0), (b[1], 1))): s.value = val; s.keyframe_insert("value", frame=fr_)
    still or key(col, None, [PH[:13380] + feet, END[:13380] + feet]); under = []
    for k_, (ov, of_) in enumerate(over): u_ = mesh(f"under{k_}", zup(ov), of_); u_.modifiers.new("c", "COLLISION"); u_.collision.thickness_outer = gap; u_.collision.thickness_inner = .012; u_.collision.cloth_friction = 6; under.append(u_)
    cm = col.modifiers.new("c", "COLLISION"); col.collision.thickness_outer = gap; col.collision.thickness_inner = .02; col.collision.cloth_friction = 6; col.collision.damping = .3
    o = mesh(name, zup(v), f); still or key(o, None, keys); vg = o.vertex_groups.new(name="pin")
    for j, x in enumerate(pin):
        if x > .01: vg.add([j], float(x), "REPLACE")
    c = o.modifiers.new("cloth", "CLOTH"); s = c.settings; s.quality = quality; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .35; s.bending_stiffness = bend; s.bending_model = "ANGULAR"; s.tension_damping = s.compression_damping = 8; s.shear_damping = 8; s.bending_damping = .6; s.air_damping = 1.6; s.vertex_group_mass = "pin"; s.pin_stiffness = 2; s.shrink_min = shrink
    if loose is not None:
        lo = float(min(0, -loose.max())); vl = o.vertex_groups.new(name="loose")
        if FALL:  # (Blender never lets the largest be below the smallest: weight 0 is the loosest cloth, 1 what draws together most)
            hi = float(max(0, -loose.min())); s.shrink_min = lo; s.shrink_max = hi; s.vertex_group_shrink = "loose"; [vl.add([j], float((-x - lo) / max(1e-6, hi - lo)), "REPLACE") for j, x in enumerate(loose)]
        else:
            s.shrink_min = 0; s.shrink_max = lo; s.vertex_group_shrink = "loose"
            for j, x in enumerate(loose):
                if x > 1e-4: vl.add([j], float(x / -lo), "REPLACE")
    if firm is not None:
        vf_ = o.vertex_groups.new(name="firm"); s.vertex_group_bending = "firm"; s.bending_stiffness_max = bend * 9; [vf_.add([j], float(x), "REPLACE") for j, x in enumerate(firm) if x > .01]
    k = c.collision_settings; k.use_collision = True; k.collision_quality = 2; k.distance_min = gap; k.use_self_collision = own; k.self_distance_min = .0022; k.self_friction = 3; c.point_cache.frame_start, c.point_cache.frame_end = 1, frames; sc.frame_start, sc.frame_end = 1, frames
    for fno in range(1, frames + 1): sc.frame_set(fno)
    r, _ = evaluated(o); r = yup(r); bpy.data.objects.remove(o); bpy.data.objects.remove(col); [bpy.data.objects.remove(u_) for u_ in under]; mv = np.linalg.norm(r - keys[1], axis=1); print(f"  {name}: draped in {time.time() - t0:.0f} s, moved {mv.mean() * 100:.1f} cm, most {mv.max() * 100:.1f}"); return r
TG = group("helper-tights"); HEADW = A("head"); C = {}
def hang(v, L, y0, share, slack):
    """A straight cut: below the chest the cloth keeps the chest's distance from the middle."""
    t = L[:, 0] < .4; c = np.array([0, NECK[2] - .02]); d = v[:, [0, 2]] - c; r = np.linalg.norm(d, axis=1); a = np.arctan2(d[:, 0], d[:, 1]); top = t & (v[:, 1] > y0 - .05) & (v[:, 1] < y0 + .07); K = 48; far = np.zeros(K)
    for i in range(K): q = np.abs((a[top] - (i + .5) / K * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi) < .2; far[i] = r[top][q].max() if q.any() else 0
    far = np.where(far == 0, far[far > 0].mean(), far); far = np.array([far[np.arange(i - 1, i + 2) % K].mean() for i in range(K)]); x = (a / (2 * np.pi) * K - .5) % K; i = x.astype(int); f = far[i % K] * (1 - (x - i)) + far[(i + 1) % K] * (x - i)
    low = smooth(y0, y0 - .10, v[:, 1]) * t; want = f * (1 - .05 * np.abs(np.sin(a))) + slack * smooth(y0 - .1, y0 - .4, v[:, 1]); n = np.maximum(r, r + (want - r) * share * low); v = v.copy(); v[:, [0, 2]] = c + d * (n / np.maximum(r, 1e-6))[:, None]; return v
# ---- unrolled flat, as the pattern pieces a tailor would cut: the cloth's own metres
def unroll(v, f, cut):
    """`cut`: the edges (pairs of points) that are seams. Returns points on the flat (m), which point each is, the faces over them, each one's piece."""
    t = mesh("u", zup(v), f); me = t.data; e = np.empty(len(me.edges) * 2, int); me.edges.foreach_get("vertices", e); e = e.reshape(-1, 2); me.edges.foreach_set("use_seam", [(min(a, b), max(a, b)) in cut for a, b in e.tolist()]); bpy.context.view_layer.objects.active = t; t.select_set(True); me.uv_layers.new(name="u"); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.unwrap(method="ANGLE_BASED", margin=0.0); bpy.ops.object.mode_set(mode="OBJECT"); u = np.empty(len(t.data.uv_layers[0].data) * 2); t.data.uv_layers[0].data.foreach_get("uv", u); u = u.reshape(-1, 2); polys = [list(p.loop_indices) for p in t.data.polygons]; vs = np.empty(len(t.data.loops), int); t.data.loops.foreach_get("vertex_index", vs); bpy.data.objects.remove(t)
    # (points of one piece that lie on each other are one)
    key, idx, uv, own, ft = {}, np.zeros(len(vs), int), [], [], []
    for l in range(len(vs)): k = (vs[l], round(u[l, 0], 5), round(u[l, 1], 5)); idx[l] = key.setdefault(k, len(key)); (uv.append(u[l]), own.append(vs[l])) if idx[l] == len(uv) else None
    uv, own = np.array(uv), np.array(own); par = np.arange(len(uv))
    def root(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for p in polys:
        q = [int(idx[l]) for l in p]; ft.append(q + [q[-1]] if len(q) == 3 else q)
        for x in q[1:]: par[root(x)] = root(q[0])
    piece = np.array([root(a) for a in range(len(uv))]); names = np.unique(piece); piece = np.searchsorted(names, piece); ft = np.array(ft); fp = piece[ft[:, 0]]; X = v[own]
    for k in range(len(names)):
        m = piece == k; F = ft[fp == k]; a3 = np.linalg.norm(np.cross(X[F[:, 2]] - X[F[:, 0]], X[F[:, 3]] - X[F[:, 1]]), axis=1).sum(); d1, d2 = uv[F[:, 2]] - uv[F[:, 0]], uv[F[:, 3]] - uv[F[:, 1]]; cr = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; q = uv[m] - uv[m].mean(0); q *= np.sqrt(a3 / np.abs(cr).sum())
        # upright, and seen from outside
        g = np.linalg.lstsq(np.c_[q, np.ones(len(q))], X[m][:, 1], rcond=None)[0][:2]; an = np.arctan2(g[0], g[1]); c, z = np.cos(an), np.sin(an); q = q @ np.array([[c, z], [-z, c]]);
        uv[m] = q
    return uv, own, ft, piece
def along_arm(v, L):
    """How far in front of the arm's bones each point is, and how far above them (across the arm)."""
    F, U = np.zeros(len(v)), np.zeros(len(v))
    for s_, k in (("l", 1), ("r", -1)):
        for x, y, far in (("upperarm", "lowerarm", False), ("lowerarm", "hand", True)): a = J0[f"{x}_{s_}"]; d = J0[f"{y}_{s_}"] - a; d = d / np.linalg.norm(d); u = np.array([0, 1., 0]) - d * d[1]; u /= np.linalg.norm(u); f = np.cross(d, u) * k; m = (v[:, 0] * k > 0) & ((L[:, 1] > 1) == far); F[m] = (v[m] - a) @ f; U[m] = (v[m] - a) @ u
    return F, U
def side_seam(v, L):
    """Front and back meet on top of the shoulders and down the sides; the sleeves close under the arms."""
    w = smooth(.15, .75, L[:, 0]); return (v[:, 2] - (NECK[2] - .012)) * (1 - w) + along_arm(v, L)[0] * w
def beneath(v, L):
    """(not along the top of the sleeves)"""
    return (armhole(v, L) <= 0) | (along_arm(v, L)[1] < 0)
side_seam.where = beneath
def armhole(v, L):
    """Where the sleeves are sewn in: a plane through the end of the shoulder and the armpit."""
    r = np.full(len(v), -1.0)
    for s_, k in (("l", 1), ("r", -1)): a, b = J0[f"upperarm_{s_}"], J0[f"lowerarm_{s_}"]; d = (b - a) / np.linalg.norm(b - a); n = d * .62 + np.array([k * .55, 0, 0]); n /= np.linalg.norm(n); m = v[:, 0] * k > 0; q = v[m] - a; t = q @ d; r[m] = np.where((L[m, 1] > .8) & (L[m, 0] > .5), .05, np.minimum((q - d * (.016 if MAN else .012)) @ n, (.108 if MAN else .092) - np.linalg.norm(q - np.outer(t, d), axis=1)))
    return r
def seams_of(v, f, L, fields):
    """The edges between faces that lie on different sides of a seam."""
    X, l = v[f].mean(1), L[f].mean(1); side = np.stack([c(X, l) > 0 for c in fields], 1) if fields else np.zeros((len(f), 0), bool); e, r = {}, set()
    for i, q in enumerate(f.tolist()):
        for j in range(4):
            a, b = q[j], q[(j + 1) % 4]
            if a == b: continue
            k = (min(a, b), max(a, b)); o = e.setdefault(k, i)
            if o != i and any(side[o][j_] != side[i][j_] and (not hasattr(c, "where") or c.where((v[a] + v[b])[None] / 2, (L[a] + L[b])[None] / 2)[0]) for j_, c in enumerate(fields)): r.add(k)
    return r
# ================================================================ his and her things
G = {}  # name: how it is cut, sewn, held and how it falls
if MAN:
    # light chinos: a straight leg down to the ankle
    crotch = J0["thigh_l"][2]; outseam = lambda v, L: v[:, 2] - (crotch + .004); middle = lambda v, L: v[:, 0]; LOW = .098
    def legs(v, L):
        """Below the thigh the leg of the trousers is a straight tube, not the calf's shape."""
        v = v.copy()
        for k, s_ in ((1, "l"), (-1, "r")):
            m = (v[:, 0] * k > 0) & (v[:, 1] < KNEE + .16); y = v[m, 1]; a, b_, c = J0[f"thigh_{s_}"], J0[f"calf_{s_}"], J0[f"foot_{s_}"]; t = np.clip((a[1] - y) / (a[1] - b_[1]), 0, 1); u = np.clip((b_[1] - y) / (b_[1] - c[1]), 0, 1); mid = np.where((y > b_[1])[:, None], a[[0, 2]] * (1 - t[:, None]) + b_[[0, 2]] * t[:, None], b_[[0, 2]] * (1 - u[:, None]) + c[[0, 2]] * u[:, None]) + np.array([0, -.012]) * smooth(KNEE + .1, KNEE - .1, y)[:, None]; d = v[m][:, [0, 2]] - mid; r = np.linalg.norm(d, axis=1); want = np.interp(y, [0, .10, KNEE - .12, KNEE, KNEE + .16], [.0575, .058, .067, .075, .080]); q = smooth(KNEE + .16, KNEE + .04, y); n = r + (np.maximum(want, r + .003) - r) * q; v[np.ix_(m, [0, 2])] = mid + d / np.maximum(r, 1e-6)[:, None] * n[:, None]
        return v
    G["trousers"] = dict(keep=(P0[:, 1] < PEL + .085) & (P0[:, 1] > .045) & (ARM < .3), out=lambda p, a, t: .0045 + .010 * smooth(PEL + .02, PEL - .12, p[:, 1]), cuts=[lambda v, L: Y(v) - LOW, lambda v, L: PEL + .056 - Y(v)], seams=[outseam, middle], soft=5, shape=legs, pin=lambda v, L: smooth(Y(v).max() - .035, Y(v).max() - .012, Y(v)), bend=1.0, stiff=30, snug=.0030, loose=lambda v, L: .015 + .02 * np.exp(-((Y(v) - KNEE) / .09) ** 2) + .02 * np.exp(-((Y(v) - LOW) / .06) ** 2) + .012 * np.exp(-((Y(v) - PEL + .1) / .06) ** 2))
    # the linen shirt: two buttons open, its front tucked in behind the buckle, round tails at the sides and behind, sleeves up to the forearm
    Rn = .070; VEE = SH[1] - .105; half = lambda x: smooth(.180, .034, np.abs(x - .006)); front = lambda v: smooth(NECK[2] - .02, NECK[2] + .02, v[:, 2]); hemy = lambda v: PEL - .062 - .022 * np.cos(2 * np.arctan2(v[:, 0], v[:, 2] - NECK[2])) + .118 * half(v[:, 0]) * front(v)
    hem = lambda v, L: np.where(L[:, 0] < .5, Y(v) - hemy(v), 1.0); sleeve = lambda v, L: np.where(L[:, 0] > .5, (1.36 - L[:, 1]) * .25, 1.0); gap_ = lambda y: .052 * np.clip((y - VEE) / (NECK[1] - .06 - VEE), 0, 1.4) ** 1.15
    vee = lambda v, L: -np.where((fr(v) > 0) & (L[:, 0] < .5) & (Y(v) > VEE - .02), gap_(Y(v)) * 1.0 + (Y(v) - VEE) * .02 - np.abs(v[:, 0]) - .0005, -1.0)
    keep = (P0[:, 1] > PEL - .16) & ((ARM < .5) | (ARMT < 1.6)) & (P0[:, 1] < NECK[1] + .03); out = lambda p, a, t: np.where(a > .4, .0055 + .0065 * smooth(.05, .8, t) + .004 * smooth(.8, 1.3, t), .0070 + .008 * smooth(SH[1] - .03, PEL, p[:, 1])); shape = lambda v, L: tucked(hang(v, L, SH[1] - .13, .34, 0), L)
    def tucked(v, L):
        """What goes in behind the belt lies close on the trousers there."""
        c = DONE["trousers"]; T = BVHTree.FromPolygons([tuple(x) for x in c["v"]], [list(dict.fromkeys(q)) for q in c["f1"].tolist()]); m = np.where((L[:, 0] < .5) & (v[:, 2] > NECK[2]), half(v[:, 0]) * smooth(PEL + .085, PEL + .055, Y(v)), 0); v = v.copy()
        for i in np.where(m > .01)[0]: q, n, _, _ = T.find_nearest(tuple(v[i])); q, n = np.array(q), np.array(n); s_ = (v[i] - q) @ n; v[i] += n * ((.0014 - s_) * m[i])
        return v
    tuck = lambda v, L: np.where((L[:, 0] < .5) & (v[:, 2] > NECK[2]), half(v[:, 0]) * smooth(PEL + .064, PEL + .054, Y(v)), 0)
else:
    HEM = PEL + .165; Rn = .058; top = NECK[1] - .055; gap_ = lambda y: .036 + .036 * np.clip((top - y) / (top - HEM), 0, 1.1) ** .9
    sleeve = lambda v, L: np.where(L[:, 0] > .5, (.60 - L[:, 1]) * .3, 1.0); hem = lambda v, L: np.where(L[:, 0] < .5, Y(v) - HEM, 1.0); keep = (P0[:, 1] > HEM - .07) & ((ARM < .5) | (ARMT < .88)) & (P0[:, 1] < NECK[1] + .03)
    out = lambda p, a, t: np.where(a > .4, .007 + .015 * smooth(.05, .7, t), .008 + .009 * smooth(SH[1] - .03, HEM, p[:, 1])); shape = lambda v, L: hang(v, L, SH[1] - .10, .62, .003)
    LO = J0["thigh_l"][1] - .155; crotch = J0["thigh_l"][2]; outseam = lambda v, L: v[:, 2] - (crotch + .002); middle = lambda v, L: v[:, 0]
    G["shorts"] = dict(keep=(P0[:, 1] < PEL + .150) & (P0[:, 1] > LO - .07) & (ARM < .3), out=lambda p, a, t: .0035 + .003 * smooth(PEL + .10, PEL, p[:, 1]) + .013 * smooth(PEL - .06, LO, p[:, 1]), cuts=[lambda v, L: Y(v) - LO - .012 * smooth(.02, .16, np.abs(v[:, 0])), lambda v, L: PEL + .118 - Y(v)], seams=[outseam, middle], soft=4, pin=lambda v, L: smooth(Y(v).max() - .06, Y(v).max() - .02, Y(v)), bend=4, stiff=45, snug=.0034)
    TOPH = PEL + .190; line = lambda v: SH[1] - .062 + 2.2 * v[:, 0] ** 2; strap = lambda v: .0125 - np.abs(np.abs(v[:, 0]) - .082 + (Y(v) - SH[1]) * .25); scoop = lambda v, L: -np.minimum(np.where(fr(v) > -.03, Y(v) - line(v), Y(v) - (SH[1] - .10)), -strap(v))
    G["top"] = dict(keep=(P0[:, 1] > TOPH - .05) & (P0[:, 1] < NECK[1] - .02) & (ARM < .4), out=lambda p, a, t: p[:, 1] * 0 + .004, cuts=[scoop, lambda v, L: Y(v) - TOPH], seams=[lambda v, L: v[:, 2] - (NECK[2] - .010)], soft=3, tight=True)
Rn_ = (lambda v: Rn - .0125 * smooth(.35, .95, back(v))) if MAN else (lambda v: Rn)
neck_cut = lambda v, L: -np.where(L[:, 0] < .4, np.minimum(Rn_(v) - axis_d(v), (Y(v) - (NECK[1] - .075 + .062 * back(v))) * 2), -1.0); open_cut = vee if MAN else lambda v, L: -np.where((fr(v) > 0) & (L[:, 0] < .5), gap_(Y(v)) - np.abs(v[:, 0]), -1.0)
G["shirt"] = dict(keep=keep, out=out, cuts=[hem, sleeve, neck_cut, open_cut], seams=[side_seam, armhole], soft=3, shape=shape, pin=lambda v, L: np.maximum(np.where(L[:, 0] < .4, smooth(Rn + .035, Rn + .004, axis_d(v)) * (Y(v) > NECK[1] - .13), 0), tuck(v, L) if MAN else 0), bend=.55 if MAN else .4, stiff=22, over=["trousers"] if MAN else ["top"], loose=(lambda v, L: np.where(L[:, 0] > .5, .024 + .038 * smooth(.55, 1.05, L[:, 1]), .012 + .026 * np.exp(-((Y(v) - PEL - .13) / .09) ** 2) * (1 + back(v)) + .01 * smooth(SH[1] - .1, PEL, Y(v)))) if MAN else (lambda v, L: np.where(L[:, 0] > .5, .02, .015)))
if FALL: G = {}; exec(compile(open(__file__.rsplit("/", 1)[0] + "/hero_fall.py").read(), "hero_fall.py", "exec"))
def calm(v, f, n, k=.35, hold=None):
    """Takes the fine tremble out of draped cloth, its edges along themselves."""
    f = np.asarray(f); a = np.concatenate([f[:, 0], f[:, 1], f[:, 2], f[:, 3]]); b = np.concatenate([f[:, 1], f[:, 2], f[:, 3], f[:, 0]]); ok = a != b; a, b = a[ok], b[ok]; e = np.unique(np.sort(np.c_[a, b], 1), axis=0, return_counts=True); E, c = e; rim = np.zeros(len(v), bool); rim[E[c == 1].ravel()] = True; inn = ~(rim[E[:, 0]] & (c == 2)); x, y = E[:, 0], E[:, 1]
    X, Y_ = np.concatenate([x, y]), np.concatenate([y, x]); C2 = np.concatenate([c, c]); use = ~rim[X] | (C2 == 1); X, Y_ = X[use], Y_[use]; d = np.bincount(X, minlength=len(v)).astype(float); d[d == 0] = 1
    for i in range(n * 2): m = np.stack([np.bincount(X, v[Y_, j], len(v)) for j in range(3)], 1) / d[:, None]; g = k if i % 2 == 0 else -k * 1.04; v = v + (m - v) * g * (1 if hold is None else (1 - hold))[:, None] if hold is not None else v + (m - v) * g
    return v
DONE = {k: dict(np.load(f"{DIR}/{WHO}-{k}-cloth.npz")) for k in (("jeans",) if FALL else ("trousers", "top", "shorts", "belt")) if os.path.exists(f"{DIR}/{WHO}-{k}-cloth.npz")}
def dress(nm):
    g = G[nm]; v, f, L = garment(g["keep"], g["out"], g["cuts"], g["seams"], g.get("soft", 3), g.get("shape")); cut = seams_of(v, f, L, g["seams"]); uv, own, ft, piece = unroll(v, f, cut); print("  pieces", len(np.unique(piece)), [np.ptp(uv[piece == k], axis=0).round(2).tolist() for k in np.unique(piece)])
    f1, (v1, L1) = refine(f, [v, L])
    if g.get("tight"):  # (knitted: it lies on the body; the dip between the breasts and along the spine is spanned)
        from scipy.spatial import cKDTree; d, i = cKDTree(P0[TG]).query(v1, 8); w = 1 / (d ** 2 + 2e-5); w /= w.sum(1, keepdims=True); r = v1 + ((P[TG][i] - P0[TG][i]) * w[..., None]).sum(1); r = calm(r, f1, 6, .5); T = BVHTree.FromPolygons([tuple(x) for x in P[:13380]], [list(q) for q in body_f])
        for k in range(len(r)): c, n, _, _ = T.find_nearest(tuple(r[k])); c, n = np.array(c), np.array(n); s = (r[k] - c) @ n; r[k] += n * max(0, .0028 - s)
        r = calm(r, f1, 1, .3)
    else:
        under = [(DONE[k]["v"], DONE[k]["f1"]) for k in g.get("over", []) if k in DONE] + [(b_["v"], [q for q in b_["f1"].tolist() if not (MAN and max(abs(b_["v"][j, 0]) for j in q) < .15 and b_["v"][q[0], 2] > 0)]) for b_ in [DONE.get("belt")] if b_ is not None and nm == "shirt"]; lo = g.get("loose"); top = nm in ("shirt", "knit"); kw = dict(bend=g["bend"], stiff=g["stiff"], mass=g.get("mass", .25), over=under, arms=top, shod=g.get("shod", 0), wrist=g.get("wrist", 1.75), rest=OUT_ if FALL and top else None); again = lambda x: np.maximum(x, 0); fi = g.get("firm"); a = drape(nm, v, f, L, g["pin"](v, L), loose=lo(v, L) if lo else None, firm=fi(v, L) if fi else None, **kw); _, (r1,) = refine(f, [a]); r = drape(nm + " fine", r1, f1, L1, g["pin"](v1, L1), frames=26, still=True, **{**kw, "bend": g["bend"] * .4}, loose=again(lo(v1, L1)) * (.55 if top else .3) if lo else None, firm=fi(v1, L1) if fi else None); r = calm(r, f1, g.get("calm", 2 if top else 3), .45)
    if g.get("snug"):  # (the waistband hugs the waist)
        T = BVHTree.FromPolygons([tuple(x) for x in P[:13380]], [list(q) for q in body_f]); top_ = r[:, 1].max(); w = smooth(top_ - .070, top_ - .026, r[:, 1])
        for k in np.where(w > .01)[0]: c, n, _, _ = T.find_nearest(tuple(r[k])); c, n = np.array(c), np.array(n); r[k] += n * ((g["snug"] - (r[k] - c) @ n) * w[k])
    if (MAN and nm == "shirt") or nm == "knit": r = bridged(r, f1, L1)
    if FALL and top:  # (the arms hang further out while the cloth falls, or they would press on the hem; now it goes with them to where they are)
        from scipy.spatial import cKDTree; d, i = cKDTree(P0[TG]).query(v1, 8); w = 1 / (d ** 2 + 2e-5); w /= w.sum(1, keepdims=True); r = r + ((P - OUT_)[TG][i] * w[..., None]).sum(1)
    if g.get("rib"): k = g["rib"](v1, L1); r = trim(calm(r, f1, 14, .5, hold=1 - k), f1, 30); r = calm(r, f1, 6, .5, hold=1 - k)  # (ribbing keeps its line)
    r = trim(r, f1, 10 if nm in ("shirt", "knit") else 4)
    if g.get("hem"): r = g["hem"](r, f1, v1, L1); return dict(v=r, f=f, f1=f1, L=L1, n=len(v), uv=uv, ft=ft, piece=piece, own=own)
def bridged(v, f, L):
    """Behind and below the waist the cloth spans from one side of the seat to the other."""
    v = v.copy(); t = (L[:, 0] < .4) & (v[:, 2] < NECK[2] - .01); add = np.zeros(len(v)); Y0 = np.arange(v[t, 1].min() - .01, PEL + .16, .008)
    for y in Y0:
        q = t & (np.abs(v[:, 1] - y) < .010); m = t & (np.abs(v[:, 1] - y) <= .004)
        if q.sum() < 12 or not m.any(): continue
        p = v[q][:, [0, 2]]; p = p[np.argsort(p[:, 0])]; H = []
        for a in p:  # (the outer line of the slice: the lower hull, since behind is less than 0)
            while len(H) > 1 and (H[-1][0] - H[-2][0]) * (a[1] - H[-2][1]) - (H[-1][1] - H[-2][1]) * (a[0] - H[-2][0]) <= 0: H.pop()
            H.append(a)
        H = np.array(H); add[m] = np.minimum(0, np.interp(v[m, 0], H[:, 0], H[:, 1]) - v[m, 2])
    k = smooth(PEL + .15, PEL + .02, v[:, 1]) * .88; mv = np.zeros_like(v); mv[:, 2] = add * k * smooth(.155, .115, np.abs(v[:, 0])); f = np.asarray(f); a = np.concatenate([f[:, 0], f[:, 1], f[:, 2], f[:, 3]]); b = np.concatenate([f[:, 1], f[:, 2], f[:, 3], f[:, 0]]); d = np.maximum(np.bincount(a, minlength=len(v)), 1)
    for _ in range(4): mv = .4 * mv + .6 * np.stack([np.bincount(a, mv[b, j], len(v)) for j in range(3)], 1) / d[:, None]
    print("  spanned behind, most", round(float(-mv.min()) * 1000, 1), "mm"); return v + mv
def trim(v, f, n):
    """Open edges run on smoothly; what lies next to them goes along."""
    f = np.asarray(f); a = np.concatenate([f[:, 0], f[:, 1], f[:, 2], f[:, 3]]); b = np.concatenate([f[:, 1], f[:, 2], f[:, 3], f[:, 0]]); ok = a != b; E, c = np.unique(np.sort(np.c_[a[ok], b[ok]], 1), axis=0, return_counts=True); R = E[c == 1]; x, y = np.concatenate([R[:, 0], R[:, 1]]), np.concatenate([R[:, 1], R[:, 0]]); d = np.bincount(x, minlength=len(v)); on = d == 2; w = v.copy()
    for i in range(n * 2): m = np.stack([np.bincount(x, w[y, j], len(v)) for j in range(3)], 1) / np.maximum(d, 1)[:, None]; w = np.where(on[:, None], w + (m - w) * (.5 if i % 2 == 0 else -.52), w)
    mv = w - v; X, Y_ = np.concatenate([E[:, 0], E[:, 1]]), np.concatenate([E[:, 1], E[:, 0]]); dd = np.maximum(np.bincount(X, minlength=len(v)), 1)
    for _ in range(3): q = np.stack([np.bincount(X, mv[Y_, j], len(v)) for j in range(3)], 1) / dd[:, None]; mv = np.where(d[:, None] > 0, mv, q * .8)
    return v + mv
# ---- the made up parts: collar, placket, cuffs, belt; all laid on the cloth after it has fallen
class Lay:
    """A few sheets as one piece."""
    def __init__(o): o.v, o.f, o.uv, o.p, o.k = [], [], [], [], 0
    def sheet(o, at, nu, nv, smooth_=2, closed=False):
        b = len(o.v); g = np.array([[at(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)], float)
        for _ in range(smooth_):
            h = g.copy(); h[1:-1, 1:-1] = (g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:] + 2 * g[1:-1, 1:-1]) / 6; h[0, 1:-1] = (g[0, :-2] + 2 * g[0, 1:-1] + g[0, 2:]) / 4; h[-1, 1:-1] = (g[-1, :-2] + 2 * g[-1, 1:-1] + g[-1, 2:]) / 4
            if closed: m = (g[:, -2] + g[:, 1] + 2 * g[:, 0]) / 4; h[:, 0] = h[:, -1] = m
            g = h
        ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g[nv // 2], axis=0), axis=1))]); wd = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g[:, nu // 2], axis=0), axis=1))]); n = nu + (0 if closed else 1); o.v.extend(g[:, :n].reshape(-1, 3)); o.uv.append(np.array([[ln[i] - ln[-1] / 2, -wd[j]] for j in range(nv + 1) for i in range(nu + 1)])); o.p.append((nu, nv, closed, b)); o.k += 1
    def done(o, f_extra=None):
        fs, ft, piece, base = [], [], [], 0
        for k, (nu, nv, cl, b) in enumerate(o.p):
            n = nu + (0 if cl else 1)
            for j in range(nv):
                for i in range(nu): i2 = (i + 1) % n if cl else i + 1; fs.append([b + j * n + i, b + j * n + i2, b + (j + 1) * n + i2, b + (j + 1) * n + i]); m = nu + 1; ft.append([base + j * m + i, base + j * m + i + 1, base + (j + 1) * m + i + 1, base + (j + 1) * m + i])
            piece += [k] * ((nu + 1) * (nv + 1)); base += (nu + 1) * (nv + 1)
        v, fs, ft = np.array(o.v), np.array(fs), np.array(ft); uv = np.concatenate(o.uv); own = np.zeros(len(uv), int)
        own[ft.ravel()] = fs.ravel(); f1, (r,) = refine(fs, [v]); return dict(v=r, f=fs, f1=f1, L=np.zeros((len(r), 3)), n=len(v), uv=uv, ft=ft, piece=np.array(piece), own=own)
def tree(c): return BVHTree.FromPolygons([tuple(x) for x in c["v"]], [list(dict.fromkeys(f)) for f in c["f1"].tolist()])
def lay_on(T, x, off): c, n, _, _ = T.find_nearest(tuple(x)); c, n = np.array(c), np.array(n); return x + n * (off - (x - c) @ n), n
SKIN = BVHTree.FromPolygons([tuple(x) for x in P[:13380]], [list(q) for q in body_f])
def clear_skin(x, d): c, n, _, _ = SKIN.find_nearest(tuple(x)); c, n = np.array(c), np.array(n); s = (x - c) @ n; return x + n * max(0, d - s)
def collar(shirt):
    T = tree(shirt); C_ = Lay(); NK = J["neck_01"]; ad = lambda v: np.hypot(v[:, 0], (v[:, 2] - NK[2] + .004) * .95); V_, L_ = shirt["v"], shirt["L"]; near = V_[(ad(V_) < Rn + .030) & (V_[:, 1] > NK[1] - .11) & (L_[:, 0] < .4)]; ph = np.arctan2(near[:, 0], near[:, 2] - NK[2]); crn = np.abs(ph[near[:, 2] > NK[2]]); f0 = max(.30, float(np.percentile(crn, 1)) + .012); print("  collar from", round(f0, 2)); ww = .054 if MAN else .050; tip = .40 if MAN else .22; edge = V_[(L_[:, 0] < .4) & (V_[:, 2] > NK[2] + .02)]
    def rim(f): d = np.abs((ph - f + np.pi) % (2 * np.pi) - np.pi); ok = np.exp(-(d / .16) ** 2); lo = ad(near)[d < .20].min() if (d < .20).any() else Rn; k = ok * np.exp(-np.maximum(0, ad(near) - lo - .001) / .006); return (near * k[:, None]).sum(0) / k.sum()
    def leaf(a, b):
        f = f0 + a * (2 * np.pi - 2 * f0); p = rim(f); e = min(a, 1 - a); bk = smooth(.05, .35, e); D = np.array([np.sin(f), 0, np.cos(f)]); D = D + np.array([0, -.35, .55 if not MAN else .30]) * (1 - smooth(0, .22, e)); D /= np.linalg.norm(D); w = ww * (1 + tip * (1 - smooth(0, .16, e))) * (1 - .14 * bk); x = p + D * w * b + np.array([0, -.030 * b * (1 - smooth(0, .12, e)), 0]); y, n = lay_on(T, x, .0050 * min(1, b * 4) + .0032 * np.sin(np.pi * b)); return y + np.array([0, ((.020 if MAN else .012) + (.012 if MAN else .014) * bk + (.027 if MAN else .014) * smooth(.14, .47, e)) * (1 - b) ** 1.7, 0]) - D * .006 * (1 - b) ** 3
    if MAN:
        # his: a stand of 3 cm close to the neck, and the leaf folded down over it, just past the seam behind and to its points in front
        def round_neck(f, y):
            O = np.array([np.sin(f), 0, np.cos(f)]); r = 0
            for dy in (-.006, 0, .006): h = SKIN.ray_cast((0, y + dy, NK[2] + .002), tuple(O), .12); r = max(r, h[3] or 0)
            return r or .06
        side = max(rim(f)[1] for f in np.arange(1.1, 2.1, .1)); print("  seam: front %.3f side %.3f back %.3f" % (rim(f0)[1], side, rim(np.pi)[1]))
        def fold(a):
            f = f0 + a * (2 * np.pi - 2 * f0); p = rim(f); e = min(a, 1 - a); O = np.array([np.sin(f), 0, np.cos(f)]); y = max(p[1] + .009 + .006 * smooth(.02, .3, e), (side + .010 + .006 * smooth(.25, .5, e)) * smooth(.10, .30, e) + (p[1] + .009) * (1 - smooth(.10, .30, e))); r0 = np.hypot(p[0], p[2] - NK[2] - .002); r1 = round_neck(f, y) + .0075; r = r0 - .003 + (min(r1, r0 + .004) - r0 + .003) * smooth(.06, .34, e); return np.array([O[0] * r, y, NK[2] + .002 + O[2] * r]), p, O, e
        # (behind, the leaf's edge runs level from shoulder blade to shoulder blade, however low the neck hole is in the middle)
        _p = rim(np.pi); level = min(lay_on(T, _p + np.array([0, 0, -.007]), .0042)[0][1], fold(.5)[0][1] - .036); print("  leaf behind: fold %.3f edge %.3f" % (fold(.5)[0][1], level))
        def reach(p, D, w, a):
            f = f0 + a * (2 * np.pi - 2 * f0); k = 1 - smooth(.95, 1.75, abs(f - np.pi)); at = lambda q: lay_on(T, p + D * q, .0042)[0][1]
            if k <= 0: return w
            lo, hi = .002, .034 + .006 * smooth(.6, 1.1, abs(f - np.pi))
            for _ in range(18): m = (lo + hi) / 2; lo, hi = (m, hi) if at(m) > level else (lo, m)
            return w * (1 - k) + (lo + hi) / 2 * k
        def leaf(a, b):
            f = f0 + a * (2 * np.pi - 2 * f0); F_, p, O, e = fold(a); D = O + np.array([0, -.35, .30]) * (1 - smooth(0, .22, e)); D /= np.linalg.norm(D); bk = smooth(.05, .40, e); w = (ww * (1 + tip * (1 - smooth(0, .16, e)))) * (1 - bk) + .020 * bk; w = reach(p, D, w, a); end = p + D * w + np.array([0, -.030 * (1 - smooth(0, .12, e)), 0]); end, _ = lay_on(T, end, .0042); mid = F_ + O * (.0065 + .006 * bk) + (end - F_) * (.12 + .22 * (1 - bk)) + np.array([0, .0035, 0]); x = F_ * (1 - b) ** 2 + mid * 2 * b * (1 - b) + end * b * b; c, n, _, _ = T.find_nearest(tuple(x)); c, n = np.array(c), np.array(n); d = (x - c) @ n; low = .0036 + .0022 * np.sin(np.pi * b); return x + n * max(0, low - d) * min(1, b * 5)
    C_.sheet(leaf, 56, 8 if MAN else 6, 2 if MAN else 3)
    def stand(a, b): f = f0 + a * (2 * np.pi - 2 * f0); O = np.array([np.sin(f), 0, np.cos(f)]); t = leaf(a, 0) - O * .0022 - np.array([0, .0012, 0]); q = rim(f) - O * .0030 + np.array([0, -.004, 0]); x = t * (1 - b) + q * b - O * .0020 * np.sin(np.pi * b); return clear_skin(x, .0030)
    C_.sheet(stand, 56, 3, 1); y0, y1 = rim(f0)[1] - .001, (VEE + .012 if MAN else NK[1] - .20)
    for k in (1, -1):
        prof = [(-.0004, -.0016), (-.0024, .0002), (-.0014, .0028)]; last = 6
        def lapel(a, b_): i = int(round(b_ * last)); b = max(0, (i - 2) / (last - 2)); y = y0 + (y1 - y0) * a; row = edge[(np.abs(edge[:, 1] - (y - .012 * b)) < .012) & (edge[:, 0] * k > 0)]; x0 = (row[:, 0] * k).min() if len(row) else gap_(y); x = k * (x0 + .001 + (.017 + .013 * np.sin(np.pi * min(1, a * 1.25 + .1)) * (1 - a) if MAN else .012 + .036 * smooth(1, .15, a)) * b + (prof[i][0] if i < 3 else 0)); c, n, _, _ = T.find_nearest((x, y - .012 * b, NK[2] + .16)); return lay_on(T, np.array([x, y - .012 * b + .014 * b * (1 - a), c[2]]), prof[i][1] if i < 3 else .0006 if i == last else .0030 + .0026 * np.sin(np.pi * b))[0]
        C_.sheet(lapel if k > 0 else (lambda a, b: lapel(1 - a, b)), 16, last, 1)
    return C_.done()
def placket(shirt):
    """The strip with the buttons, from the open collar down to the belt, and where its buttons sit."""
    T = tree(shirt); C_ = Lay(); y0, y1 = VEE + .010, PEL + .044; prof = [(-1.0, -.0006), (-1.0, .0016), (-.9, .0023), (-.45, .0024), (0, .0024), (.45, .0024), (.9, .0023), (1.0, .0016), (1.0, -.0006)]
    def at(a, b): u, h = prof[int(round(a * 8))]; y = y0 + (y1 - y0) * b; x = .003 + .0165 * u; c, n, _, _ = T.find_nearest((x, y, NECK[2] + .2)); q, _ = lay_on(T, np.array([x, y, c[2]]), h); return q
    C_.sheet(at, 8, 44, 0); b = []
    for y in np.arange(VEE - .008, PEL + .07, -.083): c, n, _, _ = T.find_nearest((.003, y, NECK[2] + .2)); q, n = lay_on(T, np.array([.003, y, c[2]]), .0030); b.append(np.concatenate([q, n]))
    return C_.done(), np.array(b)
def cuffs(shirt):
    """The rolled up ends of the sleeves: two turns of cloth round the forearm, never quite even."""
    C_ = Lay(); rs = np.random.RandomState(3)
    for s_, k in (("l", 1), ("r", -1)):
        a, b_ = J[f"lowerarm_{s_}"], J[f"hand_{s_}"]; ax = (b_ - a) / np.linalg.norm(b_ - a); e1 = np.cross(ax, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); m = (shirt["L"][:, 0] > .5) & (shirt["v"][:, 0] * k > 0) & (shirt["L"][:, 1] > 1.02); q = shirt["v"][m] - a; t = q @ ax; th = np.arctan2(q @ e2, q @ e1); r = np.hypot(q @ e1, q @ e2); end = t.max(); wid = .050; N = 64; R = np.zeros(N); mid = np.stack([(q @ e1)[t > end - .05].mean(), (q @ e2)[t > end - .05].mean()]); q2 = np.stack([q @ e1, q @ e2], 1) - mid; th, r = np.arctan2(q2[:, 1], q2[:, 0]), np.linalg.norm(q2, axis=1)
        for i in range(N): d = np.abs((th - i / N * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi); w = (d < .16) & (t > end - wid - .004); R[i] = r[w].max() if w.any() else 0
        R = np.where(R == 0, R[R > 0].mean(), R)
        for _ in range(5): R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
        c1, c2, c3 = rs.rand(3) * 6.28; prof = [(-.006, -.0040), (.0005, -.0030), (.0042, .0002), (.0030, .0044), (-.004, .0062), (-.016, .0066), (-.026, .0062), (-.030, .0046), (-.034, .0050), (-.044, .0054), (-.050, .0040), (-.0515, .0008), (-.047, -.0030)]; n = len(prof) - 1
        def at(u, w): i = u * N; i0 = int(i) % N; g = i - int(i); f = u * 2 * np.pi; rr = R[i0] * (1 - g) + R[(i0 + 1) % N] * g; z, h = prof[int(round(w * n))]; wv = .0035 * np.sin(2 * f + c1) + .002 * np.sin(5 * f + c2); cr = .0011 * np.sin(7 * f + c3 + z * 130) + .0008 * np.sin(11 * f + c1 + z * 260); rad = rr + h + (cr if h > .003 else 0) + .0012; return a + ax * (end + .002 + z + wv) + e1 * (mid[0] + np.cos(f) * rad) + e2 * (mid[1] + np.sin(f) * rad)
        C_.sheet(at if k > 0 else (lambda u, w: at(1 - u, w)), 48, n, 0, closed=True)
    r = C_.done(); r["L"][:] = [1, 1.3, 0]; return r
def belt(low, top_, wide, room=None, off=.0026):
    """A strap round the waist over what is worn there; `room(x, z)`: how much further out (for a shirt tucked in under it)."""
    C_ = Lay(); v = low["v"]; y0 = top_ - .006 - wide; c = np.array([0, (v[v[:, 1] > top_ - .05][:, 2].max() + v[v[:, 1] > top_ - .05][:, 2].min()) / 2]); q = v[(v[:, 1] > y0 - .004) & (v[:, 1] < top_ - .001)]; d = q[:, [0, 2]] - c; th, r, N = np.arctan2(d[:, 0], d[:, 1]), np.linalg.norm(d, axis=1), 96; lo, hi = np.zeros(N), np.zeros(N)
    for i in range(N): w = np.abs((th - i / N * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi) < .06; z = q[w, 1]; lo[i] = r[w][z < y0 + wide * .45].max(); hi[i] = r[w][z > y0 + wide * .55].max()
    for _ in range(6): lo, hi = [(np.roll(x, 1) + 2 * x + np.roll(x, -1)) / 4 for x in (lo, hi)]
    prof = [(0, -.0010), (-.0010, .0012), (.0008, .0030), (.12, .0034), (.5, .0035), (.88, .0034), (.9992, .0030), (1.0010, .0012), (1, -.0010)]
    def at(u, w): i = (u % 1) * N; i0 = int(i) % N; g = i - int(i); f = u * 2 * np.pi; t, h = prof[int(round(w * 8))]; t_ = min(1, max(0, t)); rl, rh = lo[i0] * (1 - g) + lo[(i0 + 1) % N] * g, hi[i0] * (1 - g) + hi[(i0 + 1) % N] * g; x, z = np.sin(f), np.cos(f); rad = rl * (1 - t_) + rh * t_ + h + off + (room(x * rl, z) if room else 0); return np.array([x * rad, y0 + wide * t, c[1] + z * rad])
    if MAN: C_.sheet(lambda u, w: at((u - .5) * .27, w), 34, 8, 0); return C_.done()  # (only where it shows: the shirt falls over the rest)
    C_.sheet(at, 96, 8, 0, closed=True); return C_.done()
if __name__ == "__main__":
    for nm in (os.environ["ONLY"].split(",") if "ONLY" in os.environ else list(G)):
        print(nm); save = lambda k, c: (np.savez(f"{DIR}/{WHO}-{k}-cloth.npz", **c), np.savez(f"{DIR}/{WHO}-{k}-test.npz", v=c["v"], f=c["f1"])); old = f"{DIR}/{WHO}-{nm}-cloth.npz"
        if os.environ.get("PARTS") and os.path.exists(old): r = dict(np.load(old))  # (only what is laid on the finished cloth again)
        else: r = dress(nm); save(nm, r)
        DONE[nm] = r; r = dict(r); extra = {}
        if nm == "trousers": extra["belt"] = belt(r, PEL + .058, .032, lambda x, z: .0032 * (1 if z > 0 else 0) * float(half(np.array([x]))[0]))
        if nm == "shorts": extra["belt"] = belt(r, r["v"][:, 1].max(), .026)
        if nm == "shirt":
            extra["collar"] = collar(r)
            if MAN: extra["placket"], r["buttons"] = placket(r); extra["cuffs"] = cuffs(r)
        if nm == "knit" and MAN: extra["stand"], lines = stand(r); extra["zip"], r["slider"] = zipper(r, lines); extra["tee"] = tee()
        elif nm == "knit": extra["band"] = band(r)
        for k, c in [(nm, r)] + list(extra.items()): DONE[k] = c; save(k, c)
