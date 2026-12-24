"""The expressions of the cast, the same for everybody: MakeHuman's units, its shapes for cheeks and folds, and what those
lack (lids that close on the ball, a smile that shows the upper teeth). moods(V, race): name -> how every point moves (dm)."""
import numpy as np
from human import *
import face_shape as F
def many(race, e={}, d={}): return (expr(e, race) if e else 0) + sum(sum(target(t) for t in pair(k)) * v for k, v in d.items())
def blink(V, how=1.0):
    """Both eyes shut: the upper lid slides down over the ball to the lower one, the skin above it is drawn along."""
    D_ = np.zeros_like(V)
    for s, sg in (("l", 1), ("r", -1)):
        e = V[group(f"helper-{s}-eye")]; c = (e.max(0) + e.min(0)) / 2; r = np.ptp(e[:, 1]) / 2; idx = (lambda l: np.array(l)) if sg > 0 else (lambda l: F.MIRROR[np.array(l)]); up, low = [22, 23, 24, 25, 26, 27, 0, 1, 2, 3, 4, 5, 6, 7], [21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7]; f = lambda v: (V[v] - c) * [sg, 1, 1]
        lo = f(idx(F.LIDS[1])[low]); lx, ly = lo[:, 0], lo[:, 1]; o = np.argsort(lx); shut = lambda x: np.interp(x, lx[o], ly[o]) + .010 * np.clip(1 - (x / .16) ** 2, 0, 1)
        for j in range(28):
            m = f(idx([F.LIDS[1][j]]))[0]; dy = (shut(m[0]) + .003 - m[1]) if j in up else .010 * max(0, 1 - (m[0] / .16) ** 2)
            for k, v in enumerate(F.SPOKES[j]):
                v = int(v) if sg > 0 else int(F.MIRROR[v]); p = f(np.array([v]))[0]; g = [1, 1, .97, .90, .78, .62, .46, .32, .20, .12, .06, .03, 0][k] if j in up else [1, 1, .9, .75, .55, .4, .28, .18, .1, .05, 0, 0, 0][k]; q = p + [0, dy * g, 0]; r0 = np.linalg.norm(p); off = min(r0 - r, .03)
                if j in up and k < 8 and q[0] ** 2 + q[1] ** 2 < (r * .98) ** 2: z = np.sqrt((r + max(off, .010)) ** 2 - q[0] ** 2 - q[1] ** 2); q[2] += (max(z, 0) - q[2]) * (1 if k < 5 else [.75, .5, .25][k - 5]) if z > q[2] or k < 5 else 0
                D_[v] = (q - p) * [sg, 1, 1] * how
        # (what lies inside goes with the edge)
        ins, ring = F.INSIDE if sg > 0 else F.MIRROR[F.INSIDE], idx(F.LIDS[0]); d2 = ((V[ins][:, None] - V[ring][None]) ** 2).sum(-1); w = np.exp(-d2 / (2 * .03 ** 2)) + 1e-9; q = V[ins] + (w[..., None] * D_[ring][None]).sum(1) / w.sum(1)[:, None] * np.clip(np.exp(-d2.min(1) / .006), 0, 1)[:, None] - c; n = np.linalg.norm(q, axis=1, keepdims=True); D_[ins] = q * np.where(q[:, 2:] > 0, np.maximum(1, (r + .004) / n), 1) + c - V[ins]
        # the skin between the spokes
        done = np.unique(np.concatenate([np.array(x) for x in F.SPOKES])); done = done if sg > 0 else F.MIRROR[done]; rest = np.setdiff1d(np.where(np.linalg.norm(V[:13380] - c, axis=1) < .42)[0], np.concatenate([done, ins])); d2 = ((V[rest][:, None] - V[done][None]) ** 2).sum(-1); w = 1 / (d2 + 1e-6) ** 2; near = np.exp(-d2.min(1) / .012); D_[rest] = (w[..., None] * D_[done][None]).sum(1) / w.sum(1)[:, None] * near[:, None]
    return D_
def grin(V, race):
    """A wide warm smile: corners out and up, cheeks lifted, the upper teeth bare, the lower lip along their edge."""
    a = many(race, {"mouth-corner-puller": .95, "mouth-upward-retraction": .62, "mouth-part-later": .08, "mouth-retraction": .10}, {"cheek/l-cheek-trans-up": .60, "cheek/l-cheek-inner-incr": .45}); W = V + a; jaw = F.jaw_part()
    b = F.pull(W, {17: (0, 5.6, -.6), 14: (0, 4.5, -1.0), 84: (0, 4.6, -.6), 314: (0, 4.6, -.6), 178: (0, 3.4, -.8), 402: (0, 3.4, -.8), 88: (0, 1.8, -.2), 318: (0, 1.8, -.2), 152: (0, 2.4, -.6), 13: (0, -.6, .4), 82: (0, -.5, .3), 312: (0, -.5, .3)}, 9, jaw) - W; return a + b
def moods(V, race):
    """`V`: a body as face_shape.py leaves it (dm)."""
    sq = many(race, {"eye-left-slit": 1.0, "eye-right-slit": 1.0}); g = grin(V, race); bl = blink(V)
    return {"open": many(race, {"mouth-open": 1.0}), "wide": many(race, {"mouth-retraction": 1.0, "mouth-part-later": .45}), "round": many(race, {"mouth-protusion": .75, "mouth-pursing": .55, "mouth-open": .16}), "press": many(race, {"mouth-compression": .9}), "teeth": many(race, {"mouth-part-later": .6, "mouth-upward-retraction": .5}),
            "smile": many(race, {"mouth-corner-puller": .85}, {"cheek/l-cheek-trans-up": .32, "cheek/l-cheek-inner-incr": .30, "mouth/mouth-laugh-lines-in": .15}) + bl * .07, "grin": g + bl * .13, "blink": bl, "squint": sq * .6 + bl * .25,
            "brows": many(race, {"eyebrows-left-up": 1.4, "eyebrows-right-up": 1.4, "eyebrows-left-extern-up": .6, "eyebrows-right-extern-up": .6}), "care": many(race, {"eyebrows-left-inner-up": 1.3, "eyebrows-right-inner-up": 1.3}), "frown": many(race, {"eyebrows-left-down": 1.1, "eyebrows-right-down": 1.1})}
