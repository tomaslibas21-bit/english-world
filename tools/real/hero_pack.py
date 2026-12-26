"""Packs one of the two main characters: python3 hero_pack.py man|woman DIR MOCAP_DIR OUT_DIR [layout|moves]
DIR has <who>-body.npz (hero_body.py) and <who>-*-cloth.npz (hero_wear.py). Writes OUT_DIR/hero-<who>.bin. `layout`: only the
sheet the skin is painted on (hero_skin.py needs it); `moves`: only the movements anew, the rest from DIR/<who>-pack.npz.
SEASON=fall: the same person in Maple Harbor's October clothes (hero_fall.py); OUT_DIR is ../../public/real-en then, and the skin's pictures stay the shared ones."""
import numpy as np, sys, json, gzip, glob, os, time
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
import mocap, moves, hero_face
from scipy.spatial import cKDTree
WHO, DIR, MOC, OUT = sys.argv[1:5]; MODE = sys.argv[5] if len(sys.argv) > 5 else ""; MAN = WHO == "man"; FALL = os.environ.get("SEASON") == "fall"; Z = np.load(f"{DIR}/{WHO}-body.npz"); LIFT = np.array([0, .018 if MAN else .013, 0]); V, W, names = Z["P"] + LIFT, Z["W"], list(Z["names"]); J = {b: Z["J"][i] + LIFT for i, b in enumerate(names)}  # (they stand on the soles of their shoes)
BONES = mocap.BONES + [f"{f}_0{i}_{s}" for s in "lr" for f in ("thumb", "index", "middle", "ring", "pinky") for i in (1, 2, 3)]; NB = len(BONES); IB = {b: i for i, b in enumerate(BONES)}
def parent(b): p = mocap.PARENT.get(b, RIG[b]["parent"] if b in RIG else None); return -1 if p is None else IB[p]
PAR = [parent(b) for b in BONES]
def owner(b):
    while b not in IB: b = RIG[b]["parent"] or "pelvis"
    return IB[b]
WB = np.zeros((len(V), NB))
for i, b in enumerate(names): WB[:, owner(b)] += W[:, i]
FING = [i for i, b in enumerate(BONES) if i >= 22]; col = lambda *n: WB[:, [i for i, b in enumerate(BONES) if b.split("_")[0] in n]].sum(1); hand = col("hand") + WB[:, FING].sum(1); arm, leg, hd = col("upperarm", "lowerarm") + hand, col("thigh", "calf", "foot", "ball"), WB[:, IB["head"]] + WB[:, IB["neck_01"]]
def along(p, a, b): a, b = J[a], J[b]; d = b - a; return (p - a) @ d / (d @ d)
L_ = V[:, 0] > 0; up_ = np.where(L_, along(V, "upperarm_l", "lowerarm_l"), along(V, "upperarm_r", "lowerarm_r")); fo_ = np.where(L_, along(V, "lowerarm_l", "hand_l"), along(V, "lowerarm_r", "hand_r")); low = col("lowerarm") + hand; armt = np.where(low > .02, np.where(fo_ > 0, 1 + fo_, np.minimum(up_, 1)), np.minimum(up_, 1.0)); SH, PEL, KN, NK = J["upperarm_l"][1], J["pelvis"][1], J["calf_l"][1], J["neck_01"]; y = V[:, 1]; TH = J["thigh_l"][1]
# ---- only the skin one can see
if MAN: use = (hd > .02) | (hand > .3) | ((arm > .5) & (armt > 1.24)) | ((y > SH - .15) & (V[:, 2] > NK[2]) & (np.abs(V[:, 0]) < .11) & (arm < .3)) | ((leg > .5) & (y < .16) & (y > .078) & (V[:, 2] < np.where(L_, J["foot_l"][2], J["foot_r"][2]) + .034))
else: use = (hd > .02) | (hand > .3) | ((arm > .5) & (armt > .38)) | ((y > SH - .16) & (V[:, 2] > NK[2] - .01) & (np.abs(V[:, 0]) < .14) & (arm < .3)) | ((y > PEL + .085) & (y < PEL + .225) & (arm < .3)) | ((leg > .4) & (y < TH - .105))
fi = [i for i, g in enumerate(BASE_G) if g == "body" and use[BASE_F[i]].all()]; F = np.array([BASE_F[i] for i in fi]); FT = np.array([BASE_FT[i] for i in fi])
# ---- the skin's sheet: the head large, the rest in rows beside it
par = {}
def root(a):
    while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
    return a
for q in FT:
    for x in q[1:]: par[root(x)] = root(q[0])
isl = {}
for k, q in enumerate(FT): isl.setdefault(root(q[0]), []).append(k)
UV = np.zeros_like(BASE_VT); bx = []; HX, HY = (.50, .80) if not MAN else (.56, .92)
for ks in isl.values():
    u = np.unique(FT[ks]); a, b = BASE_VT[u].min(0), BASE_VT[u].max(0); big = len(ks) > 1200 and a[0] > .6; a3 = np.linalg.norm(np.cross(V[F[ks][:, 2]] - V[F[ks][:, 0]], V[F[ks][:, 3]] - V[F[ks][:, 1]]), axis=1).sum(); t = BASE_VT[FT[ks]]; d1, d2 = t[:, 2] - t[:, 0], t[:, 3] - t[:, 1]; au = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]).sum(); bx.append([big, u, a, b, len(ks), np.sqrt(a3 / max(au, 1e-12))])
bx.sort(key=lambda b: (not b[0], -((b[3] - b[2]) * b[5])[1])); K = 1.6
while True:  # (every piece at the same scale, as large as the sheet takes)
    x, z, row, ok = HX + .004, .004, 0, True; low_x = 0.004; shelf = [(HX + .004, .004)]; free = [[HX + .004, .004, .994 - HX, .992]] + ([[.004, HY + .004, HX - .004, .992 - HY]])
    for big, u, a, b, n, sc in bx:
        if big: UV[u] = (BASE_VT[u] - a) / (b - a) * [HX - .010, HY - .010] + .005; continue
        w, h = (b - a) * sc * K; best = None; turn = False
        for i, (fx, fy, fw, fh) in enumerate(free):
            for tr in (False, True):
                ww, hh = (h, w) if tr else (w, h)
                if ww <= fw and hh <= fh:
                    s = min(fw - ww, fh - hh)
                    if best is None or s < best[0]: best = (s, i, tr)
        if best is None: ok = False; break
        _, i, tr = best; fx, fy, fw, fh = free.pop(i); p = (BASE_VT[u] - a) * sc * K; ww, hh = (h, w) if tr else (w, h); UV[u] = (np.stack([p[:, 1], w - p[:, 0]], 1) if tr else p) + [fx, fy]; ww += .006; hh += .006
        if fw - ww > fh - hh: free += [[fx + ww, fy, fw - ww, fh], [fx, fy + hh, ww, fh - hh]]
        else: free += [[fx + ww, fy, fw - ww, hh], [fx, fy + hh, fw, fh - hh]]
    if ok: break
    K *= .96
print(WHO, "sheet scale", round(K, 2), "islands", len(bx), "head", [round(float(x), 2) for x in (HX, HY)], "px per cm at 1536:", round(K * 15.36, 1)); np.savez(f"{DIR}/{WHO}-uv.npz", F=F, FT=FT, UV=UV, WB=WB, bones=np.array(BONES))
if MODE == "layout": sys.exit()
# ---- writing. Small numbers pack best, and best of all when their low and their high bytes lie apart (type "planes"):
# points and patterns as the step from the one before; faces as how far back each corner was first used (0: a new point)
arrays, head = {}, {}
def put(name, a, dtype): a = np.asarray(a).astype(dtype); raw = a.tobytes(); arrays[name] = (raw + b"\0" * (-len(raw) % 4), int(a.size), dtype)
def planes(name, a): a = np.asarray(a).ravel().astype(np.int64); assert a.min() >= 0 and a.max() < 65536, (name, a.min(), a.max()); raw = (a & 255).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes(); arrays[name] = (raw + b"\0" * (-len(raw) % 4), int(a.size), "planes")
zig = lambda x: np.where(x >= 0, 2 * x, -2 * x - 1)
def quant(name, p, bits=15): lo, hi = p.min(0), p.max(0); top = (1 << bits) - 1; head[name + "_q"] = [lo.tolist(), ((hi - lo) / top).tolist()]; q = np.round((p - lo) / (hi - lo) * top).astype(np.int64); d = np.diff(q, axis=0, prepend=0); planes(name, zig((d + 32768) % 65536 - 32768).T)
def back(f):
    """Each corner: 0 for a point not used before (they come in order), else how long ago its point came in."""
    o = []; hw = -1
    for v in np.asarray(f).ravel().tolist():
        o.append(hw + 1 - v)
        if v > hw: hw = v
    return np.array(o)
def wts(name, w, step=6): i = np.argsort(-w, 1)[:, :3]; x = np.take_along_axis(w, i, 1); x /= x.sum(1, keepdims=True); k = 255 // step; q = np.round(x * k).astype(int); q[:, 0] += k - q.sum(1); i = np.where(q > 0, i, 0); put(name + "_wi", i.T, "uint8"); put(name + "_ww", (q * step).T, "uint8")
def tidy(f, n, first=None):
    """Faces in an order in which neighbours follow each other, points in the order they are used: that packs small."""
    f = np.asarray(f); by = [[] for _ in range(n)]
    for i, q in enumerate(f.tolist()):
        for v in set(q): by[v].append(i)
    seen = np.zeros(len(f), bool); order = []; keys = first if first is not None else np.zeros(len(f), int)
    for s in np.lexsort((np.arange(len(f)), keys)):
        if seen[s]: continue
        st = [s]; seen[s] = True; k = 0
        while k < len(st):
            i = st[k]; k += 1
            for v in f[i]:
                for j in by[v]:
                    if not seen[j] and keys[j] == keys[s]: seen[j] = True; st.append(j)
        order += st
    order = np.array(order); used = f[order].ravel(); _, i0 = np.unique(used, return_index=True); vo = used[np.sort(i0)]; m = -np.ones(n, int); m[vo] = np.arange(len(vo)); return order, vo, m
def edges(f):
    e, em = [], {}
    for q in np.asarray(f).tolist():
        for j in range(3 if q[2] == q[3] else 4):
            a, b = q[j], q[(j + 1) % (3 if q[2] == q[3] else 4)]; k = (min(a, b), max(a, b))
            if k not in em: em[k] = len(e); e.append(k)
    return e, em
import importlib.util
def wear_tools():
    src = open(__file__.rsplit("/", 1)[0] + "/hero_wear.py").read(); a = src.index("def refine("); b = src.index("# ---- cutting out"); ns = {"np": np}; exec(src[a:b], ns); return ns["refine"], ns["nrm"]
refine, nrm = wear_tools()
RIM = {}
def pack_body():
    order, vo, m = tidy(F, len(V)); f = m[F[order]]; _, to, mt = tidy(FT[order], len(UV)); used = vo
    # (the sheet's faces keep the body's order)
    ft = FT[order]; u = ft.ravel(); _, i0 = np.unique(u, return_index=True); to = u[np.sort(i0)]; mt = -np.ones(len(UV), int); mt[to] = np.arange(len(to))
    quant("skin", V[used], 16); cf = back(f); planes("skin_f", cf); planes("skin_t", zig(back(mt[ft]) - cf)); quant("skin_uv", UV[to], 13); wts("skin", WB[used]); lip, lid, nos = hero_face.lines(V); RIM.update({k: {e: [int(m[v]) for v in q] for e, q in d.items()} for k, d in hero_face.rim(V).items()}); put("skin_nos", np.round(np.pad(nos, (0, len(V) - len(nos)))[used] * 127), "int8"); enc = lambda a: np.clip(np.round(np.where(np.arange(len(V)) < len(a), np.pad(a, (0, len(V) - len(a))), 99.)[used] * 5), -127, 127); put("skin_lip", np.where(np.abs(enc(lip)) >= 127, -127, enc(lip)), "int8"); put("skin_lid", enc(lid), "int8"); morphs = {}
    for k in Z.files:
        if k.startswith("m_"): d = Z[k][used]; i = np.where(np.linalg.norm(d, axis=1) > 1.4e-4)[0]; s = np.abs(d).max(); planes(k + "_i", np.diff(i, prepend=0)); put(k, np.round(d[i] / s * 127).T, "int8"); morphs[k[2:]] = float(s) / 127
    return used, f, morphs
used, fb, morphs = pack_body()
# ---- the clothes
tg = group("helper-tights"); T, TW, ta = V[tg], WB[tg], arm[tg]; tl = armt[tg]; LEGB = [i for i, b in enumerate(BONES) if b.split("_")[0] in ("thigh", "calf", "foot", "ball")]; HANDB = [IB["hand_l"], IB["hand_r"]] + FING; cl = {}; ARMS_ = [i for i, b in enumerate(BONES) if b.split("_")[0] in ("upperarm", "lowerarm", "hand", "thumb", "index", "middle", "ring", "pinky")]; arms_of = lambda w: w[:, ARMS_].sum(1); SOUP = [(V[used], fb, arms_of(WB[used]))]
def pieces(k, v, own, uv, piece):
    """What each pattern piece is (a number the fabrics know, hero-wear.ts), and its place: from the middle seam at the waist or the neck."""
    code = np.zeros(len(piece), int); uv = uv.copy()
    for q in np.unique(piece):
        m = piece == q; X = v[own[m]]; c = X.mean(0); a = None
        if k in ("trousers", "shorts", "jeans"): code[m] = (4 if c[2] > J["thigh_l"][2] else 6) + (0 if c[0] > 0 else 1); a = np.argmin(np.abs(X[:, 0]) + (v[:, 1].max() - X[:, 1])); code[m] = 8 if m.sum() < 60 else code[m]
        elif k in ("shirt", "knit"):
            if abs(c[0]) > (.12 if k == "knit" else .19): code[m] = 0 if c[0] > 0 else 1
            elif c[2] > NK[2]: code[m] = 2 if c[0] > -.03 else 5; a = np.argmin(np.abs(X[:, 0]) * .5 + np.abs(X[:, 1] - (SH - .10)))
            else: code[m] = 3; a = np.argmin(np.abs(X[:, 0]) + (NK[1] - X[:, 1]).clip(0))
        else: code[m] = q
        if a is not None: uv[m] -= uv[m][a]
    return uv, code
def outwards(k, f, ft, v, piece):
    """Laid on parts (collar, cuffs, belt ...) face away from the body, each sheet as a whole."""
    if k in ("shirt", "trousers", "shorts", "top", "jeans", "knit"): return f, ft
    f, ft = f.copy(), ft.copy(); n = nrm(v, f); d, i = cKDTree(T).query(v[f].mean(1)); fn = np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3]] - v[f[:, 1]]); o = v[f].mean(1) - T[i]
    if k == "cuffs": s = np.where(v[f].mean(1)[:, 0] > 0, 1, -1); a = np.where((s > 0)[:, None], J["lowerarm_l"], J["lowerarm_r"]); b = np.where((s > 0)[:, None], J["hand_l"], J["hand_r"]); x = (b - a) / np.linalg.norm(b - a, axis=1, keepdims=True); c = v[f].mean(1); r = c - a; o = r - x * (r * x).sum(1, keepdims=True)
    for q in np.unique(piece[ft[:, 0]]):
        m = piece[ft[:, 0]] == q; see = m.copy()
        if k in ("band", "stand", "zip"): see[np.where(m)[0][int(m.sum() * (.55 if k == "zip" else .4)):]] = False  # (doubled: it goes up outside and down again inside)
        if (np.sign((fn * o).sum(1)) * np.linalg.norm(fn, axis=1))[see].sum() < 0: f[m] = f[m][:, ::-1]; ft[m] = ft[m][:, ::-1]
    return f, ft
def ironed(f, n, fine):
    """The thighs of the jeans without the small upright ripples the falling cloth leaves: heavy denim lies in broad planes there."""
    g = np.asarray(refine(f, [fine[:n]])[0]); e = np.unique(np.sort(np.concatenate([g[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); e = e[e[:, 0] != e[:, 1]]; a, b = np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]]; d = np.maximum(np.bincount(a, minlength=len(fine)), 1); s = lambda x, lo, hi: (lambda t: t * t * (3 - 2 * t))(np.clip((x - lo) / (hi - lo), 0, 1)); y = fine[:, 1]; w = s(y, J["calf_l"][1] + .05, J["calf_l"][1] + .13) * s(y, J["thigh_l"][1] - .055, J["thigh_l"][1] - .115); v = fine.copy()
    for _ in range(16):
        for k in (.50, -.52): v += (np.stack([np.bincount(a, v[b, j], len(v)) for j in range(3)], 1) / d[:, None] - v) * (k * w)[:, None]
    return v
def cloth(k):
    c = np.load(f"{DIR}/{WHO}-{k}-cloth.npz"); f, n, fine, uv, ft, piece = c["f"], int(c["n"]), c["v"] + LIFT, c["uv"], c["ft"], c["piece"]; fine = ironed(f, n, fine) if k == "jeans" else fine; key = piece; uv, piece = pieces(k, fine[:n], c["own"], uv, piece); e, em = edges(f); f, ft = outwards(k, f, ft, fine[:n], key); order, vo, m = tidy(f, n, key[ft[:, 0]]); f2 = m[f[order]]; n2 = len(vo)
    # the finer points in the new order
    e2, _ = edges(f2); inv = vo; ne = len(e); mp = np.concatenate([vo, [n + em[(min(inv[a], inv[b]), max(inv[a], inv[b]))] for a, b in e2], n + ne + order]).astype(int); fine2 = fine[mp]; v = fine2[:n2]; ff, (r,) = refine(f2, [v]); nn = nrm(r, ff); d = ((fine2 - r) * nn).sum(1); st = max(np.percentile(np.abs(d), 99.9), 1e-5) / 127
    t2 = ft[order]; u = t2.ravel(); _, i0 = np.unique(u, return_index=True); to = u[np.sort(i0)]; mt = -np.ones(len(uv), int); mt[to] = np.arange(len(to)); lo, hi = uv[to].min(0), uv[to].max(0)
    L = c["L"][mp][:n2]; sl = L[:, 0]; w = np.zeros((n2, NB))
    for on in (True, False):
        q = (sl > .5) == on; s = (ta > .35) if on else (ta < .65)
        if not q.any(): continue
        di, i = cKDTree(T[s]).query(v[q], 14 if k in ("trousers", "jeans") else 7); x = 1 / (di ** 2 + (3e-4 if k in ("trousers", "jeans") else 6e-5)); w[q] = (TW[s][i] * x[..., None]).sum(1) / x.sum(1, keepdims=True)
    if k in ("shirt", "collar", "placket", "knit", "band", "stand", "zip", "tee"): x = w[:, LEGB].sum(1); share = .45 if k == "shirt" else .55 if k == "knit" else 0; w[:, 0] += x * (1 - share); w[:, LEGB] *= share
    if k == "knit":  # (over hips and lap it goes exactly with the jeans under it: nothing comes through when a thigh comes up)
        jv, jw = JEANS_; di, i = cKDTree(jv).query(v, 10); x = 1 / (di ** 2 + 1.5e-4); u = (jw[i] * x[..., None]).sum(1) / x.sum(1, keepdims=True); hy = J["thigh_l"][1]; t = np.clip((hy + .125 - v[:, 1]) / .105, 0, 1); t = (t * t * (3 - 2 * t) * (sl < .5))[:, None]; w = w * (1 - t) + u * t
    if k == "jeans": globals()["JEANS_"] = (v, w.copy())
    if k == "belt": w[:] = 0; di, i = cKDTree(T[ta < .3]).query(v, 9); x = 1 / (di ** 2 + 1e-4); w = (TW[ta < .3][i] * x[..., None]).sum(1) / x.sum(1, keepdims=True); x = w[:, LEGB].sum(1); w[:, 0] += x; w[:, LEGB] = 0
    if k == "cuffs":
        w[:] = 0; side = v[:, 0] > 0; w[side, IB["lowerarm_l"]] = 1; w[~side, IB["lowerarm_r"]] = 1
    if k in ("shirt", "knit"): x = w[:, HANDB].sum(1); w[:, IB["lowerarm_l"]] += x * (v[:, 0] > 0); w[:, IB["lowerarm_r"]] += x * (v[:, 0] <= 0); w[:, HANDB] = 0
    quant(k, v, 14); cf = back(f2); planes(k + "_f", cf); planes(k + "_t", zig(back(mt[t2]) - cf)); quant(k + "_uv", uv[to], 12); put(k + "_p", piece[to], "uint8"); wts(k, w); put(k + "_d", np.clip(np.round(d / st), -127, 127), "int8"); cl[k] = dict(n=n2, d=float(st)); aw = arms_of(w); SOUP.append((v, f2, aw)); return v, f2, aw
PARTS = (("jeans", "tee", "knit", "stand", "zip") if MAN else ("jeans", "knit", "band")) if FALL else ("trousers", "belt", "shirt", "collar", "placket", "cuffs") if MAN else ("top", "shorts", "belt", "shirt", "collar"); MESH = {k: cloth(k) for k in PARTS}
# ---- how much light from all round reaches each point, worked out once at rest
import bpy
from mathutils.bvhtree import BVHTree
def soup(on):
    """Everything but the arms (`on` False), or the arms alone (`on` True)."""
    vs, fs, n = [], [], 0
    for v, f, a in SOUP: vs.append(v); g = np.asarray(f); m = a[g].mean(1); g = g[m > .45 if on else m < .75]; fs += (g + n).tolist(); n += len(v)
    return BVHTree.FromPolygons([tuple(x) for x in np.concatenate(vs)], [f[:3] if f[2] == f[3] else f for f in fs])
TREE = {on: soup(on) for on in (False, True)}; K_, FAR = 40, .5; ii = np.arange(K_) + .5; ph = ii * 2.39996; rr = np.sqrt(ii / K_); HEMI = np.stack([rr * np.cos(ph), rr * np.sin(ph), np.sqrt(1 - ii / K_)], 1)
def light(v, f, arms):
    n = nrm(v, f); a = np.where(np.abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); x = np.cross(a, n); x /= np.linalg.norm(x, axis=1, keepdims=True); yy = np.cross(n, x); o = np.zeros(len(v)); P0 = v + n * .0045
    for i in range(len(v)):
        t = np.clip((arms[i] - .35) / .5, 0, 1); D_ = HEMI @ np.stack([x[i], yy[i], n[i]])
        for on, share in ((False, 1 - t), (True, t)):
            if share <= 0: continue
            s = 0.
            for d in D_: h = TREE[on].ray_cast(tuple(P0[i]), tuple(d), FAR)[3]; s += 1. if h is None else min(1., (h / FAR) ** .7) * .75
            o[i] += share * s / K_
    return np.round(np.clip(o * 1.06, 0, 1) * 255).astype(np.uint8)
def spotless(o, f):
    """No single point much darker than those round it (a pinch of cloth would show as a stain)."""
    e = np.unique(np.sort(np.concatenate([np.asarray(f)[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); e = e[e[:, 0] != e[:, 1]]; a, b = np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]]; d = np.maximum(np.bincount(a, minlength=len(o)), 1); o = o.astype(float)
    for _ in range(6): o = np.maximum(o, np.bincount(a, o[b], len(o)) / d - 9)
    return np.round(o).astype(np.uint8)
# (where the lips meet it is dark in a fine line only: the points are millimetres apart, their full shade would lie on the lips as a smudge)
t0 = time.time(); lit = light(V[used], fb, arms_of(WB[used])); at_ = {int(v): i for i, v in enumerate(used)}; fore_ = WB[used][:, [IB["lowerarm_l"], IB["lowerarm_r"]]].sum(1) if FALL else 0; lit = np.maximum(lit, np.where(fore_ > .5, 168, 0)).astype(np.uint8) if FALL else lit  # (a cuff slides up and down the wrist: the skin there is never black)
[lit.__setitem__(at_[v], max(lit[at_[v]], least)) for k, least in ((6, 228), (7, 205), (8, 150)) for v in hero_face.mouth_lines()[k] if v in at_]; put("skin_ao", lit, "uint8"); [put(k + "_ao", spotless(light(*MESH[k]), MESH[k][1]) if FALL else light(*MESH[k]), "uint8") for k in PARTS]; print("light", round(time.time() - t0), "s")
# ---- mouth: teeth and tongue
def loose(g, nm):
    fs = np.array([q for q, h in zip(BASE_F, BASE_G) if h == g]); u = np.unique(fs); m = -np.ones(len(V), int); m[u] = np.arange(len(u)); quant(nm, V[u]); planes(nm + "_f", zig(np.diff(m[fs].ravel(), prepend=0))); return u
for g, nm in (("helper-upper-teeth", "teethU"), ("helper-lower-teeth", "teethL"), ("helper-tongue", "tongue"), ("helper-l-eyelashes-1", "lash1"), ("helper-l-eyelashes-2", "lash2")): loose(g, nm)
mo = target("expression/units/caucasian/mouth-open") * .1 * float(Z["up"]) * .75; jaw = mo[group("helper-lower-teeth")].mean(0)
# ---- movement
import hero_moves
clips = {} if FALL else hero_moves.make(WHO, J, MOC)
for k, c in clips.items(): q = np.round(c["q"] * 8191).astype(int); planes(k + "_q", zig(np.diff(q, axis=0, prepend=0)).transpose(1, 2, 0)); planes(k + "_m", zig(np.diff(np.round(c["m"] * 1e4).astype(int), axis=0, prepend=0)).T)
hc = None; eye = {s: V[group(f"helper-{s}-eye")] for s in "lr"}; ear = {s: V[:13380][touched(f"ears/{s}-ear-scale-incr", .03)[:13380]] for s in "lr"}; hv = V[:13380][WB[:13380, IB["head"]] > .95]; EY = eye["l"].mean(0)[1]; HC = [0, float(EY + .035), float((hv[:, 2].min() + np.percentile(hv[:, 2], 97)) / 2 - .012)]
info = dict(bones=BONES, parents=PAR, joints=[J[b].tolist() for b in BONES], morphs=morphs, parts=dict(jaw=jaw.tolist()), lift=float(LIFT[1]), cloth=cl, clips={k: {a: b for a, b in c.items() if a not in ("q", "m")} for k, c in clips.items()}, man=MAN, hc=HC, eye={s: dict(c=((e.max(0) + e.min(0)) / 2).tolist(), r=float((e.max(0) - e.min(0)).mean() / 2)) for s, e in eye.items()}, ears={s: dict(lo=e.min(0).tolist(), hi=e.max(0).tolist()) for s, e in ear.items()}, head=dict(lo=hv.min(0).tolist(), hi=hv.max(0).tolist()), belt=float(PEL + .05), vpt=float(SH), neck=NK.tolist())
_r8 = [v for v in hero_face.mouth_lines()[8] if abs(hero_face.BASE_V[v, 0]) < 1e-3]; _nz = np.where((np.arange(len(V)) < 13380) & (np.abs(V[:, 0]) < .012) & (V[:, 1] < EY - .02) & (V[:, 1] > EY - .06))[0]; _nz = V[_nz[V[_nz, 2].argmax()]]; _FA = hero_face.face(WHO); _FA["lips"] = _FA["lips"] if "half" in _FA["lips"] else {k: (_FA["lips"]["l"][k] + _FA["lips"]["r"][k]) / 2 for k in ("half", "corner")}
for _k in ("inner", "outer", "top", "low", "crease"): _FA[_k] = (np.array(_FA.get("left", {}).get(_k, _FA[_k]), float) / 2 + np.array(_FA.get("right", {}).get(_k, _FA[_k]), float) / 2).tolist()  # (the paint takes the mean of both sides)
info["face"] = dict(mouth=dict(y=float(V[_r8, 1].mean()), z=float(V[_r8, 2].mean()), half=_FA["lips"]["half"] / 1000, corner=_FA["lips"]["corner"] / 1000), nose=_nz.tolist(), chin=float(V[:13380][(np.abs(V[:13380, 0]) < .006) & (V[:13380, 2] > EY * 0 + eye["l"].mean(0)[2]) & (V[:13380, 1] < EY - .085) & (V[:13380, 1] > EY - .14), 1].min()), lids=dict(inner=_FA["inner"], outer=_FA["outer"], top=_FA["top"], low=_FA["low"], crease=_FA["crease"]))
if MAN and FALL: info["slider"] = (np.load(f"{DIR}/man-knit-cloth.npz")["slider"] + np.r_[LIFT, 0, 0, 0]).round(4).tolist()
elif MAN: info["buttons"] = (np.load(f"{DIR}/man-shirt-cloth.npz")["buttons"] + np.r_[LIFT, 0, 0, 0]).round(4).tolist()
if FALL:  # (the same person: head, skin and steps are those of the shared file, to the last number)
    raw = gzip.decompress(open(__file__.rsplit("/", 1)[0] + f"/../../public/real/hero-{WHO}.bin", "rb").read()); n_ = int.from_bytes(raw[:4], "little"); was = json.loads(raw[4:4 + n_]); take = lambda k: raw[4 + n_ + was["arrays"][k][0]:][:was["arrays"][k][1] * (2 if was["arrays"][k][2] == "planes" else 1)]
    for k in [k for k in was["arrays"] if k.split("_")[0] in was["clips"] and not k.endswith("_q_q")]: b = take(k); arrays[k] = (b + b"\0" * (-len(b) % 4), was["arrays"][k][1], was["arrays"][k][2])
    info["clips"] = was["clips"]; info["rim"] = RIM; other = [k for k in arrays if k in was["arrays"] and k != "skin_ao" and arrays[k][0][:len(take(k))] != take(k)] + [k for k in was if k not in ("cloth", "arrays", "clips", "buttons") and was[k] != json.loads(json.dumps(info.get(k)))]; print("not as in the shared file:", other or "nothing")
out = b""; ar = {}
for k, (r, n, t) in arrays.items(): ar[k] = [len(out), n, t]; out += r
info["rim"] = RIM; info["arrays"] = {**ar, **head}; h = json.dumps(info).encode(); h += b" " * (-(len(h) + 4) % 4); raw = len(h).to_bytes(4, "little") + h + out; z = gzip.compress(raw, 9); open(f"{OUT}/hero-{WHO}.bin", "wb").write(z)
grp = {}
for k, (r, n, t) in arrays.items(): g = k.split("_")[0]; grp[g] = grp.get(g, 0) + len(gzip.compress(r, 9))
print("skin", len(used), "points", len(fb), "faces;", {k: c["n"] for k, c in cl.items()}, "file", len(raw), "->", len(z)); print({k: round(v / 1024, 1) for k, v in sorted(grp.items(), key=lambda x: -x[1])})
