"""The town's birds. Each has two pairs of wings: folded ones that lie on the body (bones foldL, foldR) and spread ones of single feathers (wing1 to 3);
the game shows one pair or the other (a bone's size 0 hides what hangs on it)."""
import numpy as np
from life_kit import Body, Skin, ball, dress, reduce, sheet, nrm
from life_dog import BARE, EYE, FEATHER, FUR, HORN, both, noise, ss

COVERT = 10
ALL = ["root", "neck1", "neck2", "head", "jaw", "tail", "legL", "shankL", "toeL", "legR", "shankR", "toeR", "wing1L", "wing2L", "wing3L", "wing1R", "wing2R", "wing3R", "foldL", "foldR"]
UP = {"root": None, "neck1": "root", "neck2": "neck1", "head": "neck2", "jaw": "head", "tail": "root", "foldL": "root", "foldR": "root"}
for s in "LR": UP |= {"leg" + s: "root", "shank" + s: "leg" + s, "toe" + s: "shank" + s, "wing1" + s: "root", "wing2" + s: "wing1" + s, "wing3" + s: "wing2" + s}
B = ALL.index

def blade(a, d, L, w, bone, up, fine, bend=.12, tip=.35, kind=FEATHER, lift=0):
    """One feather from `a` along `d`: `w` half as wide, round at its end, hanging a little towards its tip."""
    d, up = nrm(np.array(d, float)), nrm(np.array(up, float)); s = nrm(np.cross(d, up)); T = np.linspace(0, 1, 6 if fine else 3); rows = []
    for t in T: q = w * min(1, .55 + t * 1.2) * (1 - max(0, (t - (1 - tip)) / tip) ** 2.6 * .93); c = np.array(a) + d * L * t - up * (bend * L * t * t) + up * lift; rows.append([c - s * q, c + up * w * .10, c + s * q])
    return sheet(rows, bone, kind, 0, 0, two=False)

def wings(J, fine, o):
    """The spread wings, their feathers one over the other: `prim`, `sec`: how many, how long (from, to), how wide."""
    parts = []
    for s in (1, -1):
        e = "L" if s > 0 else "R"; m = np.array([s, 1, 1]); S, E, W, T = [np.array(J["wing1L"]) * m, np.array(J["wing2L"]) * m, np.array(J["wing3L"]) * m, np.array(o["tip"]) * m]; up = [0, 1, 0]; f = (lambda a: a) if s > 0 else (lambda a: a)
        n, (l0, l1), w = o["prim"]; n = n if fine else max(3, n // 2); w = w if fine else w * 1.9
        for i in range(n): t = i / (n - 1); a = W + (T - W) * (.10 + .90 * t); g = np.radians(np.interp(t, [0, .5, 1], o["fan"])); d = [s * np.sin(g), 0, -np.cos(g)]; parts.append(blade(a, d, l0 + (l1 - l0) * (1 - (1 - t) ** 1.6), w, B("wing3" + e), up, fine, .10, .5, lift=-.0009 * i))
        n, (l0, l1), w = o["sec"]; n = n if fine else max(3, n // 2); w = w if fine else w * 1.9
        for i in range(n): t = i / (n - 1); inner = t * 1.35 - .35; a = E + (W - E) * inner if inner > 0 else S + (E - S) * (1 + inner / .35 * .75); parts.append(blade(a, [s * (.10 + .25 * t), 0, -1], l0 + (l1 - l0) * t, w, B("wing2" + e) if inner > 0 else B("wing1" + e), up, fine, .14, .3, lift=.0009 * (n - i)))
        # the arm and the small feathers over it: thick in front, thin behind
        P = [S - (E - S) * .25, S, E, W, W + (T - W) * .55, T]; bo = [(B("root"), B("wing1" + e), .5), (B("root"), B("wing1" + e), .8), (B("wing1" + e), B("wing2" + e), .5), (B("wing2" + e), B("wing3" + e), .5), (B("wing3" + e),) * 2 + (0,), (B("wing3" + e),) * 2 + (0,)]; C = [o["arm"] * k for k in (1.25, 1.2, 1.0, .8, .5, .16)]; prof = [(-.0, .0), (.10, .26), (.35, .30), (.7, .14), (1, .02), (.6, -.04), (.2, -.16), (0, 0)] if fine else [(0, 0), (.25, .26), (1, .02), (.3, -.14), (0, 0)]
        rows = [[p + np.array([0, h * c * .55, .16 * c - z * c]) for z, h in prof] for p, c in zip(P, C)]; q = sheet(rows if s < 0 else [r[::-1] for r in rows], bo, FUR, 0, 0, two=False); q.U[:] = 0; parts.append(q)
    return parts
def fan(a, n, L, w, spread, fine, slope=-.10, keel=0.0):
    n = n if fine else max(3, n // 2); return [blade(np.array(a) + [t * w * .5, -abs(t) * .002 - .0005 * abs(i - n / 2), 0], [np.sin(t * spread), slope + keel * abs(t), -np.cos(t * spread)], L * (1 - .10 * t * t), w * (1 if fine else 1.8), B("tail"), [keel * -np.sign(t) * abs(t) * 2, 1, 0], fine, .03, .3) for i, t in enumerate(np.linspace(-1, 1, n))]
def legs(b, J, r, foot, web=False, back=.6):
    """Thin legs with three toes ahead and one behind; `foot`: how long the middle toe is."""
    h, a, t = J["legL"], J["shankL"], J["toeL"]; b.set(k=r * .8, skin=BARE, fur=0); b.cone("legL", h, a, r * 2.6, r * 1.05, skin=FUR, k=r * 3, mir=True); b.cone("shankL", a, t, r, r * .9, mir=True)
    for g, L in ((0, 1), (.62, .82), (-.62, .82), (np.pi, back)):
        if L: d = np.array([np.sin(g), 0, np.cos(g)]) * foot * L; e = np.array(t) + d; b.cone("toeL", [t[0], r * 1.0, t[2]], [e[0], r * .75, e[2]], r * .85, r * .5, mir=True); b.cone("toeL", [e[0], r * .75, e[2]], [e[0] + d[0] * .16, r * .25, e[2] + d[2] * .16], r * .38, r * .12, mir=True, skin=HORN)
    return [sheet([[np.array([s * t[0], r * .7, t[2]]) + np.array([s * np.sin(g) * u, 0, np.cos(g) * u]) * foot * (.86 if abs(g) < .1 else .80) for g in ((.62, .3, 0, -.3, -.62) if s > 0 else (-.62, -.3, 0, .3, .62))] for u in (.05, .55, 1)], B("toe" + ("L" if s > 0 else "R")), BARE, 0, 0, two=False) for s in (1, -1)] if web else []
def build(b, J, n, parts, keep=None, more=(), soft=.012):
    out = []
    for i, q in enumerate((b, *more)): V, f = q.net(); V, f = reduce(V, f, int(n * q.lod), keep(V) if keep and i == 0 and n > 600 else None); out.append(dress(q, V, f, ALL, soft, more if i == 0 else (b,)))
    return J, Skin.join(out + parts)

def pigeon(n, slim=False):
    fine = n > 1500; J = both(dict(root=[0, .138, -.01], neck1=[0, .160, .058], neck2=[0, .195, .083], head=[0, .232, .098], jaw=[0, .236, .118], tail=[0, .130, -.092], legL=[.018, .108, .004], shankL=[.021, .048, -.014], toeL=[.021, .007, .000], wing1L=[.030, .163, .038], wing2L=[.092, .168, .012], wing3L=[.140, .170, .046], foldL=[.036, .165, .045]))
    b = Body(.0021 if fine else .003); b.set(k=.020, skin=FUR, fur=0, flow=(0, 0, -1)); b.ell("root", (0, .136, -.010), (.044, .043, .082), (-.24, 0, 0)).ell("root", (0, .143, .044), (.041, .042, .042)).ell("root", (0, .131, -.075), (.026, .020, .042), (.05, 0, 0)); b.cone("neck1", (0, .158, .060), (0, .196, .084), .0315, .0235).cone("neck2", (0, .196, .084), (0, .232, .098), .0225, .0165); b.ell("head", (0, .2425, .1030), (.0150, .0160, .0195), k=.012)
    b.cone("head", (0, .2405, .120), (0, .2355, .1425), .0050, .0019, (.9, 1, 1), k=.004, skin=HORN); b.ell("head", (0, .2455, .1255), (.0048, .0030, .0050), k=.0015, skin=8); parts = legs(b, J, .0033, .030)
    w = Body(.0021 if fine else .003, lod=.30); w.set(k=.006, skin=COVERT, fur=0, flow=(0, 0, -1)); w.ell("foldL", (.0345, .149, .005), (.0125, .0340, .062), (-.20, .10, .22), mir=True); w.cone("foldL", (.0335, .143, -.03), (.0110, .131, -.148), .0215, .0060, (.32, 1, 1), mir=True)
    parts += [ball((s * .0118, .2465, .1085), .0048, B("head"), EYE, 6 if fine else 3, look=(s, .05, .30)) for s in (1, -1)]; parts += fan((0, .131, -.095), 9, .078, .0135, .30, fine); parts += wings(J, fine, dict(tip=[.225, .170, .036], prim=(10, (.095, .130), .0150), sec=(10, (.085, .082), .0125), fan=(18, 40, 78), arm=.062)); return build(b, J, n * .5, parts, lambda V: np.clip(.15 + .7 * ss(.20, .225, V[:, 1]) + .5 * ss(.06, .03, V[:, 1]), 0, .9), (w,))
def pigeon_coat(S):
    P, N = S.P, S.N; x, y, z = P.T; bone = S.B[:, 0]; fold = bone >= B("foldL"); wing = (bone >= B("wing1L")) & ~fold; tail = bone == B("tail"); head = bone >= B("neck1"); f = S.K == FEATHER
    dark = np.where(fold, ss(-.095, -.115, z), 0) + np.where(tail & f, ss(.62, .80, S.U[:, 1]) * .9, 0) + np.where(wing & f, ss(.55, .9, S.U[:, 1]) * .75, 0) + np.where((bone == B("head")), .35, 0); neck = np.where((bone == B("neck1")) | (bone == B("neck2")) | (z > .05) & (y > .13) & ~fold & ~wing & (S.K == FUR), ss(.245, .225, y) * ss(.125, .165, y), 0); return np.stack([np.clip(dark, 0, 1), neck, .93 + .12 * noise(P, 120, 2)], 1)

def grackle(n):
    fine = n > 1500; J = both(dict(root=[0, .150, -.01], neck1=[0, .182, .050], neck2=[0, .210, .072], head=[0, .236, .090], jaw=[0, .240, .112], tail=[0, .134, -.078], legL=[.015, .118, .002], shankL=[.018, .060, -.018], toeL=[.018, .006, .000], wing1L=[.024, .176, .030], wing2L=[.076, .180, .006], wing3L=[.118, .182, .036], foldL=[.028, .178, .036]))
    b = Body(.0021 if fine else .003); b.set(k=.018, skin=FUR, fur=0, flow=(0, 0, -1)); b.ell("root", (0, .150, -.012), (.032, .033, .070), (-.40, 0, 0)).ell("root", (0, .166, .032), (.030, .031, .034)).ell("root", (0, .134, -.066), (.017, .014, .034), (-.2, 0, 0)); b.cone("neck1", (0, .176, .046), (0, .210, .072), .0235, .0180).cone("neck2", (0, .210, .072), (0, .236, .090), .0175, .0145); b.ell("head", (0, .2430, .0965), (.0125, .0130, .0190), k=.012); b.cone("head", (0, .2420, .112), (0, .2400, .1500), .0058, .0012, (.85, 1, 1), k=.004, skin=HORN); parts = legs(b, J, .0025, .027)
    w = Body(.0021 if fine else .003, lod=.30); w.set(k=.006, skin=COVERT, fur=0, flow=(0, 0, -1)); w.ell("foldL", (.0260, .160, .002), (.0090, .0260, .050), (-.36, .10, .2), mir=True); w.cone("foldL", (.0245, .150, -.03), (.0100, .121, -.112), .0165, .0050, (.32, 1, 1), mir=True)
    parts += [ball((s * .0100, .2460, .1010), .0040, B("head"), EYE, 6 if fine else 3, look=(s, .05, .35)) for s in (1, -1)]; parts += fan((0, .135, -.082), 9, .195, .0115, .13, fine, -.10, .16); parts += wings(J, fine, dict(tip=[.176, .182, .028], prim=(9, (.078, .100), .0135), sec=(9, (.074, .072), .0115), fan=(18, 40, 74), arm=.052)); return build(b, J, n * .5, parts, lambda V: np.clip(.15 + .7 * ss(.215, .235, V[:, 1]) + .5 * ss(.06, .03, V[:, 1]), 0, .9), (w,))
def grackle_coat(S): bone = S.B[:, 0]; fold = bone >= B("foldL"); wing = (bone >= B("wing1L")) & ~fold; return np.stack([np.where(fold | wing | (bone == B("tail")), .8, 0), np.where((bone >= B("neck1")) & (bone <= B("head")), 1., 0) * (S.K == FUR), .93 + .12 * noise(S.P, 120, 2)], 1)

def gull(n):
    fine = n > 1500; J = both(dict(root=[0, .180, -.01], neck1=[0, .202, .075], neck2=[0, .235, .100], head=[0, .268, .116], jaw=[0, .268, .146], tail=[0, .172, -.110], legL=[.022, .142, .005], shankL=[.025, .078, -.010], toeL=[.025, .007, .004], wing1L=[.034, .208, .050], wing2L=[.125, .222, .020], wing3L=[.225, .222, .078], foldL=[.040, .205, .055]))
    b = Body(.0026 if fine else .004); b.set(k=.024, skin=FUR, fur=0, flow=(0, 0, -1)); b.ell("root", (0, .178, -.010), (.050, .050, .105), (-.10, 0, 0)).ell("root", (0, .184, .055), (.046, .048, .050)).ell("root", (0, .174, -.100), (.027, .021, .050)); b.cone("neck1", (0, .200, .075), (0, .236, .102), .0360, .0285).cone("neck2", (0, .236, .102), (0, .268, .116), .0275, .0225); b.ell("head", (0, .2770, .1230), (.0200, .0205, .0275), k=.014); b.cone("head", (0, .2730, .148), (0, .2690, .1830), .0068, .0050, (.62, 1, 1), k=.005, skin=HORN); b.cone("head", (0, .2690, .183), (0, .2625, .1890), .0050, .0014, (.62, 1, 1), k=.004, skin=HORN); parts = legs(b, J, .0036, .036, True, .3)
    w = Body(.0026 if fine else .004, lod=.30); w.set(k=.008, skin=COVERT, fur=0, flow=(0, 0, -1)); w.ell("foldL", (.0385, .195, .005), (.0140, .0360, .078), (-.10, .08, .30), mir=True); w.cone("foldL", (.0350, .190, -.03), (.0060, .184, -.215), .0230, .0040, (.32, 1, 1), mir=True)
    parts += [ball((s * .0152, .2800, .1330), .0045, B("head"), EYE, 6 if fine else 3, look=(s, .05, .35)) for s in (1, -1)]; parts += fan((0, .173, -.118), 9, .100, .0170, .28, fine); parts += wings(J, fine, dict(tip=[.345, .222, .070], prim=(10, (.120, .185), .0190), sec=(13, (.110, .095), .0160), fan=(16, 42, 82), arm=.074)); return build(b, J, n * .5, parts, lambda V: np.clip(.15 + .7 * ss(.24, .265, V[:, 1]) + .4 * ss(.07, .04, V[:, 1]), 0, .9), (w,))
def gull_coat(S):
    P, N = S.P, S.N; x, y, z = P.T; bone = S.B[:, 0]; fold = bone >= B("foldL"); wing = (bone >= B("wing1L")) & ~fold; f = S.K == FEATHER; top = N[:, 1] > -.1; prim = f & ((bone == B("wing3L")) | (bone == B("wing3R")))
    grey = np.where(fold, 1, 0) + np.where(wing & (f | top), .95, 0) + np.where((bone == B("root")) & (y > .20) & (z < .04), 1, 0); black = np.where(fold, ss(-.105, -.125, z), 0) + np.where(prim, ss(.30, .62, S.U[:, 1] + (np.abs(x) - .3) * 1.4), 0) + np.where(bone == B("head"), .30 * ss(.125, .105, z) * ss(.262, .28, y), 0); black = np.clip(black, 0, 1); return np.stack([np.clip(grey, 0, 1) * (1 - black), black, .95 + .08 * noise(P, 100, 2)], 1)

def pelican(n):
    fine = n > 1500; J = both(dict(root=[0, .300, -.03], neck1=[0, .385, .165], neck2=[0, .520, .175], head=[0, .650, .150], jaw=[0, .640, .185], tail=[0, .285, -.290], legL=[.060, .220, .010], shankL=[.070, .105, -.010], toeL=[.070, .012, .010], wing1L=[.085, .370, .110], wing2L=[.330, .400, .030], wing3L=[.560, .400, .160], foldL=[.095, .365, .120]))
    b = Body(.006 if fine else .009); b.set(k=.055, skin=FUR, fur=0, flow=(0, 0, -1)); b.ell("root", (0, .295, -.030), (.120, .115, .235), (-.18, 0, 0)).ell("root", (0, .320, .110), (.108, .110, .105)).ell("root", (0, .285, -.250), (.060, .045, .085)); b.cone("neck1", (0, .350, .150), (0, .420, .205), .075, .047, k=.05).cone("neck1", (0, .420, .205), (0, .520, .175), .044, .034).cone("neck2", (0, .520, .175), (0, .610, .125), .033, .030).cone("neck2", (0, .610, .125), (0, .655, .150), .030, .031); b.ell("head", (0, .668, .172), (.0310, .0320, .0480), (.25, 0, 0), k=.02)
    b.cone("head", (0, .662, .200), (0, .455, .420), .0190, .0110, (1, .75, 1), k=.012, skin=HORN); b.cone("head", (0, .455, .420), (0, .432, .428), .0110, .0050, k=.004, skin=HORN); parts = legs(b, J, .0110, .095, True, .4)
    j = Body(.006 if fine else .009, lod=.22); j.set(k=.018, skin=BARE, fur=0, flow=(0, -1, 0)); j.ell("jaw", (0, .585, .222), (.0125, .030, .075), (.82, 0, 0)); j.cone("jaw", (0, .625, .185), (0, .490, .345), .0130, .0070, (.8, 1, 1))
    w = Body(.006 if fine else .009, lod=.34); w.set(k=.018, skin=COVERT, fur=0, flow=(0, 0, -1)); w.ell("foldL", (.095, .325, .010), (.032, .088, .180), (-.16, .08, .28), mir=True); w.cone("foldL", (.088, .310, -.07), (.030, .285, -.360), .062, .018, (.30, 1, 1), mir=True)
    parts += [ball((s * .0255, .6750, .1850), .0070, B("head"), EYE, 6 if fine else 3, look=(s, .05, .35)) for s in (1, -1)]; parts += fan((0, .285, -.300), 9, .150, .030, .40, fine); parts += wings(J, fine, dict(tip=[.790, .400, .130], prim=(10, (.230, .330), .0400), sec=(16, (.215, .185), .0310), fan=(14, 36, 70), arm=.170)); return build(b, J, n * .5, parts, lambda V: np.clip(.15 + .7 * ss(.62, .66, V[:, 1]) + .3 * ss(.12, .05, V[:, 1]), 0, .9), (j, w), .03)
def pelican_coat(S):
    P, N = S.P, S.N; x, y, z = P.T; bone = S.B[:, 0]; fold = bone >= B("foldL"); wing = (bone >= B("wing1L")) & ~fold; f = S.K == FEATHER; neck = ((S.K == FUR)) & (y > .40) & ~fold & ~wing; prim = f & ((bone == B("wing3L")) | (bone == B("wing3R"))); head = neck & (y > .615)
    dark = np.where(prim, .95, 0) + np.where(f & ~prim & wing, .45 * ss(.5, 1, S.U[:, 1]), 0) + np.where(fold, ss(-.20, -.27, z) * .9, 0) + np.where((bone == B("root")) & (N[:, 1] < -.1), .35, 0) + np.where(neck & ~head, .55 * ss(.0, -.55, N[:, 2]), 0); return np.stack([np.clip(dark, 0, 1), np.where(neck, ss(.40, .45, y) * .95, 0) * (1 - np.clip(dark, 0, 1)), .92 + .16 * noise(P, 40, 2)], 1)

K = lambda make, coat, lod: dict(make=make, coat=coat, bones=ALL, up=UP, lod=lod)
KINDS = dict(pigeon=K(pigeon, pigeon_coat, [3200, 900, 170]), grackle=K(grackle, grackle_coat, [3000, 860, 160]), gull=K(gull, gull_coat, [3400, 900, 170]), pelican=K(pelican, pelican_coat, [4600, 1200, 220]))
