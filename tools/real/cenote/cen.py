"""Cenote Ka'an's rock, outdoors: the formula (rock.c), what lies, hangs and grows on it (furnish), and its skin (mesh).
Used by shape.py. CENOTE=dir: the work folder (/tmp/cenote)."""
import ctypes as C, math, numpy as np, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); TMP = os.environ.get("CENOTE", "/tmp/cenote"); GROTTO = os.path.join(HERE, "../grotto"); sys.path += [os.environ.get("PYFQMR", "/tmp/grotto/py")]; os.makedirs(TMP, exist_ok=True)
def so(name, src, *more):
    o = f"{TMP}/{name}.so"
    if not os.path.exists(o) or os.path.getmtime(o) < os.path.getmtime(src): subprocess.check_call(["gcc", "-O3", "-march=native", "-ffast-math", "-shared", "-fPIC", "-o", o, src, "-lm", *more])
    return C.CDLL(o)
lib = so("rock", f"{HERE}/rock.c", "-lpthread"); fp = lambda a: a.ctypes.data_as(C.POINTER(C.c_float)); PI = math.pi
SX, SZ, SW, SH = -18, -17, 34, 34; OJO = (-7.6412, -10.5172); GAPS = (-.27 * PI, .27 * PI); AG = .68 * PI
class Prim(C.Structure): _fields_ = [("type", C.c_int), ("mat", C.c_int), ("a", C.c_float * 3), ("b", C.c_float * 3), ("ra", C.c_float), ("rb", C.c_float), ("k", C.c_float), ("seed", C.c_float)]
def field(p, mats=False):
    p = np.ascontiguousarray(p, np.float32).reshape(-1, 3); d = np.zeros(len(p), np.float32); m = np.zeros((len(p), 8), np.float32) if mats else None; lib.eval(fp(p), fp(d), fp(m) if mats else None, C.c_long(len(p))); return (d, m) if mats else d
def place(prims):
    a = (Prim * max(1, len(prims)))(*[Prim(t, m, (C.c_float * 3)(*a), (C.c_float * 3)(*b), ra, rb, k, s) for t, m, a, b, ra, rb, k, s in prims]); lib.prims(a, len(prims), C.c_float(SX), C.c_float(SZ), SW, SH); return a
ang = lambda a: math.atan2(math.sin(a), math.cos(a)); pol = lambda a, d: (math.cos(a) * d, math.sin(a) * d)
gap = lambda a, more=0: any(abs(ang(a - g)) < .46 + more for g in GAPS)
def first(o, d, far, step=.03, air=True):
    """How far from `o` along `d` the stone begins (None: nowhere)."""
    t = np.arange(0, far, step); v = field(np.array(o) + np.array(d) * t[:, None]); i = int(np.argmax(v < 0)); return float(t[i]) if v[i] < 0 and (i > 0 or not air) else None
def furnish():
    out = []; R = np.random.default_rng(20261225); u = lambda a, b: float(R.uniform(a, b)); place([])
    def cone(a, b, ra, rb, k=.08, mat=1): out.append((0, mat, tuple(map(float, a)), tuple(map(float, b)), ra, rb, k, 0))
    def block(x, y, z, sx, sy, sz, k=.04): out.append((1, 0, (x, y, z), (sx, sy, sz), 0, 0, k, int(R.integers(1e6))))
    # ---- the low rim on the town's side: big stones and small ones between them
    a = -.60 * PI
    while a < .60 * PI:
        s = u(.34, .82); a += s / 7 * 1.05; x, z = pol(a, u(6.55, 7.05))
        if not gap(a, .10 + s * .05) and not (abs(z) < 1.45 + s * .7 and x > 0): block(x, s * u(.25, .5), z, s * u(.8, 1.2), s * u(.5, .8), s * u(.8, 1.2))
        a += s / 7 * .7
        if R.random() < .6 and not gap(a, .14): t = u(.14, .3); x, z = pol(a, u(7.2, 7.9)); (abs(z) > 1.7) and block(x, t * .3, z, t * 1.2, t * .75, t)
    for g, s in ((GAPS[0], -1), (GAPS[0], 1), (GAPS[1], -1), (GAPS[1], 1)): x, z = pol(g + s * .56, 6.95); q = u(.62, .8); q = min(q, abs(z) - 1.35); block(x, q * .4, z, q * 1.05, q * .8, q)
    for x, z, h in ((6.0, -1.0, .1), (6.4, .7, .15), (5.75, .9, -.1), (6.9, -.4, .05)): block(x, h, z, .45, .3, .5)  # (under the deck)
    # ---- where the cliff begins and ends: blocks that came off it
    for t in (.415, 1.585):
        for d, off, s in ((6.9, 0, 1.25), (7.9, .03, 1.0), (6.5, -.075, .8), (7.4, -.10, .62)): x, z = pol((t + (off if t < 1 else -off)) * PI, d); block(x, s * .55, z, s * u(.9, 1.15), s * u(.75, 1.0), s * u(.9, 1.15), .06)
    # ---- on its top and at its back
    a = .45 * PI
    while a < 1.55 * PI:
        s = u(.3, .75); a += s / 7.4 * 1.3; x, z = pol(a, u(6.5, 7.5))
        if abs(z) < 2.1 + s and x < 0: continue
        y = first((x, 9, z), (0, -1, 0), 9)
        if y and 9 - y > 2: block(x, 9 - y + s * .2, z, s * u(.9, 1.3), s * u(.5, .9), s * u(.9, 1.3), .05)
    a = .44 * PI
    while a < 1.56 * PI:
        s = u(.45, 1.0); a += s / 8.4 * 1.5; x, z = pol(a, u(8.2, 8.6))
        if abs(z) < 2.6 + s * .5 or abs(ang(a - AG)) < .17: continue
        block(x, s * u(.2, .55), z, s * u(.9, 1.2), s * u(.6, 1.0), s * u(.9, 1.2), .05)
    # (blocks that shoulder the ledge on both sides, one of them half off its edge)
    for x, y, z, sx, sy, sz in ((-6.1, 4.75, 2.15, .75, .62, .6), (-7.2, 4.95, -2.2, .85, .7, .62), (-5.75, 4.45, -1.95, .55, .5, .5), (-5.7, 3.85, 1.05, .5, .42, .75), (-5.75, 3.7, -.75, .45, .5, .7)): block(x, y, z, sx, sy, sz, .10)
    # ---- La Grieta: a stone at each foot, one wedged on top
    for s in (-1, 1): x, z = pol(AG + s * .265, 8.45); block(x, .45, z, .95, .75, .85, .05)
    x, z = pol(AG, 8.0); block(x, 4.25, z, 1.05, .62, .95, .06)
    # ---- the stair's sides, the heap of stones at its foot
    for s in (-1, 1):
        for i in range(6): f = (i + .45) / 6; x = -13.4 + .4 + i * .95; h = 4.6 * f; q = u(.55, .8); block(x, h * .42 + .1, s * (1.62 + q * .62), q, max(q * .8, h * .55), q * .8, .05)
        block(-13.5, .12, s * 1.95, .38, .3, .42)
    for i in range(4): q = .42 - i * .085; block(-14.25, .12 + i * .29, 2.45, q, q * .52, q * .95, .01)
    # ---- in the water: on the bed, at the wall's foot
    for a, d, s in ((.36, 5.5, .5), (.47, 5.6, .85), (.55, 6.15, 1.05), (.62, 5.4, .7), (.80, 5.2, 1.1), (.93, 4.3, .8), (1.10, 5.3, 1.2), (1.22, 4.4, .7), (1.38, 5.9, 1.0), (1.47, 5.3, .75), (1.56, 5.75, .6), (.20, 5.0, .4), (-.16, 5.15, .42), (-.12, 4.3, .3), (.5, 3.2, .42), (.75, 2.6, .5), (1.3, 2.5, .38), (.05, 2.6, .24), (-.35, 3.6, .3), (1.62, 3.9, .34), (.32, 4.0, .3), (1.0, 1.2, .3)):
        x, z = pol(a * PI, d); y = first((x, -.3, z), (0, -1, 0), 9); y = -.3 - (y or 3); top = y + s * 1.0
        if d < 5.65: top = min(top, -1.15 if d < 5.3 else -.6)
        block(x, top - s * .75, z, s * u(.95, 1.25), s * u(.7, .95), s * u(.95, 1.25), .06)
    for i in range(46): a, d, s = u(-PI, PI), 5.7 * math.sqrt(u(.05, 1)), u(.06, .17); x, z = pol(a, d); y = first((x, -.42, z), (0, -1, 0), 9); (abs(z) > 1.2 or x < 1.5) and y and block(x, -.42 - y + s * .2, z, s * 1.2, s * .7, s, .02)
    # ---- El Ojo's ring of stones, its roots
    for i in range(15): a = i / 15 * 2 * PI + u(-.1, .1); s = u(.26, .5); x, z = OJO[0] + math.cos(a) * (1.58 + s * .3), OJO[1] + math.sin(a) * (1.58 + s * .3); block(x, s * .22, z, s * u(.9, 1.3), s * u(.5, .75), s * u(.9, 1.3), .03)
    for i in range(8):
        a = i / 8 * 2 * PI + .4 + u(-.2, .2); L = u(1.0, 2.3); r0 = u(.05, .10); pts = [(2.2 + L, .02), (2.2 + L * .5, .07), (1.95, .19), (1.52, .16), (1.24, -.12), (1.1 + u(-.1, .1), -1.0), (1.0 + u(-.2, .15), -u(1.6, 3.4))]; P = []
        for k, (d, y) in enumerate(pts): b = a + math.sin(k * 1.9 + i) * .10; P.append((OJO[0] + math.cos(b) * d, y, OJO[1] + math.sin(b) * d))
        for k in range(1, len(P) - 1): t = k / len(P); cone(P[k], P[k + 1], r0 * (1.1 - t * .8), r0 * (1.1 - (t + 1 / len(P)) * .8), .03, 2)
    # ---- drips and curtains of stone under the brow
    place(out); n = 0; rows = [(u(.46, 1.54), u(5.45, 6.6), u(-1, 1), u(4, 12)) for _ in range(90)]
    for a0, d0, da, m in rows:
        for i in range(int(m)):
            a = a0 * PI + i * u(.018, .045); d = d0 + da * .05 * i + u(-.05, .05); x, z = pol(a, d)
            if not .45 * PI < a < 1.55 * PI: continue
            o = (x, .55, z)
            if field(np.array([o]))[0] < .02: continue
            t = first(o, (0, 1, 0), 6)
            if not t or t < .5: continue
            y = .55 + t
            if y > 5.6: continue
            under = abs(z) < 2.5; L = min(u(.2, .75) + (u(.3, 1.7) if R.random() < .3 else 0), y - (1.25 if under else .32)); w = u(.055, .12) * (1 + L * .35)
            if L < .18: continue
            bx, bz = u(-.04, .04) * L, u(-.04, .04) * L; cone((x, y + .16, z), (x + bx * .2, y - L * .28, z + bz * .2), w * 1.7, w * .8, .16); cone((x + bx * .2, y - L * .26, z + bz * .2), (x + bx, y - L, z + bz), w * .8, max(.026, w * .2), .05); n += 1
    print("drips", n)
    # ---- roots of the trees above, over the brow and down the wall to the water
    place(out)
    for a0, k, r0 in ((.50, 3, .10), (.60, 2, .07), (.745, 4, .13), (.835, 2, .08), (1.155, 3, .10), (1.25, 4, .14), (1.36, 2, .07), (1.455, 3, .11)):
        for j in range(k):
            a = a0 * PI + (j - k / 2) * .055 + u(-.02, .02); r1 = r0 * (1 if j == 0 else u(.35, .7)); P = []; w = u(0, 6); hi = None; free = R.random() < .45
            top = []
            for d in (8.0, 7.3, 6.7): x, z = pol(a + .05 * math.sin(d * 2 + w), d); q = first((x, 9, z), (0, -1, 0), 9); top.append((x, 9 - (q or 9), z))
            most = max(t[1] for t in top); top = [t for i, t in enumerate(top) if t[1] > most - .8 and all(u[1] > most - .8 for u in top[i:])]; P = [(x, y + r1 * .3, z) for x, y, z in top]; hi = top[-1][1] if top else None  # (only over its top, not up its back)
            if not hi or hi < 2.4: continue
            y = hi - .2; last = 9.
            while y > -.5:
                b = a + .035 * math.sin(y * 1.7 + w) + .02 * math.sin(y * 4.1 + w * 2); q = first((math.cos(b) * 4.4, y, math.sin(b) * 4.4), (math.cos(b), 0, math.sin(b)), 4); q = 4.4 + (q or 2.2); last = min(last + .10 if not free else last + .02, q); P.append((math.cos(b) * (last - r1 * .25), y, math.sin(b) * (last - r1 * .25))); y -= .28
            for i in range(len(P) - 1): t = i / len(P); cone(P[i], P[i + 1], r1 * (1.05 - .75 * t), r1 * (1.05 - .75 * (t + 1 / len(P))), .035, 2)
    place(out); return out
def mesh(box, ylo, yhi, s, n=24):
    """The stone's skin inside a box (x0, x1, z0, z1), `s` metres to a step: points and triangles, welded (as in grotto/cave.py)."""
    from skimage.measure import marching_cubes
    x0, x1, z0, z1 = box; b = n * s; o = np.array([(x, y, z) for z in np.arange(z0, z1, b) for y in np.arange(ylo, yhi, b) for x in np.arange(x0, x1, b)]); g = np.array([(x, y, z) for z in range(7) for y in range(7) for x in range(7)]) * (b / 6); keep = []
    for i in range(0, len(o), 4000): d = field((o[i:i + 4000, None] + g[None]).reshape(-1, 3)).reshape(-1, 343); keep.append((d.min(1) < .4) & (d.max(1) > -.4))
    o = o[np.concatenate(keep)]; VV, FF, nv = [], [], 0; N = n + 1; base = np.array([x0, ylo, z0])
    for i in range(0, len(o), 64):
        q = np.ascontiguousarray(o[i:i + 64], np.float32); D = np.empty((len(q), N, N, N), np.float32); lib.blocks(fp(q), fp(D), len(q), n, C.c_float(s))
        for k in range(len(q)):
            if D[k].min() >= 0 or D[k].max() <= 0: continue
            v, f, _, _ = marching_cubes(D[k], 0.0); g = np.round((o[i + k] - base) / s); VV.append(np.round((v[:, ::-1] + g) * 1024).astype(np.int64)); FF.append(f[:, ::-1] + nv); nv += len(v)
    V, F = np.concatenate(VV), np.concatenate(FF); key = (V[:, 0] << 42) + (V[:, 1] << 21) + V[:, 2]; _, f1, inv = np.unique(key, return_index=True, return_inverse=True); V, F = V[f1], inv[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; return V / 1024 * s + base, F
def clean(V, F): used = np.unique(F); m = np.full(len(V), -1); m[used] = np.arange(len(used)); return V[used], m[F]
def crumbs(V, F, least):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n = len(V); _, l = connected_components(coo_matrix((np.ones(len(F) * 2), (np.concatenate([F[:, 0], F[:, 1]]), np.concatenate([F[:, 1], F[:, 2]]))), (n, n)), directed=False); c = np.bincount(l[F[:, 0]], minlength=l.max() + 1); return clean(V, F[c[l[F[:, 0]]] >= least])
