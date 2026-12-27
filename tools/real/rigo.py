"""Don Rigo: his body (human.py), his pose, his shirt draped by Blender's cloth simulation, his trousers. Writes
rigo.npz for pack_rigo.py. python3 rigo.py out.npz [preview-dir]"""
import bpy, bmesh, sys, numpy as np, math, mathutils, time
from mathutils.bvhtree import BVHTree
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
RACE = dict(caucasian=0.42, asian=0.36, african=0.22)
SPEC = dict(old=0.6, muscle=0.55, weight=0.86, height=-0.05, race=RACE, detail={
    "head/head-round": 0.55, "head/head-fat-incr": 0.5, "head/head-scale-horiz-incr": 0.3, "head/head-age-incr": 0.3, "head/head-square": 0.15,
    "nose/nose-scale-horiz-incr": 0.8, "nose/nose-width3-incr": 0.6, "nose/nose-width2-incr": 0.5, "nose/nose-volume-incr": 0.6, "nose/nose-point-width-incr": 0.6, "nose/nose-flaring-incr": 0.45, "nose/nose-scale-vert-decr": 0.15,
    "cheek/l-cheek-volume-incr": 0.6, "cheek/l-cheek-bones-incr": 0.4, "chin/chin-width-incr": 0.5, "chin/chin-jaw-drop-incr": 0.15, "neck/neck-double-decr": 0.5, "neck/neck-scale-horiz-incr": 0.35, "neck/neck-scale-depth-incr": 0.15,
    "ears/l-ear-scale-incr": 0.5, "eyes/l-eye-bag-incr": 0.6, "eyes/l-eye-eyefold-down": 0.15, "eyes/l-eye-scale-incr": 0.35, "eyes/l-eye-height2-incr": 0.55, "mouth/mouth-scale-horiz-incr": 0.5, "mouth/mouth-laugh-lines-out": 0.6,
    "stomach/stomach-pregnant-incr": 0.16, "stomach/stomach-tone-decr": 0.4, "torso/torso-scale-horiz-incr": 0.6, "torso/torso-scale-depth-incr": 0.35, "torso/measure-waist-circ-incr": 0.55, "torso/measure-bust-circ-incr": 0.6, "torso/measure-underbust-circ-incr": 0.8, "torso/measure-hips-circ-incr": 0.45, "hip/hip-scale-horiz-incr": 0.4, "neck/neck-scale-vert-incr": 0.05, "arms/l-upperarm-fat-incr": 0.6, "arms/l-lowerarm-fat-incr": 0.45,
})
V0 = compose(SPEC)
FRIENDLY = {"mouth-corner-puller": 0.45, "eye-left-slit": 0.12, "eye-right-slit": 0.12, "eyebrows-left-up": 0.35, "eyebrows-right-up": 0.35, "eyebrows-left-inner-up": 0.2, "eyebrows-right-inner-up": 0.2}
V0 = V0 + expr(FRIENDLY, RACE)
MORPHS = {"open": {"mouth-open": 1.0}, "smile": {"mouth-corner-puller": 0.95, "mouth-part-later": 0.06, "eye-left-slit": 0.62, "eye-right-slit": 0.62}, "wide": {"mouth-retraction": 1.0, "mouth-part-later": 0.5}, "round": {"mouth-protusion": 0.7, "mouth-pursing": 0.55, "mouth-open": 0.18}, "press": {"mouth-compression": 0.9}, "teeth": {"mouth-part-later": 0.8, "mouth-upward-retraction": 0.45}, "blink": {"eye-left-closure": 1.0, "eye-right-closure": 1.0}, "brows": {"eyebrows-left-up": 1.6, "eyebrows-right-up": 1.6, "eyebrows-left-extern-up": 0.7, "eyebrows-right-extern-up": 0.7}, "frown": {"eyebrows-left-down": 1.2, "eyebrows-right-down": 1.2}}
# ---- the pose he stands and talks in: arms down, elbows a little bent, hands loose
J0 = joints(V0); turns = {}
for s, k in (("l", 1), ("r", -1)):
    turns[f"upperarm_{s}"] = rot([1, 0, 0], 3) @ rot([0, 0, 1], -k * 25); turns[f"lowerarm_{s}"] = rot([0, 0, 1], -k * 15) @ rot([1, 0, 0], 4); turns[f"hand_{s}"] = rot([0, 0, 1], -k * 6) @ rot([1, 0, 0], 14); turns[f"clavicle_{s}"] = rot([0, 0, 1], -k * 4)
    h, a, b, th = J0[f"hand_{s}"], J0[f"index_01_{s}"], J0[f"pinky_01_{s}"], J0[f"thumb_03_{s}"]; n = np.cross(a - h, b - h); n /= np.linalg.norm(n); n *= np.sign(np.dot(th - h, n)) or 1
    for f, c in (("index", 14), ("middle", 20), ("ring", 25), ("pinky", 28)):
        for i in (1, 2, 3): d = J0[f"{f}_0{min(i + 1, 3)}_{s}"] - J0[f"{f}_0{max(1, min(i, 2))}_{s}"]; turns[f"{f}_0{i}_{s}"] = rot(np.cross(d, n), c * (0.8 if i == 1 else 1.1))
V, J, NAMES, W = pose(V0, turns); M = {k: expr(e, RACE) for k, e in MORPHS.items()}
P = V * 0.1; J = {k: v * 0.1 for k, v in J.items()}; gy = cube(P, "joint-ground")[1]; P[:, 1] -= gy; J = {k: v - [0, gy, 0] for k, v in J.items()}; print("height", P[:13380, 1].max(), "neck", J["neck_01"], "shoulder", J["upperarm_l"], "elbow", J["lowerarm_l"], "pelvis", J["pelvis"])
zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); yup = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mesh(name, v, f):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v], [], f); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def subset(faces): used = sorted({i for f in faces for i in f}); m = {v: k for k, v in enumerate(used)}; return np.array(used), [[m[i] for i in f] for f in faces]
def evaluated(o): d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", v); f = [list(p.vertices) for p in me.polygons]; e.to_mesh_clear(); return v.reshape(-1, 3), f
arm = sum(W[:, NAMES.index(b)] for b in NAMES if b.split("_")[0] in ("upperarm", "lowerarm", "hand", "index", "middle", "ring", "pinky", "thumb")); tights = [f for f, g in zip(BASE_F, BASE_G) if g == "helper-tights"]
body_f = [f for f, g in zip(BASE_F, BASE_G) if g == "body"]; body = mesh("body", zup(P[:13380]), body_f)
# how far down the arm a point is (0 shoulder, 1 elbow, more below)
def along(p, s): a, b = J[f"upperarm_{s}"], J[f"lowerarm_{s}"]; d = b - a; return ((p - a) @ d) / (d @ d), a, d
BELT = J["pelvis"][1] + 0.095; NECK = J["neck_01"]; VPT = NECK[1] - 0.135
# ---- the shirt: the smooth body suit, let out, then dropped on him
u, fs = subset([f for f in tights if all(P[i, 1] > BELT - 0.05 for i in f) and all(arm[i] < 0.5 or along(P[i], "l" if P[i, 0] > 0 else "r")[0] < 0.98 for i in f)])
g = P[u].copy(); tmp = mesh("t", zup(g), fs); nn = np.empty(len(g) * 3); tmp.data.vertices.foreach_get("normal", nn); nn = yup(nn.reshape(-1, 3)); bpy.data.objects.remove(tmp)
for i, v in enumerate(u):
    s = "l" if g[i, 0] > 0 else "r"; t, a, d = along(P[v], s)
    if arm[v] > 0.35 and t > 0: ax = a + d * t; r = g[i] - ax; g[i] = ax + r * (1.16 + 0.3 * min(1, t) ** 1.5) + nn[i] * 0.004
    else: low = np.clip((NECK[1] - g[i, 1]) / 0.35, 0, 1); g[i] += nn[i] * (0.006 + 0.022 * low)
shirt = mesh("shirt", zup(g), fs); md = shirt.modifiers.new("s", "SUBSURF"); md.levels = 1; v, f = evaluated(shirt); bpy.data.objects.remove(shirt); shirt = mesh("shirt", v, f)
# (how much each point of the cloth is sleeve: carried through the same steps, since a hanging arm lies right beside the waist)
t = mesh("t", np.stack([arm[u], u * 0.0, u * 0.0], 1), fs); t.modifiers.new("s", "SUBSURF").levels = 1; sleeve = evaluated(t)[0][:, 0]; bpy.data.objects.remove(t); bm = bmesh.new(); bm.from_mesh(shirt.data); lay = bm.verts.layers.float.new("sleeve")
for x, w in zip(bm.verts, sleeve): x[lay] = w
def cut(co, no, keep=None, clear=True):
    geo = [e for e in list(bm.verts) + list(bm.edges) + list(bm.faces) if keep is None or (all(keep(yup(np.array(x.co)), x[lay]) for x in ([e] if isinstance(e, bmesh.types.BMVert) else e.verts)))]
    bmesh.ops.bisect_plane(bm, geom=geo, plane_co=zup(np.array(co, float)), plane_no=zup(np.array(no, float)), clear_outer=clear, dist=1e-5)
cut([0, BELT, 0], [0, -1, 0])
for s, k in (("l", 1), ("r", -1)): a, b = J[f"upperarm_{s}"], J[f"lowerarm_{s}"]; d = (b - a) / np.linalg.norm(b - a); cut(a + (b - a) * 0.74, d, keep=lambda p, w, k=k: p[0] * k > 0.1 and w > 0.5)
# the neck's opening: a round at the back, a V down the chest
for k in (1, -1): cut([0, VPT, 0], [-k * 1.0, 0.60, 0], keep=lambda p, w, k=k: p[2] > NECK[2] + 0.01 and p[0] * k > -0.02 and p[1] > VPT - 0.03, clear=False)
bm.faces.ensure_lookup_table(); bad = []
for q in bm.faces:
    c = yup(np.array(q.calc_center_median())); front = c[2] > NECK[2] + 0.012
    if (front and c[1] > VPT and abs(c[0]) < (c[1] - VPT) * 0.60) or math.hypot(c[0], (c[2] - NECK[2] + 0.004) * 0.92) < 0.074 and c[1] > NECK[1] - 0.05: bad.append(q)
bmesh.ops.delete(bm, geom=bad, context="FACES"); bmesh.ops.delete(bm, geom=[x for x in bm.verts if not x.link_faces], context="VERTS"); sleeve = np.array([x[lay] for x in bm.verts]); bm.to_mesh(shirt.data); bm.free(); print("shirt", len(shirt.data.vertices), len(shirt.data.polygons))
# (draped by rule, not by simulation: it falls straight from the chest and the belly, and puffs a little over the belt)
v = yup(np.array([x.co for x in shirt.data.vertices])); sf = [list(p.vertices) for p in shirt.data.polygons]; k = sleeve; tor = np.clip(1 - k * 2.2, 0, 1); h = (v[:, 1] - BELT); puff = np.exp(-((h - 0.045) / 0.035) ** 2) * 0.016 - np.exp(-(h / 0.016) ** 2) * 0.012
r = np.hypot(v[:, 0], v[:, 2]) + 1e-6; v[:, 0] += v[:, 0] / r * puff * tor; v[:, 2] += v[:, 2] / r * puff * tor
shirt.data.vertices.foreach_set("co", zup(v).ravel()); shirt.data.update(); sm = shirt.modifiers.new("sm", "SMOOTH"); sm.factor = 0.5; sm.iterations = 6; cnt = {}
for q in sf:
    for i in range(len(q)): e = tuple(sorted((q[i], q[(i + 1) % len(q)]))); cnt[e] = cnt.get(e, 0) + 1
pin = np.zeros(len(v), int)
for e, n in cnt.items():
    if n == 1: pin[list(e)] = 1
vg = shirt.vertex_groups.new(name="in"); vg.add([int(i) for i in np.where(pin == 0)[0]], 1.0, "REPLACE"); sm.vertex_group = "in"; sv, sf = evaluated(shirt); shirt.modifiers.clear(); shirt.data.vertices.foreach_set("co", sv.ravel()); shirt.data.update(); print("shirt", len(sv), len(sf))
# ---- trousers: the same suit from the belt down, with room in the legs
u2, fp = subset([f for f in tights if all(P[i, 1] < BELT + 0.045 and P[i, 1] > 0.03 for i in f) and all(arm[i] < 0.3 for i in f)]); q = P[u2].copy(); tmp = mesh("t", zup(q), fp); nn = np.empty(len(q) * 3); tmp.data.vertices.foreach_get("normal", nn); nn = yup(nn.reshape(-1, 3)); bpy.data.objects.remove(tmp); leg = np.clip((J["thigh_l"][1] - q[:, 1]) / 0.5, 0, 1)[:, None]; q += nn * (0.008 + 0.026 * leg)
pants = mesh("pants", zup(q), fp); bm = bmesh.new(); bm.from_mesh(pants.data); bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, 0.055), plane_no=(0, 0, -1), clear_outer=True); bm.to_mesh(pants.data); bm.free(); pv, pf = evaluated(pants)
u3, fo = subset([f for f in tights if all(P[i, 1] < 0.13 for i in f)]); w3 = P[u3].copy(); tmp = mesh("t", zup(w3), fo); nn = np.empty(len(w3) * 3); tmp.data.vertices.foreach_get("normal", nn); nn = yup(nn.reshape(-1, 3)); bpy.data.objects.remove(tmp); w3 += nn * 0.009; w3[:, 1] = np.maximum(w3[:, 1], 0.0)
quads = lambda fs: np.array([q for f in fs for q in ([f + [f[-1]]] if len(f) == 3 else [f] if len(f) == 4 else [[f[0], f[i], f[i + 1], f[i + 1]] for i in range(1, len(f) - 1)])])
np.savez(sys.argv[1], V=P, W=W, names=np.array(NAMES), J=np.array([J[b] for b in NAMES]), parents=np.array([RIG[b]["parent"] or "" for b in NAMES]), shirt_v=yup(sv), shirt_a=sleeve, shirt_f=np.array([q for f in sf for q in ([f + [f[-1]]] if len(f) == 3 else [f] if len(f) == 4 else [[f[0], f[i], f[i + 1], f[i + 1]] for i in range(1, len(f) - 1)])]), pants_v=yup(pv), pants_f=quads(pf), shoes_v=w3, shoes_f=quads(fo), belt=BELT, vpt=VPT, **{"m_" + k: d * 0.1 for k, d in M.items()})
Z = dict(np.load(sys.argv[1])); dy = 1.5558637 - Z["V"][group("helper-l-eye")][:, 1].max() / 2 - Z["V"][group("helper-l-eye")][:, 1].min() / 2  # his features are placed by height in rigo.ts and skin_rigo.py, so his eyes stay there whatever his build
for n in ("V", "J", "shirt_v", "pants_v"): Z[n] = Z[n] + [0, dy, 0]
Z["belt"] = Z["belt"] + dy; Z["vpt"] = Z["vpt"] + dy; np.savez(sys.argv[1], **Z); print("lifted", dy)
if len(sys.argv) > 2:
    def pb(n, c, r=0.6, sss=0):
        m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = r; b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = (.012, .004, .002); b.inputs["Subsurface Scale"].default_value = 1; return m
    body.modifiers.clear(); body.modifiers.new("s", "SUBSURF").render_levels = 1; body.data.materials.append(pb("skin", (.42, .2, .11), .5, .2)); shirt.data.materials.append(pb("shirt", (.75, .4, .06), .85)); shirt.modifiers.new("t", "SOLIDIFY").thickness = -0.0015; pants.data.materials.append(pb("p", (.02, .06, .08), .9))
    for gn, c in (("helper-l-eye", (.8, .8, .78)), ("helper-r-eye", (.8, .8, .78)), ("helper-upper-teeth", (.8, .75, .65)), ("helper-lower-teeth", (.8, .75, .65))): uu, ff = subset([f for f, g in zip(BASE_F, BASE_G) if g == gn]); o = mesh(gn, zup(P[uu]), ff); o.data.materials.append(pb(gn, c, .2)); o.modifiers.new("s", "SUBSURF").render_levels = 2
    sc.render.engine = "CYCLES"; sc.cycles.samples = 12; sc.cycles.use_denoising = True; sc.view_settings.view_transform = "AgX"; w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.5, .65, .9, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .9
    l = bpy.data.lights.new("s", "SUN"); l.energy = 4; l.color = (1, .92, .8); l.angle = .02; lo = bpy.data.objects.new("s", l); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(52), 0, math.radians(38)); sc.frame_set(1)
    c = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", c); sc.collection.objects.link(cam); sc.camera = cam; eye = cube(P, "joint-l-eye")
    shirt.modifiers.new("s2", "SUBSURF").render_levels = 1
    for n, loc, at, lens, res in (("body", (0.9, -3.4, 1.35), (0, 0, 0.98), 58, (420, 640)), ("face", (0.5, -1.7, eye[1] - .1), (0, -.05, eye[1] - .12), 75, (420, 640)), ("back", (-2.6, 1.9, 1.4), (0, 0, 1.0), 58, (420, 640))):
        cam.location = loc; c.lens = lens; cam.rotation_euler = (mathutils.Vector(at) - mathutils.Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = f"{sys.argv[2]}/r_{n}.png"; bpy.ops.render.render(write_still=True)
