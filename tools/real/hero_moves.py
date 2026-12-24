"""Which recordings the two main characters move by, and how each carries themselves (moves.py does the work)."""
import numpy as np
import mocap, moves
from moves import even, ground, turn_to, resample, slide
from mocap import BONES, mat, quat, forward, axis, _exp
T_ = lambda R: np.swapaxes(R, -1, -2); I = {b: i for i, b in enumerate(BONES)}
# How the legs run (degrees; a share of the cycle, which begins when the foot comes down): the thigh ahead of upright, the bend of the knee,
# the foot's tip above level. Measures of people who run at 5 to 6 metres a second: down with a soft knee under a foot that is already on its
# way back, deepest when the weight is over it, off over the toes; then the heel comes up behind while the knee swings through and up, and
# the lower leg reaches out late and only a little.
RUN = dict(down=.265,
    thigh=[(0, 29), (.06, 22), (.11, 12), (.16, 0), (.21, -13), (.265, -26), (.32, -29), (.38, -22), (.44, -7), (.50, 11), (.56, 29), (.62, 44), (.68, 54), (.74, 57), (.80, 55), (.86, 49), (.92, 41), (.965, 34)],
    knee=[(0, 19), (.04, 30), (.08, 38), (.12, 41), (.16, 38), (.21, 27), (.265, 17), (.32, 30), (.38, 61), (.44, 90), (.50, 106), (.56, 108), (.62, 99), (.68, 82), (.74, 62), (.80, 41), (.86, 24), (.92, 14), (.965, 14)],
    foot=[(0, 7), (.035, 1), (.07, 0), (.12, 0), (.16, -6), (.20, -23), (.235, -43), (.265, -60), (.32, -80), (.38, -96), (.44, -103), (.50, -97), (.56, -78), (.62, -52), (.68, -24), (.74, 0), (.80, 17), (.86, 26), (.92, 24), (.965, 15)])
def curve(K, x):
    """Smooth all the way round."""
    from scipy.interpolate import CubicSpline; a = np.array(K + [(1, K[0][1])], float); return CubicSpline(a[:, 0], a[:, 1], bc_type="periodic")(np.asarray(x) % 1)
def runner(q, m, J, sec, apart, out, R=RUN):
    """Gives the recorded run (back, arms, hips' turns; it begins with the left foot coming down) legs that run as above. Returns turns, moves, metres."""
    n = len(q); q = q.copy(); m = m.copy(); m[:, 1:] = 0; W, X = forward(q, m, J); t = np.arange(n) / n; ln = R["down"]; l1 = np.linalg.norm(J["calf_l"] - J["thigh_l"]); l2 = np.linalg.norm(J["foot_l"] - J["calf_l"]); Y = np.array([0, 1., 0]); S = {}
    for d in "lr":
        sg = 1 if d == "l" else -1; x = (t - (0 if d == "l" else .5)) % 1; order = np.argsort(x); st = order[x[order] < ln]  # (the frames it stands, in their order)
        ph = curve(R["foot"], x); u0 = J[f"ball_{d}"] - J[f"foot_{d}"]; own = np.arctan2(u0[0], u0[2]); yaw = sg * np.radians(out); f = np.array([np.sin(yaw), 0, np.cos(yaw)]); ax = np.cross(f, Y); F = _exp(ax * np.radians(ph)[:, None]) @ axis("Y", np.array([yaw - own]))[0]
        a0 = np.cross([np.sin(own), 0, np.cos(own)], Y); bend = np.clip(-ph, 0, 50) * np.where(x < ln, 1, np.clip(1 - (x - ln) / .08, 0, 1)); B = _exp(a0 * np.radians(bend)[:, None]); P = moves.points(J, d); rel = [P[0] - J[f"foot_{d}"], P[1] - J[f"foot_{d}"], P[2] - J[f"ball_{d}"]]
        pts = np.stack([F @ rel[0], F @ rel[1], F @ u0 + (F @ B) @ rel[2]], 1); k = pts[..., 1].argmin(1); at = np.zeros((n, 3)); at[:, 1] = -pts[..., 1].min(1)  # the ankle over the ground when the sole touches it
        for a, b in zip(st[:-1], st[1:]): at[b, [0, 2]] = at[a, [0, 2]] - (pts[b, k[b]] - pts[a, k[b]])[[0, 2]]
        S[d] = dict(sg=sg, x=x, st=st, F=F, B=B, at=at, pts=pts, th=np.radians(curve(R["thigh"], x)), kn=np.radians(curve(R["knee"], x)))
    fore = lambda th, kn: l1 * np.sin(th) + l2 * np.sin(th - kn); at0 = {}
    # how fast: as fast as the foot goes back under the hip while it stands
    o = S["l"]; a, b = o["st"][0], o["st"][-1]; z = fore(o["th"], o["kn"]); v = (z[a] - z[b] + o["at"][b, 2] - o["at"][a, 2]) / ((o["x"][b] - o["x"][a]) * sec); metres = v * sec
    hy = np.full(n, np.nan)
    for d, o in S.items():
        st, x = o["st"], o["x"]; z = fore(o["th"], o["kn"]); rz = o["at"][:, 2] - v * x * sec; hz = (X[f"thigh_{d}"] - X["pelvis"])[:, 2]; o["z"] = rz + (z[st] + hz[st] - rz[st]).mean(); L = np.sqrt(l1 ** 2 + l2 ** 2 + 2 * l1 * l2 * np.cos(o["kn"])); o["ax"] = o["sg"] * (apart / 2 + .018 * np.sin(np.pi * np.clip((x - ln) / (1 - ln), 0, 1)) ** 2); h = X[f"thigh_{d}"]; r2 = (o["z"] - hz) ** 2 + (h[:, 0] - o["ax"]) ** 2; hy[st] = (o["at"][:, 1] + np.sqrt(np.maximum(L ** 2 - r2, .01)) - (h[:, 1] - X["pelvis"][:, 1]))[st]
    # in the air they fly: a throw between leaving the ground and coming down again
    dt = sec / n; i = 0; use = ~np.isnan(hy); g = np.where(~use)[0]
    for s in [k for k in range(n) if use[k] and not use[(k + 1) % n]]:
        e = s + 1
        while not use[e % n]: e += 1
        N = e - s; y0, y1 = hy[s], hy[e % n]; T = N * dt
        for j in range(1, N): u = j / N; hy[(s + j) % n] = y0 + (y1 - y0) * u + 9.81 / 2 * T * T * u * (1 - u)
    w = np.exp(-(np.arange(-4, 5) / 1.35) ** 2); w /= w.sum(); hy = sum(np.roll(hy, i) * c for i, c in zip(range(-4, 5), w)); m[:, 1] = hy - J["pelvis"][1]; W, X = forward(q, m, J)
    for d, o in S.items():
        h, x, st = X[f"thigh_{d}"], o["x"], o["st"]; th, kn = o["th"], o["kn"]; A = np.stack([o["ax"], h[:, 1] - l1 * np.cos(th) - l2 * np.cos(th - kn), h[:, 2] + fore(th, kn)], 1); G = np.stack([o["ax"], o["at"][:, 1], X["pelvis"][:, 2] + o["z"]], 1); a, b = st[0], st[-1]; u = np.clip((x - x[b]) / (1 - x[b]), 0, 1); u = u * u * (3 - 2 * u); A = A + (G[b] - A[b]) * (1 - u)[:, None] + (G[a] - A[a]) * u[:, None]; A[st] = G[st]
        low = A[:, 1] + o["pts"][..., 1].min(1); A[:, 1] += np.maximum(0, .012 * np.sin(np.pi * np.clip((x - ln) / (1 - ln), 0, 1)) - low); D = A - h; L = np.linalg.norm(D, axis=1); u = D / L[:, None]; L = np.minimum(L, (l1 + l2) * .9985); p = np.array([np.sin(o["sg"] * .10), 0, np.cos(o["sg"] * .10)]) - u * 0; p = p - u * (p * u).sum(1, keepdims=True); p /= np.linalg.norm(p, axis=1, keepdims=True); xx = (l1 ** 2 - l2 ** 2 + L ** 2) / (2 * L); y = np.sqrt(np.maximum(0, l1 ** 2 - xx ** 2)); e1 = u * xx[:, None] + p * y[:, None]; e2 = u * L[:, None] - e1
        def turn(rest, now, front):
            r = rest / np.linalg.norm(rest); z = np.array([0, 0, 1.]); z = z - r * (z @ r); z /= np.linalg.norm(z); B0 = np.stack([r, z, np.cross(r, z)], 1); r1 = now / np.linalg.norm(now, axis=1, keepdims=True); z1 = front - r1 * (front * r1).sum(1, keepdims=True); z1 /= np.linalg.norm(z1, axis=1, keepdims=True); return np.stack([r1, z1, np.cross(r1, z1)], 2) @ B0.T
        hinge = np.cross(e1, p); hinge /= np.linalg.norm(hinge, axis=1, keepdims=True); A1, A2 = turn(J[f"calf_{d}"] - J[f"thigh_{d}"], e1, np.cross(hinge, e1)), turn(J[f"foot_{d}"] - J[f"calf_{d}"], e2, np.cross(hinge, e2)); M = mat(q); M[:, I[f"thigh_{d}"]] = T_(W["pelvis"]) @ A1; M[:, I[f"calf_{d}"]] = T_(A1) @ A2; M[:, I[f"foot_{d}"]] = T_(A2) @ o["F"]; M[:, I[f"ball_{d}"]] = o["B"]; q = quat(M)
    return q, m, float(metres), dict(l=(0., ln), r=(.5, ln))
def make(who, J, D):
    """name -> dict(q, m, n, sec, metres, on)"""
    J = {k: np.asarray(v) for k, v in J.items()}; man = who == "man"; C = {}
    f, sp = ("104_37", (27, 117)) if man else ("09_06", (22, 111)); q, m, sec, met, _ = mocap.clip(f"{D}/{f}.bvh", J, 60, span=sp); q, m = even(q, m); q = mocap.style(q, m, J, dict(pelvis=(9, 0, 0), hips=(1, 1, .8), chest=(9, 0, 0), chestmove=(.8, 1.05, .7), head=(2, 0, 0), headmove=(.4, .3, .3), shoulder=.9, arm=(7, 5), swing=(1.0, .7, .6), elbow=-75, bend=.9) if man else dict(pelvis=(9, 0, 0), hips=(1, 1.15, 1.15), chest=(9, 0, 0), chestmove=(.8, 1.1, .7), head=(1, 0, 0), headmove=(.4, .3, .3), shoulder=.8, arm=(5, 6), swing=(1.25, .7, .6), elbow=-70, bend=.9))
    _, _, M, on, far = ground(q, m, J, met, slow=.37, sink=.025, apart=.08 if man else .055, stride=1.0 if man else 1.06); q, m, on = turn_to(q, m, on)
    sec = .64; q, m, M, on = runner(q, m, J, sec, .10 if man else .075, 6 if man else 3); q, m = resample(q, m, 30); C["run"] = dict(q=q, m=m, n=30, sec=sec, metres=M, on=on); print(who, "run", round(M, 2), on, slide(q, m, J, M, on), mocap.report(q, m, J))
    f = "07_01" if man else "02_01"; q, m, sec, met, _ = mocap.clip(f"{D}/{f}.bvh", J, 60); q, m = even(q, m)
    q = mocap.style(q, m, J, dict(pelvis=(3, 0, 0), hips=(.8, 1.0, .9), chest=(-2, 0, 0), chestmove=(.7, 1.45, .9), head=(1, 0, 0), headmove=(.4, .3, .4), shoulder=.7, arm=(3, 1), swing=(1.0, .7, .7), elbow=8, bend=.8) if man else dict(pelvis=(4, 0, 0), hips=(.8, 1.5, 2.0), chest=(-3, 0, 0), chestmove=(.6, 1.05, .6), head=(0, 0, 0), headmove=(.3, .25, .35), shoulder=.6, arm=(4, 2), swing=(.95, .7, .7), elbow=6, bend=.8))
    q, m, M, on, far = ground(q, m, J, met, apart=.125 if man else .07, out=9 if man else 4); q, m, on = turn_to(q, m, on); q, m = resample(q, m, 30); C["walk"] = dict(q=q, m=m, n=30, sec=sec, metres=M, on=on); print(who, "walk", round(M, 2), on, far, slide(q, m, J, M, on), mocap.report(q, m, J)); return C
