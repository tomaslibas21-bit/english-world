"""What crawls and flutters: the black iguana of the coast's warm stones, the pale crab of the beach, a butterfly."""
import numpy as np
from life_kit import Body, Skin, ball, dress, reduce, sheet, nrm
from life_dog import BARE, EYE, FUR, HORN, SCALE, SHELL, both, noise, ss

# ---- iguana: nearly a metre long, more than half of it tail
IALL = ["root", "chest", "neck", "head", "jaw", "tail1", "tail2", "tail3", "tail4", "tail5"] + [p + s for s in "LR" for p in ("arm", "fore", "hand", "thigh", "shin", "foot")]
IUP = {"root": None, "chest": "root", "neck": "chest", "head": "neck", "jaw": "head", "tail1": "root", "tail2": "tail1", "tail3": "tail2", "tail4": "tail3", "tail5": "tail4"}
for s in "LR": IUP |= {"arm" + s: "chest", "fore" + s: "arm" + s, "hand" + s: "fore" + s, "thigh" + s: "root", "shin" + s: "thigh" + s, "foot" + s: "shin" + s}
def iguana(n):
    B = IALL.index; fine = n > 3000; J = both(dict(root=[0, .070, -.075], chest=[0, .075, .030], neck=[0, .088, .115], head=[0, .104, .155], jaw=[0, .098, .165], tail1=[0, .066, -.115], tail2=[0, .050, -.215], tail3=[0, .032, -.325], tail4=[0, .020, -.440], tail5=[0, .012, -.550], armL=[.034, .070, .088], foreL=[.092, .068, .076], handL=[.100, .012, .108], thighL=[.028, .064, -.082], shinL=[.100, .072, -.062], footL=[.106, .014, -.104]))
    b = Body(.0024 if fine else .004); b.set(k=.024, skin=SCALE, fur=0, flow=(0, 0, -1)); b.ell("root", (0, .068, -.040), (.042, .034, .085)).ell("chest", (0, .074, .045), (.045, .040, .075)); b.cone("root", (0, .068, -.09), (0, .064, -.13), .031, .025); b.cone("neck", (0, .084, .100), (0, .103, .150), .032, .024, (1, .95, 1)); b.ell("neck", (0, .080, .125), (.019, .024, .030)); b.chain(["tail1", "tail2", "tail3", "tail4", "tail5"], [J["tail1"], J["tail2"], J["tail3"], J["tail4"], J["tail5"], [0, .007, -.660]], [.026, .0195, .0135, .0092, .0058, .0022], k=.012)
    b.ell("head", (0, .110, .168), (.0205, .0175, .028), k=.014); b.cone("head", (0, .108, .185), (0, .1045, .212), .0165, .0105, (1, .80, 1), k=.010); b.ell("head", (.0165, .101, .162), (.0085, .012, .013), k=.006, mir=True); b.ell("head", (.0145, .1165, .180), (.0065, .0045, .009), k=.005, mir=True)
    b.cone("armL", J["armL"], J["foreL"], .0165, .0118, k=.014, mir=True); b.cone("foreL", J["foreL"], [.100, .014, .106], .0118, .0070, k=.006, mir=True); b.cone("thighL", J["thighL"], J["shinL"], .0215, .0155, k=.016, mir=True); b.cone("shinL", J["shinL"], [.106, .015, -.102], .0145, .0078, k=.007, mir=True)
    for f, (x, y, z), gs, L in (("handL", J["handL"], (-.35, .1, .55, 1.05, 1.7), .030), ("footL", J["footL"], (.1, .45, .75, 1.0, 1.7), .044)):
        b.ell(f, (x, .0085, z + .004), (.0095, .0062, .0110), k=.004, mir=True)
        for i, g in enumerate(gs): l = L * (.65, .9, 1, 1.1, .6)[i]; d = np.array([np.sin(g), 0, np.cos(g)]); a = np.array([x, .0070, z + .004]); e = a + d * l; e[1] = .0045; b.cone(f, a, e, .0036, .0024, k=.002, mir=True); b.cone(f, e, e + d * .007 + [0, -.0028, 0], .0014, .0004, k=.0008, skin=HORN, mir=True)
    j = Body(.0024 if fine else .004, lod=.07); j.set(k=.006, skin=SCALE, fur=0); j.cone("jaw", (.0085, .0965, .165), (.0035, .0975, .206), .0085, .0058, (1, .62, 1), mir=True); q = [(b, 1), (j, .07)]; parts = []
    for o, k in q: V, f = o.net(); V, f = reduce(V, f, max(30, int(n * k)), np.clip(.12 + .7 * ss(.13, .16, V[:, 2]) + .5 * ss(.022, .012, V[:, 1]) * (np.abs(V[:, 0]) > .05), 0, .9) if o is b and n > 900 else None); parts.append(dress(o, V, f, IALL, .012, (j,) if o is b else (b,)))
    for s in (1, -1): parts.append(ball((s * .0168, .1125, .1830), .0050, B("head"), EYE, 7 if fine else 3, look=(s, .1, .25)))
    # the comb of spines along the back, rings of spines on the tail
    C = [(.150, .123, .008, "neck")] + [(z, .108 + (.104 - .108) * (1 - (z + .1) / .24), .0125 * (1 - .45 * abs(z - .05) / .15), "neck" if z > .11 else "chest" if z > -.02 else "root") for z in np.linspace(.135, -.105, 30 if fine else 9)]; w = 1 if fine else 3
    for z, y, h, bo in C: h *= 1.0; y = float(b.normal(np.array([[0, .2, z]], np.float32))[0, 1] * 0 + top(b, z)); parts.append(sheet([[[0, y - .002, z + .0036 * w], [0, y - .002, z - .0036 * w]], [[0, y + h, z - .0040 * w], [0, y + h, z - .0046 * w]]], B(bo), HORN, 0, 0, two=False))
    if fine:
        for i in range(26):
            z = -.135 - i * .0165; k = 1 + int(np.searchsorted([.215, .325, .440, .550], -z)); y, r = top(b, z), .0055 * (1 - i / 34)
            for g in (-1.1, -.55, 0, .55, 1.1): c = np.interp(-z, [.115, .215, .325, .440, .550, .660], [.066, .050, .032, .020, .012, .007]); R = y - c; a = np.array([np.sin(g) * R * .96, c + np.cos(g) * R * .96, z]); d = np.array([np.sin(g), np.cos(g), -1.1]); parts.append(sheet([[a + [-.0014, 0, .001], a + [.0014, 0, .001]], [a + nrm(d) * r + [-.0002, 0, 0], a + nrm(d) * r + [.0002, 0, 0]]], B("tail%d" % k), HORN, 0, 0, two=False))
    return J, Skin.join(parts)
def top(b, z):
    y = np.linspace(.16, 0, 321); d = b.field(np.stack([y * 0, y, y * 0 + z], 1).astype(np.float32)); i = np.nonzero(d < 0)[0]; return float(y[i[0]]) if len(i) else .01
def iguana_coat(S): P, N = S.P, S.N; x, y, z = P.T; no = noise(P, 60) - .5; return np.stack([ss(-.2, .7, N[:, 1] + no * .7), ss(-.2, -.8, N[:, 1] + no * .4) * .8, .85 + .3 * noise(P, 90, 2)], 1)

# ---- ghost crab: a hand wide, eyes on stalks
CALL = ["root", "eyeL", "eyeR"] + [p + s for s in "LR" for p in ("claw1", "claw2", "pinch", "a1", "a2", "b1", "b2", "c1", "c2", "d1", "d2")]
CUP = {"root": None, "eyeL": "root", "eyeR": "root"}
for s in "LR": CUP |= {"claw1" + s: "root", "claw2" + s: "claw1" + s, "pinch" + s: "claw2" + s} | {q + "1" + s: "root" for q in "abcd"} | {q + "2" + s: q + "1" + s for q in "abcd"}
LEGZ = dict(a=(.012, .034, 1.05), b=(.002, .012, 1.18), c=(-.008, -.014, 1.10), d=(-.016, -.036, .85))
def crab(n):
    B = CALL.index; fine = n > 1500; J = dict(root=[0, .026, 0], eyeL=[.009, .036, .018], claw1L=[.020, .025, .018], claw2L=[.036, .027, .034], pinchL=[.030, .024, .052])
    for q, (z, out, k) in LEGZ.items(): J[q + "1L"] = [.022, .025, z]; J[q + "2L"] = [.022 + .030 * k, .040, z + (out - z) * .5]
    J = both(J); b = Body(.0012 if fine else .002); b.set(k=.006, skin=SHELL, fur=0); b.ell("root", (0, .027, .002), (.027, .0125, .0215)).ell("root", (0, .029, -.010), (.022, .0105, .014)); b.cone("root", (-.020, .029, .016), (.020, .029, .016), .0065)
    b.cone("eyeL", (.009, .034, .018), (.0115, .047, .020), .0020, .0018, k=.002, mir=True)
    for m in (1, -1): L = 1.0 if m > 0 else .78; e = "L" if m > 0 else "R"; c1, c2, p = [np.array(J[q + e]) for q in ("claw1", "claw2", "pinch")]; b.cone("claw1" + e, c1, c2, .0052, .0056, k=.003); b.cone("claw2" + e, c2, p, .0068 * L, .0092 * L, (1, .8, 1), k=.004); b.cone("claw2" + e, p + [0, -.002, 0], p + np.array([-m * .012, -.001, .018]) * L, .0052 * L, .0012, k=.002); b.cone("pinch" + e, p + [m * .004, .002, .002], p + np.array([-m * .008, .003, .021]) * L, .0040 * L, .0011, k=.0012)
    for q, (z, out, k) in LEGZ.items(): a, c = np.array(J[q + "1L"]), np.array(J[q + "2L"]); e = c + [.014 * k, -.021, (out - z) * .30]; t = np.array([c[0] + .026 * k, .0015, out]); b.cone(q + "1L", a, c, .0046, .0036, (1, 1, 1), k=.002, mir=True); b.cone(q + "2L", c, e, .0034, .0024, k=.0015, mir=True); b.cone(q + "2L", e, t, .0023, .0006, k=.001, mir=True, skin=HORN)
    V, f = b.net(); V, f = reduce(V, f, n); parts = [dress(b, V, f, CALL, .0035)]; [parts.append(ball((s * .0118, .0475, .0202), .0036, B("eyeL" if s > 0 else "eyeR"), EYE, 6 if fine else 3, squash=(1, 1.5, 1), look=(0, .2, 1))) for s in (1, -1)]; return J, Skin.join(parts)
def crab_coat(S): P, N = S.P, S.N; x, y, z = P.T; return np.stack([ss(.45, .75, noise(P, 260) * .5 + noise(P, 90, 2) * .5 + .18 * (N[:, 1] > .3)) * .8 * (np.abs(x) < .03), ss(-.1, -.7, N[:, 1]) + 0 * x, .92 + .16 * noise(P, 400, 3)], 1)

# ---- a butterfly: wings are two sheets, their pattern is painted by the shader (vFu: 0 at the body, across; along the body)
WALL = ["root", "wL", "wR"]; WUP = {"root": None, "wL": "root", "wR": "root"}
def moth(n):
    B = WALL.index; J = dict(root=[0, 0, 0], wL=[.001, .001, .003], wR=[-.001, .001, .003]); parts = []; b = Body(.0009); b.set(k=.0012, skin=FUR, fur=0); b.cone("root", (0, 0, .008), (0, 0, -.004), .0019, .0021).cone("root", (0, 0, -.004), (0, -.0004, -.017), .0016, .0007).ell("root", (0, .0004, .0105), (.0016, .0016, .0017)); V, f = b.net(); V, f = reduce(V, f, 90 if n > 100 else 24); parts.append(dress(b, V, f, WALL, .002)); m = 9 if n > 100 else 5
    # the outline: fore wing, a notch, hind wing
    O = np.array([[.004, .010], [.020, .021], [.0355, .026], [.0365, .018], [.0310, .006], [.0275, .0005], [.0285, -.008], [.0230, -.020], [.0130, -.0225], [.0050, -.013]])
    for s in (1, -1):
        g = np.linspace(0, 1, m * 2); t = np.linspace(0, 1, len(O)); o = np.stack([np.interp(g, t, O[:, 0]), np.interp(g, t, O[:, 1])], 1); rows = [[np.array([s * (.0012 + (x - .0012) * r), .0008 * np.sin(r * 3), .001 + (z - .001) * r]) for x, z in o] for r in np.linspace(0, 1, 4 if n > 100 else 2)]; q = sheet(rows if s < 0 else [r[::-1] for r in rows], B("wL" if s > 0 else "wR"), 9, 0, 0, two=False); q.U = np.stack([np.clip(np.abs(q.P[:, 0]) / .04, 0, 1), np.clip((q.P[:, 2] + .026) / .054, 0, 1)], 1).astype(np.float32); q.O[:] = 1; q.L = np.repeat(np.linspace(0, 1, 4 if n > 100 else 2), len(o)).astype(np.float32) * 3; parts.append(q)
    return J, Skin.join(parts)
def moth_coat(S): return np.tile(np.array([0, 0, 1.0]), (len(S.P), 1))
KINDS = dict(iguana=dict(make=iguana, coat=iguana_coat, bones=IALL, up=IUP, lod=[6500, 1700, 380]), crab=dict(make=crab, coat=crab_coat, bones=CALL, up=CUP, lod=[3000, 900, 260]), moth=dict(make=moth, coat=moth_coat, bones=WALL, up=WUP, lod=[200, 60, 60]))
