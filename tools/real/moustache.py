#!/usr/bin/env python3
"""A moustache out of another picture, for a head whose portraits have none: the hairs with the skin between them, laid on the head's own sheet.
    python3 moustache.py ID OUT_DIR PHOTO_DIR     changes OUT/ID-face.webp and OUT/ID-zone.webp, writes PHOTO/ID/beard.npy (then head_fit.py lifts the head there by `thick`, and cast.py packs it)
The picture is PHOTO/WHOSE/lip.png with its marks (lip.npy, 478 places of the face): somebody looking into the camera. LIP: whose; `line`: the outline of the moustache in it, read off with a grid (dots);
`tall`: how much higher it is here, `flip`: mirrored (two men with the same picture would have the same moustache), `light`, `warm`: brighter, browner. Run head_skin.py first, always: it starts from the plain skin."""
import sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import head_fit as H
from head_skin import to_lin, to_srgb
from scipy.interpolate import RBFInterpolator
LINE = [(656, 845), (662, 835), (684, 827), (715, 825), (737, 824), (748, 825), (758, 833), (769, 819), (790, 822), (821, 829), (847, 837), (855, 846), (853, 856), (845, 862), (821, 859), (802, 858), (779, 858), (762, 858), (755, 854), (748, 857), (727, 858), (703, 859), (684, 863), (668, 862), (657, 855)]
LIP = {"walter": dict(of="walter", line=LINE, light=.80), "frank": dict(of="walter", line=LINE, flip=1, tall=1.16, light=.95)}
NEAR = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 98, 97, 2, 326, 327, 164, 57, 287, 186, 410, 92, 322, 165, 391, 216, 436, 206, 426, 203, 423, 205, 425, 202, 422, 17, 199, 129, 358, 50, 280, 207, 427]
MIR = {61: 291, 185: 409, 40: 270, 39: 269, 37: 267, 0: 0, 98: 327, 97: 326, 2: 2, 164: 164, 57: 287, 186: 410, 92: 322, 165: 391, 216: 436, 206: 426, 203: 423, 205: 425, 202: 422, 17: 17, 199: 199, 129: 358, 50: 280, 207: 427}; MIR.update({b: a for a, b in list(MIR.items())})
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); W3 = np.array([.0722, .7152, .2126], np.float32)
def make(who, out, dir_):
    T = LIP[who]; S = np.load(f"{dir_}/{who}/skin.npz"); f = f"{out}/{who}-face.webp"; face = S["face"].astype(np.float32); X = S["X"].astype(np.float32); on = S["on"] > 0; n = len(face); mm = n / (2 * 1.95 * 95 / 1.35)
    L = H.fit(who, dir_); L = L["at"](L["U"]); im = cv2.imread(f"{dir_}/{T['of']}/lip.png").astype(np.float32); m = np.load(f"{dir_}/{T['of']}/lip.npy")[:, :2]; idx = NEAR; src = m[[MIR[i] for i in idx]] if T.get("flip") else m[idx]
    # (from this head, seen from in front, to the picture; `tall`: from the upper lip's edge up it is stretched)
    xy = X[..., :2].copy(); y0 = float(L[0, 1]); xy[..., 1] = np.where(xy[..., 1] > y0, y0 + (xy[..., 1] - y0) / T.get("tall", 1.), xy[..., 1]); z = np.where(on & (np.abs(X[..., 0]) < 52) & (X[..., 1] < L[2, 1] + 4) & (X[..., 1] > L[17, 1] - 14) & (X[..., 2] > -48)); g = RBFInterpolator(L[idx, :2], src, smoothing=3., kernel="thin_plate_spline"); q = np.full((n, n, 2), -9, np.float32); q[z] = g(xy[z])
    h, w = im.shape[:2]; s = np.linalg.norm(m[454] - m[234]) / 150.; poly = cv2.fillPoly(np.zeros((h, w), np.uint8), [np.round(T["line"]).astype(np.int32)], 1).astype(np.float32); reg = np.clip(cv2.GaussianBlur(cv2.dilate(poly, np.ones((int(1.6 * s) | 1,) * 2)), (0, 0), .6 * s), 0, 1); lin = to_lin(im).astype(np.float32); sat = np.ptp(im, axis=2) / np.maximum(im.max(2), 1)
    hair = ss(.44, .24, cv2.GaussianBlur(sat, (0, 0), .25 * s)) * np.clip(cv2.GaussianBlur(cv2.dilate(poly, np.ones((int(1.2 * s) | 1,) * 2)), (0, 0), .4 * s), 0, 1)
    look = lambda i: cv2.remap(i.astype(np.float32), q[..., 0], q[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0); a, r_, pic = np.clip(look(hair), 0, 1), np.clip(look(reg), 0, 1), np.maximum(look(lin), 0)
    # (as light as the sheet: the bare skin close by says how much, in soft steps; the hairs keep their own colour)
    flat = to_lin(face).astype(np.float32); bl = lambda i, r: cv2.GaussianBlur(i.astype(np.float32), (0, 0), r); ring = (on & (q[..., 0] > 0) & (cv2.dilate((a > .15).astype(np.uint8), np.ones((int(.8 * mm) | 1,) * 2)) < 1) & ((X[..., 1] > L[0, 1] + 2) | (np.abs(X[..., 0]) > 30)) & (X[..., 1] < L[2, 1] - 2) & (np.abs(X[..., 0]) < 44)).astype(np.float32); d = np.log(np.maximum(bl(flat, .8 * mm), 1e-3) / np.maximum(bl(pic, .8 * mm), 1e-3)); R, left = np.zeros_like(d), np.ones((n, n), np.float32)
    for z_ in (2., 4., 8., 16.): b_ = bl(ring, z_ * mm); t = np.clip(b_ * 5, 0, 1) * left; R += bl(d * ring[..., None], z_ * mm) / np.maximum(b_, 1e-4)[..., None] * t[..., None]; left = left - t
    R = np.clip(R, -1.2, 1.2); k = float(np.exp(np.median((R @ W3)[a > .5]))); print(f"  skin round it: {int(ring.sum())} dots, the sheet {k:.2f} times as light"); kc = np.exp(R) * (1 - a[..., None]) + k * T.get("light", 1.) * np.array([T.get("warm", 1.), 1., 1 / T.get("warm", 1.)], np.float32) * a[..., None]; o = flat * (1 - r_[..., None]) + np.clip(pic * kc, 0, 1) * r_[..., None]
    b = cv2.GaussianBlur(cv2.morphologyEx((a > .35).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(3 * mm) | 1,) * 2)).astype(np.float32), (0, 0), .5 * mm); np.save(f"{dir_}/{who}/beard.npy", cv2.resize(b, (512, 512), interpolation=cv2.INTER_AREA)); cv2.imwrite(f, np.clip(to_srgb(o), 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
    zf = f"{out}/{who}-zone.webp"; Z = cv2.imread(zf).astype(np.float32); t = cv2.resize(b, Z.shape[1::-1], interpolation=cv2.INTER_AREA)[..., None]; Z = Z * (1 - t) + np.array([110., 0., 225.]) * t; cv2.imwrite(zf, Z.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82]); print(f"  moustache: {(b > .5).sum() / mm ** 2:.0f} mm2")
if __name__ == "__main__": make(*sys.argv[1:4])
