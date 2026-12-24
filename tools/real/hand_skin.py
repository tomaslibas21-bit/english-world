"""The skin of hands from photo-like pictures of invented people's hands (back and palm side by side; how they are ordered: heads/README.md), laid on the free body's hand.
    python3 hand_skin.py PICTURES_DIR WORK_DIR OUT_DIR NAME ...     reads PICTURES/hand-NAME.png and hand-NAME-hands.npy (its 2 x 21 joints), WORK/template.npz (cast.py); writes OUT/hands-NAME.webp
The sheet covers the hand's place on the skin's picture (UV0 to UV1; cast/face.ts has the same numbers). It holds how much redder, lighter or darker each place is than the back of the hand
as a whole (half grey: as it is), so that everybody's hands keep their own tone."""
import sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from human import *
from raster import raster, pick
UV0, UV1 = np.array([.7000, .0010]), np.array([.9780, .2690]); FING = ["thumb", "index", "middle", "ring", "pinky"]
src = open(os.path.dirname(os.path.abspath(__file__)) + "/hero_wear.py").read(); ns = {"np": np}; exec(src[src.index("def refine("):src.index("# ---- cutting out")], ns); refine, nrm = ns["refine"], ns["nrm"]
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
# (between the fingers' roots the pictures of back and palm meet and leave a fold where there is none: x, y, how wide, in dots of the sheet)
MEND = {"woman": [(373, 826, 25), (461, 826, 25), (546, 790, 33), (614, 668, 27), (648, 625, 16), (590, 738, 11)], "man": [(366, 833, 17), (470, 831, 15), (549, 800, 32), (622, 670, 26), (601, 746, 15), (655, 628, 15), (288, 750, 17)]}
def mend(im, name):
    for x, y, r in MEND.get(name, []):
        m = np.zeros(im.shape[:2], np.uint8); cv2.circle(m, (x, y), r, 255, -1); q = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA); q = cv2.GaussianBlur(q, (0, 0), 3); w = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 3.5)[..., None]; w = np.clip(w * 1.3, 0, 1); im = np.clip(im * (1 - w) + q * w, 0, 255).astype(np.uint8)
    return im
def model():
    """The left hand as the free body holds it: for every point where it lies along and across each bone."""
    J = joints(BASE_V); names, W = weights(); bi = {n: i for i, n in enumerate(names)}; V = BASE_V[:13380]; W = W[:13380]; up = unit(np.cross(J["index_01_l"] - J["hand_l"], J["pinky_01_l"] - J["hand_l"])); up = up * np.sign(up[1]); S = []  # (up: out of the back of the hand)
    for f in FING:
        P = [J[f"{f}_0{i}_l"] for i in (1, 2, 3)]; own = np.where(W[:, bi[f"{f}_03_l"]] > .8)[0]; d = unit(P[2] - P[1]); tip = V[own][np.argmax((V[own] - P[2]) @ d)]; P.append(P[2] + d * ((tip - P[2]) @ d)); S.append((f, P))
    return V, W, bi, J, up, S
def widths(mask, a, b, n=24, far=140):
    """How far the hand reaches to both sides of the line a-b in the picture, at n places along it."""
    d = unit(b - a); p = np.array([-d[1], d[0]]); r = []
    for t in np.linspace(.04, .98, n):
        c = a + (b - a) * t; q = []
        for s in (1, -1):
            k = np.arange(0, far); x = np.round(c + p * s * k[:, None]).astype(int); x[:, 0] = np.clip(x[:, 0], 0, mask.shape[1] - 1); x[:, 1] = np.clip(x[:, 1], 0, mask.shape[0] - 1); on = mask[x[:, 1], x[:, 0]]; q.append(np.argmin(on) if not on.all() else far)
        r.append(q)
    return np.array(r, float)
def lay(im, mask, L, side, V, W, bi, J, up, S, N):
    """Where every point of the hand lies in one of the two views (`side` 1 the back, -1 the palm)."""
    at = np.zeros((len(V), 2)); ws = np.zeros(len(V)); hand, fore = J["hand_l"], J["lowerarm_l"]
    # ---- the palm and the wrist: a smooth field through the knuckles, the wrist and the forearm, seen along `up`
    y = unit(J["middle_01_l"] - hand); y = unit(y - up * (y @ up)); x = np.cross(y, up); flat = lambda q: np.stack([(q - hand) @ x, (q - hand) @ y], -1); A = [flat(hand)] + [flat(P[0]) for f, P in S[1:]] + [flat(S[0][1][0]), flat(S[0][1][1])]; B = [L[0], L[5], L[9], L[13], L[17], L[1], L[2]]; k = np.linalg.norm(L[9] - L[0]) / np.linalg.norm(flat(S[2][1][0])); dn = unit(L[0] - L[9]); fl = flat(fore); m = np.where(mask[-6])[0]; A.append(fl / np.linalg.norm(fl) * 1.0); B.append(np.array([m.mean(), im.shape[0] - 6.]) if False else L[0] + dn * k * 1.0)
    A, B = np.array(A), np.array(B); n = len(A); r = lambda a, b: (lambda q: q * np.log(np.sqrt(q) + 1e-9))(((a[:, None] - b[None]) ** 2).sum(-1)); M = np.zeros((n + 3, n + 3)); M[:n, :n] = r(A, A) + np.eye(n) * .002; M[:n, n] = 1; M[:n, n + 1:] = A; M[n:, :n] = M[:n, n:].T; c = np.linalg.solve(M, np.r_[B, np.zeros((3, 2))]); q = flat(V); palm = r(q, A) @ c[:n] + c[n] + q @ c[n + 1:]
    wp = np.clip(W[:, [bi["hand_l"]] + [i for n_, i in bi.items() if n_.startswith("lowerarm") and n_.endswith("_l")]].sum(1), 0, 1); at += palm * wp[:, None]; ws += wp
    # ---- the fingers: along and across each bone, as wide as in the picture
    lm = {"thumb": (1, 2, 3, 4), "index": (5, 6, 7, 8), "middle": (9, 10, 11, 12), "ring": (13, 14, 15, 16), "pinky": (17, 18, 19, 20)}
    for f, P in S:
        l = [L[i].copy() for i in lm[f]]; d = unit(l[3] - l[2]); k_ = np.arange(0, 80); e = np.round(l[3] + d * k_[:, None]).astype(int); e = np.clip(e, 0, [mask.shape[1] - 1, mask.shape[0] - 1]); on = mask[e[:, 1], e[:, 0]]; l[3] = l[3] + d * (np.argmin(on) - 1)  # (the found tip lies on the nail: on to the finger's end)
        nail = up if f != "thumb" else unit(np.cross(P[2] - P[1], np.cross(up, P[2] - P[1])) * 1.0 + 0 * up)
        if f == "thumb":  # (the thumb's nail looks sideways)
            own = W[:, bi["thumb_03_l"]] > .8; C = (V[own] - P[2]); d3 = unit(P[3] - P[2]); C = C - (C @ d3)[:, None] * d3; u_, s_, vt = np.linalg.svd(C - C.mean(0), full_matrices=False); wide = vt[0]; nail = unit(np.cross(d3, wide)); nail = nail * np.sign(nail @ up) if abs(nail @ up) > .15 else nail
        for i in (0, 1, 2):
            b = f"{f}_0{i + 1}_l"; w = W[:, bi[b]]; ids = np.where(w > .001)[0]; a, e = P[i], P[i + 1]; dd = unit(e - a); lat = unit(np.cross(dd, nail)); s = (V[ids] - a) @ dd / np.linalg.norm(e - a); t = (V[ids] - a) @ lat; p0, p1 = l[i], l[i + 1]; g = unit(p1 - p0); pr = np.array([-g[1], g[0]]); xs = np.sign((flat(a + lat * .1) - flat(a)) @ np.linalg.lstsq(np.c_[A - A.mean(0)], B - B.mean(0), rcond=None)[0] @ pr) or 1; R = widths(mask, p0, p1); own = w > .6; so, to = (V[own] - a) @ dd / np.linalg.norm(e - a), (V[own] - a) @ lat; hm = []
            for tt in np.linspace(.04, .98, 24): z = np.abs(so - tt) < .16; hm.append([max(.01, to[z].max()) if z.any() else np.nan, max(.01, -to[z].min()) if z.any() else np.nan])
            hm = np.array(hm); 
            for c_ in (0, 1): ok = np.isfinite(hm[:, c_]); hm[:, c_] = np.interp(np.arange(24), np.arange(24)[ok], hm[ok, c_])
            kk = np.linalg.norm(p1 - p0) / np.linalg.norm(e - a); R = np.minimum(R, hm[:, ::1] * kk * 1.6 if xs > 0 else hm[:, ::-1] * kk * 1.6); R = np.stack([np.convolve(np.pad(R[:, c_], 2, mode="edge"), np.ones(5) / 5, "valid") for c_ in (0, 1)], 1); hs = np.stack([np.convolve(np.pad(hm[:, c_], 2, mode="edge"), np.ones(5) / 5, "valid") for c_ in (0, 1)], 1); u = np.clip((s - .04) / .94 * 23, 0, 23); pos = t > 0; wm = np.where(pos, np.interp(u, np.arange(24), hs[:, 0]), np.interp(u, np.arange(24), hs[:, 1])); sg = np.where(pos, 1, -1) * xs; wp_ = np.where(sg > 0, np.interp(u, np.arange(24), R[:, 0]), np.interp(u, np.arange(24), R[:, 1])); tt = np.clip(np.abs(t) / wm, 0, 1.15) * wp_ * .97 * sg; at[ids] += (p0 + (p1 - p0) * s[:, None] + pr * tt[:, None]) * w[ids, None]; ws[ids] += w[ids]
    return at / np.maximum(ws, 1e-6)[:, None], ws, up
if __name__ == "__main__":
    pics, work, out = sys.argv[1:4]; T = np.load(f"{work}/template.npz", allow_pickle=True); F, FT, UV = T["F"], T["FT"], T["UV"]; V, W, bi, J, up, S = model(); on = np.where((UV[FT][:, :, 0] > UV0[0]).all(1) & (UV[FT][:, :, 1] < UV1[1]).all(1) & (UV[FT][:, :, 0] < UV1[0]).all(1))[0]; f, ft = F[on], FT[on]; print(len(on), "faces")
    ids, inv = np.unique(np.stack([f.ravel(), ft.ravel()], 1), axis=0, return_inverse=True); g = inv.reshape(-1, 4); n0 = nrm(BASE_V, np.array([list(q) + [q[-1]] if len(q) == 3 else list(q) for q, k in zip(BASE_F, BASE_G) if k == "body"])); SZ = 1024; tri = np.concatenate([g[:, [0, 1, 2]], g[:, [0, 2, 3]]]); tri = tri[(tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]; uv = (UV[ids[:, 1]] - UV0) / (UV1 - UV0); t, b, _ = raster(np.stack([uv[:, 0] * SZ, (1 - uv[:, 1]) * SZ], 1), np.zeros(len(uv)), tri, SZ, SZ); hit = t >= 0
    for name in sys.argv[4:]:
        im = cv2.imread(f"{pics}/hand-{name}.png"); L = np.load(f"{pics}/hand-{name}-hands.npy"); lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); bg = np.median(lab[60:200, 20:60].reshape(-1, 3), 0); d = np.linalg.norm((lab - bg) * [.5, 1.6, 1.6], axis=2); mask = (cv2.GaussianBlur(d, (0, 0), 1.2) > 14).astype(np.uint8); mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)); fw = cv2.erode(mask, np.ones((7, 7), np.uint8)).astype(np.float32); I = im.astype(np.float32); inside = I * fw[..., None]; full = I.copy(); done = fw > 0
        for z in (3, 6, 12, 24, 48): q, w = cv2.GaussianBlur(inside, (0, 0), z), cv2.GaussianBlur(fw, (0, 0), z); new = ~done & (w > .05); full[new] = q[new] / w[new][:, None]; done |= new
        P = []
        for k, sd in ((0, 1), (1, -1)): at, ws, _ = lay(im, mask, L[k], sd, V, W, bi, J, up, S, n0); P.append(at)
        XY = [pick(p[ids[:, 0]], tri, t, b).astype(np.float32) for p in P]
        X = [cv2.remap(full, q[..., 0], q[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) for q in XY]; nn = pick(n0[ids[:, 0]], tri, t, b); nn = unit(nn); th = W[:, [bi[f"thumb_0{i}_l"] for i in (2, 3)]].sum(1); up2 = up  # (which view sees a place better)
        d3 = unit(S[0][1][3] - S[0][1][2]); own = W[:, bi["thumb_03_l"]] > .8; C = V[own] - S[0][1][2]; C = C - (C @ d3)[:, None] * d3; vt = np.linalg.svd(C - C.mean(0), full_matrices=False)[2]; tn = unit(np.cross(d3, vt[0])); tn = tn * np.sign(tn @ up); tw = pick(th[ids[:, 0]][:, None], tri, t, b)[..., 0:1]; un = unit(up * (1 - tw) + tn * tw); c = (nn * un).sum(-1); w = np.clip((c + .30) / .50, 0, 1); w = w * w * (3 - 2 * w); w = cv2.GaussianBlur(w.astype(np.float32), (0, 0), 3)[..., None]; C = X[0] * w + X[1] * (1 - w); hk = hit.astype(np.float32)
        # (between the fingers the way there folds: only the broad colour there)
        fold = np.zeros((SZ, SZ), np.float32)
        for q, wq in zip(XY, (w[..., 0], 1 - w[..., 0])): gx, gy = np.gradient(q, axis=1), np.gradient(q, axis=0); dt = gx[..., 0] * gy[..., 1] - gx[..., 1] * gy[..., 0]; use = hit & (wq > .5); ok = dt / np.median(dt[use]); bad = ((ok < .06) | (ok > 9)) & use; bad = cv2.morphologyEx(bad.astype(np.uint8), cv2.MORPH_OPEN, np.ones((4, 4), np.uint8)); fold = np.maximum(fold, (cv2.GaussianBlur(cv2.dilate(bad, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 4)).clip(0, 1))
        soft_ = cv2.GaussianBlur(C * (hk * (1 - fold))[..., None], (0, 0), 14) / np.maximum(cv2.GaussianBlur(hk * (1 - fold), (0, 0), 14), 1e-3)[..., None]; C = C * (1 - fold[..., None]) + soft_ * fold[..., None]
        lin = lambda q: np.where(q / 255. <= .04045, q / 255. / 12.92, ((np.clip(q, 0, 255) / 255. + .055) / 1.055) ** 2.4); back = np.zeros(im.shape[:2], bool); x0, y0 = L[0][0]; back[int(y0) + 20:int(y0) + 260, int(x0) - 60:int(x0) + 60] = True; mean = np.median(lin(I)[back], 0); r = lin(C) / mean; q = np.clip((r / 2.2) ** (1 / 2.2), 0, 1) * 255; k = hit.astype(np.float32); acc = q * k[..., None]; done = hit.copy()
        for z in (2, 4, 8, 16, 32): a_, w_ = cv2.GaussianBlur(q * k[..., None], (0, 0), z), cv2.GaussianBlur(k, (0, 0), z); new = ~done & (w_ > .02); acc[new] = a_[new] / w_[new][:, None]; done |= new
        acc[~done] = np.median(q[hit], 0); o = f"{out}/hands-{name}.webp"; cv2.imwrite(o, mend(acc.astype(np.uint8), name), [cv2.IMWRITE_WEBP_QUALITY, 84]); print(name, "forearm", "#%02x%02x%02x" % tuple(np.round((np.where(mean <= .0031308, mean * 12.92, 1.055 * mean ** (1 / 2.4) - .055) * 255)[::-1]).astype(int)), os.path.getsize(o), "bytes")
        if os.environ.get("LOOK"):
            z = im.copy()
            for p in P:
                for (u_, v_), w_ in zip(p[np.unique(f)], np.ones(len(np.unique(f)))): cv2.circle(z, (int(u_), int(v_)), 1, (0, 255, 0), -1)
            cv2.imwrite(os.environ["LOOK"], z)
