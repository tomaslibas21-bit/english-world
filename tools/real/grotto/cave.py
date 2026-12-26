"""The grotto's shapes, from its plan (plan.mjs) and its rock (rock.c): what hangs and stands in each hall, and meshes of
each of its five cells (a hall with the ways to its gates). Used by shape.py and bake.py."""
import ctypes as C, json, math, numpy as np, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); TMP = os.environ.get("GROTTO", "/tmp/grotto"); sys.path.insert(0, f"{TMP}/py")
if not os.path.exists(f"{TMP}/rock.so") or os.path.getmtime(f"{TMP}/rock.so") < os.path.getmtime(f"{HERE}/rock.c"): subprocess.check_call(["gcc", "-O3", "-march=native", "-ffast-math", "-shared", "-fPIC", "-o", f"{TMP}/rock.so", f"{HERE}/rock.c", "-lm", "-lpthread"])
lib = C.CDLL(f"{TMP}/rock.so"); P = json.load(open(f"{TMP}/plan.json")); fp = lambda a: a.ctypes.data_as(C.POINTER(C.c_float)); A = lambda x: np.array(x, np.float32)
for n in ("inside", "roofY"): getattr(lib, n).restype = C.c_float; getattr(lib, n).argtypes = [C.c_float] * 2
inside, roofY = lib.inside, lib.roofY
# the way the sun comes in: metres it moves in x and z for each metre it falls
SUN = (0.25, 0.10)
# the openings to the day: x, z, radius, height they begin at (their own hall's roof)
EYES = [(P["eye"]["x"], P["eye"]["z"], 4.1), (P["eye2"]["x"], P["eye2"]["z"], 1.75), (-17, -62, .95), (-10.2, -69.5, .75), (-22.2, -58.6, .65), (-13, -99, 1.0), (2, -105, 1.15), (-2, -96, .7), (15, -139, .6), (6.4, -179, 2.2), (8, -172, .8), (3, -184.6, .8), (11, -183, .7)]
EYES = [(x, z, r, 0.) for x, z, r in EYES]; TALL = 5.6
# low ways out: the cave's mouth behind the water one came through, the cleft
TUN = [(0, 11, 0, 19.5, 2.1, -2.7, 1.05, 0), (8.6, -2.05, 13.6, -3.3, .42, -.1, 3.3, 0)]
GD = []
for g in [g for g in P["gates"] if g["id"][0] == "g"]:
    q = min(P["passages"], key=lambda p: math.hypot((p["ax"] + p["bx"]) / 2 - g["x"], (p["az"] + p["bz"]) / 2 - g["z"])); l = math.hypot(q["bx"] - q["ax"], q["bz"] - q["az"]); GD.append((g["x"], g["z"], (q["bx"] - q["ax"]) / l, (q["bz"] - q["az"]) / l))
def cell_of(x, z): return sum(((x - gx) * dx + (z - gz) * dz > 0).astype(int) if hasattr(x, "shape") else int((x - gx) * dx + (z - gz) * dz > 0) for gx, gz, dx, dz in GD)
BOX = [(-23, 23, -53, 21), (-34, 5, -90, -39), (-27, 16, -127, -76), (-6, 34, -162, -113), (-18, 30, -203, -149)]
def setup():
    a = [A([[c["x"], c["z"], c["rx"], c["rz"], c["ceil"]] for c in P["chambers"]]), A([[p["ax"], p["az"], p["bx"], p["bz"], p["w"]] for p in P["passages"]]), A([[p["x"], p["z"], p["rx"], p["rz"], bool(p.get("ford")), bool(p.get("deck"))] for p in P["pools"]]), A(P["sacbe"]), A(EYES)]; t = A(TUN); i = P["island"]
    lib.setup(*[v for q in a for v in (fp(q), len(q))], fp(A(SUN)), fp(A([i["x"], i["z"], i["r"]])), fp(t), len(t))
setup(); EYES = [(x, z, r, roofY(x, z) - .3) for x, z, r, _ in EYES]; setup() # (their height comes from the plan's own roof)
for x, z, i, r in P["check"]: assert abs(inside(x, z) - i) < 1e-2 and abs(roofY(x, z) - r) < 2e-2, (x, z, i, inside(x, z), r, roofY(x, z))
class Prim(C.Structure): _fields_ = [("type", C.c_int), ("mat", C.c_int), ("a", C.c_float * 3), ("b", C.c_float * 3), ("ra", C.c_float), ("rb", C.c_float), ("k", C.c_float), ("seed", C.c_float)]
def field(p, mats=False):
    p = np.ascontiguousarray(p, np.float32).reshape(-1, 3); d = np.zeros(len(p), np.float32); m = np.zeros((len(p), 8), np.float32) if mats else None; lib.eval(fp(p), fp(d), fp(m) if mats else None, C.c_long(len(p))); return (d, m) if mats else d
def pathd(x, z):
    d = 99.
    for (ax, az), (bx, bz) in zip(P["sacbe"], P["sacbe"][1:]): dx, dz = bx - ax, bz - az; t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = min(d, math.hypot(x - ax - dx * t, z - az - dz * t))
    return d
def pool(x, z, grow=0): return any(((x - p["x"]) / (p["rx"] + grow)) ** 2 + ((z - p["z"]) / (p["rz"] + grow)) ** 2 < 1 for p in P["pools"])
def grad(x, z, e=.4): gx, gz = inside(x + e, z) - inside(x - e, z), inside(x, z + e) - inside(x, z - e); l = math.hypot(gx, gz) or 1; return gx / l, gz / l
STONES = [s for c in P["chambers"] for s in c["stones"]]
def outline():
    from skimage.measure import find_contours
    xs = np.arange(-36, 36, .25); zs = np.arange(-200, 18, .25); g = np.array([[inside(x, z) for x in xs] for z in zs]); return [np.stack([np.interp(c[:, 1], range(len(xs)), xs), np.interp(c[:, 0], range(len(zs)), zs)], -1) for c in find_contours(g, 0.0)]
def furnish():
    """Everything in the rock that is a piece of its own: dripstone, columns, flowstone, blocks, roots, the two trees."""
    out = []; R = np.random.default_rng(20261224); u = lambda a, b: float(R.uniform(a, b)); V = P
    def cone(a, b, ra, rb, k=.12, mat=1): out.append((0, mat, a, b, ra, rb, k, 0))
    def block(x, y, z, sx, sy, sz, k=.05): out.append((1, 0, (x, y, z), (sx, sy, sz), 0, 0, k, int(R.integers(1e6))))
    ineye = lambda x, z, g=.7: any(math.hypot(x - ex + SUN[0] * -0, z - ez) < er + g for ex, ez, er, _ in EYES)
    def top(x, z, lo=2.):  # where the roof really is over a place
        ys = np.arange(lo, 24, .1); d = field(np.stack([np.full_like(ys, x), ys, np.full_like(ys, z)], -1)); i = np.argmax(d < 0); return float(ys[i]) if d[i] < 0 else None
    lib.prims(None, 0, C.c_float(-40), C.c_float(-204), 80, 230)
    # a stalactite: a wide foot in the roof, a long slightly bent body
    def tite(x, z, L, w, low):
        y = top(x, z);
        if y is None or y - L < low: L = (y or 0) - low
        if y is None or L < .35: return None
        bx, bz = u(-.05, .05) * L * .4, u(-.05, .05) * L * .4; cone((x, y + .25, z), (x + bx * .2, y - L * .22, z + bz * .2), w * 1.5, w * .75, .30); cone((x + bx * .2, y - L * .2, z + bz * .2), (x + bx, y - L, z + bz), w * .75, max(.028, w * .13), .06); return y - L
    # ---- rows of stalactites along the cracks in the roof
    for c in V["chambers"]:
        for q in range(9 if c["id"] != "estrellas" else 12):
            a = (.55 if q % 2 else 2.05) + u(-.2, .2); ox, oz = c["x"] + u(-.8, .8) * c["rx"], c["z"] + u(-.8, .8) * c["rz"]; t = -22.; dens = u(.5, 1.)
            while t < 22:
                t += u(.18, .55) / dens * (1 if R.random() > .12 else 5); x, z = ox + math.cos(a) * t + u(-.12, .12), oz + math.sin(a) * t + u(-.12, .12); d = inside(x, z)
                if d < .35 or ineye(x, z) or any(math.hypot(x - T["x"], z - T["z"]) < T["r"] + 1.2 for T in V["trees"]): continue
                big = R.random() < .16; L = (u(1.4, 3.6) if big else u(.3, 1.3)) * min(1.3, roofY(x, z) / 8); tite(x, z, L, (.13 + .05 * L) if big else .05 + .06 * L, 4.5 if d > 1.1 else 3.0)
        # a few great clusters: one thick stalactite with its young round it
        for q in range(7 if c["ceil"] > 12 else 5):
            for _ in range(30):
                a, k = u(0, 6.28), u(.3, .86); x, z = c["x"] + math.cos(a) * k * c["rx"], c["z"] + math.sin(a) * k * c["rz"]
                if inside(x, z) > 1.4 and not ineye(x, z, 1.5) and all(math.hypot(x - T["x"], z - T["z"]) > T["r"] + 3 for T in V["trees"]) and roofY(x, z) > 7: break
            else: continue
            L = u(2.2, 5.2) * roofY(x, z) / 11; w = u(.28, .52); e = tite(x, z, L, w, 4.6)
            if e is None: continue
            for i in range(int(u(9, 16))): b, r = u(0, 6.28), w * u(1.0, 4.2); LL = L * u(.12, .62) * (1.15 - r / w / 5); tite(x + math.cos(b) * r, z + math.sin(b) * r, LL, .06 + .075 * LL, 4.6)
            for i in range(9): b = i / 9 * 6.283; y = top(x, z) or 9; cone((x + math.cos(b) * w * 1.1, y + .3, z + math.sin(b) * w * 1.1), (x + math.cos(b) * w * .55, y - L * u(.25, .6), z + math.sin(b) * w * .55), w * .55, w * .16, .14)
    # ---- flowstone and curtains down the walls: where the noise of the wall says water comes in
    for line in outline():
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))]); n = int(s[-1] / .34); ph = u(0, 9)
        for i in range(n):
            t = i * .34 + u(-.1, .1); x, z = np.interp(t, s, line[:, 0]), np.interp(t, s, line[:, 1]); gx, gz = grad(x, z); m = math.sin(t * .23 + ph) + .8 * math.sin(t * .61 + 2 * ph) + .5 * math.sin(t * 1.7 + 1); fall = min(math.hypot(x - f["x"], z - f["z"]) for f in V["falls"])
            tunnel = any(math.hypot(x - T[0], z - T[1]) < 3.4 for T in TUN); m = 2 if fall < 2.6 else m
            if m > .85 and not tunnel and not any(math.hypot(x - g["x"], z - g["z"]) < g["w"] / 2 + 1.2 for g in V["gates"]):
                y1 = min(u(3.2, 7.5) if fall > 2.6 else 9.3, (top(x + gx * .9, z + gz * .9) or 5) + .4); r = u(.24, .46); off = u(-.10, .06); ys_ = np.arange(-.2, y1 + .5, .8); pr = None
                for yy in ys_:  # (down the rock as it is there, over its ledges)
                    o_ = np.arange(1.6, -3.4, -.08); dd = field(np.stack([x + gx * o_, np.full_like(o_, max(yy, .4)), z + gz * o_], -1)); k_ = int(np.argmax(dd < 0)); w_ = float(o_[k_]) if dd[k_] < 0 else -.3; w_ = min(w_ - r * .55 + off, .30 - r if yy < 2.3 else 1.3); w_ = max(w_, pr[1] - .5) if pr else w_
                    q_ = (x + gx * w_, float(yy), z + gz * w_); pr and cone(pr[0], q_, r * u(.8, 1.15), r, .30); pr = (q_, w_)
                if R.random() < .35 and y1 > 4.4 and pr: rr = u(.14, .24); e_ = pr[1] + r + .2; cone((x + gx * e_, y1 + .2, z + gz * e_), (x + gx * e_, max(2.9, y1 - u(.8, 2.2)), z + gz * e_), rr, .05, .18)
            # ---- blocks fallen from the roof and small rubble at the wall's foot
            if R.random() < .33 and not tunnel and fall > 2: q = u(.10, .34) * (1 if R.random() < .8 else 1.7); e = u(-.05, .38) - (q - .2) * .6; bx, bz = x + gx * e, z + gz * e; block(bx, q * .25, bz, q * u(.9, 1.6), q * u(.6, 1), q * u(.8, 1.4))
    # ---- stalagmites in the niches and close to the walls, under what drips
    for i in range(5200):
        x, z = u(-38, 38), u(-200, 14); d = inside(x, z)
        if not -2.6 < d < .12 or any(math.hypot(x - T[0], z - T[1]) < 4 for T in TUN) or any(math.hypot(x - g["x"], z - g["z"]) < g["w"] / 2 + 1.5 for g in V["gates"]): continue
        if field([(x, .7, z)])[0] < .35: continue
        h = u(.25, 1.0) * (1.7 if R.random() < .25 else 1) * (1 if d < -.4 else .7); cone((x, -.1, z), (x + u(-.04, .04), h, z + u(-.04, .04)), .10 + .16 * h, .05 + .03 * h, .14)
        if R.random() < .5: tite(x, z, u(.3, 1.2), u(.07, .13), h + .15)
    # ---- columns (where the game's own simple look has them), each of several strands grown together
    for c in V["circles"]:
        if .8 < c["r"] < 1.2:
            x, z, w = c["x"], c["z"], c["r"] * .78; y = top(x, z) or 5; hw = u(.38, .62) * y
            for i in range(7): a = i / 7 * 6.283 + u(-.3, .3); rr = w * u(.25, .62); r = w * u(.26, .42); cone((x + math.cos(a) * rr * 1.25, y + .4, z + math.sin(a) * rr * 1.25), (x + math.cos(a) * rr * .42, hw + u(-.6, .6), z + math.sin(a) * rr * .42), r * 1.5, r * .8, .16); cone((x + math.cos(a) * rr * .42, hw, z + math.sin(a) * rr * .42), (x + math.cos(a) * rr * 1.1, -.2, z + math.sin(a) * rr * 1.1), r * .8, r * 1.25, .16)
            for q in range(4):  # (tiers: skirts of stone where the water has paused)
                yy = hw * u(.15, 1.6)
                if yy > y - .8: continue
                for i in range(9): a = i / 9 * 6.283 + u(-.2, .2); rr = w * (.42 + .30 * abs(yy - hw) / hw) * u(.95, 1.2); L = u(.25, .9); cone((x + math.cos(a) * rr * .8, yy, z + math.sin(a) * rr * .8), (x + math.cos(a) * rr * 1.05, yy - L, z + math.sin(a) * rr * 1.05), .13, .045, .09)
            for i in range(5): a = u(0, 6.28); rr = w * u(.9, 1.5); L = u(.5, 1.6); cone((x + math.cos(a) * rr, y + .3, z + math.sin(a) * rr), (x + math.cos(a) * rr * .95, max(3, y - L), z + math.sin(a) * rr * .95), .16, .035, .16)
        elif c["r"] == .3:  # a stalagmite by the wall
            h = u(.7, 1.5); cone((c["x"], -.1, c["z"]), (c["x"], h, c["z"]), .30, .09, .12); cone((c["x"] + .22, -.1, c["z"] + .1), (c["x"] + .2, h * .5, c["z"] + .08), .18, .07, .1); tite(c["x"], c["z"], 2.2, .2, h + .4)
    # ---- the road's edge stones
    S = V["sacbe"]
    for (ax, az), (bx, bz) in zip(S, S[1:]):
        L = math.hypot(bx - ax, bz - az); nx, nz = -(bz - az) / L, (bx - ax) / L; t = 0.
        while t < L:
            t += u(.30, .62) * (1 if R.random() < .8 else 2.6)
            for s in (-1, 1):
                o = 1.40 + u(-.07, .12); x, z = ax + (bx - ax) * t / L + nx * s * o, az + (bz - az) * t / L + nz * s * o
                if inside(x, z) < .3 or pool(x, z, .3) or pathd(x, z) < 1.25 or R.random() < .10: continue
                q = u(.07, .17) if R.random() < .7 else u(.18, .30); x += nx * s * (q - .15) + u(-.05, .05); z += nz * s * (q - .15) + u(-.05, .05); block(x, q * u(-.25, .25), z, q * u(1, 1.6), q * u(.6, 1.0), q * u(.8, 1.3), .035)
    # ---- the stones in the heart's lake (the game's own places)
    I = V["island"]
    for i in range(9): a = i / 9 * 2 * math.pi; r = I["r"] + 1.6 + (i % 2) * 1.5; block(I["x"] + math.cos(a) * r, -.03, I["z"] + math.sin(a) * r, .56, .25, .46)
    # ---- stones lying about, more of them by the water
    for i in range(1500):
        x, z = u(-34, 34), u(-198, 12); d = inside(x, z)
        if d < .5 or pathd(x, z) < 1.7 or any(math.hypot(x - s["x"], z - s["z"]) < 1.2 for s in STONES) or ineye(x, z, -99): continue
        near = pool(x, z, 1.1); deep = pool(x, z, -.5)
        if not near and R.random() < .72 and d > 1.6: continue
        q = u(.05, .15) if not near else u(.07, .30); q *= 1.6 if deep else 1; block(x, q * .2 - (u(.4, .7) if deep and not pool(x, z, -99) else 0), z, q * u(1, 1.6), q * u(.55, .9), q * u(.8, 1.3), .03)
    # ---- the two great trees: a trunk of several strands, thin fins at its foot, roots over the ground, boughs
    for T in V["trees"]:
        x, z, tr, h = T["x"], T["z"], T["r"], T["h"]; base = .05 if tr < 1.3 else .2; yx = tr > 1.3; y1 = h + (0 if yx else 1.0); lean = (0., 0.) if yx else (-.9, -.5); at = lambda y: (x + lean[0] * (y / h) ** 2 + .16 * math.sin(y * .5), z + lean[1] * (y / h) ** 2 + .14 * math.cos(y * .43 + 1))
        ys = np.linspace(-.3, y1, 9); rad = lambda y: tr * (.52 + .34 * math.exp(-max(y, 0) / 1.3)) * (1 - .30 * max(0, y / h))
        for a, b in zip(ys, ys[1:]): (xa, za), (xb, zb) = at(a), at(b); cone((xa, a, za), (xb, b, zb), rad(a), rad(b), .2, 2)
        for i in range(8):  # strands and fins
            a = i / 8 * 6.283 + u(-.25, .25); r0, H = tr * u(.72, .95), u(1.6, 3.6); (xt, zt) = at(H); c, s = math.cos(a), math.sin(a); pr = None
            for j in range(9): f = j / 8; rr = rad(H) * .55 + (r0 * 1.18 - rad(H) * .5) * (1 - f) ** 2.4 * (1 - f * .1) ; y = H * f - .1; q = (at(max(y, 0))[0] + c * rr, y, at(max(y, 0))[1] + s * rr); (pr is not None) and cone(pr, q, .15 + .08 * f, .15 + .08 * f, .16, 2); pr = q
            # its root over the ground
            w = u(.11, .19); L = u(2.0, 5.2) * (.8 if yx else 1); pr = (x + c * tr * .95, base + .18, z + s * tr * .95); b = a; n = 9
            for j in range(1, n + 1): f = j / n; b += u(-.35, .35); q = (pr[0] + math.cos(b) * L / n, 0, pr[2] + math.sin(b) * L / n); rr = w * (1 - f * .75); q = (q[0], (.10 if not yx else .22) - rr * .4 - .12 * f - (.5 * max(0, f - .5) if yx else 0) , q[2]); (j > 1 and pathd(q[0], q[2]) < 1.75) or cone(pr, q, w * (1 - (f - 1 / n) * .75), rr, .10, 2); pr = q
        nb = 9 if yx else 7
        for i in range(nb):
            a = i / nb * 6.283 + u(-.3, .3) + (0 if yx else .4); up = u(.18, .42) if yx else u(.5, .85); L = u(5, 7.4) if yx else u(3.0, 5.0); y0 = h - (u(1.6, 3.2) if yx else u(.6, 3.4)); (px, pz) = at(y0); pr = (px, y0, pz); w = u(.20, .28); b, e = a, up; n = 7
            for j in range(1, n + 1): f = j / n; b += u(-.22, .22); e += u(-.10, .06) + (.02 if yx else .05); st = L / n; q = (pr[0] + math.cos(b) * math.cos(e) * st, pr[1] + math.sin(e) * st, pr[2] + math.sin(b) * math.cos(e) * st); cone(pr, q, w * (1 - (f - 1 / n) * .8), w * (1 - f * .8), .12, 2); BOUGHS.append((0 if not yx else 4, f, q)) if f > .3 else None; pr = q
                
    # ---- the garden's root pillars: roots as thick as arms wound round one another from roof to floor
    for c in V["circles"]:
        if c["r"] == .55:
            x, z = c["x"], c["z"]; y = (top(x, z) or 9) + .4
            for i in range(9):
                a0, tw, rr, w = u(0, 6.28), u(-1.6, 1.6), u(.12, .36), u(.07, .16); pr = None; n = 16
                for j in range(n + 1): f = j / n; a = a0 + tw * f * 2 + .3 * math.sin(f * 9 + i); fl = 1 + 1.7 * max(0, .16 - f) / .16 + 2.2 * max(0, f - .78) / .22; q = (x + math.cos(a) * rr * fl, y * f - .15, z + math.sin(a) * rr * fl); (pr is not None) and cone(pr, q, w, w * u(.85, 1.15), .05, 2); pr = q
    # ---- the bridge of woven roots over the river
    B = V["bridge"]; mx, x0, x1, z0, z1 = (B["x0"] + B["x1"]) / 2, B["x0"], B["x1"], B["z0"], B["z1"]
    for i in range(11):
        xo = x0 + .1 + (x1 - x0 - .2) * i / 10; pr = None; ph, am = u(0, 6), u(.05, .15); w = u(.10, .15)
        for j in range(15): f = j / 14; q = (xo + am * math.sin(f * 9 + ph), -.13 + .05 * math.sin(f * 14 + ph * 2) - .1 * (abs(f - .5) > .45), z1 + .5 - (z1 - z0 + 1.) * f); (pr is not None) and cone(pr, q, w, w, .05, 2); pr = q
    for i in range(15): zz = z1 - .15 - (z1 - z0 - .3) * i / 14 + u(-.06, .06); w = u(.055, .085); cone((x0 - .12, -.06 + u(0, .05), zz), (mx, -.045, zz + u(-.12, .12)), w, w, .04, 2); cone((mx, -.045, zz), (x1 + .12, -.06 + u(0, .05), zz + u(-.12, .12)), w, w, .04, 2)
    for s in (x0 - .02, x1 + .02):
        for l in range(2):
            pr = None
            for j in range(17): f = j / 16; q = (s + .05 * math.sin(f * 17 + l * 3.1), .75 + .045 * math.cos(f * 17 + l * 3.1) - .05 * math.sin(f * 3.1416), z1 + .25 - (z1 - z0 + .5) * f); (pr is not None) and cone(pr, q, .055, .055, .04, 2); pr = q
        for j in range(6): zz = z1 - j * 1.25 - .05; cone((s, -.15, zz + u(-.1, .1)), (s, .74, zz), .075, .05, .06, 2)
    # ---- worked stone: the stelae on their bases, the gates' posts laid in courses, the wall of old glyphs
    def cut(x, y, z, hx, hy, hz, rot, r=.03): out.append((1, 3, (x, y, z), (hx, hy, hz), rot, r, .025, 0))
    for s in STONES: x, z, a = s["x"], s["z"], s["rot"]; cut(x, .14, z, .75, .17, .5, a, .05); cut(x, 1.25, z, .5, .96, .21, a, .04); cut(x, 2.18, z, .5, -1, .21, a)
    for g in V["gates"]:
        if g["id"] == "nikte": continue
        for s in (-1, 1):
            x, z = g["x"] + math.cos(g["rot"]) * s * (g["w"] / 2 + .2), g["z"] - math.sin(g["rot"]) * s * (g["w"] / 2 + .2); cut(x, .14, z, .64, .2, .64, g["rot"], .05); y = .32
            for h in (.62, .50, .68, .55, .60, .42): cut(x + u(-.02, .02), y + h / 2, z + u(-.02, .02), .475 + u(-.02, .015), h / 2 + .005, .475 + u(-.02, .015), g["rot"] + u(-.025, .025), .035); y += h
            cut(x, y + .15, z, .61, .16, .61, g["rot"], .05); cut(x, y + .45, z, .45, .18, .45, g["rot"], .06)
    for i in range(4):
        for j in range(3): cut(27.02 + u(-.02, .03), .85 + j * 1.52, -139.5 + (i - 1.5) * 1.8, .9, .765, .27, -math.pi / 2, .035)
    # ---- where the falls come out: a lip of worn rock
    for f in V["falls"]:
        gx, gz = grad(f["x"], f["z"])
        for i in range(6): o = (i - 2.5) / 2.5 * f["w"] * .62; px, pz = f["x"] - gz * o, f["z"] + gx * o; cone((px - gx * .5, f["h"] - .45, pz - gz * .5), (px + gx * u(.05, .3), f["h"] - .5 + u(-.1, .1), pz + gz * u(.05, .3)), .5, .34, .2)
    return out
BOUGHS = []
def place(prims):
    a = (Prim * len(prims))(*[Prim(t, m, (C.c_float * 3)(*a), (C.c_float * 3)(*b), ra, rb, k, s) for t, m, a, b, ra, rb, k, s in prims]); lib.prims(a, len(prims), C.c_float(-40), C.c_float(-204), 80, 230); return a
def mesh(box, s, n=24):
    """The rock's skin inside a box (x0, x1, z0, z1), `s` metres to a step: points and triangles, welded."""
    from skimage.measure import marching_cubes
    x0, x1, z0, z1 = box; b = n * s; o = np.array([(x, y, z) for z in np.arange(z0, z1, b) for y in np.arange(-3.2, 23, b) for x in np.arange(x0, x1, b)]); g = np.array([(x, y, z) for z in range(7) for y in range(7) for x in range(7)]) * (b / 6)
    # (a coarse look first: only blocks the skin goes through)
    keep = []
    for i in range(0, len(o), 4000): d = field((o[i:i + 4000, None] + g[None]).reshape(-1, 3)).reshape(-1, 343); keep.append((d.min(1) < .45) & (d.max(1) > -.45))
    o = o[np.concatenate(keep)]
    VV, FF, nv = [], [], 0; N = n + 1
    for i in range(0, len(o), 64):
        q = np.ascontiguousarray(o[i:i + 64], np.float32); D = np.empty((len(q), N, N, N), np.float32); lib.blocks(fp(q), fp(D), len(q), n, C.c_float(s))
        for k in range(len(q)):
            if D[k].min() >= 0 or D[k].max() <= 0: continue
            v, f, _, _ = marching_cubes(D[k], 0.0); g = np.round((o[i + k] - np.array([x0, -3.2, z0])) / s); VV.append(np.round((v[:, ::-1] + g) * 1024).astype(np.int64)); FF.append(f[:, ::-1] + nv); nv += len(v)
    V, F = np.concatenate(VV), np.concatenate(FF); key = (V[:, 0] << 42) + (V[:, 1] << 21) + V[:, 2]; _, first, inv = np.unique(key, return_index=True, return_inverse=True); V, F = V[first], inv[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    return V / 1024 * s + np.array([x0, -3.2, z0]), F
def biggest(V, F):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n = len(V); _, l = connected_components(coo_matrix((np.ones(len(F) * 2), (np.concatenate([F[:, 0], F[:, 1]]), np.concatenate([F[:, 1], F[:, 2]]))), (n, n)), directed=False); c = np.bincount(l[F[:, 0]]); F = F[l[F[:, 0]] == np.argmax(c)]; return clean(V, F)
def clean(V, F): used = np.unique(F); m = np.full(len(V), -1); m[used] = np.arange(len(used)); return V[used], m[F]
def cell(i, s):
    V, F = mesh(BOX[i], s); c = V[F].mean(1); keep = cell_of(c[:, 0], c[:, 2]) == i
    # (the chimneys end at the day)
    for x, z, r, y in EYES: keep &= ~((np.hypot(c[:, 0] - x, c[:, 2] - z) < r * 2 + 3.2) & (c[:, 1] > y + TALL))
    for t in TUN: l = math.hypot(t[2] - t[0], t[3] - t[1]); keep &= ~(((c[:, 0] - t[2]) * (t[2] - t[0]) + (c[:, 2] - t[3]) * (t[3] - t[1])) / l > -.6) | (c[:, 2] < -6.5)
    return biggest(V, F[keep])
