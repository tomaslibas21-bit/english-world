"""Where hair grows out of the skin: hairline, temples, parting. A cut-out edge of hair lying over bare skin looks like a wig. The head's own sheet (ID-face.webp) has the true hairline, with its fine short hairs
and the skin between them, so the hair's relief (hair_relief.py) begins only a few millimetres further in. Where somebody's hair falls otherwise than in the portraits (HAIR[ID]["lay"]) the photograph of the talk is
laid on the skin first. head_skin.py leaves the plain sheet and the place of each of its dots in photo/ID/skin.npz."""
import json, os, numpy as np, cv2
import hair_photo as P
from head_skin import filled, to_lin, to_srgb
from film import unfilm
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); W3 = np.array([.15, .55, .3], np.float32)
def disc(r): r = max(1, int(round(r))); return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)
def light(c, ev, hue=None):
    """A picture's colours -> the scene's light (None: a picture in flat light, not from the game's film)."""
    return to_lin(c).astype(np.float32) if ev is None else unfilm(np.clip(c, 0, 255)[..., ::-1] / 255., ev, dark=.0054)[..., ::-1].astype(np.float32)
def spread(p, val, shape):
    """Values at places `p` of a picture, as a picture: mean, and where there are any."""
    h, w = shape; o = np.zeros((h, w), np.float32); n = np.zeros((h, w), np.float32); x, y = np.round(p[:, 0]).astype(int), np.round(p[:, 1]).astype(int); k = (x >= 0) & (y >= 0) & (x < w) & (y < h); np.add.at(o, (y[k], x[k]), val[k]); np.add.at(n, (y[k], x[k]), 1); b = cv2.GaussianBlur(n, (0, 0), 1.3); return cv2.GaussianBlur(o, (0, 0), 1.3) / np.maximum(b, 1e-4), b > .12
def lay(who, out, dir_, talk, ev, wide=4.5, new_=False):
    """The photograph's hairline on the skin. `talk`: its cell (hair_relief.py): `pho` the picture, `al` how much is hair, `to` places (mm) -> dots, `R`, `s` dots a mm. Gives back what `off` needs."""
    S = np.load(f"{dir_}/{who}/skin.npz"); face, zone, X, N, on = S["face"].astype(np.float32), S["zone"].astype(np.float32), S["X"].astype(np.float32), S["N"].astype(np.float32), S["on"] > 0; n = len(face); mm = n / (2 * 1.95 * 95 / 1.35); ang = np.abs(np.arctan2(X[..., 0], X[..., 2] - float(S["zc"]))); y = X[..., 1]
    al, s = talk["al"], talk["s"]; h, w = al.shape; p = talk["to"](X.reshape(-1, 3)).reshape(n, n, 2).astype(np.float32); f = (N @ talk["R"][2]) * on; look = lambda im: cv2.remap(im, p[..., 0], p[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    hz = cv2.resize(zone[..., 1] / 255., (n, n), interpolation=cv2.INTER_CUBIC); l_ = cv2.GaussianBlur(to_lin(face) @ W3, (0, 0), 1.); hz = np.maximum(hz, (l_ < .42 * np.median(l_[on & (y > -20) & (y < 55) & (ang < .5)])) & ((y > 29) | (ang > .80)) & (y > -20) & on); grown = cv2.morphologyEx((hz > .35).astype(np.uint8), cv2.MORPH_OPEN, disc(1.2 * mm)); far = cv2.distanceTransform(1 - grown, cv2.DIST_L2, 5) / mm
    reg = np.clip(1 - np.maximum(0, far - 5) / 4., 0, 1) * ss(-14, -4, y) * ss(.22, .48, f) * (1 - ss(1.25, 1.4, ang) * ss(14, 6, y)); reg = cv2.GaussianBlur(reg.astype(np.float32), (0, 0), 1.) * on
    if not new_:
        bare = ((far > 2.5) & on).astype(np.float32); S0 = filled(to_lin(face).astype(np.float32), cv2.erode(bare, disc(1)), 8); dark = np.clip(1 - (to_lin(face) @ W3) / np.maximum(S0 @ W3, 1e-3) * 1.08, 0, 1) / .86; dark = np.clip(cv2.GaussianBlur(dark.astype(np.float32), (0, 0), .7 * mm), 0, 1); q = np.where(on & (f > .3) & (y > 32) & (y < 90)); t = light(talk["pho"], ev) @ W3; m, seen = spread(p[q], np.ones(len(q[0]), np.float32), (h, w)); near = cv2.dilate((al > .05).astype(np.uint8), disc(5 * s)) > 0; k = seen & ~near; brow_ = ss(20, 26, y) * ss(1.2, 1.05, ang) * on; reg = np.maximum(reg, brow_ * ss(.22, .48, f)); return dict(X=X, N=N, on=on, reg=reg, bare=1 - dark, wide=wide, skin=float(np.median(t[k if k.sum() > 200 else seen & (al < .05)])))
    # (and wherever hair of the photograph hangs over bare skin, further in than it grows: its edge with its fine hairs and its shade)
    over = cv2.dilate(((look(al) > .35) & on & (f > .12) & (ang < 1.5) & (y > -25)).astype(np.uint8), disc(5 * mm)).astype(np.float32); over = cv2.GaussianBlur(over, (0, 0), 1.2 * mm) * ss(.10, .30, f) * ss(-30, -18, y) * on; reg = np.maximum(reg, over * ss(1.5, 1.35, ang))
    # ---- the skin as it is without hair, there and in the photograph
    bare = ((far > 2.5) & on).astype(np.float32); S0 = filled(to_lin(face).astype(np.float32), cv2.erode(bare, disc(1)), 8)
    q = np.where(on & (f > .3) & ((y > 32) | (ang > .85) & (y > -15)) & (y < 90)); m, seen = spread(p[q], np.ones(len(q[0]), np.float32), (h, w)); t = light(talk["pho"], ev); lum = t @ W3; near = cv2.dilate((al > .05).astype(np.uint8), disc(5 * s)) > 0; sure = seen & ~near; med = np.median(lum[sure]) if sure.sum() > 200 else np.median(lum[seen & (al < .05)]); sure &= (lum > .5 * med) & (lum < 1.9 * med); print(f"  the hairline: {sure.sum()} dots of bare skin beside it, light {med:.3f}")
    k = max(1, int(1.2 * s)); lo = lambda a: cv2.resize(a, (w // k + 1, h // k + 1), interpolation=cv2.INTER_AREA); wB = lo(sure.astype(np.float32)); tB = lo(t * sure[..., None]) / np.maximum(wB, 1e-4)[..., None]; B = filled(tB, np.clip(wB, 0, 1), 7); B = cv2.GaussianBlur(B, (0, 0), 4.); B = cv2.resize(B, (w, h), interpolation=cv2.INTER_LINEAR); Mx = np.clip(t / np.maximum(B, 1e-4), 0, 1.25)
    # ---- on the sheet
    ha = look(al); new = S0 * look(Mx); o = to_lin(face) * (1 - reg[..., None]) + new * reg[..., None]
    z = np.stack([cv2.resize(zone[..., i] / 255., (n, n), interpolation=cv2.INTER_LINEAR) for i in range(3)], 2); hk = np.clip(ha * 1.4, 0, 1); z1 = np.stack([(1 - hk) * .8, hk, np.minimum(z[..., 2], .55) * (1 - hk) + .97 * hk], 2); z = z * (1 - reg[..., None]) + z1 * reg[..., None]
    cv2.imwrite(f"{out}/{who}-face.webp", np.clip(to_srgb(o), 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); cv2.imwrite(f"{out}/{who}-zone.webp", np.clip(cv2.resize(z.astype(np.float32), (256, 256), interpolation=cv2.INTER_AREA) * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82]); print("  on the skin:", [os.path.getsize(f"{out}/{who}-{n_}.webp") for n_ in ("face", "zone")], "bytes")
    return dict(X=X, N=N, on=on, reg=reg, bare=1 - ha, wide=wide, skin=float(med))
def off(c, G):
    """The relief of one view without its outermost millimetres where they lie on skin that shows the hairline itself."""
    X, N, reg = G["X"], G["N"], G["reg"]; al, s = c["al"], c["s"]; f = N @ c["R"][2]; q = np.where((reg > .3) & (f > .18) & (X[..., 1] < 88)); p = c["to"](X[q])
    if len(p) < 50: return al
    r, has = spread(p, (reg * ss(.38, .66, f))[q], al.shape); b, _ = spread(p, G["bare"][q], al.shape); r = np.where(has, r, 0); r = cv2.GaussianBlur(r.astype(np.float32), (0, 0), .8 * s); own = cv2.GaussianBlur(al, (0, 0), 1.3 * s); open_ = (r > .4) & ((own < .55) | (b > .62)); d = cv2.distanceTransform(1 - open_.astype(np.uint8), cv2.DIST_L2, 5) / s; keep = ss(.8, G["wide"], d)
    # (the short hairs that grow out of the skin at the forehead are in the photograph's own cut-out, thinner and thinner over half a centimetre. Taken away with the rest the hair began with a clean edge, like a cap; as strong as the hair itself they were black splinters.
    # Where it stands close the hair stays whole, and what is thinner keeps six tenths: that is under what the page draws as solid, so they and the shade between them lie softly on the skin)
    dense = ss(.62, .86, cv2.GaussianBlur(al, (0, 0), .7 * s)); return al * (1 - np.clip(r * 1.3, 0, 1) * (1 - np.maximum(np.maximum(keep, dense), .60)))
def filled_in(al, s, was):
    """Small gaps between the locks closed: not at the outline, and nowhere where `off` took hair away."""
    m = cv2.GaussianBlur(al, (0, 0), 1.3 * s); return np.maximum(al, ss(.55, .85, m) * np.clip(1 - 4 * np.maximum(0, was - al), 0, 1) * (al > .02))
def parting(c, high):
    """Where between two halves of hair a narrow strip of skin shows (above `high` mm), by the photograph's own colours: how much, for each dot, and round it where the relief stays as it is. Hair here has to be dark and grey, not brown."""
    al, s, pho = c["al"], c["s"], c["pho"].astype(np.float32); h, w = al.shape; none = np.zeros((h, w), np.float32); g = cv2.GaussianBlur(pho, (0, 0), .7); ps = ss(20, 44, g[..., 2] - g[..., 0]) * ss(58, 92, g[..., 2]); yy = c["yy"](np.arange(h))[:, None]; inside = cv2.erode(cv2.fillConvexPoly(np.zeros((h, w), np.uint8), cv2.convexHull(np.stack(np.where(al > .9)[::-1], 1).astype(np.int32)), 1), disc(6 * s)) > 0
    face = ((al < .3) & (ps > .5)).astype(np.uint8); face = cv2.morphologyEx(face, cv2.MORPH_OPEN, disc(7 * s)); n, lb, st, _ = cv2.connectedComponentsWithStats(face)
    if n < 2: return none, none
    away = cv2.distanceTransform(1 - (lb == 1 + int(np.argmax(st[1:, 4]))).astype(np.uint8), cv2.DIST_L2, 5) / s; cand = ((ps > .5) & inside & (yy > high) & (away > 1.)).astype(np.uint8); cand = cv2.morphologyEx(cand, cv2.MORPH_CLOSE, disc(1.4 * s)); n, lb, st, _ = cv2.connectedComponentsWithStats(cand * (away > 6.5).astype(np.uint8)); ok = [i for i in range(1, n) if st[i, 4] > 8 * s * s and st[i, 3] > 7 * s]
    if not ok: return none, none
    m = (lb == max(ok, key=lambda i: st[i, 4])).astype(np.uint8); m = cand * cv2.dilate(m, disc(3.5 * s));  # (the strip, not the hairline it runs into)
    part = np.clip(cv2.GaussianBlur(cv2.dilate(m, disc(1.2 * s)).astype(np.float32), (0, 0), .5 * s) * 1.3, 0, 1) * ss(3, 9, away); return part, cv2.GaussianBlur(cv2.dilate(m, disc(6 * s)).astype(np.float32), (0, 0), 1.5 * s) * ss(5, 11, away)
def even(a, s): n = int(3 * s); k = np.exp(-(np.arange(-n, n + 1) / s) ** 2 / 2); return np.convolve(np.r_[np.full(n, a[0]), a, np.full(n, a[-1])], k / k.sum(), "valid")
def tail(v, pure, m, q, v2, pure2, q2, keep_=42., ragged=1.):
    """A plait that the photograph of the talk cuts off at its lower edge goes on as in another view (`v2`, its hair alone `pure2`, its camera `q2`): its last `keep_` mm hung straight below, laid where its strands meet best, its end ragged as hair is. Gives back the longer picture, hair and mask."""
    z = pure2.shape[1] / v2.shape[1]; q2 = np.r_[q2[:3], q2[3:] * z]; s, s2 = q[3], q2[3]; h, w = pure.shape[:2]; k = s / s2; d1 = (pure.min(2) < 150).astype(np.uint8); d2 = cv2.morphologyEx((pure2.min(2) < 150).astype(np.uint8), cv2.MORPH_OPEN, disc(1.5 * s2))
    def run(d, j):
        x = np.where(cv2.blur(d[max(0, j - 2):j + 3].astype(np.float32).mean(0)[None], (5, 1))[0] > .5)[0]
        if len(x) < 4: return None
        g = np.split(x, np.where(np.diff(x) > 3)[0] + 1); b = max(g, key=len); return (b[0] + b[-1]) / 2, len(b)
    a = run(d1, h - 4); low = np.where(d2.any(1))[0]
    if a is None or not len(low): print("  no plait at the lower edge"); return v, pure, m
    j0 = int(low[-1] - keep_ * s2); rows = np.arange(max(0, j0 - int(60 * s2)), len(d2) - 2); R = [run(d2, j) for j in rows]; ok = np.array([e is not None for e in R]); c2 = np.interp(rows, rows[ok], [e[0] for e in R if e]); c2 = even(c2, 6 * s2); w2 = np.median([e[1] for e, j in zip(R, rows) if e and abs(j - j0) < 25 * s2]); kx = a[1] / w2; end = rows[ok][-1]
    long = int(26 * s); more = int((end - j0) * k); H2 = h + more; xs, ys = np.meshgrid(np.arange(w), np.arange(h - long, H2))
    # (c1: where the plait hangs in the photograph, going on straight)
    c1 = np.array([(run(d1, j) or a)[0] for j in range(h - long, h)]); sl = float(np.clip(np.polyfit(np.arange(long), c1, 1)[0], -.12, .12)); line = np.where(ys[:, 0] < h, np.interp(ys[:, 0], np.arange(h - long, h), even(c1, 6 * s)), a[0] + sl * (ys[:, 0] - h) * np.exp(-(ys[:, 0] - h) / (90 * s)))
    def patch(dy): j2 = j0 + (ys - (h - 4)) / s * s2 + dy; cc = np.interp(j2[:, 0], rows, c2)[:, None]; return cv2.remap(pure2, ((xs - line[:, None]) / kx + cc).astype(np.float32), j2.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(255, 255, 255))
    gray = lambda i: cv2.GaussianBlur(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.2 * s); box = slice(max(0, int(a[0] - a[1] * .42)), int(a[0] + a[1] * .42)); A = gray(pure[h - long:])[:, box]; A = A - A.mean(); best = max(np.arange(-9 * s2, 14 * s2, .7 * s2), key=lambda dy: (lambda B: float((A * (B - B.mean())).mean() / (A.std() * B.std() + 1)))(gray(patch(dy)[:long])[:, box])); T = patch(best); print(f"  the plait goes on {more / s:.0f} mm below the photograph, moved by {best / s2:.0f} mm")
    # its end: hairs of different length
    rnd = np.random.default_rng(3); l = cv2.GaussianBlur(rnd.uniform(0, 1, (1, w)).astype(np.float32), (0, 0), .35 * s)[0]; l = (l - l.min()) / np.ptp(l); last = max(np.where((T.min(2) < 150).any(1))[0]); e_ = last + 9 * (1 - ragged) * s - ragged * ((2 + 13 * l ** 1.6) * s + (np.abs(np.arange(w) - line[min(last, len(line) - 1)]) / (a[1] / 2)) ** 2 * 5 * s); f = np.clip((e_[None] - np.arange(len(T))[:, None]) / (1.6 * s), 0, 1)[..., None]; T = T * f + 255. * (1 - f)
    up = np.clip((np.arange(len(T)) - 4) / (long * .8), 0, 1)[:, None, None]; up = up * up * (3 - 2 * up); P2 = np.full((H2, w, 3), 255, np.float32); P2[:h] = pure; keep = P2[h - long:].copy(); keep[long:] = T[long:]; P2[h - long:] = keep * (1 - up) + T * up
    dark = lambda i, on: np.median(to_lin(i)[on] @ W3); on1 = cv2.erode(d1[h - int(45 * s):], disc(2 * s)) > 0; on2 = cv2.erode((T.min(2) < 150).astype(np.uint8), disc(2 * s)) > 0; g = float(np.clip(dark(v[h - int(45 * s):].astype(np.float32), on1) / max(dark(T, on2), 1e-4), .4, 1.6)); V2 = np.zeros((H2, w, 3), np.float32); V2[:h] = v; V2[h:] = v[-1:]; lit = np.clip(to_srgb(to_lin(P2[h - long:]) * g), 0, 255); inhair = cv2.GaussianBlur((P2[h - long:].min(2) < 170).astype(np.float32), (0, 0), 1.)[..., None] * up; inhair[long:] = 1; V2[h - long:] = V2[h - long:] * (1 - inhair) + lit * inhair
    M2 = np.zeros((H2, w), bool); M2[:h] = m; M2[h:] = P2[h:].min(2) < 150; return V2.clip(0, 255).astype(np.uint8), P2.clip(0, 255).astype(np.uint8), M2
def ending(v, pure, m, s, end, x0, y0, w0):
    """The same plait with an end of its own: `end` is the lower part of its hair picture (from x0, y0 on, w0 dots wide), made longer below by the picture generator, so that one sees where the hair ends. Gives back the longer picture, hair and mask."""
    h, w = pure.shape[:2]; k = w0 / end.shape[1]; E = cv2.resize(end, (w0, int(round(end.shape[0] * k))), interpolation=cv2.INTER_AREA).astype(np.float32); g_ = lambda i: cv2.GaussianBlur(cv2.cvtColor(i.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.2); A = g_(pure[y0:h, x0:x0 + w0]); r = cv2.matchTemplate(cv2.copyMakeBorder(g_(E[:h - y0]), 8, 8, 8, 8, cv2.BORDER_REPLICATE), A, cv2.TM_CCOEFF_NORMED); _, best, _, (dx, dy) = cv2.minMaxLoc(r); dx, dy = 8 - dx, 8 - dy
    last = int(np.where((E.min(2) < 200).any(1))[0][-1]); H2 = y0 + dy + last + 14; T = np.full((H2, w, 3), 255, np.float32); M = np.float32([[1, 0, x0 + dx], [0, 1, y0 + dy]]); T = cv2.warpAffine(E, M, (w, H2), borderMode=cv2.BORDER_CONSTANT, borderValue=(255, 255, 255)); T[T.min(2) > 246] = 255; long = int(24 * s); print(f"  the plait's own end: {(H2 - 14 - h) / s:.0f} mm below the photograph, {best:.3f} like it above, moved by {dx}, {dy}")
    up = np.clip((np.arange(H2) - (h - long)) / (long * .75), 0, 1)[:, None, None]; up = up * up * (3 - 2 * up); P2 = np.full((H2, w, 3), 255, np.float32); P2[:h] = pure; keep = P2.copy(); keep[h:] = T[h:]; P2 = keep * (1 - up) + T * up
    dark = lambda i, on: np.median(to_lin(i)[on] @ W3); on1 = cv2.erode((pure[h - int(45 * s):].min(2) < 150).astype(np.uint8), disc(2 * s)) > 0; on2 = cv2.erode((P2[h - int(45 * s):h].min(2) < 150).astype(np.uint8), disc(2 * s)) > 0; g = float(np.clip(dark(v[h - int(45 * s):].astype(np.float32), on1) / max(dark(P2[h - int(45 * s):h], on2), 1e-4), .4, 1.6)); V2 = np.zeros((H2, w, 3), np.float32); V2[:h] = v; V2[h:] = v[-1:]; lit = np.clip(to_srgb(to_lin(P2) * g), 0, 255); inhair = cv2.GaussianBlur((P2.min(2) < 170).astype(np.float32), (0, 0), 1.)[..., None] * up; inhair[h:] = 1; V2 = V2 * (1 - inhair) + lit * inhair
    M2 = np.zeros((H2, w), bool); M2[:h] = m; M2[h:] = P2[h:].min(2) < 150; return V2.clip(0, 255).astype(np.uint8), P2.clip(0, 255).astype(np.uint8), M2
def ears_there(al, q, away, ears, dots):
    """Which ears one sees in a view: for each (their left, their right) the share that no hair covers (None: it looks away from there), and where its free places lie (mm across, up, towards who looks). `dots`: places -> dots of the picture."""
    o = []; R = P.rot(*q[:3]); h, w = al.shape
    for s, e in zip((1, -1), ears):
        d = np.round(dots(e)).astype(int); in_ = (d[:, 0] >= 0) & (d[:, 1] >= 0) & (d[:, 0] < w) & (d[:, 1] < h); a = np.zeros(len(e), np.float32); a[in_] = al[d[in_, 1], d[in_, 0]]; free = a < .4; o.append((None if (R @ [s, 0, -.2])[2] < -.35 else float(free.mean()), P.plane(q, e, away)[free]))
    return o
def behind_ears(Z, skin, gx, gy, there, near=4., far=13., deep=3.5):
    """Hair beside and behind an ear lies behind it, however thick it is elsewhere. `near`, `far`: how many mm round the ear, wholly and running out; `deep`: how many mm behind it (HAIR[ID]["tuck"] in heads.py: these three)."""
    from scipy.spatial import cKDTree
    for share, p in there:
        if share is None or share < .15 or len(p) < 30: continue
        d, i = cKDTree(p[:, :2]).query(np.c_[gx.ravel(), gy.ravel()], 6); w = (1 - ss(near, far, d[:, 0])).reshape(Z.shape); lim = (p[i, 2].min(1) - deep).reshape(Z.shape); Z = Z * (1 - w) + np.minimum(Z, lim) * w
    return np.maximum(Z, skin)
def by_shoulder(xyz, side, x0=42., y0=-88.):
    """How much a place (mm from between the eyes) belongs to the hair that goes behind a shoulder."""
    w = np.zeros(xyz.shape[:-1], np.float32)
    for sg in ((1, -1) if side == 0 else (side,)): w = np.maximum(w, ss(x0, x0 + 14, xyz[..., 0] * sg) * ss(y0, y0 - 16, xyz[..., 1]))
    return w
def behind_shoulder(Z, skin, xyz, side, x0=42., y0=-88.):
    """Hair that falls behind a shoulder (HAIR[ID]["behind"]: 1 their left, -1 their right, 0 both): there it lies behind the shoulder's upper edge, 26 mm, and the 14 the page draws it nearer (relief.ts). `xyz`: the grid's places, mm from between the eyes. In front of the shoulder its cut edge hung over the jacket like a wedge."""
    w = by_shoulder(xyz, side, x0, y0)
    ny, nx = Z.shape; top = np.full(nx, np.nan)
    for i in range(nx):
        j = np.where((w[:, i] > .3) & (skin[:, i] > -900))[0]
        if len(j): top[i] = np.median(skin[j[:2], i])
    ok = ~np.isnan(top)
    if not ok.any(): return Z
    top = np.interp(np.arange(nx), np.where(ok)[0], top[ok]); top = cv2.GaussianBlur(top.astype(np.float32)[None], (0, 0), 1.2)[0]; return Z * (1 - w) + (top[None] - 40.) * w
def round_ears(al, ears, s, pics):
    """The pictures of the hair have holes where the ears are, a little larger than ours: between an ear and the hair round it there would be the wall. There, and a little way behind the ear, the hair goes on (not in front of the ear, and not where no hair is near). `ears`: their points as this view has them; `s`: dots a mm; `pics`: what goes on with it."""
    h, w = al.shape; new = np.zeros((h, w), bool); gx, gy = np.meshgrid(np.arange(w), np.arange(h)); hair = (al > .5).astype(np.uint8); open_ = np.zeros((h, w), np.float32)
    for p in ears:
        hull = np.zeros((h, w), np.uint8); cv2.fillPoly(hull, [cv2.convexHull(p.astype(np.float32)).astype(np.int32)], 1); a = hull.sum()
        if a < 60 * s * s or (hair[hull > 0]).mean() > .9: continue
        if (hair[hull > 0]).mean() < .30:  # (an ear one sees whole stays whole: ours lies a few millimetres off the photograph's, and hair over its upper end cut it off in steps)
            open_ = np.maximum(open_, cv2.GaussianBlur(cv2.erode(hull, disc(max(1., .5 * s))).astype(np.float32), (0, 0), max(.6, .25 * s))); print(f"    an ear stays free of hair ({100 * (hair[hull > 0]).mean():.0f} of 100 lay under it)")
        c, far = p.mean(0), np.sign(p[:, 0].mean() - w / 2 if abs(p[:, 0].mean() - w / 2) > w * .1 else 1); d = 9 * s; pad = int(d) + 2; both = cv2.copyMakeBorder(np.maximum(hair, hull), pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0); both = cv2.morphologyEx(both, cv2.MORPH_CLOSE, disc(d))[pad:-pad, pad:-pad]; ring = (both > 0) & (cv2.dilate(hull, disc(8 * s)) > 0) & (hull == 0) & (hair == 0); ring &= ((gx - c[0]) * far > 0) | (gy < p[:, 1].min() + .12 * np.ptp(p[:, 1])); top_ = gy < p[:, 1].min() + .45 * np.ptp(p[:, 1]); new |= ring | ((np.where(top_, cv2.dilate(ring.astype(np.uint8), disc(1.4 * s)), cv2.dilate(ring.astype(np.uint8), disc(4.5 * s))) > 0) & (hull > 0) & (hair == 0))  # (over its upper end only a little: the page draws what lies there before the ear, and it cut the ear off in steps; with nothing over it the wall was seen beside its rim)
    new &= cv2.dilate(hair, disc(3. * s)) > 0  # (3 mm further than the photograph has hair, no more: a wider band lay over the ear's own edge; behind it is the dark ground, relief.ts, underHair)
    if new.sum() < 4 * s * s: return ((al * (1 - open_)).astype(np.float32), *pics)
    sure = (al > .9).astype(np.uint8); _, lb = cv2.distanceTransformWithLabels(1 - sure, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ky, kx = np.where(sure); at = np.zeros((lb.max() + 1, 2), int); at[lb[ky, kx]] = np.stack([ky, kx], 1); W = cv2.GaussianBlur(cv2.dilate(new.astype(np.uint8), np.ones((3, 3))).astype(np.float32), (0, 0), .7); k = (W * (1 - np.clip(al, 0, 1)))[..., None]; out = []
    for i in pics: q = cv2.GaussianBlur(i[at[lb][..., 0], at[lb][..., 1]].astype(np.float32), (0, 0), .5 * s); out.append((i * (1 - k) + q * k).astype(np.float32))
    print(f"    round the ears {new.sum() / s ** 2:.0f} mm2 more hair"); return ((np.maximum(al, W) * (1 - open_)).astype(np.float32), *out)
def ear_seen(who, dir_, v, ears):
    """What colour the ears have in the photograph of the talk, where they are not under the hair (for head_light.py): the head is turned a little otherwise there than in the game, so dot upon dot the ear would get the light of hair and wall."""
    o = {}; c = cv2.GaussianBlur(v, (0, 0), 1.)[..., ::-1].astype(np.float32); warm = ((c[..., 0] - c[..., 2]) / (c.max(-1) + 1) > .17) & (c[..., 0] > 58)
    for s, p in zip((1, -1), ears):
        hull = np.zeros(v.shape[:2], np.uint8); cv2.fillPoly(hull, [cv2.convexHull(p.astype(np.float32)).astype(np.int32)], 1); hull = cv2.erode(hull, np.ones((5, 5))) > 0; k = hull & warm
        if hull.sum() > 250 and k.sum() > .42 * hull.sum(): o[str(s)] = np.percentile(c[k], [30, 50, 70], axis=0).round(1).tolist()
    json.dump(o, open(f"{dir_}/{who}/ear-talk.json", "w")); print("  ears in the talk's photograph:", {k_: v_[1] for k_, v_ in o.items()})
def beard(who, out, dir_, views, L=None):
    """Moustache and beard on the head's own sheet: first from the reference sheet, from each side that picture which looks at it most squarely, the other side of the face mirrored; then, as far as it looks at them, the photograph of the talk itself, the hairs with the skin between and round them (cut out and laid down again, a moustache was a piece of paper on the lip)."""
    S = np.load(f"{dir_}/{who}/skin.npz"); f = f"{out}/{who}-face.webp"; face = cv2.imread(f).astype(np.float32); X, N, on = S["X"].astype(np.float32), S["N"].astype(np.float32), S["on"] > 0; n = len(face); low_ = ss(-12., -15., X[..., 1])[..., None]; face = face * (1 - low_) + S["face"].astype(np.float32) * low_  # (from the plain skin: a moustache of an earlier run is still on the file)
    A, C, W = np.zeros((n, n), np.float32), np.zeros((n, n, 3), np.float32), np.zeros((n, n), np.float32); mm = n / (2 * 1.95 * 95 / 1.35)
    for v in views:
        if v["name"] == "talk": continue
        for sg in (1, -1) if v["name"] != "look0" else (1,):
            Xs, Ns = X * [sg, 1, 1], N * [sg, 1, 1]; p = P.seen_at(v["q"], Xs.reshape(-1, 3), P.away(v["name"])).reshape(n, n, 2).astype(np.float32); w = np.clip(Ns @ P.rot(*v["q"][:3])[2], 0, 1) ** 14 * on * (1 if v["name"] == "look0" else np.clip(.5 + sg * X[..., 0] / 6, 0, 1)); w = w.astype(np.float32); look = lambda i: cv2.remap(i, p[..., 0], p[..., 1], cv2.INTER_CUBIC); a = np.clip(look(v["a"]), 0, 1); A += w * a; C += (w * a)[..., None] * look(v["c"]); W += w
    a = np.clip(A / np.maximum(W, 1e-6), 0, 1) * (W > .02); c = C / np.maximum(A, 1e-6)[..., None]; flat = to_lin(face); o = flat * (1 - a[..., None]) + np.clip(c, 0, 1) * a[..., None]; T = next((v for v in views if v["name"] == "talk" and "v" in v), None)
    if T is not None and L is not None:
        q, h, w_ = T["q"], *T["a"].shape; k = w_ / T["w0"]; m = np.load(f"{dir_}/{who}/talk.npy")[:, :2] * k; near_ = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146, 98, 97, 2, 326, 327, 164, 57, 287, 186, 410, 92, 322, 165, 391, 200, 199, 175, 208, 428, 202, 422, 204, 424, 216, 436, 205, 425, 152]
        P2 = P.seen_at(q, L[near_], P.away("talk")); d = m[near_] - P2; p = P.seen_at(q, X.reshape(-1, 3), P.away("talk")).reshape(n, n, 2).astype(np.float32); ys, xs = np.where(on & (X[..., 1] < -14)); pt = p[ys, xs]; g = np.zeros_like(pt); gw = np.full(len(pt), 1e-4)
        for e in range(len(near_)): t = np.exp(-((pt - P2[e]) ** 2).sum(1) / (2 * (7. * q[3]) ** 2)); g += t[:, None] * d[e]; gw += t
        p[ys, xs] = pt + (g / gw[:, None]).astype(np.float32); look = lambda i, e=cv2.INTER_CUBIC: cv2.remap(i, p[..., 0], p[..., 1], e, borderMode=cv2.BORDER_REPLICATE); pic = np.maximum(to_lin(np.clip(look(T["v"].astype(np.float32)), 0, 255)), .0008).astype(np.float32); at = np.clip(look(T["a"]), 0, 1) * on * (X[..., 1] < -14)
        sq = ss(.26, .44, (N @ P.rot(*q[:3])[2]) * on * (X[..., 1] < -14)).astype(np.float32); a = a * (1 - sq); o = flat * (1 - a[..., None]) + np.clip(c, 0, 1) * a[..., None]; hair = cv2.morphologyEx((at > .30).astype(np.uint8), cv2.MORPH_OPEN, disc(.6 * mm)); region = cv2.dilate(hair, disc(3.2 * mm)); nose = cv2.fillPoly(np.zeros((h, w_), np.uint8), [np.round(m[[48, 115, 220, 45, 4, 275, 440, 344, 278, 294, 327, 326, 2, 97, 98, 64]]).astype(np.int32)], 1); region = region * (look(cv2.dilate(nose, disc(.8 * q[3])).astype(np.float32), cv2.INTER_LINEAR) < .5); w1 = cv2.GaussianBlur(cv2.erode(region.astype(np.uint8), disc(1.1 * mm)).astype(np.float32), (0, 0), .9 * mm) * sq
        # (as light as the flat sheet: the skin round the hair says how much, in soft steps)
        far = cv2.distanceTransform(1 - cv2.dilate(hair, disc(.8 * mm)), cv2.DIST_L2, 5) / mm; lips = cv2.fillPoly(np.zeros((h, w_), np.uint8), [np.round(m[near_[:20]]).astype(np.int32)], 1); bare = (on & (far > .3) & (far < 9) & (sq > .5) & (look(cv2.dilate(lips, disc(1. * q[3])).astype(np.float32), cv2.INTER_LINEAR) < .3) & (look(nose.astype(np.float32), cv2.INTER_LINEAR) < .3) & (X[..., 1] < -16)).astype(np.float32); bl = lambda i, r: cv2.GaussianBlur(i, (0, 0), r); r_ = np.log(np.maximum(bl(flat.astype(np.float32), 1.2 * mm), 1e-3) / np.maximum(bl(pic, 1.2 * mm), 1e-3)); R, left = np.zeros_like(r_), np.ones((n, n), np.float32)
        for z in (2., 4., 8., 16., 40.): b = bl(bare, z * mm); t = np.clip(b * 5, 0, 1) * left; R += bl(r_ * bare[..., None], z * mm) / np.maximum(b, 1e-4)[..., None] * t[..., None]; left = left - t
        R = np.clip(R, -1.6, 1.6); o = o * (1 - w1[..., None]) + np.clip(pic * np.exp(R), 0, 1) * w1[..., None]; a = a + at * sq; print(f"  the photograph's own hairs on the lip: {(w1 > .5).sum() / mm ** 2:.0f} mm2, its light times {np.exp(np.median(R[w1 > .5], 0))[::-1].round(2) if (w1 > .5).any() else 0}, marks off by {np.linalg.norm(d, axis=1).mean() / q[3]:.1f} mm")
    np.save(f"{dir_}/{who}/beard.npy", cv2.resize(a, (512, 512), interpolation=cv2.INTER_AREA)); cv2.imwrite(f, np.clip(to_srgb(o), 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); z = cv2.imread(f"{out}/{who}-zone.webp").astype(np.float32); s = cv2.resize(a, z.shape[1::-1], interpolation=cv2.INTER_AREA)[..., None]; z = z * (1 - s) + np.array([110., z[..., 1].max() * 0, 225.]) * s; cv2.imwrite(f"{out}/{who}-zone.webp", z.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82]); print(f"  beard on the skin: {(a > .4).sum()} dots, light {np.median(o[a > .6] @ W3) if (a > .6).any() else 0:.3f}")
