"""What the two main characters wear in the water, cut, sewn and draped with the tools of hero_wear.py: his swim shorts down to the
middle of the thigh; her swimsuit in one piece and short surf shorts over it.
python3 swim_wear.py man|woman DIR   (reads DIR/<who>-body.npz, writes DIR/<who>-trunks|suit|surfs-cloth.npz)"""
import os, sys, numpy as np
sys.path.insert(0, __file__.rsplit("/", 1)[0])
import hero_wear as H
from hero_wear import *
crotch = J0["thigh_l"][2]; outseam = lambda v, L: v[:, 2] - (crotch + .003); middle = lambda v, L: v[:, 0]; TH = J0["thigh_l"][1]; S = {}
band = lambda deep: (lambda v, L: smooth(Y(v).max() - deep, Y(v).max() - deep * .35, Y(v)))
if MAN:
    LO, HI = TH - .270, PEL + .040
    S["trunks"] = dict(keep=(P0[:, 1] < HI + .035) & (P0[:, 1] > LO - .07) & (ARM < .3), out=lambda p, a, t: .0045 + .005 * smooth(PEL + .02, PEL - .08, p[:, 1]) + .016 * smooth(PEL - .06, LO, p[:, 1]), cuts=[lambda v, L: Y(v) - LO - .010 * smooth(.04, .17, np.abs(v[:, 0])), lambda v, L: HI - .010 * smooth(.02, .10, v[:, 2]) - Y(v)], seams=[outseam, middle], soft=4,
        pin=band(.050), bend=1.1, stiff=26, snug=.0034, loose=lambda v, L: .012 + .030 * smooth(PEL - .02, LO, Y(v)))
else:
    # the swimsuit: a round neck in front, a deeper one behind, broad straps over the middle of the shoulders, high under the arms
    def soft_max(a, b, k=.022): h = np.clip(.5 + .5 * (a - b) / k, 0, 1); return b + (a - b) * h + k * h * (1 - h)
    FRONT = lambda v: SH[1] - .046 + 3.0 * v[:, 0] ** 2; BACK = lambda v: SH[1] - .118 + 3.4 * v[:, 0] ** 2; UNDER = lambda v: SH[1] - .052 - .014 * smooth(.02, -.05, v[:, 2] - NECK[2]); STRAP = lambda v: .0185 - np.abs(np.abs(v[:, 0]) - .083 - .10 * np.clip(SH[1] + .02 - Y(v), -.02, .12))
    def scoop(v, L): a = np.where(fr(v) > -.03, FRONT(v), BACK(v)) - Y(v); a = np.minimum(a, .124 - np.abs(v[:, 0]) + .6 * np.clip(UNDER(v) - Y(v), -.5, .5)); return soft_max(a, STRAP(v))
    S["suit"] = dict(keep=(P0[:, 1] > PEL - .045) & (P0[:, 1] < NECK[1] + .03) & (ARM < .7), out=lambda p, a, t: p[:, 1] * 0 + .0025, cuts=[lambda v, L: np.where(np.abs(v[:, 0]) < .11, 1, 1) * np.minimum(scoop(v, L), .3), lambda v, L: Y(v) - PEL + .010], seams=[lambda v, L: v[:, 2] - (NECK[2] - .012)], soft=3, tight=True)
    LO, HI = TH - .158, PEL + .046
    S["surfs"] = dict(keep=(P0[:, 1] < HI + .035) & (P0[:, 1] > LO - .07) & (ARM < .3), out=lambda p, a, t: .0050 + .003 * smooth(PEL + .02, PEL - .05, p[:, 1]) + .010 * smooth(PEL - .05, LO, p[:, 1]), cuts=[lambda v, L: Y(v) - LO - .020 * smooth(.03, .16, np.abs(v[:, 0])), lambda v, L: HI - .008 * smooth(.02, .10, v[:, 2]) - Y(v)], seams=[outseam, middle], soft=4,
        pin=band(.060), bend=3.0, stiff=36, snug=.0052, loose=lambda v, L: .002 + .014 * smooth(PEL - .02, LO, Y(v)), clear=("suit", .0024))
G.clear(); G.update(S)
def fit(r):
    """Stretch cloth: close on the body all over, smooth over the chest, spanned only where the body is hollow."""
    B = P[:13380].copy(); f = np.array([q for q in body_f if len(q) == 4]); a, b = np.concatenate([f[:, i] for i in range(4)] * 2), np.concatenate([f[:, (i + 1) % 4] for i in range(4)] + [f[:, (i + 3) % 4] for i in range(4)]); d = np.maximum(np.bincount(a, minlength=13380), 1); t = (ARM[:13380] < .2) & (B[:, 1] < SH[1] - .03) & (B[:, 1] > SH[1] - .22) & (B[:, 2] > NECK[2]); w = np.zeros(13380)
    for k in (1, -1): m = np.where(t & (B[:, 0] * k > .03))[0]; tip = B[m[B[m, 2].argmax()]]; print("  tip", tip.round(3)); w = np.maximum(w, smooth(.030, .014, np.linalg.norm(B - tip, axis=1)))
    for _ in range(10): B += (np.stack([np.bincount(a, B[b, c], 13380) for c in range(3)], 1) / d[:, None] - B) * (w * .5)[:, None]
    T = BVHTree.FromPolygons([tuple(x) for x in B], [list(q) for q in body_f if max(ARM[j] for j in q) < .62]); v = r["v"].copy(); L = r["L"]
    def hold(v, lo, hi):
        for k in range(len(v)):
            c, n, _, _ = T.find_nearest(tuple(v[k])); c, n = np.array(c), np.array(n); s = (v[k] - c) @ n; x, y, z = v[k]; hollow = smooth(.085, .045, abs(x)) * smooth(SH[1] - .36, SH[1] - .19, y) * smooth(SH[1] - .03, SH[1] - .06, y) * (z > NECK[2]) + smooth(.05, .02, abs(x)) * smooth(NECK[2] - .005, NECK[2] - .055, z) * .5; v[k] += n * (max(lo, min(s, hi + .025 * hollow)) - s)
        return v
    v = hold(v, .0020, .0030)
    for _ in range(5): v = hold(calm(v, r["f1"], 2, .5), .0018, .0032)
    for _ in range(3): v = hold(trim(v, r["f1"], 12), .0014, .0026)
    r["v"] = v; return r
if __name__ == "__main__":
    for nm in (os.environ["ONLY"].split(",") if "ONLY" in os.environ else list(S)):
        print(nm); r = dress(nm)
        if nm == "suit": r = fit(r)
        if "clear" in S[nm]:  # (never through what is worn under it)
            o, d = S[nm]["clear"]; T = BVHTree.FromPolygons([tuple(x) for x in DONE[o]["v"]], [list(dict.fromkeys(q)) for q in DONE[o]["f1"].tolist()])
            for k in range(len(r["v"])):
                c, n, _, q = T.find_nearest(tuple(r["v"][k]))
                if q < .02: c, n = np.array(c), np.array(n); r["v"][k] += n * max(0, d - (r["v"][k] - c) @ n)
        DONE[nm] = r; np.savez(f"{DIR}/{WHO}-{nm}-cloth.npz", **r); print("  from", r["v"][:, 1].min().round(3), "to", r["v"][:, 1].max().round(3), len(r["v"]), "points")
