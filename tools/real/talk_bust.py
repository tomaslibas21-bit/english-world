#!/usr/bin/env python3
"""The figure of a woman in a talk film whose chest came out flat (a wish of the owner, 27 December). For grown women only, always clothed, natural and modest.
    python3 talk_bust.py NAME IN.mp4 OUT.mp4      before talk_clips.py; NAME: one of WHO below, or a new line there
Nothing is painted: the clothes get the height a bust gives them, and with it what light and the look from eye height make of that: light on its upper side, shade under it and between, seams and pockets that bend over it, a slimmer
waist (`maps`). The chest moves a little in every clip (breath, weight from one leg to the other): its seams, buttons and folds are followed from the first picture on, and the form goes with them."""
import sys, subprocess
import numpy as np, cv2
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
D = dict(p=8.5, dx=8.6, bridge=.62, loose=.62, full=.85, drape=17., side=6.6, inner=8.0, up=13.0, down=6.8, out=15.2, waist=0., waist_y=15., strength=1.4, low=6.5, half=14.8, amb=.42, lean=0., ao=.10)
def maps(shape, c, h, y, **k):
    """c, h, y: the chest's middle, half its width and how high the bust lies, dots of the picture. -> R (how much lighter, linear), dx, dy (how far the cloth moves in the picture, dots)"""
    q = dict(D, **k); s = h / 14.8; hh, w = shape[:2]; Y, X = np.mgrid[0:hh, 0:w].astype(np.float32); x = (X - c) / s; v = (Y - y) / s; x = x - q["lean"] * v
    ax = np.abs(x); sg = np.sign(x)
    # its height over the ribs, cm: two round forms, long and soft above, round below; over them the cloth, that bridges the middle and hangs from them down to the waist
    o = ax - q["dx"]; f = lambda x_, y_: np.clip(1 - (np.where(x_ > 0, x_ / q["side"], x_ / q["inner"])) ** 2 - (np.where(y_ < 0, y_ / q["up"], y_ / q["down"])) ** 2, 0, 1) ** q["full"]
    b = q["p"] * f(o, v); br = q["bridge"]; hx = np.where(o > 0, np.clip(1 - (o / (q["side"] * 1.15)) ** 2, 0, 1), br + (1 - br) * np.clip(1 - (o / q["dx"]) ** 2, 0, 1)); hang = np.where(v < 0, np.clip(1 + v / (q["up"] * 1.02), 0, 1) ** 1.25, np.clip(1 - v / q["drape"], 0, 1) ** 1.35); c_ = q["p"] * q["loose"] * hang * hx
    soft = .55; z = soft * np.logaddexp(b / soft, c_ / soft) - soft * np.log(2.) * np.exp(-np.maximum(b, c_)); z = cv2.GaussianBlur(z.astype(np.float32), (0, 0), .62 * s)
    gy, gx = np.gradient(z); gx, gy = gx, gy  # (cm a dot; the slope is that times dots a cm)
    sx, sy = gx * s, gy * s
    # the ribs under it: an oval
    a, b = q["half"] + 1.2, 10.5; t = np.clip(x / a, -.97, .97); bz = b * np.sqrt(1 - t * t); bs = -b * t / (a * np.sqrt(1 - t * t))
    def light(px, py):
        n = np.stack([-px, py, np.ones_like(px)], -1)  # (y up: a surface that comes forward further down looks up)
        n = np.stack([-px, -(-py), np.ones_like(px)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); L = np.array([.10, .62, .78]); L /= np.linalg.norm(L); d = np.clip((n @ L + .22) / 1.22, 0, 1); sky = .5 + .5 * n[..., 1]; return q["amb"] * (.55 + .75 * sky) + .78 * d
    R = light(bs + sx, sy) / light(bs, np.zeros_like(sy)); rr = np.sqrt(np.where(o > 0, o / q["side"], o / q["inner"]) ** 2 + (np.maximum(v, 0) / q["down"]) ** 2); occ = q["ao"] * np.exp(-((rr - 1.06) / .26) ** 2) * smooth(0., 4., v); R = R * (1 - occ)
    edge = (1 - smooth(q["out"] - 1.8, q["out"] + .6, ax)) * smooth(-q["up"] - 3, -q["up"] + 3, v) * (1 - smooth(q["drape"] - 3, q["drape"] + 3, v)); R = np.exp(np.log(np.maximum(R, .05)) * edge * q["strength"])
    # seen from eye height, three metres off: what comes forward goes down in the picture
    dy = z * .125 * s * edge; dx = x * (z / 300.) * s * edge
    # the waist
    if q["waist"]: wv = np.exp(-((v - q["waist_y"]) / np.where(v < q["waist_y"], 8., 9.)) ** 2); wh = q["half"]; inn = 1 - smooth(wh - .5, wh + 4.5, ax); dx = dx - sg * q["waist"] * s * wv * np.clip(ax / wh, 0, 1) * inn
    return R.astype(np.float32), dx.astype(np.float32), dy.astype(np.float32)
def put(im, R, dx, dy):
    h, w = im.shape[:2]; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); o = cv2.remap(im, X - dx, Y - dy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); l = (o.astype(np.float32) / 255) ** 2.2 * np.stack([R ** 1.06, R, R ** .90], -1); l = np.where(l > .75, .75 + (1 - np.exp(-(l - .75) / .25)) * .25, l); return (np.clip(l, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)
# read off the first pictures with a grid (tw0-2.png): the chest's middle (x), half its width, how high the bust lies (y); what sets somebody apart
WHO = {
 "diaz": dict(p=10., strength=1.7, c=362, h=161, y=692, waist=1.2, waist_y=16), "itzel": dict(c=372, h=192, y=892), "aduana": dict(p=10., strength=1.7, c=365, h=167, y=705, waist=1.0, waist_y=17), "olivia": dict(p=11., strength=1.9, c=360, h=162, y=686), "mia": dict(ao=.05, p=10.5, strength=1.6, c=363, h=158, y=690, bridge=.72),
 "vanessa": dict(p=11., strength=1.9, c=363, h=162, y=728, bridge=.45), "maria": dict(c=363, h=166, y=708, waist=1.2, waist_y=15), "denise": dict(c=363, h=158, y=720, waist=1.2, waist_y=14), "rita": dict(p=10.5, strength=1.8, c=363, h=162, y=720, waist=1.2, waist_y=14),
 "nora": dict(c=372, h=158, y=732, waist=1.2, waist_y=14), "kate": dict(c=365, h=175, y=715, waist=1.2, waist_y=16), "emily": dict(c=375, h=175, y=724, waist=1.2, waist_y=16), "emma": dict(c=360, h=150, y=700, bridge=.42, waist=1.6, waist_y=14, p=9.2, strength=1.05, ao=.05, spots=[(223, 703, 10), (498, 706, 11)]),
 "russo": dict(ao=.05, p=10.5, strength=1.6, c=363, h=161, y=704, bridge=.72), "carter": dict(p=9.5, strength=1.5, c=366, h=163, y=692, bridge=.6), "renata": dict(c=367, h=160, y=694, bridge=.45), "lucy": dict(c=365, h=169, y=698, bridge=.45, waist=1.2, waist_y=14),
 "sophie": dict(c=361, h=155, y=716, bridge=.48, waist=1.0, waist_y=14), "jessie": dict(p=10., strength=1.7, c=371, h=161, y=696, bridge=.72), "chloe": dict(c=361, h=158, y=708, bridge=.6), "nina": dict(p=10.5, strength=1.8, c=360, h=156, y=716, bridge=.6),
 "gloria": dict(p=8.5, strength=1.35, c=362, h=173, y=744, bridge=.6), "dot": dict(p=7.5, strength=1.2, c=359, h=160, y=752, bridge=.55), "tina": dict(p=9., strength=1.6, c=362, h=158, y=716, bridge=.5, waist=1.2, waist_y=15), "hana": dict(p=7., strength=.95, ao=.05, c=365, h=161, y=692, bridge=.5, drape=11.5)}
W, H = 720, 1280
def read(f):
    p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", f, "-vf", "scale=flags=bicubic+full_chroma_inp+full_chroma_int+accurate_rnd", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE); n = W * H * 3; o = []
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        o.append(np.frombuffer(b, np.uint8).reshape(H, W, 3))
    p.wait(); return o
def follow(F, c, h, y):
    """How the chest lies in each picture against the first: 2 x 3."""
    s = h / 14.8; g = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in F]; m = np.zeros((H, W), np.uint8); y0, y1 = int(max(0, y - 14 * s)), int(min(H, y + 18 * s)); m[y0:y1, int(c - 13.5 * s):int(c + 13.5 * s)] = 255
    e = cv2.createCLAHE(3., (8, 8)); g = [e.apply(q) for q in g]; p0 = cv2.goodFeaturesToTrack(g[0], 420, .004, 9, mask=m).astype(np.float32); last = p0.copy(); M = [np.float32([[1, 0, 0], [0, 1, 0]])]; bad = 0; K = dict(winSize=(31, 31), maxLevel=3, criteria=(3, 30, .01))
    for t in range(1, len(F)):
        q, st, _ = cv2.calcOpticalFlowPyrLK(g[0], g[t], p0, last.copy(), flags=cv2.OPTFLOW_USE_INITIAL_FLOW, **K); r, st2, _ = cv2.calcOpticalFlowPyrLK(g[t], g[0], q, p0.copy(), flags=cv2.OPTFLOW_USE_INITIAL_FLOW, **K); ok = (st.ravel() > 0) & (st2.ravel() > 0) & (np.abs(r - p0).max(-1).ravel() < 1.2); A = None
        if ok.sum() >= 12: A, inl = cv2.estimateAffinePartial2D(p0[ok], q[ok], ransacReprojThreshold=2.2)
        if A is None: A = M[-1]; bad += 1
        A = A.astype(np.float32); M.append(A); w = (p0.reshape(-1, 2) @ A[:, :2].T + A[:, 2]).reshape(-1, 1, 2).astype(np.float32); last = np.where(ok[:, None, None], q, w)
    M = np.array(M); S = np.stack([cv2.GaussianBlur(M[:, i, j].reshape(-1, 1).astype(np.float64), (1, 9), 1.4, borderType=cv2.BORDER_REPLICATE).ravel() for i in range(2) for j in range(3)], -1).reshape(-1, 2, 3); return S, bad
def shade(o, R):
    """Darker or lighter by R, as cloth is: what is strongest in its colour keeps most (in the shade of a red dress is a deeper red, no grey)."""
    l = (o.astype(np.float32) * (1 / 255.)) ** 2.2; top = l.max(2, keepdims=True) + 1e-4; k = 1.14 - .34 * (l / top); l = l * np.exp(np.log(R)[..., None] * k); l = np.where(l > .75, .75 + (1 - np.exp(-(l - .75) / .25)) * .25, l); return (np.clip(l, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)
def one(im, A, R, dx, dy, box):
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0; T = A.copy().astype(np.float32); T[:, 2] += T[:, :2] @ np.float32([x0, y0]) - np.float32([x0, y0]); fl = cv2.INTER_LINEAR; r, u, v = (cv2.warpAffine(q[y0:y1, x0:x1], T, (w, h), flags=fl, borderMode=cv2.BORDER_CONSTANT, borderValue=b) for q, b in ((R, 1.), (dx, 0.), (dy, 0.)))
    X, Y = np.meshgrid(np.arange(x0, x1, dtype=np.float32), np.arange(y0, y1, dtype=np.float32)); o = cv2.remap(im, X - u, Y - v, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); q = im.copy(); q[y0:y1, x0:x1] = shade(o, r); return q
def even(im, spots):
    """Small points in smooth cloth (x, y, how wide): the cloth's own light round them goes on over them."""
    o = im.copy()
    for x, y, r in spots:
        n = int(r * 2.4) + 2; x0, y0, x1, y1 = int(x) - n, int(y) - n, int(x) + n + 1, int(y) + n + 1; p = im[y0:y1, x0:x1].astype(np.float32); X, Y = np.meshgrid(np.arange(x0, x1) - x, np.arange(y0, y1) - y); d = np.hypot(X, Y); red = p[..., 2] > 1.9 * np.maximum(p[..., 1], p[..., 0]); ring = (d > r * 1.05) & (d < r * 2.3) & cv2.erode(red.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        B = np.stack([np.ones_like(d), X / r, Y / r, X * Y / r ** 2, (X / r) ** 2, (Y / r) ** 2], -1).astype(np.float32)
        if ring.sum() < 60: continue
        co = np.linalg.lstsq(B[ring], p[ring], rcond=None)[0]; flat = B @ co; w = np.clip((r * 1.7 - d) / (r * .95), 0, 1); w = (w * w * (3 - 2 * w))[..., None]; w = w * red[..., None]; o[y0:y1, x0:x1] = np.clip(p * (1 - w) + flat * w + .5, 0, 255).astype(np.uint8)
    return o
def box_of(R, dx, dy):
    on = (np.abs(R - 1) > .002) | (np.abs(dx) > .05) | (np.abs(dy) > .05); ys, xs = np.where(on); return max(0, xs.min() - 24), max(0, ys.min() - 24), min(W, xs.max() + 24), min(H, ys.max() + 24)
def run(n, src, dst, **k):
    F = read(src); q = dict(WHO[n], **k); spots = q.pop("spots", []); R, dx, dy = maps((H, W), **q); b = box_of(R, dx, dy); M, bad = follow(F, q["c"], q["h"], q["y"]); print(n, src.split("/")[-1], len(F), "pictures; the chest moves by up to", np.abs(M[:, :, 2] + M[:, :, :2] @ np.array([q["c"], q["y"]]) - [q["c"], q["y"]]).max(0).round(1), "dots, turns", round(float(np.degrees(np.abs(M[:, 1, 0]).max())), 2), "degrees, grows", (np.hypot(M[:, 0, 0], M[:, 1, 0]).min().round(4), np.hypot(M[:, 0, 0], M[:, 1, 0]).max().round(4)), "lost", bad)
    p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "24", "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "9", "-pix_fmt", "yuv444p", dst], stdin=subprocess.PIPE)
    for f, A in zip(F, M):
        if spots: f = even(f, [(*(A[:, :2] @ np.array([x, y]) + A[:, 2]), r) for x, y, r in spots])
        p.stdin.write(one(f, A, R, dx, dy, b)[..., ::-1].tobytes())
    p.stdin.close(); p.wait()
if __name__ == "__main__": run(sys.argv[1], sys.argv[2], sys.argv[3], **(eval("dict(" + sys.argv[4] + ")") if len(sys.argv) > 4 else {}))
