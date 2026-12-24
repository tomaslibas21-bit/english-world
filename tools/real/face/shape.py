"""How a head has to move so that it becomes the head in the pictures.
   python3 shape.py JOB.json
JOB: {"head": "head.npz",            V (n, 3) in metres, F faces (3 or 4 corners each), w (n) how freely each point may move (0: not at all)
      "views": [{"target": "front.png", "ours": "ours-front.jpg", "camera": {"cam", "look", "up", "fov", "w", "h"}, "weight": 1}],
                                     `ours`: our head at rest, drawn from `camera`; the picture of the same view may have any size
      "keep": [[point, weight]],     points that shall not leave their place (what is known better from elsewhere, a profile from the side)
      "out": "move.npz"}
Writes d (n, 3): the moves in metres, and the pictures' own cameras (cameras.json beside it, to draw ours from in the next round).
Both pictures of a view are read by the same finder of 468 points, so what it gets wrong it gets wrong in both and it falls out."""
import json, sys, numpy as np, cv2
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from lib import *
def solve_camera(c0, X, T, w, rounds=30):
    """The camera from which the places X lie at the picture's points T; near to c0 where they do not say."""
    p = np.zeros(7); tame = np.array([2., 2., 2., 1.2, 1.2, 1e4, 9.0]) * np.sqrt(w.sum()) * .35; # (how far away it stands cannot be told well from points and would run off, round by round: it stays)
    res = lambda p: ((project(moved(c0, p), X) - T) * np.sqrt(w)[:, None]).ravel()
    for _ in range(rounds):
        r = res(p); J = np.stack([(res(p + e) - r) / 1e-5 for e in np.eye(7) * 1e-5], 1); s = np.abs(r).reshape(-1, 2).max(1); k = np.repeat(1 / np.maximum(1, s / (2.5 * np.median(s) + 1e-9)), 2); A = (J * k[:, None]).T @ J + np.diag(tame ** 2); dp = np.linalg.solve(A, -(J * k[:, None]).T @ r - tame ** 2 * p); p += dp
        if np.abs(dp).max() < 1e-8: break
    return moved(c0, p)
def spread(C, A, want, keep, stiff):
    """The smoothest field of moves (a sheet of thin metal in space) that A asks for in the pictures; `want`: (centre, move, weight) in space; `keep`: weights with which centres stay."""
    n = len(C); G = -np.linalg.norm(C[:, None] - C[None], axis=2); L = np.c_[np.ones(n), C / .1]; # moves = G w + L a,  L' w = 0
    q, _ = np.linalg.qr(L, mode="complete"); N = q[:, 4:]; B = np.c_[G @ N, L]; m = B.shape[1]; E = np.zeros((m, m)); E[:n - 4, :n - 4] = N.T @ G @ N; E = (E + E.T) / 2 * stiff + 1e-9 * np.eye(m)
    M = np.zeros((3 * m, 3 * m)); y = np.zeros(3 * m)
    for a in range(3): M[a * m:(a + 1) * m, a * m:(a + 1) * m] += E + (B * keep[:, None]).T @ B
    R = np.zeros((2 * len(A), 3 * m)); q = np.zeros(2 * len(A))
    for i, (k, J, r, w) in enumerate(A):  # (one centre k, how the picture point goes with its move (2, 3), what is wanted (2), weight)
        for a in range(3): R[2 * i:2 * i + 2, a * m:(a + 1) * m] = np.outer(J[:, a], B[k]) * np.sqrt(w)
        q[2 * i:2 * i + 2] = r * np.sqrt(w)
    M += R.T @ R; y += R.T @ q
    for k, v, w in want or []:
        for a in range(3): M[a * m:(a + 1) * m, a * m:(a + 1) * m] += w * np.outer(B[k], B[k]); y[a * m:(a + 1) * m] += w * v[a] * B[k]
    s = np.linalg.solve(M, y).reshape(3, m); w = N @ s[:, :n - 4].T; return lambda X: np.concatenate([-np.linalg.norm(X[i:i + 3000, None] - C[None], axis=2) @ w for i in range(0, len(X), 3000)]) + np.c_[np.ones(len(X)), X / .1] @ s[:, n - 4:].T
def side(v, V, T3, places, cams):
    """A picture from the side, the head looking to the right, seen from its right: the finder is not sure there. Its camera and what our head lacks come from its outline
    against the plain ground, and from points read by hand (v["side"]: numbers as the finder's -> pixels)."""
    P = v["camera"]; cam = look(P["cam"], P["look"], P["fov"], P["w"], P["h"], P.get("up", (0, 1, 0))); im = cv2.imread(v["target"])[:, :, :3]; H, W = im.shape[:2]; cam["f"] *= H / cam["h"]; cam["w"], cam["h"] = W, H; o = outline(im); pts = v["side"]; ids = [int(k) for k in pts if k.isdigit()]
    def seen(i):  # (where the views that turn to that side have it)
        c = [(np.linalg.norm(np.array(q["rot"][2]) - [-.8, 0, .6]), X[i]) for X, ok, w, q, *_ in places if ok[i] and w[i] > 0]; return min(c, key=lambda t: t[0])[1]
    LX = np.array([(v.get("own") or {}).get(i, seen(i)) for i in ids]); LT = np.array([pts[str(i)] for i in ids], float); fore = np.arange(20, 49, 5.)
    for turn_ in range(7):
        mm = cam["f"] / 1500; r1, m1, f1 = profile(o, mm); o2, X2 = outline_mesh(V, T3, cam); r2, m2, f2 = profile(o2, mm); r1, r2 = np.r_[m1[0] - fore * mm, r1], np.r_[m2[0] - fore * mm, r2]; at = lambda f, r: np.interp(r, np.arange(len(f)), f); T = np.stack([at(f1, r1), r1], 1); X = np.stack([np.interp(r2, np.arange(len(X2)), X2[:, a]) for a in range(3)], 1); n = len(fore); wo = np.ones(len(T)); wo[n:n + 3] = .3  # (lashes stand before the hollow over the nose)
        cam = solve_camera(cam, np.r_[X, LX], np.r_[T, LT], np.r_[wo * .6, np.full(len(LX), 3.)])
    v["_ids"] = np.r_[np.full(len(X), -1), ids]; XX, TT, ww = np.r_[X, LX], np.r_[T, LT], np.r_[wo, np.full(len(LX), 1.)] * v.get("weight", 1.); d = TT - project(cam, XX); e = np.linalg.norm(d, axis=1) / cam["f"] * np.linalg.norm(XX - cam["eye"], axis=1) * 1000; b = cam["rot"][2]
    print(f"{v['target'].split('/')[-1]}: seen from {np.degrees(np.arctan2(-b[0], b[2])):.1f} degrees to its right, outline and marks off by {e.mean():.2f} mm (nose {e[n:n + 13].mean():.2f}, mouth and chin {e[n + 13:].mean():.2f})"); cams.append({**for_page(cam), "name": v.get("name", "side")}); return XX, np.ones(len(XX), bool), ww, cam, TT, d, e
def solve(job):
    H = np.load(job["head"]); V, F = H["V"].astype(float), H["F"]; T3 = triangles(F); free = H["w"].astype(float) if "w" in H else np.ones(len(V)); n = 468; places, out, cams = [], [], []
    for v in job["views"]:
        if "side" in v: continue
        P = v["camera"]; c = look(P["cam"], P["look"], P["fov"], P["w"], P["h"], P.get("up", (0, 1, 0))); a, b = cv2.imread(v["ours"])[:, :, :3], cv2.imread(v["target"])[:, :, :3]; o, so = find(a, v.get("box_ours")); t, st = find(b, v.get("box")); o = o * (c["w"] / a.shape[1])
        tri, bar = hit(V, T3, c["eye"], rays(c, o)); ok = tri >= 0; X = np.zeros((n, 3)); X[ok] = (V[T3[tri[ok]]] * bar[ok][:, :, None]).sum(1)
        for i, x in (v["known"](V, t) if callable(v.get("known")) else {}).items(): X[i] = x; ok[i] = True  # (what is known of our head's own lines counts more than what the finder makes of our drawing)
        w = np.ones(n) * v.get("weight", 1); w[OVAL] *= .25; w[~ok] = 0
        if v.get("only") == "mouth": w[np.setdiff1d(np.arange(n), LIPS)] *= .02
        soft = w.copy() if v.get("only") != "mouth" else ok * v.get("weight", 1.); soft[LIPS] *= .3; soft[[10, 338, 297, 332, 284, 103, 67, 109, 54]] *= .3
        # (the picture may be cut out tighter or wider than ours: first the same place with another focal length, turned until the faces lie on each other)
        g = {**c, "w": b.shape[1], "h": b.shape[0]}; s = np.sqrt(((t[ok] - t[ok].mean(0)) ** 2).sum() / ((o[ok] - o[ok].mean(0)) ** 2).sum()); g["f"] = c["f"] * s
        for _ in range(4): m = (project(g, X[ok]) - t[ok]).mean(0) / g["f"]; g["rot"] = turn(np.array([m[1], m[0], 0])) @ g["rot"]
        cam = solve_camera(g, X[ok], t[ok], soft[ok]); d = t - project(cam, X); mm = lambda e: np.linalg.norm(e, axis=1) / cam["f"] * np.linalg.norm(X - cam["eye"], axis=1) * 1000; e = mm(d); inn = ok & ~np.isin(np.arange(n), OVAL); print(f"{v['target'].split('/')[-1]}: finder {st:.0f}/{so:.0f}, off by {e[inn].mean():.2f} mm (nine in ten under {np.percentile(e[inn], 90):.2f}), its camera {np.linalg.norm(cam['eye'] - X[ok].mean(0)):.2f} m away, {cam['f'] / np.linalg.norm(cam['eye'] - X[ok].mean(0)) / 1000:.2f} px a mm")
        cams.append({**for_page(cam), "name": v.get("name", v["target"].split("/")[-1].split(".")[0])}); places.append((X, ok, w, cam, t, d, e))
    for v in job["views"]:
        if "side" in v: places.append(side(v, V, T3, places, cams))
    # centres: every point where each view sees it (two pictures see the same number at nearly the same place: they become one), then still points all over the rest
    C, A, own = [], [], {}
    for vi, (X, ok, w, cam, t, d, e) in enumerate(places):
        for i in np.where(ok)[0]:
            if w[i] <= 0: continue
            if len(X) == n and i in own and np.linalg.norm(C[own[i]] - X[i]) < .004: k = own[i]
            else:
                k = len(C); C.append(X[i])
                if len(X) == n: own.setdefault(i, k)
            h = 1e-5; J = np.stack([(project(cam, X[i] + np.eye(3)[a] * h) - project(cam, X[i])) / h for a in range(3)], 1); s = cam["f"] / np.linalg.norm(X[i] - cam["eye"]); A.append((k, J / s, d[i] / s * job.get("step", 1.0), w[i] / (.0006 ** 2)))
    # the ears by their marks (v["ear"], v["ear_l"]: names as in lib.EAR -> pixels), in every view that shows them; the left ear takes the right one's moves, mirrored (H["mir"]: which point is which on the other side)
    vs = [next(v for v in job["views"] if v.get("name", v["target"].split("/")[-1].split(".")[0]) == c["name"]) for c in cams]; marks = [{}, {}]
    for v, pl in zip(vs, places):
        cam = pl[3]
        for l, key in enumerate(("ear", "ear_l")):
            for name, t in v.get(key, {}).items():
                m = EAR[name]; m = [int(i) for i in H["mir"][m[:3]]] + m[3:] if l else m; X = on_mesh(V, m); k = marks[l].setdefault(name, len(C))
                if k == len(C): C.append(X)
                J = np.stack([(project(cam, X + np.eye(3)[a] * 1e-5) - project(cam, X)) / 1e-5 for a in range(3)], 1); s = cam["f"] / np.linalg.norm(X - cam["eye"]); A.append((k, J / s, (np.array(t) - project(cam, X)) / s * job.get("step", 1.0), job.get("ears", .35) / (.0006 ** 2)))
    if marks[0]:
        for name in marks[0]:
            if name not in marks[1]: m = EAR[name]; marks[1][name] = len(C); C.append(on_mesh(V, [int(i) for i in H["mir"][m[:3]]] + m[3:]))
    keep = [0.] * len(C); mid = np.array(C).mean(0)
    for i, wt in job.get("keep", []): C.append(V[i]); keep.append(wt / (.0006 ** 2))
    still = np.where((free < .02) & (np.linalg.norm(V - mid, axis=1) < .20))[0]; _, one = np.unique(np.round(V[still] / .015).astype(int), axis=0, return_index=True)
    for i in still[one]: C.append(V[i]); keep.append(1 / (.0003 ** 2))
    C = np.array(C); move = spread(C, A, None, np.array(keep), job.get("stiff", 6e3))
    if marks[0]: M = move(C); M = {n: (M[k] + M[marks[1][n]] * [-1, 1, 1] * (.5 if len(vs) and n in next((v.get("ear_l", {}) for v in vs if v.get("ear_l")), {}) else 0)) / (1.5 if n in next((v.get("ear_l", {}) for v in vs if v.get("ear_l")), {}) else 1) for n, k in marks[0].items()}; move = spread(C, A, [(marks[1][n], m * [-1, 1, 1], 1. / (.0006 ** 2)) for n, m in M.items()], np.array(keep), job.get("stiff", 6e3)); print("  ear: moves (mm, outwards, up, ahead)", {n: (M[n] * [-1000, 1000, 1000]).round(1).tolist() for n in ("top", "back", "lobe", "trag") if n in M})
    D = move(V) * free[:, None]
    M = move(C); left = [np.linalg.norm(J @ M[k] - r) * 1000 for k, J, r, w in A]; print(f"moves: mean {np.linalg.norm(D[free > .5], axis=1).mean() * 1000:.2f} mm, most {np.linalg.norm(D, axis=1).max() * 1000:.2f}; what stays by this field: {np.mean(left):.2f} mm")
    P = {}
    for v, (X, ok, w, cam, t, *_) in zip(vs, places):  # (what lies where in which picture, for skin.py: number (-1: none), place, pixel)
        E = [(on_mesh(V, EAR[n]), t2) for n, t2 in v.get("ear", {}).items()] + [(on_mesh(V, [int(i) for i in H["mir"][EAR[n][:3]]] + EAR[n][3:]), t2) for n, t2 in v.get("ear_l", {}).items()]; nm = v.get("name", "view"); P[nm + "_n"] = np.r_[np.where(ok)[0] if len(X) == n else v.get("_ids", np.full(int(ok.sum()), -1)), np.full(len(E), -2)]; P[nm + "_X"] = np.concatenate([X[ok]] + [np.array([e[0] for e in E]).reshape(-1, 3)]); P[nm + "_t"] = np.concatenate([t[ok]] + [np.array([e[1] for e in E], float).reshape(-1, 2)])
    np.savez_compressed(job["out"].rsplit(".", 1)[0] + "-places.npz", **P); np.savez_compressed(job["out"], d=D.astype(np.float32)); json.dump(cams, open(job["out"].rsplit(".", 1)[0] + "-cameras.json", "w"), indent=1); return D, cams, places
if __name__ == "__main__": solve(json.load(open(sys.argv[1])))
