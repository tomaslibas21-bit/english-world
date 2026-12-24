"""The main characters' movements (mocap.py has the recordings): cycles without a limp, feet that stand still while they
stand, a stride and a width of step of one's own, a run at running speed, and longer pieces of standing and talking.
python3 moves.py man-j.npz MOCAP_DIR out.npz [sheet.png]   (the second folder of recordings lies beside it: MOCAP_DIR2)"""
import numpy as np, sys, os
sys.path.insert(0, __file__.rsplit("/", 1)[0])
import mocap
from mocap import BONES, PARENT, mat, quat, forward, axis, _exp, _log, _mean, eul
I = {b: i for i, b in enumerate(BONES)}; T = lambda R: np.swapaxes(R, -1, -2); S = np.diag([-1., 1, 1]); SWAP = [BONES.index(b[:-1] + {"l": "r", "r": "l"}[b[-1]]) if b[-2:] in ("_l", "_r") else i for i, b in enumerate(BONES)]
smooth = lambda x: x * x * (3 - 2 * x)
def mirror(q, m): return quat(S @ mat(q)[:, SWAP] @ S), m * [-1, 1, 1]
def blend(a, b, t): b = b * np.where((a * b).sum(-1, keepdims=True) < 0, -1, 1); q = a * (1 - t) + b * t; return q / np.linalg.norm(q, axis=-1, keepdims=True)
def even(q, m, k=1.0):
    """The left and the right half made alike: a cycle and its mirror image half a cycle later, laid over each other."""
    n = len(q); a, b = mirror(q, m); a, b = np.roll(a, n // 2, 0), np.roll(b, n // 2, 0); return blend(q, a, k / 2), m * (1 - k / 2) + b * k / 2
def resample(q, m, n):
    t = np.arange(n) / n * len(q); i = np.floor(t).astype(int); f = (t - i)[:, None]; j = (i + 1) % len(q); return blend(q[i], q[j], f[..., None]), m[i] * (1 - f) + m[j] * f
def points(J, d):
    """Heel and ball on the ground under a standing foot, and the toe's tip."""
    a, b = J[f"foot_{d}"], J[f"ball_{d}"]; u = b - a; u[1] = 0; u /= np.linalg.norm(u); return np.array([[a[0], 0, a[2]] - u * .062, [b[0], 0, b[2]], [b[0], 0, b[2]] + u * .072])
def leg(q, m, J, d, ankle, foot, knee=None):
    """Bends hip and knee (they keep their plane) so that the ankle comes to `ankle` (frames x 3) and the foot is turned as `foot`."""
    M = mat(q); W, X = forward(q, m, J); h, k, a = (X[f"{b}_{d}"] for b in ("thigh", "calf", "foot")); l1 = np.linalg.norm(J[f"calf_{d}"] - J[f"thigh_{d}"]); l2 = np.linalg.norm(J[f"foot_{d}"] - J[f"calf_{d}"]); D = ankle - h; L = np.linalg.norm(D, axis=1); far = L > (l1 + l2) * .9985; L = np.minimum(L, (l1 + l2) * .9985); u = D / np.linalg.norm(D, axis=1, keepdims=True)
    p = (k - (h + a) / 2) + W["pelvis"] @ np.array([0, 0, .02]); p -= u * (p * u).sum(1, keepdims=True); p /= np.linalg.norm(p, axis=1, keepdims=True); x = (l1 ** 2 - l2 ** 2 + L ** 2) / (2 * L); y = np.sqrt(np.maximum(0, l1 ** 2 - x ** 2)); e1 = u * x[:, None] + p * y[:, None]; e2 = u * L[:, None] - e1
    def turn(rest, now, side):
        r = rest / np.linalg.norm(rest); z = np.array([0, 0, 1.]); z = z - r * (z @ r); z /= np.linalg.norm(z); B0 = np.stack([r, z, np.cross(r, z)], 1); r1 = now / np.linalg.norm(now, axis=1, keepdims=True); z1 = side - r1 * (side * r1).sum(1, keepdims=True); z1 /= np.linalg.norm(z1, axis=1, keepdims=True); return np.stack([r1, z1, np.cross(r1, z1)], 2) @ B0.T
    A, B = turn(J[f"calf_{d}"] - J[f"thigh_{d}"], e1, p), turn(J[f"foot_{d}"] - J[f"calf_{d}"], e2, p); M[:, I[f"thigh_{d}"]] = T(W["pelvis"]) @ A; M[:, I[f"calf_{d}"]] = T(A) @ B; M[:, I[f"foot_{d}"]] = T(B) @ foot; return quat(M), far
def ground(q, m, J, metres, stride=1.0, apart=None, out=0.0, up=.13, slow=.36, sink=0.0, lift=1.0):
    """Feet that stand: while a foot is down its heel, then its ball stays where it is. `stride`: how much longer the steps get,
    `apart`: between the feet (m), `out`: toes turned out (degrees). Returns the turns, the hips, the metres of a cycle and when each foot is down."""
    n = len(q); q = q.copy(); m = m.copy(); W, X = forward(q, m, J); low = np.minimum(*[(X[f"foot_{d}"][:, None] + np.einsum("nij,kj->nki", W[f"foot_{d}"], points(J, d)[:2] - J[f"foot_{d}"]))[..., 1].min(1) for d in "lr"]); m[:, 1] -= np.percentile(low, 25) + sink; W, X = forward(q, m, J); way = np.arange(n)[:, None] / n * metres * stride * np.array([[0, 0, 1.]]); on, far = {}, {}
    A, R, B = {}, {}, {}
    for d in "lr":
        P = points(J, d); F = W[f"foot_{d}"]; a = X[f"foot_{d}"].copy()
        # (the sole flat in the middle of the step, the toes as far out as wanted)
        rel = P - J[f"foot_{d}"]; H = a[:, 1] + (F @ rel[0])[:, 1]; Bl = a[:, 1] + (F @ rel[1])[:, 1]; w = np.exp(-((np.minimum(H, Bl) - np.minimum(H, Bl).min()) / .012) ** 2) * np.exp(-((H - Bl) / .03) ** 2); f = F @ np.array([0, 0, 1.]); pitch = (np.arcsin(np.clip(f[:, 1], -1, 1)) * w).sum() / w.sum(); yaw = np.arctan2((f[:, 0] * w).sum(), (f[:, 2] * w).sum()); side = 1 if d == "l" else -1; u0 = J[f"ball_{d}"] - J[f"foot_{d}"]; own = np.arctan2(u0[0], u0[2]); want = side * np.radians(out) - own
        F = axis("Y", np.array([want - yaw]))[0] @ F; f = F @ np.array([0, 0, 1.]); ax = np.cross(f, [0, 1., 0]); ax /= np.linalg.norm(ax, axis=1, keepdims=True); F = _exp(ax * -pitch) @ F; R[d] = F; toe = mat(q)[:, I[f"ball_{d}"]]; B[d] = toe
        a[:, 2] = a[:, 2] * stride; A[d] = a
    if apart is not None:
        c = {d: A[d][:, 0].mean() for d in "lr"}
        for d in "lr": A[d][:, 0] += (apart / 2 if d == "l" else -apart / 2) - (c[d]) * 1.0
    for d in "lr":
        P = points(J, d); rel = P - J[f"foot_{d}"]; bt = P[2] - J[f"ball_{d}"]; g = A[d] + way; Hw = [g + (R[d] @ r) for r in rel[:2]]; toe = g + (R[d] @ (J[f"ball_{d}"] - J[f"foot_{d}"])) + ((R[d] @ B[d]) @ bt); pts = np.stack([Hw[0], Hw[1], toe], 1); low = pts[..., 1].min(1); k = pts[..., 1].argmin(1); base = np.percentile(low, 8)
        v = np.stack([np.linalg.norm((np.roll(pts[:, j], -1, 0) + [[0, 0, metres * stride]] * (np.arange(n) == n - 1)[:, None] - pts[:, j])[:, [0, 2]], axis=1) for j in range(3)], 1) * n / (metres * stride); near = pts[..., 1] < low[:, None] + .03; v = np.where(near, (v + np.roll(v, 1, 0)) / 2, 9); ok = (low < base + up) & (v.min(1) < slow)
        # the longest run of frames on the ground (round the loop)
        best, c = (0, 0), 0
        for i in range(2 * n): c = c + 1 if ok[i % n] else 0; best = max(best, (min(c, n), i))
        ln, end = best; s = end - ln + 1; idx = np.arange(s, end + 1); off = np.zeros((ln, 3)); at = lambda i, j: pts[i % n, j] + [0, 0, metres * stride * (i // n)]
        for z in range(1, ln): j = k[idx[z] % n]; off[z] = off[z - 1] - (at(idx[z], j) - at(idx[z - 1], j)) * [1, 0, 1]
        off -= off.mean(0); off[:, 1] = -low[idx % n]; D = np.zeros((n, 3)); D[idx % n] = off; gap = n - ln
        for z in range(gap): t = (z + 1) / (gap + 1); i = (end + 1 + z) % n; D[i] = off[-1] * (1 - smooth(t)) + off[0] * smooth(t); D[i, 1] = max(D[i, 1], -low[i] + .004) + (lift - 1) * .05 * np.sin(np.pi * t)
        A[d] = A[d] + D; on[d] = (float(s % n) / n, float(ln) / n)
    for d in "lr": q, far[d] = leg(q, m, J, d, A[d], R[d])
    return q, m, metres * stride, on, (int(far["l"].sum()), int(far["r"].sum()))
def turn_to(q, m, on):
    """The cycle begins when the left foot comes down."""
    n = len(q); s = round(on["l"][0] * n); r = lambda o: ((o[0] - s / n) % 1, o[1]); return np.roll(q, -s, 0), np.roll(m, -s, 0), {d: r(on[d]) for d in "lr"}
def slide(q, m, J, metres, on):
    """How far heel, ball or toe (whichever is lowest) moves while the foot stands (cm), as a check; and how high it is then (cm, most)."""
    n = len(q); W, X = forward(q, m, J); o = []
    for d in "lr":
        P = points(J, d); s, l = round(on[d][0] * n), round(on[d][1] * n); at = lambda i: np.stack([X[f"foot_{d}"][i] + W[f"foot_{d}"][i] @ (P[0] - J[f"foot_{d}"]), X[f"foot_{d}"][i] + W[f"foot_{d}"][i] @ (P[1] - J[f"foot_{d}"]), X[f"ball_{d}"][i] + W[f"ball_{d}"][i] @ (P[2] - J[f"ball_{d}"])]); t = h = 0.
        for i in range(s, s + l - 1): a, b = at(i % n), at((i + 1) % n); j = a[:, 1].argmin(); st = b[j] - a[j] + [0, 0, metres / n]; t += np.hypot(st[0], st[2]); h = max(h, abs(a[j, 1]))
        o.append((round(t * 100, 2), round(h * 100, 2)))
    return o
