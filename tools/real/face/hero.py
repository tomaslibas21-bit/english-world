"""The two main characters' heads after their target pictures, round by round: draws them from the pictures' own cameras (ours.mjs), asks shape.py
how the head has to move, adds that to tools/real/face/<who>.npz (which hero_face.py takes up) and builds the body again.
   EVEN=1: evens the head out after every round (see even); with 0 ROUNDS: only that, and measures it once more
   python3 hero.py man|woman ROUNDS WORK_DIR BODY_DIR MOCAP_DIR TARGET_DIRS          (the first of them, with : between, that has <who>-front.png, <who>-3q.png; REAL_PORT: where the page runs)"""
import sys, os, json, subprocess, gzip, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + "/.."]
who, rounds, work, body, mocap, target = sys.argv[1], int(sys.argv[2]), *sys.argv[3:7]; ROOT = os.path.abspath(HERE + "/../../.."); OUT = ROOT + "/public/real"; os.makedirs(work, exist_ok=True)
from hero_face import N_, NB, BASE_F, MIR, target as push_, group  # noqa
from human import BASE_G, BASE_V  # noqa
body_f = [q for q, g in zip(BASE_F, BASE_G) if g == "body"]
import shape
from lib import *
HAND = json.load(open(f"{HERE}/{who}-points.json")) if os.path.exists(f"{HERE}/{who}-points.json") else {}
def info(): raw = gzip.decompress(open(f"{OUT}/hero-{who}.bin", "rb").read()); n = int.from_bytes(raw[:4], "little"); return json.loads(raw[4:4 + n])
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def head():
    Z = np.load(f"{body}/{who}-body.npz", allow_pickle=True); P = Z["P"][:N_].astype(float); W = Z["W"]; names = [str(x) for x in Z["names"]]; hw = W[:N_, names.index("head")]; I = info(); g = group("helper-l-eye"); E = Z["P"][g]; c = (E.max(0) + E.min(0)) / 2; lift = np.array(I["eye"]["l"]["c"]) - c; V = P + lift
    ey, ez = I["eye"]["l"]["c"][1], I["eye"]["l"]["c"][2] + .0144; q = (V - [0, ey, ez]) * 1000; ear = np.maximum(*[np.linalg.norm(push_(f"ears/{x}-ear-wing-incr")[:N_], axis=1) * 100 for x in "lr"])
    w = smooth(0, .3, hw) * smooth(-190, -135, q[:, 2]) * smooth(112, 84, q[:, 1]) * smooth(-142, -116, q[:, 1]); w = np.maximum(w, smooth(.3, 2., ear) * smooth(0, .3, hw)); return V, w, lift, I
def views():
    """Where the target pictures were taken from, roughly: 1.5 m away (hero's own scales, as measured by hand)."""
    K = {"man": dict(front=(1.95, 353.2, 260, 678, 674), q=(1.93, 415, 258, 678, 674, 39.4)), "woman": dict(front=(1.97, 354.5, 243, 678, 676), q=(1.95, 428, 240, 678, 676, 45.6))}[who]; I = info(); ey, zc = I["eye"]["l"]["c"][1], I["eye"]["l"]["c"][2] + .0144 * 1; d = 1.5; L = []
    k, px, py, w, h = K["front"]; fov = np.degrees(np.arctan(h / 2 / k / 1000 / d) * 2); y = ey - (h / 2 - py) / k / 1000; x = -(px - w / 2) / k / 1000; L.append(dict(name="front", cam=[x, y, zc + d], look=[x, y, 0], up=[0, 1, 0], fov=fov, w=w, h=h))
    k, px, py, w, h, off = K["q"]; fov = np.degrees(np.arctan(h / 2 / k / 1000 / d) * 2); y = ey - (h / 2 - py) / k / 1000; a = np.radians(30); m = [-np.cos(a) * off / 1000, 0, zc - np.sin(a) * off / 1000]; L.append(dict(name="3q", cam=[m[0] - np.sin(a) * d, y, m[2] + np.cos(a) * d], look=[m[0], y, m[2]], up=[0, 1, 0], fov=fov, w=w, h=h))
    if HAND.get("mouth"): L.append({**L[0], "name": "front-mouth"})
    if HAND.get("side"): L.append(dict(name="side", cam=[-d * np.cos(.18), ey - .05, zc - .04 + d * np.sin(.18)], look=[0, ey - .05, zc - .04], up=[0, 1, 0], fov=float(np.degrees(np.arctan(1402 / 2 / 6.45 / 1000 / d) * 2)), w=1122, h=1402))
    return L
def draw(V, *flags):
    # (drawn at most 900 points high: the finder looks at 192)
    f = f"{work}/{who}-views.json"; json.dump([{**v, "w": int(v["w"] * min(1, 900 / v["h"])), "h": int(v["h"] * min(1, 900 / v["h"]))} for v in V if v["name"] != "side"], open(f, "w")); subprocess.run(["node", HERE + "/ours.mjs", work, who, f, *flags], check=True)
def build():
    for a in (["hero_body.py", who, body], ["hero_pack.py", who, body, mocap, OUT]): subprocess.run([sys.executable, "-W", "ignore", f"{HERE}/../{a[0]}", *a[1:]], check=True, stdout=subprocess.DEVNULL)
def features(I, views_, places, step=1.0):
    """Lids, eyeballs and lips as the pictures have them, as numbers for hero_face.py (mm): what the points say ours lacks, added to what ours was built with."""
    from scipy.optimize import least_squares; import hero_face as HF; F0 = HF.face(who); J = {}; fr = [i for i, v in enumerate(views_) if v["name"].startswith("front")]; V = np.array([I["eye"]["l"]["c"], I["eye"]["r"]["c"]])
    for vi in fr:
        X, ok, w, cam, t, d, e = places[vi]; s = cam["f"] / np.linalg.norm(X - cam["eye"], axis=1); mv = (d[:, :1] * cam["rot"][0] - d[:, 1:] * cam["rot"][1]) / s[:, None] * 1000  # (mm, in the head's room)
        if vi != fr[0]: continue
        img = cv2.imread(views_[vi]["target"])
        for sd, sg, k in (("l", 1, "left"), ("r", -1, "right")):
            F = {**F0, **F0.get(k, {})}; c = np.array(I["eye"][sd]["c"]); r = I["eye"][sd]["r"]; at = project(cam, c + [0, 0, r]); px = cam["f"] / np.linalg.norm(c - cam["eye"]); q, rad = iris(img, at, .0057 * px); g = (q - at) / px * 1000; ball = np.array(F["ball"], float) + [sg * g[0] * step, -g[1] * step, 0]; c1 = c * 1000 + [g[0] * step, -g[1] * step, 0]; print(f"  {k} eye: iris {rad / px * 1000:.2f} mm wide from its middle, off by {np.round(g, 2)}")
            N = EYES[sd]; ec = lambda i: ((X[i] - c) * 1000 * [sg, 1, 1])[:2]; en = lambda i: ((X[i] * 1000 + mv[i] * step - c1) * [sg, 1, 1])[:2]; f = lambda P, x, up: _lid(P, x, up); p0 = np.r_[F["inner"], F["outer"], F["top"], F["low"]]
            goal = [(up, en(i)[0], en(i)[1] - (ec(i)[1] - f(p0, ec(i)[0], up))) for up, ids in ((1, N["up"]), (0, N["low"])) for i in ids]; ci, co = en(N["inn"]) - (ec(N["inn"]) - p0[:2]), en(N["out"]) - (ec(N["out"]) - p0[2:4])
            if "lids" in HAND: p0 = (lambda D: np.r_[D["inner"], D["outer"], D["top"], D["low"]])({**HF.FACE[who], **HF.FACE[who].get(k, {})}); h = HAND["lids"][k]; up_, lo_ = .1, .3; goal = [(1, x, y - up_) for x, y in h["up"]] + [(0, x, y - lo_) for x, y in h["low"]]; ci, co = np.array(h["inner"]) + [0, -.9], np.array(h["outer"]) + [.5, 0]  # (what is seen of the lids' edges lies a little inside of the lines hero_face.py draws)
            res = lambda p: np.r_[(p[:2] - ci) * .7, (p[2:4] - co) * .7, [f(p, x, up) - y for up, x, y in goal], (p - p0) * [.1, .1, .1, .1, .05, 4, 1.5, .05, 4, 1.5]]; p = least_squares(res, p0, bounds=(p0 - [5, 4, 5, 4, 3, .2, .35, 3, .2, .35], p0 + [5, 4, 5, 4, 3, .2, .35, 3, .2, .35])).x.round(3).tolist(); print(f"    lids: inner {p[0:2]} outer {p[2:4]} top {p[4:7]} low {p[7:10]}  before {np.round(p0, 2).tolist()}"); J[k] = dict(inner=p[:2], outer=p[2:4], top=p[4:7], low=p[7:10], ball=ball.round(3).tolist())
            if "crease" in F: J[k]["crease"] = list(F["crease"])
    # the lips straight from the pictures: their points on our head's lips, in mm from where the lips meet in the middle; two pictures: a share of each (HAND["mouth"]["weight"] against 1)
    L0 = F0["lips"]; J["lips"] = {}; got = {"l": [], "r": []}
    for vi in fr:
        X, ok, w, cam, t, d, e = places[vi]; s = cam["f"] / np.linalg.norm(X - cam["eye"], axis=1); at = X * 1000 + (d[:, :1] * cam["rot"][0] - d[:, 1:] * cam["rot"][1]) / s[:, None] * 1000; x0 = at[[0, 13, 14, 17], 0].mean(); y0 = at[[13, 14], 1].mean()
        for sd, sg in (("l", 1), ("r", -1)): M = MOUTH[sd]; q = lambda ids: np.array([[abs(at[i, 0] - x0) if i not in (0, 13, 14, 17) else 0, at[i, 1] - y0] for i in ids]); got[sd].append(dict(up=q(M["up"][::-1]), low=q(M["low"][::-1]), line=(q(M["iu"][::-1]) + q(M["il"][::-1])) / 2, end=(q([M["corner"]])[0] * .7 + q([M["inn"]])[0] * .3) + [.35, 0]))
    wt = [1., HAND.get("mouth", {}).get("weight", 1.)][:len(fr)]; wt = np.array(wt) / sum(wt[:len(fr)])
    for sd in ("l", "r"):
        g = {k: sum(q[k] * a for q, a in zip(got[sd], wt)) for k in ("up", "low", "line", "end")}; f3 = lambda T: [[round(float(x), 2), round(float(y), 2)] for x, y in T if x < g["end"][0] - .8]; L = L0[sd] if "l" in L0 else L0; J["lips"][sd] = dict(half=round(float(g["end"][0]), 2), corner=round(float(g["end"][1]), 2), upper=f3(g["up"]), lower=f3(g["low"]), line=f3(g["line"] * [1, 1]), full=list(L["full"])); q = J["lips"][sd]; print(f"  mouth {sd}: half {q['half']} corner {q['corner']} upper {q['upper']} lower {q['lower']} line {q['line']}")
    # (the corners a little more alike than the pictures have them: half a millimetre of a smile on one side only looks like a smirk)
    a, b = J["lips"]["l"], J["lips"]["r"]; m = (a["corner"] + b["corner"]) / 2
    for q in (a, b): k = m + (q["corner"] - m) * .4; f = lambda T: [[x, round(y + (k - q["corner"]) * (x / q["half"]) ** 2, 2)] for x, y in T]; q.update(upper=f(q["upper"]), lower=f(q["lower"]), line=f(q["line"])); q["corner"] = round(k, 2)
    return J
def lip_lines(V):
    """Our head's own lips, each quarter from the corner to the middle: their edge and where they meet, with the finder's numbers that lie on them."""
    from hero_face import mouth_lines, NB; R = mouth_lines()
    def halves(ring):
        on = set(ring); c = {s: max(ring, key=lambda v: V[v, 0] * s) for s in (1, -1)}; out = {}
        for s in (1, -1):
            for st in [j for j in NB[c[s]] if j in on]:
                q = [c[s], st]
                while abs(BASE_V[q[-1], 0]) > 1e-4:
                    n = [j for j in NB[q[-1]] if j in on and j not in q]
                    if not n: break
                    q.append(min(n, key=lambda j: abs(BASE_V[j, 0])))
                out[(s, V[q, 1].mean())] = q
        return {(s, u): (max if u else min)([(y, q) for (s2, y), q in out.items() if s2 == s], key=lambda t: t[0])[1] for s in (1, -1) for u in (True, False)}
    edge, meet = halves(R[3]), halves(R[8]); T = {}
    for sd, s in (("l", 1), ("r", -1)):
        M = MOUTH[sd]
        for ids, ring, u in (([M["corner"]] + M["up"], edge, True), ([M["corner"]] + M["low"], edge, False), ([M["inn"]] + M["iu"], meet, True), ([M["inn"]] + M["il"], meet, True)): T[(tuple(ids))] = V[ring[(s, u)]]  # (one sees the upper lip's lower edge: the lower lip goes on behind it)
    return T
def lip_known(V, t):
    """Where the finder's points of the lips lie on our head's own lines: at the same share of the way from the corner to the middle as in the picture (t: its points there)."""
    way = lambda p: np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; out = {}
    for ids, line in lip_lines(V).items():
        a = way(np.array([t[i] for i in ids])); b = way(line)
        for i, x in zip(ids, a / a[-1] * b[-1]): out[i] = np.array([np.interp(x, b, line[:, c]) for c in range(3)])
    return out
def lip_places(V):
    """Adds to the places file what is tied by hand: lids and nostrils."""
    f = f"{work}/{who}-move-places.npz"; P = dict(np.load(f))
    # the lids' edges as they were read by hand, on our head's own; and the nostrils' dark, on our head's own hollows
    from hero_face import rim, NOSTRIL; I = info(); C = {c["name"]: c for c in json.load(open(f"{work}/{who}-move-cameras.json"))}
    def add(nm, E): P[nm + "_n"] = np.r_[P[nm + "_n"], np.full(len(E), -3)]; P[nm + "_X"] = np.r_[P[nm + "_X"], [e[0] for e in E]]; P[nm + "_t"] = np.r_[P[nm + "_t"], [e[1] for e in E]]
    if "lids" in HAND and "front" in C:
        c = C["front"]; cam = look(c["cam"], c["look"], c["fov"], c["w"], c["h"], c["up"]); img = cv2.imread(next(p for p in [f"{q}/{who}-front.png" for q in target.split(":")] if os.path.exists(p))); E = []; eyes = np.isin(P["front_n"], EYES["l"]["up"] + EYES["l"]["low"] + EYES["r"]["up"] + EYES["r"]["low"] + [33, 133, 263, 362]); P.update({k: P[k][~eyes] for k in ("front_n", "front_X", "front_t")}); R = rim(V)
        for sd, sg, k in (("l", 1, "left"), ("r", -1, "right")):
            e, r = np.array(I["eye"][sd]["c"]), I["eye"][sd]["r"]; q = project(cam, e + [0, 0, r]); px = cam["f"] / np.linalg.norm(e + [0, 0, r] - cam["eye"]) / 1000; q, _ = iris(img, q, 5.8 * px); h = HAND["lids"][k]
            for edge in ("up", "low"): T = np.array([h["inner"]] + h[edge] + [h["outer"]]); L = V[R[sd][edge]]; t = np.linspace(0, 1, 11); x = (L[:, 0] - L[0, 0]) / (L[-1, 0] - L[0, 0]); g = (T[:, 0] - T[0, 0]) / (T[-1, 0] - T[0, 0]); from scipy.interpolate import PchipInterpolator as Pc; hy = Pc(g, T[:, 1])(t); E += [([np.interp(u, x, L[:, a]) for a in range(3)], q + np.array([sg * (T[0, 0] + (T[-1, 0] - T[0, 0]) * u), -y]) * px) for u, y in zip(t, hy)]
        add("front", E)
    for nm in ("front", "3q"):
        if nm not in C: continue
        c = C[nm]; cam = look(c["cam"], c["look"], c["fov"], c["w"], c["h"], c["up"]); img = cv2.imread(next(p for p in [f"{q}/{who}-{nm}.png" for q in target.split(":")] if os.path.exists(p))); g = cv2.GaussianBlur(img[:, :, :3].astype(np.float32) @ np.float32([.15, .55, .3]), (0, 0), 1.5); px = cam["f"] / 1500; b = P[nm + "_t"][np.where(P[nm + "_n"] == 2)[0][0]]; E = []
        for s in (1, -1) if nm == "front" else (-1,):
            ring = [v for i, w_ in NOSTRIL.items() if w_ < 1 for v in (i, int(MIR[i])) if V[v, 0] * s > 0]; wide = sorted({j for v in ring for j in NB[v]} - set(ring)); X = (V[ring].mean(0) + V[wide].mean(0)) / 2; p = project(cam, X); y, x = np.mgrid[int(b[1] - 11 * px):int(b[1] + 3 * px), int(p[0] - 7 * px):int(p[0] + 7 * px)]; z = g[y, x]; m = z < z.min() + .22 * (np.median(z) - z.min())
            if m.sum() > 8 and z.min() < .55 * np.median(z): t = np.array([x[m].mean(), y[m].mean()]); E.append((X, t)); print(f"  {nm}: nostril {np.round((t - p) / px, 1)} mm from ours")
        if E: add(nm, E); near = (np.abs(P[nm + "_n"]) != 3) | (P[nm + "_n"] == -3); near &= ~(np.isin(P[nm + "_n"], [2, 97, 98, 326, 327, 99, 328, 60, 75, 290, 305, 20, 250, 79, 309, 166, 392, 59, 289, 238, 458, 239, 459, 241, 461, 242, 462, 141, 370, 94, 19, 125, 354])); P.update({nm + k: P[nm + k][near] for k in ("_n", "_X", "_t")})
    np.savez_compressed(f, **P)
def _lid(p, x, up):
    """The lids' curves as hero_face.py has them (Eye.lids): height at a place across."""
    from hero_face import bow; t = np.clip((x - p[0]) / (p[2] - p[0]), 0, 1); b = p[1] + (p[3] - p[1]) * t; mid = (p[1] + p[3]) / 2; q = p[4:7] if up else p[7:10]; return float(b + (q[0] - mid) * bow(t, q[1], q[2]))
def even(d, V, w):
    """The finder's points pull one by one: that leaves a head a little lopsided and rough between them. Nose and ears take the mean of both sides, the rest goes part of the way; then the
    shift is made smooth from point to point (lips and lids have their own lines in hero_face.py and stay). d: the shift in mm, V: the head's points."""
    I = info(); q = V * 1000 - np.array([0, I["eye"]["l"]["c"][1], 0]) * 1000; x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; front = z[w > .5].max(); ear = np.maximum(*[np.linalg.norm(push_(f"ears/{k}-ear-wing-incr")[:N_], axis=1) * 100 for k in "lr"]); ear = smooth(.1, .8, ear)
    nose = smooth(25, 18, x) * smooth(-58, -51, y) * smooth(12, 4, y) * smooth(front - 48, front - 36, z); line = lambda P, y0, y1, a, b: smooth(y0 - 9, y0, y) * smooth(y1 + 7, y1, y) * smooth(b, a, x) * smooth(front - 48, front - 36, z)
    J = json.load(open(f"{HERE}/{who}.json")) if os.path.exists(f"{HERE}/{who}.json") else {}; ym = -74 if who == "man" else -66; mouth = line(0, ym - 13, ym + 10, 26, 42) * (1 - .8 * nose); eyes = smooth(7, 13, x) * smooth(63, 45, x) * smooth(-24, -9, y) * smooth(27, 10, y) * (1 - nose);  # (wide, soft borders: a narrow one shows as a crease)
    keep = np.clip(1 - mouth - eyes, 0, 1)
    k = np.maximum(np.maximum(.9 * nose, ear), .55) * keep; m = np.stack([-d[MIR, 0], d[MIR, 1], d[MIR, 2]], 1); d = d * (1 - k[:, None] / 2) + m * k[:, None] / 2
    nb = [np.array(sorted(NB[i]), int) if i in NB or not isinstance(NB, dict) else np.zeros(0, int) for i in range(N_)]; n = np.array([len(a) for a in nb]); at = np.repeat(np.arange(N_), n); to = np.concatenate(nb); lam = np.clip(np.maximum(np.maximum(nose, .8 * ear), .45), 0, 1) * keep * .55
    ok = n > 0
    for _ in range(9): g = np.zeros_like(d); np.add.at(g, at, d[to]); d = np.where(ok[:, None], d + lam[:, None] * (g / np.maximum(n, 1)[:, None] - d), d)
    return d
if __name__ == "__main__":
    if sys.argv[2] == "0" and os.environ.get("EVEN"): V, w, *_ = head(); p = f"{HERE}/{who}.npz"; np.savez_compressed(p, d=even(np.load(p)["d"].astype(float), V, w).astype(np.float16)); build()
    cams = views(); f = f"{work}/{who}-views-now.json"
    if os.path.exists(f): cams = json.load(open(f))
    for k in range(rounds + 1):
        draw(cams); V, w, lift, I = head(); np.savez(f"{work}/{who}-head.npz", V=V, F=np.array([list(q) if len(q) == 4 else list(q) + [q[2]] for q in body_f]), w=w, mir=MIR); pic = lambda n: next(p for p in [f"{q}/{who}-{n}.png" for q in target.split(":")] if os.path.exists(p)); vs = []
        for c in cams:
            v = dict(name=c["name"], camera=c)
            if c["name"] == "side": L = lip_lines(V); v.update(target=pic("side"), side=HAND["side"], weight=1., own={61: next(l for i, l in L.items() if i[0] == 61)[0]})
            elif c["name"] == "front-mouth": v.update(target=HAND["mouth"]["target"].replace("$", target.split(":")[-1]), ours=f"{work}/{who}-front-mouth.jpg", only="mouth", known=lip_known, weight=HAND["mouth"].get("weight", 1.))
            else: v.update(known=lip_known, target=pic(c["name"]), ours=f"{work}/{who}-{c['name']}.jpg")
            v.update({k: HAND[k][c["name"]] for k in ("ear", "ear_l") if c["name"] in HAND.get(k, {})}); vs.append(v)
        print("round", k); D, new, places = shape.solve(dict(head=f"{work}/{who}-head.npz", views=vs, out=f"{work}/{who}-move.npz", keep=[])); vs = [next(v for v in vs if v["name"] == n["name"]) for n in new]; J = features(I, vs, places); cams = [dict(name=n["name"], cam=n["cam"], look=n["look"], up=n["up"], fov=n["fov"], w=n["w"], h=n["h"]) for n in new]; json.dump(cams, open(f, "w"))
        lip_places(V)
        if k == rounds: break
        p = f"{HERE}/{who}.npz"; old = np.load(p)["d"].astype(float) if os.path.exists(p) else 0; new_ = old + D * 1000; np.savez_compressed(p, d=(even(new_, V, w) if os.environ.get("EVEN") else new_).astype(np.float16)); json.dump(J, open(f"{HERE}/{who}.json", "w")); build()
