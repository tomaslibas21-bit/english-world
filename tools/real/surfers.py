"""The people of the surf lesson: the learner (man, woman) and Nayeli, whole bodies with arms held off, for clothes that
are cut in the browser (src/game/real/surf/rider.ts). All three share faces, bones and picture; the right half mirrors the left.
python3 surfers.py out-dir work-dir     writes surf.bin (shared), surf-<who>.bin; then work-dir/<who>.npz for skin_hero.py"""
import bpy, sys, json, gzip, numpy as np
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from human import *
import mocap
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
OUT, WORK = sys.argv[1], sys.argv[2]; src = open(__file__.rsplit("/", 1)[0] + "/hero.py").read(); src = src[src.index("SPEC = dict("):src.index("V0 = compose(SPEC)")]
def spec(man): g = dict(MAN=man); exec(src, g); return g["SPEC"]
MANS, WOMAN = spec(True), spec(False); N = 13380
# (seen without her sunglasses: a younger, softer face than the town's)
WOMAN["detail"] = {k: v for k, v in WOMAN["detail"].items() if not k.startswith(("eyebrows/", "head/", "cheek/", "chin/"))}
WOMAN["detail"].update({"head/head-oval": .75, "head/head-age-decr": .5, "head/head-scale-horiz-decr": .3, "forehead/forehead-scale-vert-decr": .35, "cheek/l-cheek-bones-incr": .3, "cheek/l-cheek-volume-incr": .1, "chin/chin-width-decr": .3, "chin/chin-jaw-drop-decr": .25, "eyes/l-eye-scale-incr": .7, "eyes/l-eye-eyefold-up": .3, "eyes/l-eye-corner2-up": .3, "eyebrows/eyebrows-trans-down": .15, "mouth/mouth-cupidsbow-incr": .4, "mouth/mouth-scale-horiz-decr": .1, "nose/nose-point-width-decr": .3})
COACH = dict(WOMAN, muscle=.70, weight=.44, height=.12, race=dict(caucasian=.30, asian=.36, african=.34), detail={**WOMAN["detail"], "head/head-oval": .45, "head/head-round": .2, "head/head-scale-horiz-decr": .15, "cheek/l-cheek-bones-incr": .55, "nose/nose-scale-horiz-decr": .05, "nose/nose-volume-decr": .05, "mouth/mouth-scale-horiz-incr": .35, "eyes/l-eye-scale-incr": .6, "arms/l-upperarm-muscle-incr": .15, "legs/l-upperleg-muscle-incr": .15, "breast/breast-volume-vert-up": .1})
BONES, PAR = mocap.BONES, [mocap.BONES.index(mocap.PARENT[b]) if mocap.PARENT[b] else -1 for b in mocap.BONES]
def owner(b):
    while b not in BONES: b = RIG[b]["parent"] or "pelvis"
    return BONES.index(b)
SW = [BONES.index(b.replace("_l", "_#").replace("_r", "_l").replace("_#", "_r")) for b in BONES]
extra = np.concatenate([group("helper-tights"), group("helper-upper-teeth")]); IDS = np.concatenate([np.arange(N), extra]); B = BASE_V[IDS]; _, mir = cKDTree(B).query(B * [-1, 1, 1]); D = np.abs(B[mir] * [-1, 1, 1] - B).max(); print("mirror error", D)
half = np.where(B[:, 0] >= -1e-6)[0]; pos = -np.ones(len(B), int); pos[half] = np.arange(len(half)); back = -np.ones(len(BASE_V), int); back[IDS] = np.arange(len(IDS)); print("half", len(half), "of", len(B))
people = {}
for who, S in (("man", MANS), ("woman", WOMAN), ("coach", COACH)):
    man = who == "man"; V0 = compose(S) + expr({"mouth-corner-puller": .22 if who != "coach" else .5, "eyebrows-left-extern-up": .25 * man, "eyebrows-right-extern-up": .25 * man, "eye-left-opened-up": .4 if man else 0, "eye-right-opened-up": .4 if man else 0}, S["race"]); J0 = joints(V0)
    def hand(c0, spread=0):
        t = {}
        for s in "lr":
            h, a, b, th = J0[f"hand_{s}"], J0[f"index_01_{s}"], J0[f"pinky_01_{s}"], J0[f"thumb_03_{s}"]; n = np.cross(a - h, b - h); n /= np.linalg.norm(n); n *= np.sign(np.dot(th - h, n)) or 1; d, q = J0[f"thumb_02_{s}"] - J0[f"thumb_01_{s}"], a - h
            t[f"thumb_01_{s}"] = rot(np.cross(d, q), 13 * c0); t[f"thumb_02_{s}"] = rot(np.cross(d, q), 6 * c0)
            for f, c in (("index", 13), ("middle", 19), ("ring", 24), ("pinky", 25)):
                for i in (1, 2, 3): d = J0[f"{f}_0{min(i + 1, 3)}_{s}"] - J0[f"{f}_0{max(1, min(i, 2))}_{s}"]; t[f"{f}_0{i}_{s}"] = rot(np.cross(d, n), c * c0 * (.8 if i == 1 else 1.1))
        return t
    V, J, names, W = pose(V0, hand(1)); flat, curl = pose(V0, hand(-.12))[0] - V, pose(V0, hand(3))[0] - V; k = .1; gy = V[:N, 1].min(); up = {"man": 1.80, "woman": 1.69, "coach": 1.66}[who] / np.ptp(V[:N, 1]); fit = lambda v: (v - [0, gy, 0]) * up; P = fit(V); J = {b: fit(v) for b, v in J.items()}
    tt = group("helper-upper-teeth"); ty = P[tt, 1].max(); P[tt, 1] = ty - (ty - P[tt, 1]) * 1.55; P[tt, 2] += .0012  # (longer, or a smile shows a dark gap under them)
    hd = W[:N, names.index("head")] > .95; EY = P[group("helper-l-eye")].mean(0)[1]; hz = P[:N][hd][:, 2]; HC = np.array([0, EY + .035, (hz.min() + np.percentile(hz, 97)) / 2 - .012])
    M = {n: expr(e, S["race"]) * up for n, e in {"smile": {"mouth-corner-puller": 1.0}, "grin": {"mouth-corner-puller": 1.0, "mouth-upward-retraction": .75, "mouth-part-later": .12}, "squint": {"eye-left-slit": .6, "eye-right-slit": .6}, "open": {"mouth-open": .6}, "blink": {"eye-left-closure": 1., "eye-right-closure": 1.}}.items()}; M.update(flat=flat * up, curl=curl * up)
    people[who] = dict(P=P, J=J, M=M, HC=HC, EY=EY, man=man); print(who, "eye", EY.round(3), {b: J[b].round(3).tolist() for b in ("pelvis", "thigh_l", "calf_l", "foot_l", "ball_l", "upperarm_l", "lowerarm_l", "hand_l", "middle_01_l")})
WB = np.zeros((len(BASE_V), len(BONES)))
for i, b in enumerate(names): WB[:, owner(b)] += W[:, i]
teeth = group("helper-upper-teeth"); WB[teeth] = 0; WB[teeth, 5] = 1
# ---- which faces: the left half; the body's own only where some skin can be seen (clothes hide the rest)
P, J = people["woman"]["P"], people["woman"]["J"]; Pm, Jm = people["man"]["P"], people["man"]["J"]
def along(p, J, a, b): a, b = J[a], J[b]; d = b - a; return (p - a) @ d / (d @ d)
arm = WB[:, [BONES.index(b + "_l") for b in ("upperarm", "lowerarm", "hand")]].sum(1); leg = WB[:, [BONES.index(b + "_l") for b in ("thigh", "calf", "foot", "ball")]].sum(1)
seen = ((arm > .5) & (np.minimum(along(P, J, "upperarm_l", "lowerarm_l"), along(Pm, Jm, "upperarm_l", "lowerarm_l")) > .30)) | ((leg > .5) & (along(P, J, "thigh_l", "calf_l") > .16)) | (P[:, 1] > J["neck_01"][1] - .085)
G = {"body": [], "helper-tights": [], "helper-upper-teeth": []}
for f, t, g in zip(BASE_F, BASE_FT, BASE_G):
    if g in G and all(pos[back[i]] >= 0 for i in f) and B[back[list(f)]][:, 0].max() > 1e-6 and (g != "body" or any(seen[i] for i in f)): f, t = (list(x) + [x[-1]] if len(x) == 3 else list(x) for x in (f, t)); G[g].append((f, t))
print({g: len(x) for g, x in G.items()}); F = np.array([f for f, _ in G["body"]]); FT = np.array([t for _, t in G["body"]])
# ---- the picture: half the face large on the left, the limbs beside it
par = {}
def root(a):
    while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
    return a
for q in FT:
    for x in q[1:]: par[root(x)] = root(q[0])
isl = {}
for i, q in enumerate(FT): isl.setdefault(root(q[0]), []).append(i)
UV = np.zeros_like(BASE_VT); bx = []
for ks in isl.values(): u = np.unique(FT[ks]); a, b = BASE_VT[u].min(0), BASE_VT[u].max(0); hdw = WB[np.unique(F[ks]), 5].mean(); bx.append((hdw > .5 and len(ks) > 600, u, a, b, len(ks)))
bx.sort(key=lambda b: (not b[0], -(b[3] - b[2])[1])); print([(b[0], b[4], (b[3] - b[2]).round(3).tolist()) for b in bx][:14]); K = 1.6; HW = .40
while True:
    x, z, row, ok = HW + .012, .004, 0, True
    for big, u, a, b, n in bx:
        if big: UV[u] = (BASE_VT[u] - a) / (b - a) * [HW - .005, .99] + .005; continue
        w, h = (b - a) * K
        if x + w > .997: x = HW + .012; z += row + .005; row = 0
        ok &= z + h < .998 and x + w < .998; UV[u] = (BASE_VT[u] - a) * K + [x, z]; x += w + .005; row = max(row, h)
    if ok: break
    K *= .97
print("sheet scale", round(K, 2))
# ---- how much light from all round reaches each point, once for all three
def nrm(v, f): n = np.zeros_like(v); c = np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3]] - v[f[:, 1]]); [np.add.at(n, f[:, j], c) for j in range(4)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
allf = np.array([list(f) + [f[-1]] if len(f) == 3 else list(f) for f, g in zip(BASE_F, BASE_G) if g == "body"]); tf = np.array([list(f) + [f[-1]] if len(f) == 3 else list(f) for f, g in zip(BASE_F, BASE_G) if g == "helper-tights"]); tree = BVHTree.FromPolygons([tuple(x) for x in P[:N]], [list(dict.fromkeys(f.tolist())) for f in allf]); nn = nrm(P, allf) + nrm(P, tf); ii = np.arange(40) + .5; ph = ii * 2.39996; rr = np.sqrt(ii / 40); HEMI = np.stack([rr * np.cos(ph), rr * np.sin(ph), np.sqrt(1 - ii / 40)], 1); ao = np.full(len(half), 255, np.uint8)
for q, h in enumerate(half):
    i = IDS[h]; n = nn[i]
    if i in teeth or not n.any(): continue
    a = np.array([0, 1., 0]) if abs(n[1]) < .9 else np.array([1., 0, 0]); x = np.cross(a, n); x /= np.linalg.norm(x); s = 0.
    for d in HEMI @ np.stack([x, np.cross(n, x), n]): r = tree.ray_cast(tuple(P[i] + n * .006), tuple(d), .5)[3]; s += 1. if r is None else min(1., (r / .5) ** .7) * .75
    ao[q] = round(min(1, s / 40 * 1.06) * 255)
# ---- the same skin in fewer triangles, for phones and for afar: points are taken away one by one where it shows least
def fewer(F, FT, goal):
    import heapq
    T, Tt = [], []
    for f, t in zip(F, FT):
        T += [[f[0], f[1], f[2]]] + ([[f[0], f[2], f[3]]] if f[2] != f[3] else []); Tt += [[t[0], t[1], t[2]]] + ([[t[0], t[2], t[3]]] if f[2] != f[3] else [])
    T, Tt = [list(map(int, x)) for x in T], [list(map(int, x)) for x in Tt]; live = [True] * len(T); of, uvs, cnt = {}, {}, {}
    for i, (a, b) in enumerate(zip(T, Tt)):
        for v, u in zip(a, b): of.setdefault(v, set()).add(i); uvs.setdefault(v, set()).add(u)
        for j in range(3): e = tuple(sorted((a[j], a[(j + 1) % 3]))); cnt[e] = cnt.get(e, 0) + 1
    mids = {v for v in of if abs(BASE_V[v, 0]) < 1e-5}; rim = {v for e, n in cnt.items() if n == 1 for v in e}; Ps = [people[w]["P"] for w in ("man", "woman")]; Q = {v: [np.zeros((4, 4)) for _ in Ps] for v in of}
    for a in T:
        for k, P in enumerate(Ps):
            n = np.cross(P[a[1]] - P[a[0]], P[a[2]] - P[a[0]]); A = np.linalg.norm(n)
            if A < 1e-14: continue
            q = np.append(n / A, -(n / A) @ P[a[0]]); q = np.outer(q, q) * A
            for v in a: Q[v][k] += q
    care = {v: 1 + 14 * min(1, 900 * max(np.linalg.norm(people["woman"]["M"][m][v]) for m in ("blink", "grin", "squint"))) + 3 * (WB[v, 5] > .5) for v in of}
    def cost(u, v):
        if len(uvs[u]) > 1 or u in rim or (u in mids and v not in mids): return None
        c = 0.
        for k, P in enumerate(Ps): x = np.append(P[v], 1); c += x @ Q[u][k] @ x + 2e-9 * np.linalg.norm(P[u] - P[v]) / .01
        return (c + 3e-8 * ((WB[u] - WB[v]) ** 2).sum()) * care[u]
    heap, stamp = [], {v: 0 for v in of}
    def push(u):
        for v in {x for i in of[u] for x in T[i]} - {u}:
            c = cost(u, v)
            if c is not None: heapq.heappush(heap, (c, u, v, stamp[u], stamp[v]))
    for u in list(of): push(u)
    n = len(T)
    while n > goal and heap:
        c, u, v, su, sv = heapq.heappop(heap)
        if u not in of or v not in of or stamp[u] != su or stamp[v] != sv: continue
        gone = [i for i in of[u] if v in T[i]]; stay = [i for i in of[u] if v not in T[i]]
        if not gone or len({x for i in of[u] for x in T[i]} & {x for i in of[v] for x in T[i]}) > 4: continue
        bad = False
        for P in Ps:
            for i in stay:
                a = T[i]; b = [v if x == u else x for x in a]; n0, n1 = np.cross(P[a[1]] - P[a[0]], P[a[2]] - P[a[0]]), np.cross(P[b[1]] - P[b[0]], P[b[2]] - P[b[0]]); l = np.linalg.norm(n0) * np.linalg.norm(n1); e = max(np.linalg.norm(P[b[j]] - P[b[j - 1]]) for j in range(3)); bad |= l < 1e-18 or n0 @ n1 < .35 * l or np.linalg.norm(n1) < .045 * e * e
        if bad: continue
        g = gone[0]; tu = Tt[g][T[g].index(v)]  # (the point that stays, in this part of the picture)
        for i in stay: j = T[i].index(u); T[i][j] = v; Tt[i][j] = tu; of[v].add(i)
        for i in gone:
            live[i] = False; n -= 1
            for x in T[i]:
                if x != u: of[x].discard(i)
        for k in range(len(Ps)): Q[v][k] += Q[u][k]
        del of[u]; stamp[v] += 1; push(v)
        for x in {x for i in of[v] for x in T[i]} - {v}:
            c2 = cost(x, v)
            if c2 is not None: heapq.heappush(heap, (c2, x, v, stamp[x], stamp[v]))
    k = [i for i in range(len(T)) if live[i]]; print("fewer", len(T), "->", len(k)); return np.array([T[i] for i in k]), np.array([Tt[i] for i in k])
LF, LT = fewer(F, FT, 5200)
# ---- packed
def pack(path, info, items):
    arrays, head = [], {}
    for name, a, dtype in items: a = np.asarray(a).astype(dtype); off = sum(len(b) for b in arrays); raw = a.tobytes(); raw += b"\0" * (-len(raw) % 4); arrays.append(raw); head[name] = [off, int(a.size), dtype]
    h = json.dumps({**info, "arrays": {**head, **info.pop("q", {})}}, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); z = gzip.compress(len(h).to_bytes(4, "little") + h + b"".join(arrays), 9); open(path, "wb").write(z); print(path, len(z))
dl = lambda f: ((np.diff(np.asarray(f).ravel().astype(int), prepend=0) + 32768) % 65536).astype(np.uint16); loc = lambda f: pos[back[np.asarray(f)]]
# (a mirrored point on the middle line is itself)
T = [np.array([f for f, _ in G[g]]) for g in ("helper-tights", "helper-upper-teeth")]; seq = np.concatenate([loc(F).ravel(), loc(T[0]).ravel(), loc(T[1]).ravel()]); _, k0 = np.unique(seq, return_index=True); first = seq[np.sort(k0)]; half, ao = half[first], ao[first]; pos[:] = -1; pos[half] = np.arange(len(half)); print("points kept", len(half))
w = WB[IDS[half]]; i3 = np.argsort(-w, 1)[:, :3]; x3 = np.take_along_axis(w, i3, 1); x3 /= np.maximum(x3.sum(1, keepdims=True), 1e-9)
_, k0 = np.unique(FT.ravel(), return_index=True); ut = FT.ravel()[np.sort(k0)]; mt = -np.ones(len(UV), int); mt[ut] = np.arange(len(ut)); lf = loc(LF); rl = np.argmin(lf, 1); lf = np.array([np.roll(a, -k) for a, k in zip(lf, rl)]); lt = np.array([np.roll(a, -k) for a, k in zip(mt[LT], rl)]); od = np.lexsort((lf[:, 2], lf[:, 1], lf[:, 0])); lf, lt = lf[od], lt[od]; many = {}; [many.setdefault(v, set()).add(t) for v, t in zip(loc(F).ravel().tolist(), mt[FT].ravel().tolist())]; LTx = np.array([t for v, t in zip(lf.ravel().tolist(), lt.ravel().tolist()) if len(many[v]) > 1])  # (where a point has one place in the picture it need not be said)
uvq = np.round(UV[ut] * 16383).astype(np.int64)
pack(f"{OUT}/surf.bin", dict(bones=BONES, parents=PAR, swap=SW, half=len(half), body=0), [("skin_f", dl(loc(F)), "uint16"), ("skin_t", dl(mt[FT]), "uint16"), ("low_f", ((np.diff(lf, axis=0, prepend=0) + 32768) % 65536).T, "uint16"), ("low_t", dl(LTx), "uint16"), ("suit_f", dl(loc(T[0])), "uint16"), ("teeth_f", dl(loc(T[1])), "uint16"), ("uv", ((np.diff(uvq, axis=0, prepend=0) + 32768) % 65536).T, "uint16"), ("wi", i3.T, "uint8"), ("ww", np.round(x3 * 255).T, "uint8"), ("ao", ao, "uint8"), ("mid", np.packbits(np.abs(B[half][:, 0]) < 1e-6), "uint8")])
for who, p in people.items():
    P, J, M = p["P"], p["J"], p["M"]; h = P[IDS[half]]; lo, hi = h.min(0), h.max(0); q = np.round((h - lo) / (hi - lo) * 16383).astype(np.int64); it = [("p", ((np.diff(q, axis=0, prepend=0) + 32768) % 65536).T, "uint16")]; mo = {}
    for k, d in M.items(): d = d[IDS[half]]; i = np.where(np.linalg.norm(d, axis=1) > 1.2e-4)[0]; s = np.abs(d).max(); it += [(f"m_{k}_i", np.diff(i, prepend=0), "uint16"), (f"m_{k}", np.round(d[i] / s * 127).T, "int8")]; mo[k] = float(s) / 127
    eye = P[group("helper-l-eye")]; ear = P[:N][np.linalg.norm(target("ears/l-ear-scale-incr")[:N], axis=1) > .05]; hj, m1, i1, p1 = J["hand_l"], J["middle_01_l"], J["index_01_l"], J["pinky_01_l"]; fd = m1 - hj; fd /= np.linalg.norm(fd); pn = np.cross(i1 - hj, p1 - hj); pn /= np.linalg.norm(pn); th = J["thumb_03_l"] - hj; pn *= np.sign(pn @ th) or 1
    r3 = lambda v: [round(float(x), 5) for x in v]; pack(f"{OUT}/surf-{who}.bin", dict(q={"p_q": [r3(lo), r3(hi - lo)]}, joints=[r3(J[b]) for b in BONES], morphs=mo, hc=r3(p["HC"]), eye=dict(c=r3(eye.mean(0)), r=float(np.ptp(eye[:, 1]) / 2)), lobe=r3(ear[np.argsort(ear[:, 1])[:6]].mean(0)), ear=dict(lo=r3(ear.min(0)), hi=r3(ear.max(0))), palm=dict(f=r3(fd), n=r3(pn), i=r3(i1), m=r3(m1), p=r3(p1)), toe=r3(J["ball_l"]), top=float(P[:N, 1].max())), it)
    np.savez(f"{WORK}/{who}.npz", V=P, W=W, names=np.array(names), J=np.array([J[b] for b in names]), eye=p["EY"], hc=p["HC"], man=p["man"], guides=np.zeros((0, 16, 6)), **{"m_" + k: d for k, d in M.items()}); np.savez(f"{WORK}/{who}-uv.npz", F=F, FT=FT, UV=UV, WB=WB)
