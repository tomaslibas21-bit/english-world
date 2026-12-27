"""The grotto's two small guardians, modelled as if somebody had made them of clay long ago and the forest had grown over
them: Kin (hat, shirt, shorts, hands on his hips) and Nikte (plait, flower, blouse, skirt, sitting on her bridge). Their
looks are the game's own (src/editions/es/content/npcs.ts and their portraits). python3 alux.py OUT_DIR -> grotto-alux.bin"""
import numpy as np, sys
import cave as G, pack, pyfqmr
from skimage.measure import marching_cubes
SKIN, DARK, SHIRT, SHORT, STRAW, BAND, EYE, YEL, TEAL, PETAL, GOLD, RED, JADE = range(13)
COL = {SKIN: (.52, .285, .165), DARK: (.030, .022, .018), SHIRT: (.17, .29, .12), SHORT: (.22, .14, .075), STRAW: (.52, .39, .20), BAND: (.035, .035, .038), EYE: (.95, .55, .16), YEL: (.62, .40, .10), TEAL: (.06, .22, .19), PETAL: (.80, .74, .62), GOLD: (.75, .45, .10), RED: (.26, .075, .045), JADE: (.10, .42, .30)}
def noise(p, s, seed=0):  # smooth values between scattered numbers
    q = p * s + 17.3 * seed; i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f); r = 0
    for c in range(8):
        o = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); k = i + o; h = (k[..., 0] * 374761393 + k[..., 1] * 668265263 + k[..., 2] * 1274126177 + seed * 9176) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; h = ((h ^ (h >> 16)) & 0xffff) / 65535.; r = r + h * np.prod(np.where(o, f, 1 - f), -1)
    return r
class Clay:
    def __init__(s, lo, hi, step=.0055): s.lo, s.st = np.array(lo, float), step; n = np.ceil((np.array(hi) - lo) / step).astype(int) + 1; s.p = s.lo + np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing="ij"), -1) * step; s.d = np.full(n, 9., np.float32); s.c = np.zeros(n, np.int8)
    def add(s, e, col, k=.015): s.c = np.where(e < s.d, col, s.c).astype(np.int8); h = np.clip(.5 + .5 * (s.d - e) / k, 0, 1); s.d = (s.d * (1 - h) + e * h - k * h * (1 - h)).astype(np.float32)
    def cut(s, e, k=.01, col=None): e = -e; (col is not None) and setattr(s, "c", np.where((e > s.d - .004), col, s.c).astype(np.int8)); h = np.clip(.5 - .5 * (s.d - e) / k, 0, 1); s.d = (s.d * (1 - h) + e * h + k * h * (1 - h)).astype(np.float32)
    def ell(s, c, r, turn=None): q = s.p - c; q = q @ turn if turn is not None else q; r = np.array(r, float); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1) + 1e-9; return k0 * (k0 - 1) / k1
    def cap(s, a, b, ra, rb): a, b = np.array(a, float), np.array(b, float); ba = b - a; h = np.clip(((s.p - a) @ ba) / (ba @ ba), 0, 1); return np.linalg.norm(s.p - a - h[..., None] * ba, axis=-1) - (ra + (rb - ra) * h)
    def tor(s, c, R, r, ax=1): q = s.p - c; o = [i for i in range(3) if i != ax]; return np.hypot(np.hypot(q[..., o[0]], q[..., o[1]]) - R, q[..., ax]) - r
    def mesh(s, n, moss=.40, old=.35):
        """`old`: how weathered (1: cracked and overgrown); faces and hands are smooth"""
        skin = (s.c == SKIN) | (s.c == EYE); rough = np.where(skin, .10, old)
        v, f, _, _ = marching_cubes(s.d + (rough * ((noise(s.p, 34) - .5) * .0065 + np.clip(1 - np.abs(noise(s.p + noise(s.p, 30, 11)[..., None] * .02, 19, 10) - .5) * 60, 0, 1) * .0022 + (noise(s.p, 90, 1) - .5) * .002)).astype(np.float32), 0.); q = np.clip(np.round(v).astype(int), 0, np.array(s.d.shape) - 1); v = v * s.st + s.lo
        S = pyfqmr.Simplify(); S.setMesh(v, f.astype(np.int32)); S.simplify_mesh(target_count=n, aggressiveness=4, preserve_border=True); v, f, _ = S.getMesh(); v, f = G.biggest(np.array(v), np.array(f)); q = np.clip(np.round((v - s.lo) / s.st).astype(int), 1, np.array(s.d.shape) - 2); g = np.stack([s.d[tuple((q + e).T)] - s.d[tuple((q - e).T)] for e in np.eye(3, dtype=int)], -1); nn = g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)
        t = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); f = f[:, ::-1] if (t * nn[f[:, 0]]).sum() < 0 else f; k = s.c[tuple(q.T)]; c = np.array([COL[i] for i in range(13)])[k]; w = noise(v, 26, 3) * .6 + noise(v, 70, 4) * .4; c = c * (1 + ((.72 + .56 * w) - 1) * np.where(k == SKIN, .30, .75))[:, None]
        # (the paint is old: it has gone from what sticks out, and the clay shows; fine cracks run through it)
        wear = np.clip((noise(v, 42, 8) * .6 + noise(v, 110, 9) * .4 - .50) * 7, 0, 1) * np.where((k == SKIN) | (k == EYE) | (k == JADE) | (k == DARK), 0, np.where(k == STRAW, .25, np.where(k == TEAL, .15, .42))) * old; c = c * (1 - wear[:, None]) + np.array([.34, .20, .115]) * (.7 + .6 * w)[:, None] * wear[:, None]; cr = np.clip(1 - np.abs(noise(v + noise(v, 30, 11)[:, None] * .02, 19, 10) - .5) * 60, 0, 1) * (k != EYE) * np.where(k == SKIN, 0, old); c = c * (1 - .6 * cr)[:, None]
        # lichen and moss where things settle, pale lime where water has run
        m = np.clip((nn[:, 1] * .55 + noise(v, 15, 5) * 1.1 - 1.12 + moss * .35) * 5, 0, 1) * (k != EYE) * np.where((k == SKIN) | (k == PETAL), 0, np.where((k == DARK) | (k == STRAW), .3, .5)); c = c * (1 - m[:, None]) + np.array([.055, .085, .022]) * (.7 + .6 * w)[:, None] * m[:, None]; l = np.clip((noise(v * [1, .25, 1], 30, 6) - .72) * 6, 0, 1) * .35 * old * ((k != EYE) & (k != SKIN)); c = c * (1 - l[:, None]) + np.array([.42, .38, .30]) * l[:, None]
        shine = np.select([k == JADE, k == STRAW, (k == SHIRT) | (k == SHORT) | (k == YEL) | (k == TEAL) | (k == BAND), k == DARK], [.0625, .16, .3025, .49], 0); return v, nn, np.concatenate([np.clip(c, 0, 1), shine[:, None]], 1), f
rot = lambda ax, a: (lambda c, s: np.array([[1, 0, 0], [0, c, -s], [0, s, c]] if ax == 0 else [[c, 0, s], [0, 1, 0], [-s, 0, c]] if ax == 1 else [[c, -s, 0], [s, c, 0], [0, 0, 1]]))(np.cos(a), np.sin(a))
def face(K, y, girl):
    e = K.ell; K.add(e((0, y, 0), (.120, .122, .114)), SKIN); K.add(e((0, y - .052, .020), (.084 if girl else .094, .066 if girl else .070, .088)), SKIN, .05)  # skull, jaw
    for s in (-1, 1):
        K.add(e((s * .062, y - .034, .080), (.040, .034, .032)), SKIN, .035); K.add(e((s * .119, y - .014, -.005), (.018, .034, .026)), SKIN, .012)  # cheeks, ears
        K.cut(e((s * .046, y + .008, .120), (.028, .023, .018)), .024); K.add(e((s * .046, y + .008, .086), (.0265, .0225, .0215)), SKIN, .003)  # sockets, eyeballs
        K.add(K.cap((s * .020, y + .041, .104), (s * .074, y + .038, .088), .0060, .0050), SKIN, .016); K.add(K.cap((s * .028, y - .012, .105), (s * .066, y - .010, .093), .0050, .0045), SKIN, .012)  # soft brows, lower lids
    K.add(e((0, y - .022, .110 if girl else .114), (.0135 if girl else .0185, .0115 if girl else .0155, .0145 if girl else .0170)), SKIN, .018); K.add(K.cap((0, y + .012, .104), (0, y - .014, .110 if girl else .114), .006 if girl else .008, .007 if girl else .010), SKIN, .016)
    K.add(e((0, y - .049, .099), (.031, .009, .013)), SKIN, .018); K.add(e((0, y - .066, .097), (.025, .009, .013)), SKIN, .016)  # lips
    # (the line between them, with its corners up, is drawn by the page: alux.ts)
def kin():
    B = Clay((-.29, -.01, -.17), (.29, .60, .19)); e, c = B.ell, B.cap
    for s in (-1, 1):
        B.add(c((s * .068, .23, 0), (s * .082, .055, .0), .052, .036), SKIN, .02); B.add(e((s * .092, .025, .035), (.036, .026, .062)), SKIN, .02); [B.add(e((s * .092 + (j - 1.5) * .017, .014, .090 - abs(j - 1.) * .004), (.0095, .010, .013)), SKIN, .006) for j in range(4)]
        B.add(c((s * .062, .27, 0), (s * .076, .165, .004), .074, .072), SHORT, .02); B.add(B.tor((s * .076, .160, .004), .064, .0085), SHORT, .008)
        B.add(c((s * .135, .455, 0), (s * .222, .355, -.022), .046, .037), SHIRT, .025); B.add(B.tor((s * .186, .394, -.013), .030, .012), SHIRT, .02); B.add(c((s * .200, .378, -.016), (s * .236, .335, -.022), .031, .029), SKIN, .01); B.add(c((s * .236, .335, -.022), (s * .148, .272, .055), .029, .023), SKIN, .015); B.add(e((s * .128, .262, .066), (.032, .026, .026)), SKIN, .012); [B.add(c((s * (.120 - j * .010), .262 - j * .009, .088), (s * (.100 - j * .008), .250 - j * .009, .094), .0085, .0075), SKIN, .004) for j in range(4)]
    B.add(e((0, .375, .0), (.128, .150, .094)), SHIRT, .03); B.add(e((0, .305, .018), (.126, .085, .100)), SHIRT, .03); B.add(e((0, .47, 0), (.135, .05, .070)), SHIRT, .03); B.add(c((0, .48, 0), (0, .56, .004), .047, .044), SKIN, .02)
    for s in (-1, 1): B.add(B.ell((s * .040, .492, .060), (.036, .010, .022), rot(2, s * .5) @ rot(0, .5)), SHIRT, .006)
    [B.add(e((0, .44 - j * .052, .098 + .012 * (j > 1)), (.0075, .0075, .006)), SHORT, .002) for j in range(4)]; B.cut(np.where(B.p[..., 2] > 0, np.abs(B.p[..., 0]) - .0018, 9.) + np.maximum(B.p[..., 1] - .47, 0), .004)
    [B.add(e((.070 * np.sin(a), .505 - .018 * np.cos(a) - .006, .012 + .066 * np.cos(a)), (.0105,) * 3), JADE, .002) for a in np.linspace(-1.5, 1.5, 9)]
    H = Clay((-.29, .52, -.29), (.29, .92, .29), .0046); y = .675; face(H, y, False)
    for j in range(26): a = j / 26 * 6.283 + .2; r = .108; H.add(H.cap((np.sin(a) * r, y + .055, -np.cos(a) * r), (np.sin(a) * (r + .016), y + (.0 if np.cos(a) > -.35 else .042) - .02 * (j % 3), -np.cos(a) * (r + .014)), .017, .009), DARK, .012) if np.cos(a) > -.62 else None
    q = H.p - np.array([0, y + .070, 0]); R = np.hypot(q[..., 0], q[..., 2]); droop = q[..., 1] + .55 * np.maximum(R - .11, 0) ** 1.5 * 1.1 - .012 * np.sin(np.arctan2(q[..., 0], q[..., 2]) * 3 + 1); brim = np.maximum(np.abs(droop) - .0082, R - .262); H.add(brim, STRAW, .006); crown = H.ell((0, y + .085, 0), (.119, .112, .119)); H.add(np.maximum(crown, -(q[..., 1])), STRAW, .010); H.cut(H.ell((0, y + .215, .0), (.030, .034, .085)), .03); H.add(np.maximum(np.maximum(np.abs(np.hypot(R, 0) - .1195) - .0045, np.abs(q[..., 1] - .026) - .017), 0 * R - 1), BAND, .003)
    return B.mesh(15000), H.mesh(21000), .60
def nikte():
    # (0 is the rail she sits on)
    B = Clay((-.22, -.36, -.16), (.22, .34, .30)); e, c = B.ell, B.cap
    for s in (-1, 1): B.add(c((s * .056, -.110, .185), (s * .056, -.258, .172), .037, .033), SKIN, .02); B.add(e((s * .058, -.274, .196), (.033, .027, .056)), SKIN, .03); [B.add(e((s * .058 + (j - 1.5) * .0150, -.284, .246 - .004 * abs(j - 1.)), (.0088, .0092, .0115)), SKIN, .006) for j in range(4)]
    B.add(c((0, .035, -.01), (0, .030, .135), .100, .092), TEAL, .04); q = B.p; a = np.arctan2(q[..., 0], q[..., 2] - .10); skirt = np.maximum(np.maximum(np.hypot(q[..., 0] * .92, (q[..., 2] - .105)) - (.128 + .10 * np.clip(.03 - q[..., 1], 0, .3) + .0055 * np.sin(a * 15)), q[..., 1] - .055), -.205 - q[..., 1] + .004 * np.sin(a * 15)); B.add(skirt, TEAL, .03); B.cut(np.maximum(np.hypot(q[..., 0], q[..., 2] - .115) - .105, q[..., 1] + .10), .01); B.add(B.tor((0, .085, -.004), .083, .014), TEAL, .01)
    B.add(e((0, .155, -.005), (.093, .105, .072)), YEL, .02); B.add(e((0, .225, -.006), (.108, .045, .060)), YEL, .03); B.add(c((0, .245, 0), (0, .315, .004), .036, .034), SKIN, .015)
    for s in (-1, 1): B.add(c((s * .105, .222, 0), (s * .142, .150, .010), .040, .042), YEL, .02); B.add(B.tor((s * .143, .146, .010), .033, .009), YEL, .012); B.add(c((s * .143, .140, .012), (s * .150, .085, .040), .027, .024), SKIN, .01); B.add(c((s * .150, .085, .040), (s * .030, .072, .150), .024, .018), SKIN, .015); B.add(e((s * .020, .072, .160), (.030, .017, .020)), SKIN, .01)
    for j in range(15): t = (j - 7) / 7; B.add(e((t * .088, .222 - .030 * (1 - t * t), .060 * (1 - .55 * t * t) + .004), (.0095, .0095, .007)), (RED, JADE, GOLD)[j % 3], .002)
    H = Clay((-.17, .23, -.20), (.18, .58, .19), .0040); y = .425; face(H, y, True); e, c = H.ell, H.cap
    H.add(np.maximum(e((0, y + .018, -.012), (.128, .130, .122)), -(H.p[..., 1] - y - .062 + .9 * np.maximum(-(H.p[..., 2] - .05), 0) * 1.4 - .25 * np.abs(H.p[..., 0]))), DARK, .012); H.add(H.cap((-.10, y + .06, .055), (-.114, y - .045, .04), .012, .005), DARK, .012); H.add(H.cap((.10, y + .06, .055), (.118, y - .05, .035), .012, .005), DARK, .012)
    pr = np.array([-.098, y - .055, -.03]);  # the plait over her shoulder (her left in the portrait: seen on the left)
    for j in range(9): t = j / 8; o = np.array([-.108 - .012 * np.sin(t * 3), y - .075 - t * .155 if False else y - .07 - t * .115, -.02 + .10 * np.sin(min(1, t * 1.6) * 1.57)]); H.add(e(o, (.021 - .006 * t, .016, .019 - .005 * t), rot(2, .6 * (-1) ** j)), DARK, .007)
    H.add(e(o + [0, -.014, .0], (.012, .007, .012)), GOLD, .003)
    f = np.array([-.108, y + .052, .062]); T = rot(1, -.85)
    for j in range(5): a = j / 5 * 6.283; H.add(e(f + T @ np.array([np.cos(a) * .024, np.sin(a) * .024, .006]), (.018, .018, .0052), T @ rot(2, a)), PETAL, .003)
    H.add(e(f + T @ np.array([0, 0, .010]), (.008,) * 3), GOLD, .003); [H.add(e((s * .122, y - .055, .004), (.0095,) * 3), GOLD, .003) for s in (-1, 1)]
    return B.mesh(15000), H.mesh(20000), .345
if __name__ == "__main__":
    info, arr = {"parts": []}, {}
    for nm, (b, h, neck) in (("kin", kin()), ("nikte", nikte())):
        for part, (v, n, c, f) in (("body", b), ("head", h)):
            k = f"{nm}-{part}"; F = pack.walk(f); r = F.ravel(); _, first = np.unique(r, return_index=True); order = r[np.sort(first)]; m = np.full(len(v), -1); m[order] = np.arange(len(order)); F = m[F]; v, n, c = v[order], n[order], c[order]; q = np.round(v * 4000).astype(np.int32); idx = F.ravel(); high = np.maximum.accumulate(np.concatenate([[-1], idx]))[:-1] + 1; back = (high - idx).astype(np.int32); print(k, len(v), len(F))
            info["parts"].append({"name": k, "n": len(v), "neck": neck}); arr.update({k + "/p": np.concatenate([pack.split(pack.delta(q[:, j])) for j in range(3)]), k + "/n": pack.delta(pack.octa(n)).astype(np.int8).T.ravel(), k + "/c": pack.delta(np.round(np.sqrt(c) * 63)).astype(np.int8).T.ravel(), k + "/ilo": (back & 255).astype(np.uint8), k + "/ihi": (back >> 8).astype(np.uint16)})
    pack.OUT = sys.argv[1]; pack.write("grotto-alux.bin", info, arr)
