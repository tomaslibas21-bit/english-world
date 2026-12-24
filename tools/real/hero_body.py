"""The bodies of the two people the learner can be (human.py has the base shapes, CC0): build, face, a relaxed standing pose with
the thumbs to the front and loose fingers, and the same body with its arms still raised (for clothes to be put on).
python3 hero_body.py man|woman OUT_DIR [show]   writes OUT_DIR/<who>-body.npz; `show`: pictures <who>_front.png and so on"""
import sys, numpy as np, math
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
RACE = dict(man=dict(caucasian=0.50, asian=0.18, african=0.32), woman=dict(caucasian=0.52, asian=0.20, african=0.28))
SPEC = dict(
    man=dict(sex="male", old=0.12, muscle=0.83, weight=0.50, height=0.25, ideal=0.72, race=RACE["man"], detail={
        "head/head-square": 0.22, "head/head-rectangular": 0.28, "chin/chin-width-incr": 0.22, "chin/chin-jaw-drop-incr": 0.30, "chin/chin-prominent-incr": 0.30, "chin/chin-cleft-incr": 0.2, "cheek/l-cheek-bones-incr": 0.40, "cheek/l-cheek-volume-decr": 0.30, "cheek/l-cheek-inner-decr": 0.15,
        "nose/nose-scale-horiz-decr": 0.22, "nose/nose-hump-incr": 0.10, "mouth/mouth-scale-horiz-incr": 0.18, "mouth/mouth-lowerlip-volume-incr": 0.25, "mouth/mouth-upperlip-volume-incr": 0.1, "eyebrows/eyebrows-trans-down": 0.25, "neck/neck-scale-horiz-incr": 0.35, "neck/neck-scale-depth-incr": 0.25,
        "torso/torso-vshape-incr": 0.22, "torso/measure-shoulder-dist-decr": 0.30, "torso/torso-muscle-pectoral-incr": 0.35, "torso/torso-muscle-dorsi-incr": 0.25, "arms/l-upperarm-muscle-incr": 0.35, "arms/l-upperarm-shoulder-muscle-incr": 0.12, "arms/l-lowerarm-muscle-incr": 0.35, "legs/l-lowerleg-muscle-incr": 0.4, "legs/l-upperleg-muscle-incr": 0.15, "stomach/stomach-tone-incr": 0.7}),
    woman=dict(sex="female", old=0.06, muscle=0.58, weight=0.44, height=0.20, ideal=1.0, race=RACE["woman"], detail={
        "head/head-oval": 0.55, "cheek/l-cheek-bones-incr": 0.40, "cheek/l-cheek-volume-decr": 0.05, "chin/chin-width-decr": 0.18, "nose/nose-scale-horiz-decr": 0.28, "nose/nose-scale-vert-decr": 0.10, "nose/nose-volume-decr": 0.18,
        "mouth/mouth-upperlip-volume-incr": 0.35, "mouth/mouth-lowerlip-volume-incr": 0.42, "mouth/mouth-upperlip-height-incr": 0.25, "mouth/mouth-lowerlip-height-incr": 0.18, "eyes/l-eye-scale-incr": 0.30, "eyes/l-eye-corner2-up": 0.25, "eyebrows/eyebrows-angle-up": 0.2,
        "torso/measure-waist-circ-decr": 0.35, "hip/hip-scale-horiz-incr": 0.12, "buttocks/buttocks-volume-incr": 0.26, "stomach/stomach-tone-incr": 0.6, "neck/neck-scale-vert-decr": 0.40, "breast/breast-volume-vert-up": 0.2, "legs/l-lowerleg-muscle-incr": 0.15, "legs/l-upperleg-fat-decr": 0.12}))
TALL = dict(man=1.82, woman=1.69); SOLE = dict(man=0.0, woman=0.0)
FACE = dict(man={"mouth-corner-puller": 0.12, "mouth-compression": 0.15, "eyebrows-left-extern-up": 0.1, "eyebrows-right-extern-up": 0.1}, woman={"mouth-corner-puller": 0.2, "eyebrows-left-extern-up": 0.2, "eyebrows-right-extern-up": 0.2})
MORPHS = {"smile": {"mouth-corner-puller": 1.0, "eye-left-slit": 0.18, "eye-right-slit": 0.18}, "open": {"mouth-open": 0.75}, "wide": {"mouth-retraction": 0.7, "mouth-part-later": 0.35}, "round": {"mouth-pursing": 0.62, "mouth-protusion": 0.25}, "press": {"mouth-compression": 0.8}, "blink": {"eye-left-closure": 1.0, "eye-right-closure": 1.0},
          "brows": {"eyebrows-left-up": 0.8, "eyebrows-right-up": 0.8}, "frown": {"eyebrows-left-down": 0.7, "eyebrows-right-down": 0.7}, "worry": {"eyebrows-left-inner-up": 0.8, "eyebrows-right-inner-up": 0.8}, "squint": {"eye-left-slit": 0.6, "eye-right-slit": 0.6}}
CURL = dict(index=(-2, 8, 7), middle=(-2, 15, 10), ring=(3, 18, 12), pinky=(5, 19, 13))
def expr_(names, race): return sum(target(f"expression/units/{r}/{n}") * rw * k for n, k in names.items() for r, rw in race.items())
def turns(J, man, arms):
    """How each bone is turned from the base pose; `arms`: 1 = hanging, 0 = still raised."""
    t = {}
    for s, k in (("l", 1), ("r", -1)):
        t[f"upperarm_{s}"] = rot([1, 0, 0], 3 * arms) @ rot([0, 0, 1], -k * (21 if man else 25.5) * arms); t[f"lowerarm_{s}"] = rot([0, 0, 1], -k * (12 if man else 11) * arms) @ rot([1, 0, 0], (31 if man else 26) * arms); t[f"hand_{s}"] = rot([0, 0, 1], k * (5 if man else 6) * arms) @ rot([1, 0, 0], 6 * arms); t[f"clavicle_{s}"] = rot([0, 0, 1], -k * (8 if man else 6) * arms)
        h, a, b, th = J[f"hand_{s}"], J[f"index_01_{s}"], J[f"pinky_01_{s}"], J[f"thumb_03_{s}"]; n = np.cross(a - h, b - h); n /= np.linalg.norm(n); n *= np.sign(np.dot(th - h, n)) or 1
        d, q = J[f"thumb_02_{s}"] - J[f"thumb_01_{s}"], a - h; t[f"thumb_01_{s}"] = rot(np.cross(d, q), 19); t[f"thumb_02_{s}"] = rot(np.cross(d, q), 11); t[f"thumb_03_{s}"] = rot(np.cross(d, q), 8)
        # (fingers lie side by side, a little open towards the tips)
        fl = lambda f: (lambda v: v / np.linalg.norm(v))((lambda v: v - n * (v @ n))(J[f"{f}_03_{s}"] - J[f"{f}_01_{s}"])); mid = fl("middle"); lean = lambda f: np.degrees(np.arctan2(np.cross(mid, fl(f)) @ n, mid @ fl(f))); shut = {f: rot(n, lean(f) * (g - 1)) for f, g in (("index", .30), ("middle", 1), ("ring", .25), ("pinky", .34))}
        for f, c in CURL.items():
            for i in (1, 2, 3): d = J[f"{f}_0{min(i + 1, 3)}_{s}"] - J[f"{f}_0{max(1, min(i, 2))}_{s}"]; t[f"{f}_0{i}_{s}"] = rot(np.cross(d, n), c[i - 1] * (1 if man else .85)) @ (shut[f] if i == 1 else np.eye(3))
        # (the thighs a little closer than the base has them)
        t[f"thigh_{s}"] = rot([0, 0, 1], -k * (1.5 if man else 2.5))
    return t
def twist(P, J, W, names, deg):
    """Turns the hands to the thighs: thumbs to the front. The forearm turns more and more towards the wrist, as bones do."""
    P = P.copy(); J = {k: v.copy() for k, v in J.items()}; fing = [i for i, n in enumerate(names) if n.split("_")[0] in ("thumb", "index", "middle", "ring", "pinky")]
    for s, k in (("l", 1), ("r", -1)):
        a, b = J[f"lowerarm_{s}"], J[f"hand_{s}"]; ax = (b - a) / np.linalg.norm(b - a); L = np.linalg.norm(b - a); own = W[:, [names.index(f"lowerarm_{s}"), names.index(f"hand_{s}")] + [i for i in fing if names[i].endswith("_" + s)]].sum(1)
        t = np.clip((P - a) @ ax / L, 0, 1); t = np.clip((t - .10) / .86, 0, 1); ang = np.radians(deg) * k * own * t ** 1.15; r = P - a; c, z = np.cos(ang)[:, None], np.sin(ang)[:, None]; P = a + r * c + np.cross(ax, r) * z + ax * (r @ ax)[:, None] * (1 - c)
        for n in J:
            if n.endswith("_" + s) and (n.startswith("hand") or names.index(n) in fing): r = J[n] - a; g = np.radians(deg) * k; J[n] = a + r * np.cos(g) + np.cross(ax, r) * np.sin(g) + ax * (r @ ax) * (1 - np.cos(g))
    return P, J
def around(P, centres, r, times, share=.5):
    """Smooths the shoulder's corner that lowering the arms pushes out."""
    w = np.zeros(len(P))
    for c in centres: w = np.maximum(w, np.clip(1.35 - np.linalg.norm(P - c, axis=1) / r, 0, 1))
    a, b = [], []
    for f in BASE_F:
        for i in range(len(f)): a.append(f[i]); b.append(f[(i + 1) % len(f)])
    a, b = np.array(a + b), np.array(b + a); n = np.bincount(a, minlength=len(P)).astype(float); n[n == 0] = 1
    for _ in range(times): m = np.stack([np.bincount(a, P[b, c], len(P)) for c in range(3)], 1) / n[:, None]; P = P + (m - P) * (w * share)[:, None] * (np.bincount(a, minlength=len(P)) > 0)[:, None]
    return P
def body(who):
    man = who == "man"; race = RACE[who]; V0 = compose(SPEC[who]) + expr_(FACE[who], race); J0 = joints(V0); out = {}; twistby = -24 if man else -26
    for key, arms in (("rest", 1.0), ("raised", 0.0), ("half", 0.5)):
        V, J, names, W = pose(V0, turns(J0, man, arms)); P = V * .1; J = {k: v * .1 for k, v in J.items()}
        if arms: P, J = twist(P, J, W, names, twistby * arms); P = around(P, [J["upperarm_l"] + [0, .01, 0], J["upperarm_r"] + [0, .01, 0]], .125 if man else .10, int((8 if man else 6) * arms))
        out[key] = (P, J)
    gy, up = out["rest"][0][:13380, 1].min(), TALL[who] / np.ptp(out["rest"][0][:13380, 1])
    for key, (P, J) in list(out.items()): out[key] = ((P - [0, gy, 0]) * up, {k: (v - [0, gy, 0]) * up for k, v in J.items()})
    # the finer shape of the face; shut eyes belong to it
    import hero_face; heads = np.zeros(len(W)); heads = W[:, names.index("head")]; mv, shut = hero_face.sculpt(out["rest"][0], who, heads)
    for key, (P, J) in list(out.items()): out[key] = (P + mv, J)
    return dict(P=out["rest"][0], J=out["rest"][1], raised=out["raised"][0], raisedJ=out["raised"][1], half=out["half"][0], names=names, W=W, M=hero_face.lively(out["rest"][0], {**{k: expr_(e, race) * .1 * up for k, e in MORPHS.items()}, "blink": shut}), up=up)
if __name__ == "__main__":
    who, dirn = sys.argv[1], sys.argv[2]; B = body(who); P, J = B["P"], B["J"]; np.savez(f"{dirn}/{who}-body.npz", P=P, W=B["W"], names=np.array(B["names"]), J=np.array([J[b] for b in B["names"]]), raised=B["raised"], raisedJ=np.array([B["raisedJ"][b] for b in B["names"]]), half=B["half"], up=B["up"], man=who == "man", **{"m_" + k: d for k, d in B["M"].items()})
    print(who, "tall", np.ptp(P[:13380, 1]).round(3), "shoulders", (J["upperarm_l"][0] * 2).round(3), "chest", np.ptp(P[:13380][(np.abs(P[:13380, 1] - J["upperarm_l"][1] + .08) < .01) & (np.abs(P[:13380, 0]) < J["upperarm_l"][0]), 2]).round(3))
    if len(sys.argv) > 3:
        import bpy
        from mathutils import Vector
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)
        def mesh(n, v, f, c, r): me = bpy.data.meshes.new(n); me.from_pydata([tuple(x) for x in v], [], [list(q) for q in f]); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); m = bpy.data.materials.new("m"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = r; me.materials.append(m); o.modifiers.new("s", "SUBSURF").render_levels = 1; return o
        mesh("b", zup(P[:13380]), [f for f, g in zip(BASE_F, BASE_G) if g == "body"], (0.5, 0.29, 0.19), 0.55); [mesh(n, zup(P), [f for f, g in zip(BASE_F, BASE_G) if g == n], (0.7, 0.7, 0.7), 0.2) for n in ("helper-l-eye", "helper-r-eye")]
        sc.render.engine = "CYCLES"; sc.cycles.samples = 10; sc.cycles.use_denoising = True; w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.72, 0.85, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.6; l = bpy.data.lights.new("s", "SUN"); l.energy = 3.4; l.angle = 0.03; o = bpy.data.objects.new("s", l); sc.collection.objects.link(o); o.rotation_euler = (math.radians(50), math.radians(12), math.radians(-38)); c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); sc.collection.objects.link(co); sc.camera = co; sc.view_settings.view_transform = "AgX"; e = P[group("helper-l-eye")].mean(0)[1]; H = TALL[who]
        for n, loc, at, lens, res in (("front", (.6, -4.4, 1.1), (0, 0, H * .5), 72, (360, 620)), ("back", (-1.3, 4.2, 1.3), (0, 0, H * .5), 72, (360, 620)), ("side", (4.4, -.2, 1.1), (0, 0, H * .5), 72, (360, 620)), ("face", (.42, -1.5, e), (0, -.04, e - .04), 100, (460, 620)))[: 4 if sys.argv[3] == "show" else 0]: co.location = loc; co.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); c.lens = lens; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = f"{dirn}/{who}_{n}.png"; bpy.ops.render.render(write_still=True)
