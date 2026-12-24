"""The townspeople of the realistic look: everyone who stands, sits or walks about outdoors, each with a body, face, hair
and clothes of their own (after src/editions/es/content/npcs.ts), light enough to have many of them in view.
HERO=dir python3 folk.py OUT_DIR [id ...]   writes <id>.npz for pack_folk.py;  SHOW=dir also takes a picture of each."""
import bpy, bmesh, sys, os, math, numpy as np, time
from mathutils.bvhtree import BVHTree
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
import mocap
OUT = sys.argv[1]; SHOW = os.environ.get("SHOW"); HERO = os.environ.get("HERO", "/home/claude/sample/hero")  # where pack_hero.py left man-uv.npz and woman-uv.npz
lin = lambda h: np.array([(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))])
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
MX = dict(caucasian=.42, asian=.30, african=.28); MIX = dict(caucasian=.52, asian=.26, african=.22); PALE = dict(caucasian=.86, asian=.10, african=.04); DARK = dict(caucasian=.22, asian=.2, african=.58)
# sex, age 0-1, weight, muscle, height (m), race, skin, hair (style, colour), clothes
M, F = "male", "female"
# the recordings' bones and two for each finger (pack_folk.py: they are posed by the page: a grip, a chord, a cup)
FINGERS = ["thumb", "index", "middle", "ring", "pinky"]; BONES = mocap.BONES + [f"{f}_0{i}_{s}" for s in "lr" for f in FINGERS for i in (1, 2)]; ARM = ("upperarm", "lowerarm", "hand", *FINGERS)
CAST = {
 # who stands outdoors in the game
 "rosa": dict(sex=F, old=.92, weight=.52, tall=1.52, race=MX, skin="#a8734b", hair=("braid", "#d8d2ca"), top=("blouse", "#f6f1e8"), bottom=("skirt", "#f4efe6", .06), extra=[("shawl", "#e9a93a"), "glasses", "earrings"], shoes="#6b4a32", trim="#c2306a"),
 "lucy": dict(sex=F, old=.10, weight=.40, tall=1.66, race=PALE, skin="#dcb08c", hair=("long", "#1f1a17"), top=("tank", "#e2592c"), bottom=("trousers", "#efe4d2"), extra=["shades", "earrings"], shoes="#c9a27a", d={"nose/nose-scale-horiz-decr": .4, "head/head-oval": .5, "cheek/l-cheek-bones-incr": .4}),
 "mrs_lee": dict(sex=F, old=.80, weight=.62, tall=1.55, race=MX, skin="#a2724a", hair=("braid", "#8a847c"), top=("tee", "#7a9459"), bottom=("skirt", "#4d5a48", .34), extra=[("apron", "#cf552d"), "glasses", "earrings"], shoes="#3a2f28", d={"head/head-round": .6, "cheek/l-cheek-volume-incr": .4}),
 "sophie": dict(sex=F, old=.08, weight=.42, tall=1.65, race=MX, skin="#ae744c", hair=("wavy", "#1f1a17"), top=("tank", "#3f7f83"), bottom=("trousers", "#f3e9da"), extra=["earrings", ("flower", "#e4307c")], shoes="#d8b98a", d={"mouth/mouth-upperlip-volume-incr": .5, "mouth/mouth-lowerlip-volume-incr": .5, "head/head-oval": .4}),
 "mark": dict(sex=M, old=.22, weight=.58, muscle=.66, tall=1.78, race=MIX, skin="#bd855a", hair=("short", "#1f1a17"), top=("tee", "#d8562f"), bottom=("shorts", "#4a5a6a"), extra=["beard"], shoes="#e8e2d6", d={"head/head-square": .4, "chin/chin-width-incr": .3}),
 "frank": dict(sex=M, old=.95, weight=.52, muscle=.40, tall=1.68, race=PALE, skin="#d3a07c", hair=("fringe", "#e2ddd5"), top=("guayabera", "#a9bda4"), bottom=("trousers", "#6b6455"), extra=[("hat", "#d9c79a"), "glasses", ("moustache", "#e6e1d9")], shoes="#4a3626", d={"nose/nose-scale-vert-incr": .4, "nose/nose-hump-incr": .4, "ears/l-ear-scale-incr": .4}),
 "maggie": dict(sex=F, old=.85, weight=.48, tall=1.63, race=PALE, skin="#e2bd9e", hair=("bob", "#cfc7bf"), top=("tee", "#5570a4"), bottom=("trousers", "#ece0cc"), extra=["shades", "earrings"], shoes="#8a6a4a", d={"head/head-oval": .5}),
 # (Don Rigo as he is seen from afar; close up he is rigo.py's)
 "vinnie": dict(sex=M, old=.80, weight=.70, muscle=.42, tall=1.68, race=MX, skin="#b9805a", hair=("fringe", "#a8a49c"), top=("guayabera", "#e3ae22"), bottom=("trousers", "#2c4a56"), extra=[("cap", "#5a6a38"), ("moustache", "#b4afa6")], shoes="#3a2a20", d={"stomach/stomach-tone-decr": .3}),
 "dot": dict(sex=F, old=.55, weight=.66, tall=1.60, race=MX, skin="#aa754c", hair=("curls", "#5e2a1c"), top=("tee", "#b2332c"), bottom=("trousers", "#2f4656"), extra=[("cap", "#b8332c"), "earrings"], shoes="#2a2a2a", d={"head/head-round": .5, "cheek/l-cheek-volume-incr": .5}),
 "surf": dict(sex=F, old=.05, weight=.42, muscle=.72, tall=1.68, race=MX, skin="#a06a42", hair=("braid", "#3a2a1f"), top=("long", "#ee5f38"), bottom=("shorts", "#17708a"), extra=["earrings"], shoes=None, d={"head/head-oval": .3, "cheek/l-cheek-bones-incr": .5}),
 "st_polo": dict(sex=M, old=.45, weight=.68, muscle=.52, tall=1.70, race=MX, skin="#a06b45", hair=("short", "#241c18"), top=("tee", "#e07a47"), bottom=("trousers", "#364c52"), extra=[("hat", "#e0cda0"), ("moustache", "#1f1a17"), ("apron", "#257c75")], shoes="#5a4030", d={"head/head-round": .4, "stomach/stomach-pregnant-incr": .12}),
 "tona": dict(sex=F, old=.98, weight=.66, tall=1.50, race=MX, skin="#9c6a4e", hair=("bob", "#e2ddd6"), top=("blouse", "#c894ae"), bottom=("skirt", "#4b2a47", .10), extra=[("shawl", "#60498d"), "earrings"], shoes="#2f2622", d={"head/head-round": .5}),
 "beto": dict(sex=M, old=.60, weight=.66, muscle=.52, tall=1.70, race=MX, skin="#a56d4a", hair=("short", "#5b534b"), top=("guayabera", "#7fa9a4"), bottom=("trousers", "#4f4034"), extra=[("hat", "#cdb98a"), ("moustache", "#4a433c")], shoes="#3a2a1f", d={"head/head-square": .3}),
 # the trio under the kiosk's roof: marimba, guitar, double bass (band.ts)
 "chema": dict(sex=M, old=.62, weight=.68, muscle=.50, tall=1.69, race=MX, skin="#9c6844", hair=("short", "#6b645c"), top=("guayabera", "#f6f2e8"), bottom=("trousers", "#26282c"), extra=[("hat", "#e6d6ae"), ("moustache", "#4a433c"), ("kerchief", "#b3202c")], shoes="#2a1c14", hands=1500, d={"head/head-round": .4, "nose/nose-scale-horiz-incr": .4, "stomach/stomach-pregnant-incr": .06}),
 "nacho": dict(sex=M, old=.90, weight=.46, muscle=.44, tall=1.67, race=MX, skin="#a8734c", hair=("fringe", "#ddd8d0"), top=("guayabera", "#f6f2e8"), bottom=("trousers", "#26282c"), extra=[("hat", "#e9dcb8"), ("moustache", "#e2ddd5"), ("kerchief", "#b3202c")], shoes="#3a2618", hands=1500, d={"head/head-rectangular": .3, "nose/nose-hump-incr": .4, "ears/l-ear-scale-incr": .4, "cheek/l-cheek-volume-decr": .4}),
 "kiko": dict(sex=M, old=.20, weight=.50, muscle=.62, tall=1.77, race=DARK, skin="#6f4731", hair=("buzz", "#15110f"), top=("guayabera", "#f6f2e8"), bottom=("trousers", "#26282c"), extra=["beard", ("hat", "#e2cf9e"), ("kerchief", "#b3202c")], shoes="#2a1c14", hands=1500, d={"nose/nose-scale-horiz-incr": .4, "mouth/mouth-lowerlip-volume-incr": .4, "head/head-rectangular": .2}),
 # passers-by, people in twos and threes, the stalls' keepers, guests on the beach
 "ana": dict(sex=F, old=.12, weight=.46, tall=1.62, race=MX, skin="#b07a52", hair=("long", "#2b1d16"), top=("dress", "#f2c14e", .46), bottom=None, extra=["earrings"], shoes="#c9a27a", d={"head/head-oval": .3, "mouth/mouth-lowerlip-volume-incr": .4}),
 "luis": dict(sex=M, old=.15, weight=.44, muscle=.62, tall=1.76, race=MX, skin="#a0694a", hair=("short", "#1c1714"), top=("tee", "#f1ece0"), bottom=("trousers", "#35506e"), extra=[], shoes="#e6e0d4", d={"head/head-rectangular": .4}),
 "rene": dict(sex=M, old=.30, weight=.60, muscle=.60, tall=1.74, race=DARK, skin="#6e4630", hair=("buzz", "#15110f"), top=("guayabera", "#f3e2b8"), bottom=("shorts", "#b8a27c"), extra=["beard"], shoes="#5a3f2a", d={"nose/nose-scale-horiz-incr": .4, "mouth/mouth-lowerlip-volume-incr": .5}),
 "pili": dict(sex=F, old=.40, weight=.58, tall=1.60, race=MIX, skin="#c68e63", hair=("wavy", "#3b2618"), top=("blouse", "#e9f0ea"), bottom=("skirt", "#b5442f", .40), extra=["earrings"], shoes="#6b4a32", d={"head/head-round": .3}),
 "gael": dict(sex=M, old=.05, weight=.40, muscle=.70, tall=1.80, race=PALE, skin="#d9a783", hair=("wavy", "#8a6236"), top=("tank", "#2a8f9d"), bottom=("shorts", "#e0a13a"), extra=["shades"], shoes=None, d={"head/head-rectangular": .4, "chin/chin-width-incr": .3}),
 "ines": dict(sex=F, old=.20, weight=.50, tall=1.70, race=DARK, skin="#7a5238", hair=("curls", "#17120f"), top=("dress", "#d8447a", .52), bottom=None, extra=[("hat", "#e6d6ae"), "earrings"], shoes="#b98a5a", d={"mouth/mouth-upperlip-volume-incr": .6, "mouth/mouth-lowerlip-volume-incr": .6}),
}
def dec(o, n):
    """Fewer triangles, the picture's seams kept."""
    m = o.modifiers.new("d", "DECIMATE"); t = sum(len(p.vertices) - 2 for p in o.data.polygons); m.ratio = min(1, n / max(1, t)); m.use_collapse_triangulate = True
def make(who, S):
    man = S["sex"] == M; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; rnd = np.random.default_rng(sum(map(ord, who)))
    det = dict(S.get("d", {})); det.update({"torso/measure-shoulder-dist-decr": .5, "arms/l-upperarm-shoulder-muscle-decr": .2} if man else {"breast/breast-volume-vert-up": .1, "hip/hip-scale-horiz-incr": .12})
    spec = dict(sex=S["sex"], old=S["old"], muscle=S.get("muscle", .5), weight=S["weight"], height=0, ideal=.5, race=S["race"], detail=det); V0 = compose(spec); V0 = V0 + expr({"mouth-corner-puller": .3, "eyebrows-left-extern-up": .15, "eyebrows-right-extern-up": .15}, S["race"])
    J0 = joints(V0); turns = {}
    for s, k in (("l", 1), ("r", -1)):
        turns[f"upperarm_{s}"] = rot([1, 0, 0], 2) @ rot([0, 0, 1], -k * (30 - 9 * S["weight"])); turns[f"lowerarm_{s}"] = rot([0, 0, 1], -k * 12) @ rot([1, 0, 0], 2); turns[f"hand_{s}"] = rot([0, 0, 1], -k * 4) @ rot([1, 0, 0], 10); turns[f"clavicle_{s}"] = rot([0, 0, 1], -k * 6)
        h, a, b, th = J0[f"hand_{s}"], J0[f"index_01_{s}"], J0[f"pinky_01_{s}"], J0[f"thumb_03_{s}"]; n = np.cross(a - h, b - h); n /= np.linalg.norm(n); n *= np.sign(np.dot(th - h, n)) or 1
        for f, c in (("index", 16), ("middle", 23), ("ring", 29), ("pinky", 31)):
            for i in (1, 2, 3): d = J0[f"{f}_0{min(i + 1, 3)}_{s}"] - J0[f"{f}_0{max(1, min(i, 2))}_{s}"]; turns[f"{f}_0{i}_{s}"] = rot(np.cross(d, n), c * (.8 if i == 1 else 1.1))
    V, J, NAMES, W = pose(V0, turns); P = V * .1; J = {k: v * .1 for k, v in J.items()}; gy = P[:13380, 1].min(); up = S["tall"] / np.ptp(P[:13380, 1]); P = (P - [0, gy, 0]) * up; J = {k: (v - [0, gy, 0]) * up for k, v in J.items()}
    BN = BONES; own = {}
    for b in NAMES:
        q = b
        while q not in BN: q = RIG[q]["parent"] or "pelvis"
        own[b] = BN.index(q)
    WB = np.zeros((len(P), len(BN)));
    for i, b in enumerate(NAMES): WB[:, own[b]] += W[:, i]
    col = lambda *n: WB[:, [i for i, b in enumerate(BN) if b.split("_")[0] in n]].sum(1); arm, leg, hw, nk = col(*ARM), col("thigh", "calf", "foot", "ball"), WB[:, BN.index("head")], WB[:, BN.index("neck_01")]
    PEL, NECK, SH, KN, AN = J["pelvis"][1], J["neck_01"], J["upperarm_l"], J["calf_l"][1], J["foot_l"][1]
    def down(p, s): a, b = J[f"upperarm_{s}"], J[f"lowerarm_{s}"]; d = b - a; return ((p - a) @ d) / (d @ d)
    armt = np.where(P[:, 0] > 0, down(P, "l"), down(P, "r")); zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); yup = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)
    def mesh(name, v, f, uv=None):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v], [], [list(q) for q in f]); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        if uv is not None: me.uv_layers.new(name="u").data.foreach_set("uv", np.concatenate([uv[list(q)] if not isinstance(q[0], (tuple, list)) else q for q in uv_faces]).ravel()) if False else None
        o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
    def evaluated(o):
        d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", v); f = [list(p.vertices) for p in me.polygons]; uv = None
        if me.uv_layers: uv = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
        e.to_mesh_clear(); return v.reshape(-1, 3), f, uv
    def _subset(fs): u = sorted({i for f in fs for i in f}); m = {v: k for k, v in enumerate(u)}; return np.array(u), [[m[i] for i in f] for f in fs]
    skin = lin(S["skin"]); tights = [f for f, g in zip(BASE_F, BASE_G) if g == "helper-tights"]; parts = []
    BASES = [skin, lin(S["hair"][1]), lin(S["top"][1]), lin(S["bottom"][1]) if S["bottom"] else lin(S["top"][1]), np.ones(3) * .5]
    def put(kind, v, f, color, near, far, uv=None, wt=None, bone=None, slot=None, legs=False, arms=None):
        """One part of the person: `v` (y up), faces, a colour or one for each point, how many triangles near and far;
        `slot` says which of the person's own colours it follows (skin, hair, top, bottom, none)."""
        slot = {"face": 0, "skin": 0, "hair": 1}.get(kind, 4) if slot is None else slot; c = np.broadcast_to(np.asarray(color, float), (len(v), 3)).copy(); parts.append(dict(kind=kind, v=np.asarray(v, float), f=[list(q) for q in f], c=c, near=near, mid=int(near * .24) if near > 90 else near // 2 if near > 30 else 0, far=far, uv=uv, w=wt, bone=bone, slot=slot, legs=legs, arms=arms, drape=False))
    def slice_(v, f, A, val):
        """Cuts a surface where `val` passes 0 (what is above goes); `A` is carried along."""
        t = mesh("t", np.stack([v[:, 0], v[:, 1], val], 1), f); bm = bmesh.new(); bm.from_mesh(t.data); bpy.data.objects.remove(t); full = np.concatenate([v, A], 1); lay = [bm.verts.layers.float.new(f"k{i}") for i in range(full.shape[1])]; bm.verts.ensure_lookup_table()
        for x, r in zip(bm.verts, full):
            for l, y in zip(lay, r): x[l] = y
        bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_outer=True, dist=1e-6); bmesh.ops.delete(bm, geom=[x for x in bm.verts if not x.link_faces], context="VERTS"); bm.verts.index_update(); full = np.array([[x[l] for l in lay] for x in bm.verts]); q = [[x.index for x in fc.verts] for fc in bm.faces]; bm.free(); return full[:, :3], q, full[:, 3:]
    def normals(v, f): t = mesh("t", zup(np.asarray(v)), f); nn = np.empty(len(v) * 3); t.data.vertices.foreach_get("normal", nn); bpy.data.objects.remove(t); return yup(nn.reshape(-1, 3))
    def halves(v, f, m):
        """The faces where most points are marked, and the rest: two crisp colours instead of a blur."""
        a = [q for q in f if np.mean(m[q]) > .5]; b = [q for q in f if np.mean(m[q]) <= .5]; return a, b
    # ---- clothes, cut from the smooth suit over the body
    def garment(keep, out, cuts, soft=4, levels=1):
        fs = [f for f in tights if all(keep[i] for i in f)]; u, f = _subset(fs); g = P[u].copy(); t = mesh("t", zup(g), f); nn = np.empty(len(g) * 3); t.data.vertices.foreach_get("normal", nn); nn = yup(nn.reshape(-1, 3)); bpy.data.objects.remove(t); g += nn * out(P[u], arm[u], armt[u])[:, None]
        def up_(x): t = mesh("t", x, f); m = t.modifiers.new("s", "SUBSURF"); m.levels = levels; r = evaluated(t); bpy.data.objects.remove(t); return r
        v, q, _ = up_(g); L = up_(np.stack([arm[u], armt[u], leg[u]], 1))[0]
        for c in cuts:
            v, q, L = slice_(v, q, L, c(v, L))
        nb = [[] for _ in v]; cnt = {}
        for fc in q:
            for i in range(len(fc)): e = tuple(sorted((fc[i], fc[(i + 1) % len(fc)]))); cnt[e] = cnt.get(e, 0) + 1
        rim = np.zeros(len(v), bool); rn = [[] for _ in v]
        for (a, b), n in cnt.items():
            nb[a].append(b); nb[b].append(a)
            if n == 1: rim[[a, b]] = True; rn[a].append(b); rn[b].append(a)
        for _ in range(soft):
            w = v.copy()
            for i in range(len(v)):
                k = rn[i] if rim[i] else nb[i]
                if k and (not rim[i] or len(rn[i]) == 2): w[i] = v[i] * .5 + v[k].mean(0) * .5
            v = w
        return v, q, L
    Y = lambda v: v[:, 1]; axis_d = lambda v: np.hypot(v[:, 0], (v[:, 2] - NECK[2] + .004) * .95); fr = lambda v: v[:, 2] - NECK[2] - .004; back = lambda v: smooth(-.02, -.06, v[:, 2] - NECK[2])
    top, tc = S["top"][0], lin(S["top"][1]); bot = S["bottom"]; long = top in ("long", "guayabera2"); sh_ = any(isinstance(e, tuple) and e[0] == "shawl" for e in S["extra"]); slv = {"tee": .62, "guayabera": .80, "blouse": .30 if sh_ else .55, "long": 1.9, "tank": None, "dress": None}[top]; loose = {"tee": .016, "guayabera": .030, "blouse": .024, "long": .004, "tank": .005, "dress": .012}[top]; HEM = {"tee": PEL - .02, "guayabera": PEL - .07, "blouse": PEL + .06, "long": PEL + .02, "tank": PEL + .06, "dress": PEL - .02}[top]; Rn = .064 if man else .060
    low = top in ("tank", "dress"); Rk = .092 if low else Rn + (.012 if top == "blouse" else 0); dp = (.135 if not man else .10) if low else .100 if top == "blouse" else .070
    neck_cut = lambda v, L: np.where(L[:, 0] < .4, np.minimum(Rk - np.hypot(v[:, 0], (v[:, 2] - NECK[2] + .004) * (.95 if not low else .60)), (Y(v) - (NECK[1] - dp + (dp - (.012 if not low else .035)) * back(v))) * 2), -1.); neck0 = neck_cut; neck_cut = lambda v, L: np.maximum(neck0(v, L), np.where(L[:, 0] < .4, np.minimum(Y(v) - (NECK[1] - .026 - (.034 if top != "guayabera" else .046) * smooth(-.02, .07, v[:, 2] - NECK[2])), Rn + (.020 if not low else .03) + .055 * smooth(.25, .85, (v[:, 2] - NECK[2]) / np.maximum(np.hypot(v[:, 0], v[:, 2] - NECK[2]), 1e-6)) - axis_d(v)), -1.)); hem_cut = lambda v, L: HEM - Y(v); cuts = [hem_cut, neck_cut]
    if slv: cuts.insert(1, lambda v, L: np.where(L[:, 0] > .5, (L[:, 1] - slv) * .3, -1.)); 
    else: cuts.insert(1, lambda v, L: np.where(L[:, 0] > .30, (L[:, 0] - .34) * .1, np.abs(v[:, 0]) - (SH[0] - .012 + .02 * smooth(SH[1] - .02, SH[1] - .12, Y(v)))))
    belly = max(0, S["weight"] - .5) * .03
    v, f, L = garment((P[:, 1] > HEM - .06) & (P[:, 1] < NECK[1] + .03) & ((arm < .5) | (armt < (slv or .3) + .25)), lambda p, a, t: np.where(a > .4, .007 + loose * smooth(.02, .7, t), .008 + loose * smooth(SH[1] - .03, HEM, p[:, 1]) + belly), cuts, levels=1)
    # (loose cloth hangs from the chest)
    if loose > .01:
        t = L[:, 0] < .4; ce = np.array([0, NECK[2] - .02]); d = v[:, [0, 2]] - ce; r = np.linalg.norm(d, axis=1); a = np.arctan2(d[:, 0], d[:, 1]); y0 = SH[1] - .13; tp = t & (v[:, 1] > y0 - .05) & (v[:, 1] < y0 + .07); K = 36; far = np.array([(lambda q: r[tp][q].max() if q.any() else 0)(np.abs((a[tp] - (i + .5) / K * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi) < .25) for i in range(K)]); far = np.where(far == 0, far[far > 0].mean(), far); x = (a / (2 * np.pi) * K - .5) % K; i = x.astype(int); fa = far[i % K] * (1 - (x - i)) + far[(i + 1) % K] * (x - i); low = smooth(y0, y0 - .10, v[:, 1]) * t; n = np.maximum(r, r + (fa * .97 - r) * (.8 if top == "guayabera" else .45) * low); v[:, [0, 2]] = ce + d * (n / np.maximum(r, 1e-6))[:, None]
    # creases
    def crease(v, f, k, sd):
        t = mesh("t", zup(v), f); nn = np.empty(len(v) * 3); t.data.vertices.foreach_get("normal", nn); nn = yup(nn.reshape(-1, 3)); bpy.data.objects.remove(t); a = np.arctan2(v[:, 0], v[:, 2]); h = np.sin(a * 5 + sd + np.sin(v[:, 1] * 17 + sd) * 1.4) * np.sin(v[:, 1] * 23 + a * 2.3 + sd * 2) + .6 * np.sin(a * 9 - v[:, 1] * 31 + sd); return v + nn * (h * k)[:, None]
    v = crease(v, f, .0035 if loose > .01 else .001, sum(map(ord, who)) % 7); c = np.broadcast_to(tc, (len(v), 3)).copy()
    if top == "guayabera":
        for q in (-.052, .052): m = (np.abs(v[:, 0] - q) < .009) & (v[:, 2] > NECK[2]); c[m] *= .80
        m = (np.abs(v[:, 0]) < .006) & (v[:, 2] > NECK[2]); c[m] *= .72
    if S.get("trim"):
        d = np.where(L[:, 0] < .4, Rn + .050 - axis_d(v), -1.) ; sq = np.where((L[:, 0] < .4) & (v[:, 2] > NECK[2]), np.minimum(.072 - np.abs(v[:, 0]), v[:, 1] - (NECK[1] - .185)), -1.); d = np.maximum(d, sq); A = np.concatenate([c, L], 1); a_, b_, A_ = slice_(v, f, A, -d); put("embroidery", a_, b_, lin(S["trim"]), 260, 40, arms=A_[:, 3]); v, f, A = slice_(v, f, A, d); c, L = A[:, :3], A[:, 3:]
    put("cloth", v, f, c, 1400, 300, slot=2, arms=L[:, 0])
    if top == "guayabera":  # an open collar, folded down on to the shirt
        tr = BVHTree.FromPolygons([tuple(x) for x in v], f); n = 30; q = []; top_at = lambda a, R: (lambda h: h[0][1] if h[0] is not None else NECK[1] - .04)(tr.ray_cast((np.sin(a) * R, NECK[1] + .2, NECK[2] - .004 + np.cos(a) * R), (0, -1, 0), .6)); ys = {}
        for j, (dR, up_) in enumerate(((.004, .010), (.010, .022), (.022, .016), (.050, .006))):
            for i in range(n + 1): a = .30 + (i / n) * (2 * np.pi - .60); e = min(i, n - i) / n; R = .070 + dR * (1 + .55 * np.exp(-(e / .06) ** 2) * (j == 3)); q.append([np.sin(a) * R, top_at(a, max(R, .078)) + up_ - (.016 * np.exp(-(e / .06) ** 2) if j == 3 else 0), NECK[2] - .004 + np.cos(a) * R])
        put("cloth", q, [[j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i][::-1] for j in range(3) for i in range(n)], tc * 1.04, 180, 0, slot=2)
    def tube(y0, y1, extra, flare, waves, n=40, m=9):
        """A skirt: the hips' outline, straightened, widening to the hem."""
        b = P[:13380][(leg[:13380] > .2) | (WB[:13380, 0] > .2)]; an = np.arctan2(b[:, 0], b[:, 2] - J["pelvis"][2]); rr = np.hypot(b[:, 0], b[:, 2] - J["pelvis"][2]); vs, prev = [], None
        for j in range(m + 1):
            y = y0 + (y1 - y0) * j / m; q = np.abs(b[:, 1] - y) < .035; row = []
            for i in range(n):
                a = i / n * 2 * np.pi - np.pi; k = q & (np.abs((an - a + np.pi) % (2 * np.pi) - np.pi) < .22); row.append(rr[k].max() if k.any() else 0)
            row = np.array(row); row = np.where(row == 0, row[row > 0].mean() if (row > 0).any() else .15, row); row = np.maximum(row, (np.roll(row, 1) + np.roll(row, -1)) / 2); row = np.maximum(row, (np.roll(row, 2) + np.roll(row, -2)) / 2)
            if prev is not None: row = np.maximum(row, prev * (1. if y < PEL - .04 else .97))
            prev = row
            for i in range(n): a = i / n * 2 * np.pi - np.pi; R = row[i] + extra + flare * (j / m) ** 1.3 * (1 + .30 * np.sin(a * waves) * (j / m)); vs.append([np.sin(a) * R, y - .012 * np.cos(a * waves) * (j / m), J["pelvis"][2] + np.cos(a) * R])
        return np.array(vs), [[j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n] for j in range(m) for i in range(n)]
    sk_hem = None
    if bot and bot[0] in ("trousers", "shorts"):
        H2 = .085 if bot[0] == "trousers" else KN + .06; wide = .022 if man else .018; v, f, L = garment((P[:, 1] < PEL + .12) & (P[:, 1] > H2 - .06) & (arm < .3), lambda p, a, t: .006 + wide * smooth(PEL - .05, KN, p[:, 1]) + belly * smooth(PEL - .05, PEL + .08, p[:, 1]), [lambda v, L: Y(v) - min(PEL + .09, max(HEM + .035, PEL + .02)), lambda v, L: H2 - Y(v)], soft=5); put("cloth", crease(v, f, .0035, 3), f, lin(bot[1]), 900, 240, slot=3)
    elif bot or top == "dress":
        c = lin(bot[1]) if bot else tc; sk_hem = PEL - (PEL - AN) * (1 - (bot[2] if bot else S["top"][2])) if True else 0; sk_hem = max(.12, KN + ((bot[2] if bot else S["top"][2]) - .5) * .5); v, f = tube(PEL + (.10 if bot else .13), sk_hem, .012 + belly, .075 if bot else .10, 7); 
        if S.get("trim"): put("embroidery", v, f[-80:], lin(S["trim"]), 160, 60, legs=True); f = f[:-80]
        put("cloth", v, f, c, 640, 170, slot=3 if bot else 2, legs=True)
    # ---- skin that shows
    uvz = np.load(f"{HERO}/{'man' if man else 'woman'}-uv.npz"); fuv = {tuple(a): b for a, b in zip(uvz["F"].tolist(), uvz["FT"].tolist())}; UV = uvz["UV"]; body = [f for f, g in zip(BASE_F, BASE_G) if g == "body"]
    vis = np.zeros(len(P), bool); vis |= (hw + nk > .02) & (P[:, 1] > NECK[1] - .12); vis |= (arm > .4) & (armt > ((slv or 0) - .12)); vis |= (P[:, 1] > SH[1] - .16) & (np.abs(P[:, 0]) < .15) & (arm < .4) & (axis_d(P) < (.15 if top in ("tank", "dress") else .082 if any(isinstance(e, tuple) and e[0] == "kerchief" for e in S["extra"]) else .115))
    if top in ("tank", "dress"): vis |= (P[:, 1] > SH[1] - .13)
    legs_to = {"shorts": KN + .13}.get(bot[0] if bot else "", None) if bot else None; legs_to = sk_hem + .08 if sk_hem else legs_to
    if legs_to: vis |= (leg > .4) & (P[:, 1] < legs_to)
    elif S["shoes"] is None or True: vis |= (leg > .4) & (P[:, 1] < .15)
    head = [f for f in body if all(vis[i] for i in f) and tuple(f) in fuv and np.mean(hw[f] + nk[f]) > .35]; hs = {tuple(f) for f in head}; rest = [f for f in body if all(vis[i] for i in f) and tuple(f) not in hs]
    EY = P[group("helper-l-eye")].mean(0)[1]; hz = P[:13380][hw[:13380] > .95][:, 2]; HC = np.array([0, EY + .035, (hz.min() + np.percentile(hz, 97)) / 2 - .012])
    u, f = _subset(head); put("face", P[u], f, skin, 2300, 260, uv=np.array([UV[t] for q in head for t in fuv[tuple(q)]]), wt=WB[u])
    shoe = S["shoes"]; ft = col("foot", "ball"); feet = [f for f in rest if np.mean(ft[f]) > .5 and np.mean(P[f][:, 1]) < .095]; fs = {tuple(f) for f in feet}; rest = [f for f in rest if tuple(f) not in fs]
    if rest: u, f = _subset(rest); hd = col("hand", *FINGERS)[u]; hand = [q for q in f if hd[q].mean() > .5]; other = [q for q in f if hd[q].mean() <= .5]; put("skin", P[u], other, skin, 700, 160, wt=WB[u]); put("skin", P[u], hand, skin * [1.02, .95, .92], S.get("hands", 900), 90, wt=WB[u])
    if feet:
        u, f = _subset(feet); g = P[u].copy(); sandal = shoe and not man
        if shoe and not sandal:
            for sd in (1, -1):
                m = g[:, 0] * sd > 0; an, ba = J["foot_l" if sd > 0 else "foot_r"], J["ball_l" if sd > 0 else "ball_r"]; d = (ba - an) * [1, 0, 1]; d /= np.linalg.norm(d); o = np.array([d[2], 0, -d[0]]); q = g[m][:, [0, 2]]; al, ac = q @ d[[0, 2]], q @ o[[0, 2]]; lo, hi = al.min() - .010, al.max() + .014; nx, ny = 16, 11; vs, w_ = [], []
                for i in range(nx + 1):
                    x = .5 - .5 * np.cos(np.pi * i / nx); al_ = lo + (hi - lo) * x; near_ = np.abs(al - np.clip(al_, lo + .025, hi - .035)) < .02; c0, c1 = (ac[near_].min(), ac[near_].max()) if near_.any() else (ac.min(), ac.max()); mid, hw_ = (c0 + c1) / 2, (c1 - c0) / 2 + .007; hw_ *= max(0., 1 - max(0., (x - .72) / .28) ** 2.4) ** .5 * max(0., 1 - max(0., (.12 - x) / .12) ** 2.4) ** .5; H = (.052 + .050 * smooth(.66, .30, x)) * max(0., 1 - max(0., (x - .80) / .2) ** 2.6) ** .5 * (.88 + .12 * smooth(0, .07, x))
                    b_ = smooth(.60, .76, x); w0 = np.zeros(len(BN)); w0[BN.index("foot_l" if sd > 0 else "foot_r")] = 1 - b_; w0[BN.index("ball_l" if sd > 0 else "ball_r")] = b_
                    for j in range(-1, ny + 2): ph_ = np.pi * np.clip(j, 0, ny) / ny; k = np.cos(ph_); out_ = 1.0 if 0 <= j <= ny else 1.05; vs.append(d * al_ + o * (mid + np.sign(k) * abs(k) ** .6 * hw_ * out_) + [0, .021 + H * np.sin(ph_) ** .6 if 0 <= j <= ny else .0005, 0]); w_.append(w0)
                vs = np.array(vs); w_ = np.array(w_); M_ = ny + 3; fs = [[i * M_ + j, (i + 1) * M_ + j, (i + 1) * M_ + j + 1, i * M_ + j + 1] for i in range(nx) for j in range(M_ - 1)]; edge = lambda q: q[0] % M_ in (0, M_ - 2); put("cloth", vs, [q for q in fs if not edge(q)], lin(shoe), 250, 46, wt=w_); put("cloth", vs, [q for q in fs if edge(q)], lin("#d9d1c0"), 64, 16, wt=w_)
        else:
            put("skin", g, f, skin, 420, 80, wt=WB[u])
            for sd in ((1, -1) if shoe else ()):
                m = g[:, 0] * sd > 0; an, ba = J["foot_l" if sd > 0 else "foot_r"], J["ball_l" if sd > 0 else "ball_r"]; d = (ba - an) * [1, 0, 1]; d /= np.linalg.norm(d); o = np.array([d[2], 0, -d[0]]); q = g[m][:, [0, 2]]; al, ac = q @ d[[0, 2]], q @ o[[0, 2]]; n = 22; ring = []
                lo, hi = al.min() - .004, al.max() + .006
                for i in range(n): t = i / n * 2 * np.pi; x = lo + (hi - lo) * (.5 - .5 * np.cos(t)); near_ = np.abs(al - x) < .022; e = (ac[near_].max() if np.sin(t) >= 0 else ac[near_].min()) if near_.any() else ac.mean(); ring.append(d * x + o * (e + (.005 if np.sin(t) >= 0 else -.005)))
                ring = np.array(ring); vs = np.concatenate([ring + [0, y, 0] for y in (.0005, .010)] + [[ring.mean(0) + [0, .010, 0]]]); put("cloth", vs, [[i, (i + 1) % n, n + (i + 1) % n, n + i][::-1] for i in range(n)] + [[n + i, n + (i + 1) % n, 2 * n][::-1] for i in range(n)], lin(shoe), 66, 20)
                for t0, th in ((.70, .012), (.36, .008)):
                    c0 = d * (lo + (hi - lo) * t0); sel = np.abs(al - (lo + (hi - lo) * t0)) < .016; hh = g[m][sel]; mid = ac[sel].mean(); vs = []
                    for w0 in (-th, th):
                        for i in range(10): a_ = i / 9 * np.pi; k = np.cos(a_); near_ = np.abs((ac[sel] - mid) / (np.ptp(ac[sel]) / 2 + 1e-6) - k) < .35; y = (hh[:, 1][near_].max() if near_.any() else .02) if .02 < i / 9 < .98 else .008; vs.append(d * (c0 @ d + w0) + o * (mid + k * (np.ptp(ac[sel]) / 2 + .004)) + [0, max(.006, y + .004), 0])
                    put("cloth", vs, [[i, i + 1, 11 + i, 10 + i] if sd > 0 else [i, i + 1, 11 + i, 10 + i] for i in range(9)], lin(shoe) * .9, 18, 0)
    for s in "lr":
        fs_ = [f for f, g in zip(BASE_F, BASE_G) if g == f"helper-{s}-eye"]; u, f = _subset(fs_); g = P[u]; ce = (g.max(0) + g.min(0)) / 2; r = np.ptp(g, axis=0).max() / 2; n = 12; vs = [ce + r * np.array([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)]) for b in np.linspace(-1.1, 1.1, 9) for a in np.linspace(-1.2, 1.2, n + 1)]; vs = np.array(vs); d = np.hypot(vs[:, 0] - ce[0], vs[:, 1] - ce[1]) / r; c = np.where(d[:, None] < .24, .004, np.where(d[:, None] < .50, lin("#3a2414"), lin("#d8cfc4"))); put("eye", vs, [[j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i] for j in range(8) for i in range(n)], c, 192, 0, bone="head")
    # ---- hair: a cap over the scalp with some volume, and what hangs from it
    def hairline(p):
        d = p - HC; a = np.abs(np.arctan2(d[..., 0], d[..., 2])); low = np.interp(a, [0, .45, .75, 1.0, 1.25, 1.5, 1.75, 2.1, 2.6, 3.15], [.071, .071, .064, .046, .012, -.026, -.030, -.055, -.080, -.086]); return p[..., 1] - (EY + low)
    st, hc = S["hair"][0], lin(S["hair"][1]); hf = [f for f in body if all(hw[i] > .9 for i in f) and all(hairline(P[i]) > -.012 for i in f) and all(abs(P[i, 0]) < .078 or P[i, 1] > EY + .045 for i in f)]; u, f = _subset(hf); t = mesh("t", zup(P[u]), f); nn = np.empty(len(u) * 3); t.data.vertices.foreach_get("normal", nn); nn = yup(nn.reshape(-1, 3)); bpy.data.objects.remove(t)
    thick = dict(buzz=.003, short=.014, fringe=.007, braid=.010, long=.013, wavy=.018, bob=.018, bun=.010, curls=.030)[st]; ins = smooth(-.004, .020, hairline(P[u])); hat = any(isinstance(e, tuple) and e[0] in ("hat", "cap") for e in S["extra"])
    if st == "fringe": ins = ins * (P[u][:, 1] < EY + .055)
    if hat: thick = min(thick, .010) if st not in ("curls", "long", "wavy") else .012
    if hat: ins = ins * smooth(EY + .066, EY + .040, P[u][:, 1])
    p = P[u]; a = np.arctan2(p[:, 0], p[:, 2] - HC[2]); wav = np.sin(a * 13 + p[:, 1] * 40) * .5 + np.sin(a * 23 - p[:, 1] * 70 + p[:, 2] * 50) * .5; lift = thick * ins * (1 + .30 * wav + (.35 * smooth(.02, .08, p[:, 1] - EY - .02) if st in ("short", "wavy") else 0)); q = p + nn * lift[:, None]
    if st == "curls": q += nn * (.012 * ins * np.sin(p[:, 0] * 160) * np.sin(p[:, 1] * 170) * np.sin(p[:, 2] * 150 + 1))[:, None]
    base_c = np.broadcast_to(skin * .55 + hc * .1 if st == "buzz" else hc, (len(q), 3)) * (.75 + .25 * ins)[:, None] if st != "buzz" else np.where(ins[:, None] > .3, hc * .9 + skin * .05, skin); keep = [x for x in f if not (st == "fringe" and np.mean(P[u][x][:, 1]) > EY + .075)]; v_, f_, a_ = slice_(q, keep, np.concatenate([base_c, WB[u], P[u]], 1), -hairline(P[u]) if st != "fringe" else np.maximum(-hairline(P[u]), P[u][:, 1] - (EY + .070))); a_ = a_[:, :len(BN) + 3]; e_ = {}
    for x in f_:
        for i in range(len(x)): k = tuple(sorted((x[i], x[i - 1]))); e_[k] = e_.get(k, 0) + 1
    put("hair", v_, f_, a_[:, :3], 900, 130, wt=a_[:, 3:])
    if st != "buzz":  # the edge goes down to the skin
        ed = [k for k, n in e_.items() if n == 1]; ids = sorted({i for k in ed for i in k}); at_ = {v: i for i, v in enumerate(ids)}; tb_ = BVHTree.FromPolygons([tuple(x) for x in P[:13380]], [list(q) for q in body]); low = np.array([list(tb_.find_nearest(tuple(v_[i]))[0]) for i in ids]); n = len(ids); put("hair", np.concatenate([v_[ids], low]), [[at_[a], at_[b], n + at_[b], n + at_[a]] for a, b in ed], hc * .8, 150, 0)
    def curtain(L_, a0, thick_, wave, n=40, m=12):
        """Hair that falls from the sides and the back of the head: before and behind the shoulders, short over them."""
        tree = BVHTree.FromPolygons([tuple(x) for x in P[:13380]], [list(f) for f in body]); vs = np.zeros((m + 1, n + 1, 3)); cs = np.zeros((m + 1, n + 1, 3)); top_y = EY + .055; lock = rnd.random(n + 1)
        for i in range(n + 1):
            a = a0 + (2 * np.pi - 2 * a0) * i / n; dr = np.array([np.sin(a), 0, np.cos(a)]); s_ = abs(np.sin(a)); over = smooth(.80, .97, s_); L1 = min(L_, EY - SH[1] - .055) * over + L_ * (1 - over) * (.93 + .12 * lock[i]) if L_ > .2 else L_ * (.95 + .1 * lock[i]); prev = None
            for j in range(m + 1):
                t = j / m; y = top_y - (L1 + .055) * t; h = tree.ray_cast((dr * .5 + [0, y, HC[2]])[0:3].tolist(), (-dr).tolist(), .5)[0]; r = (np.array(h) - [0, y, HC[2]]) @ dr if h is not None else .05; hug = min(1., min(i, n - i) / 4 + .05); r = max(r, .062 + .008 * hug) + .003 + (.003 + thick_ * (1.05 - .35 * t)) * hug
                if prev is not None: r = min(max(r, prev - .010), prev + .020)
                prev = r; vs[j, i] = dr * (r + wave * np.sin(t * 15 + i * 1.3 + lock[i] * 3) * smooth(.1, .5, t)) + [0, y, HC[2]]; cs[j, i] = hc * (.66 + .55 * lock[i]) * (1.05 - .25 * t)
        put("hair", vs.reshape(-1, 3), [[j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1] for j in range(m) for i in range(n)], cs.reshape(-1, 3), 640, 130)
    def rope(pts, rad, n=9, twist=0, bone=None):
        vs, fs, cs = [], [], []; pts = np.array(pts)
        for i, p in enumerate(pts):
            t = pts[min(len(pts) - 1, i + 1)] - pts[max(0, i - 1)]; t /= np.linalg.norm(t); x = np.cross(t, [0, 0, 1.]); x = x / np.linalg.norm(x) if np.linalg.norm(x) > .1 else np.array([1., 0, 0]); y = np.cross(t, x); r = rad(i / (len(pts) - 1))
            for k in range(n): a = k / n * 2 * np.pi; rr = r * (1 + twist * .32 * np.sin(2 * a + i * 1.55)); vs.append(p + (x * np.cos(a) + y * np.sin(a)) * rr); cs.append(hc * (.8 + .35 * np.sin(2 * a + i * 1.55)))
        fs = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(pts) - 1) for i in range(n)]; vs = np.array(vs); q0 = vs[fs[0]]; out = np.cross(q0[1] - q0[0], q0[2] - q0[0]) @ (q0.mean(0) - pts[0]); put("hair", vs, fs if out > 0 else [x[::-1] for x in fs], cs, 520, 70, bone=bone)
    if st in ("long", "wavy", "curls", "bob"): curtain(dict(long=.36, wavy=.27, curls=.17, bob=.10)[st] if not man else .07, .98 if st != "bob" else .88, dict(long=.008, wavy=.018, curls=.035, bob=.016)[st], dict(long=.003, wavy=.011, curls=.014, bob=.005)[st])
    if st == "bun": n = 10; vs = [HC + np.array([0, .012, -.108]) + .040 * np.array([np.sin(a) * np.cos(b), np.sin(b) * .95, np.cos(a) * np.cos(b)]) * (1 + .08 * np.sin(a * 5 + b * 4)) for b in np.linspace(-1.5, 1.5, 8) for a in np.linspace(0, 2 * np.pi, n, endpoint=False)]; put("hair", vs, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(7) for i in range(n)], hc, 140, 60, bone="head")
    # ---- what they wear and carry besides
    ball = lambda ce, r, n=8, m=6: ([np.array(ce) + np.array(r) * np.array([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)]) for b in np.linspace(-1.5, 1.5, m) for a in np.linspace(0, 2 * np.pi, n, endpoint=False)], [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(m - 1) for i in range(n)])
    fz = P[:13380][(hw[:13380] > .9) & (np.abs(P[:13380, 0]) < .02)]; nose = fz[np.argmax(fz[:, 2])]; ear = {s: P[:13380][touched(f"ears/{s}-ear-scale-incr", .03)[:13380]] for s in "lr"}; mouth_y = nose[1] - .028 * up / 1. * 0 - .030; tb = BVHTree.FromPolygons([tuple(x) for x in P[:13380]], [list(f) for f in body])
    front = lambda x, y, o: (lambda h: np.array([x, y, (h[0][2] if h[0] is not None else HC[2] + .09) + o]))(tb.ray_cast((x, y, HC[2] + .4), (0, 0, -1), .5))
    def onface(xs, ys, o, c, near): n, m = len(xs), len(ys); put("hair", [front(x, y + dy, oo) for y, oo in zip(ys, o) for x, dy in xs], [[j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1] for j in range(m - 1) for i in range(n - 1)], c, near, 0, bone="head")
    for e in S["extra"]:
        k, c = (e[0], lin(e[1])) if isinstance(e, tuple) else (e, None)
        if k in ("hat", "cap"):
            n = 26; top_y = P[:13380, 1].max(); by = EY + .062; hp = P[:13380][(hw[:13380] > .9) & (np.abs(P[:13380, 1] - by) < .02)]; rx, rz = np.abs(hp[:, 0]).max() + .010, np.ptp(hp[:, 2]) / 2 + .011; zc = (hp[:, 2].max() + hp[:, 2].min()) / 2; H = max(top_y - by + .026, .098) if k == "hat" else top_y - by + .012
            prof = [(1.0, 0), (1.0, .25), (.96, .6), (.88, .88), (.66, 1.0), (.36, .97), (0.02, .90)] if k == "hat" else [(1.0, 0), (1.0, .25), (.97, .55), (.82, .86), (.45, .99), (0.02, 1.0)]; vs = [[np.sin(a) * rx * r, by + H * h, zc + np.cos(a) * rz * r] for r, h in prof for a in np.linspace(0, 2 * np.pi, n, endpoint=False)]; put("straw" if k == "hat" else "cloth", vs, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(prof) - 1) for i in range(n)], c, 260, 80, bone="head")
            if k == "hat":
                br = [(1.0, .0), (1.32, -.006), (1.72, -.002), (1.92, .010), (1.90, .004), (1.32, -.013), (1.0, -.008)]; vs = [[np.sin(a) * (rx * r), by + .004 + h * (1 + .7 * np.cos(2 * a)) - .012 * np.cos(a) * (r - 1), zc + np.cos(a) * (rz * r)] for r, h in br for a in np.linspace(0, 2 * np.pi, n, endpoint=False)]; put("straw", vs, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i][::-1] for j in range(len(br) - 1) for i in range(n)], c, 312, 100, bone="head"); vs = [[np.sin(a) * (rx + .002), by + h, zc + np.cos(a) * (rz + .002)] for h in (.004, .030) for a in np.linspace(0, 2 * np.pi, n, endpoint=False)]; put("cloth", vs, [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], lin("#2a211c") if man else lin("#a3324a"), 52, 0, bone="head")
            else: vs = [[np.sin(a) * rx * (1 + .02), by + .004 - .020 * t ** 1.5, zc + np.cos(a) * rz + .075 * t * np.cos(a * 1.05)] for t in np.linspace(0, 1, 5) for a in np.linspace(-1.1, 1.1, 13)]; put("cloth", vs, [[j * 13 + i, j * 13 + i + 1, (j + 1) * 13 + i + 1, (j + 1) * 13 + i] for j in range(4) for i in range(12)], c * .9, 96, 24, bone="head")
        if k == "moustache": xs = [(x, -.010 * (abs(x) / .03) ** 1.6) for x in np.linspace(-.033, .033, 13)]; onface(xs, [nose[1] - .012, nose[1] - .017, nose[1] - .025, nose[1] - .030], [.001, .0075, .0075, .001], c, 72)
        if k == "beard":
            bf = [f for f in head if nose[1] - .13 < P[f].mean(0)[1] < nose[1] + .07 and P[f].mean(0)[2] > HC[2] - .03]; u, f = _subset(bf); v_ = P[u]; A = np.concatenate([v_ + normals(v_, f) * .0042, WB[u]], 1); ax = lambda x: np.abs(x[:, 0])
            for cut_ in (lambda x: x[:, 1] - (nose[1] - .013 - .013 * smooth(.028, .05, ax(x)) + .052 * smooth(.050, .066, ax(x))), lambda x: (nose[1] - .094 - .008 * smooth(.03, 0, ax(x))) - x[:, 1], lambda x: HC[2] + .004 - x[:, 2], lambda x: .010 * (1 - (x[:, 0] / .025) ** 2 - ((x[:, 1] - (nose[1] - .037)) / .0095) ** 2)): v_, f, A = slice_(v_, f, A, cut_(v_))
            put("hair", A[:, :3], f, lin("#1b1512"), 520, 70, wt=A[:, 3:])
        if k in ("glasses", "shades"):
            for s in (1, -1):
                ce = P[group("helper-l-eye" if s > 0 else "helper-r-eye")].mean(0) + [s * .002, -.003, .022]; n = 14; ring = lambda r, z: [[ce[0] + np.sin(a) * r * 1.12, ce[1] + np.cos(a) * r * .9, ce[2] + z - .006 * (np.sin(a) * s + 0) ** 2] for a in np.linspace(0, 2 * np.pi, n, endpoint=False)]
                put("dark", ring(.0225, 0) + ring(.0195, .001), [[i, (i + 1) % n, n + (i + 1) % n, n + i][::-1] for i in range(n)], lin("#1c1512"), 28, 0, bone="head")
                if k == "shades": put("dark", ring(.0205, .0005) + [[ce[0], ce[1], ce[2] + .003]], [[i, (i + 1) % n, n][::-1] for i in range(n)], lin("#0b0a0c"), 14, 14, bone="head")
                x1 = ear["l" if s > 0 else "r"]; put("dark", [[ce[0] + s * .024, ce[1] + .004, ce[2] - .003], [ce[0] + s * .024, ce[1] - .001, ce[2] - .003], [s * (abs(x1[:, 0]).max() - .010), ce[1] + .006, x1[:, 2].mean() + .01], [s * (abs(x1[:, 0]).max() - .010), ce[1] + .001, x1[:, 2].mean() + .01]], [[0, 1, 3, 2] if s > 0 else [2, 3, 1, 0]], lin("#1c1512"), 2, 0, bone="head")
            put("dark", [[-.010, EY + .002, nose[2] - .012], [.010, EY + .002, nose[2] - .012], [.010, EY - .001, nose[2] - .012], [-.010, EY - .001, nose[2] - .012]], [[3, 2, 1, 0]], lin("#1c1512"), 2, 0, bone="head")
        if k == "earrings":
            for s in "lr": x = ear[s]; ce = x[np.argmin(x[:, 1])] + [0, -.006, 0]; vs, fs = ball(ce, .0055, 6, 5); put("gold", vs, fs, lin("#e0a840"), 40, 0, bone="head")
        if k == "flower":
            ce = np.array([.076, EY + .055, HC[2] + .03])
            for a in range(5): vs, fs = ball(ce + .017 * np.array([.35, np.cos(a * 1.257), np.sin(a * 1.257)]), (.008, .015, .015), 6, 4); put("cloth", vs, fs, c, 30, 6, bone="head")
            vs, fs = ball(ce + [.012, 0, 0], .007, 6, 4); put("cloth", vs, fs, lin("#f0b83a"), 30, 0, bone="head")
        if k == "kerchief":  # rolled round the neck under the collar, knotted in front, its ends hanging
            n, rows = 30, 5; vs = []; tk = np.eye(len(BN))[BN.index("spine_03")] * .5 + np.eye(len(BN))[BN.index("neck_01")] * .5
            for j in range(rows + 1):
                for i in range(n): a = i / n * 2 * np.pi; f_ = .5 + .5 * np.cos(a); y = NECK[1] + .016 - .062 * f_ ** 1.4; near_ = P[:13380][(np.abs(P[:13380, 1] - y) < .010) & (arm[:13380] < .1) & (np.abs((np.arctan2(P[:13380, 0], P[:13380, 2] - NECK[2]) - a + np.pi) % (2 * np.pi) - np.pi) < .28)]; r_ = (np.hypot(near_[:, 0], near_[:, 2] - NECK[2]).max() if len(near_) else .068) + .004; q_ = j / rows * 2 * np.pi; th = .0115 * (1 + .22 * np.sin(a * 9 + q_ * 2)); vs.append([np.sin(a) * (r_ - .005 + th * (1 + np.cos(q_)) * .75), y + th * np.sin(q_) * 1.35, NECK[2] + np.cos(a) * (r_ - .005 + th * (1 + np.cos(q_)) * .75)])
            put("cloth", vs, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(rows) for i in range(n)], c, 260, 40, wt=np.tile(tk, (len(vs), 1))); kn = max(vs, key=lambda q: q[2]); vs, fs = ball([0, kn[1] - .002, kn[2] + .006], (.013, .012, .010), 8, 6); put("cloth", vs, fs, c * .9, 60, 12, bone="spine_03")
            for sd in (1, -1):
                vs = []
                for j in range(6): t_ = j / 5; w_ = .006 + .017 * np.sin(np.pi * min(1, t_ * .72 + .08)); x_ = sd * (.006 + .034 * t_); y_ = kn[1] - .008 - .072 * t_; h_ = tb.ray_cast((x_, y_, NECK[2] + .4), (0, 0, -1), .5)[0]; z_ = max((h_[2] if h_ is not None else kn[2]) + .022, kn[2] - .006 + .006 * t_); vs += [[x_ - w_, y_, z_], [x_, y_ - .003, z_ + .005], [x_ + w_, y_, z_]]
                put("cloth", vs, [q for j in range(5) for q in ([j * 3, (j + 1) * 3, (j + 1) * 3 + 1, j * 3 + 1], [j * 3 + 1, (j + 1) * 3 + 1, (j + 1) * 3 + 2, j * 3 + 2])], c, 20, 8, bone="spine_03")
        if k == "apron":
            y0, y1 = PEL + .13, max(KN + .02, (sk_hem or 0) + .02); rows, n = 12, 14; allv = np.concatenate([q["v"] for q in parts if q["kind"] == "cloth"]); vs = []
            for j in range(rows + 1):
                y = y0 + .20 * 0 + (y1 - y0) * j / rows
                row = []
                for i in range(n + 1): a = (i / n - .5) * 2.1; near_ = allv[(np.abs(allv[:, 1] - y) < .04) & (np.abs((np.arctan2(allv[:, 0], allv[:, 2] - J["pelvis"][2]) - a + np.pi) % (2 * np.pi) - np.pi) < .2)]; row.append(np.hypot(near_[:, 0], near_[:, 2] - J["pelvis"][2]).max() if len(near_) else .16)
                xy = np.array([[np.sin((i / n - .5) * 2.1) * r_, np.cos((i / n - .5) * 2.1) * r_] for i, r_ in enumerate(row)]); z_ = xy[:, 1].copy()
                for i in range(n + 1):  # (as a cloth stretched over it: no dips)
                    for l_ in range(i):
                        for r_ in range(i + 1, n + 1): t_ = (xy[i, 0] - xy[l_, 0]) / (xy[r_, 0] - xy[l_, 0] + 1e-9); z_[i] = max(z_[i], xy[l_, 1] * (1 - t_) + xy[r_, 1] * t_)
                if j: z_ = np.maximum(z_, prev_ * .985)
                prev_ = z_
                for i in range(n + 1): vs.append([xy[i, 0] * 1.02, y, J["pelvis"][2] + z_[i] + .012 + .004 * np.sin(i * 1.7) * j / rows])
            put("cloth", vs, [[j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1] for j in range(rows) for i in range(n)], c, 300, 80, legs=True); vs = []
            for j in range(9):
                y = PEL + .12 + (SH[1] - .09 - PEL - .12) * j / 8
                for i in range(9): x = (i / 8 - .5) * .26 * (1 - .25 * j / 8); near_ = allv[(np.abs(allv[:, 1] - y) < .03) & (np.abs(allv[:, 0] - x) < .03)]; z = near_[:, 2].max() if len(near_) else NECK[2] + .12; vs.append([x, y, z + .008])
            put("cloth", vs, [[j * 9 + i, j * 9 + i + 1, (j + 1) * 9 + i + 1, (j + 1) * 9 + i] for j in range(8) for i in range(8)], c, 128, 40)
        if k == "shawl":  # a rebozo over both shoulders, its ends hanging in front
            av, af, o = [], [], 0
            for q in parts:
                if q["kind"] in ("cloth", "skin", "embroidery"): av += [tuple(x) for x in q["v"]]; af += [[i + o for i in x] for x in q["f"]]; o += len(q["v"])
            tr = BVHTree.FromPolygons(av, af); n, m = 40, 12; vs = np.zeros((m + 1, n + 1, 3)); hit = np.zeros((m + 1, n + 1)); C0 = np.array([0, 0, NECK[2] - .015])
            for i in range(n + 1):
                a = .36 + (2 * np.pi - .72) * i / n; dr = np.array([np.sin(a), 0, np.cos(a)]); e = min(i, n - i) / n; end = 1 - smooth(.0, .16, e); L_ = .235 + .035 * np.cos(2 * a) * 0 + .24 * end + .03 * smooth(.3, .5, e); y0 = NECK[1] - .008 - .030 * end - .012 * np.cos(a); R = 0
                for j in range(m + 1):
                    t = j / m; y = y0 - L_ * t; h = tr.ray_cast(tuple(C0 + dr * .6 + [0, y, 0]), tuple(-dr), .6)[0]; r = np.hypot(h[0], h[2] - C0[2]) if h is not None else 0; hit[j, i] = r; R = max(r + .010, R - .004 if j else 0); fold = .010 * smooth(.1, .8, t) * np.sin(a * 11 + 2.2 * np.sin(a * 3)); vs[j, i] = C0 + dr * (R + fold + .004) + [0, y, 0]
            hit = np.maximum(hit, np.maximum(np.roll(hit, 1, 1), np.roll(hit, -1, 1)))
            for _ in range(3):
                w = vs.copy(); w[1:-1] = (vs[:-2] + vs[2:] + 2 * vs[1:-1]) / 4; vs = w; q_ = vs[..., [0, 2]] - [0, C0[2]]; r_ = np.linalg.norm(q_, axis=-1); vs[..., [0, 2]] = [0, C0[2]] + q_ * (np.maximum(r_, hit + .013) / np.maximum(r_, 1e-6))[..., None]
            f = [[j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1] for j in range(m) for i in range(n)]; st_ = lambda q: (q[0] % (n + 1)) % 5 == 2; put("cloth", vs.reshape(-1, 3), [q for q in f if not st_(q)], c, 620, 130); parts[-1]["drape"] = True; put("cloth", vs.reshape(-1, 3), [q for q in f if st_(q)], c * .45 + .35 * np.array([1, .75, .5]), 160, 0); parts[-1]["drape"] = True
    if st == "braid":
        sgn = -1; k0 = HC + np.array([.022 * sgn, -.050, -.082]); av, af = [], []; o = 0
        for q in parts:
            if q["kind"] in ("cloth", "skin", "embroidery"): av += [tuple(x) for x in q["v"]]; af += [[i + o for i in x] for x in q["f"]]; o += len(q["v"])
        tr = BVHTree.FromPolygons(av, af); R0 = .023; path = [k0, k0 + [.045 * sgn, -.055, .010], [.088 * sgn, SH[1] + .075, NECK[2] - .022]]
        for i, y in enumerate(np.linspace(SH[1] + .020, SH[1] - .30, 9)): x = sgn * (.098 - .012 * i / 8); h = tr.ray_cast((x, y, NECK[2] + .5), (0, 0, -1), .8)[0]; path.append([x, y, max((h[2] if h is not None else NECK[2]) + R0 * (1 - .4 * i / 8) * .8, NECK[2] - .005)])
        p_ = np.array(path); t_ = np.linspace(0, len(p_) - 1, 22); i_ = np.minimum(t_.astype(int), len(p_) - 2); p_ = p_[i_] * (1 - (t_ - i_))[:, None] + p_[i_ + 1] * (t_ - i_)[:, None]
        for _ in range(4):
            p_[1:-1] = (p_[:-2] + p_[2:] + 2 * p_[1:-1]) / 4
            for i in range(1, len(p_)): h = tr.find_nearest(tuple(p_[i])); loc, nn = np.array(h[0]), np.array(h[1]); o_ = (p_[i] - loc) @ nn; r_ = R0 * (1 - .42 * i / len(p_)) * .82; p_[i] = loc + nn * r_ if o_ < r_ and np.linalg.norm(p_[i] - loc) < .09 else p_[i]
        rope(p_, lambda t: R0 * (1 - .42 * t), twist=1); vs, fs = ball(p_[-1], [.012, .020, .012], 8, 6); put("cloth", vs, fs, lin("#e4007c") if who == "rosa" else lin("#f2b632"), 60, 12)
    # eyebrows
    for sd in (1, -1):
        w_ = .0052 if man else .0034; n = 7; xs = np.linspace(.012, .052, n); mid = EY + .0205 + (.006 if not man else .004) * np.sin(np.clip((xs - .008) / .045, 0, 1) * 2.4); vs = [front(sd * x, y + k * w_ * (1 - .55 * i / (n - 1)), .0022) for k in (1, -1) for i, (x, y) in enumerate(zip(xs, mid))]; put("hair", vs, [[i, n + i, n + i + 1, i + 1] if sd > 0 else [i + 1, n + i + 1, n + i, i] for i in range(n - 1)], hc * .8 if st != "x" and lin(S["hair"][1]).mean() < .3 else lin("#8a8078"), 40, 0, bone="head")
    # ---- bones for what has none yet: the nearest points of the body
    from scipy.spatial import cKDTree
    base = P[:13380]; T = cKDTree(base); TT = [cKDTree(base[arm[:13380] > .5]), cKDTree(base[arm[:13380] <= .5])]; TI = [np.where(arm[:13380] > .5)[0], np.where(arm[:13380] <= .5)[0]]
    for q in parts:
        if q["bone"]: w = np.zeros((len(q["v"]), len(BN))); w[:, BN.index(q["bone"])] = 1
        elif q["w"] is not None: w = q["w"]
        else:
            near_w = lambda j: (lambda d, i: (WB[:13380][TI[j]][i] * (1 / (d ** 2 + 2e-4))[..., None]).sum(1) / (1 / (d ** 2 + 2e-4)).sum(1, keepdims=True))(*TT[j].query(q["v"], 8)); am = [i for i, b in enumerate(BN) if b.split("_")[0] in ARM]
            if q["kind"] == "hair":  # (long hair hangs from the head and lies on the chest)
                t = smooth(SH[1] + .07, SH[1] - .10, q["v"][:, 1]); w = np.zeros((len(q["v"]), len(BN))); w[:, BN.index("head")] = 1 - t; w[:, BN.index("spine_03")] = t
            elif q["arms"] is not None: t = smooth(.25, .75, q["arms"])[:, None]; w = near_w(0) * t + near_w(1) * (1 - t)  # (the sides of a shirt stay with the body when the arm goes up)
            elif q["drape"]:
                w = near_w(1); d0, i0 = TT[0].query(q["v"], 1); d1, i1 = TT[1].query(q["v"], 1); t = smooth(.0, .06, d1 - d0) * .6; up_ = np.where(q["v"][:, 0] > 0, BN.index("upperarm_l"), BN.index("upperarm_r")); w = w * (1 - t[:, None]); w[np.arange(len(w)), up_] += t
            else: w = near_w(1)
            if q["legs"]:
                y, side = q["v"][:, 1], smooth(-.11, .11, q["v"][:, 0]); k = smooth(PEL + .02, PEL - .16, y) * .92; c_ = smooth(KN + .07, KN - .03, y) * .75; w[:] = 0; w[:, 0] = 1 - k
                for sd, m in (("l", side), ("r", 1 - side)): w[:, BN.index(f"thigh_{sd}")] = k * m * (1 - c_); w[:, BN.index(f"calf_{sd}")] = k * m * c_
        w = w / np.maximum(w.sum(1, keepdims=True), 1e-9); q["w"] = w
    # ---- how much light reaches each point (creases, under the chin, inside the hem)
    allv = np.concatenate([q["v"] for q in parts]); off = np.cumsum([0] + [len(q["v"]) for q in parts]); allf = [tuple(int(x) + int(o) for x in t) for q, o in zip(parts, off) for t in q["f"]]; tree = BVHTree.FromPolygons([tuple(x) for x in allv], allf); K = 26; ii = np.arange(K) + .5; ph = ii * 2.39996; rr = np.sqrt(ii / K); HE = np.stack([rr * np.cos(ph), rr * np.sin(ph), np.sqrt(1 - ii / K)], 1)
    res = {}
    for lod in ("near", "mid", "far"):
        pos, nor, uvs, colr, kind, wi, idx, sl = [], [], [], [], [], [], [], []; nv = 0
        for q in parts:
            if not q[lod] or not q["f"]: continue
            me = bpy.data.meshes.new("p"); me.from_pydata([tuple(x) for x in zup(q["v"])], [], q["f"]); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); o = bpy.data.objects.new("p", me); sc.collection.objects.link(o)
            if q["uv"] is not None: me.uv_layers.new(name="u").data.foreach_set("uv", q["uv"].ravel())
            at = me.color_attributes.new("c", "FLOAT_COLOR", "POINT"); at.data.foreach_set("color", np.concatenate([q["c"], np.ones((len(q["v"]), 1))], 1).astype(np.float32).ravel()); dec(o, q[lod]); d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d); m2 = e.to_mesh(); m2.calc_loop_triangles(); n = len(m2.vertices); v = np.empty(n * 3); m2.vertices.foreach_get("co", v); v = yup(v.reshape(-1, 3)); nn = np.empty(n * 3); m2.vertices.foreach_get("normal", nn); nn = yup(nn.reshape(-1, 3)); c = np.empty(n * 4, np.float32); m2.color_attributes["c"].data.foreach_get("color", c); c = c.reshape(-1, 4)[:, :3]; tri = np.empty(len(m2.loop_triangles) * 3, int); m2.loop_triangles.foreach_get("loops", tri); li = np.empty(len(m2.loops), int); m2.loops.foreach_get("vertex_index", li)
            if q["uv"] is not None: lu = np.empty(len(m2.loops) * 2); m2.uv_layers[0].data.foreach_get("uv", lu); lu = np.round(lu.reshape(-1, 2) * 4095).astype(int)
            else: lu = np.zeros((len(m2.loops), 2), int)
            e.to_mesh_clear(); bpy.data.objects.remove(o); key = {}; ids = []
            for l in tri: k = (li[l], *lu[l]); ids.append(key.setdefault(k, len(key)))
            ks = np.array(list(key)); vi = ks[:, 0]; pos.append(v[vi]); nor.append(nn[vi]); uvs.append(ks[:, 1:] / 4095); colr.append(c[vi]); kind += [q["kind"]] * len(vi); sl += [q["slot"]] * len(vi); _, ni = cKDTree(q["v"]).query(v[vi], 1); wi.append(q["w"][ni]); idx += [i + nv for i in ids]; nv += len(vi)
        pos, nor, uvs, colr, wi = map(np.concatenate, (pos, nor, uvs, colr, wi)); ao = np.zeros(len(pos)); a = np.where(np.abs(nor[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); x = np.cross(a, nor); x /= np.linalg.norm(x, axis=1, keepdims=True) + 1e-9; y = np.cross(nor, x)
        for i in range(len(pos)):
            D = HE @ np.stack([x[i], y[i], nor[i]]); s = 0.
            for d in D: h = tree.ray_cast(tuple(pos[i] + nor[i] * .006), tuple(d), .5)[3]; s += 1. if h is None else min(1., (h / .5) ** .7) * .7
            ao[i] = s / K
        res[lod] = dict(pos=pos, nor=nor, uv=uvs, col=colr, kind=np.array(kind), w=wi, idx=np.array(idx), slot=np.array(sl), ao=np.clip(np.maximum(ao * 1.08, np.where(np.isin(np.array(kind), ["cloth", "embroidery"]), .34, .1)), 0, 1)); print(who, lod, len(pos), len(idx) // 3, flush=True)
    np.savez_compressed(f"{OUT}/{who}.npz", J=np.array([J[b] for b in BN]), man=man, bases=np.array(BASES), hands=np.array([P[:13380][WB[:13380, [i for i, b in enumerate(BN) if b.split("_")[0] in ("hand", *FINGERS) and b.endswith("_" + s)]].sum(1) > .9].mean(0) for s in "lr"]), tips=np.array([[(lambda q: q[np.argsort(-((q - J[f"{f}_02_{s}"]) ** 2).sum(1))[:6]].mean(0))(P[:13380][WB[:13380, BN.index(f"{f}_02_{s}")] > .9]) for f in FINGERS] for s in "lr"]), eye=EY, head=HC, tall=P[:13380, 1].max(), **{f"{l}_{k}": v for l, r in res.items() for k, v in r.items()})
    if SHOW:
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        r = res[os.environ.get("LOD", "near")]; me = bpy.data.meshes.new("s"); me.from_pydata([tuple(x) for x in zup(r["pos"])], [], r["idx"].reshape(-1, 3).tolist()); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.normals_split_custom_set_from_vertices([tuple(x) for x in zup(r["nor"])]); at = me.color_attributes.new("c", "FLOAT_COLOR", "POINT"); at.data.foreach_set("color", np.concatenate([r["col"] * r["ao"][:, None] ** .8, np.ones((len(r["pos"]), 1))], 1).astype(np.float32).ravel()); o = bpy.data.objects.new("s", me); sc.collection.objects.link(o); mt = bpy.data.materials.new("m"); mt.use_nodes = True; b = mt.node_tree.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = .75; vc = mt.node_tree.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "c"; mt.node_tree.links.new(vc.outputs[0], b.inputs["Base Color"]); me.materials.append(mt)
        sc.render.engine = "CYCLES"; sc.cycles.samples = 10; sc.cycles.use_denoising = True; w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.62, .72, .85, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .8; l = bpy.data.lights.new("s", "SUN"); l.energy = 3; l.angle = .03; lo = bpy.data.objects.new("s", l); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(50), math.radians(12), math.radians(-38)); c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); sc.collection.objects.link(co); sc.camera = co; sc.view_settings.view_transform = "AgX"; from mathutils import Vector
        for n, loc, at_, lens in (("body", (1.0, -4.0, 1.25), (0, 0, .86), 78), ("face", (.45, -1.35, EY + .06), (0, -.02, EY - .06), 80)): co.location = loc; co.rotation_euler = (Vector(at_) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); c.lens = lens; sc.render.resolution_x, sc.render.resolution_y = (300, 520) if n == "body" else (300, 300); sc.render.filepath = f"{SHOW}/{who}_{n}.png"; bpy.ops.render.render(write_still=True)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for w in sys.argv[2:] or list(CAST): t = time.time(); make(w, CAST[w]); print(w, round(time.time() - t), "s", flush=True)
