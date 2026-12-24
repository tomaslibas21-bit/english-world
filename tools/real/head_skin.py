"""The skin of a head made by head_fit.py: its photo-like pictures laid on it, from the front, three quarters and the side, joined without a seam, their light taken out.
    python3 head_skin.py ID OUT_DIR [PHOTO_DIR]     writes OUT/ID-face.webp (colour) and OUT/ID-zone.webp (red: how rough, green: how much hair lies there, blue: how much its fine contrast is relief)
The sheet is laid round the head: across, the way round it (finer in front), up, the height. `place` says where a point lies; cast/skin.ts does the same."""
import sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import head_fit as H, ear, face_shape, hero_face as HF
from head_fit import N, FAR, BASE_F, BASE_G, head_middle
from raster import raster, pick
A, LOW, HIGH = 1.95, 170., 98.
# (landmarks of lids and lips: what is said there of the body's net does not hold for lids and lips of their own)
SHAPED = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185, 78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191, 76, 77, 90, 180, 85, 16, 315, 404, 320, 307, 306, 408, 304, 303, 302, 11, 72, 73, 74, 184, 62, 96, 89, 179, 86, 15, 316, 403, 319, 325, 292, 407, 272, 271, 268, 12, 38, 41, 42, 183, 18, 313, 83,
          33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466, 190, 414, 56, 286, 30, 260, 247, 467]
src = open(os.path.dirname(os.path.abspath(__file__)) + "/hero_wear.py").read(); ns = {"np": np}; exec(src[src.index("def refine("):src.index("# ---- cutting out")], ns); refine, nrm = ns["refine"], ns["nrm"]
def place(V, zc):
    t = np.clip(np.arctan2(V[:, 0], V[:, 2] - zc) / A, -1, 1); return np.stack([.5 + .5 * (1.35 * t - .35 * t ** 3), (V[:, 1] + LOW) / (LOW + HIGH)], 1)
def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def bent(px, d, w, h, stiff=4.):
    """How far a picture has to give so that what was found at `px + d` lies at `px`: a smooth field over it, a quarter of its size."""
    X = np.r_[px, [[0, 0], [w, 0], [0, h], [w, h]]]; D = np.r_[d, np.zeros((4, 2))]; n = len(X); r = lambda a, b: (lambda q: q * np.log(np.sqrt(q) + 1e-6))(((a[:, None] - b[None]) ** 2).sum(-1) / 1e4); M = np.zeros((n + 3, n + 3)); M[:n, :n] = r(X, X) + np.eye(n) * stiff * .02; M[:n, n] = 1; M[:n, n + 1:] = X / 100; M[n:, :n] = M[:n, n:].T; c = np.linalg.solve(M, np.r_[D, np.zeros((3, 2))]); gx, gy = np.meshgrid(np.arange(0, w, 8), np.arange(0, h, 8)); G = np.stack([gx.ravel(), gy.ravel()], 1).astype(float); f = r(G, X) @ c[:n] + c[n] + G / 100 @ c[n + 1:]; return cv2.resize(f.reshape(gy.shape + (2,)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
def look_up(im, xy): return cv2.remap(im, xy[..., 0].astype(np.float32), xy[..., 1].astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
def soft(a, s): return cv2.GaussianBlur(a, (0, 0), s) if s < 24 else cv2.resize(cv2.GaussianBlur(cv2.resize(a, None, fx=.125, fy=.125, interpolation=cv2.INTER_AREA), (0, 0), s / 8), (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR)
def filled(im, w, steps=9):
    """Fills in where `w` is 0 from what lies round it."""
    P = [(im * w[..., None], w)]
    for _ in range(steps): a, b = P[-1]; P.append((cv2.resize(a, (max(1, a.shape[1] // 2), max(1, a.shape[0] // 2)), interpolation=cv2.INTER_AREA), cv2.resize(b, (max(1, b.shape[1] // 2), max(1, b.shape[0] // 2)), interpolation=cv2.INTER_AREA)))
    o = P[-1][0] / (P[-1][1][..., None] + 1e-6)
    for a, b in P[-2::-1]: o = cv2.resize(o, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR); k = np.clip(b * 1.0, 0, 1)[..., None]; o = o * (1 - k) + a / (b[..., None] + 1e-6) * k
    return o
def joined(ims, ws, levels=6):
    """Pictures joined band by band: fine things change over quickly, broad ones slowly."""
    S = sum(ws) + 1e-6; ws = [w / S for w in ws]; out = None; G = [i.astype(np.float32) for i in ims]; W = ws
    for l in range(levels):
        nx = [cv2.pyrDown(g) for g in G] if l < levels - 1 else None; b = [g - cv2.pyrUp(n, dstsize=(g.shape[1], g.shape[0])) if nx else g for g, n in zip(G, nx or G)]; s = sum(W) + 1e-6; m = sum(x * (w / s)[..., None] for x, w in zip(b, W)); out = [m] if out is None else out + [m]
        if nx: G = nx; W = [cv2.pyrDown(w) for w in W]
    o = out[-1]
    for m in out[-2::-1]: o = cv2.pyrUp(o, dstsize=(m.shape[1], m.shape[0])) + m
    return o
def skin(who, out, dir_, size=2048):
    r = H.fit(who, dir_); H.save(who, r); P, U, at = r["P"], r["U"], r["at"]; hc = head_middle(U); body = np.array([list(f) + [f[-1]] if len(f) == 3 else list(f) for f, g in zip(BASE_F, BASE_G) if g == "body"]); body = body[(U[body][:, :, 1] > -235).all(1)]; f1, (V,) = refine(body, [U]); n = nrm(V, f1); tri = np.concatenate([f1[:, [0, 1, 2]], f1[:, [0, 2, 3]]]); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
    W = Hh = size; uv = place(V, hc); xy = np.stack([uv[:, 0] * W, (1 - uv[:, 1]) * Hh], 1); ang = np.abs(np.arctan2(V[:, 0], V[:, 2] - hc)); keep = (ang[tri].max(1) < A + .4) & (np.ptp(uv[tri][:, :, 0], axis=1) < .3); T = tri[keep]; t, b, _ = raster(xy, np.hypot(V[:, 0], V[:, 2] - hc), T, W, Hh); on = t >= 0; X, M = pick(V, T, t, b), unit(pick(n, T, t, b))
    # ---- the three cameras: where a place is in each picture, and whether one sees it from there
    a, c = P.turn[0], P.turn[1]; turned = lambda q: (lambda Y: np.stack([Y[..., 0], Y[..., 1] * np.cos(c) - Y[..., 2] * np.sin(c), Y[..., 1] * np.sin(c) + Y[..., 2] * np.cos(c)], -1))(q @ np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]))
    cams = dict(front=(lambda q: P.front(q), lambda q: q[..., 2], lambda m: m[..., 2]), turn=(lambda q: P.cam(P.turn, q.reshape(-1, 3))[0].reshape(q.shape[:-1] + (2,)), lambda q: turned(q)[..., 2], lambda m: turned(m)[..., 2]), side=(lambda q: P.side(q[..., 1], q[..., 2]), lambda q: q[..., 0], lambda m: m[..., 0]))
    ims, ws, names = [], [], []; lm = at(U)
    for k, (to, deep, face) in cams.items():
        im = P.im[k].astype(np.float32); h, w = im.shape[:2]; m = P.mask[k].astype(np.float32); im = filled(im, cv2.erode(m, np.ones((5, 5)))) * (1 - cv2.erode(m, np.ones((5, 5)))[..., None]) + im * cv2.erode(m, np.ones((5, 5)))[..., None]  # (no grey wall at the outline)
        found = P.L[k][:468, :2]; pr = to(lm)
        if k == "side": d = None
        else: ok = np.ones(468, bool) if k == "front" else (r["at"](r["V"])[:, 0] > -4); ok &= ~np.isin(np.arange(468), H.BLEND) | (k == "front"); ok &= (np.linalg.norm(found - pr, axis=1) * P.mm < (1.5 if k == "front" else 4)) & ~np.isin(np.arange(468), SHAPED); px, dv = pr[ok], (found - pr)[ok]; hold = [v for l in face_shape.LIDS[:4] for v in l]; hold = np.array(hold + [int(HF.MIR[v]) for v in hold] + [v for j in (3, 5, 8) for v in HF.mouth_lines()[j]]) if k == "front" else []; d = bent(np.r_[px, to(U[hold])] if len(hold) else px, np.r_[dv, np.zeros((len(hold), 2))] if len(hold) else dv, w, h, 1. if k == "front" else 6.)  # (lids and lips were drawn after this very picture: it lies right on them as it is)
        tt, bb, dd = raster(to(V), deep(V), tri, w, h); clean = spotless(im) if k != "front" else im  # (the other side is this one's mirror image, but no mole is there twice)
        for s in (1, -1) if k != "front" else (0,):
            q = X.copy(); mm = M.copy()
            if s < 0: q[..., 0] *= -1; mm[..., 0] *= -1
            p = to(q); dep = look_up(dd, p); see = 1 / (1 + np.exp((dep - deep(q) - 2.5) / .6)); f = np.clip(face(mm), 0, 1); ww = f ** (2.2 if k == "front" else 2.6) * see * on * (1 if s == 0 else np.clip(.5 + s * X[..., 0] / 8, 0, 1)); ww *= (p[..., 0] > 4) & (p[..., 0] < w - 5) & (p[..., 1] > 4) & (p[..., 1] < h - 5)
            if k != "front": ww *= 1 - np.clip(3 * sum(np.exp(-(((X - lm[i] - [0, 1, 0]) / [13, 9, 15]) ** 2).sum(2)) for i in (241, 461)), 0, 1)  # (nostrils out of one picture only, or there would be two of them)
            if d is not None: p = p + look_up(d, p)
            if k == "side": ww *= 1 - look_up(ear.inside(P, w, h, wide=13).astype(np.float32), p)  # (the ear has a skin of its own)
            else: e_ = r["ear"][0 if s >= 0 else 1] * ([1, 1, 1] if s >= 0 else [-1, 1, 1]); q_ = ear.shape_()["front"]; em = np.zeros((h, w), np.uint8); [cv2.fillPoly(em, [cv2.convexHull(to(e2[:q_])[:, None].astype(np.int32))], 1) for e2 in ((r["ear"] if k == "front" else r["ear"][:1]))]; ww *= 1 - look_up(cv2.dilate(em, np.ones((9, 9))).astype(np.float32), p)
            ims.append(look_up(clean if s < 0 else im, p)); ws.append(ww.astype(np.float32) * dict(front=2.4, turn=.9, side=.8)[k]); names.append((k, s))
    # (the same skin is as light in every picture)
    ref = ims[0]; g0 = ws[0]
    for i in range(1, len(ims)):
        o = (g0 > .25) & (ws[i] > .12) & (ref.sum(2) > 200) & (ims[i].sum(2) > 200)
        if o.sum() > 500: g = np.median((ref[o] + 1) / (ims[i][o] + 1), 0); r["gain"] = dict(r.get("gain", {}), **{names[i][0]: g}); ims[i] = np.clip(ims[i] * g, 0, 255); print("  ", names[i], "colour", g.round(3))
    ws = [soft(cv2.erode(w, np.ones((9, 9))), 6) * (w > 0) for w in ws]; tot = sum(ws); C = joined([filled(i, np.clip(w * 4, 0, 1)) for i, w in zip(ims, ws)], ws); C = np.clip(C, 0, 255); C = filled(C, np.clip(tot * 6, 0, 1) * on); return r, C, X, M, on, tot, hc
def to_lin(c): c = np.clip(c, 0, 255) / 255.; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def to_srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055) * 255
def spotless(im):
    """Without the small dark marks of the skin."""
    m = cv2.medianBlur(im.astype(np.uint8), 25).astype(np.float32); d = im.mean(2) - m.mean(2); hair = m.mean(2) < 105; q = ((d < -9) & ~hair).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(q); ok = np.isin(lab, [i for i in range(1, n) if st[i, 4] < 260 and max(st[i, 2], st[i, 3]) < 26]); w = soft(cv2.dilate(ok.astype(np.float32), np.ones((9, 9))), 2)[..., None]; return im * (1 - w) + (cv2.GaussianBlur(m, (0, 0), 3) + (im - cv2.GaussianBlur(im, (0, 0), 3)) * .3) * w
# how dull each place is (review-10.md): place (MediaPipe's number), how far that reaches (mm), roughness
ROUGH = [(151, 16, .42), (108, 14, .44), (337, 14, .44), (68, 14, .49), (298, 14, .49), (127, 16, .53), (356, 16, .53), (117, 11, .45), (346, 11, .45), (205, 13, .49), (425, 13, .49), (207, 14, .55), (427, 14, .55), (6, 6, .40), (197, 6, .37), (195, 6, .36), (4, 8, .32), (48, 6, .40), (278, 6, .40), (9, 7, .43), (159, 6, .46), (386, 6, .46), (145, 6, .48), (374, 6, .48), (230, 8, .52), (450, 8, .52), (164, 7, .47), (199, 9, .43), (172, 16, .55), (397, 16, .55), (37, 5, .42), (267, 5, .42), (17, 6, .36), (152, 14, .54)]
def finish(who, out, r, C, X, M, on, hc, size=1024, q=93):
    from head_fit import HF
    P, U, at = r["P"], r["U"], r["at"]; lm = at(U); Hh, W = C.shape[:2]; body = np.array([list(f) + [f[-1]] if len(f) == 3 else list(f) for f, g in zip(BASE_F, BASE_G) if g == "body"]); body = body[(U[body][:, :, 1] > -235).all(1)]
    lip, lid, nos = HF.lines(U / 1000.); more = np.zeros((len(U), 3)); more[:N] = np.stack([lip, lid, nos], 1); f1, (V, Q) = refine(body, [U, more]); tri = np.concatenate([f1[:, [0, 1, 2]], f1[:, [0, 2, 3]]]); uv = place(V, hc); ang = np.abs(np.arctan2(V[:, 0], V[:, 2] - hc)); keep = (ang[tri].max(1) < A + .4) & (np.ptp(uv[tri][:, :, 0], axis=1) < .3); t, b, _ = raster(np.stack([uv[:, 0] * W, (1 - uv[:, 1]) * Hh], 1), np.hypot(V[:, 0], V[:, 2] - hc), tri[keep], W, Hh); Lp, Ld, _n = np.moveaxis(pick(Q, tri[keep], t, b), 2, 0); x, y, z = np.moveaxis(X, 2, 0); lin = to_lin(C); Y = lin @ np.array([.0722, .7152, .2126]); a = np.arctan2(x, z - hc)
    # ---- what is hair: dark, and where hair grows
    brow = (y > 6) & (y < 30) & (np.abs(a) < .95); eye = np.zeros_like(Y); 
    for s in (1, -1): eye = np.maximum(eye, np.exp(-(((x - s * abs(P.eyes[0][0])) / 20) ** 2 + (y / 11) ** 2) ** 2))
    dark = 1 / (1 + np.exp((soft(Y, 5) - .105) / .018)); hair = dark * np.clip((np.maximum((y - 26) / 12, (np.abs(a) - .86) / .16)), 0, 1) * (~brow | (np.abs(a) > .9)); hair *= 1 - np.clip(1.4 * np.exp(-((np.abs(a) - 1.55) / .22) ** 2) * (y < 6) * (y > -66), 0, 1) * 0; hair = np.clip(hair, 0, 1).astype(np.float32)
    # ---- the light of the pictures taken out: what looks down got less of it
    skin_ = on & (hair < .1) & (Lp < -4) & (Ld > 9) & (nosy(X, lm) < .2) & ~brow; F = np.stack([np.ones_like(Y), np.minimum(0, M[..., 1]), np.maximum(0, M[..., 1]), 1 / (1 + np.exp((y - lm[152, 1] - 2) / 4.))], 2); L = np.log(np.maximum(Y, .01)); sel = np.where(skin_.ravel())[0][::37]; G, l = F.reshape(-1, 4)[sel], L.ravel()[sel]; w = np.ones(len(sel))
    for _ in range(6): c = np.linalg.lstsq(G * w[:, None], l * w, rcond=None)[0]; e = l - G @ c; w = 1 / (1 + (e / .15) ** 2)
    shade = np.exp((F[..., 1:] @ c[1:]) * .72); print("  light taken out: down", c[1].round(2), "up", c[2].round(2), "neck", c[3].round(2)); k = (1 - hair) * (1 - np.clip(nosy(X, lm), 0, 1)); shade = shade ** k; lin = lin / shade[..., None]
    # (flat light takes something of the skin's own differences away: they come back)
    bs = np.median(lin[skin_], 0); lin = np.where((k > .05)[..., None], bs * (np.maximum(lin, 1e-4) / bs) ** (1 + np.array([.05, .06, .05]) * k[..., None]), lin)
    # (small shades that are in the picture - corners of the mouth, beside the nose, under the lip - go half away: here they come from the light)
    mms = W / (2 * A * 95 / 1.35); lg = np.log(np.maximum(lin @ np.array([.12, .60, .28]), .004)).astype(np.float32); free = ((1 - hair) * (1 - np.clip(eye * 1.2, 0, 1)) * (Lp < -1.5) * (1 - np.clip(1.5 * nosy(X, lm), 0, 1)) * on * (1 - (brow & (Y < .16)))).astype(np.float32); lowp = lambda s: soft(np.where(free > .5, lg, 0), s * mms) / np.maximum(soft(free, s * mms), .02) if True else None; sh_ = lowp(4.) - lowp(20.); lin = lin * np.exp(-np.clip(sh_, -.6, .3) * .55 * soft(free, 1.5 * mms))[..., None]; lj = np.log(np.maximum(lin @ np.array([.12, .60, .28]), .004)).astype(np.float32); jaw_ = np.clip((-M[..., 1] - .10) / .25, 0, 1) * (y < lm[152, 1] + 16) * (y > lm[152, 1] - 34) * (Lp < -6) * (1 - hair) * on; jaw_ = soft(jaw_.astype(np.float32), 1.5 * mms); wide_ = lambda q_, s_: soft(q_ * free, s_ * mms) / np.maximum(soft(free, s_ * mms), .05); jb = wide_(lj, 1.0) - wide_(lj, 14.); lin = lin * np.exp(-np.clip(jb, -.6, .4) * .85 * jaw_)[..., None]  # (under the chin and the jaw all of it goes: a line drawn there makes a mask of the face)
    # (blotches, freckles, groups of pores, a few millimetres wide: from as near as the game shows them they are what makes skin skin, so they come out more)
    mb = np.log(np.maximum(lin, .004)).astype(np.float32); mb = np.stack([soft(mb[..., i], .8 * mms) - soft(mb[..., i], 4.5 * mms) for i in range(3)], 2); mb = (mb @ np.array([.12, .60, .28], np.float32))[..., None] * .7 + mb * .3; lin = lin * np.exp(np.clip(mb, -.3, .3) * .48 * soft(free, 1.5 * mms)[..., None])
    # (at the hairline the pictures have a pale rim: there the skin is as it is a little further in, and darker the nearer the hair)
    dh = cv2.distanceTransform((soft(hair, 1.) < .35).astype(np.uint8), cv2.DIST_L2, 5) / mms; well = (free * (dh > 11) * (dh < 34)).astype(np.float32); g_ = lambda c: soft(c * well, 9 * mms); wd_ = np.maximum(g_(np.ones_like(Y, np.float32)), 1e-4); aim = np.stack([g_(lin[..., i].astype(np.float32)) / wd_ for i in range(3)], 2); hl_ = np.clip((13 - dh) / 9, 0, 1) * (dh > 0) * (y > -45) * on * np.clip(wd_ * 40, 0, 1); hl_ = soft((hl_ * (1 - hair)).astype(np.float32), .8 * mms)[..., None]; lm_ = lambda c: (c @ np.array([.12, .60, .28]))[..., None]; near_ = np.stack([soft(lin[..., i].astype(np.float32), 2.2 * mms) for i in range(3)], 2); ratio = np.minimum(1., lm_(aim) * (.86 + .10 * np.clip(dh / 12, 0, 1))[..., None] / np.maximum(lm_(near_), 1e-4)); hue = (aim / np.maximum(lm_(aim), 1e-4)) / np.maximum(near_ / np.maximum(lm_(near_), 1e-4), 1e-4); lin = lin * (1 + hl_ * (ratio * (1 + (np.clip(hue, .6, 1.5) - 1) * .8) - 1))
    # ---- lids: the lashes' dark line above, a wet pink edge below, no eye in the sheet
    for s in (1, -1):
        e = np.array([s * abs(P.eyes[0][0]), 0]); F_ = r["F"][s]; ex, ey = (x - e[0]) * s, y - e[1]; t_ = np.clip((ex - F_["inner"][0]) / (F_["outer"][0] - F_["inner"][0]), 0, 1); bl = F_["inner"][1] + (F_["outer"][1] - F_["inner"][1]) * t_; up = ey > bl; nr = (x * s > 0) & (Ld < 12) & on; d = Ld
        lo = nr & ~up; wl = np.clip((1.9 - d) / .7, 0, 1) * lo; ow = np.clip((t_ - .74) / .2, 0, 1); pink = np.array([.130, .140, .290]) * (1 - ow[..., None]) + np.array([.040, .046, .085]) * ow[..., None]; lin = lin * (1 - wl[..., None]) + pink * wl[..., None]; wu = np.clip((1.7 - d) / .8, 0, 1) * (nr & up); lin = lin * (1 - wu[..., None] * .72) + np.array([.014, .017, .026]) * wu[..., None] * .72
        # (whatever lies between the lids in the picture is eye there, so on the skin it is the lids' inside: seen at the corners, dark and pink, never a second white)
        q_ = P.P[H.LEYE if s > 0 else H.REYE]; g_ = np.zeros((400, 700), np.uint8); cv2.fillPoly(g_, [np.round((q_ - e + [35, 20]) * 10).astype(np.int32)], 1); g_ = cv2.GaussianBlur(cv2.dilate(g_, np.ones((9, 9))).astype(np.float32), (0, 0), 3); m_ = cv2.remap(g_, ((x - e[0] + 35) * 10).astype(np.float32), ((y - e[1] + 20) * 10).astype(np.float32), cv2.INTER_LINEAR, borderValue=0)[..., None]; q_ = place(U[[v if s > 0 else int(HF.MIR[v]) for v in face_shape.LIDS[1]]], hc); g_ = np.zeros((Hh, W), np.uint8); cv2.fillPoly(g_, [np.round(np.stack([q_[:, 0] * W, (1 - q_[:, 1]) * Hh], 1)).astype(np.int32)], 1); m_ = np.maximum(m_ * (Ld > 1.2)[..., None], cv2.GaussianBlur(g_.astype(np.float32), (0, 0), 1.2)[..., None]); dk = np.clip((ex - F_["outer"][0] + 5) / 4, 0, 1)[..., None]; lin = lin * (1 - m_) + (np.array([.085, .092, .180]) * (1 - dk) + np.array([.030, .040, .080]) * dk) * m_
    inner = np.clip((Lp - 7.2) / 1.2, 0, 1) * (np.abs(x) < 32); lin = lin * (1 - inner[..., None] * .75) + np.array([.045, .05, .16]) * inner[..., None] * .75
    fg = np.log(np.maximum(lin @ np.array([.12, .60, .28]), .004)).astype(np.float32); mm_ = W / (2 * A * 95 / 1.35); fg = fg - soft(fg, 1.0 * mm_); lin = lin * np.exp(np.clip(fg, -.5, .5) * .22 * ((1 - hair) * (1 - np.clip(eye * 1.3, 0, 1)) * (1 - inner)))[..., None]  # (pores a little clearer than the pictures have them: on the way to the screen they lose that again)
    # (the dark line where the lips meet, and the corners of the mouth: the game's light makes them itself, so half of it goes)
    ly_ = np.interp(x, r["lines"][2][:, 0], r["lines"][2][:, 1]); hw_ = np.ptp(r["lines"][2][:, 0]) / 2; md_ = r["lines"][2][:, 0].mean(); seam_ = np.exp(-((y - ly_) / 1.5) ** 2) * np.clip((hw_ + 5 - np.abs(x - md_)) / 3, 0, 1) * (np.abs(np.arctan2(x, z - hc)) < .7); lin = lin * (1 + .55 * seam_[..., None])
    lin = lin * (1 - np.clip(Lp / 1.2, 0, 1)[..., None] * (1 - np.clip((np.abs(x) - 32) / 4, 0, 1))[..., None] * np.array([.17, .13, .03]))  # (lips a little redder: flat light makes them pale)
    # ---- how high (pores, lines), how rough
    g = np.log(np.maximum(lin @ np.array([.12, .60, .28]), .004)); mmx = W / (2 * A * 95 / 1.35); fine = g - soft(g.astype(np.float32), 1.1 * mmx); fine = fine - soft(fine, 3 * mmx); sk = (1 - hair) * (1 - np.clip(eye * 1.3, 0, 1)) * (1 - .8 * (brow & (Y < .16))); h = np.clip(fine * sk / .22, -1, 1); ro = np.full_like(Y, .51 * .35); ws = np.full_like(Y, .35)
    for i, rr, v in ROUGH: q_ = np.exp(-(((X - lm[i]) / rr) ** 2).sum(2)); ro += q_ * v; ws += q_
    ro = ro / ws; ro = np.where(Lp > 0, np.where(y > np.interp(x, r["lines"][2][:, 0], r["lines"][2][:, 1]), .44, .38), ro); ro = ro + .05 * np.clip(-h, 0, 1); ly = np.interp(x, r["lines"][2][:, 0], r["lines"][2][:, 1]); meet = np.exp(-((y - ly) / 1.5) ** 2) * (np.abs(x) < 30) * (Lp > -1); ro = ro * (1 - meet) + .95 * meet; ro = ro * (1 - hair) + .62 * hair
    o = to_srgb(lin); small = lambda i, s: cv2.resize(i.astype(np.float32), (s, s), interpolation=cv2.INTER_AREA); keep = (1 - hair) * (1 - np.clip(eye * 1.3, 0, 1)) * (1 - .8 * (brow & (Y < .16))); face = np.clip(small(o, size), 0, 255).astype(np.uint8); fn = np.clip(small(np.stack([keep * 255, hair * 255, ro * 255], 2), 256), 0, 255).astype(np.uint8); os.makedirs(out, exist_ok=True); cv2.imwrite(f"{out}/{who}-face.webp", face, [cv2.IMWRITE_WEBP_QUALITY, q]); cv2.imwrite(f"{out}/{who}-zone.webp", fn, [cv2.IMWRITE_WEBP_QUALITY, 82]); 
    # ---- the ear's own skin (ear.py), as light as the cheek beside it, and going over into it
    pt, eu, ev = ear.patch(P); pt = pt * r.get("gain", {}).get("side", 1.); q_ = ear.shape_(); e0 = r["ear"][0]; fr = q_["back"] == 0; from_ = place(e0[fr], hc); c_ = q_["xy"][fr]; near_ = c_[:, 0] < 170; sheet = look_up(cv2.GaussianBlur(o.astype(np.float32), (0, 0), 2), np.stack([from_[:, 0] * W, (1 - from_[:, 1]) * Hh], 1)[None])[0]; here = look_up(pt.astype(np.float32), np.stack([c_[:, 0] / ear.W * pt.shape[1] - .5, c_[:, 1] / ear.H * pt.shape[0] - .5], 1)[None])[0]; bd = (c_[:, 0] < 60) & (c_[:, 1] > 520); ga = np.median((sheet[bd] + 1) / (here[bd] + 1), 0); pt = np.clip(pt * ga, 0, 255); from scipy.interpolate import griddata; cheek = griddata(c_[near_], sheet[near_], (eu, ev), method="nearest").astype(np.float32); cheek = cv2.GaussianBlur(cheek, (0, 0), 3); t_ = np.clip((eu - 8) / 70, 0, 1)[..., None]; t_ = t_ * t_ * (3 - 2 * t_); pt = cheek * (1 - t_) + pt * t_; cv2.imwrite(f"{out}/{who}-ear.webp", np.clip(pt, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); print("  ear's skin", os.path.getsize(f"{out}/{who}-ear.webp"), "bytes, light", ga.round(2))
    nk = (y < lm[152, 1] - 22) & (y > lm[152, 1] - 48) & (np.abs(a) < .8) & on; base = np.median(np.clip(lin, 0, 1)[nk], 0)[::-1]; print("  neck", "#%02x%02x%02x" % tuple(np.round(to_srgb(base)).astype(int)), base.round(3), [os.path.getsize(f"{out}/{who}-{n}.webp") for n in ("face", "zone")]); return face, fn, base
def nosy(X, lm):
    """Inside and round the nostrils."""
    return sum(np.exp(-(((X - lm[i] - [0, -1, -2]) / [5, 4, 6]) ** 2).sum(2)) for i in (241, 461)) * 1.3
if __name__ == "__main__":
    who, out = sys.argv[1:3]; dir_ = sys.argv[3] if len(sys.argv) > 3 else "/home/claude/work/photo"; r, C, X, M, on, tot, hc = skin(who, out, dir_); face, fn, base = finish(who, out, r, C, X, M, on, hc)
