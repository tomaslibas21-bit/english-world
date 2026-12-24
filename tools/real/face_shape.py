"""A face by its measures. The free body's faces have small, half closed eyes and little else to tell people apart by; here a
face gets the sizes real faces have (Farkas' averages for women and men), and each person's own sizes after their portrait.
`face_points.npz`: where 468 measured places (numbered as MediaPipe's face mesh numbers them) lie on the free body's net.
    V = shape(V, man, more={...}, eye_len=33.5, mouth_w=53)     `more`: on top of the average, the rest: as they are said. V: all the body's points in dm as human.py has them (y up, z to the front)
Sizes in mm for a face of AVERAGE height; a larger head gets them larger. Missing ones: the average's."""
import numpy as np, os
from human import BASE_V, BASE_F, BASE_G, target, group
_Q = np.load(os.path.dirname(os.path.abspath(__file__)) + "/face_points.npz"); I, B = _Q["I"].astype(int), _Q["B"].astype(float)
at = lambda V: (V[I] * B[..., None]).sum(1)
#            women, men
AVERAGE = dict(face_w=(134, 142), cheek_w=(121, 130), jaw_w=(101, 113), chin_w=(38, 45), eye_len=(30.7, 31), eye_open=(10.6, 9.8), ball=(12.5, 12.4), deep=(.4, 1.0), fold=(.9, .6), eye_gap=(32, 33.5), eye_tilt=(5, 3), eye_nose=(42, 45), nose_w=(33, 37), nose_tip=(0, 0), nose_mouth=(13, 15),
               mouth_w=(50, 54), lip_up=(8.2, 7.2), lip_low=(9.8, 9.2), mouth_chin=(33, 39), ridge=(-1.2, 0), cheek_out=(1.0, 0), nose_bridge=(-.6, 0), chin_out=(0, 1), lips_out=(.6, 0))
REYE = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]; LEYE = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]
UPO, UPI = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291], [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308]; LOO, LOI = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291], [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308]
SIDE = {234: 454, 93: 323, 132: 361, 58: 288, 172: 397, 136: 365, 150: 379, 149: 378, 176: 400, 148: 377, 152: 152}  # the outline, from the ear down to the chin
# the lids' edge and what lies round it: five rings of 28 points on the left eye, each from the middle of the upper lid outwards and round
LIDS = [[13352, 13353, 13358, 13357, 13356, 13355, 13354, 13377, 13376, 13375, 13379, 13366, 13374, 13373, 13372, 13370, 13368, 13367, 13378, 13362, 13361, 13360, 13365, 13363, 13364, 13369, 13371, 13359],
        [6785, 6784, 6790, 6793, 6796, 6799, 6802, 6805, 6808, 6811, 11693, 6814, 6817, 6820, 6825, 6828, 6831, 6834, 11695, 6837, 6856, 6853, 6850, 6847, 6886, 6844, 6841, 6838],
        [11465, 11466, 11467, 11468, 11469, 11470, 11471, 11472, 11473, 11474, 11742, 11475, 11476, 11477, 11478, 11479, 11480, 11481, 11743, 11482, 11489, 11488, 11487, 11486, 11490, 11485, 11484, 11483],
        [6787, 6786, 6791, 6794, 6797, 6800, 6803, 6806, 6809, 6812, 11692, 6815, 6818, 6821, 6824, 6827, 6830, 6833, 11694, 6836, 6857, 6854, 6851, 6848, 6884, 6845, 6842, 6839],
        [6789, 6788, 6792, 6795, 6798, 6801, 6804, 6807, 6810, 6813, 11691, 6816, 6819, 6822, 6823, 6826, 6829, 6832, 11696, 6835, 6858, 6855, 6852, 6849, 6885, 6846, 6843, 6840]]
from scipy.spatial import cKDTree
MIRROR = np.full(13380, -1); MIRROR[:] = cKDTree(BASE_V[:13380]).query(BASE_V[:13380] * [-1, 1, 1])[1]
def _inside():
    """what lies behind the lids' edge, inside the eye's hollow"""
    nb = {}
    for f, g in zip(BASE_F, BASE_G):
        if g == "body":
            for i in range(len(f)): nb.setdefault(f[i], set()).update((f[i - 1], f[(i + 1) % len(f)]))
    seen, new = set(LIDS[0]) | set(LIDS[1]), set(LIDS[0]); r = set()
    while new: new = {j for i in new for j in nb[i]} - seen; seen |= new; r |= new
    return np.array(sorted(r))
INSIDE = _inside()
def _spokes():
    """from every point of the lids' ring outwards over the skin, as far as the net goes on straight"""
    nb, fa, body = {}, {}, [f for f, g in zip(BASE_F, BASE_G) if g == "body"]
    for k, f in enumerate(body):
        for i in range(len(f)): nb.setdefault(f[i], set()).update((f[i - 1], f[(i + 1) % len(f)])); fa.setdefault(f[i], []).append(k)
    def ahead(a, b): s = [x for x in nb[b] if x != a and not any(a in body[k] and x in body[k] for k in fa[b])]; return s[0] if len(s) == 1 else None
    r = []
    for j in range(28):
        c = [l[j] for l in LIDS]
        while len(c) < 13 and (x := ahead(c[-2], c[-1])) is not None: c.append(x)
        r.append(c)
    return r
SPOKES = _spokes()
def sizes(V):
    """The measures of a face as it is (mm)."""
    p = at(V) * 100; y = lambda i: p[i][1]; x = lambda i: p[i][0]; ey = (y(33) + y(263) + y(133) + y(362)) / 4
    return dict(face_w=x(454) - x(234), cheek_w=x(361) - x(132), jaw_w=x(397) - x(172), chin_w=x(400) - x(176), eye_len=x(133) - x(33), eye_open=max(p[REYE][:, 1]) - min(p[REYE][:, 1]) if 0 else y(159) - y(145), eye_gap=x(362) - x(133), eye_tilt=float(np.degrees(np.arctan2(y(33) - y(133), x(133) - x(33)))), eye_nose=ey - y(2), nose_w=x(358) - x(129), nose_mouth=y(2) - y(0), mouth_w=x(291) - x(61), lip_up=y(0) - y(13), lip_low=y(14) - y(17), mouth_chin=y(17) - y(152), eye_chin=ey - y(152))
def pull(V, L, r, part=None):
    """Moves places on the net ({number: (x, y, z) in mm}) and, less and less, what lies round them (`r` mm); `part`: how much each point takes part."""
    k = list(L); A = V if part is None else V; C = at(A)[k] * 100; want = np.array([L[i] for i in k], float); K = np.exp(-((C[:, None] - C[None]) ** 2).sum(-1) / (2 * r * r)); w = np.linalg.solve(K + np.eye(len(k)) * .02, want); near = np.where((V[:, 1] > V[:13380, 1].max() - 3.4))[0]; P = V[near] * 100; d2 = ((P[:, None] - C[None]) ** 2).sum(-1); D = np.exp(-d2 / (2 * r * r)) @ w; D = D if part is None else D * part[near, None]; V = V.copy(); V[near] += D / 100; return V
def jaw_part():
    m = target("expression/units/caucasian/mouth-open"); y = -m[:, 1]; return np.clip(y / y[:13380].max() * 1.8, 0, 1)
def shape(V, man, more={}, **own):
    k = 1 if man else 0; W = {n: v[k] for n, v in AVERAGE.items()}; W = {n: v + more.get(n, 0) for n, v in W.items()}; W.update(own); size = own.get("size", 1.0); W = {n: (v if n == "eye_tilt" else v * size) for n, v in W.items()}
    # ---- first the large: where eyes, nose, mouth and chin are, how wide the outline is
    for _ in range(3):
        S = sizes(V); p = at(V) * 100; L = {}; down = W["eye_nose"] - S["eye_nose"]; mouth = down + W["nose_mouth"] - S["nose_mouth"]; chin = mouth + W["lip_up"] + W["lip_low"] + W["mouth_chin"] - S["lip_up"] - S["lip_low"] - S["mouth_chin"]; y0, y1, y2 = p[2][1], (p[61][1] + p[291][1]) / 2, p[152][1]
        wide = [(p[234][1], (W["face_w"] - S["face_w"]) / 2), (p[132][1], (W["cheek_w"] - S["cheek_w"]) / 2), (p[172][1], (W["jaw_w"] - S["jaw_w"]) / 2), (p[176][1], (W["chin_w"] - S["chin_w"]) / 2), (p[152][1], 0)]; wy, wx = np.array(wide)[::-1].T
        for a, b in SIDE.items(): dy = -np.interp(-p[a][1], [-p[234][1], -y1, -y2], [0, mouth * .7, chin]); dx = float(np.interp(p[a][1], wy, wx)); L[a] = (-dx, dy, 0); L[b] = (dx, dy, 0) if a != b else (0, dy, 0)
        for i in (2, 1, 4, 98, 327): L[i] = (0, -down, 0)
        for i in (61, 291, 13, 14, 0, 17): L[i] = (0, -mouth, 0)
        for i in (18, 200, 199): L[i] = (0, -(mouth * .5 + chin * .5), 0)
        for i in (33, 133, 263, 362, 168, 6, 10, 67, 297, 105, 334): L[i] = (0, 0, 0)
        V = pull(V, L, 24)
    # ---- the eyes: as long, as open and as tilted as they should be, the lids lying on a ball of real size
    eyes = []; S = sizes(V)
    for s, sg in (("l", 1), ("r", -1)):
        g = group(f"helper-{s}-eye"); LO = [np.array(l) if sg > 0 else MIRROR[l] for l in LIDS]; e = V[g] * 100; c0 = (e.max(0) + e.min(0)) / 2; r0 = np.ptp(e[:, 1]) / 2; f = lambda P: (P - c0) * [sg, 1, 1]; O = [f(V[l] * 100) for l in LO]; xi, xo = O[1][21:23, 0].mean(), O[1][7, 0]; q = np.clip((O[1][:, 0] - xi) / (xo - xi) * 2 - 1, -1, 1); up = np.array([j < 7 or j > 22 for j in range(28)]); top = (.64 * W["eye_open"]) * np.where(q < -.12, 1 - (np.maximum(0, -.12 - q) / .88) ** 2.7, 1 - (np.maximum(0, q + .12) / 1.12) ** 2.05); low = -(.36 * W["eye_open"]) * np.where(q < .22, 1 - (np.maximum(0, .22 - q) / 1.22) ** 2.0, 1 - (np.maximum(0, q - .22) / .78) ** 2.5)
        t = np.tan(np.radians(W["eye_tilt"])); half = W["eye_len"] / 2; r1 = W["ball"]; c1 = np.array([sg * (W["eye_gap"] / 2 + half * .985), c0[1] - .25 * size, c0[2] + (r0 - r1) - W["deep"]]); line = q * half * t - .15 * W["eye_open"] - .5 * size; rnd = .55 * size * np.clip((np.abs(q) - .55) / .4, 0, 1) * np.where(np.isin(np.arange(28), (7, 21, 22)), 0, np.where(up, 1, -1)); M = np.c_[q * half + .015 * half, line + np.where(up, top, low) + rnd]
        def on(M, off):  # (on the ball where there is one under it; towards the corners, which lie beside it, a smooth line)
            d2 = (M ** 2).sum(1); xc = np.where(q < 0, 1 - .015, 1.015) * half; zc = np.where(q < 0, r1 * .72, r1 * .42); return np.maximum(np.sqrt(np.maximum((r1 + off) ** 2 - d2, 0)), zc + (r1 + off - .9 * size - zc) * (1 - np.clip(np.abs(M[:, 0]) / xc, 0, 1) ** 1.7))
        m0 = np.c_[M * .985, on(M * .985, .35 * size)]; out_ = M - np.r_[[[0, -.05 * W["eye_open"]]]]; out_ /= np.linalg.norm(out_, axis=1, keepdims=True); m1 = np.c_[M, on(M, 1.15 * size)]; N_ = [m0, m1]
        for k_ in (2, 3, 4): d = O[k_] - O[1]; N_.append(m1 + d * [1.05, 1.0, 1.0] + np.c_[np.zeros((28, 2)), -(O[1][:, 2] - m1[:, 2]) * 0])
        for l, n in zip(LO, N_): V[l] = V[l]
        L4o, L4n = O[4], N_[4]; ring = np.arange(0, 28, 1); C = L4o[ring] * [sg, 1, 1] + c0; want = (L4n[ring] * [sg, 1, 1] + c1) - C; near = np.setdiff1d(np.where(np.linalg.norm(V[:13380] * 100 - c0, axis=1) < 46)[0], np.concatenate(LO)); rr = 7.5; K = np.exp(-((C[:, None] - C[None]) ** 2).sum(-1) / (2 * rr * rr)); w = np.linalg.solve(K + np.eye(len(ring)) * .05, want); P = V[near] * 100; dist = np.linalg.norm(P - c0, axis=1); G = np.exp(-((P[:, None] - C[None]) ** 2).sum(-1) / (2 * rr * rr)); inside = np.isin(near, INSIDE if sg > 0 else MIRROR[INSIDE]); D = G @ w; C0 = O[0] * [sg, 1, 1] + c0; w0 = np.linalg.solve(np.exp(-((C0[:, None] - C0[None]) ** 2).sum(-1) / 32) + np.eye(28) * .05, (m0 * [sg, 1, 1] + c1) - C0); Pi = P[inside]; Q_ = Pi + np.exp(-((Pi[:, None] - C0[None]) ** 2).sum(-1) / 32) @ w0 - c1; ln = np.linalg.norm(Q_, axis=1, keepdims=True); Q_ = Q_ * np.maximum(1, (r1 + .25) / ln); D[inside] = Q_ + c1 - Pi; V = V.copy(); V[near] += D / 100
        for l, n in zip(LO, N_): V[l] = (n * [sg, 1, 1] + c1) / 100
        for j, k_ in zip((23, 24, 25, 26, 27, 0, 1, 2, 3, 4, 5, 6), (.2, .5, .8, 1, 1, 1, 1, 1, 1, .9, .6, .3)):  # (the fold above the lid)
            for n_, z_, y_ in ((5, -.35, 0), (6, -1.0, 0), (7, .15, -.25), (8, .55, -.45), (9, .35, -.25)): v = SPOKES[j][n_]; v = v if sg > 0 else MIRROR[v]; V[v] += np.array([0, y_, z_]) * W["fold"] * k_ / 100
        eyes.append((g, (c1 + (e - c0) * r1 / r0) / 100))
    # ---- nose, lips, and what stands out how far
    p = at(V) * 100; S = sizes(V); dw = (W["nose_w"] - S["nose_w"]) / 2; L = {}
    for a, b in ((129, 358), (48, 278), (64, 294), (98, 327), (49, 279), (102, 331)): L[a] = (-dw * (1 if a in (129, 48, 64) else .6), 0, 0); L[b] = (-L[a][0], 0, 0)
    for i in (1, 4, 5, 195, 6): L[i] = (0, W["nose_tip"] if i in (1, 4) else 0, 0)
    V = pull(V, L, 7); jaw = jaw_part()
    for _ in range(2):
        S = sizes(V); p = at(V) * 100; k_ = W["mouth_w"] / S["mouth_w"]; my = (p[13][1] + p[14][1]) / 2; up, lo = {}, {}; a, b = W["lip_up"] / S["lip_up"], W["lip_low"] / S["lip_low"]
        for i in UPO + UPI: y = p[i][1] - my; up[i] = (p[i][0] * (k_ - 1), y * (a - 1) if i in UPO[1:-1] else 0, (W["lips_out"] if i in UPO[1:-1] else 0) * .5)
        for i in LOO + LOI: y = p[i][1] - my; lo[i] = (p[i][0] * (k_ - 1), y * (b - 1) if i in LOO[1:-1] else 0, (W["lips_out"] if i in LOO[1:-1] else 0) * .5)
        U = pull(V, up, 5.5, 1 - jaw); V = U + (pull(V, lo, 5.5, jaw) - V)
    L = {}
    for i in (105, 334, 66, 296, 107, 336, 9, 8): L[i] = (0, 0, W["ridge"])
    for i in (50, 280, 117, 346, 118, 347): L[i] = (np.sign(p[i][0]) * W["cheek_out"] * .5, 0, W["cheek_out"])
    for i in (6, 197, 195): L[i] = (0, 0, W["nose_bridge"])
    for i in (152, 175, 199, 200): L[i] = (0, 0, W["chin_out"])
    V = pull(V, L, 11)
    for g, e in eyes: V[g] = e
    return V
