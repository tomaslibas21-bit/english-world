"""What grows and hangs in one cell of the grotto and where: python3 dress.py CELL -> dir/dress-CELL.json (lists of numbers
for the game, src/game/real/grotto/dress.ts; "glow": what shines, for bake.py)."""
import json, math, sys, numpy as np
import cave as G
i = int(sys.argv[1]); R = np.random.default_rng(700 + i); u = lambda a, b: float(R.uniform(a, b)); prims = G.furnish(); G.place(prims); d = np.load(f"{G.TMP}/cell-{i}.npz"); V, F, N, M = d["V"], d["F"], d["N"], d["M"]; P = G.P; ch = P["chambers"][i]
T = V[F]; ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); cdf = np.cumsum(ar.astype(np.float64)); cdf /= cdf[-1]
def spots(n):
    """Places all over the skin: where, which way it faces, what it is made of."""
    k = np.searchsorted(cdf, R.random(n)); a, b = R.random(n), R.random(n); s = a + b > 1; a[s], b[s] = 1 - a[s], 1 - b[s]; w = np.stack([1 - a - b, a, b], -1)[..., None]; q = N[F[k]] * w; nn = q.sum(1); return (T[k] * w).sum(1), nn / np.linalg.norm(nn, axis=1, keepdims=True), (M[F[k]] * w).sum(1)
out = {k: [] for k in ("root", "vine", "fern", "mush", "straw", "lily", "leaf", "crystal", "worm", "tuft", "bloom", "dot")}; glow = []; r3 = lambda *a: [round(float(x), 3) for x in a]
eyes = [e for e in G.EYES if G.cell_of(e[0], e[1]) == i]; stones = [(s["x"], s["z"]) for s in G.STONES]; free = lambda x, z, s=1.5, st=1.3: G.pathd(x, z) > s and all(math.hypot(x - a, z - b) > st for a, b in stones) and all(math.hypot(x - g["x"], z - g["z"]) > g["w"] / 2 + .9 for g in P["gates"]) and all(math.hypot(x - a["x"], z - a["z"]) > 1.1 for a in P["aluxes"])
shore = lambda x, z: min(((math.hypot((x - p["x"]) / p["rx"], (z - p["z"]) / p["rz"]) - 1) * min(p["rx"], p["rz"]) for p in P["pools"] if not p.get("deck")), default=99)
light = lambda x, y, z: max((1 - math.hypot(x - (e[0] + G.SUN[0] * (e[3] - y)), z - (e[1] + G.SUN[1] * (e[3] - y))) / (e[2] * 2.3 + 1.5) for e in eyes), default=-1)
heart = i == 4; garden = i == 1
# ---- ferns and tufts: in the light, by the water, on ledges near the openings
Q, NN, MM = spots(90000); seeds = []
for p, n, m in zip(Q, NN, MM):  # (they grow in families: first where a family is, then its members round it)
    x, y, z = p; s = shore(x, z); l = light(x, y, z); ins = G.inside(x, z); trunk = min(math.hypot(x - t["x"], z - t["z"]) - t["r"] for t in P["trees"])
    if m[7] > .1 or n[1] < -.35 or not free(x, z) or m[4] > .4 or (y < .6 and s < .08): continue
    k = 0.
    if y < 1.2: k = (.5 if .1 < s < .9 else 0) + (.35 if ins < .5 else 0) + (.5 if .2 < trunk < 1.3 else 0); k *= .35 + 1.2 * max(0, l + .25)
    elif y < 5: k = (.05 + .4 * max(0, l + .2)) * (n[1] > .1)
    else: k = .55 * max(0, l + .35) if y > ch["ceil"] - 2.5 else .06 * max(0, l + .3) * (n[1] > 0)
    if garden: k = k * 1.2 + .05 * (ins < 1.2)
    if R.random() < k * .5 and not any(np.hypot(*(p - q)[[0, 2]]) < 1.0 and abs(p[1] - q[1]) < 1 for q, _ in seeds): seeds.append((p, k))
R.shuffle(seeds); seeds = seeds[:75 if garden else 60]; tree = [(q[0][0], q[0][2]) for q in seeds]
for p0, k0 in seeds:
    near = np.flatnonzero(np.linalg.norm(Q - p0, axis=1) < .95); R.shuffle(near); big = u(.55, 1.15); c = 0
    for j in near[:int(u(4, 14))]:
        p, n, m = Q[j], NN[j], MM[j]; x, y, z = p; e = float(np.linalg.norm(p - p0))
        if m[7] > .1 or not free(x, z, 1.55) or m[4] > .4 or n[1] < -.4 or (y < .6 and shore(x, z) < .05): continue
        if R.random() < .62: out["fern"].append(r3(*p, *n, big * u(.35, 1.) * (1.1 - .5 * e), u(0, 6.28)))
        else: out["tuft"].append(r3(*p, *n, u(.14, .34), u(0, 6.28)))
cap = 330 if garden else 260
for k in ("fern", "tuft"): R.shuffle(out[k]); out[k] = out[k][:cap]
# ---- roots that have found the roof's cracks and hang down to the water: most in the garden, and through every opening
def hang(x, z, lo, L, r):
    ys = np.arange(2.5, 22, .1); q = G.field(np.stack([np.full_like(ys, x), ys, np.full_like(ys, z)], -1)); k = np.argmax(q < 0)
    if q[k] >= 0 or k == 0: return
    y = float(ys[k]); L = min(L, y - lo); L > .6 and out["root"].append(r3(x, y + .1, z, L, r, u(0, 99)))
nr = {0: 90, 1: 300, 2: 120, 3: 40, 4: 120}[i]
for c in range(18 if not garden else 40):
    a, k = u(0, 6.28), math.sqrt(u(0, 1)) * .9; cx, cz = ch["x"] + math.cos(a) * k * ch["rx"], ch["z"] + math.sin(a) * k * ch["rz"]
    for j in range(int(nr / (18 if not garden else 40))):
        x, z = cx + float(R.normal(0, .55)), cz + float(R.normal(0, .55)); q = G.inside(x, z)
        if q < .3: continue
        hang(x, z, 3.1 if q > .9 and G.pathd(x, z) < 2 else (.05 if G.shore(x, z) < 0 else 2.4) if hasattr(G, "shore") else (.0 if shore(x, z) < -.2 else 2.6), u(.8, 3) * (2.2 if R.random() < .3 else 1), u(.010, .034))
for ex, ez, er, ey in eyes:
    n = int(10 + er * 13)
    for j in range(n):
        a = u(0, 6.28); h = u(.5, 4.8); cx, cz = ex - G.SUN[0] * h * .75, ez - G.SUN[1] * h * .75; rr = None
        for t in np.arange(er * .3, er * 1.9, .06):
            if G.field([(cx + math.cos(a) * t, ey + h, cz + math.sin(a) * t)])[0] < .03: rr = t; break
        if rr is None: continue
        L = u(1.5, 6) if R.random() < .7 else u(6, 11); L = min(L, ey + h - 3.4) if er > 1 else min(L, 3.); (out["vine"] if j % 3 == 0 and er > 1 else out["root"]).append(r3(cx + math.cos(a) * (rr - .04), ey + h, cz + math.sin(a) * (rr - .04), L, u(.012, .045), u(0, 99)))
# ---- soda straws and small dripstone in bands along the roof's cracks
Q, NN, MM = spots(30000)
for p, n, m in zip(Q, NN, MM):
    if n[1] > -.75 or m[3] > .3 or p[1] < 3: continue
    x, y, z = p; q = abs(math.sin(x * .8 + z * .45 + 1.7 * math.sin(z * .21 + i))) 
    if q < .16 and R.random() < .8: L = u(.10, .5) * (2 if R.random() < .1 else 1); y - L > 2.9 and out["straw"].append(r3(x, y + .02, z, L, u(.010, .024)))
R.shuffle(out["straw"]); out["straw"] = out["straw"][:900]
# ---- mushrooms that shine: clumps on the damp foot of the walls, on roots, more of them where it is dark
# (first the ways between the halls: a clump every few steps, left and right, or one would walk in the dark)
def clump(p, n, c, k, e):
    for j in range(k):
        a, rr = u(0, 6.28), .06 + .5 * u(0, 1) ** 1.6; t = np.cross(n, (0, 0, 1.)); t /= np.linalg.norm(t) + 1e-6; b = np.cross(n, t); q = p + t * math.cos(a) * rr + b * math.sin(a) * rr
        for _ in range(6): f = G.field([q])[0]; g = np.array([G.field([q + e_])[0] - G.field([q - e_])[0] for e_ in np.eye(3) * .02]) / .04; q = q - g * f / max(.3, float(g @ g))
        g /= np.linalg.norm(g) + 1e-6; s = u(.35, 1.2) * (1 - rr * .7); out["mush"].append(r3(*q, *g, s, c, u(0, 6.28)))
    glow.append([*r3(*(p + n * .16)), .16, .07, list(COL[c]), round(k * e, 2)])
COL = [(.20, .95, .85), (.25, .70, 1.0), (.42, 1.0, .50), (1.0, .72, .30), (.95, .50, .85)]; want = {0: 13, 1: 34, 2: 14, 3: 9, 4: 14}[i]; Q, NN, MM = spots(40000); made = []
for q in P["passages"][:5]:
    L = math.hypot(q["bx"] - q["ax"], q["bz"] - q["az"]); m_ = int(L / 3.4); nx, nz = -(q["bz"] - q["az"]) / L, (q["bx"] - q["ax"]) / L
    for j in range(m_ + 1):
        t = (j + .5) / (m_ + 1); s_ = 1 if j % 2 else -1; x, z = q["ax"] + (q["bx"] - q["ax"]) * t + nx * s_ * (q["w"] / 2 - .35), q["az"] + (q["bz"] - q["az"]) * t + nz * s_ * (q["w"] / 2 - .35)
        if G.cell_of(x, z) != i or shore(x, z) < .2 or (i == 0 and z > -10 and z < 3 and x > 0): continue
        near = np.flatnonzero((np.hypot(Q[:, 0] - x, Q[:, 2] - z) < .8) & (NN[:, 1] > .25) & (Q[:, 1] < 1.3) & (MM[:, 7] < .1))
        if len(near) == 0 or not free(Q[near[0]][0], Q[near[0]][2], 1.5, .5): continue
        p = Q[near[0]]; made.append(p); clump(p, NN[near[0]], int(R.choice(3)), int(u(6, 10)), .14 if i == 0 else .34)
for p, n, m in zip(Q, NN, MM):
    if len(made) >= want: break
    x, y, z = p; ins = G.inside(x, z); onroot = m[3] > .6 and garden and y < 3.2
    if m[7] > .1 or (n[1] < .3 and not onroot) or (not onroot and not (ins < 1.0 or garden)) or y > (3.4 if onroot else 1.6) or not free(x, z, 1.7, .9) or light(x, y, z) > .25 or shore(x, z) < .1: continue
    if any(np.hypot(*(p - q)[[0, 2]]) < (1.6 if garden else 3.4) for q in made) or (garden and R.random() < .5 and not onroot): continue
    made.append(p); c = int(R.choice(5, p=[.46, .26, .18, .08, .02] if not heart else [.35, .2, .1, .15, .2])); k = int(u(6, 15)); near = np.flatnonzero(np.linalg.norm(Q - p, axis=1) < .75); 
    for j in range(k):
        # (each a little way off on the same ground)
        a, rr = u(0, 6.28), .06 + .5 * u(0, 1) ** 1.6; t = np.cross(n, (0, 0, 1.)); t /= np.linalg.norm(t) + 1e-6; b = np.cross(n, t); q = p + t * math.cos(a) * rr + b * math.sin(a) * rr
        for _ in range(6): f = G.field([q])[0]; g = np.array([G.field([q + e])[0] - G.field([q - e])[0] for e in np.eye(3) * .02]) / .04; q = q - g * f / max(.3, float(g @ g))
        g /= np.linalg.norm(g) + 1e-6; s = u(.35, 1.25) * (1 - rr * .7); out["mush"].append(r3(*q, *g, s, c, u(0, 6.28)))
    glow.append([*r3(*(p + n * .16)), .16, .07, list(COL[c]), round(k * (.16 if i == 0 else .30), 2)])
# ---- lilies on the still water
for p in P["pools"]:
    if p.get("deck") or G.cell_of(p["x"], p["z"]) != i or p["rx"] < 2.5: continue
    for j in range(int(5 + p["rx"] * 2.2)):
        a, k = u(0, 6.28), u(.3, .9); x, z = p["x"] + math.cos(a) * p["rx"] * k, p["z"] + math.sin(a) * p["rz"] * k
        if p.get("ford") and (G.pathd(x, z) < 2.0 or math.hypot(x - P["island"]["x"], z - P["island"]["z"]) < P["island"]["r"] + 1.6 or abs(x - p["x"]) < 1.5): continue
        if P["bridge"]["x0"] - 1 < x < P["bridge"]["x1"] + 1 and abs(z + 101.4) < 3 or G.field([(x, -.05, z)])[0] < .25: continue
        for q in range(int(u(1, 4))): xx, zz = x + u(-.5, .5) * (q > 0), z + u(-.5, .5) * (q > 0); fl = 1 if q == 0 and R.random() < .5 else 0; out["lily"].append(r3(xx, zz, u(.15, .34), u(0, 6.28), fl, int(u(0, 3.99))))
# ---- crystals: where the game's plan has them, a few long ones leaning out of a nest of short ones, small nests on the walls
CRY = [(.70, .52, 1.0), (.42, .80, 1.0), (.95, .62, .90), (.55, 1.0, .84)]
if i == 3:
    def nest(x, y, z, n, s, c, k):
        t = np.cross(n, (.3, .1, 1.)); t /= np.linalg.norm(t); b = np.cross(n, t)
        for j in range(k):
            a, big = u(0, 6.28), j < 3; ln = u(.12, .55) if big else u(.4, 1.1); d = n + (t * math.cos(a) + b * math.sin(a)) * ln; d /= np.linalg.norm(d); r = u(.0, .16) if big else u(.1, .42); h = s * (u(.9, 1.7) if big else u(.22, .7)); q = np.array([x, y, z]) + (t * math.cos(a) + b * math.sin(a)) * r * min(s, 1) - n * .1; out["crystal"].append(r3(*q, *d, h, h * u(.085, .13) + .02, c, u(0, 6.28)))
        glow.append([*r3(*(np.array([x, y, z]) + n * s * .55)), .2 * s, .45 * s, list(CRY[c]), 2.2])
    for c in P["circles"]:
        if c["r"] == .5: nest(c["x"], 0, c["z"], np.array([0, 1., 0]), u(.75, 1.35), int(R.integers(4)), 16)
    Q, NN, MM = spots(9000); q0 = []
    for p, n, m in zip(Q, NN, MM):
        if len(q0) < 34 and m[7] < .1 and p[1] > .4 and p[1] < 8 and free(p[0], p[2], 2.2) and all(np.linalg.norm(p - q) > 2.0 for q in q0) and abs(n[1]) < .8: q0.append(p); nest(*p, n, u(.25, .6), int(R.integers(4)), 9)
    # glow-worms: points of light all over the roof, and their threads with drops on them
    Q, NN, MM = spots(40000)
    for p, n, m in zip(Q, NN, MM):
        if n[1] < -.3 and p[1] > 4.2 and len(out["dot"]) < 1500: out["dot"].append(r3(*(p + n * .03), u(.4, 1.3)))
        if n[1] < -.75 and p[1] > 5.5 and R.random() < .10 and len(out["worm"]) < 260: L = min(p[1] - 3.2, u(.5, 1.6) * (2.4 if R.random() < .15 else 1)); out["worm"].append(r3(*p, L, u(0, 99)))
    for q in out["dot"][::5]: glow.append([q[0], q[1] - .35, q[2], .07, .07, [.35, .85, 1.0], .35])
# ---- the Yaxche's flowers: strands of them hang from its boughs over the lake
if i == 4:
    t = P["trees"][1]
    for j in range(74):
        a, dd = u(0, 6.28), 2.4 + u(0, 1) ** .8 * 6.4; x, z = t["x"] + math.cos(a) * dd, t["z"] + math.sin(a) * dd; out["bloom"].append(r3(x, 6.6 + u(0, 2.6), z, u(1.6, 4.6), u(0, 99)))
    for j in range(14): a = j / 14 * 6.28; glow.append([*r3(t["x"] + math.cos(a) * 5.2, 6.2, t["z"] + math.sin(a) * 5.2), .3, .5, [1.0, .74, .80], .8])
# ---- leaves: the crowns of the two great trees
for c, f, q in G.BOUGHS:
    if c != i: continue
    out["leaf"].append(r3(*q, .75 if c == 0 else 1.05, f))
json.dump({"glow": glow, **out}, open(f"{G.TMP}/dress-{i}.json", "w")); print("dress", {k: len(v) for k, v in out.items()}, "glows", len(glow))
