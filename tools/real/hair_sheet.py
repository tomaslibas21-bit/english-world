"""Locks of hair for everybody, cut out of photo-like pictures of single locks on white (made up by the picture generator; how they are ordered: heads/README.md).
    python3 hair_sheet.py PICTURES_DIR OUT_DIR [NAME ...]     writes OUT/locks-NAME.webp (how light each hair is, how much hair there is) and hair_sheet.json (where every lock lies)
The sheets have no colour: each person's hair gives its own (src/game/real/cast/cards.ts). SHEETS says which locks of which picture lie on which sheet."""
import sys, os, json, numpy as np, cv2
from PIL import Image
# (kind: picture and which of its locks, from the left)
SHEETS = {
    "curl": dict(wide=[("curl", 0), ("curl", 1), ("curl", 2)], middle=[("curl", 3), ("curl", 4), ("curl", 5)], thin=[("curl", 6)], crown=[("wave", 1), ("wave", 2), ("wave", 3)]),
    "wave": dict(wide=[("wave", 0), ("wave", 1), ("wave", 2), ("wave", 3)], middle=[("wave", 4), ("wave", 5), ("wave", 6)], thin=[("wave", 7)], crown=[("wave", 1), ("wave", 2), ("wave", 3)]),
}
B = lambda i, s: cv2.GaussianBlur(i, (0, 0), s) if s < 30 else cv2.resize(cv2.GaussianBlur(cv2.resize(i, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), (0, 0), s / 4), (i.shape[1], i.shape[0]), interpolation=cv2.INTER_LINEAR)
def cut(f):
    """How light each hair is (0 to 1, evened out over the lock) and how much hair there is."""
    im = cv2.imread(f).astype(np.float32); h, w = im.shape[:2]; L = im @ np.array([.114, .587, .299], np.float32); hard = np.clip((236 - L) / (236 - 112), 0, 1); soft = np.clip((246 - L) / (246 - 175), 0, 1) * .55; a = np.maximum(hard, soft * (hard > .02)); core = cv2.morphologyEx((a > .72).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); a = np.maximum(a, core * np.clip((150 - L) / 30, 0, 1))
    for y, x in ((0, 0), (0, w - 40), (h - 40, 0), (h - 40, w - 40)): a[y:y + 40, x:x + 40][L[y:y + 40, x:x + 40] > 200] = 0  # (the viewer's round corners)
    k = ((a > .95) & (L < 105)).astype(np.float32); broad = lambda s: B(L * k, s) / np.maximum(B(k, s), 1e-4); m = np.where(B(k, 14) > .02, broad(14), np.where(B(k, 40) > .004, broad(40), broad(100))); rim = np.clip(B(1 - a, 3) * 7 - .15, 0, 1); F = np.where(k > 0, L, m * (.95 + .25 * np.clip((L - m) / 120, -.5, 1))); F = F * (1 - rim) + np.minimum(F, m * (.80 + .30 * np.clip(F / np.maximum(m, 1) - .6, 0, 1))) * rim; wide = broad(45); wide = np.where(B(k, 45) > .004, wide, broad(100)); near = B(F * k, 7) / np.maximum(B(k, 7), 1e-4); near = np.where(B(k, 7) > .05, near, m); g = (near / np.maximum(wide, 8)) ** .75 * (F / np.maximum(near, 8)) ** 1.25  # (single hairs clearer, whole strands less than in the picture)
    lo, hi = np.percentile(g[a > .9], [2, 99]); return np.clip((g - lo) / (hi - lo), 0, 1) * .96 + .04, a
def locks(a):
    """Where each lock lies: from and to across."""
    on = B(a.mean(0)[None].repeat(8, 0).astype(np.float32), 4)[0] > .012; r = []; s = None
    for x, v in enumerate(np.r_[on, False]):
        if v and s is None: s = x
        if not v and s is not None:
            if x - s > 30 and a[:, s:x].sum() > 6000: r.append([s, x])
            s = None
    o = []
    for s, x in r:  # (two that touch: cut where there is least hair)
        n = round((x - s) / 330) if x - s > 420 else 1; e = [s]
        for i in range(1, n): c = s + (x - s) * i // n; q = a[:, c - 60:c + 60].mean(0); e.append(c - 60 + int(np.argmin(B(q[None].repeat(8, 0), 6)[0])))
        e.append(x); o += [[e[i], e[i + 1]] for i in range(n)]
    return o
if __name__ == "__main__":
    src, out = sys.argv[1:3]; H = 768; P = {}; where = json.load(open(os.path.dirname(os.path.abspath(__file__)) + "/hair_sheet.json")) if os.path.exists(os.path.dirname(os.path.abspath(__file__)) + "/hair_sheet.json") else {}
    for name in sys.argv[3:] or SHEETS:
        T, x = [], 4; info = {}
        for kind, L in SHEETS[name].items():
            for p, i in L:
                if p not in P: g, a = cut(f"{src}/{p}.png"); P[p] = (g, a, locks(a)); print(p, len(P[p][2]), "locks", P[p][2])
                g, a, R = P[p]; x0, x1 = R[i]; g, a = g[:, x0:x1], a[:, x0:x1]; f = H / g.shape[0]; w = round((x1 - x0) * f); s = lambda q: cv2.resize(q, (w, H), interpolation=cv2.INTER_AREA); aa = s(a); gg = s(g * a) / np.maximum(aa, .02); k = (aa > .3).astype(np.float32); done = k.copy()
                for z in (2, 4, 8, 16, 32): b, c = B(gg * k, z), B(k, z); new = (done < .5) & (c > .02); gg[new] = b[new] / c[new]; done[new] = 1  # (round the hairs their own lightness goes on, so that no edge turns white or black when it is made smaller)
                tip = int(np.where(aa.max(1) > .25)[0].max()) + 1; T.append((x, gg, aa)); info.setdefault(kind, []).append([x, x + w, tip]); x += w + 6
        W = -(-x // 64) * 64; G, A = np.full((H, W), .4, np.float32), np.zeros((H, W), np.float32)
        for x, g, a in T: G[:, x:x + g.shape[1]] = g; A[:, x:x + g.shape[1]] = a
        q = (np.clip(G, 0, 1) * 255).astype(np.uint8); o = f"{out}/locks-{name}.webp"; Image.fromarray(np.dstack([q, q, q, (np.clip(A, 0, 1) * 255).astype(np.uint8)]), "RGBA").save(o, quality=76, alpha_quality=64, method=6); where[name] = dict(size=[W, H], **info); print(name, (W, H), os.path.getsize(o), "bytes")
    json.dump(where, open(os.path.dirname(os.path.abspath(__file__)) + "/hair_sheet.json", "w"), separators=(",", ":"))
