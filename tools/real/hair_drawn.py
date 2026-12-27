"""Hair out of photographs for somebody whose head is drawn (cast_people.py), not made after photographs: hair_relief.py with the drawn head in the place of the fitted one.
    python3 hair_drawn.py ID OUT_DIR PHOTO_DIR WORK_DIR     writes OUT/ID-hair.bin, OUT/ID-locks.webp, OUT/ID-locks-s.webp (ID-face.webp there is only a stand-in: throw it away)
Who, whose photographs and which colour: DRAWN below. Their photographs are copied to WORK/photo/ID, painted in another colour if need be, and bent a little (2 mm on average), so that the
hair runs along this face as it does along the photographed one; then the relief is made as for everybody else. In src/game/real/cast/people.ts such a person has `hair: photo(COLOUR, TIPS)`."""
import sys, os, glob, json, shutil, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cast_body, face_shape, head_fit as H, hair_relief as R, hair_photo as P
from human import BASE_F, BASE_G, group, target
from cast_people import CAST
from heads import HAIR
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
# ID: whose photographs; `paint`: the hair in another colour (its middle, its darkest and its lightest as shares of that, in light); `light`: how the talk's picture was exposed and how bright it was there
# (None: lit by the game alone, for people outdoors); `twice`: no picture of the talk, the one from in front stands in for it; the rest: hair_relief.py's own settings
KIND = dict(beside=16.)  # (mm: where hair lies that much further back than the face beside it, it does not come forward to the face's edge)
DRAWN = {
    "rita": dict(of="rita", light=(23.67, .2445), set=dict(lighter=1.5, hide=.5, cloth_over=11., ring=(44., 10.))),
    "nora": dict(of="nora", light=(23.67, .2445), set=dict(cloth_over=11., ring=(8., 5.))),
    "brooks": dict(of="brooks", light=(23.67, .2445), twice=1.4, set=dict(cloth_over=15., ring=(8., 5.))),
    "kate": dict(of="chloe", light=(23.67, .2445), paint=("#6d4f3a", .30, 3.6), set=dict(hue=(.98, 1.16), cloth_over=11., ring=(8., 5.))),
    "emily": dict(of="priya", light=(23.67, .2445), paint=("#523529", .28, 3.6), set=dict(hue=(1., 1.), parted=None, lay=None, roots=0, lighter=2.4, cloth_over=11., ring=(8., 5.))),
    "renata": dict(of="denise", light=None, paint=("#63412c", .27, 3.6), set=dict(sober=.75, loose=1, gain=.9, cloth_over=12., ring=(8., 5.))),
    "sophie": dict(of="mia", light=None, twice=1.4, paint=("#231712", .25, 3.6), set=dict(bulk=(16, 26), sober=.8, loose=1, gain=.62, cloth_over=8., ring=(34., 14.))),
}
lin, srgb = P.lin, P.srgb; W3 = np.array([.0722, .7152, .2126], np.float32)
def paint(d, colour, low, high):
    """How each hair lies and shines stays: its order from dark to light, with another middle. (Of the picture itself a margin round the hair, too: a red blouse behind it made its ends red.)"""
    c = colour.lstrip("#"); mid = lin(np.array([int(c[i:i + 2], 16) for i in (4, 2, 0)]) / 255.).astype(np.float32)
    for f in sorted(glob.glob(d + "/*-hair.png")):
        n = f[:-9]; I = cv2.imread(f).astype(np.float32); a = cv2.imread(n + "-hair-a.png", 0).astype(np.float32) / 255. if os.path.exists(n + "-hair-a.png") else np.clip((252 - I.min(2)) / 110., 0, 1); a3 = a[..., None]
        l = np.log(np.maximum(lin(np.clip((I - 254 * (1 - a3)) / np.maximum(a3, .12), 0, 255) / 255.) @ W3, 1e-4)); q = np.percentile(l[a > .9], [2, 50, 98]); new = lambda l: (lambda t: srgb(np.clip(mid * np.where(t < 0, low ** (-t), high ** np.maximum(t, 0))[..., None], 0, 1)) * 255)(np.interp(l, q, [-1, 0, 1]))
        cv2.imwrite(f, np.clip(new(l) * a3 + 254 * (1 - a3), 0, 255).astype(np.uint8))
        if os.path.exists(n + ".png"): V = cv2.imread(n + ".png").astype(np.float32); m = cv2.GaussianBlur((cv2.dilate(cv2.resize(a, V.shape[1::-1], interpolation=cv2.INTER_AREA), np.ones((V.shape[0] // 90 | 1,) * 2)) > .1).astype(np.float32), (0, 0), 3)[..., None]; cv2.imwrite(n + ".png", np.clip(V * (1 - m) + new(np.log(np.maximum(lin(V / 255.) @ W3, 1e-4))) * m, 0, 255).astype(np.uint8))
def bend(who, d, V, ears, talk):
    """At every height the face's edge in the picture goes to where this head has it, and with it the hair beside it; 6 to 12 cm away nothing moves any more."""
    r = H.fit(who, None); Vs, fg, Qs, _ = P.cameras(who, os.path.dirname(d), r); Lm = face_shape.at(V); ov = np.array(P.OVAL); W = Vs[0].shape[1]; sheet = cv2.imread(f"{d}/look.png")
    # (the skin, finer than its net: nine places in every one of its faces; and which way each measured place looks)
    F = np.array([list(f) + [f[-1]] if len(f) == 3 else list(f) for f, g in zip(BASE_F, BASE_G) if g == "body"]); F = F[(V[F][:, :, 1] > -130).all(1) & (V[F][:, :, 1] < 90).all(1) & (V[F][:, :, 2] > -90).all(1) & ~ears[F].any(1)]; A, B, C, D4 = (V[F[:, k]] for k in range(4))
    face = np.concatenate([(A * (1 - a) + B * a) * (1 - b) + (D4 * (1 - a) + C * a) * b for a in (0, .5, 1) for b in (0, .5, 1)]); n = np.cross(C - A, D4 - B); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; nL = n[cKDTree((A + C) / 2).query(Lm)[1]]; nL *= np.sign((nL * (Lm - [0, -20, -90])).sum(1))[:, None]
    for i, name in enumerate(["look0", "look1"] + ["talk"] * talk):
        v, q, f_ = (Vs[i], Qs[i], fg[i]) if i < 2 else (lambda t: (t[0], t[1], np.ones(t[0].shape[:2], bool)))(R.view(who, "talk", os.path.dirname(d), r, V, Lm, None)); s = q[3]; D = P.away(name); m = np.load(f"{d}/{name}.npy")[:, :2][:len(Lm)]; po, p = P.seen_at(q, Lm, D), P.seen_at(q, face, D); h, w = v.shape[:2]; turned = abs(q[0]) > .3; see = nL @ P.rot(*q[:3])[2]; k = np.where(see > (.35 if turned else .05))[0]; k = np.setdiff1d(k, ov) if turned else np.union1d(k, ov); src, dst = m[k], po[k]
        if turned:  # (the far edge: where the picture's face ends before the wall or the hair, and where this head does)
            al = cv2.resize(cv2.imread(f"{d}/{name}-hair-a.png", 0) if os.path.exists(f"{d}/{name}-hair-a.png") else (255 - np.clip((cv2.imread(f"{d}/{name}-hair.png").min(2).astype(int) - 60) * 1.4, 0, 255)).astype(np.uint8), (w, h), interpolation=cv2.INTER_AREA); line = [10, 9, 6, 1, 2, 0, 17, 152]; ym, yp = m[line, 1], po[line, 1]; lab = cv2.cvtColor(cv2.GaussianBlur(v, (0, 0), .5 * s).astype(np.float32) / 255., cv2.COLOR_BGR2LAB); c = np.median([lab[int(m[j, 1]), int(m[j, 0])] for j in (50, 101, 205, 280, 330, 425, 4, 9, 151) if see[j] > .3], 0)
            skin = f_ & (al < 90) & (np.linalg.norm(lab[..., 1:] - c[1:], axis=2) < 13) & (lab[..., 0] > c[0] - 30); _, lb = cv2.connectedComponents(cv2.morphologyEx(skin.astype(np.uint8), cv2.MORPH_OPEN, np.ones((int(1.6 * s) | 1,) * 2))); x, y = m[4].astype(int); skin = lb == np.bincount(lb[y - 6:y + 7, x - 6:x + 7].ravel()).argmax(); a, b = [], []
            for y in np.arange(ym[0] + 2 * s, ym[-1] - 9 * s, 5 * s):
                x = np.where(skin[int(y)])[0]; x = x[x < m[1, 0]]; yy = np.interp(y, ym, yp); e = p[np.abs(p[:, 1] - yy) < 1.5 * s]
                if len(x) and len(e): a.append([x[0], y]); b.append([e[:, 0].min(), yy])
            a, b = np.array(a), np.array(b); off = np.pad((a - b)[:, 0], 3, mode="edge"); off = np.array([np.median(off[j:j + 7]) for j in range(len(a))]); a[:, 0] = b[:, 0] + np.clip(np.convolve(np.pad(off, 2, mode="edge"), np.ones(5) / 5, "valid"), -7 * s, 7 * s); src, dst = np.concatenate([src] + [a] * 3), np.concatenate([dst] + [b] * 3)
        dst = dst + np.random.default_rng(1).normal(0, .02, dst.shape); print(f"  {name}: bent by {np.abs((src - dst) / s).mean(0).round(1)} mm, at most {np.abs((src - dst) / s).max(0).round(1)}"); c = po[ov].mean(0); far = np.linalg.norm(po[ov] - c, axis=1).max(); ring = np.array([c + np.array([np.cos(a), np.sin(a)]) * t for t in (far + 75 * s, far + 130 * s) for a in np.linspace(0, 2 * np.pi, 28, endpoint=False)])
        gx, gy = np.meshgrid(np.arange(0, w + 8, 8.), np.arange(0, h + 8, 8.)); G = np.stack([gx.ravel(), gy.ravel()], 1); g = RBFInterpolator(np.concatenate([dst, ring]), np.concatenate([src - dst, 0 * ring]), smoothing=300., kernel="thin_plate_spline")(G) * (1 - np.clip((np.linalg.norm(G - c, axis=1) - far - 60 * s) / (60 * s), 0, 1))[:, None]
        def bent(im): z = im.shape[1] / w; h2, w2 = im.shape[:2]; x, y = np.meshgrid(np.arange(w2) / z, np.arange(h2) / z); dx, dy = (cv2.remap(g[:, j].reshape(gx.shape).astype(np.float32), (x / 8).astype(np.float32), (y / 8).astype(np.float32), cv2.INTER_CUBIC) for j in (0, 1)); return cv2.remap(im, ((x + dx) * z).astype(np.float32), ((y + dy) * z).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        if i < 2: sheet[:, i * W:(i + 1) * W] = bent(v)
        for t in ("", "-hair", "-hair-a"):
            if os.path.exists(f"{d}/{name}{t}.png"): cv2.imwrite(f"{d}/{name}{t}.png", bent(cv2.imread(f"{d}/{name}{t}.png", cv2.IMREAD_UNCHANGED)))
    cv2.imwrite(f"{d}/look.png", sheet)
def make(who, out, photos, work):
    T = DRAWN[who]; d = f"{work}/photo/{who}"; os.makedirs(d, exist_ok=True); os.makedirs(f"{work}/gb", exist_ok=True); [shutil.copy(f, d) for k in ("look", "talk") for f in glob.glob(f"{photos}/{T['of']}/{k}*")]
    if "twice" in T:
        z = T["twice"]; [cv2.imwrite(f"{d}/talk{t}.png", cv2.resize(cv2.imread(f"{d}/look0{t}.png", cv2.IMREAD_UNCHANGED), None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC)) for t in ("", "-hair", "-hair-a") if os.path.exists(f"{d}/look0{t}.png")]; m = np.load(f"{d}/look0.npy"); m[:, :2] *= z; np.save(f"{d}/talk.npy", m)
    if "paint" in T: paint(d, *T["paint"])
    if "paint" in T:  # (the sheet of the four is what the tool reads)
        S = cv2.imread(f"{d}/look.png"); W = S.shape[1] // 4
        for i in range(4): v = cv2.imread(f"{d}/look{i}.png"); S[:, i * W:(i + 1) * W] = cv2.resize(v, (W, S.shape[0]), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f"{d}/look.png", S)
    j = f"{work}/gb/{who}.json"; json.dump(dict(ev=T["light"][0], bright=T["light"][1]), open(j, "w")) if T["light"] else os.path.exists(j) and os.remove(j)
    # ---- the drawn head as if it had been fitted: its points, its ears (the free body's own), the lobe
    CAST[who]["head"] = None  # (also of whoever has a head after photographs in heads/ that the game does not use)
    b = cast_body.make(CAST[who])[0] * 1000.; e = b[group("helper-l-eye")]; o = np.array([0, (e[:, 1].max() + e[:, 1].min()) / 2, (e[:, 2].max() + e[:, 2].min()) / 2 + np.ptp(e[:, 1]) / 2 + .5]); V = (b - o)[:H.N]; m = np.linalg.norm(target("ears/l-ear-scale-incr")[:H.N], axis=1); l = np.where(m > m.max() * .25)[0]; r = face_shape.MIRROR[l]; ears = np.zeros(H.N, bool); ears[np.r_[l, r]] = True
    class Fitted(dict): files = property(lambda s: list(s))
    fitted = Fitted(o=o, zc=np.array(H.head_middle(b - o)), ear=np.stack([V[l], V[r]]) * 100, lobe=V[l][V[l, 1].argmin()] + o * [0, 1, 1]); load = np.load; np.load = lambda f, *a, **k: fitted if str(f).endswith(f"/heads/{who}.npz") else load(f, *a, **k); H.fit = lambda *a, **k: dict(U=V.copy(), o=o)
    HAIR[who] = {k: v for k, v in {**HAIR[T["of"]], **KIND, **T["set"], "views": ("talk", "look1", "look2", "look3")}.items() if v is not None}; R.HEADS = {**R.HEADS, who: R.HEADS.get(T["of"], {})}; bend(who, d, V, ears, True)
    im = np.zeros((512, 1024, 3), np.uint8); im[:] = (0x78, 0x9a, 0xcd); cv2.imwrite(f"{out}/{who}-face.webp", im, [cv2.IMWRITE_WEBP_QUALITY, 95])  # (relief.py reads the light of the views off the skin's sheet: here one even colour)
    R.make(who, out, f"{work}/photo")
if __name__ == "__main__": make(*sys.argv[1:5])
