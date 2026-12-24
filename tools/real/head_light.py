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
    # where both show bare skin
    lit = lambda a: unfilm(blur(a.astype(np.float32), .8)[:, :, ::-1] / 255., ev); small = lambda a: a; lo, lp = [np.log2(np.maximum(lit(a), 1e-5)) for a in (own, P)]; hsv = lambda a: cv2.cvtColor(a, cv2.COLOR_BGR2HSV)
    skin = (kind == 1).astype(np.uint8); dark = lambda a: blur(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32), 1.5); eyes = np.zeros((h, w), np.uint8)
    for e in ([33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382]): cv2.fillPoly(eyes, [A[e].astype(np.int32)], 1)
    eyes = cv2.dilate(eyes, np.ones((3, 3), np.uint8), iterations=2); near = lambda a, r: cv2.erode(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
    # hair, cloth, tiles: what is not skin's colour in the photograph, or much darker than skin outside the face's own marks
    c = P[:, :, ::-1].astype(np.float32); warm = (c[..., 0] - c[..., 2]) / (c.max(-1) + 1); sk = ((warm > .22) & (c[..., 0] > 62)).astype(np.uint8); inner = near((face > 0).astype(np.uint8), 14); sk = np.maximum(cv2.morphologyEx(sk, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)), inner); okp = near(sk, 4); oko = near(((dark(own) > 60) & (skin > 0) | (inner > 0) & (skin > 0)).astype(np.uint8), 4)
    ok = (okp & oko & (eyes == 0) & (skin > 0)).astype(np.float32); d = np.clip(lp - lo, -1.8, 1.8); R, b = soft(d, ok, 2.2); ear = (g[0, ..., 2] > 1.5) & (skin > 0); Re, be = soft(d, ok * ear, 9.); R = np.where(ear[..., None], Re, R); b = np.where(ear, be, b)
    # (a thin light line is an edge that lies elsewhere in the photograph, not light; dark spots may be moles. And light is never green or blue on one spot alone)
    wide, _ = soft(d, ok, 9.); R = np.minimum(R, wide + .16 + .5 * np.clip(blur(face, 6)[..., None] - .8, 0, 1)); m1, m2 = R.mean(-1, keepdims=True), wide.mean(-1, keepdims=True); R = m1 + np.clip((R - m1) - (wide - m2), -.22, .22) + (wide - m2); slant = np.clip((np.clip(g[1, ..., 3], 0, 1) - .15) / .25, 0, 1)[..., None]; R = np.minimum(R, wide + .06) * (1 - slant) + R * slant; print(who, "skin seen in both:", int(ok.sum()), "dots; light photograph / ours: median", np.round(2 ** np.median(d[ok > 0], 0), 2), "spread", np.round(d[ok > 0].std(0), 2))
    # clothes: where both show the same cloth (what lies elsewhere in the photograph, a strap, a collar's edge, a button, doesn't count)
    cl = (kind == 2).astype(np.uint8); la, lb = [cv2.cvtColor(blur(a.astype(np.float32) / 255, 2.), cv2.COLOR_BGR2LAB) for a in (own, P)]; seen = (at[..., 0] > 2) & (at[..., 1] > 2) & (at[..., 0] < pic.shape[1] - 3) & (at[..., 1] < pic.shape[0] - 3); far = np.array([1., 1.8, 1.8]); cn = near(cl, 3) > 0; q = la[cn].reshape(-1, 3); q = q[:: max(1, len(q) // 4000)]
    _, lab_, mid_ = cv2.kmeans(q.astype(np.float32), 4, None, (3, 30, .1), 3, cv2.KMEANS_PP_CENTERS); which = np.argmin([(((la - m_) * far) ** 2).sum(-1) for m_ in mid_], 0); same = [next(j_ for j_ in range(4) if np.linalg.norm(mid_[j_][1:] - mid_[i_][1:]) < 7) for i_ in range(4)]; which = np.array(same)[which]; okc = np.zeros((h, w), np.float32); by = []  # (one cloth, in its light and in its folds)
    for i_ in range(4):
        t = cn & seen & (which == i_)
        if t.sum() < 400: continue
        m_ = np.median(lb[t], 0); okc[t & ((((lb - m_) * np.array([.75, 1.8, 1.8])) ** 2).sum(-1) < 19 ** 2)] = 1; by.append(i_)
    okc = near(okc.astype(np.uint8), 2).astype(np.float32); Rc, bc = np.zeros((h, w, 3), np.float32), (kind == 2).astype(np.float32)
    for i_ in range(4): # (each cloth for itself: what the photograph doesn't show of it is lit like the rest of it)
        t = (kind == 2) & (which == i_); k_ = okc * (which == i_)
        if not t.any(): continue
        left = np.ones((h, w), np.float32); o = np.zeros((h, w, 3), np.float32)
        if k_.sum() > 300 and np.linalg.norm(np.median(lb[k_ > 0], 0)[1:] - np.median(la[t], 0)[1:]) < 16 and np.median(lb[k_ > 0], 0)[0] > .62 * np.median(la[t], 0)[0]:  # (else the photograph shows something else there)
            for s_ in (4.5, 9, 20, 45): v_, b_ = soft(d, k_, s_); q_ = np.clip(b_ * 3, 0, 1) * left; o += v_ * q_[..., None]; left = left - q_
            m_ = np.median(d[k_ > 0], 0)
        else: m_ = np.full(3, np.median(d[ok > 0])) if ok.any() else np.zeros(3)
        Rc[t] = np.clip(o + left[..., None] * m_, m_ - .8, m_ + .16)[t]  # (what lies in a fold of ours stays in its shade, though the photograph has a light collar there)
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
        res.append(o + left[..., None] * mean)
    L = np.concatenate(res, 0)
    f2 = os.path.join(out, who + "-light.webp")
    if again and os.path.exists(f2): o = cv2.imread(f2)[::-1, :, ::-1].astype(np.float32) / 255 * 4 - 2; L = L + o
    # at the sides of the head only a few dots were seen, and those from the edge: there it stays near to what is round it (else stripes and spots on jaw and temples)
    H = L[-ROWS[2]:]; mid = np.median(H.reshape(-1, 3), 0); base = blur(np.clip(H, mid - .4, mid + .4).astype(np.float32), 30); u = ((np.arange(N) + .5) / N - .5)[None]; low = np.clip((.50 - (np.arange(ROWS[2]) + .5) / ROWS[2]) / .06, 0, 1)[:, None]; far = np.where(u < 0, np.clip((-u - .18 + .05 * low) / (.09 - .03 * low), 0, 1), np.clip((u - .27) / .09, 0, 1))[..., None]; H[:] = H * (1 - far) + (base + np.clip(H - base, -.12, .10)) * far
    from PIL import Image
    Image.fromarray(np.clip((L[::-1] + 2) / 4 * 255 + .5, 0, 255).astype(np.uint8)).save(f2, quality=92, method=6); print(f2, os.path.getsize(f2) // 1024, "KB")
    show = np.clip((np.where(okc[..., None] > 0, Rc, R) + 1.5) / 3 * 255, 0, 255).astype(np.uint8)[:, :, ::-1] * (np.maximum(b, bc)[..., None] > .05); v = np.concatenate([own, P, np.where((ok + okc)[..., None] > 0, P, P // 4), show], 1); cv2.imwrite(moment + "-light.jpg", v, [1, 88]); cv2.imwrite(moment + "-warped.png", P)
if __name__ == "__main__": main()
