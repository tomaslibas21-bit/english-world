"""A head's skin out of pictures of it: every spot of the head's sheet looks up where the pictures show it, the pictures' light is taken out, and the views are laid over each other.
   python3 skin.py JOB.json
JOB: {"head": "head.npz",        as for shape.py (V, F, mir)
      "places": "move-places.npz", "cameras": "move-cameras.json",        what shape.py's last round wrote: the head must be the one it saw
      "views": [{"name": "front", "target": "front.png", "trust": 1}, ...],
      "sheet": {"eye": y, "hc": [x, y, z], "A": 1.95, "LOW": .17, "HIGH": .098, "W": 2048, "H": 1536},      the sheet: laid round the upright line through hc (A radians to each side, LOW below and HIGH above the pupils)
      "lids": {"left": [[x, y], ...], "right": [...]},                    the opening of each eye in the head's room (m): nothing of the eyeball is taken
      "colour": [r, g, b],       what the skin shall look like on average in even white light (0 to 255, as in a picture)
      "film": "film.json",       [[skin colour (linear r, g, b)], [what the picture shows of it (0 to 255)]], ...: how the game's light and film bring colours out, so that they can be worked back
      "crisp": 1.1,              how much stronger the fine things are drawn than the pictures have them (the sheet's own softness takes some away)
      "keep": .5,                how much of the pictures' own large patches of colour stays
      "dark": [-.6, .62],        dark hair on the skin: what is darker than the first number (log, against the skin) keeps this share of what goes beyond (the head has hairs of its own there)
      "flat": .26,               from which angle on a picture counts (the cosine: below it everything is drawn out long)
      "beard": 0,                (1: stubble a little stronger)
      "holes": true,             the holes of the nose are taken off the skin (the head has its own, and one sees them)
      "tune": {"sheet": "sheet.npz", "ours": {"front": "ours-front.jpg", ...}, "share": .7},      (a second go) our head drawn with the first sheet, without hair, from the same cameras: where it still differs from the
                                 pictures in its large patches of colour, the sheet is corrected (what the head's own hollows and the film do to it falls out)
      "soften": {...},           what is meant to be kinder than in the pictures (0 to 1 each): "under" shade below and beside the eyes, "patches" uneven red and yellow, "spots" freckles and moles, "mouth" the tint round the
                                 mouth, "low" the lower lip lighter (log), "lips" both less red, "brow" [[x, y, half its width], ...] and "thin": its rims are taken off, "front": lighter where it begins beside the nose, "blush": {"cheeks", "nose", "ears": redder there, "beard": cooler where it is shaved}
      "again": true,             (instead of "tune") takes the last correction again, out-more.npz: for a change of the finish only
      "out": "sheet.npz"}        rgb: square root of the skin's linear colour; w: how much of it was seen"""
import json, os, sys, numpy as np, cv2
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from lib import *
G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s, borderType=cv2.BORDER_REPLICATE)
def soft(a, m, s): m = m.astype(np.float32); w = G(m, s); w = w[..., None] if a.ndim == 3 and w.ndim == 2 else w; return G(a * (m[..., None] if a.ndim == 3 else m), s) / np.maximum(w, 1e-5)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def raster(q, T, W, H, z):
    """Which triangle covers each pixel, the one with the greatest z: its number (-1: none) and the shares of its corners."""
    I, B, Z = np.full((H, W), -1, np.int32), np.zeros((H, W, 3), np.float32), np.full((H, W), -1e9, np.float32); q = q.astype(float)
    for k, (a, b, c) in enumerate(T):
        A, C, D = q[a], q[b], q[c]; x0, x1 = int(max(0, np.ceil(min(A[0], C[0], D[0]) - .5))), int(min(W - 1, np.floor(max(A[0], C[0], D[0]) - .5))); y0, y1 = int(max(0, np.ceil(min(A[1], C[1], D[1]) - .5))), int(min(H - 1, np.floor(max(A[1], C[1], D[1]) - .5)))
        if x1 < x0 or y1 < y0: continue
        d = (C[1] - D[1]) * (A[0] - D[0]) + (D[0] - C[0]) * (A[1] - D[1])
        if abs(d) < 1e-12: continue
        x, y = np.arange(x0, x1 + 1) + .5, (np.arange(y0, y1 + 1) + .5)[:, None]; u = ((C[1] - D[1]) * (x - D[0]) + (D[0] - C[0]) * (y - D[1])) / d; v = ((D[1] - A[1]) * (x - D[0]) + (A[0] - D[0]) * (y - D[1])) / d; w = 1 - u - v; zz = u * z[a] + v * z[b] + w * z[c]; s = (slice(y0, y1 + 1), slice(x0, x1 + 1)); m = (u >= -1e-6) & (v >= -1e-6) & (w >= -1e-6) & (zz > Z[s])
        if m.any(): Z[s][m] = zz[m]; I[s][m] = k; B[s][m] = np.stack([u, v, w], -1)[m]
    return I, B, Z
def on(I, B, T, X): r = np.zeros(I.shape + (X.shape[1],), np.float32); m = I >= 0; r[m] = (X[T[I[m]]] * B[m][..., None]).sum(1); return r
def bend(P, X, t, cam, W, H, n=None):
    """How far the picture has to be bent (pixels) at each place P of the head so that its points lie on the head's."""
    p = project(cam, X); d = t - p; far = np.linalg.norm(d, axis=1); ok = far < 4 * np.median(far) + 1e-9; ok |= (n < 0) | np.isin(n, LIPS) if n is not None else False; p, d = p[ok], d[ok];  # (the finder's stray points are left out; what was tied by hand, and the lips, always count)
    _, one = np.unique(np.round(p / 3), axis=0, return_index=True); p, d = p[one], d[one]; n = len(p); s = 100.; q = p / s; M = np.zeros((n + 3, n + 3)); M[:n, :n] = -np.linalg.norm(q[:, None] - q[None], axis=2) + np.eye(n) * .05; M[:n, n] = M[n, :n] = 1; M[:n, n + 1:] = q; M[n + 1:, :n] = q.T; k = np.linalg.solve(M, np.r_[d, np.zeros((3, 2))])
    gx, gy = np.meshgrid(np.arange(0, W + 16, 8.), np.arange(0, H + 16, 8.)); g = np.stack([gx, gy], -1).reshape(-1, 2) / s; f = np.concatenate([-np.linalg.norm(g[i:i + 4000, None] - q[None], axis=2) @ k[:n] + k[n] + g[i:i + 4000] @ k[n + 1:] for i in range(0, len(g), 4000)]).reshape(gx.shape + (2,)); f = np.clip(f, -30, 30).astype(np.float32); pr = project(cam, P); m = (pr / 8).astype(np.float32); return pr + np.stack([cv2.remap(f[..., i], m[..., 0], m[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for i in (0, 1)], -1)
def harmonics(N): x, y, z = N[..., 0], N[..., 1], N[..., 2]; return np.stack([np.ones_like(x), x, y, z, x * y, y * z, x * z, x * x - y * y, 3 * z * z - 1], -1)
def pull(a, w):
    """Fills what nobody saw from what lies round it, ever wider."""
    if min(a.shape[:2]) <= 2: return np.where(w[..., None] > 0, a / np.maximum(w, 1e-6)[..., None], a.sum((0, 1)) / max(w.sum(), 1e-6))
    h, v = a.shape[:2]; s = (max(1, v // 2), max(1, h // 2)); b = pull(cv2.resize(a, s, interpolation=cv2.INTER_AREA).reshape(s[1], s[0], -1), cv2.resize(w, s, interpolation=cv2.INTER_AREA)); u = cv2.resize(b.astype(np.float32), (v, h), interpolation=cv2.INTER_LINEAR).reshape(h, v, -1); c = np.clip(w, 0, 1)[..., None]; return a / np.maximum(w, 1e-6)[..., None] * c + u * (1 - c)
def linear(a): a = a / 255.; return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def shown(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055) * 255
def make(job):
    H_ = np.load(job["head"]); V, T, S = H_["V"].astype(float), triangles(H_["F"]), job["sheet"]; W, H, A, LOW, HIGH, hc, EY = S.get("W", 2048), S.get("H", 1536), S["A"], S["LOW"], S["HIGH"], np.array(S["hc"], float), S["eye"]; mm = W / (2 * A * 82)  # (pixels a mm of the sheet, about)
    N = np.zeros_like(V); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); [np.add.at(N, T[:, j], f) for j in range(3)]; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-15
    a = np.arctan2(V[:, 0] - hc[0], V[:, 2] - hc[2]); y = V[:, 1] - EY; use = (y > -LOW - .02) & (y < HIGH + .03) & (np.abs(a) < A + .3) & (np.abs(V[:, 0]) < .13); q = np.stack([(.5 + a / (2 * A)) * W, (1 - (y + LOW) / (LOW + HIGH)) * H], 1); t = T[use[T].all(1)]; I, B, _ = raster(q, t, W, H, np.linalg.norm((V - hc)[:, [0, 2]], axis=1)); P, Nn, seen_ = on(I, B, t, V), on(I, B, t, N), I >= 0; Nn /= np.linalg.norm(Nn, axis=2)[..., None] + 1e-9
    cams, pl = {c["name"]: c for c in json.load(open(job["cameras"]))}, np.load(job["places"]); F = json.load(open(job["film"])); fc, fs = np.array([x[0] for x in F]), np.array([x[1] for x in F]); want = linear(np.array(job["colour"], float)); base = np.array([np.interp(job["colour"][i], fs[:, i], fc[:, i]) for i in range(3)]); BR, TI = job.get("steeper", [1.5, 1.25]); L_, W1, W2 = [], [], []; col = None
    eyes = np.zeros((H, W), bool)
    for sd, pts in job.get("lids", {}).items():
        p = np.array(pts, float); aa = np.arctan2(p[:, 0] - hc[0], p[:, 2] - hc[2]); cv2.fillPoly(z := np.zeros((H, W), np.uint8), [np.int32(np.stack([(.5 + aa / (2 * A)) * W, (1 - (p[:, 1] - EY + LOW) / (LOW + HIGH)) * H], 1) * 16)], 1, cv2.LINE_8, 4); eyes |= z > 0
    dbg = {}; my = None
    from_lid = cv2.distanceTransform((~eyes).astype(np.uint8), cv2.DIST_L2, 5) / mm
    near_eyes = np.zeros((H, W), np.float32)
    at_eye = np.zeros((H, W), np.float32)
    for pts in job.get("lids", {}).values(): m = np.array(pts).mean(0); at_eye = np.maximum(at_eye, step(.026, .022, np.linalg.norm((P - m) * [1, 1.4, .3], axis=2)))  # (a lid's fold hangs a little over the lid: what lies under it takes what the picture shows there)
    if job.get("lids"):  # (from the side her own lashes stand before the root of the nose, and the lips are one picture's alone: what is not seen from in front there comes from the three-quarter view at most, and only beside the nose)
        x_, y_ = np.abs(P[..., 0]) * 1000, (P[..., 1] - EY) * 1000; eye_ = step(54, 46, x_) * step(-15, -11, y_) * step(13, 9, y_); m_ = pl["front_X"][np.isin(pl["front_n"], [13, 14])].mean(0) if "front_n" in pl else None; lips_ = step(47, 39, x_) * step(16, 11, np.abs(P[..., 1] - m_[1]) * 1000) if m_ is not None else 0; b_ = pl["front_X"][pl["front_n"] == 2]; nose_ = step(20, 15, x_) * step(-4, -1, (P[..., 1] - b_[0][1]) * 1000) * step(14, 10, (P[..., 1] - b_[0][1]) * 1000) if len(b_) else 0; both = np.maximum(lips_, nose_); near_eyes = {"side": np.maximum(eye_, both).astype(np.float32), "other": np.maximum(eye_ * step(7, 11, x_), both).astype(np.float32)}
    for v in job["views"]:
        c = cams[v["name"]]; im = cv2.imread(v["target"])[:, :, 2::-1]; h, w = im.shape[:2]; cam = look(c["cam"], c["look"], c["fov"], w, h, c["up"]); p = project(cam, V); z = (V - cam["eye"]) @ cam["rot"][2]; J, _, Z = raster(p, T[(z[T] < -.1).all(1)], w, h, z); uv = bend(P, pl[v["name"] + "_X"], pl[v["name"] + "_t"], cam, w, h, pl[v["name"] + "_n"]).astype(np.float32); pr = project(cam, P).astype(np.float32); zt = (P - cam["eye"]) @ cam["rot"][2]; zb = cv2.remap(Z, pr[..., 0] - .5, pr[..., 1] - .5, cv2.INTER_NEAREST, borderValue=-1e9); D = cam["eye"] - P; D /= np.linalg.norm(D, axis=2)[..., None]; cs = (Nn * D).sum(2); deep = .0016 + .0040 * at_eye; vis = seen_ & (zt > zb - deep) & (cs > job.get("flat", .26) - .6 * at_eye) & (uv[..., 0] > 6) & (uv[..., 0] < w - 6) & (uv[..., 1] > 6) & (uv[..., 1] < h - 6)
        lin = linear(cv2.remap(im.astype(np.float32), uv[..., 0], uv[..., 1], cv2.INTER_CUBIC).clip(0, 255)); lum = lin @ [.3, .55, .15]
        g = im.astype(np.float32); bg = np.median(np.r_[g[:8].reshape(-1, 3), g[:, :8].reshape(-1, 3), g[:, -8:].reshape(-1, 3)][np.ptp(np.r_[g[:8].reshape(-1, 3), g[:, :8].reshape(-1, 3), g[:, -8:].reshape(-1, 3)], 1) < 12], 0); flat = ((np.abs(G(g, 1.) - bg).max(2) < 26) & (np.ptp(G(g, 1.), 2) < 16)).astype(np.uint8); nl, lab, st, _ = cv2.connectedComponentsWithStats(flat); gnd = np.isin(lab, [i for i in range(1, nl) if st[i, 4] > 3000]).astype(np.uint8); gnd = cv2.dilate(gnd, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(1.6 * cam["f"] / 1500) | 1,) * 2)); gnd = cv2.remap(gnd, uv[..., 0], uv[..., 1], cv2.INTER_NEAREST) > 0
        ii = np.where(pl[v["name"] + "_n"] == 13)[0]; my = pl[v["name"] + "_X"][ii[0]] if len(ii) else my; cn = [(pl["front_X"][np.where(pl["front_n"] == i)[0][0]], s_) for i, s_ in ((61, -1), (291, 1)) if (pl["front_n"] == i).any()] if "front_n" in pl else None  # (the shade beside the corners of the mouth: the head has its own)
        # hair: far darker than skin over more than a mm
        md = np.median(lum[vis & (cs > .7)]); wide = soft(lum.astype(np.float32), vis, 1.1 * mm); hair = (wide < .36 * md) & free_of(P, EY, V, pl, v["name"]); bad = gnd | (cv2.dilate((hair & vis).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(5 * mm) | 1,) * 2)) > 0); ok = vis & ~bad & ~eyes
        # the light: what a soft light from everywhere does to a shape of one colour (nine numbers), fitted to the skin, dark things left out step by step
        Nc = np.stack([(Nn * cam["rot"][k]).sum(2) for k in range(3)], -1); idx = np.where((ok & (cs > .25)).ravel())[0]; idx = idx[:: max(1, len(idx) // 60000)]; X = harmonics(Nc.reshape(-1, 3)[idx]); Y = np.log(np.maximum(wide.ravel()[idx], 1e-4)); wt = np.ones(len(idx))
        for _ in range(8): k = np.linalg.solve((X * wt[:, None]).T @ X + np.eye(9) * len(idx) * 2e-3, (X * wt[:, None]).T @ Y); r = Y - X @ k; wt = np.where(r < 0, np.exp(-(r / .12) ** 2), np.exp(-(r / .25) ** 2))
        Sh = np.exp(harmonics(Nc) @ k); Sh0 = float(np.exp(harmonics(np.array([0, 0, 1.])) @ k)); Al = lin / np.clip(Sh, .15 * Sh0, 3 * Sh0)[..., None]; mid = ok & (cs > .6); Al = np.log(np.maximum(Al * (want / np.median(Al[mid], 0)) / want, 1e-4))
        # (brightness and tint by themselves: the game's film flattens both, so they are steepened as much; no channel runs out to nothing in dark places)
        lr = Al @ [.3, .55, .15]
        # broad shade in the corners of the eyes, round the nostrils and between the lips is no colour: the head casts its own there. Lashes, hairs and lines (narrower than a mm) stay as they are
        fl = np.full((H, W), -9., np.float32); fl = np.where(at_eye > 0, np.maximum(fl, -.42 - .75 * step(1.9, .8, from_lid) - 8 * (1 - at_eye) - 8 * step(9, 11, (P[..., 1] - EY) * 1000)), fl)
        if my is not None:
            f3 = lambda c, r, v_: v_ - 8 * (1 - np.exp(-(np.maximum(0, np.abs((P[..., 0] - c[0]) / r[0]) - .7) * 3) ** 2 - (np.maximum(0, np.abs((P[..., 1] - c[1]) / r[1]) - .7) * 3) ** 2)); fl = np.maximum(fl, f3(my, (.034, .009), -.40)); b3 = pl[v["name"] + "_X"][pl[v["name"] + "_n"] == 2]
            if len(b3): fl = np.maximum(fl, f3(b3[0] + [0, .004, 0], (.024, .010), -.75))
        lo_ = soft(lr.astype(np.float32), seen_ & ~eyes, .75 * mm); lr = np.where(lo_ < fl + .25, lr - lo_ + fl + .25 * np.exp(np.minimum(0, lo_ - fl - .25) / .25), lr)
        t_, k_ = job.get("dark", [-.6, .62]); lr = np.where(lr < t_, t_ + (lr - t_) * k_, lr); low = -1.85; lr = np.where(lr < low + .3, low + .3 * np.exp(np.minimum(0, lr - low - .3) / .3), lr)  # (nothing blacker than hair)
        la = (np.log(base) + (BR * np.where(lr < -.7, -.7 + (lr + .7) * 1.25, np.where(lr > .08, .08 + (lr - .08) * .55, lr)))[..., None] + (TI * (1 - .75 * step(-.45, -1.1, lr)))[..., None] * np.clip(Al - lr[..., None], -.5, .5)).astype(np.float32); la = hold(np.maximum(la, np.log(2.5e-3))); al = np.exp(la); print(f"{v['name']}: sees {ok.mean() * 100:.0f} % of the sheet; light: side {np.exp(harmonics(np.array([-.8, 0, .6])) @ k) / Sh0:.2f} {np.exp(harmonics(np.array([.8, 0, .6])) @ k) / Sh0:.2f}, below {np.exp(harmonics(np.array([0, -.8, .6])) @ k) / Sh0:.2f} of the front")
        dbg[v["name"] + "_"] = (cam, uv, pr, ok & (cs > .3), (lin / np.median(lin[mid], 0)).astype(np.float32), hair)
        edge = cv2.distanceTransform(ok.astype(np.uint8), cv2.DIST_L2, 5) / mm; e = step(0, 4, edge) * ok * v.get("trust", 1.) * (1 if v["name"].startswith("front") or isinstance(near_eyes, np.ndarray) else 1 - near_eyes.get(v["name"], near_eyes["other"])); L_.append(np.where(ok[..., None], la, 0)); W1.append((e * np.clip(cs, 0, 1) ** 4).astype(np.float32)); W2.append((e * np.clip(cs, 0, 1) ** 12).astype(np.float32)); dbg[v["name"]] = np.where(ok[..., None], np.sqrt(al), 0)
    # two bands: the large patches of colour go over softly, the fine things from one picture to the next within a few mm
    def lay(L_, W1, W2, crisp=job.get("crisp", 1.1)):
        lo = [soft(l, w > 0, 2.2 * mm) for l, w in zip(L_, W1)]; s1, s2 = sum(W1) + 1e-9, sum(W2) + 1e-9; return sum(l * w[..., None] for l, w in zip(lo, W1)) / s1[..., None] + crisp * sum((l - o) * w[..., None] for l, o, w in zip(L_, lo, W2)) / s2[..., None], np.minimum(1, s1 / .02)
    R, w = lay(L_, W1, W2)
    # what no picture shows is taken from the other side, without its marks (a mole is there once)
    M, wm = R[:, ::-1].copy(), (w * (w > .5))[:, ::-1]; M = no_marks(M, wm, mm); need = np.clip(1 - sum(W1) / .22, 0, 1); front = sum(W1); w3 = (wm * need * .3).astype(np.float32);  # (what one picture sees at a very flat angle only, the other side shows better)
    R, w = lay([R, M], [np.minimum(front, .2) * (w > 0) + 0, w3], [np.minimum(front, .2) * (w > 0), w3 * 1.], 1.)
    R = pull((R * w[..., None]).astype(np.float32), w.astype(np.float32)).astype(np.float32); big = G(R, 9 * mm); mean = np.median(R[(w > .5) & seen_], 0); R = R - (big - mean) * (1 - job.get("keep", .5)); more = np.zeros((H, W, 3), np.float32)
    kept = job["out"].replace(".npz", "-more.npz")
    if "tune" in job: old = np.load(job["tune"]["sheet"]); more = tune(job, S, (H, W), P, seen_, cams, pl, want, L_, W1, mm, [BR, TI], dbg) + (old["more"].astype(np.float32) if "more" in old else 0); np.savez_compressed(kept, more=more.astype(np.float16))
    elif job.get("again") and os.path.exists(kept): more = np.load(kept)["more"].astype(np.float32)  # (the same head and pictures: the last correction still holds)
    R = finish(hold(R + more), job, P, seen_, EY, from_lid, pl, mm); out = np.sqrt(np.clip(np.exp(R), 0, 1)); np.savez_compressed(job["out"], rgb=out.astype(np.float16), w=w.astype(np.float16), more=more.astype(np.float16)); return out, w, dbg
def finish(R, job, P, seen, EY, from_lid, pl, mm):
    """What the head has itself is taken off its skin: lashes round the lids, the shade at the corners of eyes and mouth, the line between the lips, the holes of the nose."""
    lum = np.array([.3, .55, .15], np.float32); l = (R @ lum).astype(np.float32); x, y = P[..., 0] * 1000, (P[..., 1] - EY) * 1000; disc = lambda d: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(round(d * mm)) | 1,) * 2); bump = lambda c, r: np.exp(-(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2) ** 2) * seen; add = np.zeros_like(l)
    mouth = np.zeros(l.shape, np.uint8); S = job["sheet"]; ends = []
    if "front_n" in pl:
        ring = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]; q = [pl["front_X"][np.where(pl["front_n"] == i)[0][0]] for i in ring if (pl["front_n"] == i).any()]
        if len(q) > 12: q = np.array(q); aa = np.arctan2(q[:, 0] - S["hc"][0], q[:, 2] - S["hc"][2]); cv2.fillPoly(mouth, [np.int32(np.stack([(.5 + aa / (2 * S["A"])) * l.shape[1], (1 - (q[:, 1] - S["eye"] + S["LOW"]) / (S["LOW"] + S["HIGH"])) * l.shape[0]], 1) * 16)], 1, cv2.LINE_8, 4); ends = [q[np.argmin(q[:, 0])], q[np.argmax(q[:, 0])]]
    for e in ends: mouth[(np.hypot(x - e[0] * 1000, (y - (e[1] - EY) * 1000) * 1.3) < 3.2) & (mouth > 0)] = 0  # (at the corners there is skin)
    c0 = R - l[..., None]
    def fill(z, good, r=(1.0, 2.5, 6.)):  # takes brightness and tint from what lies on both sides
        nonlocal l, c0; z = z.astype(np.float32); good = good.astype(np.float32); left = np.ones_like(l); a, b = np.zeros_like(l), np.zeros_like(R)
        for t in r: g = G(good, t * mm); k = left * np.clip(g / .1, 0, 1); a += G(l * good, t * mm) / np.maximum(g, 1e-4) * k; b += G((c0 * good[..., None]).astype(np.float32), t * mm) / np.maximum(g, 1e-4)[..., None] * k[..., None]; left = left - k
        n = np.maximum(1 - left, 1e-3); l = l * (1 - z) + a / n * z; c0 = c0 * (1 - z[..., None]) + b / n[..., None] * z[..., None]
    def lift(z, d, least=None, wide=7.):  # thin dark things (narrower than d mm) go; broad ones are no darker than `least` (log) below the skin round about
        nonlocal l; q = G(cv2.morphologyEx(l, cv2.MORPH_CLOSE, disc(d)), .25 * mm); up = np.maximum(0, q - l)
        if least is not None: lo = G(l + up, .8 * mm); far = soft(l + up, (z < .15) & seen, wide * mm); up = up + np.maximum(0, far + least - lo)
        k = (up * z).astype(np.float32); add[:] = add + k; l = l + k
    if job.get("lids"):
        for pts in job["lids"].values():
            p = np.array(pts); q = np.stack([p[:, 0] * 1000, (p[:, 1] - EY) * 1000], 1); o = q[np.argmax(np.abs(q[:, 0]))]; i = q[np.argmin(np.abs(q[:, 0]))]; s_ = np.sign(o[0]); here = np.abs(x - q[:, 0].mean()) < 34
            ring = step(4.6, 2.6, from_lid) * here; tail = bump([o[0] + 4. * s_, o[1] - .5], (7.5, 5.)) ; lift(np.maximum(ring, tail * .9), 1.5, -.34, 6.); lift(np.exp(-(((x - o[0] - 8. * s_) / 9.) ** 2 + ((y - o[1] + .5) / 7.) ** 2)) * step(1., 3., from_lid) * .8, 1.2, -.22, 9.); lift(bump([i[0] - 2.5 * s_, i[1] + 3.], (6., 7.)) * step(.5, 2., from_lid), 1.0, -.30, 9.)
    if "front_n" in pl:
        at = lambda n: (pl["front_X"][np.where(pl["front_n"] == n)[0][0]] - [0, EY, 0]) * 1000 if (pl["front_n"] == n).any() else None; a, b, m = at(61), at(291), at(13)
        if a is not None and b is not None and m is not None:
            for c in (a, b): lift(bump(c, (6., 5.)), 2.6, -.20, 7.)
            t = np.clip((x - a[0]) / (b[0] - a[0]), 0, 1); line = a[1] + (b[1] - a[1]) * t + (m[1] - (a[1] + b[1]) / 2) * 4 * t * (1 - t); z = np.exp(-((y - line) / 1.5) ** 4) * step(1.5, 4.5, np.minimum(x - a[0], b[0] - x)) * seen; fill(z, (z < .12) & (mouth > 0)); l = l - (.16 * z * step(-.4, .6, y - line)).astype(np.float32)
        n, o = at(64), at(294)
        if n is not None and o is not None and job.get("holes", True):  # (the holes lie level with the wings' lower points)
            for t in (.27, .73): lift(bump([n[0] + (o[0] - n[0]) * t, (n[1] + o[1]) / 2 - .3], (8.5, 4.6)), 6.5, -.24, 7.)
    sf = job.get("soften") or {}; quarter = lambda q: cv2.resize(q.astype(np.float32), None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); full = lambda q: cv2.resize(q, l.shape[::-1], interpolation=cv2.INTER_LINEAR); blur = lambda q, r: full(G(quarter(q), r * mm / 4)); lips_ = G(mouth.astype(np.float32), .6 * mm)
    if sf.get("under") and job.get("lids"):
        for pts in job["lids"].values():
            p = np.array(pts); cx = np.abs(p[:, 0]).mean() * 1000; sg = np.sign(p[:, 0].mean()); u = sg * x - cx; z = np.maximum(np.exp(-((u / 20) ** 2 + ((y + 15) / 11) ** 2) ** 2), np.exp(-(((u - 19) / 9) ** 2 + ((y + 2) / 10) ** 2) ** 2)); z = np.maximum(z, .8 * np.exp(-(((u + 17) / 6) ** 2 + ((y + 4) / 9) ** 2) ** 2)) * step(1.2, 4., from_lid) * seen; lift((z * sf["under"]).astype(np.float32), .9, -.06, 13.)
    if sf.get("brow"):
        T = np.array(sf["brow"], float); ax = np.abs(x); mid = np.interp(ax, T[:, 0], T[:, 1]); half = np.interp(ax, T[:, 0], T[:, 2]); q = np.abs(y - mid) / np.maximum(half, .8); lift((sf.get("thin", 1.) * step(.62, .92, q) * step(2.6, 1.9, q) * (ax > T[0, 0] - 3) * (ax < T[-1, 0] + 4) * seen).astype(np.float32), 1.3, -.10, 7.)
        if sf.get("front"): lift((sf["front"] * step(19, 12, ax) * step(9, 6, np.abs(y - mid)) * step(4, 7, ax) * seen).astype(np.float32), 1.6)
    calm = (1 - lips_) * step(2., 6., from_lid) * seen; brow_zone = step(6, 9, y) * step(34, 29, y) * step(66, 62, np.abs(x)); open_ = calm * (1 - brow_zone)
    if sf.get("patches"): m1, m2 = blur(c0, 5.), blur(c0, 30.); c0 = c0 - ((m1 - m2) * sf["patches"] + (c0 - m1) * .45 * sf["patches"]) * calm[..., None]
    if sf.get("blush") and ("tune" in job or job.get("again")):  # (blood shows where skin is thin or the sun has been: cheeks, nose, ears redder; under a shaved beard it is cooler. Only in the last pass, or the correction by our own drawing would take it back)
        b_ = sf["blush"]; ax = np.abs(x); red = b_.get("cheeks", 0) * np.exp(-(((ax - 41) / 19) ** 2 + ((y + 33) / 16) ** 2) ** 1.5) + b_.get("nose", 0) * np.exp(-((x / 14) ** 2 + ((y + 44) / 13) ** 2) ** 1.5) + b_.get("ears", 0) * step(64, 70, ax) * step(-60, -50, y) * step(24, 14, y); red = (red * (1 - lips_) * step(1., 4., from_lid) * seen)[..., None]; cool = (b_.get("beard", 0) * np.maximum(step(-46, -56, y) * step(70, 60, ax), step(50, 60, ax) * step(66, 60, ax) * step(-8, -24, y)) * step(-128, -112, y) * (1 - lips_) * seen)[..., None]
        c0 = c0 + (blur(red[..., 0], 2.)[..., None] * np.float32([.105, -.040, -.030]) + blur(cool[..., 0], 2.)[..., None] * np.float32([-.075, .010, .070])).astype(np.float32); l = l - (.03 * blur(red[..., 0], 2.) + .05 * blur(cool[..., 0], 2.)).astype(np.float32)
    if sf.get("spots"): d = l - G(l, 1.6 * mm); l = l + (np.clip(-d - .05, 0, 1.2) * sf["spots"] * open_).astype(np.float32)
    if sf.get("mouth") and ends: z = np.exp(-((x / 34) ** 2 + ((y - (ends[0][1] - EY) * 1000) / 20) ** 2) ** 2) * (1 - lips_) * seen; c0 = c0 + (blur(c0, 30.) - c0) * (z * sf["mouth"])[..., None]
    if sf.get("lips") and ends: c0 = c0 + (blur(c0, 30.) - c0) * (lips_ * sf["lips"])[..., None]
    if sf.get("low") and ends: l = l + (sf["low"] * lips_ * step(.2, -2., y - (ends[0][1] - EY) * 1000)).astype(np.float32)
    c = c0; w = np.clip(add / .35, 0, 1)[..., None]; ok = ((add < .04) & seen & (from_lid > .2)).astype(np.float32); shape_ = l.shape
    small = lambda q: cv2.resize(q.astype(np.float32), None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); big = lambda q: cv2.resize(q, shape_[::-1], interpolation=cv2.INTER_LINEAR)
    def tint_of(good):
        tint = np.zeros_like(R); left = np.ones_like(l); cs, gs = small(c * good[..., None]), small(good)
        for r in (1.2, 3., 8., 20.): g, q = (G(good, r * mm), G((c * good[..., None]).astype(np.float32), r * mm)) if r < 2 else (big(G(gs, r * mm / 4)), big(G(cs, r * mm / 4))); k = left * np.clip(g / .12, 0, 1); tint += q / np.maximum(g, 1e-4)[..., None] * k[..., None]; left = left - k
        return tint / np.maximum(1 - left, 1e-3)[..., None]
    m = G(mouth.astype(np.float32), .5 * mm)[..., None]; c = c * (1 - w) + (tint_of(ok * (mouth < 1)) * (1 - m) + (tint_of(ok * (mouth > 0)) * m if mouth.any() else 0)) * w  # (what was dark takes the tint of the clean skin, or lip, next to it)
    wide = big(G(small(c), 20 * mm / 4)); near = np.exp(-(from_lid / 9) ** 2)[..., None] * (1 - m); c = c + (wide - c) * .48 * near  # (shade round the eyes is no colour)
    beard = job.get("beard", 0.) * np.maximum(step(-45, -54, y), step(52, 60, np.abs(x)) * step(-5, -20, y)) * seen; thin = np.clip((G(l, .28 * mm) - l) / .28, 0, 1)[..., None] * (1 - m); c = c * (1 - .60 * thin * np.maximum(beard, y > 14)[..., None]); l = l - np.clip(G(l, .40 * mm) - l, 0, .6) * .35 * beard  # (a hair is grey, and darker than the sheet's size lets it be)
    return (l[..., None] + c).astype(np.float32)
def tune(job, S, size, P, seen, cams, pl, want, L_, W1, mm, steep, dbg):
    """What the head drawn with the sheet still lacks of the pictures' colours, large patches only."""
    T = job["tune"]; add, sw = np.zeros(size + (3,), np.float32), np.zeros(size, np.float32); lum = np.array([.3, .55, .15])
    for v, w in zip(job["views"], W1):
        n = v["name"]; cam, uv, pr, ok, lin, hair = dbg[n + "_"]; o = cv2.imread(T["ours"][n])[:, :, 2::-1].astype(np.float32); k = o.shape[1] / cam["w"]; m = (pr * k).astype(np.float32); mine = linear(cv2.remap(cv2.GaussianBlur(o, (0, 0), .8), m[..., 0], m[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)); q = ok & (w > 0); a = np.log(np.maximum(lin * want, 2e-3)).astype(np.float32); b = np.log(np.maximum(mine, 2e-3)).astype(np.float32); d = np.clip(a - b, -.9, .9)
        print(f"  {n}: the picture shows {shown(np.exp(np.median(a[q], 0))).round(0)}, ours {shown(np.exp(np.median(b[q], 0))).round(0)}, apart by {np.abs(soft(d, q, 5 * mm)[q]).mean() * 100:.0f} %"); f = soft(d, q, T.get("size", 5.) * mm); l = f @ lum; f = (steep[0] * l)[..., None] + steep[1] * (f - l[..., None]); ww = np.minimum(w, G(q.astype(np.float32), 3 * mm)) * q; add += (f * ww[..., None]).astype(np.float32); sw += ww
    f = pull((add / np.maximum(sw, 1e-6)[..., None] * np.minimum(1, sw / .05)[..., None]).astype(np.float32), np.minimum(1, sw / .05).astype(np.float32)); return G(f.astype(np.float32), 1.5 * mm) * T.get("share", .7)
def hold(la, top=.88):
    """Nothing brighter than skin can be: the whole colour goes down together, so that its hue stays."""
    m = la.max(-1); t = np.log(top); return (la - np.where(m > t - .2, np.maximum(0, m - (t - .2 + .2 * np.tanh((m - t + .2) / .2))), 0)[..., None]).astype(np.float32)
def a_of(P, hc): return np.arctan2(P[..., 0] - hc[0], P[..., 2] - hc[2])
def free_of(P, EY, V, pl, name):
    """Where hair may hang into the face: not at the brows, eyes, nose, mouth and beard."""
    x, y = np.abs(P[..., 0]) * 1000, (P[..., 1] - EY) * 1000; return ~((x < 62) & (y < 27 + .0 * x) & (y > -8)) & ~((x < 48) & (y <= -8)) & (y > -52)
def no_marks(M, w, mm):
    """Takes moles away: small spots much darker than the skin round them."""
    l = M.mean(2); b = soft(l, w > 0, 2.5 * mm); d = G(l, .45 * mm) - b; spot = ((d < -.28) & (w > 0)).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(spot, connectivity=8); k = np.zeros_like(spot)
    for i in range(1, n):
        if st[i, 4] > .5 * mm * mm and max(st[i, 2], st[i, 3]) < 5 * mm and st[i, 4] > .35 * st[i, 2] * st[i, 3]: k[lab == i] = 1
    k = cv2.dilate(k, np.ones((int(1.2 * mm) | 1,) * 2, np.uint8)); kk = G(k.astype(np.float32), .4 * mm)[..., None]; f = soft(M, (w > 0) & (k == 0), 1.6 * mm); return M * (1 - kk) + f * kk
if __name__ == "__main__": make(json.load(open(sys.argv[1])))
