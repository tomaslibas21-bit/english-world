"""The cats of the town: on walls, steps and warm stones. Same bones as the dog (life_dog.py)."""
import numpy as np
from life_kit import Body, Skin, ball, dress, reduce, sheet, nrm
from life_dog import ALL, UP, B, FUR, BARE, EYE, HORN, PINK, both, noise, ss, toes

def cat(n):
    J = both(dict(root=[0, .205, -.125], loin=[0, .207, -.05], chest=[0, .203, .03], neck=[0, .222, .105], head=[0, .270, .148], jaw=[0, .260, .172], tongue=[0, .2585, .185], tail1=[0, .213, -.160], tail2=[0, .214, -.225], tail3=[0, .210, -.290], tail4=[0, .213, -.355], earL=[.024, .310, .156],
        farmL=[.031, .178, .108], felbL=[.036, .128, .062], fwriL=[.034, .055, .076], ftoeL=[.034, .016, .088], thighL=[.028, .188, -.122], kneeL=[.042, .124, -.075], hockL=[.035, .062, -.155], htoeL=[.035, .015, -.137]))
    b = Body(0.0021); b.set(k=.026, skin=FUR, fur=.95, flow=(0, -.35, -1))
    b.ell("chest", (0, .178, .05), (.044, .056, .085), (-.06, 0, 0)).cone("chest", (0, .210, .085), (0, .211, -.02), .023, .024, (.85, 1, 1)).cone("loin", (0, .190, -.02), (0, .195, -.09), .046, .044, (.88, 1, 1)).ell("root", (0, .194, -.120), (.041, .042, .052)).ell("root", (0, .196, -.150), (.028, .03, .026)).ell("loin", (0, .160, -.06), (.027, .020, .05), fur=1.5, flow=(0, -.6, -1)); b.ell("chest", (0, .182, .115), (.031, .040, .030), fur=1.5, flow=(0, -1, -.2)); b.cone("neck", (0, .208, .095), (0, .262, .142), .037, .032, k=.028, fur=1.3, flow=(0, -.9, -.8))
    b.ell("farmL", (.030, .186, .080), (.0185, .050, .031), (.3, 0, 0), k=.02, mir=True, flow=(.1, -1, -.4)); b.cone("farmL", (.031, .170, .104), (.035, .130, .066), .021, .0175, k=.016, mir=True, flow=(0, -1, -.4)); b.cone("felbL", (.035, .133, .061), (.034, .056, .076), .0165, .0102, k=.010, mir=True, fur=.55, flow=(0, -1, -.3)); b.cone("fwriL", (.034, .056, .076), (.034, .024, .086), .0100, .0095, k=.006, mir=True, fur=.4, flow=(0, -1, 0)); b.ell("ftoeL", (.034, .0130, .094), (.0145, .0118, .0185), k=.007, mir=True, fur=.25, flow=(0, -.4, 1)); toes(b, "ftoeL", .034, .0105, .105, .0145, claw=.0005)
    b.ell("thighL", (.032, .164, -.105), (.021, .050, .043), (-.3, 0, 0), k=.022, mir=True, flow=(.1, -1, -.6)); b.cone("thighL", (.029, .182, -.122), (.041, .128, -.079), .032, .0225, k=.016, mir=True, flow=(0, -1, -.6)); b.cone("kneeL", (.041, .126, -.079), (.036, .067, -.148), .0200, .0098, k=.013, mir=True, fur=.6, flow=(0, -1, -.4)); b.cone("hockL", (.0355, .064, -.154), (.035, .022, -.141), .0095, .0088, k=.006, mir=True, fur=.4, flow=(0, -1, 0)); b.ell("htoeL", (.035, .0122, -.132), (.0136, .0110, .0180), k=.007, mir=True, fur=.25, flow=(0, -.4, 1)); toes(b, "htoeL", .035, .0098, -.120, .0136, claw=.0005)
    b.chain(["tail1", "tail2", "tail3", "tail4"], [J["tail1"], J["tail2"], J["tail3"], J["tail4"], [0, .232, -.412]], [.0140, .0122, .0115, .0108, .0085], k=.010, fur=1.5, flow=(0, 0, -1))
    b.set(k=.011, fur=.45, flow=(0, .3, -1)); b.ell("head", (0, .2850, .1610), (.0350, .0320, .0350), fur=.6).ell("head", (.0185, .2700, .1680), (.0185, .0205, .0230), mir=True, fur=1.1, flow=(.6, -.6, -1)); b.cone("head", (0, .2880, .1850), (0, .2745, .2030), .0120, .0062, k=.008, fur=.2); b.ell("head", (0, .2655, .1930), (.0140, .0110, .0145), fur=.25, flow=(0, 0, -1)); b.ell("head", (.0078, .2640, .2000), (.0088, .0074, .0078), k=.003, mir=True, fur=.25, flow=(.6, 0, -1)); b.ell("head", (.0160, .2838, .1905), (.0082, .0070, .0070), k=.004, sub=True, mir=True); b.cone("head", (.0085, .2895, .1965), (.0225, .2915, .1880), .0021, .0019, k=.003, mir=True, fur=.1)
    b.ell("head", (0, .2722, .2082), (.0044, .0030, .0026), k=.0012, skin=BARE, fur=0); b.cone("head", (0, .2700, .2095), (0, .2625, .2080), .0007, k=.0006, sub=True)
    j = Body(0.0021); j.set(k=.006, skin=FUR, fur=.3, flow=(0, -.2, -1)); j.ell("jaw", (0, .2555, .1905), (.0100, .0062, .0120)); j.ell("jaw", (0, .2560, .1760), (.0150, .0100, .0140)); j.ell("jaw", (0, .2605, .1880), (.0085, .0020, .0140), k=.002, skin=PINK, fur=0)
    t = Body(0.0016); t.set(k=.002, skin=PINK, fur=0); t.cone("tongue", (0, .2605, .178), (0, .2605, .1965), .0050, .0056, (1, .26, 1))
    keep = lambda V: np.clip(.10 + .80 * ss(.125, .165, V[:, 2]) * ss(.235, .255, V[:, 1]) + .7 * ss(.045, .02, V[:, 1]) + .2 * ss(.14, .06, V[:, 1]), 0, .93); parts = []
    for q, k in ((b, 1), (j, .05), (t, .03)): V, f = q.net(); V, f = reduce(V, f, max(30, int(n * k)), keep(V) if q is b and n > 1000 else None); parts.append(dress(q, V, f, ALL, .009 if q is b else .005, (j,) if q is b else (b,) if q is j else ()))
    m = 8 if n > 5000 else 5 if n > 1000 else 3
    for s in (1, -1):
        parts.append(ball((s * .0150, .2838, .1868), .0088, B("head"), EYE, m, look=(s * .34, .0, .94))); rows, nv, nu = [], 8 if n > 1000 else 4, 9 if n > 1000 else 5
        for a in np.linspace(0, 1, nv):
            w = .0232 * (1 - a ** 1.15) ** .80 * (1 + .12 * (1 - a) ** 3) + .0006; base = np.array([s * (.0235 + .0085 * a), .303 + .036 * a, .158 - .004 * a]); row = []
            for u in np.linspace(-1, 1, nu): row.append(base + np.array([s * .80 * u, -.18 * abs(u) * (1 - a), -.45 * u]) * w + np.array([s * -.35, 0, -.9]) * .0105 * (1 - u * u) * (1 - a * .8))
            rows.append(row if s > 0 else row[::-1])
        parts.append(sheet(rows, B("earL" if s > 0 else "earR"), FUR, .14, .0018, flow=(s * .3, 1, -.1)))
        if n > 5000: # whiskers
            for i in range(6):
                a0 = np.array([s * .0135, .2665 - .0025 * (i % 3), .2005 - .002 * (i // 3)]); d = nrm(np.array([s * 1, .22 - .17 * (i % 3) + .05 * (i // 3), .10 - .22 * (i // 3)])); L = .042 + .006 * (i % 2); r = [[a0 + d * L * t + np.array([0, -.010 * t * t + e * .00028 * (1 - .8 * t), 0]) for e in (-1, 1)] for t in (0, .35, .7, 1)]; parts.append(sheet(r, B("head"), 8, 0, 0))
    return J, Skin.join(parts)

def coat(S):
    P, N = S.P, S.N; x, y, z = P.T; no = noise(P, 30) - .5; bone = S.B[:, 0]; ear = (bone == B("earL")) | (bone == B("earR")); head = (z > .14) & (y > .24)
    pale = np.maximum.reduce([ss(.070, .095, z + no * .02) * ss(-.1, .4, N[:, 2] - N[:, 1] * .3 + no * .5) * (y < .245) * (y > .10), ss(.198, .204, z + no * .004) * (y < .272) * .95, (z > .165) * ss(.268, .260, y + no * .004) * .9, ss(.045, .030, y + no * .012) * .95, ss(-.4, -.85, N[:, 1] + no * .3) * (y > .10) * (z < .1) * .8]) * ~ear
    dark = (1 - pale) * (1 - .3 * (S.K != 0)); return np.stack([dark, pale * .95, (.92 + .14 * noise(P, 130, 3)) * (1 - .25 * ear)], 1)
KINDS = dict(cat=dict(make=cat, coat=coat, bones=ALL, up=UP, lod=[7000, 1900, 360]))
