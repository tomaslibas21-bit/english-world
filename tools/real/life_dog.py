"""A street dog of the coast, knee-high, short-haired, ears that tip over; and a cat from the same plan. Bones: ALL (both have the same ones)."""
import numpy as np
from life_kit import Body, Skin, F, ball, dress, reduce, sheet, nrm

SIDE = ["earL", "earR", "farmL", "felbL", "fwriL", "ftoeL", "farmR", "felbR", "fwriR", "ftoeR", "thighL", "kneeL", "hockL", "htoeL", "thighR", "kneeR", "hockR", "htoeR"]
ALL = ["root", "loin", "chest", "neck", "head", "jaw", "tongue", "tail1", "tail2", "tail3", "tail4"] + SIDE
UP = {"root": None, "loin": "root", "chest": "loin", "neck": "chest", "head": "neck", "jaw": "head", "tongue": "jaw", "tail1": "root", "tail2": "tail1", "tail3": "tail2", "tail4": "tail3", "earL": "head", "earR": "head"}
for s in "LR": UP |= {"farm" + s: "chest", "felb" + s: "farm" + s, "fwri" + s: "felb" + s, "ftoe" + s: "fwri" + s, "thigh" + s: "root", "knee" + s: "thigh" + s, "hock" + s: "knee" + s, "htoe" + s: "hock" + s}
FUR, BARE, EYE, FEATHER, SCALE, HORN, SHELL, PINK = range(8)
B = ALL.index
def both(j): return {**j, **{k[:-1] + "R": [-p[0], p[1], p[2]] for k, p in j.items() if k.endswith("L")}}
def noise(p, f, s=0):
    """Soft spots, 0 to 1, `f` to the metre."""
    q = np.asarray(p, float) * f + s * 7.13; i = np.floor(q); u = q - i; u = u * u * (3 - 2 * u); h = lambda a: (np.sin(a @ np.array([127.1, 311.7, 74.7])) * 43758.5453) % 1; o = 0
    for c in range(8): g = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); o = o + h(i + g) * np.prod(np.where(g, u, 1 - u), 1)
    return o
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def toes(b, bone, x, y, z, r, turn=0.0, claw=0.006):
    """Four toes with their claws at the front of a paw."""
    for i, (dx, dz) in enumerate([(-0.72, -0.25), (-0.25, 0.0), (0.25, 0.0), (0.72, -0.25)]):
        b.ell(bone, (x + dx * r * 1.05, y, z + dz * r), (r * 0.35, r * 0.42, r * 0.62), k=0.004, skin=FUR, mir=True, fur=0.12); b.cone(bone, (x + dx * r * 1.05, y - r * 0.02, z + dz * r + r * 0.5), (x + dx * r * 1.08, y - r * 0.26, z + dz * r + r * 0.5 + claw), r * 0.09, r * 0.03, k=0.001, skin=HORN, mir=True, fur=0)

def dog(n, ear):
    J = both(dict(root=[0, .445, -.23], loin=[0, .45, -.10], chest=[0, .445, .04], neck=[0, .485, .185], head=[0, .635, .305], jaw=[0, .617, .355], tongue=[0, .609, .40], tail1=[0, .462, -.295], tail2=[0, .495, -.372], tail3=[0, .558, -.425], tail4=[0, .628, -.437], earL=[.043, .70, .325],
        farmL=[.066, .385, .195], felbL=[.077, .278, .112], fwriL=[.074, .138, .133], ftoeL=[.073, .040, .158], thighL=[.058, .415, -.232], kneeL=[.080, .287, -.160], hockL=[.070, .152, -.296], htoeL=[.070, .038, -.268]))
    b = Body(0.0036); b.set(k=0.045, skin=FUR, fur=0.85, flow=(0, -.35, -1))
    b.ell("chest", (0, .392, .085), (.083, .122, .165), (-.10, 0, 0)).cone("chest", (0, .468, .135), (0, .465, -.02), .046, .05, (.8, 1, 1)).cone("loin", (0, .418, -.02), (0, .432, -.16), .088, .070, (.84, 1, 1)).ell("root", (0, .427, -.222), (.074, .076, .095), (.1, 0, 0)).ell("root", (0, .432, -.275), (.048, .05, .045))
    b.ell("chest", (0, .385, .205), (.058, .075, .060), k=.05, fur=1.3, flow=(0, -1, -.2)).cone("neck", (0, .455, .175), (0, .605, .292), .080, .057, (.84, 1, 1), k=.05, fur=1.35, flow=(0, -.9, -.8))
    # shoulder and foreleg
    b.ell("farmL", (.062, .405, .150), (.034, .098, .058), (.32, 0, 0), k=.035, mir=True, flow=(.1, -1, -.4)); b.cone("farmL", (.066, .372, .192), (.075, .282, .118), .043, .035, k=.03, mir=True, flow=(0, -1, -.4)); b.cone("felbL", (.075, .285, .108), (.073, .14, .134), .0315, .0185, k=.018, mir=True, fur=.45, flow=(0, -1, -.3)); b.cone("felbL", (.076, .292, .086), (.076, .26, .10), .012, .014, k=.02, mir=True, fur=.5)
    b.cone("fwriL", (.073, .138, .134), (.073, .055, .153), .0195, .0165, k=.012, mir=True, fur=.3, flow=(0, -1, 0)); b.ell("ftoeL", (.073, .026, .172), (.0265, .0215, .034), k=.014, mir=True, fur=.2, flow=(0, -.4, 1)); toes(b, "ftoeL", .073, .019, .196, .0265)
    # thigh and hind leg
    b.ell("thighL", (.066, .362, -.205), (.036, .100, .074), (-.35, 0, 0), k=.04, mir=True, flow=(.1, -1, -.6)); b.cone("thighL", (.062, .40, -.232), (.078, .292, -.168), .058, .042, k=.03, mir=True, flow=(0, -1, -.6)); b.cone("thighL", (.060, .39, -.275), (.070, .30, -.245), .026, .016, k=.035, mir=True, fur=1.6, flow=(0, -1, -.7))
    b.cone("kneeL", (.079, .285, -.166), (.071, .165, -.284), .0375, .0165, k=.024, mir=True, fur=.5, flow=(0, -1, -.4)); b.cone("kneeL", (.074, .25, -.235), (.070, .16, -.306), .013, .0085, k=.016, mir=True, fur=.5); b.cone("hockL", (.070, .157, -.300), (.070, .055, -.277), .0170, .0155, k=.010, mir=True, fur=.3, flow=(0, -1, 0)); b.ell("htoeL", (.070, .025, -.258), (.025, .0205, .033), k=.014, mir=True, fur=.2, flow=(0, -.4, 1)); toes(b, "htoeL", .070, .018, -.234, .0250)
    # tail
    b.chain(["tail1", "tail2", "tail3", "tail4"], [J["tail1"], J["tail2"], J["tail3"], J["tail4"], [0, .690, -.415]], [.0245, .0205, .0175, .014, .007], k=.018, fur=2.1, flow=(0, -.5, -1))
    # head: skull, brows, cheeks, muzzle, lips
    b.set(k=.022, fur=.33, flow=(0, .35, -1)); b.ell("head", (0, .663, .335), (.060, .054, .063), fur=.5).ell("head", (0, .642, .308), (.054, .055, .052), k=.04, fur=.8).ell("head", (.040, .632, .352), (.024, .035, .043), mir=True, fur=.5); b.cone("head", (0, .645, .385), (0, .631, .465), .0365, .0245, (.92, .92, 1)); b.ell("head", (.0235, .687, .376), (.017, .0095, .017), (0, .3, -.2), k=.016, mir=True)
    b.ell("head", (.0150, .616, .438), (.0125, .0195, .043), (0, .10, 0), k=.012, mir=True, fur=.2, flow=(0, -.3, -1)); b.ell("head", (.0350, .6680, .3905), (.0120, .0085, .012), k=.006, sub=True, mir=True); b.cone("head", (.0215, .6765, .4010), (.0415, .6735, .3815), .0042, .0036, k=.004, mir=True, fur=.1); b.cone("head", (.0225, .6605, .4030), (.0410, .6610, .3850), .0036, .0032, k=.004, mir=True, fur=.1)
    b.ell("head", (0, .6370, .4870), (.0165, .0122, .0122), k=.0025, skin=BARE, fur=0); b.ell("head", (.0078, .6362, .4972), (.0036, .0033, .006), k=.0012, sub=True, skin=HORN, mir=True); b.cone("head", (0, .632, .4995), (0, .612, .4880), .0014, .0014, k=.001, sub=True, skin=HORN)
    j = Body(0.0036); j.set(k=.014, skin=FUR, fur=.22, flow=(0, -.2, -1)); j.cone("jaw", (.020, .600, .365), (.0080, .5965, .449), .0165, .0110, (1, .74, 1), mir=True); j.ell("jaw", (0, .5985, .450), (.0145, .0105, .0150)); j.ell("jaw", (0, .599, .375), (.030, .020, .030)); j.ell("jaw", (0, .609, .405), (.0140, .0035, .050), k=.003, skin=HORN, fur=0)
    t = Body(0.003); t.set(k=.006, skin=PINK, fur=0); t.cone("tongue", (0, .6105, .375), (0, .6105, .456), .0140, .0150, (1, .30, 1)); t.cone("tongue", (0, .6138, .38), (0, .6138, .454), .0024, k=.004, sub=True)
    keep = lambda V: np.clip(.10 + .75 * ss(.27, .36, V[:, 2]) * ss(.56, .62, V[:, 1]) + .75 * ss(.10, .045, V[:, 1]) + .25 * ss(.3, .15, V[:, 1]), 0, .93)
    if n > 1500: V, f = b.net(); V, f = reduce(V, f, n, keep(V)); parts = [dress(b, V, f, ALL, .016, (j,))]
    else: V, f = b.net(); V, f = reduce(V, f, n); parts = [dress(b, V, f, ALL, .02)]
    for q, k in ((j, .09), (t, .035)): V, f = q.net(); V, f = reduce(V, f, max(40, int(n * k))); parts.append(dress(q, V, f, ALL, .01, (b,) if q is j else ()))
    m = 8 if n > 5000 else 5 if n > 1500 else 3
    for s in (1, -1): parts.append(ball((s * .0318, .6683, .3880), .0104, B("head"), EYE, m, look=(s * .50, .02, .86)))
    # ears: broad at the foot, the upper third tips over forwards and out
    for s in (1, -1):
        rows, nv, nu = [], 15 if n > 1500 else 7, 9 if n > 1500 else 5
        for a in np.linspace(0, 1, nv):
            w = .036 * (1 - a) ** .78 * (1 - .18 * (1 - a) ** 5) + .0015; fold = ss(.44, .66, a) * ear; up = np.array([s * (.42 - .20 * fold), 1 - 1.85 * fold, -.22 + 1.02 * fold]); base = rows_mid + nrm(up) * .088 / (nv - 1) if a > 0 else np.array([s * .043, .696, .322]); rows_mid = base; row = []
            for u in np.linspace(-1, 1, nu): c = np.array([s * .72 * u, -.10 * abs(u) * (1 - a), -.70 * u]) * w; cup = .017 * (u * u) * (1 - a * .75); row.append(base + c + np.array([s * .55, .0, .83]) * cup)
            rows.append(row if s > 0 else row[::-1])
        parts.append(sheet(rows, B("earL" if s > 0 else "earR"), FUR, .16, .0045 if n > 1500 else .003, flow=(s * .3, 1, -.1)))
    S = Skin.join(parts); return J, S

def dog_coat(S):
    """How much of the second (dark) and third (pale) colour each point has, and a shade."""
    P, N = S.P, S.N; x, y, z = P.T; no = noise(P, 14) * .6 + noise(P, 34, 1) * .4 - .5; bone = S.B[:, 0]; ear = (bone == B("earL")) | (bone == B("earR")); tail = (bone >= B("tail1")) & (bone <= B("tail4"))
    back = ss(.30, .80, N[:, 1] + no * .5) * ss(.40, .46, y) * (z < .27); muzzle = ss(.438, .472, z + no * .02) * (y > .55); dark = np.maximum.reduce([back * .75, muzzle * .85, ear * .8, tail * ss(-.2, .7, N[:, 1] - N[:, 2] + no) * .5]); eyes = np.exp(-((np.abs(x) - .031) ** 2 + (y - .667) ** 2 + (z - .39) ** 2) / .016 ** 2); dark = np.maximum(dark, eyes * .7)
    chest = ss(.10, .16, z + no * .06) * ss(-.15, .35, N[:, 2] + no * .4 - N[:, 1] * .4) * ss(.27, .33, y) * ss(.53, .47, y) * (np.abs(x) < .055); paws = ss(.085, .05, y + no * .05); belly = ss(-.35, -.85, N[:, 1] + no * .3) * (y > .25) * (z < .25); tip = tail * ss(.655, .675, y); pale = np.maximum.reduce([chest, paws * .9, belly * .7, tip * .9]); dark = dark * (1 - pale)
    return np.stack([dark, pale, .92 + .16 * noise(P, 60, 3)], 1)
