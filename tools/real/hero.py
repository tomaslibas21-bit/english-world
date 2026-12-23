"""The two people the learner can be (human.py): their bodies, clothes and hair. Writes <who>.npz for pack_hero.py.
python3 hero.py man|woman out.npz [preview-dir]"""
import bpy, bmesh, sys, numpy as np, math, time
from mathutils.bvhtree import BVHTree
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
WHO, OUT = sys.argv[1], sys.argv[2]; SHOW = sys.argv[3] if len(sys.argv) > 3 else None; MAN = WHO == "man"
SPEC = dict(sex="male", old=0.10, muscle=0.64, weight=0.45, height=0.25, ideal=0.7, race=dict(caucasian=0.46, asian=0.22, african=0.32), detail={
    "head/head-square": 0.25, "head/head-rectangular": 0.25, "chin/chin-width-incr": 0.30, "chin/chin-jaw-drop-incr": 0.35, "chin/chin-prominent-incr": 0.35, "chin/chin-cleft-incr": 0.3, "cheek/l-cheek-bones-incr": 0.45, "cheek/l-cheek-volume-decr": 0.35, "cheek/l-cheek-inner-decr": 0.2,
    "nose/nose-scale-horiz-decr": 0.2, "nose/nose-hump-incr": 0.12, "mouth/mouth-scale-horiz-incr": 0.25, "mouth/mouth-lowerlip-volume-incr": 0.25, "eyebrows/eyebrows-trans-down": 0.3, "neck/neck-scale-horiz-incr": 0.35, "neck/neck-scale-depth-incr": 0.2,
    "torso/torso-vshape-incr": 0.15, "torso/measure-shoulder-dist-decr": 0.62, "torso/torso-scale-horiz-decr": 0.18, "torso/torso-muscle-pectoral-incr": 0.2, "arms/l-upperarm-muscle-incr": 0.2, "arms/l-upperarm-shoulder-muscle-decr": 0.25, "arms/l-lowerarm-muscle-incr": 0.3, "legs/l-lowerleg-muscle-incr": 0.35, "stomach/stomach-tone-incr": 0.6,
}) if MAN else dict(sex="female", old=0.06, muscle=0.62, weight=0.42, height=0.20, ideal=1.0, race=dict(caucasian=0.44, asian=0.22, african=0.34), detail={
    "head/head-oval": 0.55, "cheek/l-cheek-bones-incr": 0.45, "cheek/l-cheek-volume-decr": 0.15, "chin/chin-width-decr": 0.15, "nose/nose-scale-horiz-decr": 0.25, "nose/nose-scale-vert-decr": 0.10, "nose/nose-volume-decr": 0.15,
    "mouth/mouth-upperlip-volume-incr": 0.45, "mouth/mouth-lowerlip-volume-incr": 0.5, "mouth/mouth-upperlip-height-incr": 0.3, "mouth/mouth-lowerlip-height-incr": 0.25, "eyes/l-eye-scale-incr": 0.35, "eyes/l-eye-corner2-up": 0.35, "eyebrows/eyebrows-angle-up": 0.25,
    "torso/measure-waist-circ-decr": 0.35, "hip/hip-scale-horiz-incr": 0.15, "buttocks/buttocks-volume-incr": 0.35, "stomach/stomach-tone-incr": 0.6, "neck/neck-scale-vert-decr": 0.45, "breast/breast-volume-vert-up": 0.2,
})
V0 = compose(SPEC); FACE = {"mouth-corner-puller": 0.22, "eyebrows-left-extern-up": 0.25, "eyebrows-right-extern-up": 0.25}; V0 = V0 + expr(FACE, SPEC["race"])
MORPHS = {"smile": {"mouth-corner-puller": 0.8, "mouth-part-later": 0.3}, "open": {"mouth-open": 0.6}, "blink": {"eye-left-closure": 1.0, "eye-right-closure": 1.0}}
# ---- at rest: arms hanging, hands loose (every movement starts from here)
J0 = joints(V0); turns = {}
for s, k in (("l", 1), ("r", -1)):
    turns[f"upperarm_{s}"] = rot([1, 0, 0], 2) @ rot([0, 0, 1], -k * (27 if MAN else 31)); turns[f"lowerarm_{s}"] = rot([0, 0, 1], -k * 12) @ rot([1, 0, 0], 2); turns[f"hand_{s}"] = rot([0, 0, 1], -k * 4) @ rot([1, 0, 0], 10); turns[f"clavicle_{s}"] = rot([0, 0, 1], -k * (9 if MAN else 6))
    h, a, b, th = J0[f"hand_{s}"], J0[f"index_01_{s}"], J0[f"pinky_01_{s}"], J0[f"thumb_03_{s}"]; n = np.cross(a - h, b - h); n /= np.linalg.norm(n); n *= np.sign(np.dot(th - h, n)) or 1
    d, q = J0[f"thumb_02_{s}"] - J0[f"thumb_01_{s}"], a - h; turns[f"thumb_01_{s}"] = rot(np.cross(d, q), 13); turns[f"thumb_02_{s}"] = rot(np.cross(d, q), 6)
    for f, c in (("index", 13), ("middle", 20), ("ring", 27), ("pinky", 29)):
        for i in (1, 2, 3): d = J0[f"{f}_0{min(i + 1, 3)}_{s}"] - J0[f"{f}_0{max(1, min(i, 2))}_{s}"]; turns[f"{f}_0{i}_{s}"] = rot(np.cross(d, n), c * (0.8 if i == 1 else 1.1))
V, J, NAMES, W = pose(V0, turns); M = {k: expr(e, SPEC["race"]) for k, e in MORPHS.items()}
P = V * 0.1; J = {k: v * 0.1 for k, v in J.items()}; gy = P[:13380, 1].min(); up = (1.80 if MAN else 1.69) / np.ptp(P[:13380, 1]); P = (P - [0, gy, 0]) * up; J = {k: (v - [0, gy, 0]) * up for k, v in J.items()}
np.savez(OUT.replace(".npz", "-j.npz"), J=J)
# (arms brought down push the shoulder's corner up and out: it is rounded off again, on the body and on the suit)
def round_off(P, centre, r, times, share=.5):
    w = np.zeros(len(P))
    for c in centre: w = np.maximum(w, np.clip(1.35 - np.linalg.norm(P - c, axis=1) / r, 0, 1))
    a, b = [], []
    for f in BASE_F:
        for i in range(len(f)): a.append(f[i]); b.append(f[(i + 1) % len(f)])
    a, b = np.array(a + b), np.array(b + a); n = np.bincount(a, minlength=len(P)).astype(float); n[n == 0] = 1
    for _ in range(times): m = np.stack([np.bincount(a, P[b, c], len(P)) for c in range(3)], 1) / n[:, None]; P = P + (m - P) * (w * share)[:, None] * (np.bincount(a, minlength=len(P)) > 0)[:, None]
    return P
P = round_off(P, [J["upperarm_l"] + [0, .01, 0], J["upperarm_r"] + [0, .01, 0]], .125 if MAN else .10, 9 if MAN else 6)
print("height", P[:13380, 1].max().round(3), {b: J[b].round(3).tolist() for b in ("neck_01", "head", "upperarm_l", "lowerarm_l", "hand_l", "pelvis", "thigh_l", "calf_l", "foot_l", "ball_l")})
zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); yup = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mesh(name, v, f):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v], [], [list(q) for q in f]); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def subset(faces): used = sorted({i for f in faces for i in f}); m = {v: k for k, v in enumerate(used)}; return np.array(used), [[m[i] for i in f] for f in faces]
def evaluated(o): d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", v); f = [list(p.vertices) for p in me.polygons]; e.to_mesh_clear(); return v.reshape(-1, 3), f
body_f = [f for f, g in zip(BASE_F, BASE_G) if g == "body"]
def material(o, c, r=0.6): m = bpy.data.materials.new("m"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = r; o.data.materials.append(m); return o
def show(shots, res=(420, 640), samples=12):
    """Quick pictures: name, camera at, looking at, lens."""
    sc.render.engine = "CYCLES"; sc.cycles.samples = samples; sc.cycles.use_denoising = True; w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.72, 0.85, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.7
    l = bpy.data.lights.new("s", "SUN"); l.energy = 3.2; l.angle = 0.03; o = bpy.data.objects.new("s", l); sc.collection.objects.link(o); o.rotation_euler = (math.radians(50), math.radians(12), math.radians(-38)); c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); sc.collection.objects.link(co); sc.camera = co; sc.view_settings.view_transform = "AgX"
    from mathutils import Vector
    for n, loc, at, lens in shots: co.location = loc; co.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); c.lens = lens; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = f"{SHOW}/{WHO}_{n}.png"; bpy.ops.render.render(write_still=True)
if __name__ == "__main__" and len(sys.argv) > 4 and sys.argv[4] == "body":
    material(mesh("b", zup(P[:13380]), body_f), (0.45, 0.24, 0.14)); [material(mesh(n, zup(P), [f for f, g in zip(BASE_F, BASE_G) if g == n]), (0.8, 0.8, 0.8), 0.2) for n in ("helper-l-eye", "helper-r-eye")]
    e = P[group("helper-l-eye")].mean(0)[1]; show([("front", (0.5, -4.2, 1.1), (0, 0, 0.88), 72), ("back", (-1.2, 4.0, 1.2), (0, 0, 0.88), 72), ("face", (0.42, -1.5, e), (0, -0.04, e - 0.04), 100), ("side", (1.6, -0.25, e), (0, -0.02, e - 0.03), 100)]); sys.exit()
# ---- clothes: cut from the smooth suit that lies over the body
A = lambda *n: sum(W[:, NAMES.index(b)] for b in NAMES if b.split("_")[0] in n); arm = A("upperarm", "lowerarm", "hand", "index", "middle", "ring", "pinky", "thumb"); legw = A("thigh", "calf", "foot", "ball"); tights = [f for f, g in zip(BASE_F, BASE_G) if g == "helper-tights"]
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); PEL, NECK, SH, KNEE, ANK = J["pelvis"][1], J["neck_01"], J["upperarm_l"], J["calf_l"][1], J["foot_l"][1]
def down(p, s): a, b = J[f"upperarm_{s}"], J[f"lowerarm_{s}"]; d = b - a; return ((p - a) @ d) / (d @ d)
armt = np.where(P[:, 0] > 0, down(P, "l"), down(P, "r"))
def garment(keep, out, cuts, soft=4, levels=1):
    """`keep(i)`: which suit points; `out(p, arm, along)`: how far it stands off; `cuts`: fields, cloth goes where one is > 0."""
    ok = keep; fs = [f for f in tights if all(ok[i] for i in f)]; u, f = subset(fs); g = P[u].copy(); t = mesh("t", zup(g), f); nn = np.empty(len(g) * 3); t.data.vertices.foreach_get("normal", nn); nn = yup(nn.reshape(-1, 3)); bpy.data.objects.remove(t); g += nn * out(P[u], arm[u], armt[u])[:, None]
    def up(x): t = mesh("t", x, f); m = t.modifiers.new("s", "SUBSURF"); m.levels = levels; r = evaluated(t); bpy.data.objects.remove(t); return r
    v, q = up(g); L = up(np.stack([arm[u], armt[u], legw[u]], 1))[0]
    for c in cuts:
        t = mesh("t", np.stack([v[:, 0], v[:, 1], c(v, L)], 1), q); bm = bmesh.new(); bm.from_mesh(t.data); bpy.data.objects.remove(t); lay = [bm.verts.layers.float.new(f"k{i}") for i in range(6)]; bm.verts.ensure_lookup_table(); full = np.concatenate([v, L], 1)
        for x, r in zip(bm.verts, full):
            for l, y in zip(lay, r): x[l] = y
        bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_outer=True, dist=1e-6); bmesh.ops.delete(bm, geom=[x for x in bm.verts if not x.link_faces], context="VERTS"); bm.verts.index_update(); full = np.array([[x[l] for l in lay] for x in bm.verts]); q = [[x.index for x in fc.verts] for fc in bm.faces]; bm.free(); v, L = full[:, :3], full[:, 3:]
    cnt = {}
    for fc in q:
        for i in range(len(fc)): e = tuple(sorted((fc[i], fc[(i + 1) % len(fc)]))); cnt[e] = cnt.get(e, 0) + 1
    rim = np.zeros(len(v), bool); nb = [[] for _ in v]; rn = [[] for _ in v]
    for (a, b), n in cnt.items():
        nb[a].append(b); nb[b].append(a)
        if n == 1: rim[[a, b]] = True; rn[a].append(b); rn[b].append(a)
    for _ in range(soft): w = v.copy(); [w.__setitem__(i, v[i] * .5 + v[(rn if rim[i] else nb)[i]].mean(0) * .5) for i in range(len(v)) if nb[i] and (not rim[i] or len(rn[i]) == 2)]; v = w
    print("cloth", len(v), len(q)); return v, q, L
quads = lambda fs: np.array([q for f in fs for q in ([f + [f[-1]]] if len(f) == 3 else [f] if len(f) == 4 else [[f[0], f[i], f[i + 1], f[i + 1]] for i in range(1, len(f) - 1)])])
C, Y = {}, lambda v: v[:, 1]; Rn = 0.068 if MAN else 0.058; axis_d = lambda v: np.hypot(v[:, 0], (v[:, 2] - NECK[2] + 0.004) * .95); fr = lambda v: v[:, 2] - NECK[2] - 0.004
# a camp shirt worn open: a round neck, a gap down the front that widens, short loose sleeves
HEM = PEL - 0.070 if MAN else PEL + 0.150; top = NECK[1] - 0.055; gap = lambda y: (0.046 if MAN else 0.038) + (0.062 if MAN else 0.036) * np.clip((top - y) / (top - HEM), 0, 1.1) ** 0.9
back = lambda v: smooth(-0.02, -0.06, v[:, 2] - NECK[2]); neck_cut = lambda v, L: np.where(L[:, 0] < .4, np.minimum(Rn - axis_d(v), (Y(v) - (NECK[1] - 0.075 + 0.062 * back(v))) * 2), -1.0); open_cut = lambda v, L: np.where((fr(v) > 0) & (L[:, 0] < .5), gap(Y(v)) - np.abs(v[:, 0]), -1.0)
sleeve_cut = lambda v, L: np.where(L[:, 0] > .5, (L[:, 1] - (0.80 if MAN else 0.66)) * .3, -1.0); hem_cut = lambda v, L: HEM - Y(v) - (0.018 * np.cos(2 * np.arctan2(v[:, 0], v[:, 2] - NECK[2])) if MAN else 0) * (L[:, 0] < .5)
C["shirt"] = garment((P[:, 1] > HEM - 0.06) & ((arm < .5) | (armt < 1.02)) & (P[:, 1] < NECK[1] + 0.03), lambda p, a, t: np.where(a > .4, (0.0085 if MAN else 0.0075) + (0.031 if MAN else 0.026) * smooth(0.02, 0.85, t), 0.012 + (0.030 if MAN else 0.022) * smooth(SH[1] - 0.03, HEM, p[:, 1])), [hem_cut, sleeve_cut, neck_cut, open_cut])
def hang(v, L, y0, share, slack):
    """Cloth falls straight down from the chest and the shoulder blades: below them it keeps their distance from the middle."""
    t = L[:, 0] < .4; c = np.array([0, NECK[2] - .02]); d = v[:, [0, 2]] - c; r = np.linalg.norm(d, axis=1); a = np.arctan2(d[:, 0], d[:, 1]); top = t & (v[:, 1] > y0 - .05) & (v[:, 1] < y0 + .07); K = 48; far = np.zeros(K)
    for i in range(K): q = np.abs((a[top] - (i + .5) / K * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi) < .2; far[i] = r[top][q].max() if q.any() else 0
    far = np.where(far == 0, far[far > 0].mean(), far); far = np.array([far[np.arange(i - 1, i + 2) % K].mean() for i in range(K)]); x = (a / (2 * np.pi) * K - .5) % K; i = x.astype(int); f = far[i % K] * (1 - (x - i)) + far[(i + 1) % K] * (x - i)
    low = smooth(y0, y0 - .10, v[:, 1]) * t; side = np.abs(np.sin(a)); want = f * (1 - .05 * side) + slack * smooth(y0 - .1, y0 - .4, v[:, 1]); n = np.maximum(r, r + (want - r) * share * low); v = v.copy(); v[:, [0, 2]] = c + d * (n / np.maximum(r, 1e-6))[:, None]; return v
C["shirt"] = (hang(C["shirt"][0], C["shirt"][2], SH[1] - (.13 if MAN else .10), .9 if MAN else .6, .012 if MAN else .006), *C["shirt"][1:])
def collar(shirt):
    v, q, L = shirt; T = BVHTree.FromPolygons([tuple(x) for x in v], [list(f) for f in q]); vs, fs = [], []
    def lay(x, off): c, n, _, _ = T.find_nearest(tuple(x)); c, n = np.array(c), np.array(n); return x + n * (off - (x - c) @ n), n
    def sheet(at, nu, nv):
        b = len(vs); g = np.array([[at(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)])
        for _ in range(3): h = g.copy(); h[1:-1, 1:-1] = (g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:] + 2 * g[1:-1, 1:-1]) / 6; h[0, 1:-1] = (g[0, :-2] + 2 * g[0, 1:-1] + g[0, 2:]) / 4; h[-1, 1:-1] = (g[-1, :-2] + 2 * g[-1, 1:-1] + g[-1, 2:]) / 4; g = h
        vs.extend(g.reshape(-1, 3)); fs.extend([[b + j * (nu + 1) + i, b + j * (nu + 1) + i + 1, b + (j + 1) * (nu + 1) + i + 1, b + (j + 1) * (nu + 1) + i] for j in range(nv) for i in range(nu)])
    near = v[(axis_d(v) < Rn + .022) & (v[:, 1] > NECK[1] - .11) & (L[:, 0] < .4)]; ph = np.arctan2(near[:, 0], near[:, 2] - NECK[2]); f0 = 0.50 if MAN else 0.62; ww = 0.062 if MAN else 0.050
    def rim(f): d = np.abs((ph - f + np.pi) % (2 * np.pi) - np.pi); k = np.exp(-(d / .16) ** 2) * np.exp(-np.maximum(0, axis_d(near) - Rn) / .006); return (near * k[:, None]).sum(0) / k.sum()
    def leaf(a, b):
        f = f0 + a * (2 * np.pi - 2 * f0); p = rim(f); e = min(a, 1 - a); bk = smooth(.05, .35, e); D = np.array([np.sin(f), 0, np.cos(f)]); D = D + np.array([0, -.35, .55]) * (1 - smooth(0, .22, e)); D /= np.linalg.norm(D); w = ww * (1 + .22 * (1 - smooth(0, .16, e))) * (1 - .12 * bk); x = p + D * w * b + np.array([0, -.030 * b * (1 - smooth(0, .12, e)), 0]); y, n = lay(x, 0.0055 * min(1, b * 4) + .003 * np.sin(np.pi * b)); return y + np.array([0, (.012 + .016 * bk) * (1 - b) ** 1.7, 0]) - D * .006 * (1 - b) ** 3
    sheet(leaf, 56, 6); y0, y1 = NECK[1] - .085, NECK[1] - (.255 if MAN else .20)
    for k in (1, -1):
        def lapel(a, b): y = y0 + (y1 - y0) * a; x = k * (float(gap(y)) + .001 + (.060 if MAN else .046) * (1 - a) ** .8 * b); c, n, _, _ = T.find_nearest((x, y - .012 * b, NECK[2] + .16)); z = c[2]; return lay(np.array([x, y - .012 * b + .014 * b * (1 - a), z]), .0035 + .003 * np.sin(np.pi * b))[0]
        sheet(lapel if k > 0 else (lambda a, b: lapel(1 - a, b)), 14, 4)
    vs_ = np.array(vs); near_ = np.array([np.argmin(((v - x) ** 2).sum(1)) for x in vs_]); return vs_, fs, L[near_]
C["collar"] = collar(C["shirt"])
if MAN:
    scoop = lambda v, L: np.where(fr(v) > -0.02, Y(v) - (SH[1] - 0.112 + 9.5 * v[:, 0] ** 2), -1.0)
    C["tank"] = garment((P[:, 1] > PEL - 0.02) & (P[:, 1] < NECK[1]) & (arm < .3) & (P[:, 2] > -0.01) & (np.abs(P[:, 0]) < 0.17), lambda p, a, t: p[:, 1] * 0 + 0.004, [scoop], soft=3)
    H2 = KNEE + 0.070; C["shorts"] = garment((P[:, 1] < PEL + 0.075) & (P[:, 1] > H2 - 0.06) & (arm < .3), lambda p, a, t: 0.007 + 0.026 * smooth(PEL - 0.05, H2, p[:, 1]) + 0.006 * smooth(PEL + 0.02, PEL - 0.08, p[:, 1]), [lambda v, L: H2 - Y(v), lambda v, L: Y(v) - (PEL + 0.050)], soft=5)
else:
    TOPH = PEL + 0.185; line = lambda v: SH[1] - 0.062 + 2.2 * v[:, 0] ** 2; strap = lambda v: 0.0125 - np.abs(np.abs(v[:, 0]) - 0.082 + (Y(v) - SH[1]) * 0.25)
    scoop = lambda v, L: np.minimum(np.where(fr(v) > -0.03, Y(v) - line(v), Y(v) - (SH[1] - 0.10)), -strap(v))
    C["top"] = garment((P[:, 1] > TOPH - 0.05) & (P[:, 1] < NECK[1] - 0.02) & (arm < .4), lambda p, a, t: p[:, 1] * 0 + 0.0045, [scoop, lambda v, L: TOPH - Y(v)], soft=2)
    H2 = 0.028; C["trousers"] = garment((P[:, 1] < PEL + 0.135) & (P[:, 1] > 0.045) & (arm < .3), lambda p, a, t: 0.006 + 0.012 * smooth(PEL + 0.03, PEL - 0.10, p[:, 1]) + 0.050 * smooth(PEL - 0.12, 0.12, p[:, 1]) ** 0.8, [lambda v, L: Y(v) - (PEL + 0.105), lambda v, L: 0.075 - Y(v)], soft=8)
    v = C["trousers"][0]; low = v[:, 1] < 0.11; v[low, 1] = H2 + (v[low, 1] - 0.075) * (0.11 - H2) / 0.035
# ---- her hair: long loose waves, each lock led from the scalp over the shoulders and back
body_tree = lambda extra: BVHTree.FromPolygons([tuple(x) for x in np.concatenate([P[:13380]] + [e[0] for e in extra])], sum([[list(f) for f in body_f]] + [[[i + n for i in f] for f in e[1]] for e, n in zip(extra, np.cumsum([13380] + [len(e[0]) for e in extra])[:-1])], []))
EY = P[group("helper-l-eye")].mean(0)[1]; hw = W[:, NAMES.index("head")]; hz = P[:13380][hw[:13380] > .95][:, 2]; HC = np.array([0, EY + 0.035, (hz.min() + np.percentile(hz, 97)) / 2 - 0.012]); print("eye", EY.round(4), "head middle", HC.round(4), "top", P[:13380, 1].max().round(3))
def hairline(p):
    """How far inside the hair's edge a point of the scalp is (m, more than 0 inside)."""
    d = p - HC; f = np.abs(np.arctan2(d[..., 0], d[..., 2])); low = np.interp(f, [0, .45, .75, 1.0, 1.25, 1.5, 1.75, 2.1, 2.6, 3.15], ([.071, .072, .066, .050, .012, -.028, -.030, -.055, -.078, -.082] if MAN else [.074, .072, .060, .040, .010, -.020, -.030, -.062, -.088, -.092])); return p[..., 1] - (EY + low)
np.random.seed(5); scalp = [f for f in body_f if all(hw[i] > .9 for i in f) and np.mean([hairline(P[i]) for i in f]) > -0.002 and all(abs(P[i, 0]) < (.0765 if MAN else .0725) * (1.80 / 1.80) + .004 or P[i, 1] > EY + .045 for i in f)]
area = np.array([np.linalg.norm(np.cross(P[f[2]] - P[f[0]], P[f[3]] - P[f[1]])) for f in scalp]); vn = np.empty(13380 * 3); bm_ = mesh("b", zup(P[:13380]), body_f); bm_.data.vertices.foreach_get("normal", vn); vn = yup(vn.reshape(-1, 3))
def roots(n):
    c = np.cumsum(area) / area.sum(); o = []
    for k in range(n): f = scalp[np.searchsorted(c, (k + np.random.rand()) / n)]; a, b = np.random.rand(2); w = np.array([(1 - a) * (1 - b), a * (1 - b), a * b, (1 - a) * b]); o.append((w @ P[f], (lambda m: m / np.linalg.norm(m))(w @ vn[f])))
    return o
GUIDES = np.zeros((0, 1, 7))
if not MAN:
    tree = body_tree([C["shirt"], C["top"]]); PART = 0.018; N, ST = 640, 16; G = []; cand = [r for r in roots(1900) if hairline(r[0]) > 0.001]; np.random.shuffle(cand); fa = lambda r: abs(math.atan2(r[0][0] - HC[0], r[0][2] - HC[2])); edge = [r for r in roots(9000) if .0005 < hairline(r[0]) < .010 and fa(r) < 1.75]; np.random.shuffle(edge); cand = cand[:N - 110] + edge[:110]; np.random.shuffle(cand)
    for k, (p0, n0) in enumerate(cand[:N]):
        layer = k / N; side = np.sign(p0[0] - PART) or 1.0; d0 = p0 - HC; f0 = abs(math.atan2(d0[0], d0[2])); frontal = smooth(1.45, .55, f0); crown = smooth(.02, .07, d0[1]); L = (0.47 + 0.10 * np.random.rand() + .05 * crown) * (0.84 + 0.16 * layer); step = L / (ST - 1)
        dr = np.array([side * .85 * crown * (.12 + .88 * frontal) * (.55 + .45 * frontal), -.25 - .55 * (1 - crown), -.75 * frontal - .55 * crown]); dr = dr - n0 * (dr @ n0); dr = dr / np.linalg.norm(dr) + n0 * .10; dr /= np.linalg.norm(dr); p = p0 + n0 * .001; path = [p.copy()]; front_lock = f0 < 1.05 and np.random.rand() < (.50 if side > 0 else .30)
        for i in range(ST - 1):
            u = i / (ST - 1); high = p[1] > EY - .075; g = np.array([(side * .10 if high else -(p[0] - (np.clip(p0[0] * (.80 + .35 * layer) + side * .010, -.066 - .034 * layer, .066 + .034 * layer) if not front_lock else side * .098)) * 6.0), -1.0, (-.55 * frontal if high and not front_lock else (.25 if front_lock and not high else -(p[2] + .055) * 2.2))]); g /= np.linalg.norm(g); dr = dr * .62 + g * .38; dr /= np.linalg.norm(dr); q = p + dr * step
            for _ in range(2):
                c, n, _, dist = tree.find_nearest(tuple(q)); c, n = np.array(c), np.array(n); s_ = (q - c) @ n; want = (.003 + .011 * layer) * min(1, .4 + i * .2) + .008 * u + .006 * smooth(.05, .25, u) * smooth(.9, .5, u)
                if s_ < want: q = q + n * (want - s_)
                elif i > 1 and s_ > want + .030 and s_ < .12: q = q - n * (s_ - want - .030) * .5
            t = q - p; q = p + t / max(1e-6, np.linalg.norm(t)) * step; dr = (q - p) / step; p = q; path.append(p.copy())
        path = np.array(path)
        for _ in range(3): path[1:-1] = (path[:-2] + 2 * path[1:-1] + path[2:]) / 4
        o = []; ph = 15 * p0[0] + 10 * p0[2] + 1.6 * layer + (np.random.rand() - .5) * .7 + (2.4 if front_lock else 0); kw = 34 + 3 * np.random.rand()
        for i, p in enumerate(path): c, n, _, dist = tree.find_nearest(tuple(p)); n = np.array(n); t = path[min(ST - 1, i + 1)] - path[max(0, i - 1)]; t /= np.linalg.norm(t); n = n - t * (n @ t); n /= np.linalg.norm(n) + 1e-9; s_ = np.cross(t, n); u = i / (ST - 1); w = .0155 * smooth(.16, .75, u); o.append(np.concatenate([p + s_ * math.sin(ph + u * L * kw) * w + n * (math.cos(ph + u * L * kw) * w * .5 + w * .5), n, [layer]]))
        G.append(o)
    GUIDES = np.array(G); print("locks", GUIDES.shape)
np.savez(OUT, V=P, W=W, names=np.array(NAMES), J=np.array([J[b] for b in NAMES]), eye=EY, hc=HC, man=MAN, guides=GUIDES, **{f"{k}_{n}": x for k, c in C.items() for n, x in (("v", c[0]), ("f", quads(c[1])), ("l", c[2]))}, **{"m_" + k: d * 0.1 * up for k, d in M.items()})
if SHOW:
    bpy.data.objects.remove(bm_); material(mesh("b", zup(P[:13380]), body_f), (0.42, 0.21, 0.12)); [material(mesh(n, zup(P), [f for f, g in zip(BASE_F, BASE_G) if g == n]), (0.02, 0.02, 0.02), 0.1) for n in ("helper-l-eye", "helper-r-eye")]
    col = dict(collar=(0.03, 0.12, 0.14) if MAN else (0.8, 0.26, 0.16), shirt=(0.02, 0.09, 0.11) if MAN else (0.75, 0.22, 0.13), tank=(0.8, 0.8, 0.78), shorts=(0.55, 0.42, 0.26), top=(0.85, 0.8, 0.7), trousers=(0.8, 0.76, 0.66))
    for k, (v, f, L) in C.items(): o = material(mesh(k, zup(v), f), col[k], 0.9); o.modifiers.new("s", "SUBSURF").render_levels = 1; m = o.modifiers.new("t", "SOLIDIFY"); m.thickness = 0.0015
    if len(GUIDES):
        hv, hf = [], []
        for g in GUIDES:
            for i, q in enumerate(g): t = g[min(ST - 1, i + 1)][:3] - g[max(0, i - 1)][:3]; s = np.cross(t / np.linalg.norm(t), q[3:6]) * .011 * (1 - .6 * (i / (ST - 1)) ** 3); hv += [q[:3] - s, q[:3] + s]
            b = len(hv) - 2 * ST; hf += [[b + 2 * i, b + 2 * i + 1, b + 2 * i + 3, b + 2 * i + 2] for i in range(ST - 1)]
        material(mesh("hair", zup(np.array(hv)), hf), (0.05, 0.022, 0.012), 0.45)
    H = P[:13380, 1].max(); show([("front", (0.7, -4.0, H * .62), (0, 0, H * .5), 74), ("back", (-0.9, 3.9, H * .7), (0, 0, H * .5), 74), ("face", (0.6, -1.9, EY + .05), (0, -0.02, EY - 0.14), 80), ("side", (2.0, 0.7, EY + .1), (0, 0.02, EY - 0.16), 80)])
