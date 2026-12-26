"""What is fine on a face (pores, small lines, the single hairs of the brows, lips) as the photograph of the talk has it.
The three portraits a skin is made of (head_skin.py) were taken in flat light without any shine: their colours are right, but pores have no light side and no dark side there, and on the page such skin looks like wax.
The photograph of the talk has them. It is laid over the game's own picture as in head_light.py; from there every dot of the sheet finds its place in the photograph, takes over what is fine there and keeps what is broad (that is head_light.py's work).
Not where the talk doesn't see it well, not round the eyes, not where hair lies over the skin, and not the moles: they are on the sheet already, a little elsewhere.
  python tools/real/head_fine.py ID MOMENT PHOTO OUT_DIR [GAIN]      (a python with mediapipe; as often as one likes: it always starts from the sheet as head_skin.py and the hair left it, which it keeps beside the photograph as face0.webp)"""
import hashlib, json, os, sys
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); import head_light as L
who, moment, photo, out = sys.argv[1:5]; GAIN = float(sys.argv[5]) if len(sys.argv) > 5 else .70  # (the page adds a grain of its own: with all of it the skin was a third rougher than the photograph, and every judge called it mottled)
def g_(a, s): return cv2.GaussianBlur(a, (0, 0), s)
def main():
    f = f"{out}/{who}-face.webp"; keep, note = os.path.join(os.path.dirname(photo), "face0.webp"), os.path.join(os.path.dirname(photo), "fine.json"); sha = lambda p: hashlib.sha1(open(p, "rb").read()).hexdigest()
    if not (os.path.exists(note) and json.load(open(note)).get("made") == sha(f)): open(keep, "wb").write(open(f, "rb").read())  # (a new sheet)
    face = cv2.imread(keep).astype(np.float32); n = len(face); mm = n / (2 * 1.95 * 95 / 1.35)
    j = json.load(open(moment + ".json")); W, H = j["w"], j["h"]; g = np.fromfile(moment + ".f32", np.float32).reshape(2, H, W, 4)[:, ::-1]; own = cv2.imread(moment + ".png")[:, :, :3]; kind = np.round(g[0, ..., 3]).astype(int)
    y, x = np.where((kind > 0) & (kind < 5)); x0, x1, y0, y1 = max(0, x.min() - 20), min(W, x.max() + 20), max(0, y.min() - 20), H; own, g, kind = own[y0:y1, x0:x1], g[:, y0:y1, x0:x1], kind[y0:y1, x0:x1]; h, w = kind.shape
    pic = cv2.imread(photo)[:, :, :3]; A, B = L.marks(own), L.marks(pic); S, _ = cv2.estimateAffinePartial2D(A.astype(np.float32), B.astype(np.float32)); s = float(np.hypot(S[0, 0], S[1, 0])); q = np.stack(np.meshgrid(np.arange(0, w + 8, 8), np.arange(0, h + 8, 8)), -1).reshape(-1, 2).astype(float); m = L.tps(A, B / s)(q).reshape(-1, len(np.arange(0, w + 8, 8)), 2).astype(np.float32); at = np.stack([cv2.resize(m[..., i], None, fx=8, fy=8, interpolation=cv2.INTER_LINEAR)[:h, :w] for i in (0, 1)], -1)
    small = cv2.resize(pic, (round(pic.shape[1] / s), round(pic.shape[0] / s)), interpolation=cv2.INTER_AREA if s > 1 else cv2.INTER_CUBIC); P = cv2.remap(small, at, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    def fine(a): l = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32); d = l - g_(l, 14); return np.clip(d / (np.sqrt(g_(d * d, 14)) + 3) * 40 + 128, 0, 255).astype(np.uint8)
    oval = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]; in_ = cv2.fillPoly(np.zeros((h, w), np.uint8), [A[oval].astype(np.int32)], 1).astype(np.float32); fl = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(fine(own), fine(P), None); fl = np.clip(L.soft(fl, in_, 5)[0], -7, 7) * g_(in_, 9)[..., None]; xy = np.stack(np.meshgrid(np.arange(w), np.arange(h)), -1).astype(np.float32); at = cv2.remap(at, xy + fl, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)  # (from a dot of ours to its place in the photograph, in dots of ours)
    # from the sheet to our picture: each dot of ours says where on the sheet it lies; between them it goes on smoothly
    sq = np.clip(g[1, ..., 3], 0, 1); ok = (kind == 1) & (g[0, ..., 2] > .5) & (g[0, ..., 2] < 1.5) & (sq > .16); r = n // 3; U, V = g[0, ..., 0][ok] * r - .5, (1 - g[0, ..., 1][ok]) * r - .5; have = np.zeros((r, r), np.float64); val = np.zeros((r, r, 3), np.float64); src = np.concatenate([at[ok], sq[ok][:, None]], 1)
    for dx in (0, 1):
        for dy in (0, 1): ix, iy = np.floor(U).astype(int) + dx, np.floor(V).astype(int) + dy; t = (1 - np.abs(U - ix)) * (1 - np.abs(V - iy)); o = (ix >= 0) & (ix < r) & (iy >= 0) & (iy < r); np.add.at(have, (iy[o], ix[o]), t[o]); [np.add.at(val[..., c], (iy[o], ix[o]), t[o] * src[o, c]) for c in range(3)]
    b = g_(have.astype(np.float32), .9); v = np.stack([g_(val[..., c].astype(np.float32), .9) for c in range(3)], -1) / np.maximum(b, 1e-5)[..., None]; seen = (b > .12).astype(np.float32); up = lambda a: cv2.resize(a, (n, n), interpolation=cv2.INTER_LINEAR); far = seen[..., None]; fill = v * far + (g_(v * far, 3.) / np.maximum(g_(seen, 3.), 1e-4)[..., None]) * (1 - far); M = up(fill.astype(np.float32)); known = up(cv2.erode(seen, np.ones((5, 5), np.uint8)))
    take = cv2.remap(pic, M[..., 0] * s, M[..., 1] * s, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    ln = lambda a: np.log(np.maximum(a, 3.)); lf, lt = ln(face), ln(take); R = 1.55 * mm; ff, ft = lf - g_(lf, R), lt - g_(lt, R)
    # (along jaw and cheek the photograph has its own edge, a little higher or narrower than ours, and beyond it collar and hair: not there, and not on the neck. Up to the brows only; above lies the hairline)
    def inside(pts, size, k_): z = cv2.fillPoly(np.zeros(size, np.uint8), [np.round(pts[oval]).astype(np.int32)], 1); return cv2.distanceTransform(cv2.copyMakeBorder(z, 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=0), cv2.DIST_L2, 5)[1:-1, 1:-1] / k_
    dot = float(np.linalg.norm(A[33] - A[263])) / 95.  # (dots a mm, about: the outer corners of two eyes lie 9.5 cm apart)
    m_a, m_b = inside(A, (h, w), dot), cv2.remap(inside(B, pic.shape[:2], dot * s), at[..., 0] * s, at[..., 1] * s, cv2.INTER_LINEAR); deep = np.clip((np.minimum(m_a, m_b) - 3.2) / 3.5, 0, 1); brow_y = float(A[[105, 334], 1].mean()); low_ = np.clip((np.arange(h)[:, None] - brow_y) / (12. * dot), 0, 1); deep = (deep * low_ + (1 - low_)).astype(np.float32)
    dv = np.zeros((r, r), np.float64)
    for dx in (0, 1):
        for dy in (0, 1): ix, iy = np.floor(U).astype(int) + dx, np.floor(V).astype(int) + dy; t = (1 - np.abs(U - ix)) * (1 - np.abs(V - iy)); o = (ix >= 0) & (ix < r) & (iy >= 0) & (iy < r); np.add.at(dv, (iy[o], ix[o]), t[o] * deep[ok][o])
    face_in = np.clip(up((g_(dv.astype(np.float32), .9) / np.maximum(b, 1e-5) * (b > .12)).astype(np.float32)), 0, 1)
    # where it counts
    k = known * face_in * np.clip((M[..., 2] - .30) / .30, 0, 1); hair = cv2.imread(os.path.join(os.path.dirname(photo), "talk-hair-a.png"), 0)
    if hair is None:
        hp = os.path.join(os.path.dirname(photo), "talk-hair.png"); hc = cv2.imread(hp) if os.path.exists(hp) else None; hair = (255 - hc.min(-1)) if hc is not None else np.zeros(pic.shape[:2], np.uint8)
    hair = cv2.resize(hair, (pic.shape[1], pic.shape[0])); hs = cv2.remap(cv2.dilate(hair, np.ones((3, 3), np.uint8)), M[..., 0] * s, M[..., 1] * s, cv2.INTER_LINEAR).astype(np.float32) / 255; thick = np.clip(g_(hs, 1.1 * mm) * 2.4 - 1.1, 0, 1); near = np.clip(1.6 - cv2.distanceTransform((thick < .5).astype(np.uint8), cv2.DIST_L2, 5) / (9. * mm), 0, 1); high = np.clip(((1 - (np.arange(n) + .5) / n)[:, None] - .70) / .03, 0, 1).astype(np.float32); to_ = up(cv2.dilate(seen, np.ones((9, 9), np.uint8))) * np.clip(near * 1.6 - .5, 0, 1) * (np.clip((1 - (np.arange(n)[:, None] + .5) / n - .75) / .02, 0, 1) * np.clip((.19 - np.abs((np.arange(n)[None] + .5) / n - .5)) / .03, 0, 1)).astype(np.float32); k = np.maximum(k, to_ * np.clip((M[..., 2] - .20) / .20, 0, 1)); loose = np.clip(g_(cv2.dilate(hs, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(1.6 * mm) | 1,) * 2)), .5 * mm) * 3 - .25, 0, 1); k = k * (1 - np.maximum(thick, loose * (1 - near * high)))  # (single hairs that hang before the face are the hair's own; the short ones along the forehead belong to the skin)
    # (the hairline: right beside black hair the mean of what is near is dark, and the skin came out as a light rim: the hair is left out of that mean. And the short hairs that grow out of the skin there come as dark as they are, or the hair ends like a cap)
    bare_ = np.clip(1 - 1.5 * np.maximum(thick, np.clip(hs * 1.4 - .5, 0, 1) * near * high), 0, 1)[..., None]; mean_ = g_(lt * bare_, R) / np.maximum(g_(bare_, R), 1e-3)[..., None]; line_ = (near * high)[..., None].astype(np.float32); ft = ft * (1 - line_) + np.clip(lt - mean_, -1.2, .25) * line_ * (g_(bare_, R)[..., None] > .02)
    def spots(l, lo): d = cv2.morphologyEx(g_(l.mean(-1), .10 * mm), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(4.4 * mm) | 1,) * 2)) - g_(l.mean(-1), .10 * mm); c_, lb, st, _ = cv2.connectedComponentsWithStats((d > lo).astype(np.uint8)); good = (st[:, 4] > .55 * mm * mm) & (st[:, 4] < 16 * mm * mm) & (st[:, 2:4].max(1) < 2.4 * st[:, 2:4].min(1)); good[0] = False; return good[lb]
    # (places of the face on the sheet: eyes, brows, nostrils, mouth, from the marks of our picture)
    def sheet_poly(idx, grow):
        pts = []
        for i in idx:
            cx, cy = int(round(A[i, 0])), int(round(A[i, 1])); y_, x_ = np.mgrid[max(0, cy - 3):cy + 4, max(0, cx - 3):cx + 4]; o_ = (y_ < h) & (x_ < w); y_, x_ = y_[o_], x_[o_]; q_ = ok[y_, x_]
            if q_.any(): pts.append([np.median(g[0, y_[q_], x_[q_], 0]) * n, (1 - np.median(g[0, y_[q_], x_[q_], 1])) * n])
        z = np.zeros((n, n), np.uint8)
        if len(pts) > 2: cv2.fillPoly(z, [cv2.convexHull(np.array(pts, np.float32)).astype(np.int32)], 1)
        return cv2.dilate(z, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(grow * mm) + 1,) * 2)).astype(np.float32)
    eyes = np.maximum(sheet_poly([33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], 2.2), sheet_poly([362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382], 2.2)); holes = sheet_poly([98, 97, 2, 326, 327, 278, 48], 1.); brows = np.maximum(sheet_poly([70, 63, 105, 66, 107, 55, 65, 52, 53, 46], 2.2), sheet_poly([300, 293, 334, 296, 336, 285, 295, 282, 283, 276], 2.2)); line = sheet_poly([78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191], .8)
    k = k * (1 - g_(np.maximum(np.maximum(eyes, holes * .8), line * .7), .7 * mm)); mine, his = spots(lf, .19) & (brows < .5), spots(lt, .24) & (brows < .5); k = k * (1 - g_(cv2.dilate((mine | his).astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(1.2 * mm) | 1,) * 2)), .3 * mm)); k = np.clip(k, 0, 1)
    # the portrait's own fine things, where the talk doesn't see, as strong as the photograph's
    b_ = (k > .8) & (brows < .1); amp = lambda d: float(np.sqrt(np.mean(np.square(g_(d.mean(-1), .5) - g_(d.mean(-1), 3.))[b_]))); more = float(np.clip(amp(ft) / max(amp(ff), 1e-4), .8, 1.7)) if b_.sum() > 5000 else 1.
    base = g_(lf, R)
    # (along the jaw's edge the front portrait ends and the neck begins: a thin line and an orange band were left there, and from below the face looked like a mask. There only what is broad stays)
    way = []; sk_ = np.load(os.path.join(os.path.dirname(photo), "skin.npz")); Xs, Ns = sk_["X"].astype(np.float32), sk_["N"].astype(np.float32); r_ = np.stack([Xs[..., 0], Xs[..., 2] - float(sk_["zc"])], -1); r_ /= np.linalg.norm(r_, axis=-1, keepdims=True) + 1e-6; out_ = cv2.resize(cv2.GaussianBlur(Ns[..., 0] * r_[..., 0] + Ns[..., 2] * r_[..., 1], (0, 0), .5 * mm), (n, n), interpolation=cv2.INTER_LINEAR)
    for c_ in range(int(.10 * n), int(.90 * n), 6):
        top_ = int((.70 if abs(c_ / n - .5) < .16 else .64) * n); e = np.where(out_[top_:int(.86 * n), c_] < .52)[0]
        if len(e): way.append([c_, top_ + e[0] + 2.2 * mm])  # (where the skin begins to look down: the outline a portrait has)
    if len(way) > 9: yy_ = cv2.GaussianBlur(cv2.medianBlur(np.array([q_[1] for q_ in way], np.float32).reshape(-1, 1), 5), (1, 0), 0, sigmaY=2.).ravel(); way = [[q_[0], float(y3)] for q_, y3 in zip(way, yy_)]
    band = np.zeros((n, n, 1), np.float32)
    if len(way) > 5:
        z = np.ones((n, n), np.uint8); cv2.polylines(z, [np.round(np.array(way)).astype(np.int32)], False, 0, 1); band = np.clip((6.5 * mm - cv2.distanceTransform(z, cv2.DIST_L2, 5)) / (3. * mm), 0, 1)[..., None] * np.clip(((np.arange(n) + .5) / n - .60) / .03, 0, 1)[:, None, None].astype(np.float32); base = base * (1 - band) + g_(lf, 7. * mm) * band; k = k * (1 - band[..., 0]); ff = ff * (1 - .75 * band)
    lum = ft.mean(-1, keepdims=True); ft = lum + (ft - lum) * .7; much = GAIN + (.95 - GAIN) * np.clip(brows, 0, 1)[..., None]; much = much + (np.where(ft < 0, 1.15, GAIN) - much) * line_; d = ff * (1 + (more * GAIN - 1) * (1 - brows[..., None])) * (1 - k[..., None]) + ft * much * k[..., None]; o = np.exp(base + np.clip(d, -1.5, .5)); cv2.imwrite(f, np.clip(o, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86]); json.dump(dict(made=sha(f), gain=GAIN), open(note, "w"))
    print(f"{who}: what is fine on {float((k > .5).sum()) / mm ** 2 / 100:.0f} cm2 of the face from the photograph of the talk; its strength there / the portraits' {more:.2f}; moles left as they are: {int(cv2.connectedComponents((mine | his).astype(np.uint8))[0]) - 1}; {os.path.getsize(f) // 1024} KB")
    if os.environ.get("SHOW"): cv2.imwrite(os.environ["SHOW"], np.hstack([face, take * k[..., None] + (1 - k[..., None]) * np.array([200, 60, 60]), np.clip(o, 0, 255)]).astype(np.uint8), [1, 90])
main()
