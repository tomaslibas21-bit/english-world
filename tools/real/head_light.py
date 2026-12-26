"""The light on somebody's head as a photograph of the same moment has it. What ChatGPT made out of the game's own picture of the talk (photo/ID/talk.png: the same person, place and light, as a photograph would look)
is laid over that picture (tools/real/moment.mjs), and what is left between the two goes on a small sheet that the light of skin and clothes is multiplied by: ID-light.webp, above the head's own sheet, then neck and chest from in front, below the clothes from in front.
  python tools/real/head_light.py ID MOMENT PHOTO OUT_DIR [--again]      (a python with mediapipe; --again: the picture had the sheet already, this comes on top)"""
import json, os, sys
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); from film import unfilm
who, moment, photo, out = sys.argv[1:5]; again = "--again" in sys.argv; N = 512; ROWS = (512, 256, 512) # clothes, chest, head (from below; photo.ts, LIGHT)
def marks(a, k=1.5):
    import mediapipe as mp
    M = mp.solutions.face_mesh.FaceMesh(static_image_mode=True, refine_landmarks=True, max_num_faces=1, min_detection_confidence=.2); r = M.process(cv2.cvtColor(cv2.resize(a, None, fx=k, fy=k), cv2.COLOR_BGR2RGB)).multi_face_landmarks[0].landmark; return np.array([[v.x * a.shape[1], v.y * a.shape[0]] for v in r], np.float64)
def tps(a, b, soft=30.):
    """a smooth way that brings the places `a` to `b`"""
    U = lambda r2: r2 * np.log(r2 + 1e-9); n = len(a); K = U(((a[:, None] - a[None]) ** 2).sum(-1)) + np.eye(n) * soft * n; P = np.c_[np.ones(n), a]; L = np.zeros((n + 3, n + 3)); L[:n, :n] = K; L[:n, n:] = P; L[n:, :n] = P.T; w = np.linalg.solve(L, np.r_[b, np.zeros((3, 2))])
    return lambda q: U(((q[:, None] - a[None]) ** 2).sum(-1)) @ w[:n] + np.c_[np.ones(len(q)), q] @ w[n:]
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s)
def soft(v, m, s):
    """mean of `v` where `m` counts, over s dots"""
    b = blur(m.astype(np.float32), s); r = blur((v * (m[..., None] if v.ndim == 3 else m)).astype(np.float32), s); return r / np.maximum(b[..., None] if v.ndim == 3 else b, 1e-5), b
def bare_neck(P, g, kind, okp, thin, face_k, side, eyes, ev, n=512):
    """Neck and chest out of the photograph: 20 x 26 cm as seen from in front on the resting body, the light that comes from them (sRGB of its share of the brightest), and how much that is. What the photograph doesn't show takes the colour of what is near."""
    X, Y = g[1, ..., 0], g[1, ..., 1]; clear = cv2.distanceTransform((kind != 3).astype(np.uint8), cv2.DIST_L2, 5) > 3.5; k = ((kind == 1) & (okp > 0) & (thin == 0) & clear & (face_k < .6) & (eyes == 0) & (np.abs(X) < .105) & (Y > 1.265) & (Y < 1.535)) * side
    lp_ = np.log(cv2.GaussianBlur(P.astype(np.float32), (0, 0), 1.2) + 4); hue = np.stack([lp_[..., 2] - lp_[..., 1], lp_[..., 1] - lp_[..., 0]], -1); m_ = np.median(hue[k > .3], 0) if (k > .3).any() else 0; fits = (((hue - m_).min(-1) > -.16) & ((hue - m_).max(-1) < .42) & (kind == 1)).astype(np.uint8); lb_ = lp_.mean(-1); br_, _ = soft(lb_, (k > .3) & (fits > 0), 14.); sure_ = (fits > 0) & (lb_ < br_ + .22) & (lb_ > br_ - .20);
    fits = cv2.morphologyEx(sure_.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); fits = cv2.erode(cv2.morphologyEx(fits, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))); n_, lc_, st_, _ = cv2.connectedComponentsWithStats(((fits > 0) & (k > .3)).astype(np.uint8)); k = k * (np.isin(lc_, [i for i in range(1, n_) if st_[i, 4] > .15 * st_[1:, 4].max()]) if n_ > 1 else 0)  # (a light collar is warm too, but less: crumbs of it lay on the skin. Skin in the shade of the chin is warmer than the rest, and belongs to it)
    if (k > .3).sum() < 1500: return None, 0.
    v_ = unfilm(P[:, :, ::-1] / 255., ev).astype(np.float32); sel = k > .02; px, py = (X[sel] / .20 + .5) * n - .5, (Y[sel] - 1.27) / .26 * n - .5; val, kk = v_[sel], k[sel]; a, b = np.zeros((n, n, 3)), np.zeros((n, n))
    for dx in (0, 1):
        for dy in (0, 1): ix, iy = np.floor(px).astype(int) + dx, np.floor(py).astype(int) + dy; t = (1 - np.abs(px - ix)) * (1 - np.abs(py - iy)) * kk; o = (ix >= 0) & (ix < n) & (iy >= 0) & (iy < n); np.add.at(b, (iy[o], ix[o]), t[o]); [np.add.at(a[..., c], (iy[o], ix[o]), t[o] * val[o, c]) for c in range(3)]
    v0 = np.where(b[..., None] > 1e-6, a / np.maximum(b, 1e-6)[..., None], 0).astype(np.float32); w0 = np.minimum(b / .25, 1).astype(np.float32); o, left = np.zeros_like(v0), np.ones((n, n), np.float32)
    for s in (.6, 1.4, 3, 6, 12, 24, 48, 90): v2, b2 = soft(v0, w0, s); t = np.clip(b2 * (4 if s < 2 else 2.4), 0, 1) * left; o += v2 * t[..., None]; left = left - t
    o += left[..., None] * np.median(v_[k > .3], 0); core_ = cv2.erode(cv2.morphologyEx((w0 > .3).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    if core_.sum() > 200:  # (sun on the chest: from where the photograph is white it stays as light as it is just before)
        dist, lab_ = cv2.distanceTransformWithLabels(1 - core_, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ky, kx = np.where(core_ > 0); at_ = np.zeros((lab_.max() + 1, 2), int); at_[lab_[ky, kx]] = np.stack([ky, kx], 1); base = cv2.GaussianBlur(o, (0, 0), 9.); far_ = cv2.GaussianBlur(base[at_[lab_][..., 0], at_[lab_][..., 1]].astype(np.float32), (0, 0), 16.); t = np.clip((dist - 7) / 12, 0, 1)[..., None]; t = t * t * (3 - 2 * t); o = o * (1 - t) + far_ * t
    # (crumbs of a light collar that are left: much lighter than the skin round them)
    q_ = np.clip((np.clip(o / max(float(np.percentile(o[w0 > .3].max(-1), 99.8)), 1e-5), 0, 1) ** (1 / 2.2)) * 255, 0, 255).astype(np.uint8); m_ = cv2.medianBlur(q_, 31).astype(np.float32); f_ = cv2.GaussianBlur(q_.astype(np.float32), (0, 0), 1.); pale = (f_.sum(-1) > m_.sum(-1) * 1.085).astype(np.uint8)
    if pale.any(): t = cv2.GaussianBlur(cv2.dilate(pale, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))).astype(np.float32), (0, 0), 2.5)[..., None]; b_ = np.stack([cv2.GaussianBlur(np.where(pale > 0, 0, o[..., c]).astype(np.float32), (0, 0), 16.) for c in range(3)], -1) / np.maximum(cv2.GaussianBlur((1 - pale).astype(np.float32), (0, 0), 16.), 1e-3)[..., None]; o = o * (1 - t) + b_ * t; print("  crumbs of the collar on the neck:", int(pale.sum()), "dots")
    # (hard edges of shade on neck and chest were patches as soon as she turned: only broad light stays as strong as it is, tendons and edges at less than half; lines, spots and pores stay. And no more orange than the face)
    lg = np.log(np.maximum(o, 1e-5)).astype(np.float32); b1, b2 = cv2.GaussianBlur(lg, (0, 0), 4.5), cv2.GaussianBlur(cv2.resize(cv2.resize(lg, (128, 128), interpolation=cv2.INTER_AREA), (n, n), interpolation=cv2.INTER_LINEAR), (0, 0), 20.); o = np.exp(b2 + .42 * (b1 - b2) + np.clip(lg - b1, -.30, .16)); lw = np.array([.3, .55, .15], np.float32); chroma = lambda a: float(np.median((a[:, 0] - a[:, 2]) / np.maximum(a @ lw, 1e-5))); fa_ = (face_k > .8) & (kind == 1) & (okp > 0) & (eyes == 0); less = float(np.clip(1.04 * chroma(v_[fa_]) / max(chroma(o[w0 > .3]), .05), .74, 1.)) if fa_.sum() > 2000 else 1.; l_ = (o @ lw)[..., None]; o = np.maximum(l_ + (o - l_) * less, 0); print("  neck as orange as the face: times", round(less, 2))
    glow = float(np.percentile(o[w0 > .3].max(-1), 99.8)) * 1.02; print("  neck and chest out of the photograph:", int((k > .3).sum()), "dots, known", round(float((w0 > .3).mean()), 2)); return np.clip((np.clip(o / glow, 0, 1) ** (1 / 2.2)) * 255 + .5, 0, 255).astype(np.uint8), glow
def calm(I):
    """The head's part of the sheet without small dark spots: a photograph made anew has its freckles in other places, on our skin they were dirt (our own are in the skin's sheet). Not at eyes, nostrils and mouth. First the small ones everywhere, then broader, fainter ones on cheeks and chin."""
    f = I.astype(np.float32); found = 0
    for size, least, most, wide, top, s in ((15, 7, 110, 15, 0, 3.5), (33, 9, 320, 27, 204, 6.)):
        l = cv2.GaussianBlur(f, (0, 0), .7) @ np.array([.299, .587, .114], np.float32); d = (cv2.medianBlur(np.clip(cv2.GaussianBlur(l, (0, 0), 1.), 0, 255).astype(np.uint8), size).astype(np.float32) if top else cv2.morphologyEx(l, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size)))) - l; z = np.zeros(l.shape, np.uint8); z[:top] = 1
        for a, b in (((168, 138), (241, 200)), ((277, 138), (378, 200)), ((222, 250), (292, 282)), ((200, 300), (303, 344))): cv2.rectangle(z, a, b, 1, -1)
        n, lb, st, _ = cv2.connectedComponentsWithStats(((d > least) & (z == 0) & (l < 235)).astype(np.uint8)); ok = (st[:, 4] < most) & (st[:, 2:4].max(1) < wide) & (st[:, 4] > 3); ok[0] = False; m = cv2.dilate(ok[lb].astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); w = 1 - m
        b = cv2.GaussianBlur(f * w[..., None], (0, 0), s) / np.maximum(cv2.GaussianBlur(w, (0, 0), s), 1e-3)[..., None]; m = cv2.GaussianBlur(m, (0, 0), .9)[..., None]; f = f * (1 - m) + b * m; found += int(ok.sum())
    print("  spots left out of the light:", found); return np.clip(f, 0, 255).astype(np.uint8)
def main():
    j = json.load(open(moment + ".json")); W, H, ev = j["w"], j["h"], j["ev"]; g = np.fromfile(moment + ".f32", np.float32).reshape(2, H, W, 4)[:, ::-1]; own = cv2.imread(moment + ".png")[:, :, :3]; kind = np.round(g[0, ..., 3]).astype(int)
    y, x = np.where((kind > 0) & (kind < 5)); x0, x1, y0, y1 = max(0, x.min() - 20), min(W, x.max() + 20), max(0, y.min() - 20), H; own, g, kind = own[y0:y1, x0:x1], g[:, y0:y1, x0:x1], kind[y0:y1, x0:x1]; h, w = kind.shape
    pic = cv2.imread(photo)[:, :, :3]; A, B = marks(own), marks(pic); oval = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
    S, _ = cv2.estimateAffinePartial2D(A.astype(np.float32), B.astype(np.float32)); s = np.hypot(S[0, 0], S[1, 0]); B = B / s; pic = cv2.resize(pic, (round(pic.shape[1] / s), round(pic.shape[0] / s)), interpolation=cv2.INTER_AREA if s > 1 else cv2.INTER_CUBIC); f = tps(A, B); q = np.stack(np.meshgrid(np.arange(0, w + 8, 8), np.arange(0, h + 8, 8)), -1).reshape(-1, 2).astype(float); m = f(q).reshape(-1, len(np.arange(0, w + 8, 8)), 2).astype(np.float32); at = np.stack([cv2.resize(m[..., i], None, fx=8, fy=8, interpolation=cv2.INTER_LINEAR)[:h, :w] for i in (0, 1)], -1); at -= 3.5 / 8 * 0
    P = cv2.remap(pic, at, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    # what the marks leave over: small shifts, found on what is fine in both
    def fine(a): l = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32); d = l - blur(l, 14); return np.clip(d / (np.sqrt(blur(d * d, 14)) + 3) * 40 + 128, 0, 255).astype(np.uint8)
    face = cv2.fillPoly(np.zeros((h, w), np.uint8), [A[oval].astype(np.int32)], 1).astype(np.float32); fl = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(fine(own), fine(P), None); fl = np.clip(soft(fl, face, 7)[0], -6, 6) * blur(face, 9)[..., None]; xy = np.stack(np.meshgrid(np.arange(w), np.arange(h)), -1).astype(np.float32); P = cv2.remap(pic, cv2.remap(at, xy + fl, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    # sun on skin stays skin: the game's film turns it white sooner than a camera does
    gl = blur(cv2.cvtColor(P, cv2.COLOR_BGR2GRAY).astype(np.float32), 2.); sun = np.where((kind == 1) & (gl > 176), (176 + (gl - 176) * .30) / np.maximum(gl, 1), 1).astype(np.float32); P = np.clip(P * blur(sun, 2.)[..., None], 0, 255).astype(np.uint8)
    # moles lie elsewhere in the photograph than on our skin: both without them, or each would be there twice, once as a shadow
    def even(a, A_):
        f = a.astype(np.float32); big = cv2.morphologyEx(blur(f, .8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))); d = big.mean(-1) - blur(f, .8).mean(-1); z = np.zeros((h, w), np.uint8)
        for e, r in (([70, 63, 105, 66, 107, 55, 65, 52, 53, 46], 7), ([300, 293, 334, 296, 336, 285, 295, 282, 283, 276], 7), ([33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], 13), ([362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382], 13), ([61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146], 9), ([98, 97, 2, 326, 327, 278, 48], 6)): t = np.zeros((h, w), np.uint8); cv2.fillPoly(t, [cv2.convexHull(A_[e].astype(np.int32))], 1); z |= cv2.dilate(t, np.ones((2 * r + 1, 2 * r + 1), np.uint8))
        n, lb, st, _ = cv2.connectedComponentsWithStats(((d > 9) & (kind == 1) & (z == 0) & (face > 0)).astype(np.uint8)); ok = (st[:, 4] < 170) & (st[:, 2:4].max(1) < 20) & (st[:, 4] > 3); ok[0] = False; m = blur(cv2.dilate(ok[lb].astype(np.float32), np.ones((5, 5))), 1.2)[..., None]; return np.clip(f * (1 - m) + blur(big, 2.) * m, 0, 255).astype(np.uint8), int(ok.sum())
    (own_, k1), (P_, k2) = even(own, A), even(P, A); print("  moles left out:", k1, "of ours,", k2, "of the photograph's")
    # where both show bare skin
    lit = lambda a: unfilm(blur(a.astype(np.float32), .8)[:, :, ::-1] / 255., ev); small = lambda a: a; lo, lp = [np.log2(np.maximum(lit(a), 1e-5)) for a in (own_, P_)]; hsv = lambda a: cv2.cvtColor(a, cv2.COLOR_BGR2HSV)
    skin = (kind == 1).astype(np.uint8); dark = lambda a: blur(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32), 1.5); eyes = np.zeros((h, w), np.uint8)
    for e in ([33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382]): cv2.fillPoly(eyes, [A[e].astype(np.int32)], 1)
    eyes = cv2.dilate(eyes, np.ones((3, 3), np.uint8), iterations=6); near = lambda a, r: cv2.erode(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
    # hair, cloth, tiles: what is not skin's colour in the photograph, or much darker than skin outside the face's own marks
    c = P[:, :, ::-1].astype(np.float32); warm = (c[..., 0] - c[..., 2]) / (c.max(-1) + 1); inner = near((face > 0).astype(np.uint8), 14); cg_ = cv2.GaussianBlur(c, (0, 0), 1.2); gr_ = np.log((cg_[..., 1] + 4) / (cg_[..., 0] + 4)); f_ = (inner > 0) & (cg_[..., 0] > 80); g0_ = float(np.median(gr_[f_])) if f_.any() else -.35; red_ = np.clip(gr_ - g0_, None, 0) < -.30  # (a red blouse is warm too, but much redder than a face)
    sk = ((warm > .22) & (c[..., 0] > 62) & ~red_).astype(np.uint8); sk = np.maximum(cv2.morphologyEx(sk, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)), inner); okp = near(sk, 4); oko = near(((dark(own) > 60) & (skin > 0) | (inner > 0) & (skin > 0)).astype(np.uint8), 4)
    ok = (okp & oko & (eyes == 0) & (skin > 0)).astype(np.float32); d = np.clip(lp - lo, -1.8, 1.8); R, b = soft(d, ok, 2.2); ear = (g[0, ..., 2] > 1.5) & (skin > 0); Re, be = soft(d, ok * ear, 9.); R = np.where(ear[..., None], Re, R); b = np.where(ear, be, b); mf_ = np.median(d[(ok > 0) & (face > 0)], 0); cf_ = mf_ - mf_.mean()  # (`cf_`: the face's own tint of light)
    # (a thin light line is an edge that lies elsewhere in the photograph, not light; dark spots may be moles. And light is never green or blue on one spot alone)
    wide, _ = soft(d, ok, 9.); R = np.minimum(R, wide + .16 + .5 * np.clip(blur(face, 6)[..., None] - .8, 0, 1)); m1, m2 = R.mean(-1, keepdims=True), wide.mean(-1, keepdims=True); fc_ = np.clip(blur(face, 8)[..., None] * 1.6, 0, 1); R = m1 + np.clip((R - m1) - (wide - m2), -.07, .07) + np.clip(wide - m2, -.20, .20); in_ = near((((ok > 0) | (face > 0)) * 255).astype(np.uint8), 9) > 0; kn = ok * in_ * near((kind != 3).astype(np.uint8), 16); broad, left_ = np.zeros_like(R), np.ones((h, w), np.float32)
    for s_ in (13., 30., 70.): v_, b_ = soft(d, kn, s_); q_ = np.clip(b_ * 2.5, 0, 1) * left_; broad += v_ * q_[..., None]; left_ = left_ - q_
    mk = np.median(d[kn > 0], 0) if kn.sum() > 400 else np.median(d[ok > 0], 0); broad += left_[..., None] * mk; lp1 = blur(cv2.cvtColor(P, cv2.COLOR_BGR2GRAY).astype(np.float32), .7); thin = (cv2.morphologyEx(lp1, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) - lp1 > 7).astype(np.uint8); _, lb_, st_, _ = cv2.connectedComponentsWithStats(thin); spot = (st_[:, 4] < 130) & (st_[:, 2:4].max(1) < 2.1 * st_[:, 2:4].min(1)); thin = cv2.dilate(((thin > 0) & ~spot[lb_]).astype(np.uint8), np.ones((3, 3), np.uint8))
    fold = kn * (1 - thin); (v1_, b1_), (v2_, _) = soft(d, fold, 1.8), soft(d, fold, 12.); fold = np.clip((v1_ - v2_).mean(-1), -.45, .30) * np.clip(b1_ * 2 - .6, 0, 1) * np.clip(blur(kn, 6.) * 2 - 1, 0, 1)
    R = R * fc_ + (mk + np.clip(broad - mk, -.80, 1.2) + fold[..., None] * np.array([.90, 1., 1.12])) * (1 - fc_)  # (below the face light is broad, and on it lie the photograph's folds, tendons and spots. A thin dark line there is a loose hair, the edge of a plait or a strap: those lie elsewhere or move)
    R = np.where(fc_ > .5, np.maximum(R, wide - .50), R)  # (dark corners of a mouth and of eyes no darker than this: with a game's film they look painted)
    # (round the forehead the skin gets darker towards the hair: roots and short hairs. That shade is taken as it is, or the hair ends like a cap with a light rim under it)
    to_hair = cv2.distanceTransform((kind != 3).astype(np.uint8), cv2.DIST_L2, 5); line_ = (kind == 1) & (to_hair < 17) & (to_hair > 1.1) & ~ear & (np.arange(h)[:, None] < A[1][1]); vl_, bl_ = soft(d, line_.astype(np.float32), 1.7); wl_ = (np.clip((17 - to_hair) / 9, 0, 1) * line_ * np.clip(bl_ * 4, 0, 1)).astype(np.float32); R = R * (1 - wl_[..., None]) + (wide + np.clip((vl_ - wide).mean(-1, keepdims=True), -1.2, .04)) * wl_[..., None]; ok = np.maximum(ok, wl_)
    m1 = R.mean(-1, keepdims=True); R = np.where(ear[..., None], np.clip(m1, mf_.mean() - .9, mf_.mean() + .45) + cf_ + np.clip(R - m1 - cf_, -.05, .05), m1 + cf_ + np.clip(R - m1 - cf_, -.20, .20))  # (light on skin is nowhere far from that tint: where it is, the photograph has a wall or hair there, not skin)
    slant = np.clip((np.clip(g[1, ..., 3], 0, 1) - .15) / .25, 0, 1)[..., None]; R = np.minimum(R, wide + .06) * (1 - slant) + R * slant; print(who, "skin seen in both:", int(ok.sum()), "dots; light photograph / ours: median", np.round(2 ** np.median(d[ok > 0], 0), 2), "spread", np.round(d[ok > 0].std(0), 2))
    # clothes: where both show the same cloth (what lies elsewhere in the photograph, a strap, a collar's edge, a button, doesn't count)
    cl = (kind == 2).astype(np.uint8); la, lb = [cv2.cvtColor(blur(a.astype(np.float32) / 255, 2.), cv2.COLOR_BGR2LAB) for a in (own, P)]; seen = (at[..., 0] > 2) & (at[..., 1] > 2) & (at[..., 0] < pic.shape[1] - 3) & (at[..., 1] < pic.shape[0] - 3); far = np.array([1., 1.8, 1.8]); cn = near(cl, 3) > 0; q = la[cn].reshape(-1, 3); q = q[:: max(1, len(q) // 4000)]
    _, lab_, mid_ = cv2.kmeans(q.astype(np.float32), 4, None, (3, 30, .1), 3, cv2.KMEANS_PP_CENTERS); which = np.argmin([(((la - m_) * far) ** 2).sum(-1) for m_ in mid_], 0); same = [next(j_ for j_ in range(4) if np.linalg.norm(mid_[j_][1:] - mid_[i_][1:]) < 7) for i_ in range(4)]; which = np.array(same)[which]; okc = np.zeros((h, w), np.float32); by = []  # (one cloth, in its light and in its folds)
    for i_ in range(4):
        t = cn & seen & (which == i_)
        if t.sum() < 400: continue
        m_ = np.median(lb[t], 0); okc[t & ((((lb - m_) * np.array([.75, 1.8, 1.8])) ** 2).sum(-1) < 19 ** 2)] = 1; by.append(i_)
    okc = near(okc.astype(np.uint8), 2).astype(np.float32); Rc, bc = np.zeros((h, w, 3), np.float32), (kind == 2).astype(np.float32)
    # (light is one soft field over all of them: what is fine in it are the photograph's own folds and flowers, and those lie elsewhere than ours. Dark cloth says little about it, and nothing about its colour)
    lum_ = lit(own) @ np.array([.21, .72, .07]); wg = okc * np.clip(lum_ / max(np.median(lum_[okc > 0]) if okc.any() else 1., 1e-4), .15, 1.); m_ = np.median(d[okc > 0], 0) if okc.sum() > 300 else np.full(3, float(np.median(d[ok > 0]))) if ok.any() else np.zeros(3); left = np.ones((h, w), np.float32); o = np.zeros((h, w, 3), np.float32)
    if okc.sum() > 300:
        for s_ in (11, 22, 45, 80): v_, b_ = soft(d, wg, s_); q_ = np.clip(b_ * 3, 0, 1) * left; o += v_ * q_[..., None]; left = left - q_
    o = o + left[..., None] * m_; g_ = o.mean(-1, keepdims=True); mg = float(m_.mean()); tint_ = np.clip(m_ - mg, -.16, .16); Rc = np.where((kind == 2)[..., None], np.clip(g_, mg - .55, mg + .30) + tint_ + np.clip(o - g_ - (m_ - mg), -.06, .06), 0).astype(np.float32)
    print("  cloth seen in both:", int(okc.sum()), "dots, light", np.round(2 ** np.median(d[okc > 0], 0), 2) if okc.any() else "")
    # on the sheet: above the head (by its own sheet's places), then neck and chest, then clothes, as seen from in front
    face_k = np.clip(g[0, ..., 2], 0, 1); sq = np.clip(g[1, ..., 3], 0, 1); side = np.clip((sq - .05) / .3, 0, 1); X, Y = g[1, ..., 0], g[1, ..., 1]; res = []; parts = ((X / .64 + .5, (Y - .92) / .64, near((kind == 2).astype(np.uint8), 1) * side * (np.abs(X) < .32), Rc), (X / .40 + .5, (Y - 1.10) / .40, ok * side * (np.abs(X) < .2) * (face_k < .98), R), (g[0, ..., 0], g[0, ..., 1], ok * side * (face_k > .02), R)); mean = None
    for (u, v, k, V_), hi in zip(parts, ROWS):
        sheet, have = np.zeros((hi, N, 3)), np.zeros((hi, N)); sel = k > 0; px, py = u[sel] * N - .5, v[sel] * hi - .5; val, kk = V_[sel], k[sel]
        for dx in (0, 1):
            for dy in (0, 1):
                ix, iy = np.floor(px).astype(int) + dx, np.floor(py).astype(int) + dy; t = (1 - np.abs(px - ix)) * (1 - np.abs(py - iy)) * kk; o = (ix >= 0) & (ix < N) & (iy >= 0) & (iy < hi); np.add.at(have, (iy[o], ix[o]), t[o]); [np.add.at(sheet[..., c2], (iy[o], ix[o]), t[o] * val[o, c2]) for c2 in range(3)]
        mean = sheet.sum((0, 1)) / max(have.sum(), 1e-6) if have.sum() > 50 else np.zeros(3)
        # where nobody has looked: from what is near, further off the mean of all
        a, b2 = sheet.astype(np.float32), have.astype(np.float32); v0 = np.where(b2[..., None] > 1e-6, a / np.maximum(b2, 1e-6)[..., None], 0); o = np.zeros_like(a); left = np.ones((hi, N), np.float32)
        for s2 in (.8, 1.6, 3, 6, 12, 24, 48): v2, b3 = soft(v0, np.minimum(b2 / .25, 1), s2); t = np.clip(b3 * (4 if s2 < 2 else 2.2), 0, 1) * left; o += v2 * t[..., None]; left = left - t
        o = o + left[..., None] * mean
        if hi == ROWS[1]: wk = np.minimum(b2 / .25, 1); s9 = soft(o, wk + 1e-3, 9.)[0]; o = s9 + (soft(o, wk + 1e-3, 1.1)[0] - s9) * np.clip(blur(wk, 2.5) * 1.6 - .5, 0, 1)[..., None]  # (neck and chest: fine only where the talk sees them well)
        res.append(o)
    L = np.concatenate(res, 0)
    f2 = os.path.join(out, who + "-light.webp")
    if again and os.path.exists(f2): o = cv2.imread(f2)[::-1, :, ::-1][:sum(ROWS)].astype(np.float32) / 255 * 4 - 2; L = L + o
    # at the sides of the head only a few dots were seen, and those from the edge: there it stays near to what is round it (else stripes and spots on jaw and temples)
    H = L[-ROWS[2]:]; mid = np.median(H.reshape(-1, 3), 0); base = blur(np.clip(H, mid - .4, mid + .4).astype(np.float32), 30); u = ((np.arange(N) + .5) / N - .5)[None]; low = np.clip((.50 - (np.arange(ROWS[2]) + .5) / ROWS[2]) / .06, 0, 1)[:, None]; far = np.where(u < 0, np.clip((-u - .18 + .05 * low) / (.09 - .03 * low), 0, 1), np.clip((u - .27) / .09, 0, 1))[..., None]; H[:] = H * (1 - far) + (base + np.clip(H - base, -.12, .10)) * far
    # (an ear: one number, so that it is as light and as warm as in the photograph, hair_roots.py; it lies in the sheet's outermost columns)
    f3 = os.path.join(os.path.dirname(photo), "ear-talk.json"); E_ = json.load(open(f3)) if os.path.exists(f3) else {}; bare = near(((g[0, ..., 2] > 1.5) & (kind == 1)).astype(np.uint8), 1) > 0
    for s_, col in (("1", slice(int(.972 * N), N)), ("-1", slice(0, int(.028 * N)))):
        t = bare & (X * int(s_) > 0)
        if s_ in E_ and t.sum() > 120: want = np.log2(np.maximum(unfilm(np.array(E_[s_], np.float64)[:, None] / 255., ev), 1e-5))[:, 0]; is_ = np.percentile(lo[t], [30, 50, 70], axis=0); e_ = (want - is_).mean(0); e_ = float(np.clip(e_.mean(), -1.2, 1.2)) + np.clip(e_ - e_.mean(), -.25, .25); H[:, col] = (np.median(o[-ROWS[2]:][:, col].reshape(-1, 3), 0) if again and os.path.exists(f2) else 0) + e_; print("  ear", s_, "light", np.round(2 ** e_, 2), "in", int(t.sum()), "dots")
    # (what looks backwards, neck, chest and clothes, gets one number, kept in their corner: that of the neck beside it, or there is a line behind the ear)
    v_ = [int((q + .17) / .268 * ROWS[2]) for q in (-.105, -.050)]; nk = np.concatenate([H[v_[0]:v_[1], : int(.10 * N)], H[v_[0]:v_[1], -int(.10 * N):]]).reshape(-1, 3); L[ROWS[0]:ROWS[0] + 6, :6] = np.median(nk, 0)
    from PIL import Image
    sheet = np.clip((L[::-1] + 2) / 4 * 255 + .5, 0, 255).astype(np.uint8); fw = os.path.join(out, "worn.json"); Q = json.load(open(fw)) if os.path.exists(fw) else {}
    if who in Q:  # (whose clothes are the photograph's: neck and chest too, as light that comes from them, over the other three; photo.ts, underWorn)
        nk_, gl_ = bare_neck(P, g, kind, okp, thin, face_k, side, eyes, ev); sheet = np.concatenate([nk_[::-1], sheet], 0) if nk_ is not None else sheet; Q[who] = Q[who][:9] + ([round(gl_, 5)] if nk_ is not None else []); json.dump(dict(sorted(Q.items())), open(fw, "w"), separators=(",", ":"))
    sheet[len(sheet) - 1280:len(sheet) - 768] = calm(sheet[len(sheet) - 1280:len(sheet) - 768])
    Image.fromarray(sheet).save(f2, quality=92, method=6); print(f2, os.path.getsize(f2) // 1024, "KB")
    show = np.clip((np.where(okc[..., None] > 0, Rc, R) + 1.5) / 3 * 255, 0, 255).astype(np.uint8)[:, :, ::-1] * (np.maximum(b, bc)[..., None] > .05); v = np.concatenate([own, P, np.where((ok + okc)[..., None] > 0, P, P // 4), show], 1); cv2.imwrite(moment + "-light.jpg", v, [1, 88]); cv2.imwrite(moment + "-warped.png", P)
if __name__ == "__main__": main()
