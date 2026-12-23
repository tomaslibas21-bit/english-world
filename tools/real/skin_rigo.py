"""Paints Don Rigo's skin from where each point of it is on him: tan, flushed cheeks and nose, grey stubble, sun spots,
lips, and the folds and lines of a man of sixty as a height picture. python3 skin_rigo.py rigo.npz real-dir size"""
import bpy, numpy as np, sys, math, time, cv2
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
Z = np.load(sys.argv[1]); U = np.load(sys.argv[1].replace("rigo.npz", "skin-uv.npz")); S = int(sys.argv[3]); V, F, FT, UV = Z["V"], U["F"], U["FT"], U["UV"]
# ---- the soft shade in his folds (worked out by Blender, with the cap's brim over him)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 48; zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)
def mesh(n, v, f): me = bpy.data.meshes.new(n); me.from_pydata([tuple(x) for x in v], [], [list(q) for q in f]); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
o = mesh("skin", zup(V), F); l = o.data.uv_layers.new(name="u"); l.data.foreach_set("uv", UV[FT].reshape(-1)); used = np.unique(F)
for n, k in (("helper-l-eye", 0), ("helper-r-eye", 0), ("helper-upper-teeth", 0), ("helper-lower-teeth", 0)): mesh(n, zup(V), [q for q, g in zip(BASE_F, BASE_G) if g == n])
mesh("shirt", zup(Z["shirt_v"]), [list(dict.fromkeys(q.tolist())) for q in Z["shirt_f"]]); m = bpy.data.materials.new("m"); m.use_nodes = True; i = m.node_tree.nodes.new("ShaderNodeTexImage"); im = bpy.data.images.new("ao", S // 2, S // 2, float_buffer=True, is_data=True); i.image = im; m.node_tree.nodes.active = i; o.data.materials.append(m); md = o.modifiers.new("s", "SUBSURF"); md.levels = md.render_levels = 1
w = bpy.data.worlds.new("w"); sc.world = w; w.light_settings.distance = 0.12; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.bake(type="AO", margin=6); a = np.empty((S // 2) ** 2 * 4, np.float32); im.pixels.foreach_get(a); AO = cv2.resize(cv2.GaussianBlur(a.reshape(S // 2, S // 2, 4)[..., 0], (0, 0), 1.2), (S, S), interpolation=cv2.INTER_CUBIC)
# ---- where every texel is on him
pos = np.zeros((S, S, 3), np.float32); hit = np.zeros((S, S), bool); extra = {}
lipU, lipL = target("mouth/mouth-upperlip-volume-incr"), target("mouth/mouth-lowerlip-volume-incr"); lip = np.linalg.norm(lipU, axis=1) + np.linalg.norm(lipL, axis=1); lip = np.clip(lip / np.percentile(lip[lip > 0], 80), 0, 1); ear = np.clip(np.linalg.norm(target("ears/l-ear-scale-incr") + target("ears/r-ear-scale-incr"), axis=1) / 0.1, 0, 1); lid = np.clip(np.linalg.norm(target("expression/units/caucasian/eye-left-closure") + target("expression/units/caucasian/eye-right-closure"), axis=1) / 0.05, 0, 1); hand = (Z["W"][:, [i for i, n in enumerate(Z["names"]) if n.split("_")[0] in ("hand", "index", "middle", "ring", "pinky", "thumb")]]).sum(1); headw = Z["W"][:, list(Z["names"]).index("head")]
ISL = np.array([1 if BASE_VT[t][:, 0].min() > .752 and BASE_VT[t][:, 1].max() < .16 else 2 if BASE_VT[t][:, 0].max() < .15 and .5 < BASE_VT[t][:, 1].mean() < .7 else 0 for t in FT]); M = np.zeros((S, S), np.uint8)
att = np.stack([lip, ear, lid, hand, headw], 1); A = np.zeros((S, S, 5), np.float32); T = UV * S - 0.5; t0 = time.time()
for q, t, lab in zip(F, FT, ISL):
    for tri in ((0, 1, 2), (0, 2, 3)):
        p = T[t[list(tri)]]; x0, y0 = np.floor(p.min(0) - 1.5).astype(int); x1, y1 = np.ceil(p.max(0) + 1.5).astype(int); x0, y0, x1, y1 = max(0, x0), max(0, y0), min(S - 1, x1), min(S - 1, y1); d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b = ((gx - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (gy - p[0, 1])) / d; c = ((p[1, 0] - p[0, 0]) * (gy - p[0, 1]) - (gx - p[0, 0]) * (p[1, 1] - p[0, 1])) / d; e = 1.2 / max(1, math.sqrt(abs(d))); ok = (b >= -e) & (c >= -e) & (b + c <= 1 + e); inside = (b >= 0) & (c >= 0) & (b + c <= 1); ok &= inside | ~hit[gy, gx]
        if not ok.any(): continue
        b, c = b[ok, None], c[ok, None]; k = q[list(tri)]; pos[gy[ok], gx[ok]] = V[k[0]] * (1 - b - c) + V[k[1]] * b + V[k[2]] * c; A[gy[ok], gx[ok]] = att[k[0]] * (1 - b - c) + att[k[1]] * b + att[k[2]] * c; hit[gy[inside], gx[inside]] = True; M[gy[ok], gx[ok]] = lab
print("placed", round(time.time() - t0), "s"); lip, ear, lid, hand, hw = [A[..., i] for i in range(5)]; X, Y, Zz = pos[..., 0], pos[..., 1], pos[..., 2]
rs = np.random.RandomState(4)
def noise3(p, f, seed):  # smooth 3-d value noise, so nothing breaks at the sheet's seams
    r = np.random.RandomState(seed).rand(64, 64, 64).astype(np.float32); q = p * f + 100.3; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); g = lambda a, b, c: r[(i[..., 0] + a) & 63, (i[..., 1] + b) & 63, (i[..., 2] + c) & 63]; L = lambda a, b, t: a + (b - a) * t
    return L(L(L(g(0, 0, 0), g(1, 0, 0), t[..., 0]), L(g(0, 1, 0), g(1, 1, 0), t[..., 0]), t[..., 1]), L(L(g(0, 0, 1), g(1, 0, 1), t[..., 0]), L(g(0, 1, 1), g(1, 1, 1), t[..., 0]), t[..., 1]), t[..., 2])
def fbm(f, n, s): a, o, k = 0, 0, 1.0; 
fb = lambda f, n, s: sum(noise3(pos, f * 2 ** i, s + i) * 0.5 ** i for i in range(n)) / sum(0.5 ** i for i in range(n))
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
eyeC = {s: V[group(f"helper-{s}-eye")].mean(0) for s in "lr"}; ey = eyeC["l"][1]; my, mx, mz = 1.4836, .0275, .1474; mv = np.array([0]); nose = V[np.argmax(np.where(np.arange(len(V)) < 13380, V[:, 2] * (np.abs(V[:, 0]) < .03) * (V[:, 1] > my + .012) * (V[:, 1] < ey), 0))]; print("eyes", ey, "mouth", my, mx, "nose", nose)
zc = V[:13380][headw[:13380] > .9][:, 2].mean() - 0.01; R = 0.088; u = np.arctan2(X, Zz - zc) * R; face = hw * ss(zc - .02, zc + .02, Zz)
# ---- colour
C = np.ones((S, S, 3), np.float32) * np.array([0.795, 0.580, 0.432], np.float32); big, mid, fine = fb(22, 4, 10), fb(90, 4, 20), fb(420, 3, 30); wob0 = (fb(260, 3, 97) - .5) * .02; mul = lambda k, c: C.__imul__(1 + (np.array(c, np.float32) - 1) * k[..., None])
C *= (0.93 + 0.14 * big + 0.09 * (mid - .5) + 0.07 * (fine - .5))[..., None]; mul((mid - .5) * 1.2, [1.03, .95, .93]); d3 = lambda c, r: np.exp(-(((pos - np.array(c)) / np.array(r)) ** 2).sum(-1))
flush = d3(nose, [.022, .022, .03]) * 1.0 + sum(d3([k * .049, ey - .036, nose[2] - .035], [.028, .022, .035]) for k in (1, -1)) * .8 + ear * .28 + d3([0, my - .036, nose[2] - .02], [.02, .014, .03]) * .3; mul(np.clip(flush, 0, 1), [1.02, .84, .80])
sock = sum(d3(eyeC[s] + [0, -.004, .01], [.024, .015, .03]) for s in "lr"); mul(np.clip(sock, 0, 1), [.84, .76, .76]); bag = sum(d3(eyeC[s] + [0, -.017, .015], [.019, .006, .03]) for s in "lr"); mul(np.clip(bag, 0, 1), [.90, .84, .84]); mul(d3([0, ey + .045, nose[2] - .02], [.06, .025, .05]), [1.05, 1.04, 1.0])
beard = face * ss(ey - .03, ey - .062, Y) * (1 - ss(.0, 1, d3([0, my, mz], [.03, .012, .03])) * .8) * (1 - .6 * sum(d3([k * .05, ey - .045, nose[2] - .03], [.022, .02, .03]) for k in (1, -1))) + hw * (1 - face) * ss(my + .0, my - .03, Y) * ss(-.02, .02, Zz) * .6; beard = np.clip(beard, 0, 1) * ss(my - .11, my - .07, Y); mul(beard, [.90, .925, .955])
px = 0.36 * 1024 / S if S < 2048 else .18; dots = noise3(pos, 1300, 60); st = ss(.80, .93, dots) * beard; C += st[..., None] * np.array([.10, .12, .13], np.float32); C -= (ss(.80, .93, noise3(pos, 1250, 61)) * beard)[..., None] * np.array([.12, .08, .055], np.float32)
for _ in range(46):  # sun spots
    k = rs.choice(np.where((headw[:13380] > .5) | (hand[:0].size > 0))[0]) if _ < 30 else rs.choice(np.where(Z["W"][:13380, [i for i, n in enumerate(Z["names"]) if n.startswith(("hand", "lowerarm"))]].sum(1) > .5)[0]); r = rs.uniform(.0012, .0042); mul(np.clip(np.exp(-(((pos - V[k]) ** 2).sum(-1) / r ** 2) ** 2) * rs.uniform(.25, .7), 0, 1), [.76, .66, .62])
inner = (M == 1).astype(np.float32); C[M == 2] = [.34, .15, .12]; yl = my + .0037 * np.clip(np.abs(X) / mx, 0, 1.3) ** 2; e = Y - yl; hu = .0082 * np.clip(1 - (X / .0288) ** 2, 0, 1) ** .75 * (1 - .12 * np.exp(-(X / .0035) ** 2)); hl = .0120 * np.clip(1 - (X / .0268) ** 2, 0, 1) ** .7
lipm = ss(-.0010, .0016, np.minimum(hu - e, hl + e) + wob0 * .1) * (Zz > .112) * (M == 0) * hw; lc = np.array([.66, .40, .335], np.float32) * (.86 + .24 * mid + .12 * (fb(160, 3, 80)))[..., None]; C = C * (1 - lipm[..., None] * .82) + lc * lipm[..., None] * .82; C = C * (1 - inner[..., None]) + np.array([.30, .10, .085], np.float32) * inner[..., None]
mul(np.clip(lid * .5, 0, 1) * hw, [.95, .87, .86]); mul(hand * ss(.55, .8, mid) * .5, [.95, .82, .78]); mul(hand, [1.0, .97, .96]); shade = np.clip(AO, 0, 1); mul(1 - shade, [.62, .42, .34])
tl = .2; dy, dz = Y - 1.588, Zz - .040; cv, cw = dy * math.cos(tl) - dz * math.sin(tl), dy * math.sin(tl) + dz * math.cos(tl); ph = np.abs(np.arctan2(X, cw)); low = np.interp(ph, [1.2, 1.45, 1.75, 2.1, 2.6, 3.15], [1.545, 1.528, 1.520, 1.492, 1.478, 1.474]); scalp = hw * ss(1.18, 1.34, ph + (mid - .5) * .3) * ss(low - .004, low + .012, Y + (mid - .5) * .012) * (1 - ss(.0855, .0875, np.abs(X))); C = C * (1 - scalp[..., None] * .62) + np.array([.17, .155, .145], np.float32) * (scalp * .62)[..., None]
# ---- relief: pores, then the lines he laughs and squints with
H = 0.5 + 0.10 * (fine - .5) + 0.16 * (noise3(pos, 900, 90) - .5) * (.5 + .7 * face) - 0.10 * ss(.72, .95, noise3(pos, 620, 91)) * np.clip(face * (d3(nose, [.04, .03, .05]) + .45), 0, 1); wob = (fb(70, 3, 95) - .5) * .0055
def line(pts, w, k, only=face):
    pts = np.array(pts, np.float32); n = len(pts); d = np.full((S, S), 9, np.float32); al = np.zeros((S, S), np.float32); q0, q1 = u + wob, Y + wob * .7
    for i in range(n - 1): a, b = pts[i], pts[i + 1]; e = b - a; t = np.clip(((q0 - a[0]) * e[0] + (q1 - a[1]) * e[1]) / (e @ e), 0, 1); dd = np.hypot(q0 - a[0] - e[0] * t, q1 - a[1] - e[1] * t); al = np.where(dd < d, (i + t) / (n - 1), al); d = np.minimum(d, dd)
    f = np.sin(np.clip(al, 0.02, .98) * np.pi) ** .6 * only; g = np.exp(-(d / w) ** 2) * f; global H; H = H - k * g + k * .32 * np.exp(-((d - w * 2) / (w * 1.2)) ** 2) * f; mul(np.clip(g * k * 1.1, 0, 1), [.80, .68, .62])
eb = ey + .021
for i, y in enumerate((eb + .014, eb + .0235, eb + .033, eb + .043)): line([(-.056 + .004 * i, y - .003), (-.03, y + .003), (0, y - .001 - .002 * (i % 2)), (.031, y + .0035), (.055 - .003 * i, y - .004)], .00115, .21 - .025 * i)
for k in (1, -1):
    ox = k * (abs(math.atan2(eyeC["l"][0], eyeC["l"][2] - zc) * R) + .019)
    for i, (dx, dy, l) in enumerate(((.004, .006, .017), (.005, .001, .021), (.005, -.004, .021), (.003, -.009, .018), (0, -.0135, .014))): line([(ox + k * dx, ey + dy * .6), (ox + k * (dx + l * .55), ey + dy * 1.25), (ox + k * (dx + l), ey + dy * 2.1)], .0006, .30)
    line([(k * .0085, eb + .004), (k * .0065, eb - .006), (k * .008, eb + .014)], .0008, .06); ex = math.atan2(eyeC["l"][0], eyeC["l"][2] - zc) * R
    for j, (dy, kk) in enumerate(((-.0135, .30), (-.0195, .26), (-.024, .16))): line([(k * (ex - .0165), ey + dy * .72), (k * ex, ey + dy), (k * (ex + .017), ey + dy * .75)], .0008, kk)
    line([(k * .0170, nose[1] + .005), (k * .0285, my + .021), (k * .0375, my + .006), (k * .0395, my - .008)], .0018, .44); line([(k * .0290, my - .001), (k * .0305, my - .014), (k * .0270, my - .028)], .0013, .22)
for i, dy in enumerate((.058, .073, .09)): line([(-.09, my - dy + .012), (-.03, my - dy - .003), (.03, my - dy - .003), (.09, my - dy + .012)], .0012, .22, only=hw * 0 + ss(-.02, .03, Zz) * (Y < my - .045))
H = H * (1 - inner * .5); lipl = np.abs(np.sin((X + wob * .3) * 2600)) ** 3 * lipm; H = H - .10 * lipl
def grow(a, h, n=9):
    a = a.copy(); h = h.copy(); k = np.ones((3, 3), np.uint8)
    for _ in range(n): w = cv2.blur(h.astype(np.float32), (3, 3)); f = cv2.blur(a * (h[..., None] if a.ndim == 3 else h).astype(np.float32), (3, 3)); new = (~h) & (w > 0); a[new] = (f[new].T / w[new]).T; h |= new
    return a
C, H = grow(C.astype(np.float32), hit), grow(H.astype(np.float32), hit); C[~hit & (C.sum(-1) > 2.9)] = [.6, .4, .28]; out = sys.argv[2]
im = (np.clip(C, 0, 1) * 255 + .5).astype(np.uint8)[::-1]; hh = (np.clip(H, 0, 1) * 255 + .5).astype(np.uint8)[::-1]; from PIL import Image
Image.fromarray(im).save(out + "/skin.webp", quality=88, method=6); Image.fromarray(hh).save(out + "/skin-h.webp", quality=86, method=6); Image.fromarray(im).resize((1024, 1024), Image.LANCZOS).save(out + "/skin-s.webp", quality=76, method=6); Image.fromarray(hh).resize((1024, 1024), Image.LANCZOS).save(out + "/skin-h-s.webp", quality=62, method=6); Image.fromarray(im).resize((1000, 1000)).save("/tmp/skin.png"); Image.fromarray(hh).resize((1000, 1000)).save("/tmp/skinh.png")
