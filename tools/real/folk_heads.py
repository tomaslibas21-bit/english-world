"""The townspeople's faces after photo-like portraits of invented people (front, three quarters, profile; heads/README.md). A guest wears a portrait, or one mixed with a second
one: shape and skin are laid over each other place by place, so nobody looks like anybody else; the skin's tone can be another one, too.
    python3 folk_heads.py PHOTO_DIR OUT_DIR NAME…     folk_heads/NAME.npz (how far each point of the head moves, where it lies on the sheet, the eyes), folk_heads/tones.json (the neck's
                                                      colour), OUT_DIR/face-NAME.webp (the skin round the head, 512 dots, for computers) and face-NAME-s.webp (256, for phones)
Who has whose face: folk_people.py (`head`). The fitting and the laying of the pictures are head_fit.py's and head_skin.py's, as for the people one talks to; here each guest's own body
is what the head sits on, so the neck goes over into theirs. What is worked out for a portrait stays in PHOTO_DIR/ID/folk.npz."""
import sys, os, json, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import head_fit as H, head_skin as K, face_shape, folk_body
from folk_people import FOLK
from heads import HEADS
HEADS.update(json.load(open(HERE + "/folk_heads/marks.json")))  # (what was read by eye from the townspeople's portraits; what the words mean stands in heads.py)
N = 13380; BODYLIKE = ("arms", "torso", "stomach", "hip", "breast", "armslegs", "buttocks", "measure", "hands")
ss = lambda p, e, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - p) / (e - p), 0, 1)); lin = lambda h: K.to_lin(np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float))
def plain(S): return dict(S, d={k: v for k, v in S.get("d", {}).items() if k.split("/")[0] in BODYLIKE}, face={}, plain=1)
def on_body(S, who, dir_):
    """A portrait's head on somebody's body with a plain face."""
    a = folk_body.Figure(plain(S)); hd = a.W0[:, a.names.index("head")]; H.base = lambda _: (a.raised * 1000., hd, S); return a, hd, H.fit(who, dir_)
def no_shirt(im, base):
    """The collar in the pictures isn't skin: what is grey or blue below the jaw is filled from the neck beside it."""
    s = im.shape[0]; lab = cv2.cvtColor(cv2.GaussianBlur(im, (0, 0), 2), cv2.COLOR_BGR2LAB).astype(float) - 128; y = (np.arange(s) / s)[:, None]; x = np.abs(np.arange(s) / s - .5)[None]; yel = cv2.cvtColor(np.uint8([[np.clip(K.to_srgb(base[::-1]), 0, 255)]]), cv2.COLOR_BGR2LAB)[0, 0, 2] - 128.; cloth = (((lab[..., 2] < .45 * yel) | (lab[..., 1] < 3)) & (y > np.where(x > .30, .74, .90))) | ((lab[..., 2] < .66 * yel) & (y > .70) & (x > .30)) | ((lab[..., 1] > 36) & (x > .30)); cloth = cv2.dilate(cloth.astype(np.uint8), np.ones((3, 3)), iterations=9) * ((y > .69) | (x > .30))
    w = 1 - cv2.GaussianBlur(cloth.astype(np.float32), (0, 0), 3); o = K.filled(im.astype(np.float32), np.where(cloth > 0, 0, 1).astype(np.float32)); o = o if o.shape == im.shape else o.reshape(im.shape); o = im * w[..., None] + o * (1 - w[..., None]); l3 = K.to_lin(o); d = cv2.GaussianBlur(l3.astype(np.float32), (0, 0), 22); out_ = ss(.60, .67, y) * ss(.24, .30, x) + ss(.82, .90, y); l3 = l3 * (base[::-1] / np.maximum(d, .02)) ** (.75 * np.clip(out_, 0, 1))[..., None]; o = K.to_srgb(l3)  # (shade the pictures have at the sides of the neck and under the ears comes from the game's light)
    low = ss(.90, 1., y)[..., None]; return np.clip(o * (1 - low) + K.to_srgb(base[::-1]) * low, 0, 255).astype(np.uint8)
def portrait(who, dir_, sex):
    """The skin of a portrait as one sheet round the head (1024 dots, blue first), where each point of the body's net lies on it, the neck's colour. Made once."""
    p = f"{dir_}/{who}/folk.npz"; says = json.dumps(HEADS[who], sort_keys=True); new = max(os.path.getmtime(f"{dir_}/{who}/{k}.npy") for k in ("front", "turn", "side"))
    if os.path.exists(p) and os.path.getmtime(p) > new:
        Z = np.load(p)
        if str(Z["says"]) == says and "hair" in Z: return Z["sheet"], Z["uv"], Z["base"], Z["hair"]
    S = next(S for n, S in FOLK.items() if S["sex"] == sex and n in ("sophie", "mark")); a = folk_body.Figure(plain(S)); hd = a.W0[:, a.names.index("head")]; H.base = lambda _: (a.raised * 1000., hd, S); r, C, X, M, on, tot, hc = K.skin(who, "/tmp/folk_heads", dir_); face, fn, base = K.finish(who, "/tmp/folk_heads", r, C, X, M, on, hc); face = no_shirt(face, base); uv = K.place(r["U"][:N], hc); np.savez(p, sheet=face, uv=uv, base=base, says=says, hair=fn[..., 1]); return face, uv, base, fn[..., 1]
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]  # (the face's outline)
LIPS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
OUTER = np.setdiff1d(np.arange(N), np.r_[face_shape.INSIDE, face_shape.MIRROR[face_shape.INSIDE]])
def laid_like(sheet, uv, uv0):
    """A second portrait's sheet, pulled so that every place of the face lies where the first one's lies."""
    from scipy.interpolate import RBFInterpolator
    lm, lm1 = face_shape_at(uv0), face_shape_at(uv); pick = OUTER[(uv0[OUTER, 1] > .06) & (uv0[OUTER, 1] < .98) & (np.abs(uv0[OUTER, 0] - .5) < .47)]; pick = pick[face_shape.cKDTree(lm).query(uv0[pick])[0] > .035]; _, one = np.unique(np.round(uv0[pick] * 22), axis=0, return_index=True); pick = pick[one]; a, b = np.r_[lm, uv0[pick]], np.r_[lm1, uv[pick]]; _, one = np.unique(np.round(a * 150), axis=0, return_index=True); a, b = a[one], b[one]  # (the face by its 468 places, ears and neck by some points of the net)
    n = 200; g = (np.arange(n) + .5) / n; G = np.stack(np.meshgrid(g, 1 - g), -1).reshape(-1, 2); d = RBFInterpolator(a, b - a, smoothing=1e-3)(G).reshape(n, n, 2); s = sheet.shape[0]; d = cv2.resize(d.astype(np.float32), (s, s), interpolation=cv2.INTER_CUBIC); g = (np.arange(s) + .5) / s; X, Y = np.meshgrid(g, 1 - g); return cv2.remap(sheet, ((X + d[..., 0]) * s - .5).astype(np.float32), ((1 - (Y + d[..., 1])) * s - .5).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
def face_shape_at(uv): q = np.zeros((len(face_shape.BASE_V), 3)); q[:N, :2] = uv; return face_shape.at(q)[:, :2]
def of(S):
    """`head`: "ID", or "ID+ID2:.4" (four tenths of a second one), or a dict with more (tone: the skin's colour)."""
    h = S["head"]; h = dict(of=h) if isinstance(h, str) else dict(h); a, _, b = h["of"].partition("+"); h["of"] = a
    if b: h["mix"] = (b.split(":")[0], float(b.split(":")[1]))
    return h
if __name__ == "__main__":
    dir_, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); os.makedirs(HERE + "/folk_heads", exist_ok=True); tp = HERE + "/folk_heads/tones.json"
    for name in sys.argv[3:]:
        S = FOLK[name]; h = of(S); who = h["of"]; second, much = h.get("mix", (None, 0.)); b = folk_body.Figure(S); T, d, U, lids, rad = [], 0, 0, 0, 0
        # ---- the shape: both portraits on this body, one over the other
        for w, k in ((who, 1 - h.get("shape", much)), (second, h.get("shape", much))):
            if not w or not k: continue
            a, hd, r = on_body(S, w, dir_); H.fuller(w, r); F = r["F"]; U = U + (r["V"] + r["M"]) * k; o = r["o"]; T.append(o * k); lids = lids + np.array([[*F[s]["inner"], *F[s]["outer"], *F[s]["top"], *F[s]["low"]] for s in (1, -1)], np.float32) * k; rad = rad + F[1]["r"] * k
        q = np.where((np.abs(U[:N, 1] + 205) < 15) & (np.abs(U[:N, 0]) < 90))[0]; go = (b.raised[q] - a.raised[q]).mean(0); X = (U + sum(T)) / 1000. + go; y_ = U[:, 1]; w = np.where(y_ > -98, np.maximum(ss(.02, .30, hd), (np.abs(U[:, 0]) < 84) * (y_ < -90)), ss(-186, -98, y_) * np.maximum(ss(.02, .30, hd), ss(96, 60, np.abs(U[:, 0])))); d = (X - b.raised) * w[:, None]; d[np.abs(U[:, 0]) > 130] = 0
        # (down the neck the portrait's goes over into their own, evenly: no ledge above the collarbones)
        E = np.unique(np.sort(np.concatenate([np.stack([np.array(f), np.roll(f, 1)], 1) for f in face_shape.BASE_F if max(f) < N]), 1), axis=0); I, J = np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]]; n_ = np.maximum(np.bincount(I, minlength=len(d)), 1)[:, None]; m_ = (ss(-88, -106, y_) * (np.arange(len(d)) < N))[:, None]
        for _ in range(14): q_ = np.zeros_like(d); np.add.at(q_, I, d[J]); d = d + (q_ / n_ - d) * .6 * m_
        i = np.where(np.abs(d).max(1) > 1e-5)[0]
        # ---- the skin: the second portrait's sheet pulled onto the first one's places
        sheet, uv, base, hair = portrait(who, dir_, S["sex"]); sheet = K.to_lin(sheet); z = sheet.shape[0]; hair = np.clip(cv2.resize(hair.astype(np.float32) / 255, (z, z), interpolation=cv2.INTER_CUBIC), 0, 1)
        if second:  # (as light as the first one; neck and ears stay the first one's)
            s2, uv2, b2, _ = portrait(second, dir_, S["sex"]); s2 = K.to_lin(laid_like(s2, uv2, uv)) * (base / b2)[::-1]; z = sheet.shape[0]; q = face_shape_at(uv)[OVAL]; q = (q - [.5, q[:, 1].mean()]) * [.94, .93] + [.5, q[:, 1].mean()]; m = np.zeros((z, z), np.uint8); cv2.fillPoly(m, [np.round(np.stack([q[:, 0] * z, (1 - q[:, 1]) * z], 1)).astype(np.int32)], 1); m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), z * .016)[..., None] * much; sheet = np.exp(np.log(np.maximum(sheet, .002)) * (1 - m) + np.log(np.maximum(s2, .002)) * m)
        lm = face_shape_at(uv); z = sheet.shape[0]; at_ = lambda q: np.round(np.stack([q[:, 0] * z, (1 - q[:, 1]) * z], 1)).astype(np.int32)
        if h.get("calm"):  # (what is redder than the rest of the face is less so, but for the lips)
            m = np.zeros((z, z), np.uint8); cv2.fillPoly(m, [at_(lm[LIPS])], 1); m = cv2.GaussianBlur(cv2.dilate(m, np.ones((9, 9))).astype(np.float32), (0, 0), 4); lab = cv2.cvtColor((K.to_srgb(sheet) / 255).astype(np.float32), cv2.COLOR_BGR2LAB); a0 = cv2.cvtColor((K.to_srgb(base[None, None, ::-1]) / 255).astype(np.float32), cv2.COLOR_BGR2LAB)[0, 0, 1]; o = np.maximum(0, lab[..., 1] - a0 - 1); lab[..., 1] -= o * h["calm"] * (1 - m); lab[..., 2] += o * h["calm"] * .35 * (1 - m); sheet = K.to_lin(np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2BGR), 0, 1) * 255.)
        if h.get("bald"):  # (above the forehead its skin goes on, mirrored, and over into the scalp's)
            y0 = int((1 - lm[10, 1]) * z) + int(.004 * z); up = np.clip(2 * y0 - np.arange(z), 0, z - 1); up = np.minimum(up, y0 + int(.045 * z)); f = np.where((np.arange(z) < y0)[:, None, None], sheet[up], sheet); f = np.where((np.arange(z) < y0)[:, None, None], cv2.GaussianBlur(f.astype(np.float32), (0, 0), 3), f); y = np.arange(z)[:, None] / z; x = np.abs(np.arange(z) / z - .5)[None]; m = ss(.36, .25, x) * ss(y0 / z + .012, y0 / z - .02, y); far = ss(y0 / z - .03, y0 / z - .12, y); f = f * (1 - far[..., None]) + base[::-1] * far[..., None]; sheet = sheet * (1 - m[..., None]) + f * m[..., None]
        if h.get("lip"):  # (somebody's moustache out of their portrait, in another colour: what has no colour or is dark between nose and mouth)
            s3, uv3, b3, _ = portrait(h["lip"][0], dir_, "male"); s3 = K.to_lin(laid_like(s3, uv3, uv)) * (base / b3)[::-1]; w3 = np.abs(lm[291, 0] - lm[61, 0]) * .5; mid_, top_, low_ = lm[2, 0], lm[2, 1], (lm[61, 1] + lm[291, 1]) / 2; X, Y = np.meshgrid((np.arange(z) + .5) / z, 1 - (np.arange(z) + .5) / z); ax_ = np.abs(X - mid_) / w3; dn = (top_ - Y) / (top_ - low_); m = ss(1.95, 1.60, ax_) * ss(-.12, .10, dn) * ss(1.75, 1.45, dn - .0 * ax_) * np.where(ax_ < .92, ss(1.12, .95, dn), 1)
            lab = cv2.cvtColor((K.to_srgb(s3) / 255).astype(np.float32), cv2.COLOR_BGR2LAB); l0 = cv2.cvtColor((K.to_srgb(base[None, None, ::-1]) / 255).astype(np.float32), cv2.COLOR_BGR2LAB)[0, 0]; c3, c0 = np.hypot(lab[..., 1], lab[..., 2]), np.hypot(l0[1], l0[2]); hr = np.maximum(np.clip((.66 - c3 / c0) / .24, 0, 1), np.clip((.62 * l0[0] - lab[..., 0]) / (.18 * l0[0]), 0, 1)); hr = cv2.GaussianBlur(hr.astype(np.float32), (0, 0), .8) * m; L = s3 @ np.array([.12, .60, .28]); mid = np.median(L[hr > .6]) if (hr > .6).sum() > 100 else .1; col = lin(h["lip"][1])[::-1]; lc = col.mean(); sheet = sheet * (1 - hr[..., None]) + col * np.interp(lc, [.03, .5], [1, .56]) * np.clip(L / mid, .22, 2.4)[..., None] ** np.interp(lc, [.03, .5], [.8, .46]) * hr[..., None]
        # (grey hair in a warm face looks blue: what has no colour gets a little of the skin's)
        lab = cv2.cvtColor((K.to_srgb(sheet) / 255).astype(np.float32), cv2.COLOR_BGR2LAB); b0 = cv2.cvtColor((K.to_srgb(base[None, None, ::-1]) / 255).astype(np.float32), cv2.COLOR_BGR2LAB)[0, 0]; q = .34 * b0[2]; lab[..., 2] += np.maximum(0, q - lab[..., 2]) * .85; q = .22 * b0[1]; lab[..., 1] += np.maximum(0, q - lab[..., 1]) * .6; sheet = K.to_lin(np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2BGR), 0, 1) * 255.)
        if h.get("tone"): k = (lin(h["tone"]) / base) ** h.get("much", 1.); sheet = sheet * k[::-1]; base = base * k
        row, col = (np.arange(z) / z)[:, None], np.abs(np.arange(z) / z - .5)[None]; hair = hair * ss(.53, .49, row) * (1 - ss(.35, .37, col) * ss(.355, .385, row))  # (dark skin on the neck and in the ears isn't hair)
        # (what is hair in the pictures takes the colour of their own hair, light and dark as it lies there)
        hc = lin(S["hair"]["colour"])[::-1]; hc = np.maximum(hc, [.0110, .0130, .0165]); L = sheet @ np.array([.12, .60, .28]); mid = np.median(L[hair > .6]) if (hair > .6).sum() > 200 else .05; m = (hair * (1 - (cv2.GaussianBlur((L > base @ np.array([.28, .60, .12]) * .8).astype(np.float32), (0, 0), 1.5)) * .7))[..., None]; sheet = sheet * (1 - m) + hc * np.clip(L / mid, .30, 2.4)[..., None] ** .75 * m
        sheet = np.clip(K.to_srgb(sheet), 0, 255).astype(np.uint8); sizes = []
        for size, end, qual in ((512, "", 84), (256, "-s", 80)): cv2.imwrite(f"{out}/face-{name}{end}.webp", cv2.resize(sheet, (size, size), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, qual]); sizes.append(os.path.getsize(f"{out}/face-{name}{end}.webp"))
        zc = H.head_middle(U); round_ = np.abs(np.arctan2(U[:N, 0], U[:N, 2] - zc)) / K.A
        np.savez_compressed(f"{HERE}/folk_heads/{name}.npz", i=i.astype(np.uint16), d=np.round(d[i] * 1e5).astype(np.int16), uv=np.round(uv * 65535).clip(0, 65535).astype(np.uint16), round=np.round(round_.clip(0, 2) * 1000).astype(np.uint16), hair=np.round(255 * cv2.remap(hair.astype(np.float32), (uv[:, 0] * z - .5).astype(np.float32)[None], ((1 - uv[:, 1]) * z - .5).astype(np.float32)[None], cv2.INTER_LINEAR)[0]).clip(0, 255).astype(np.uint8), high=np.round(U[:N, 1] * 10).clip(-32000, 32000).astype(np.int16), lids=lids, r=rad, who=who)
        tones = json.load(open(tp)) if os.path.exists(tp) else {}; tones[name] = np.round(base, 4).tolist(); json.dump(tones, open(tp, "w"), indent=0, sort_keys=True)
        print(name, "wears", who + (f" and {much:.0%} {second}" if second else ""), len(i), "points, most", np.linalg.norm(d[i], axis=1).max().round(4), "sheets", sizes, "neck", base.round(3).tolist(), os.path.getsize(f"{HERE}/folk_heads/{name}.npz") // 1024, "KB", flush=True)
