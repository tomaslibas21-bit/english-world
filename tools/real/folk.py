"""The townspeople of the realistic look: guests in rooms, passers-by, stall keepers, the trio. Each has a body, a face, hair and clothes of
their own (folk_people.py), draped for standing and for sitting, in three finenesses: `fine` (computers, near), `mid` (phones, near), `far`.
    python3 folk.py WORK_DIR OUT_DIR [id[:up|sit] ...]      writes OUT/<id>-up.npz and OUT/<id>-sit.npz for pack_folk.py (about a minute each)
WORK_DIR: where cast.py (`python3 cast.py X WORK_DIR shared`) left template.npz: how the skin's picture lies over the body."""
import sys, os, time, zlib, json, subprocess
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from folk_hair import *
from folk_people import FOLK
KINDS = ["skin", "eye", "hair", "cloth", "trim", "straw", "smooth", "dark", "gold", "lash", "fur"]
lin = lambda h: np.array([(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))])
LODS = ("fine", "mid", "far")
CALM = {"mouth-corner-puller": .13, "eyebrows-left-inner-up": .22, "eyebrows-right-inner-up": .22, "eye-left-slit": .05, "eye-right-slit": .05}  # (a friendly face when nothing happens: brows not drawn together, lids at ease)
HINT = {"mouth-corner-puller": .10}  # (faces after portraits have been told to look at nothing: a hint of a smile)
# how dull a face is at each place: MediaPipe's number, how far that reaches (mm), roughness (measured for the people one talks to, head_skin.py)
ROUGH = [(151, 16, .42), (108, 14, .44), (337, 14, .44), (68, 14, .49), (298, 14, .49), (127, 16, .53), (356, 16, .53), (117, 11, .45), (346, 11, .45), (205, 13, .49), (425, 13, .49), (207, 14, .55), (427, 14, .55), (6, 6, .40), (197, 6, .37), (195, 6, .36), (4, 8, .32), (48, 6, .40), (278, 6, .40), (9, 7, .43), (159, 6, .46), (386, 6, .46), (145, 6, .48), (374, 6, .48), (230, 8, .52), (450, 8, .52), (164, 7, .47), (199, 9, .43), (172, 16, .55), (397, 16, .55), (37, 5, .42), (267, 5, .42), (17, 6, .36), (152, 14, .54)]
def dull(F, u): A = face_shape.at(F.up); q = [np.exp(-(((F.up[u] - A[i]) * 1000 / r) ** 2).sum(1)) for i, r, _ in ROUGH]; return (.51 * .35 + sum(w * v for w, (_, _, v) in zip(q, ROUGH))) / (.35 + sum(q))
TONES = (lambda p: json.load(open(p)) if os.path.exists(p) else {})(__file__.rsplit("/", 1)[0] + "/folk_heads/tones.json")
def wears(name, S):
    """The head after a portrait that somebody wears, if there is one (folk_heads.py)."""
    p = f"{__file__.rsplit('/', 1)[0]}/folk_heads/{name}.npz"; return np.load(p) if S.get("head") and os.path.exists(p) else None
class Sheet:
    """Where each corner of the body's faces lies on the skin's picture (one half's picture serves both sides)."""
    def __init__(s, path): Z = np.load(path); s.uv = Z["UV"]; s.at = {tuple(sorted(set(f))): dict(zip(f, t)) for f, t in zip(Z["F"].tolist(), Z["FT"].tolist())}; s.plain = np.array([.62, .12])
    def of(s, f):
        d = s.at.get(tuple(sorted(set(f))))
        if d is None: m = [int(face_shape.MIRROR[i]) for i in f]; d = s.at.get(tuple(sorted(set(m)))); f = m
        return [s.uv[d[i]] if d is not None else s.plain for i in f]
class Person:
    def __init__(s, name, how, sheet):
        fresh(); s.S = S = FOLK[name]; s.name, s.how = name, how; S = dict(S); b = S["bottom"][0] if S["bottom"] else "skirt"
        if S["sex"] == "female": S.setdefault("apart", -7 if b == "skirt" else 1)
        s.F = F = Figure(S); s.D = D = Tailor(F, how); s.k, s.man = F.k, F.man; s.parts = []; s.sheet = sheet; s.P = F.pose(how); s.base = [lin(S["skin"]), lin(S["hair"]["colour"]), lin(S["top"][1]), lin(S["bottom"][1]) if S["bottom"] else lin(S["top"][1]), np.ones(3) * .5]
        s.T_head = (lambda x: x) if how == "up" else (lambda x: (np.asarray(x) - F.J["head"]) @ F.G["head"].T + F.at["head"]); s.dress(); s.worn = wears(name, S); s.base[0] = np.array(TONES[name]) if s.worn else s.base[0]; F.wears(s.worn) if s.worn else None; F.rest({**(CALM if not s.worn else dict(HINT)), **S.get("calm", {})}); s.P = F.pose(how); s.feet(); s.hair_, scalp, s.ties, s.hd = grow(D, dict(S["hair"], hat=any(e[0] in ("hat", "cap") for e in S["extra"] if isinstance(e, tuple)))); s.scalp = scalp; s.skin(); s.eyes(); s.hair(); s.extras()
    def put(s, kind, v, f, n, uv=None, col=None, slot=4, bone=None, w=None, fuv=None, ao=1., cloth=None, normal=None, only=None):
        """One piece: points, faces, how many triangles in each fineness, its place on a picture (for each point, or `fuv` for each face's corners),
        a colour (its own, or a shade where `slot` names one of the person's colours), and what it moves with."""
        if fuv is not None:  # (a corner twice in one face would have Blender's thinning run for ever)
            f = [[int(i) for i in q] for q in f]; k = [[i for i, a in enumerate(q) if a not in q[:i]] for q in f]; fuv = [np.asarray(u)[i] for u, i in zip(fuv, k)]; f = [[q[j] for j in i] for q, i in zip(f, k)]
        c = np.ones((len(v), 3)) if col is None else np.broadcast_to(np.asarray(col, float), (len(v), 3)).copy(); s.parts.append(dict(kind=kind, v=np.asarray(v, float), f=[list(dict.fromkeys(int(i) for i in q)) for q in f] if fuv is None else [list(q) for q in f], n=n, uv=uv, fuv=fuv, c=c, slot=slot, bone=bone, w=w, ao=ao, cloth=cloth, normal=normal, only=only)); return s.parts[-1]
    # ---------------------------------------------------------------- what they wear
    def dress(s):
        D, S, man, k = s.D, s.S, s.man, s.k; top, bot = S["top"], S["bottom"]; o = dict(top[2]) if len(top) > 2 else {}; kind = top[0]; b = dict(bot[2]) if bot and len(bot) > 2 else {}; skirted = bot is None or bot[0] == "skirt"; s.slot = dict(top=2, bottom=3 if bot else 2)
        if not skirted: trousers(D, low=(D.KNEE + .045 * k) if bot[0] == "shorts" else b.pop("low", .085) * k, wide=b.pop("wide", 1.45 if bot[0] == "shorts" else 1.0), **b)
        tuck = s.tuck = skirted; over = () if tuck else ("bottom",); hem = .066 if tuck else -.085 if man else -.060
        if kind == "tee": shirt(D, **{**dict(sleeve=.57, hem=hem, neck=.072 if man else .076, drop=.082 if man else .092, nape=.022, ease=1.0, tuck=tuck, over=over), **o}); band(D, .017)
        elif kind == "tank": shirt(D, **{**dict(sleeve=None, strap=.113, hem=hem, neck=.080, drop=.125, nape=.052, ease=.45, tuck=tuck, over=over), **o}); band(D, .007)
        elif kind == "shirt":
            shirt(D, **{**dict(sleeve=.66, hem=hem + (-.01 if man else 0), drop=.052, ease=1.15, tuck=tuck, over=over), **o}); collar(D, wide=.054 if man else .050); y0 = D.VEE - (D.NECK[1] - D.F.J["neck_01"][1]); t_ = D.made["top"]["up"]; y1 = t_[(np.abs(t_[:, 0]) < .03) & (t_[:, 2] > D.NECK[2])][:, 1].min() + .008; way = [in_front(D, .003, y) for y in np.linspace(y0 - .002, y1, 7)]; strip(D, way, .028 * k, name="placket"); button(D, [in_front(D, .003, y) for y in np.arange(y0 - .012 * k, y1 + .03, -.088 * k)]); nk = D.F.J["neck_01"][1]
            if man: c = in_front(D, .078 * k, nk - .185 * k); strip(D, [in_front(D, .078 * k, nk - (.150 + .100 * t) * k) for t in np.linspace(0, 1, 5)], .092 * k, thick=.0012, n=6, name="pocket")
        elif kind == "blouse": shirt(D, **{**dict(sleeve=.72, hem=hem, neck=.090, drop=.088, nape=.036, ease=1.1, puff=.55, tuck=tuck, over=over), **o}); band(D, .010)
        elif kind == "huipil": skirt(D, hem=b.get("hem", .46), flare=b.get("flare", 1.0), high=.10, over=()); shirt(D, **{**dict(sleeve=.78, hem=-.02, neck=.086, drop=.078, nape=.030, square=1, ease=1.5, tuck=False, over=("bottom",)), **o}); band(D, .011)  # (it hangs over the skirt)
        elif kind == "dress": h = o.pop("hem", .5); fl_ = o.pop("flare", 1.0); shirt(D, **{**dict(sleeve=None, strap=.101, hem=hem, neck=.088, drop=.130, nape=.060, ease=.40, tuck=True, over=()), **o}); band(D, .008); skirt(D, hem=h, flare=fl_, high=.095); belt(D, wide=.030)
        if bot and skirted and kind != "huipil": skirt(D, hem=b.get("hem", .46), flare=b.get("flare", 1.0), high=.10, over=("top",) if tuck else ()); belt(D, wide=.032)
        for e in S["extra"]:
            if isinstance(e, tuple) and e[0] == "apron": s.apron(lin(e[1]))
            if isinstance(e, tuple) and e[0] == "shawl": s.shawl(lin(e[1]))
        shade = dict(collar=1.04, placket=1.02, pocket=1.0, neck=.94, belt=.92); slots = dict(collar=2, placket=2, pocket=2, neck=2, belt=3 if bot else 2); N3 = dict(top=(3600, 1150, 430), bottom=(2700, 850, 330), collar=(10 ** 6, 400, 44), neck=(640, 200, 0), placket=(72, 44, 0), pocket=(60, 24, 0), button=(10 ** 6, 0, 0), belt=(220, 80, 20), apron=(700, 240, 90), bib=(10 ** 6, 150, 40), strings=(90, 30, 0), shawl=(1500, 520, 190)); trim_ = kind == "huipil"
        if s.how == "sit" and not skirted and bot[0] != "shorts": s.shins()
        D.under()
        for nm in D.order:
            g = D.made[nm]
            if nm == "bottom" and s.how == "sit": s.lap(g, 44 if skirted else 12)
            if nm == "bottom": g["v"] = D.pressed(nm, g["v"], g["f"], g["L"]); deep = s.beneath(g) if (not tuck or kind == "huipil") and "top" in D.made else None
            if nm == "bottom" and deep is not None and deep.any(): g = dict(g, f=np.asarray(g["f"])[~deep], ft=np.asarray(g["ft"])[~deep])
            if (nm == "top" and trim_) or nm == "shawl": T_ = tree(*(D.made["bottom" if nm == "top" else "top"][q] for q in "vf")); g = dict(g, v=clear(calm(clear(g["v"], T_, .0060), g["f"], 1, .35), T_, .0052)); D.made[nm] = g  # (a blouse over the skirt, a shawl over the blouse: nothing of what is under them comes through)
            if nm in s.slot: g = shut(g); V, Fq, own = s.hems(g); s.put("cloth", V, Fq, N3[nm], uv=None, fuv=own, slot=s.slot[nm], cloth=dict(L=np.r_[g["L"], g["L"][s._hem_of]] if len(s._hem_of) else g["L"]), col=np.full((len(V), 3), 1.)).update(rim=s._rim, row=s._row, name=nm, own=len(g["v"]))
            elif nm == "button": s.put("smooth", g["v"], g["f"], N3[nm], col=lin("#efe6d6") if s.base[2].mean() < .5 else lin("#7a5a3e"), only=("fine",))
            else: s.put("trim" if trim_ and nm in ("neck",) else "cloth", g["v"], g["f"], N3.get(nm, (200, 70, 20)), uv=g["uv"], slot=slots.get(nm, 4), col=g.get("col", shade.get(nm, 1.) if nm in slots else .5), cloth=dict(L=np.zeros((len(g["v"]), 3)), on=g.get("on")))["name"] = nm
        if trim_: s.embroider()
    def lap(s, g, n):
        """Sitting, the cloth between belly and thighs lies in folds that go through each other: it is drawn flat there."""
        F, D, k = s.F, s.D, s.k; h = (F.at["thigh_l"] + F.at["thigh_r"]) / 2; v, f = g["v"].copy(), g["f"]; E, _ = edges_of(f); X, Yy = np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]]; line = np.array([[x, h[1] + y * k, h[2] + z * k] for x in np.linspace(-.17 * k, .17 * k, 18) for y, z in ((.075, .085), (.080, .125), (.082, .165))]); d = cKDTree(line).query(v)[0]; w = smooth(.125 * k, .055 * k, d)[:, None] * .66; w[np.concatenate(rings(f))] = 0; on = np.where(d < .14 * k)[0]; T = [(tree(F.pose("sit")[:N], D.col), .0040)] + ([(tree(D.made["top"]["v"], D.made["top"]["f"]), .0034)] if s.tuck and "top" in D.made else [])
        for i in range(n):
            v = v + (near_mean(v, X, Yy, len(v)) - v) * w
            if i % 9 == 8 or i == n - 1:
                for t, gap in T: v[on] = clear(v[on], t, gap)
        g["v"] = v
    def beneath(s, g):
        """Where a shirt hangs over trousers, they lie flat under its edge and never come through it; what is far under it isn't drawn at all."""
        D = s.D; t = D.made["top"]; T = tree(t["v"], t["f"]); every = np.concatenate([t["v"][r] for r in rings(t["f"])]); R = cKDTree(every); f = np.asarray(g["f"]); v = g["v"].copy(); d = R.query(v)[0]; E, _ = edges_of(f); X, Yy = np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]]; rim = np.zeros(len(v), bool); rim[np.concatenate(rings(f))] = True; w = smooth(.060, .020, d)[:, None] * .6; w[rim] = 0
        for i in range(12): v = v + (near_mean(v, X, Yy, len(v)) - v) * w
        v = clear(v, tree(s.F.pose(s.how)[:N], D.col), .0016); inner = np.zeros(len(v))
        for i in np.where(d < .30)[0]:
            h, n, _, q = T.find_nearest(tuple(v[i]), .05)
            if h is None: continue
            h, n = np.array(h), np.array(n); a = (v[i] - h) @ n; off = np.linalg.norm(v[i] - h - n * a)
            if off > .0025 or a > .012: continue
            inner[i] = d[i]
            if a > -.0034: v[i] -= n * (a + .0034)
        g["v"] = v; return (inner[f].min(1) > .040)
    def shins(s):
        """Sitting, the seat takes cloth and the back of a trouser leg would be pulled up to the calf: below the knee a leg hangs as it does standing, a little shorter."""
        F, D, k = s.F, s.D, s.k; g = D.made["bottom"]; v, up = g["v"].copy(), g["up"]
        for kk, e in ((1, "l"), (-1, "r")): m = up[:, 0] * kk > 0; G = F.G[f"calf_{e}"]; x = (up[m] - F.J[f"calf_{e}"]) @ G.T + F.at[f"calf_{e}"] + G @ np.array([0, .016 * k, 0]); t = smooth(D.KNEE - .012 * k, D.KNEE - .125 * k, up[m][:, 1])[:, None]; v[m] = v[m] * (1 - t) + x * t
        g["v"] = v
    def hems(s, g, deep=.009, thick=.0014):
        """The cloth's own thickness at its open edges, turned in; its place on the pattern for each corner of each face."""
        v, f = g["v"].copy(), np.asarray(g["f"]); n = cloth_frames(v, f)[:, :, 2]; V, Fq, fu, of = [v], [f], [g["uv"][np.asarray(g["ft"])]], []; b = len(v); uv0 = np.zeros((len(v), 2)); uv0[g["own"]] = g["uv"]
        top_ = max(rings(f), key=lambda r: g["up"][r][:, 1].mean()) if "top" in s.D.made and g["up"] is s.D.made["top"]["up"] and "neck" in s.D.made else None
        for r in rings(f):
            p = v[r].copy()
            for _ in range(5): p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4
            v[r] = p; m = len(r)
            if top_ is not None and set(r.tolist()) == set(top_.tolist()): continue  # (a band covers it)
            t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; o = np.cross(t, n[r]); d = min(deep, .3 * np.linalg.norm(np.ptp(p, axis=0))); V += [p - n[r] * thick * .9, p - n[r] * thick * 2.1 - o * d]; idx = [r, b + np.arange(m), b + m + np.arange(m)]; u = [uv0[r]] * 3; b += 2 * m; of += [r] * 2
            for i in range(2): a, c = idx[i], idx[i + 1]; Fq.append(np.stack([np.roll(a, -1), a, c, np.roll(c, -1)], 1)); fu.append(np.stack([np.roll(u[i], -1, 0), u[i], u[i + 1], np.roll(u[i + 1], -1, 0)], 1))
        s._hem_of = np.concatenate(of) if of else np.zeros(0, int); s._rim = np.zeros(b, bool); s._rim[len(v):] = True; [s._rim.__setitem__(r, True) for r in rings(f)]; s._row = np.where(np.arange(b) >= len(v), .5, 0.); [s._row.__setitem__(r, 1.) for r in rings(f)]; return np.concatenate(V), np.concatenate(Fq), np.concatenate(fu)
    def embroider(s):
        """A stitched panel over the chest of a huipil."""
        D, k = s.D, s.k; nk = D.F.J["neck_01"][1]; y0 = nk - .100 * k
        for x0, x1, a, b, nm in ((-.090, .090, .102, .172, "panel"), (-.118, -.092, .040, .172, "sideA"), (.092, .118, .040, .172, "sideB")): S_ = Sheets().add(lambda u, w: in_front(D, (x0 + (x1 - x0) * u) * k, nk - (a + (b - a) * w) * k) + [0, 0, .0016], 14 if nm == "panel" else 4, 7).done(); g = lay(D, nm, S_, ["top"]); s.put("trim", g["v"], g["f"], (190 if nm == "panel" else 60, 40 if nm == "panel" else 16, 0), uv=g["uv"], slot=4, col=lin("#c2306a"), cloth=dict(L=np.zeros((len(g["v"]), 3)), on=["top"]))
    def apron(s, c):
        """Round the waist and up over the chest: laid over what is worn, its lower part hanging free (or lying on the lap)."""
        D, k = s.D, s.k; T0 = tree(*standing(D, list(D.order))); PEL = D.F.J["pelvis"][1]; over = list(D.order); y0, y1 = PEL + .105 * k, D.KNEE + .06 * k; nu, nv = 40, 26; R = np.zeros((nv + 1, nu + 1)); an = np.linspace(-1.75, 1.75, nu + 1); cz = D.F.J["pelvis"][2]; v0 = standing(D, over)[0]; r_ = np.hypot(v0[:, 0], v0[:, 2] - cz); a_ = np.arctan2(v0[:, 0], v0[:, 2] - cz); arm = np.r_[D.ARM[:N], np.zeros(len(v0) - N)] > .3
        for j in range(nv + 1): y = y0 + (y1 - y0) * j / nv; m = (np.abs(v0[:, 1] - y) < .02) & ~arm; R[j] = [(lambda q: r_[m][q].max() if q.any() else .12)(np.abs(a_[m] - a) < .20) for a in an]
        R = np.maximum.accumulate(R, 0); R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4; R[:, 0], R[:, -1] = R[:, 1], R[:, -2]; v = np.array([[np.sin(a) * (R[j, i] + .010), y0 + (y1 - y0) * j / nv, cz + np.cos(a) * (R[j, i] + .010)] for j in range(nv + 1) for i, a in enumerate(an)]); g_ = lambda j, i: j * (nu + 1) + i; f = np.array([[g_(j, i), g_(j + 1, i), g_(j + 1, i + 1), g_(j, i + 1)] for j in range(nv) for i in range(nu)]); w = np.repeat(np.linspace(0, 1, nv + 1), nu + 1); L = np.zeros((len(v), 3)); L[:, 2] = .5; pin = smooth(.05, .015, w); ov = [n for n in over if n in ("top", "bottom")]; r, st = D.drape("apron", v, f, pin, bend=.9, stiff=24, mass=.3, over=ov, rest=14); r = hung = v + (r - v) * .40  # (starched: it falls nearly straight)
        if s.how == "sit": r = D.settle("apron", v, r, f, L, pin, bend=.9, stiff=24, mass=.3, over=ov)
        D.put("apron", dict(v=calm(r, f, 1), f=f, L=L, up=hung, steps=st, uv=np.c_[np.tile(an * .16, nv + 1), -w * (y0 - y1)], col=c)); nk = D.F.J["neck_01"][1]; w0, w1 = .098 * k, .150 * k; yt = nk - .175 * k; half = lambda y: np.abs(v0[(np.abs(v0[:, 1] - y) < .035) & ~arm][:, 0]).max() - .030  # (no wider than they are there)
        S_ = Sheets().add(lambda u, t: (lambda y, h: in_front(D, (u - .5) * 2 * min(h, half(y)), y, ov) + [0, 0, .0045])(yt + (y0 - .012 - yt) * t, w0 + (w1 - w0) * smooth(0, .8, t)), 14, 12, 2).done(); lay(D, "bib", S_, ov, col=c)
        T = [ov]; strip(D, [(-w0 * .93, yt + .004, .2), (-.082 * k, yt + .07 * k, .16), (-.066 * k, nk - .030 * k, .06), (-.045 * k, nk + .004 * k, -.05 * k), (0, nk + .008 * k, -.10), (.045 * k, nk + .004 * k, -.05 * k), (.066 * k, nk - .030 * k, .06), (.082 * k, yt + .07 * k, .16), (w0 * .93, yt + .004, .2)], .020 * k, n=30, name="strings", over=tuple(ov), col=c * .92)
    def shawl(s, c):
        """A rebozo round the shoulders, its ends hanging in front."""
        D, k = s.D, s.k; NK = D.F.J["neck_01"]; v, f = standing(D, list(D.order)); T = tree(v, f); n, m = 56, 22; an = np.linspace(.32, 2 * np.pi - .32, n + 1); g = np.zeros((m + 1, n + 1, 3)); C0 = np.array([0, 0, NK[2] - .012]); R = np.zeros((m + 1, n + 1))
        for i, a in enumerate(an):
            dr = np.array([np.sin(a), 0, np.cos(a)]); e = min(i, n - i) / n; end = 1 - smooth(0, .17, e); L_ = (.250 + .22 * end + .03 * smooth(.3, .5, e)) * k; y0 = NK[1] - (.012 + .042 * end + .012 * np.cos(a)) * k
            for j in range(m + 1): y = y0 - L_ * j / m; h = T.ray_cast(Vector(C0 + dr * .7 + [0, y, 0]), Vector(-dr), .7)[0]; r = np.hypot(h[0], h[2] - C0[2]) if h is not None else 0; R[j, i] = r; g[j, i] = [0, y, 0]
        R = np.maximum(R, np.maximum(np.roll(R, 1, 1), np.roll(R, -1, 1))); R = np.maximum(R, np.maximum.accumulate(R, 0) - np.arange(m + 1)[:, None] * .010)
        for _ in range(2): R[:, 1:-1] = np.maximum(R[:, 1:-1], (R[:, :-2] + R[:, 2:]) / 2)
        rs = np.random.RandomState(3); fold = .0075 * smooth(.05, .5, np.linspace(0, 1, m + 1))[:, None] * np.sin(an * 12 + 2.4 * np.sin(an * 3))[None]; g[..., 0] = np.sin(an) * (R + .012 + fold); g[..., 2] = C0[2] + np.cos(an) * (R + .012 + fold); vv = g.reshape(-1, 3); id_ = lambda j, i: j * (n + 1) + i; fq = np.array([[id_(j, i), id_(j + 1, i), id_(j + 1, i + 1), id_(j, i + 1)] for j in range(m) for i in range(n)]); vv = calm(vv, fq, 2, .4); cc = c * (1 - .52 * smooth(.80, .88, np.repeat(np.linspace(0, 1, m + 1), n + 1)) * smooth(1.0, .97, np.repeat(np.linspace(0, 1, m + 1), n + 1)))[:, None];  # (one darker band along its edge)
        D.put("shawl", dict(v=follow(D, vv, list(D.order), 8, arms=True), up=vv, f=fq, L=np.tile([.3, 0, 0], (len(vv), 1)), uv=np.c_[np.tile(an * .2, m + 1), -np.repeat(np.linspace(0, .3, m + 1), n + 1)], col=cc, on=list(D.order)))
    # ---------------------------------------------------------------- shoes, socks
    def feet(s):
        F, D = s.F, s.D; s.lift = 0.; s.shod = s.S["shoes"]
        if not s.shod: return
        kind, colour = s.shod; out, s.lift = shoes(D, kind); c = lin(colour); C = dict(sole=lin("#e9e4d8") if kind == "sneaker" else c * .35 + .02 if kind != "sandal" else c * .8, upper=c, strap=c, laces=lin("#f2efe8")); N3 = dict(sole=(190, 60, 24), upper=(330, 110, 36), strap=(60, 24, 0), laces=(40, 0, 0))
        for nm, v, f, uv, ball, sd in out:
            w = np.zeros((len(v), len(BONES))); w[:, BONES.index(f"foot_{sd}")] = 1 - ball; w[:, BONES.index(f"ball_{sd}")] = ball; b = f"foot_{sd}"
            if s.how == "sit": v = (v - F.J[b]) @ F.G[b].T + F.at[b]
            s.put("smooth" if kind in ("loafer", "flat") and nm == "upper" else "cloth", v, f, N3[nm], uv=uv, col=C[nm], w=w)
        if kind in ("sneaker", "boot") and s.man or kind == "loafer" and s.man:  # socks
            leg = F.W[:N, [BONES.index(f"{b}_{x}") for b in ("foot", "calf") for x in "lr"]].sum(1); y = F.up[:N, 1]; q = [f for f in BODY if all(leg[i] > .9 and .045 * s.k < y[i] < .19 * s.k for i in f)]; u = np.unique(np.concatenate([np.array(f) for f in q])); m = {a: i for i, a in enumerate(u)}; nn = nrm(s.P)[u]; s.put("cloth", s.P[u] + nn * .0017, [[m[i] for i in f] for f in q], (260, 90, 0), uv=np.c_[u * 0., y[u]], col=lin("#efece4") if kind == "sneaker" else lin("#2c2f36"), w=F.W[u]); s.sock = .165 * s.k
    # ---------------------------------------------------------------- skin that shows, eyes, lashes, teeth
    def skin(s):
        """Skin ends a little way under the clothes. How far under them each point is goes along the skin: beside a sleeve's edge the ribs are deep under the shirt."""
        F, P, D = s.F, s.P, s.D; v = P[:N].copy(); n = nrm(P)[:N]; wv, wf, wd, edge = [], [], [], []; o = 0; big = [p for p in s.parts if p.get("rim") is not None]
        for p in big: p["deep"] = walk(p["v"], quads(p["f"]), np.where(p["rim"])[0], np.zeros(int(p["rim"].sum()))); edge.append(p["v"][p["rim"]])
        B = cKDTree(np.concatenate([p["v"] for p in big])); bd = np.concatenate([p["deep"] for p in big]); edge += [g["v"][g["edge"].ravel()] for g in D.made.values() if g.get("edge") is not None]
        for p in s.parts:
            if p["kind"] in ("cloth", "trim", "smooth") and p["cloth"] is not None: wv.append(p["v"]); wd.append(p["deep"] if "deep" in p else bd[B.query(p["v"])[1]]); wf += [[i + o for i in f] for f in p["f"]]; o += len(p["v"])
        wf = [list(dict.fromkeys(q)) for q in wf]; wd = np.concatenate(wd); T = BVHTree.FromPolygons([tuple(x) for x in np.concatenate(wv)], wf)
        # (an arm that hangs beside an apron isn't under it: over arms only a sleeve or a shawl counts)
        wa = np.concatenate([p["cloth"]["L"][:, 0] > .3 if p.get("name") == "top" else np.full(len(p["v"]), p.get("name") == "shawl") for p in s.parts if p["kind"] in ("cloth", "trim", "smooth") and p["cloth"] is not None]); af = [q for q in wf if all(wa[j] for j in q)]; TA = BVHTree.FromPolygons([tuple(x) for x in np.concatenate(wv)], af) if af else None; on, proud, gap = np.zeros(N, bool), np.zeros(N, bool), np.zeros(N); free = (F.HAND[:N] > .3) | (F.HEAD[:N] > .4)
        for i in np.where(~free)[0]:
            T_, wf_ = (TA, af) if F.ARM[i] > .5 else (T, wf)
            if T_ is None: continue
            q, left = v[i] - n[i] * .002, .075
            for _ in range(4):  # (the turned-in side of a hem doesn't count: what lies behind it does)
                h = T_.ray_cast(Vector(q), Vector(n[i]), left)
                if h[0] is None or np.dot(h[1], n[i]) >= .1: break
                q, left = np.array(h[0]) + n[i] * 1e-4, left - h[3] - 1e-4
            if h[0] is not None and left > 0 and np.dot(h[1], n[i]) >= .1: on[i] = True; gap[i] = max(0, .073 - left + h[3]); continue
            c, m, q, _ = T_.find_nearest(Vector(v[i]), .009)  # (what stands out through the cloth, a little, away from its edges)
            if c is not None and np.dot(v[i] - np.array(c), np.array(m)) > 0 and np.dot(n[i], np.array(m)) > .3 and min(wd[j] for j in wf_[q]) > .016: on[i] = proud[i] = True; v[i] = np.array(c) - np.array(m) * .0040
        # (single places that seem bare in the middle of the cloth are not)
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        E = edges_of(quads(BODY))[0]; e_ = E[~on[E[:, 0]] & ~on[E[:, 1]]]; lab = connected_components(coo_matrix((np.ones(len(e_)), (e_[:, 0], e_[:, 1])), (N, N)), False)[1]; size = np.bincount(lab); R_ = cKDTree(np.concatenate(edge))
        for i in np.where(~on & ~free & (size[lab] < 40) & (F.ARM[:N] < .5))[0]:
            if R_.query(P[i])[0] > .012:
                c, m, q, _ = T.find_nearest(Vector(v[i]), .030)
                if c is not None: on[i] = proud[i] = True; v[i] = np.array(c) - np.array(m) * .0050
        for l in np.unique(lab[~on & ~free & (size[lab] < 60)]):  # (nor is a patch of skin far from every edge: in the armpit or between the legs only other skin is in front of it)
            j = np.where((lab == l) & ~on)[0]
            if not len(j) or R_.query(P[j])[0].min() < .025: continue
            for i in j:
                arm_ = F.ARM[i] > .5  # (an arm is under a sleeve or a shawl, never under what the ribs wear)
                if arm_ and TA is None: continue
                c, m, q, h = (TA if arm_ else T).find_nearest(Vector(v[i]), .05); on[i] = True; gap[i] = .03
                if c is None: continue
                if 0 < np.dot(v[i] - np.array(c), np.array(m)) and h < (.008 if arm_ else .02): proud[i] = True; v[i] = np.array(c) - np.array(m) * .0050
                else: gap[i] = h
        # (what lies above a sleeve's edge on the arm is under the sleeve, in the armpit too, where nothing but the ribs is in front of it)
        J_ = F.J if s.how == "up" else F.at; top_ = next((p for p in s.parts if p.get("name") == "top"), None)
        for e_, x_ in (("l", 1), ("r", -1)):
            if top_ is None or TA is None: break
            A_, B_ = J_[f"upperarm_{e_}"], J_[f"lowerarm_{e_}"]; ax = unit(B_ - A_); side = unit(np.cross(ax, [0, 0, 1.])); up_ = np.cross(side, ax); at_ = lambda q: ((q - A_) @ ax, np.arctan2((q - A_) @ side, (q - A_) @ up_)); rim_ = top_["rim"] & (top_["cloth"]["L"][:, 0] > .6) & (np.sign(top_["v"][:, 0]) == x_)
            if rim_.sum() < 8: continue
            u_, a_ = at_(top_["v"][rim_]); o_ = np.argsort(a_); own = np.where(~on & ~free & (F.ARM[:N] > .5) & (np.sign(F.up[:N, 0]) == x_))[0]; u, a = at_(v[own]); own = own[u < np.interp(a, a_[o_], u_[o_], period=2 * np.pi) - .006]
            for i in own: c = TA.find_nearest(Vector(v[i]), .075); on[i] = True; gap[i] = c[3] if c[0] is not None else .03
        x = E[on[E[:, 0]] != on[E[:, 1]]]; r = cKDTree(np.concatenate(edge)).query(P[:N])[0]; seed = lambda want: (lambda q: walk(P[:N], quads(BODY), q, np.minimum(r[q], .015)))(np.unique(x[on[x] == want])); d = np.where(on, seed(True), -seed(False)); arm, leg = F.ARM[:N], F.LEG[:N]; trunk = (arm < .3) & (leg < .3) & ~(F.HAND[:N] > .3)
        most = np.clip(.014 + 2.6 * gap, .014, .042); most[(arm > .12) & (arm < .88)] = .012; hidden = on & (d > most)  # (in the armpit it ends at once: there it would come through whenever the arm goes up)
        s.cover = np.where(trunk, smooth(-.024, .003, d), smooth(-.012, .004, d)); s.below = smooth(-.003, .004, d); v[~proud] -= (n * ((.0045 * smooth(-.003, .005, d) + .0023 * smooth(.004, .014, d)) * smooth(.030, .015, gap))[:, None])[~proud]  # (when they move, cloth and skin don't move quite alike)
        # (of the eye's hollow only the lids' own thickness is made, down to the ball: thinned out, the rest would come through the lids)
        ins = np.r_[face_shape.INSIDE, face_shape.MIRROR[face_shape.INSIDE]]; back_ = np.zeros(N, bool); back_[ins] = True
        for x in (1, -1): c = s.T_head(F.eye * [x, 1, 1]); j = ins[np.sign(F.up[ins, 0]) == x]; q = v[j] - c; v[j] = c + q * np.minimum(1, 1.025 * F.eye_r / np.linalg.norm(q, axis=1))[:, None]
        # (and of the mouth's hollow only what is just behind the lips)
        A = face_shape.at(F.up); lip = np.array([A[i] for i in (*face_shape.UPI, *face_shape.LOI)]); o = np.argsort(lip[:, 0]); hd_ = np.where((F.HEAD[:N] > .5) & (np.abs(F.up[:N, 0]) < .034) & (np.abs(F.up[:N, 1] - lip[:, 1].mean()) < .020))[0]; b_ = tree(F.up[:N], BODY); behind = np.interp(F.up[hd_, 0], lip[o, 0], lip[o, 2]) - F.up[hd_, 2]; in_ = np.array([behind[k] > .0025 and b_.ray_cast(Vector(F.up[i] + [0, 0, .0012]), Vector((0, 0, 1)), .06)[0] is not None for k, i in enumerate(hd_)]); back_[hd_[in_ & (behind > .012)]] = True; line_ = hd_[~in_][cKDTree(F.up[hd_[~in_]]).query(lip)[1]]
        foot = F.W[:N, [BONES.index(b) for b in ("foot_l", "foot_r", "ball_l", "ball_r")]].sum(1) > .5; shut = s.shod and s.shod[0] != "sandal"
        if shut: hidden |= foot & (F.up[:N, 1] < (.05 if s.shod[0] == "flat" else .062) * s.k) if s.shod[0] != "flat" else foot & (F.up[:N, 1] < .030 * s.k)
        if getattr(s, "sock", 0): hidden |= (F.up[:N, 1] < s.sock) & (F.LEG[:N] > .5)
        if s.tuck and "bottom" in D.made and s.how == "up": hem = np.asarray(D.made["bottom"]["v"])[:, 1]; hem = np.percentile(hem, 1); hidden |= (F.up[:N, 1] > hem + .070) & (F.up[:N, 1] < F.J["pelvis"][1] + .05) & (F.LEG[:N] > .3)  # (legs high up under a skirt: nobody sees them, and at a long step they would come through it)
        keep = [f for f in BODY if not all(hidden[i] for i in f) and not all(back_[i] for i in f) and not any(P[i, 1] != P[i, 1] for i in f)]; s.hidden = hidden; hand = F.HAND[:N]; face = F.HEAD[:N] + F.W[:N, BONES.index("neck_01")]; g = dict(face=[], hand=[], rest=[]); [g["face" if np.mean(face[list(f)]) > .5 else "hand" if np.mean(hand[list(f)]) > .5 else "rest"].append(f) for f in keep]
        of = np.zeros((3, N), bool); [of[i].__setitem__(np.unique(np.concatenate([np.array(f) for f in g[nm]])), True) for i, nm in enumerate(("face", "hand", "rest")) if g[nm]]; seam = of.sum(0) > 1; seam |= (np.abs(F.up[:N, 0]) < .0015) & (F.HEAD[:N] > .9) & (F.up[:N, 1] > F.eye[1] + .002) & (F.up[:N, 1] < F.eye[1] + .046) & (F.up[:N, 2] > F.eye[2] - .010)  # (the middle between the brows stays: a brow isn't drawn across it)
        rim_ = np.array(face_shape.LIDS[0]); seam[rim_] = seam[face_shape.MIRROR[rim_]] = True; seam[ins] = True; near_ = lambda q, a, b: smooth(b, a, cKDTree(F.up[q]).query(F.up[:N])[0]); s.fine = np.maximum(near_(line_, .003, .012), .8 * near_(np.r_[rim_, face_shape.MIRROR[rim_]], .004, .014)) * (F.HEAD[:N] > .5)  # (the lids' edges stay as they are, lids and lips are thinned out last)
        hold = seam.copy(); seam |= trunk & (np.abs(d) < .013)  # (and what lies along a collar: thinned out, it would stand out over it)
        for nm, N3 in (("face", (6600, 2050, 330)), ("hand", (2000, 640, 100)), ("rest", (900, 300, 100))):
            if not g[nm]: continue
            if nm == "rest": more = [f for q in ("face", "hand") for f in g[q] if any(seam[i] for i in f)]; g[nm] = g[nm] + more; low = np.unique(np.concatenate([np.array(f) for f in more])) if more else np.zeros(0, int); low = low[~seam[low]]; v = v.copy(); v[low] -= n[low] * .0022  # (a flap under the neighbour's edge: the seam never opens)
            u = np.unique(np.concatenate([np.array(f) for f in g[nm]])); m = {a: i for i, a in enumerate(u)}; q = [[m[i] for i in f] for f in g[nm]]; fu = [s.sheet.of(f) for f in g[nm]]; area = np.linalg.norm(np.cross(P[[f[2] for f in g[nm]]] - P[[f[0] for f in g[nm]]], P[[f[-1] for f in g[nm]]] - P[[f[1] for f in g[nm]]]), axis=1).sum() / 2
            if nm == "rest": N3 = tuple(int(min(x, max(24, area * y))) for x, y in zip((2600, 900, 200), (7200, 2300, 420)))
            more = dict(seam=seam[u], hold=hold[u], of=u, last=s.fine[u] if nm == "face" else None); sheet = nm == "face" and s.worn is not None
            if sheet:  # (a portrait's skin, a sheet laid round the head: green says how much it counts, slot 5 that it is one; from afar the painted skin will do)
                H = s.worn; at_ = H["uv"] / 65535.; y_ = H["high"] / 10.; wt = smooth(1., .93, H["round"] / 1000.) * smooth(-160, -120, y_) * smooth(98, 78, y_)
                def place(f):
                    r = at_[list(f)].copy(); r[:, 0] = r[:, 0] if np.ptp(r[:, 0]) < .35 else round(float((r[:, 0] > .5).mean())); return r
                line = np.where(of[0] & of[2])[0]; wt = wt * smooth(.002, .034, walk(P[:N], quads(BODY), line, np.zeros(len(line)))) if len(line) else wt  # (where the chest begins it has the body's skin already)
                ear_ = touched("ears/l-ear-scale-incr", .03)[:N]; ear_ = ear_ | ear_[face_shape.MIRROR[np.arange(N)]]; hair_ = H["hair"] / 255.; nape = smooth(.86, .95, H["round"] / 1000.) * smooth(-50, -36, y_) * ~ear_; s.scalp = np.maximum(s.scalp, np.maximum(.40 * hair_, nape))  # (behind the ears, where no picture reaches, hair grows, too)
                s.put("skin", v[u], q, (N3[0], N3[1], 0), fuv=[place(f) for f in g[nm]], slot=5, w=F.W[u], col=np.stack([s.scalp[u], wt[u], np.clip(dull(F, u) + .25 * hair_[u], 0, .9)], 1), normal=n[u]).update(more)
            s.put("skin", v[u], q, (0, 0, N3[2]) if sheet else N3, fuv=fu, slot=0, w=F.W[u], col=np.repeat(s.scalp[u][:, None], 3, 1), normal=n[u]).update(more)
    def eyes(s):
        F, P = s.F, s.P; to = s.T_head
        for sd, x in (("l", 1), ("r", -1)):
            c = F.eye * [x, 1, 1]; r = F.eye_r
            for (nu, nv), n3 in (((14, 12), (10 ** 6, 0, 0)), ((8, 7), (0, 10 ** 6, 0))): a, b = np.meshgrid(np.linspace(-1.25, 1.25, nu + 1), np.linspace(-.95, .95, nv + 1)); q = np.stack([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)], -1).reshape(-1, 3); f = [[j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i] for j in range(nv) for i in range(nu)]; bul = (1 + .03 * np.maximum(0, 1 - (np.hypot(q[:, 0], q[:, 1]) / .52) ** 2) * (q[:, 2] > 0)) * (1 - .20 * smooth(.44, .66, np.abs(q[:, 1]))); s.put("eye", to(c + q * r * .985 * bul[:, None]), f, n3, uv=np.c_[q[:, 0] * x, q[:, 1]] * .5 + .5, slot=4, bone="head", normal=to(c + q) - to(c), col=lin(s.S.get("eyes", "#3a2413")))
            # the lashes: a thin dark fringe along the upper lid, a finer one below; they go with the lids
            L = face_shape.LIDS[1]; I = [int(v if x > 0 else face_shape.MIRROR[v]) for v in L]
            for low, ids in ((0, (22, 23, 24, 25, 26, 27, 0, 1, 2, 3, 4, 5, 6, 7)), (1, (20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8))):
                if low and s.worn is not None: continue  # (a portrait has the lower ones in its skin)
                p = np.array([P[I[j]] for j in ids]); m = len(p); u = np.linspace(0, 1, m); ln = (.0032 if s.man else .0050) * (.36 if low else 1) * (.55 + .45 * smooth(0, .5, u)); hx = np.array([x, 0, 0.]); G = F.G["head"] if s.how == "sit" else np.eye(3); d = (np.outer(-.25 + 1.05 * u, hx) + np.array([0, -.75 if low else .42, .82])) @ G.T; d /= np.linalg.norm(d, axis=1, keepdims=True); z = G @ np.array([0, 0, 1.]); V = np.r_[p + z * .0003, p + d * ln[:, None] * .55 + z * .0004, p + d * ln[:, None] + (G @ np.array([0, .0010 if not low else 0, 0]))]; f = [[k_ * m + i, k_ * m + i + 1, (k_ + 1) * m + i + 1, (k_ + 1) * m + i][::int(x) * (1 if low else -1)] for k_ in (0, 1) for i in range(m - 1)]; w = np.zeros((len(V), len(BONES))); w[:, BONES.index("head" if low else "lids")] = 1; uv = np.c_[np.tile(u, 3), np.repeat([0, .5, 1], m)]; s.put("lash", V, f, (10 ** 6, 0, 0), uv=uv, slot=4, w=w, col=.012 if not low else .03, normal=np.tile(z, (len(V), 1)))
                if not low: few = np.unique(np.r_[np.arange(0, m, 2), m - 1]); K_ = np.concatenate([few + j * m for j in range(3)]); c_ = len(few); s.put("lash", V[K_], [[k_ * c_ + i, k_ * c_ + i + 1, (k_ + 1) * c_ + i + 1, (k_ + 1) * c_ + i][::-int(x)] for k_ in (0, 1) for i in range(c_ - 1)], (0, 10 ** 6, 0), uv=uv[K_], slot=4, w=w[K_], col=.012, normal=np.tile(z, (len(K_), 1)))
        T = group("helper-upper-teeth"); q = F.up[T]; A = face_shape.at(F.up); my = A[[13, 14], 1].mean(); z = q[:, 2].max() - .0054; xs = np.linspace(-1, 1, 13); V = np.array([[a * min(.0235, abs(A[291][0]) * .72), my + h, z - .019 * abs(a) ** 2.2 - (.0006 if h > 0 else 0)] for h in (-.0016, .0030, .0085) for a in xs]); s.put("smooth", to(V), [[j * 13 + i, j * 13 + i + 1, (j + 1) * 13 + i + 1, (j + 1) * 13 + i] for j in range(2) for i in range(12)], (48, 24, 0), slot=4, bone="head", col=lin("#e9e2d4"), ao=.6)
    # ---------------------------------------------------------------- hair
    def hair(s):
        w_ = lambda v: s.hang_weights(v)
        for lod in LODS:
            for p in s.hair_.get(lod, []): s.put("fur" if p.get("fur") else "hair", p["v"], s.off_the_face(p) if s.S["hair"].get("clear") and not p.get("fur") else p["f"], tuple(10 ** 6 if l == lod else 0 for l in LODS), uv=p["uv"], slot=1, w=w_(p["v"]), ao=p["ao"], normal=p["n"], col=np.repeat(p["c"][:, None], 3, 1))
        for c, r in s.ties: vs = [c + r * np.array([np.sin(a) * np.cos(b), np.sin(b) * .55, np.cos(a) * np.cos(b)]) for b in np.linspace(-1.4, 1.4, 6) for a in np.linspace(0, 2 * np.pi, 10, endpoint=False)]; s.put("cloth", vs, [[j * 10 + i, j * 10 + (i + 1) % 10, (j + 1) * 10 + (i + 1) % 10, (j + 1) * 10 + i] for j in range(5) for i in range(10)], (90, 30, 0), slot=4, col=lin(s.S.get("tie", "#7a2c3e")), w=w_(np.array(vs)))
    def off_the_face(s, p):
        """Without the locks that lie across the forehead (`clear` in folk_people.py)."""
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        v, f = np.asarray(p["v"]), [list(q) for q in p["f"]]; e = np.array([(q[i], q[(i + 1) % len(q)]) for q in f for i in range(len(q))]); lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v), len(v))), False)[1]; q = v - [0, s.F.eye[1], s.F.eye[2]]; on = (np.abs(q[:, 0]) < .042) & (q[:, 1] > -.03) & (q[:, 1] < .056) & (q[:, 2] > -.022); part = np.bincount(lab, on, lab.max() + 1) / np.bincount(lab, minlength=lab.max() + 1); return [q for q in f if part[lab[q[0]]] < .16]
    def hang_weights(s, v):
        """What is on the head goes with the head; what hangs beside the neck, on back and chest goes with what it lies on there."""
        F = s.F; nk = (F.J if s.how == "up" else F.at)["neck_01"]; t = smooth(nk[1] + .115 * s.k, nk[1] + .035 * s.k, v[:, 1])[:, None]; w = np.zeros((len(v), len(BONES))); w[:, BONES.index("head")] = 1; own = [BONES.index(b) for b in ("spine_01", "spine_02", "spine_03", "neck_01", "head", "clavicle_l", "clavicle_r")]; use = np.where((F.W[:N][:, own].sum(1) > .55) & (F.W[:N, BONES.index("lids")] < .01))[0]; W = np.zeros((N, len(BONES))); W[:, own] = F.W[:N][:, own]; W /= np.maximum(W.sum(1, keepdims=True), 1e-9); d, i = cKDTree(s.P[use]).query(v, 24); q = 1 / (d ** 2 + 4e-4); near = (W[use][i] * q[..., None]).sum(1) / q.sum(1, keepdims=True); t = np.maximum(t, smooth(.050, .018, d[:, 0])[:, None]); return w * (1 - t) + near * t  # (what lies on the neck moves as the neck's skin does)
    # ---------------------------------------------------------------- hats, glasses, earrings, moustaches (made on the standing head, taken along with it)
    def extras(s):
        F, hd, k = s.F, s.hd, s.k; to = hd.to; hc = hd.hc; Sd = hd.solid(); P = F.up; A = face_shape.at(P); e0 = (P[group("helper-l-eye")].mean(0) + P[group("helper-r-eye")].mean(0)) / 2; A = A - e0; skinT = tree(P[:N] - e0, BODY); head = P[:N][F.HEAD[:N] > .9] - e0
        front = lambda x, y, o=0.: (lambda h: np.array([x, y, (h[0][2] if h[0] is not None else hc[2] + .09) + o]))(skinT.ray_cast(Vector((x, y, .4)), Vector((0, 0, -1))))
        def tube(way, r, n=5): y = np.array(way, float); t = unit(np.gradient(y, axis=0)); a = unit(np.cross(t, [.1, .9, .3])); b = np.cross(a, t); V = np.concatenate([y + (a * np.cos(q) + b * np.sin(q)) * r for q in np.linspace(0, 2 * np.pi, n, endpoint=False)]); m = len(y); return V, [[i * m + j, ((i + 1) % n) * m + j, ((i + 1) % n) * m + j + 1, i * m + j + 1] for i in range(n) for j in range(m - 1)]
        for e in s.S["extra"]:
            nm, c = (e[0], lin(e[1])) if isinstance(e, tuple) else (e, None)
            if nm in ("glasses", "shades"):
                xe = F.eye[0]; dark = lin("#1c1512") if nm == "shades" else lin(s.S.get("frame", "#3a2a20"))
                for x in (1, -1):
                    ce = np.array([x * (xe + .0015), -.0025, front(x * xe, .006)[2] + .0125]); an = np.linspace(0, 2 * np.pi, 21); rx, ry = .0235 * k, .0190 * k; sq = lambda a: (np.sign(np.sin(a)) * abs(np.sin(a)) ** .8, np.sign(np.cos(a)) * abs(np.cos(a)) ** .8); ring = [ce + [sq(a)[0] * rx, sq(a)[1] * ry, -.0035 * (sq(a)[0] * x > 0) * abs(sq(a)[0])] for a in an]; ring = [np.array([*q[:2], max(q[2], front(q[0], q[1], .0030)[2])]) for q in ring]; V, f = tube(ring, .0010); s.put("dark", to(V), f, (200, 60, 0), col=dark, bone="head")
                    if nm == "shades": s.put("dark", to([*ring[:-1], ce + [0, 0, .003]]), [[(i + 1) % 20, i, 20] for i in range(20)], (20, 20, 10), col=.006, bone="head")
                    ear = hd.ear[np.sign(hd.ear[:, 0]) == x]; V, f = tube([ce + [x * rx, .004, -.003], ce + [x * (rx + .006), .005, -.010], [x * (np.abs(ear[:, 0]).max() * .92), .006, ear[:, 2].max() - .004], [x * (np.abs(ear[:, 0]).max() * .92), -.004, ear[:, 2].min() + .012]], .0011, 4); s.put("dark", to(V), f, (24, 16, 0), col=dark, bone="head")
                way = [[x, .0035 + .0045 * (1 - (x / (xe - .021 * k)) ** 2), 0] for x in np.linspace(-1, 1, 7) * (xe - .021 * k)]; V, f = tube([[x, y, max(front(x, y, .0030)[2], front(np.sign(x) * (xe - .018), .004)[2] + .013 if abs(x) > .9 * (xe - .021 * k) else -9)] for x, y, _ in way], .0010, 4); s.put("dark", to(V), f, (16, 12, 0), col=dark, bone="head")
            if nm == "earrings":
                for x in (1, -1): ear = hd.ear[np.sign(hd.ear[:, 0]) == x]; lb = ear[np.argsort(ear[:, 1])[:4]].mean(0) + [x * .003, .001, .002]; R = s.S.get("hoop", .0085); V, f = tube([lb + [0, -R + np.cos(a) * R, np.sin(a) * R] for a in np.linspace(0, 2 * np.pi, 13)], .0011, 4); s.put("gold", to(V), f, (96, 40, 0), col=lin("#e0a840"), bone="head")
            if nm in ("hat", "cap"):
                hy = .058 * k; q = head[np.abs(head[:, 1] - hy) < .012]; rx, z0, z1 = np.abs(q[:, 0]).max() + .010, q[:, 2].min() - .011, q[:, 2].max() + .009; zc, rz = (z0 + z1) / 2, (z1 - z0) / 2; top = head[:, 1].max() + .014; Hh = max(top - hy, .080 * k); n = 32; an = np.linspace(0, 2 * np.pi, n, endpoint=False); tilt = rot([1, 0, 0], -4 if nm == "hat" else -7); C = np.array([0, hy, zc]); mk = lambda prof: to(((np.array([[np.sin(a) * rx * r + 0, h, np.cos(a) * rz * r2] for r, r2, h in prof for a in an])) @ tilt.T) + C); grid = lambda m, flip=False: [([j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i][::-1] if flip else [j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i]) for j in range(m - 1) for i in range(n)]
                if nm == "hat":
                    dip = lambda a, r: 1 - .10 * smooth(.5, .0, r) - .05 * np.exp(-((a - np.pi) / .5) ** 2); pr = [(1, 1, 0), (1, 1, Hh * .3), (.985, .985, Hh * .62), (.95, .95, Hh * .85), (.86, .87, Hh * .975), (.70, .72, Hh * 1.0), (.42, .46, Hh * .955), (.02, .02, Hh * .92)]; s.put("straw", mk(pr), grid(len(pr)), (420, 330, 60), col=c, bone="head"); br = [(1.0, 1.0, .002), (1.18, 1.16, -.002), (1.45, 1.38, -.001), (1.72, 1.60, .006), (1.90, 1.75, .014), (1.915, 1.765, .012), (1.90, 1.75, .009), (1.45, 1.38, -.006), (1.0, 1.0, -.004)]; V = np.array([[np.sin(a) * rx * r, h * (1 + 1.1 * np.cos(2 * a + np.pi) * smooth(1.2, 1.9, r)) - .016 * abs(np.cos(a)) ** 3 * smooth(1.2, 1.9, r), np.cos(a) * rz * r2] for r, r2, h in br for a in an]); s.put("straw", to(V @ tilt.T + C), grid(len(br), True), (520, 190, 70), col=c, bone="head"); bd = [(1.016, 1.014, .001), (1.030, 1.026, .004), (1.030, 1.026, .024), (1.010, 1.010, .028)]; s.put("cloth", mk(bd), grid(4), (192, 192, 0), col=lin("#2a211c") if s.man else lin("#a3324a"), bone="head")
                else:
                    pr = [(1, 1, -.004), (1, 1, Hh * .25), (.975, .975, Hh * .55), (.88, .885, Hh * .83), (.62, .64, Hh * .97), (.28, .30, Hh * 1.0), (.03, .03, Hh * 1.005)]; s.put("cloth", mk(pr), grid(len(pr)), (380, 140, 56), col=c, bone="head", uv=None); m = 15; V = []
                    for th in (0, -.0034):
                        for t in np.linspace(0, 1, 6):
                            for a in np.linspace(-1.12, 1.12, m): V.append([np.sin(a) * rx * (1.0 + .02 * t), .004 - .021 * t ** 1.6 - .010 * np.sin(a) ** 2 * t + th, np.cos(a) * rz + .070 * k * t * np.cos(a * 1.02)])
                    f = [[j * m + i, j * m + i + 1, (j + 1) * m + i + 1, (j + 1) * m + i] for j in range(5) for i in range(m - 1)]; f = [q[::-1] for q in f]; f += [[i + 6 * m for i in q][::-1] for q in f]; f += [[5 * m + i, 5 * m + i + 1, 11 * m + i + 1, 11 * m + i] for i in range(m - 1)]; s.put("cloth", to(np.array(V) @ tilt.T + C), f, (340, 150, 30), col=c * .92, bone="head"); s.put("cloth", to(np.array([[0, Hh * 1.005 + .003, 0]] + [[np.sin(a) * .006, Hh * 1.004, np.cos(a) * .006] for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)]) @ tilt.T + C), [[0, 1 + i, 1 + (i + 1) % 8] for i in range(8)], (8, 0, 0), col=c * .9, bone="head")
            if nm == "moustache":
                my, nb, w = A[13][1], A[2][1], abs(A[291][0]); rs = np.random.RandomState(4); L = Locks(hd); X = []
                for i in range(150): x = (rs.rand() - .5) * 2; ax = abs(x); y0 = my + .0045 + (nb - my - .0065) * (.35 + .6 * rs.rand()) * (1 - .55 * ax ** 2); q = [front(x * w * .92, y0, .0014)]; [q.append(front(x * w * .92 + np.sign(x) * (.0045 + .006 * ax) * t, y0 - (.0072 - .002 * ax) * t, .0014 + .0026 * np.sin(t * 2.4))) for t in (.5, 1.)]; X.append(np.array(q))
                L.add(X, .0024 * k, 1., seed=8, roll=.12, taper=(.8, .5)); j = np.concatenate([[0]]); jw = np.zeros(len(BONES)); jw[BONES.index("head")] = 1
                for lod in LODS[:2]: p = L.build(lod); s.put("hair", p["v"], p["f"], tuple(10 ** 6 if l == lod else 0 for l in LODS), uv=p["uv"], slot=4, w=np.tile(jw, (len(p["v"]), 1)), ao=.9, normal=p["n"], col=c * p["c"][:, None])
    # ================================================================ bones, light, finenesses
    def finish(s):
        F, P = s.F, s.P; base = np.r_[np.arange(N)]; arm = s.D.ARM[:N]; TT = {}; sets = {0: np.where(arm <= .65)[0], 1: np.where(arm > .35)[0]}; TT = {j: cKDTree(P[i]) for j, i in sets.items()}; W = F.W[:N]
        near = lambda x, j: (lambda d, i: (W[sets[j]][i] * (1 / (d ** 2 + 2e-4))[..., None]).sum(1) / (1 / (d ** 2 + 2e-4)).sum(1, keepdims=True))(*TT[j].query(x, 8))
        bare_, bt = {}, {}; Fb = quads(BODY)
        for j, i in sets.items(): ok = np.zeros(N, bool); ok[i] = True; bare_[j] = Fb[ok[Fb].all(1)]; bt[j] = BVHTree.FromPolygons([tuple(x) for x in P[:N]], [list(dict.fromkeys(q)) for q in bare_[j].tolist()])
        def under(x, j):
            """What the skin right under each point goes with, and how far below it is."""
            w, d = np.zeros((len(x), len(BONES))), np.full(len(x), 9.)
            for i in range(len(x)):
                h = bt[j].find_nearest(tuple(x[i]), .020)
                if h[0] is None: continue
                q = bare_[j][h[2]]; a = 1 / (((P[q] - np.array(h[0])) ** 2).sum(1) + 1e-6); w[i] = a @ W[q] / a.sum(); d[i] = h[3]
            return w, d
        laid = bare = neck = None; back = lambda w, n: [(lambda a_, c_, m_: (w.__setitem__((slice(None), a_), w[:, a_] - m_), w.__setitem__((slice(None), c_), w[:, c_] + m_)))(a_, c_, np.maximum(0, w[:, a_] - .16) * .85 * n) for a_, c_ in ((BONES.index(f"upperarm_{e_}"), BONES.index(f"clavicle_{e_}")) for e_ in "lr")]
        for p in s.parts:
            v = p["v"]
            if p["bone"]: w = np.zeros((len(v), len(BONES))); w[:, BONES.index(p["bone"])] = 1
            elif p["w"] is not None:
                w = p["w"]
                if bare is not None and p["kind"] == "skin": w = w.copy(); back(w, smooth(.036, .015, cKDTree(bare).query(v)[0]))  # (and so does the skin under them)
                if laid and p["kind"] == "hair" and p["slot"] == 1: d, i = cKDTree(laid[0]).query(v, 12); a = 1 / (d ** 2 + 1e-4); wc = (laid[1][i] * a[..., None]).sum(1) / a.sum(1, keepdims=True); c = (smooth(.045, .020, d[:, 0]) * (1 - w[:, BONES.index("head")]))[:, None]; w = w * (1 - c) + wc * c  # (a lock that lies on a blouse goes with the blouse)
                if laid and p.get("of") is not None: d, i = cKDTree(laid[0]).query(v, 24); same = np.clip((nrm(P)[p["of"]][:, None] * laid[2][i]).sum(-1), 0, 1) ** 2 + 1e-3; a = same / (d ** 2 + 4e-6); wc = (laid[1][i] * a[..., None]).sum(1) / a.sum(1, keepdims=True); c = (s.cover[p["of"]] * smooth(.045, .030, d[:, 0]))[:, None]; w = w * (1 - c) + wc * c  # (skin with cloth over it goes with the cloth that lies over it, not with the sleeve beside it: it never comes through)
            else:
                L = p["cloth"]["L"] if p["cloth"] else np.zeros((len(v), 3)); t = smooth(.25, .75, L[:, 0])[:, None]; w = near(v, 0) * (1 - t) + (near(v, 1) * t if t.max() > 0 else 0)
                f4 = quads([q for q in p["f"]]); E, _ = edges_of(f4); X, Yy = np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]]
                for _ in range(4 if p["cloth"] else 0): w = w * .5 + near_mean(w, X, Yy, len(v)) * .5
                if p["cloth"] and p["cloth"].get("on", 0) == 0:
                    a, da = under(v, 0); b, db = under(v, 1) if t.max() > 0 else (a, da); c = np.minimum(smooth(.017, .007, da), 1)[:, None] * (1 - t) + np.minimum(smooth(.017, .007, db), 1)[:, None] * t; e = a * (1 - t) + b * t; c = c * (e.sum(1, keepdims=True) > .5); w = w * (1 - c) + e / np.maximum(e.sum(1, keepdims=True), 1e-9) * c
                    w = w * .5 + near_mean(w, X, Yy, len(v)) * .5
                    if t.max() == 0: back(w, 1.); bare = v if bare is None else np.r_[bare, v]  # (straps and armholes stay with the shoulder when the arm goes up)
                    if p.get("name") == "top":  # (the neck's edge moves as one ring, and what is sewn to it with it)
                        g = s.D.made["top"]; r = max(rings(g["f"]), key=lambda r: g["up"][r][:, 1].mean()); wr = w[r]
                        for _ in range(40): wr = (np.roll(wr, 1, 0) + 2 * wr + np.roll(wr, -1, 0)) / 4
                        neck = (cKDTree(v[r]), wr); w = ringed(w, v, neck, .006, .024)
                    nv = cloth_frames(v, f4)[:, :, 2]; laid = (np.r_[laid[0], v], np.r_[laid[1], w], np.r_[laid[2], nv]) if laid else (v, w, nv)
                elif p["cloth"] and laid:
                    d, i = cKDTree(laid[0]).query(v, 5); a = 1 / (d ** 2 + 4e-6); w = (laid[1][i] * a[..., None]).sum(1) / a.sum(1, keepdims=True)
                    if p.get("name") == "collar":  # (a collar is stiff: its points don't go one with the shoulder and one with the chest)
                        for _ in range(16): w = w * .5 + near_mean(w, X, Yy, len(v)) * .5
                    if neck and p.get("name") in ("neck", "collar"): w = ringed(w, v, neck, *((.030, .060) if p["name"] == "neck" else (.010, .034)))
            hidden_bones = [BONES.index(b) for b in ("lids", "jaw")] if p["kind"] not in ("skin", "lash") else []
            if hidden_bones: w = w.copy(); w[:, BONES.index("head")] += w[:, hidden_bones].sum(1); w[:, hidden_bones] = 0
            p["w"] = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
        # how much light reaches each point (creases, under the chin, inside a hem, under a hat, on a seat)
        solid = [p for p in s.parts if p["kind"] not in ("hair", "fur", "lash")]; av = np.concatenate([p["v"] for p in solid]); o = np.cumsum([0] + [len(p["v"]) for p in solid]); af = [[i + int(b) for i in dict.fromkeys(q)] for p, b in zip(solid, o) for q in p["f"]]
        if s.how == "sit": c, y = F.at["pelvis"], F.seat; m = len(av); av = np.r_[av, [[x, y - .003, z] for x in (-.22, .22) for z in (c[2] - .23, c[2] + .27)]]; af.append([m, m + 1, m + 3, m + 2])
        T = BVHTree.FromPolygons([tuple(x) for x in av], af); K = 22; ii = np.arange(K) + .5; ph = ii * 2.39996; rr = np.sqrt(ii / K); HE = np.stack([rr * np.cos(ph), rr * np.sin(ph), np.sqrt(1 - ii / K)], 1); s.res = {}
        for lod in LODS:
            j = LODS.index(lod); out = []
            for p in s.parts:
                if not p["n"][j] or not len(p["f"]) or (p["only"] and lod not in p["only"]): continue
                q = thin(p, p["n"][j], lod == "far"); q["n"] = laid[2][cKDTree(laid[0]).query(q["v"])[1]] if lod != "fine" and p.get("name") in ("pocket", "placket", "belt") else q["n"]; a = np.full(len(q["v"]), 1.)
                if p["kind"] not in ("hair", "fur", "lash", "eye"):
                    n = q["n"]; x = np.cross(np.where(np.abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]), n); x /= np.linalg.norm(x, axis=1, keepdims=True) + 1e-9; y = np.cross(n, x)
                    for i in range(len(a)):
                        z = 0.
                        for d in HE @ np.stack([x[i], y[i], n[i]]): h = T.ray_cast(Vector(q["v"][i] + n[i] * .005), Vector(d), .45)[3]; z += 1. if h is None else min(1., (h / .45) ** .7) * .72
                        a[i] = z / K
                    a = np.clip(np.maximum(a * 1.10, .30 if p["kind"] in ("cloth", "trim") else .10), 0, 1)
                up_ = {"mid": .0030, "fine": .0012 if p.get("name") == "collar" else 0}.get(lod, 0); q["v"] = q["v"] + laid[2][cKDTree(laid[0]).query(q["v"])[1]] * up_ if up_ and laid and p.get("name") in ("strings", "bib", "collar") else q["v"]  # (thinned out, the shirt under them stands out more)
                q["ao"] = np.clip(a * q["ao"], 0, 1); q["kind"], q["slot"] = p["kind"], p["slot"]; out.append(q)
            s.res[lod] = out; s.keep_under(out)
        return s
    def held(s):
        """The arms as people hold them (folk_arms.json): for each way what turns and shifts every bone, the chest staying where it is."""
        F = s.F; J = F.J if s.how == "up" else F.at; I = {b: i for i, b in enumerate(BONES)}; M = np.diag([-1., 1, 1]); out = [(np.tile(np.eye(3), (len(BONES), 1, 1)), np.zeros((len(BONES), 3)))]
        for way in ARMS[s.how]:
            A, t = np.tile(np.eye(3), (len(BONES), 1, 1)), np.zeros((len(BONES), 3))
            for e in "lr":
                C, U, L = (R if e == "l" else M @ R @ M for R in np.array(way, float).reshape(3, 3, 3)); c, u, l = (J[f"{b}_{e}"] for b in ("clavicle", "upperarm", "lowerarm")); u1 = c + C @ (u - c); l1 = u1 + U @ (l - u)
                for b, R, x, y in ((f"clavicle_{e}", C, c, c), (f"upperarm_{e}", U, u, u1), *((q, L, l, l1) for q in BONES if q.endswith("_" + e) and (q[:3] in ("low", "han") or "_0" in q and q[:5] != "spine"))): A[I[b]] = R; t[I[b]] = y - R @ x
            out.append((A, t))
        return out
    def keep_under(s, out):
        """Thinned out, cloth and skin are flatter in different places, and with an arm lifted they don't go quite the same way: skin that has cloth over it is kept
        under it, corners, edges and middles, as they are made and with the arms as people hold them."""
        cl = [q for q in out if q["kind"] in ("cloth", "trim") and q["slot"] in (2, 3)]; v, wc = np.concatenate([q["v"] for q in cl]), np.concatenate([q["w"] for q in cl]); o = np.cumsum([0] + [len(q["v"]) for q in cl]); tc = [t for q, b in zip(cl, o) for t in (q["t"] + int(b)).tolist()]; K = cKDTree(s.P[:N]); H = s.held(); J = s.F.J if s.how == "up" else s.F.at; T = []
        for A, b in H: vp = np.einsum("nb,bij,nj->ni", wc, A, v) + wc @ b; T.append(BVHTree.FromPolygons([tuple(x) for x in vp], tc))
        B = np.array([(1, 0, 0), (0, 1, 0), (0, 0, 1), (.5, .5, 0), (0, .5, .5), (.5, 0, .5), (1 / 3, 1 / 3, 1 / 3)])
        for q in out:
            if q["kind"] != "skin": continue
            key = np.round(q["v"] * 2e4).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); x0 = q["v"][first]; x, ns, w = x0.copy(), q["n"][first], q["w"][first]; t = inv[q["t"]]; cov = s.below[K.query(x)[1]]; on = np.where(cov[t].max(1) > .15)[0]
            if not len(on): continue
            near = np.minimum(*(np.linalg.norm(x[t[on]] - J[f"upperarm_{e}"], axis=2).min(1) for e in "lr")) < .19
            for k in [0, 0, 0, *range(1, len(H)), *range(1, len(H)), 0]:
                A, b = H[k]; R = np.einsum("nb,bij->nij", w, A); X = np.einsum("nij,nj->ni", R, x) + w @ b; Y = np.einsum("nij,nj->ni", R, ns); tt = t[on if not k else on[near]]
                if not len(tt): continue
                p = np.einsum("sk,mkc->msc", B, X[tt]).reshape(-1, 3); m = np.einsum("sk,mkc->msc", B, Y[tt]).reshape(-1, 3); h = [T[k].find_nearest(z, .02) for z in p.tolist()]; ok = np.array([z[0] is not None for z in h]); c = np.array([z[0] if z[0] is not None else (0, 0, 0) for z in h]); n = np.array([z[1] if z[0] is not None else (0, 0, 0) for z in h]); a = ((p - c) * n).sum(1); gap = .0016 if not k else .0012
                bad = np.where(ok & ((m * n).sum(1) > .45) & (a > -gap) & (a < .016) & (np.linalg.norm(p - c - n * a[:, None], axis=1) < .0015))[0]
                if not len(bad): continue
                mv = np.zeros_like(x); far = np.zeros(len(x))
                for i in bad[np.argsort(a[bad])]:
                    for j, wj in zip(tt[i // 7], B[i % 7]):
                        d = (a[i] + gap) * min(1, cov[j] * 1.6)
                        if wj and d > far[j]: far[j] = d; mv[j] = -n[i] * d
                j = np.where(far > 0)[0]; x[j] += np.linalg.solve(R[j], mv[j][..., None])[..., 0] if k else mv[j]; d = x - x0; l = np.linalg.norm(d, axis=1, keepdims=True); x = x0 + d * np.minimum(1, .016 / np.maximum(l, 1e-9))
            q["v"] = x[inv]
    def portrait(s):
        """What the page has to know of a head after a portrait: whose skin it wears and its own colour, how the lids lie round the pupil (mm), where the lips meet."""
        if s.worn is None: return {}
        A = face_shape.at(s.F.up); return dict(head=s.name, tone=np.array(TONES[s.name]), lids=s.worn["lids"][0], mouth=np.array([A[[13, 14], 1].mean() + s.lift, A[[13, 14], 2].max()]))
    def save(s, path):
        F = s.F; up = np.array([0, s.lift, 0]); d = {}
        for lod, out in s.res.items():
            o = np.cumsum([0] + [len(q["v"]) for q in out]); d.update({f"{lod}_pos": np.concatenate([q["v"] for q in out]) + up, f"{lod}_nor": np.concatenate([q["n"] for q in out]), f"{lod}_uv": np.concatenate([q["uv"] for q in out]), f"{lod}_col": np.concatenate([q["c"] for q in out]), f"{lod}_ao": np.concatenate([q["ao"] for q in out]), f"{lod}_w": np.concatenate([q["w"] for q in out]), f"{lod}_idx": np.concatenate([q["t"] + b for q, b in zip(out, o)]), f"{lod}_kind": np.concatenate([np.full(len(q["v"]), KINDS.index(q["kind"])) for q in out]), f"{lod}_slot": np.concatenate([np.full(len(q["v"]), q["slot"]) for q in out])})
        e = s.S["hair"]; hy = float(s.hd.eye[1]); np.savez_compressed(path, J=F.joints + up, G=F.turned, at=F.sat + up, seat=F.seat + s.lift, man=s.man, bases=np.array(s.base), tips=F.tips + up, hands=F.palms + up, eye=float(F.eye[1] + s.lift), eyes=np.r_[F.eye + up, F.eye_r], tall=float(F.up[:N, 1].max() + s.lift), lift=s.lift, look=np.array([s.S.get("beard", 0), s.S.get("stubble", 0), s.S.get("age", 0), 0.]), fur=s.hd.lies + np.r_[up, np.zeros(8)], **s.portrait(), **d); print(s.name, s.how, {l: int(sum(len(q["t"]) for q in o)) for l, o in s.res.items()}, flush=True)
def ringed(w, v, neck, a, b): d, i = neck[0].query(v, 3); q = 1 / (d ** 2 + 1e-6); r = (neck[1][i] * q[..., None]).sum(1) / q.sum(1, keepdims=True); c = smooth(b, a, d[:, 0])[:, None]; return w * (1 - c) + r * c
ARMS = json.load(open(__file__.rsplit("/", 1)[0] + "/folk_arms.json"))
THIN = [None]; FAR = (.2, .1, .3)
def ask(t, v, a, k, stay, n, even):
    """The program that thins out (thin.mjs), kept running: triangles, points, what each point has and how much that counts, who stays, how many triangles."""
    if THIN[0] is None: THIN[0] = subprocess.Popen(["node", __file__.rsplit("/", 1)[0] + "/thin.mjs"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    q = THIN[0]; q.stdin.write(np.array([t.size, len(v), a.shape[1], n * 3, even, 10 ** 6], "<u4").tobytes() + np.asarray(k, "<f4").tobytes() + t.astype("<u4").tobytes() + v.astype("<f4").tobytes() + a.astype("<f4").tobytes() + stay.astype("<u4").tobytes()); q.stdin.flush()
    read = lambda m, t_: np.frombuffer(q.stdout.read(m * 4), t_); m = int(read(1, "<u4")[0]); return read(m, "<u4").astype(int).reshape(-1, 3), read(v.size, "<f4").astype(float).reshape(-1, 3), read(a.size, "<f4").astype(float).reshape(a.shape)
def thin(p, n, far=False):
    """A piece with at most `n` triangles, its picture's seams kept; triangles of an even size, more of them where things bend; what each point had is found again on the piece as it was."""
    if not np.isfinite(p["v"]).all(): raise SystemExit(f"broken points in a piece of {p['kind']}")
    key, t = {}, []
    for j, q in enumerate(p["f"]):
        u = p["fuv"][j] if p["fuv"] is not None else [p["uv"][i] for i in q] if p["uv"] is not None else [(0, 0)] * len(q); c = [key.setdefault((int(i), round(float(x[0]), 4), round(float(x[1]), 4)), len(key)) for i, x in zip(q, u)]; t += [(c[0], c[i], c[i + 1]) for i in range(1, len(c) - 1) if len({int(q[0]), int(q[i]), int(q[i + 1])}) == 3]
    ks = np.array(list(key)); vi = ks[:, 0].astype(int); uv = ks[:, 1:]; t = np.array(t); V = p["v"][vi]; f0 = ql_tris(p["f"]); N0 = p["normal"] if p["normal"] is not None else tri_normals(p["v"], f0); N0 = N0 / (np.linalg.norm(N0, axis=1, keepdims=True) + 1e-12); ao0 = np.broadcast_to(np.asarray(p["ao"], float), len(p["v"])); W0 = p["w"]; X, U = V, uv
    if n < len(t):
        own = np.where(W0.max(0) > .05)[0]; own = own[np.argsort(-W0[:, own].sum(0))][:20]; face = p.get("last") is not None; stay = np.zeros(len(V), int)  # (a face's own shape counts most, elsewhere how things bend)
        if p.get("seam") is not None and not far: stay = np.asarray(p["seam" if n > 2500 else "hold"])[vi].astype(int)  # (what is to stay as it is: where two pieces meet, on computers also what lies along a collar, lids and lips)
        if face and n > 2500: stay = np.maximum(stay, np.asarray(p["last"])[vi] > .25)
        row = p.get("row"); more = np.zeros((len(V), 0)) if row is None or far else np.asarray(row)[vi][:, None]  # (an edge stays an edge: it is thinned along itself)
        t, X, A = ask(t, V, np.c_[N0[vi], uv, W0[vi][:, own], more], [FAR[0]] * 3 + [FAR[1]] * 2 + [FAR[2]] * len(own) if far else [1. if face else .5] * 3 + [.5] * 2 + [1. if face else 2.] * len(own) + [3.] * more.shape[1], stay, n, 0 if face or far else 1); U = A[:, 3:5]
    use = np.unique(t); back = np.full(len(V), -1); back[use] = np.arange(len(use)); j = vi[use]; x = X[use].copy(); o = dict(v=x, t=back[t], n=N0[j].copy(), uv=U[use], c=p["c"][j].copy(), w=W0[j].copy(), ao=ao0[j].copy()); mv = np.where(np.linalg.norm(x - V[use], axis=1) > 1e-6)[0]
    if len(mv):
        T = BVHTree.FromPolygons([tuple(q) for q in p["v"]], f0.tolist())
        for i in mv:  # (a point that has moved: beside where it stands now, on the side it looks to)
            h = min(T.find_nearest_range(tuple(x[i]), .02) or [T.find_nearest(tuple(x[i]))], key=lambda q: q[3] + .012 * (1 - float(np.dot(np.array(q[1]), A[use[i], :3]) / (np.linalg.norm(A[use[i], :3]) + 1e-9)))); q = f0[h[2]]; a, b, c = p["v"][q]; e1, e2, y = b - a, c - a, np.array(h[0]) - a; d11, d12, d22 = e1 @ e1, e1 @ e2, e2 @ e2; dn = d11 * d22 - d12 * d12 + 1e-20; g, k = (d22 * (y @ e1) - d12 * (y @ e2)) / dn, (d11 * (y @ e2) - d12 * (y @ e1)) / dn; u = np.clip([1 - g - k, g, k], 0, 1); u /= u.sum(); o["w"][i], o["n"][i], o["c"][i], o["ao"][i] = u @ W0[q], u @ N0[q], u @ p["c"][q], u @ ao0[q]
        o["n"] /= np.linalg.norm(o["n"], axis=1, keepdims=True) + 1e-12
    return o
def ql_tris(f): return np.array([(q[0], q[i], q[i + 1]) for q in (list(dict.fromkeys(int(i) for i in x)) for x in f) for i in range(1, len(q) - 1)], int).reshape(-1, 3)
def tri_normals(v, t): n = np.zeros_like(v); c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); [np.add.at(n, t[:, i], c) for i in range(3)]; return n
if __name__ == "__main__":
    WORK, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); KEEP[0] = os.environ.get("FOLK_KEEP", WORK + "/keep"); sheet = Sheet(WORK + "/template.npz")
    for a in sys.argv[3:] or list(FOLK):
        w, _, how = a.partition(":")
        for h in ([how] if how else ["up", "sit"]): t = time.time(); Person(w, h, sheet).finish().save(f"{OUT}/{w}-{h}.npz"); print(w, h, round(time.time() - t), "s", flush=True)
