"""The skin everybody of the cast shares, painted once on the half body of cast.py: colour (skin.webp), what lies in it for
one or the other (marks.webp: lips, beard, spots), pores and creases (relief.webp), the lines of age (lines.webp). The page
gives each their own tone, lips, stubble and lines (src/game/real/cast/body.ts).
python3 skin_cast.py WORK_DIR OUT_DIR [size]"""
import bpy, numpy as np, sys, math, cv2
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
from PIL import Image
import face_shape as FS
from scipy.interpolate import PchipInterpolator
W, OUT = sys.argv[1:3]; S = int(sys.argv[3]) if len(sys.argv) > 3 else 2048; Z = np.load(W + "/template.npz"); V, F, FT, UV, WB = (Z[k] for k in ("V", "F", "FT", "UV", "WB")); BN = __import__("mocap").BONES + [f"{f}_0{i}_{s}" for s in "lr" for f in ("thumb", "index", "middle", "ring", "pinky") for i in (1, 2)]
# ---- the soft shade in nostrils, lids, ears, between fingers
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 64; zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)
def mesh(n, v, f): me = bpy.data.meshes.new(n); me.from_pydata([tuple(x) for x in v], [], [list(dict.fromkeys(int(i) for i in q)) for q in f]); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
# (the whole body, so that nothing is dark along its middle; the right half's picture lies outside the sheet)
MI = __import__("scipy.spatial", fromlist=["x"]).cKDTree(V[:13380]).query(V[:13380] * [-1, 1, 1])[1]; q1 = [list(dict.fromkeys(q.tolist())) for q in F]; t1 = [UV[t[:len(q)]] for q, t in zip(q1, FT)]; q2 = [[int(MI[i]) for i in q][::-1] for q in q1]; t2 = [t[::-1] + [3, 0] for t in t1]
o = mesh("skin", zup(V), q1 + q2); l = o.data.uv_layers.new(name="u"); l.data.foreach_set("uv", np.concatenate(t1 + t2).ravel())
for n in ("helper-l-eye", "helper-r-eye"): mesh(n, zup(V), [q for q, g in zip(BASE_F, BASE_G) if g == n])
m = bpy.data.materials.new("m"); m.use_nodes = True; i = m.node_tree.nodes.new("ShaderNodeTexImage"); A2 = S // 2; im = bpy.data.images.new("ao", A2, A2, float_buffer=True, is_data=True); i.image = im; m.node_tree.nodes.active = i; o.data.materials.append(m); md = o.modifiers.new("s", "SUBSURF"); md.levels = md.render_levels = 1
w = bpy.data.worlds.new("w"); sc.world = w; w.light_settings.distance = .035; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.bake(type="AO", margin=6); a = np.empty(A2 * A2 * 4, np.float32); im.pixels.foreach_get(a); AO = cv2.resize(cv2.GaussianBlur(a.reshape(A2, A2, 4)[..., 0], (0, 0), 1.1), (S, S), interpolation=cv2.INTER_CUBIC)
# ---- where every point of the picture is on the body
col = lambda *n: WB[:, [i for i, b in enumerate(BN) if b.split("_")[0] in n]].sum(1); FI = ("thumb", "index", "middle", "ring", "pinky"); head = col("head"); mag = lambda *n: np.linalg.norm(sum(target(x) for x in n), axis=1)
lid = np.clip(mag("expression/units/caucasian/eye-left-closure") / .05, 0, 1); ear = np.clip(mag("ears/l-ear-scale-incr") / .1, 0, 1); up_ = np.clip(mag("mouth/mouth-upperlip-volume-incr") / .09, 0, 1); lo_ = np.clip(mag("mouth/mouth-lowerlip-volume-incr") / .09, 0, 1); eye2 = np.clip(mag("eyes/l-eye-eyefold-down") / .06, 0, 1); bag = np.clip(mag("eyes/l-eye-bag-incr") / .06, 0, 1)
wet, crs = np.zeros(len(V)), np.zeros(len(V)); wet[np.array(FS.LIDS[0])] = 1; wet[FS.INSIDE] = 1; wet[np.array(FS.LIDS[1])] = .55; crs[[FS.SPOKES[j][6] for j in (24, 25, 26, 27, 0, 1, 2, 3, 4, 5)]] = 1; crs[[FS.SPOKES[j][6] for j in (23, 6)]] = .4; under = np.zeros(len(V)); under[[FS.SPOKES[j][6] for j in range(11, 20)]] = 1
att = np.stack([head, lid, ear, col("hand", *FI), col("calf", "foot", "ball"), up_, lo_, eye2, bag, wet, crs, under], 1); NA = att.shape[1]; pos = np.zeros((S, S, 3), np.float32); A = np.zeros((S, S, NA), np.float32); hit = np.zeros((S, S), bool); T = UV * S - .5; M = np.zeros((S, S), np.uint8)
par = {}
def root(a):
    while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
    return a
for t in FT:
    for x in t[1:]: par[root(x)] = root(t[0])
size = {}
for t in FT: size[root(t[0])] = size.get(root(t[0]), 0) + 1
hf = [head[q].mean() for q in F]; LAB = [0 if h > .5 and size[root(t[0])] > 600 else 1 if h > .5 else 2 if size[root(t[0])] < 60 else 0 for h, t in zip(hf, FT)]  # 1 inside the mouth, 2 nails
for q, t, lab in zip(F, FT, LAB):
    for tri in ((0, 1, 2), (0, 2, 3)):
        p = T[t[list(tri)]]; x0, y0 = np.maximum(0, np.floor(p.min(0) - 1.5).astype(int)); x1, y1 = np.minimum(S - 1, np.ceil(p.max(0) + 1.5).astype(int)); d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b = ((gx - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (gy - p[0, 1])) / d; c = ((p[1, 0] - p[0, 0]) * (gy - p[0, 1]) - (gx - p[0, 0]) * (p[1, 1] - p[0, 1])) / d; e = 1.2 / max(1, math.sqrt(abs(d))); ok = (b >= -e) & (c >= -e) & (b + c <= 1 + e); ins = (b >= 0) & (c >= 0) & (b + c <= 1); ok &= ins | ~hit[gy, gx]
        if not ok.any(): continue
        b, c = b[ok, None], c[ok, None]; k = q[list(tri)]; pos[gy[ok], gx[ok]] = V[k[0]] * (1 - b - c) + V[k[1]] * b + V[k[2]] * c; A[gy[ok], gx[ok]] = att[k[0]] * (1 - b - c) + att[k[1]] * b + att[k[2]] * c; hit[gy[ins], gx[ins]] = True; M[gy[ok], gx[ok]] = lab
hw, lid, ear, hand, foot, up_, lo_, fold, bag, wet, crs, under = [A[..., i] for i in range(NA)]; X, Y, Zz = pos[..., 0], pos[..., 1], pos[..., 2]
def noise3(p, f, seed): r = np.random.RandomState(seed).rand(64, 64, 64).astype(np.float32); q = p * f + 100.3; i = np.floor(q).astype(int); t = (q - i).astype(np.float32); t = t * t * (3 - 2 * t); g = lambda a, b, c: r[(i[..., 0] + a) & 63, (i[..., 1] + b) & 63, (i[..., 2] + c) & 63]; L = lambda a, b, t: a + (b - a) * t; return L(L(L(g(0, 0, 0), g(1, 0, 0), t[..., 0]), L(g(0, 1, 0), g(1, 1, 0), t[..., 0]), t[..., 1]), L(L(g(0, 0, 1), g(1, 0, 1), t[..., 0]), L(g(0, 1, 1), g(1, 1, 1), t[..., 0]), t[..., 1]), t[..., 2])
def cells(p, f, seed):
    """How near the middle of its own little cell each point is: pores."""
    r = np.random.RandomState(seed).rand(64, 64, 64, 3).astype(np.float32); q = p * f + 100.3; i = np.floor(q).astype(int); d = np.full(q.shape[:-1], 9, np.float32)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1): j = i + [a, b, c]; o = j + r[j[..., 0] & 63, j[..., 1] & 63, j[..., 2] & 63]; d = np.minimum(d, ((q - o) ** 2).sum(-1))
    return np.sqrt(d)
fb = lambda f, n, s: sum(noise3(pos, f * 2 ** i, s + i) * .5 ** i for i in range(n)) / sum(.5 ** i for i in range(n)); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); d3 = lambda c, r: np.exp(-(((pos - np.array(c)) / np.array(r)) ** 2).sum(-1))
eC = V[group("helper-l-eye")].mean(0); ey = eC[1]; HC = Z["hc"]; mo = Z["m_open"][:13380]; mid = np.where((np.abs(V[:13380, 0]) < .004) & (V[:13380, 1] < ey - .045) & (V[:13380, 1] > ey - .105) & (V[:13380, 2] > V[:13380][(np.abs(V[:13380, 0]) < .004) & (V[:13380, 1] < ey - .045) & (V[:13380, 1] > ey - .1)][:, 2].max() - .022))[0]; lw = mo[mid, 1] < mo[mid, 1].min() * .55; my = (V[mid[~lw], 1].min() + V[mid[lw], 1].max()) / 2; mz = V[mid, 2].max(); nose = V[np.argmax(np.where((np.arange(len(V)) < 13380) & (np.abs(V[:, 0]) < .03) & (V[:, 1] > my + .012) & (V[:, 1] < ey), V[:, 2], 0))]
inn = np.unique(F[np.array(LAB) == 1]); out_ = np.unique(F[(np.array(LAB) == 0) & (head[F].mean(1) > .5)]); ring = np.intersect1d(inn, out_); ring = ring[V[ring, 1] < ey - .04]; A_ = FS.at(V); mx = A_[291][0]; my = A_[[13, 14], 1].mean(); print("ring", len(ring), V[ring].min(0).round(4), V[ring].max(0).round(4)); print("eye", eC.round(4), "mouth", round(my, 4), round(mx, 4), round(mz, 4), "nose", nose.round(4))
face = hw * ss(HC[2] - .02, HC[2] + .02, Zz); big, md, fine = fb(16, 4, 10), fb(70, 4, 20), fb(380, 3, 30)
# ---- colour
C = np.ones((S, S, 3), np.float32) * np.array([.740, .535, .410], np.float32); mul = lambda k, c: C.__imul__(1 + (np.array(c, np.float32) - 1) * k[..., None]); C *= (.93 + .10 * big + .10 * (md - .5) + .07 * (fine - .5))[..., None]; mul((md - .5) * 1.3, [1.03, .95, .93])
flush = d3(nose, [.018, .016, .03]) * .75 + d3([.045, ey - .036, nose[2] - .034], [.027, .020, .035]) * .8 + ear * .45 + d3([0, my - .036, nose[2] - .02], [.018, .012, .03]) * .25; mul(np.clip(flush, 0, 1), [1.03, .87, .84])
mul(np.clip(d3(eC + [0, -.003, .01], [.023, .014, .03]) * .9, 0, 1), [.90, .83, .82]); mul(np.clip(d3(eC + [-.012, -.010, .012], [.010, .007, .03]), 0, 1), [.92, .86, .86]); mul(d3([0, ey + .045, nose[2] - .02], [.06, .025, .05]), [1.05, 1.04, 1.01]); mul(face * ss(ey - .07, ey - .09, Y) * .5, [.97, .95, .93])
kn = sum(d3(Z["J"][BN.index(f"{f}_0{i}_l")], [.008, .008, .010]) for f in FI[1:] for i in (1, 2)); mul(np.clip(kn, 0, 1) * hand, [.95, .82, .78]); mul(hand * ss(.5, .8, md) * .4, [.97, .88, .85]); mul(np.clip(lid * .75, 0, 1) * hw, [.90, .80, .78])
C[M == 1] = [.32, .11, .10]; C[M == 2] = C[M == 2] * [1.10, 1.02, 1.04]; mul(1 - np.clip(AO, 0, 1), [.55, .36, .30])
# ---- the lids: a wet pink edge, a fold above, a soft one below
mul(np.clip(wet, 0, 1) ** 1.5 * hw, [1.0, .74, .70]); mul(np.clip(crs, 0, 1) ** 1.6 * .75, [.78, .66, .62]); mul(np.clip(under, 0, 1) * .5, [.92, .84, .82])
# ---- lips
line_ = lambda I: (lambda q: PchipInterpolator(np.r_[-q[1, 0], q[:, 0]], np.r_[q[1, 1], q[:, 1]], extrapolate=True))(A_[I][np.argsort(A_[I][:, 0])]); hx = np.clip(X, 0, mx); half_ = lambda L: [i for i in L if A_[i][0] > -1e-5]; seam_ = (line_(half_(FS.UPI))(np.clip(X, 0, A_[308][0])) + line_(half_(FS.LOI))(np.clip(X, 0, A_[308][0]))) / 2; yl = seam_ + (A_[291][1] - seam_) * ss(A_[308][0] * .92, mx, X); e = Y - yl; hu = np.maximum(line_(half_(FS.UPO))(hx) - yl, 0) + .0002 - .0007 * np.exp(-(X / .0026) ** 2); hl = np.maximum(yl - line_(half_(FS.LOO))(hx), 0) + .0002; lipm = ss(-.0010, .0011, np.minimum(hu - e, hl + e) + (md - .5) * .0012) * (Zz > mz - .040) * (M == 0) * hw * (X < mx + .001)
mul(lipm, [.90, .69, .69]); C *= (1 + lipm * (.16 * (md - .5) + .10 * (fine - .5)))[..., None]; seam = np.exp(-(e / .0009) ** 2) * (X < mx + .002) * (Zz > mz - .036) * hw * (M == 0); mul(seam * .85, [.50, .36, .34]); rim = np.exp(-(((np.minimum(hu - e, hl + e) + .0007) / .0008) ** 2)) * (X < mx) * (Zz > mz - .034) * hw * (1 - seam); C *= (1 + rim * .045)[..., None]
# ---- what only some have: lips to paint, beard, spots
beard = np.clip(face * ss(ey - .042, ey - .066, Y + .010 * ss(.03, .06, X)) * (1 - np.clip(lipm * 1.4 + d3([0, my + .001, mz], [.026, .0095, .03]) * .55, 0, 1)) * (1 - .92 * d3([.044, ey - .042, nose[2] - .03], [.022, .021, .03])) + hw * (1 - face) * ss(my + .034, my + .004, Y) * ss(-.03, .01, Zz) * ss(.084, .072, X), 0, 1) * ss(my - .088, my - .060, Y); beard *= 1 - .55 * d3([.010, my - .017, mz], [.006, .006, .02])
fr = ss(.78, .90, noise3(pos, 300, 70)) * ss(.42, .68, noise3(pos, 80, 71)) * np.clip(face * np.clip(d3([.040, ey - .030, nose[2] - .03], [.034, .020, .04]) + d3(nose + [0, .012, 0], [.02, .02, .03]) + .18, 0, 1), 0, 1); spots = np.zeros((S, S), np.float32); rs = np.random.RandomState(4); hs = np.where((head[:13380] > .5) & (V[:13380, 0] > .01) & (V[:13380, 2] > HC[2] - .03))[0]; ha = np.where((col("hand", "lowerarm")[:13380] > .5) & (V[:13380, 0] > 0))[0]
for n in range(64): c = V[rs.choice(hs if n < 34 else ha)]; r = rs.uniform(.0010, .0034); spots = np.maximum(spots, np.exp(-(((pos - c) ** 2).sum(-1) / r ** 2) ** 2) * rs.uniform(.3, .9) * (.6 + .8 * fine))
marks = np.stack([lipm, beard, np.clip(np.maximum(fr * .0 + spots, 0), 0, 1)], -1)
# ---- relief: pores, creases of lips, lids, knuckles
por = cells(pos, 620, 3); por2 = cells(pos, 1150, 5); zone = np.clip(face * (d3(nose + [0, .004, -.01], [.022, .022, .04]) + d3([.030, ey - .036, nose[2] - .02], [.022, .022, .04]) + d3([0, ey + .05, nose[2] - .02], [.05, .028, .05]) * .5 + d3([0, my - .035, mz], [.02, .014, .03]) * .6), 0, 1)
H = .5 + .05 * (fine - .5) + .10 * (noise3(pos, 1100, 90) - .5) - .16 * ss(.42, .10, por) * (.25 + .75 * zone) - .07 * ss(.45, .12, por2) + .05 * (md - .5); H = H - .13 * np.abs(np.sin(X * 2500 + 2.2 * (md - .5) * 6 + e * 90 * np.sign(X - .002))) ** 4 * lipm - .10 * seam + .06 * rim
fl = lambda d, w, k: -k * np.exp(-(d / w) ** 2)
j = {f: Z["J"][BN.index(f"{f}_02_l")] for f in FI[1:]}; ax = {f: (lambda d: d / np.linalg.norm(d))(Z["J"][BN.index(f"{f}_02_l")] - Z["J"][BN.index(f"{f}_01_l")]) for f in FI[1:]}
for f in FI[1:]:
    for b, r in ((f"{f}_02_l", .010), (f"{f}_01_l", .012)): d = (pos - Z["J"][BN.index(b)]); t = d @ ax[f].astype(np.float32); near = np.exp(-(np.linalg.norm(d, axis=-1) / r) ** 4) * hand; H += near * fl(np.abs(np.sin(t * 900 + (md - .5) * 5)), .5, .12)
H += fl(1 - np.clip(crs, 0, 1), .55, .30) + fl(1 - np.clip(under, 0, 1), .6, .08)
# ---- the lines of age, on the half face
R = .088; zc = V[:13380][head[:13380] > .9][:, 2].mean() - .01; uu = np.arctan2(X, Zz - zc) * R; wob = (fb(60, 3, 95) - .5) * .007; L = np.zeros((S, S), np.float32); ang = lambda x, z: math.atan2(x, z - zc) * R
def line(pts, w, k, only=None):
    global L; pts = np.array(pts, np.float32); n = len(pts); d = np.full((S, S), 9, np.float32); al = np.zeros((S, S), np.float32); q0, q1 = uu + wob, Y + wob * .7
    for i in range(n - 1): a, b = pts[i], pts[i + 1]; ee = b - a; t = np.clip(((q0 - a[0]) * ee[0] + (q1 - a[1]) * ee[1]) / (ee @ ee), 0, 1); dd = np.hypot(q0 - a[0] - ee[0] * t, q1 - a[1] - ee[1] * t); al = np.where(dd < d, (i + t) / (n - 1), al); d = np.minimum(d, dd)
    f = np.sin(np.clip(al, .02, .98) * np.pi) ** .6 * (face if only is None else only); L = L - k * np.exp(-(d / w) ** 2) * f + k * .30 * np.exp(-((d - w * 2) / (w * 1.2)) ** 2) * f
eb = ey + .021; ex = ang(eC[0], eC[2] + .01); ox = ex + .019
for i, y in enumerate((eb + .014, eb + .0235, eb + .033, eb + .043)): line([(-.031, y + .0035), (0, y - .001 - .002 * (i % 2)), (.031, y + .0035), (.055 - .003 * i, y - .004)], .00115, .30 - .035 * i)
for dx, dy, l in ((.004, .006, .017), (.005, .001, .021), (.005, -.004, .021), (.003, -.009, .018), (0, -.0135, .014)): line([(ox + dx, ey + dy * .6), (ox + dx + l * .55, ey + dy * 1.25), (ox + dx + l, ey + dy * 2.1)], .0006, .40)
line([(.0085, eb + .004), (.0065, eb - .006), (.008, eb + .014)], .0008, .22)
for dy, kk in ((-.0135, .34), (-.0195, .30), (-.024, .18)): line([(ex - .0165, ey + dy * .72), (ex, ey + dy), (ex + .017, ey + dy * .75)], .0008, kk)
line([(.0165, nose[1] + .004), (.0270, my + .021), (.0350, my + .006), (.0370, my - .008)], .0018, .62); line([(.0285, my - .001), (.0300, my - .014), (.0265, my - .028)], .0013, .30)
for x0 in (.004, .009, .0145, .020): line([(x0, my + .009), (x0 * 1.06, my + .0155)], .0006, .16)
for dy in (.058, .073, .09): line([(-.03, my - dy - .003), (.03, my - dy - .003), (.09, my - dy + .012)], .0012, .30, only=ss(-.02, .03, Zz) * (Y < my - .045))
L = L - .10 * ss(.55, .75, fb(300, 2, 99)) * face * np.clip(d3([.05, ey - .04, nose[2] - .03], [.03, .03, .05]), 0, 1)
def grow(a, h, n=10):
    a, h = a.copy().astype(np.float32), h.copy()
    for _ in range(n): w = cv2.blur(h.astype(np.float32), (3, 3)); g = cv2.blur(a * (h[..., None] if a.ndim == 3 else h).astype(np.float32), (3, 3)); new = (~h) & (w > 0); a[new] = (g[new].T / w[new]).T; h |= new
    a[~h] = np.median(a[hit], axis=0); return a
sv = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[::-1]); c, mk, h, ln = sv(grow(C, hit)), sv(grow(marks, hit)), sv(grow(H, hit)), sv(grow(L * .5 + .5, hit)); P = lambda i, n, s, q: i.resize((s, s), Image.LANCZOS).save(f"{OUT}/{n}.webp", quality=q, method=6)
P(c, "skin", S, 84); P(c, "skin-s", 1024, 80); P(mk, "marks", 1024, 72); P(h, "relief", S, 62); P(h, "relief-s", 1024, 55); P(ln, "lines", 1024, 70)
np.save(W + "/mean.npy", (lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4))(np.median(C[(face > .9) & hit & (np.abs(Y - (ey + .045)) < .015)], axis=0))); print("mean", np.load(W + "/mean.npy")); c.resize((1000, 1000)).save(W + "/skin.png"); mk.resize((1000, 1000)).save(W + "/marks.png"); sv(grow(H + L * .5, hit)).resize((1400, 1400)).save(W + "/relief.png")
