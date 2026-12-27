#!/usr/bin/env python3
# The talks as film (src/game/real/talkfilm.ts): cuts somebody out of two clips that were made before one flat colour, and works
# out where one of the two goes over into the other without a jump.
#   talk_clips.py NAME IN_DIR OUT_DIR [--hear=FILE --say=FILE] [--soft=0.85] [--curls] [--test] [--tables]
# IN_DIR/NAME-hear.mp4 (they listen) and NAME-say.mp4 (they speak), 720 x 1280, green or blue ground, 24 pictures a second, made
# from one and the same picture, which is the first and the last of both -> OUT_DIR/NAME-hear.mp4, NAME-say.mp4 and the smaller
# NAME-hear-s.mp4, NAME-say-s.mp4 for phones: above the person's colours (carried on past their outline, so that no edge takes on
# the ground's colour), below how solid each dot is (at half the height). NAME.json: how much every third picture of one clip
# differs from every third of the other (head, eyes, shoulders, hair; the mouth doesn't count), how far the eyes are open in each picture (`lids`), and where every part of the person
# is in each picture (`ways`), so that one clip can be bent into the other while it goes over into it.
# --soft: how much softer the person gets (dots): in the view out of the learner's eyes the room behind them is soft, and a clip as crisp as a photograph stands out from it.
# --curls: loose curls through which the ground shines, and nothing green near them (no green clothes, no embroidery with leaves at the neck).
# Needs numpy, opencv, ffmpeg, and mediapipe for the face (once; the points are kept in IN_DIR/NAME-hear.npy, NAME-say.npy).
import sys, json, subprocess, os, base64
import cv2, numpy as np

W, H = 720, 1280
def frames(f):
    p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", f, "-vf", "scale=flags=bicubic+full_chroma_inp+full_chroma_int+accurate_rnd", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE); n = W * H * 3  # (a clip keeps its colours at half size: without the flags they come in steps of two dots, and so would the outline)
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)
    p.wait()

class Cut:
    """Learns the ground's colour from the first picture and cuts every picture."""
    def __init__(self, first, soft=0.0, face=None):
        self.soft = soft; self.hair = None
        if face is not None:  # (--curls: anywhere round the head, down to a little below the chin, green is the ground shining through; never in the face itself)
            h = face[152][1] - face[10][1]; m = np.zeros((H, W), np.uint8); m[:int(face[152][1] + .25 * h)] = 1; cv2.fillConvexPoly(m, cv2.convexHull(face[face[:, 0] > 1][:, :2].astype(np.int32)), 0); self.hair = cv2.GaussianBlur(cv2.erode(m, np.ones((9, 9), np.uint8)).astype(np.float32), (0, 0), 4)
        self.g = np.median(first[20:120, 20:700].reshape(-1, 3), 0); self.key = 1 if self.g[1] > self.g[0] else 0  # (green or blue)
        o = [c for c in (0, 1, 2) if c != self.key]; self.o = o; self.full = float(self.g[self.key] - max(self.g[o[0]], self.g[o[1]])); self.green = float(self.g[self.key] - (self.g[o[0]] + self.g[o[1]]) / 2)
        # how far a dot is on its way to the ground, 0..255 -> how solid it is, with the ground's own grain cut away
        t = np.arange(256) / self.full; a = 1 - t; a = np.clip((a - 0.10) / 0.82, 0, 1); self.lut = (a * 255 + 0.5).astype(np.uint8)
    def __call__(self, f):
        c = cv2.split(f); k = c[self.key]; hi = cv2.max(c[self.o[0]], c[self.o[1]]); a = cv2.LUT(cv2.subtract(k, hi), self.lut)
        # only who belongs to the picture: somebody else's face at the edge goes
        s = cv2.resize(a, (W // 4, H // 4), interpolation=cv2.INTER_AREA); n, lab, st, _ = cv2.connectedComponentsWithStats((s > 40).astype(np.uint8), connectivity=8)
        if n > 2: big = 1 + int(np.argmax(st[1:, 4])); keep = cv2.dilate((lab == big).astype(np.uint8) * 255, np.ones((3, 3), np.uint8)); a = cv2.min(a, cv2.resize(keep, (W, H), interpolation=cv2.INTER_LINEAR))
        # between curls and strands: how much of the ground is mixed in (`t`), told by how much greener a dot is than what is solid round it (reddish or yellow hair with a little green in it isn't greener than red yet, and a green shirt is as green as itself)
        q = cv2.subtract(k.astype(np.float32), (c[self.o[0]].astype(np.float32) + c[self.o[1]]) / 2); sure = cv2.erode((a > 235).astype(np.uint8), np.ones((7, 7), np.uint8)); sz = (W // 4, H // 4); w4 = cv2.resize(sure.astype(np.float32), sz, interpolation=cv2.INTER_AREA); q4 = cv2.resize(q * sure, sz, interpolation=cv2.INTER_AREA); wide = lambda x: cv2.GaussianBlur(x, (0, 0), 3) + .05 * cv2.GaussianBlur(x, (0, 0), 10)
        own = cv2.resize(wide(q4) / np.maximum(wide(w4), 1e-4), (W, H), interpolation=cv2.INTER_LINEAR); by = cv2.GaussianBlur(cv2.dilate((a < 200).astype(np.uint8), np.ones((15, 15), np.uint8)).astype(np.float32), (0, 0), 3); by = by if self.hair is None else cv2.max(by, self.hair); t = np.clip((q - own - 8) / np.maximum(self.green - own, 40), 0, .6) * by
        # well inside nothing is see-through (dark blue trousers, a teal ribbon)
        core = cv2.erode(((a > 150) & (t < .06)).astype(np.uint8) * 255, np.ones((9, 9), np.uint8)); core = cv2.dilate(core, np.ones((5, 5), np.uint8)); a = cv2.max(a, core)
        a = cv2.min(a, cv2.convertScaleAbs((.90 - t) / .82, alpha=255)); c = [np.clip((x - t * g) / (1 - t), 0, 255).astype(np.uint8) for x, g in zip(c, self.g)]; k = c[self.key]; hi = cv2.max(c[self.o[0]], c[self.o[1]])
        # colours: near the outline without the ground's shine
        near = cv2.GaussianBlur(cv2.bitwise_not(a), (0, 0), 14); lim = cv2.add(hi, cv2.convertScaleAbs(cv2.subtract(np.full_like(near, 60), near), alpha=0.6)); k2 = cv2.min(k, lim)
        # and in the last few dots before the outline no more of the ground's colour than halfway between the other two (hair is brown there, not olive)
        edge = cv2.GaussianBlur(cv2.bitwise_not(a), (0, 0), 4); edge = cv2.convertScaleAbs(cv2.subtract(edge, np.full_like(edge, 10)), alpha=255 / 60); half = cv2.min(k2, cv2.addWeighted(c[self.o[0]], 0.5, c[self.o[1]], 0.5, 2)); k2 = cv2.add(cv2.multiply(half, edge, scale=1 / 255), cv2.multiply(k2, cv2.bitwise_not(edge), scale=1 / 255)); ch = list(c); ch[self.key] = k2; col = cv2.merge(ch)
        # past the outline: the colours of what is solid, carried on outwards
        solid = cv2.morphologyEx(cv2.erode((a > 235).astype(np.uint8), np.ones((3, 3), np.uint8)), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); out = None
        P = [cv2.merge([cv2.multiply(x, solid) for x in cv2.split(col)]).astype(np.float32), solid.astype(np.float32)]
        lev = [P]
        for _ in range(8): p, w = lev[-1]; lev.append([cv2.resize(p, (max(1, p.shape[1] // 2), max(1, p.shape[0] // 2)), interpolation=cv2.INTER_AREA), cv2.resize(w, (max(1, w.shape[1] // 2), max(1, w.shape[0] // 2)), interpolation=cv2.INTER_AREA)])
        for p, w in reversed(lev):
            here = p / np.maximum(w, 1e-4)[..., None]
            if out is None: out = here
            else: up = cv2.resize(out, (p.shape[1], p.shape[0]), interpolation=cv2.INTER_LINEAR); t = np.minimum(1, w * 1.0)[..., None]; out = up * (1 - t) + here * t
        out = np.clip(out, 0, 255).astype(np.uint8); m = cv2.merge([solid * 255] * 3); m = cv2.GaussianBlur(m, (0, 0), 0.8); col = np.where(m > 250, col, out)
        return (cv2.GaussianBlur(col, (0, 0), self.soft) if self.soft else col), a

def points(f, keep):
    """478 points of the face in every picture (mediapipe), kept beside the clip."""
    if os.path.exists(keep) and os.path.getmtime(keep) >= os.path.getmtime(f): return np.load(keep)
    import mediapipe as mp
    L = mp.solutions.face_mesh.FaceMesh(static_image_mode=False, max_num_faces=1, refine_landmarks=True, min_detection_confidence=.4, min_tracking_confidence=.4); out = []
    for p in frames(f):
        r = L.process(np.ascontiguousarray(p[60:760, 40:680, ::-1])); out.append([[q.x * 640 + 40, q.y * 700 + 60, q.z * 640] for q in r.multi_face_landmarks[0].landmark] if r.multi_face_landmarks else (out[-1] if out else np.zeros((478, 3))))
    a = np.array(out); np.save(keep, a); return a
def feat(P):
    """The head in numbers: where the eyes are, how it is tilted, turned and lowered, how far the lids are open, where the eyes look, how far the mouth is open."""
    le, re = P[:, [33, 133]].mean(1), P[:, [362, 263]].mean(1); top, chin = P[:, 10], P[:, 152]; c = (P[:, 234] + P[:, 454] + top + chin) / 4; e = (le + re) / 2
    op = lambda a, b, l, r: np.linalg.norm((P[:, a] - P[:, b])[:, :2], axis=1) / np.linalg.norm((P[:, l] - P[:, r])[:, :2], axis=1)
    g = lambda i, l, r: ((P[:, i] - P[:, l])[:, :2] * (P[:, r] - P[:, l])[:, :2]).sum(1) / ((P[:, r] - P[:, l])[:, :2] ** 2).sum(1)
    return dict(ex=e[:, 0], ey=e[:, 1], cx=c[:, 0], cy=c[:, 1], roll=np.degrees(np.arctan2((re - le)[:, 1], (re - le)[:, 0])), h=np.linalg.norm((top - chin)[:, :2], axis=1), yaw=np.degrees(np.arctan2((P[:, 454] - P[:, 234])[:, 2], (P[:, 454] - P[:, 234])[:, 0])),
                pitch=np.degrees(np.arctan2((chin - top)[:, 2], (chin - top)[:, 1])), lids=(op(159, 145, 33, 133) + op(386, 374, 362, 263)) / 2, gaze=(g(468, 33, 133) + g(473, 362, 263)) / 2, mouth=op(13, 14, 61, 291))
def small(f):
    p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", f, "-vf", "scale=180:320:flags=area", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE); a = np.frombuffer(p.stdout.read(), np.uint8).reshape(-1, 320, 180, 3); p.wait(); return a.astype(np.float32)
STEP = 3
def differ(A, B, PA, PB):
    """How unlike each other every third picture of one clip and every third of the other are. The heads are laid over each other when one goes over into the other: what counts is how they are turned, the shoulders, and most of all their eyes: open eyes can't go over into shut ones without looking strange for a moment."""
    FA, FB = feat(PA), feat(PB); q = PA[0][:, :2] / 4; box = lambda I, m: (int(q[I, 0].min() - m), int(q[I, 1].min() - m), int(q[I, 0].max() + m), int(q[I, 1].max() + m)); face, mouth = box([10, 152, 234, 454], 8), box([61, 291, 0, 17, 152], 3)
    w = np.full((320, 180), 1.0, np.float32); w[face[1] - 14:face[3] + 4, face[0] - 10:face[2] + 10] = 1.6; w[mouth[1]:mouth[3], mouth[0]:mouth[2]] = 0; w /= w.sum()
    v = lambda X: (X[::STEP] * np.sqrt(w)[None, :, :, None]).reshape(len(X[::STEP]), -1); a, b = v(A), v(B); d = np.sqrt(np.maximum(0, (a * a).sum(1)[:, None] + (b * b).sum(1)[None] - 2 * a @ b.T) / 3); E = 0
    for k, s in dict(ex=10, ey=9, roll=4.5, h=6, yaw=3, pitch=4, lids=.03, gaze=.04).items(): E = E + ((FA[k][::STEP][:, None] - FB[k][::STEP][None]) / s) ** 2
    return d / 3 + .6 * np.sqrt(E)
b64 = lambda M: base64.b64encode(np.clip(M * 20 + .5, 0, 255).astype(np.uint8).tobytes()).decode()

CELL, KEEP = 40, 24
def ways(files, solid):
    """Where every part of the person is in every picture, seen from the picture both clips begin with: how far each node of a grid (CELL dots apart) has gone. Worked out by following
    every dot, only from what is solid (`solid`: the first picture's), carried on past the outline; the card's own edge stays. Then put together from the KEEP movements that say most."""
    gx, gy = W // CELL + 1, H // CELL + 1; w = (cv2.resize(solid, (W // 8, H // 8), interpolation=cv2.INTER_AREA) > 229).astype(np.float32); at = [m.astype(np.float32) for m in np.meshgrid(np.minimum(np.arange(gx) * CELL / 8, W / 8 - 1), np.minimum(np.arange(gy) * CELL / 8, H / 8 - 1))]
    grey = lambda x: cv2.resize(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY), (W // 2, H // 2), interpolation=cv2.INTER_AREA); flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); flow.setFinestScale(1); first = None; F = []
    for k in ("hear", "say"):
        f = None; L = []
        for x in frames(files[k]):
            g = grey(x); first = g if first is None else first; f = flow.calc(first, g, None if f is None else f.copy()); d = cv2.resize(f * 2, (W // 8, H // 8), interpolation=cv2.INTER_AREA); P = [(cv2.GaussianBlur(d * w[..., None], (0, 0), 2), cv2.GaussianBlur(w, (0, 0), 2))]; o = None
            while min(P[-1][1].shape) > 2: a, b = P[-1]; h, n = b.shape; P.append(tuple(cv2.resize(q, (max(1, n // 2), max(1, h // 2)), interpolation=cv2.INTER_AREA) for q in (a, b)))
            for a, b in reversed(P):
                here = a / np.maximum(b, 1e-5)[..., None]
                if o is None: o = here
                else: up = cv2.resize(o, (b.shape[1], b.shape[0]), interpolation=cv2.INTER_LINEAR); t = np.clip(b * 4, 0, 1)[..., None]; o = up * (1 - t) + here * t
            L.append(cv2.remap(o.astype(np.float32), *at, cv2.INTER_LINEAR))
        L = np.array(L); L = cv2.GaussianBlur(L.reshape(len(L), -1), (1, 5), 0, sigmaY=.7).reshape(L.shape); F.append(L)
    X = np.concatenate(F); X[:, [0, -1]] = 0; X[:, :, [0, -1]] = 0; X = X.reshape(len(X), -1); U, S, V = np.linalg.svd(X, full_matrices=False); C, B = U[:, :KEEP] * S[:KEEP], V[:KEEP]; b = np.abs(B).max(1); B8 = np.round(B / b[:, None] * 127).astype(np.int8); c = np.abs(C).max(0); C16 = np.round(C / c * 32767).astype("<i2"); much = b / 127 * c / 32767
    e = np.abs((C16 * much) @ B8.astype(np.float64) - X); print("movement: up to %.0f dots, kept to %.2f on average, %.2f for 99 of 100" % (np.abs(X).max(), e.mean(), np.percentile(e, 99))); n = len(F[0]); T = lambda a: base64.b64encode(a.tobytes()).decode()
    return dict(grid=[gx, gy, CELL], much=[float("%.5g" % v) for v in much], base=T(B8), hear=T(C16[:n]), say=T(C16[n:]))

def tables(name, files, src, dst):
    P = {k: points(files[k], f"{src}/{name}-{k}.npy") for k in files}; S = {k: small(files[k]) for k in files}; F = {k: feat(P[k]) for k in P}; one = next(frames(files["hear"]))
    hs, ss = differ(S["hear"], S["say"], P["hear"], P["say"]), differ(S["say"], S["say"], P["say"], P["say"]); sp = np.where(F["say"]["mouth"] > .03)[0]
    lid = lambda k: base64.b64encode(np.clip((F[k]["lids"] - .05) / (np.percentile(F[k]["lids"], 90) - .05) * 255, 0, 255).astype(np.uint8).tobytes()).decode()
    J = dict(w=W, h=H, fps=24, n=len(S["say"]), step=STEP, eye=[round(float(F["hear"]["ex"][0]), 1), round(float(F["hear"]["ey"][0]), 1)], speaks=[round(int(sp[0]) / 24, 2), round(int(sp[-1]) / 24, 2)], hs=b64(hs), ss=b64(ss), lids=dict(hear=lid("hear"), say=lid("say")), **ways(files, Cut(one)(one)[1]))
    json.dump(J, open(f"{dst}/{name}.json", "w"), separators=(",", ":")); K = 2
    acc = lambda M: np.array([[np.mean([M[min(i + k, M.shape[0] - 1), min(j + k, M.shape[1] - 1)] for k in range(K + 1)]) for j in range(M.shape[1])] for i in range(M.shape[0])]); A, B = acc(hs), acc(hs.T); print(name, "they speak", J["speaks"], "| best fit when they begin to speak: mean %.2f worst %.2f, when they stop: mean %.2f worst %.2f" % (A[:, 2:62].min(1).mean(), A[:, 2:62].min(1).max(), B.min(1).mean(), B.min(1).max()), "|", os.path.getsize(f"{dst}/{name}.json"), "bytes")

def pack(name, files, dst, soft=0.0, face=None):
    """Cuts every picture out and writes the film, large and small. The last pictures go over into the first, so that the joint can't be seen."""
    for k, f in files.items():
        L = list(frames(f)); J = 8; n = len(L); cut = Cut(L[0], soft, face); edge = [0, 0]; tag = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-color_range", "tv"]
        enc = lambda out, scale, crf: ["-map", "0:v", "-vf", f"scale={scale}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "veryslow", "-crf", str(crf), "-g", "12", "-keyint_min", "12", "-sc_threshold", "0", "-bf", "2", *tag, "-movflags", "+faststart", "-an", out]
        p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H + H // 2}", "-r", "24", "-i", "-", *enc(f"{dst}/{name}-{k}.mp4", f"{W}:{H + H // 2}", 23), *enc(f"{dst}/{name}-{k}-s.mp4", "504:1344", 24)], stdin=subprocess.PIPE)  # (nobody sees a difference to 20 and 22, which need half as much again)
        for i, x in enumerate(L):
            if i >= n - J: t = (i - (n - J) + 1) / (J + 1); x = cv2.addWeighted(x, 1 - t, L[0], t, 0)
            col, a = cut(x); edge[0] = max(edge[0], int(a[200:900, 0].max())); edge[1] = max(edge[1], int(a[200:900, -1].max())); m = cv2.resize(a, (W, H // 2), interpolation=cv2.INTER_AREA); p.stdin.write(cv2.cvtColor(np.vstack([col, cv2.merge([m] * 3)]), cv2.COLOR_BGR2RGB).tobytes())
        p.stdin.close(); p.wait(); print(name, k, n, "pictures, solid at the left and right edge:", edge, "| computer %.2f MB, phone %.2f MB" % tuple(os.path.getsize(f"{dst}/{name}-{k}{s}.mp4") / 1e6 for s in ("", "-s")), flush=True)

if __name__ == "__main__":
    name, src, dst = sys.argv[1:4]; opt = lambda k: next((a.split("=", 1)[1] for a in sys.argv if a.startswith(f"--{k}=")), f"{src}/{name}-{k}.mp4"); files = {k: opt(k) for k in ("hear", "say")}; os.makedirs(dst, exist_ok=True)
    if "--test" in sys.argv:
        L = []
        for n in files:
            cut = None
            for i, f in enumerate(frames(files[n])):
                if cut is None: cut = Cut(f); print(name, n, "ground", cut.g, "key", "BGR"[cut.key], cut.full)
                if i not in (0, 60, 150): continue
                col, a = cut(f); w = (a.astype(np.float32) / 255)[..., None]; bg = np.zeros_like(f); bg[:, :W // 2] = (235, 235, 235); bg[:, W // 2:] = (40, 30, 30); L.append((col * w + bg * (1 - w)).astype(np.uint8))
        cv2.imwrite(f"{dst}/{name}-test.png", np.hstack(L)); sys.exit()
    tables(name, files, src, dst)
    if "--tables" not in sys.argv: pack(name, files, dst, float(next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--soft=")), 0)), points(files["hear"], f"{src}/{name}-hear.npy")[0] if "--curls" in sys.argv else None)
