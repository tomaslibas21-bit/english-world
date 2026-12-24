"""Nayeli's head for the surf lesson, in the main characters' quality, without MakeHuman's files: it starts from the packed head
of the woman one plays as (public/real/hero-woman.bin), is pushed into a face of its own (rounder, higher and wider cheekbones, a
broader nose, fuller and wider lips, a shorter chin), gets a skin of its own colour, and only head and neck are packed.
python3 surf_head.py ../../public/real      writes surf-coach-head.bin, surf-coach-head.webp, surf-coach-head-h.webp (about 80 KB)
Run it again after hero_pack.py or hero_skin.py have made a new hero-woman."""
import sys, json, gzip, numpy as np
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else "../../public/real"
raw = gzip.decompress(open(f"{OUT}/hero-woman.bin", "rb").read()); n = int.from_bytes(raw[:4], "little"); I = json.loads(raw[4:4 + n]); B = raw[4 + n:]; A = I["arrays"]
unz = lambda v: np.where(v & 1, -((v + 1) >> 1), v >> 1); zig = lambda d: np.where(d < 0, -2 * d - 1, 2 * d)
def planes(k): o, c = A[k][:2]; a = np.frombuffer(B, np.uint8, 2 * c, o).astype(np.int64); return a[:c] | (a[c:] << 8)
def small(k, t=np.uint8): o, c = A[k][:2]; return np.frombuffer(B, t, c, o)
def points(k, d=3): q = unz(planes(k)).reshape(d, -1); lo, st = A[k + "_q"]; return (np.cumsum(q, 1) & 65535).T * np.array(st) + np.array(lo)
def faces(k, over=None):
    q = planes(k); q = planes(over) + unz(q) if over else q; o = np.empty(len(q), int); hw = -1
    for i, v in enumerate(q): o[i] = hw + 1 - v; hw = max(hw, o[i])
    return o.reshape(-1, 4)
P, UV, F, T = points("skin"), points("skin_uv", 2), faces("skin_f"), faces("skin_t", "skin_f"); N = len(P); wi, ww = small("skin_wi").reshape(3, -1), small("skin_ww").reshape(3, -1)
J = {b: np.array(j) for b, j in zip(I["bones"], I["joints"])}; EY = I["eye"]["l"]["c"][1]; EX, EZ = I["eye"]["l"]["c"][0], I["eye"]["l"]["c"][2]
arm = sum(np.where(np.isin(wi[c], [7, 8, 15, 16] + list(range(22, 52))), ww[c], 0) for c in range(3)) / 255.
keep = (P[:, 1] > J["neck_01"][1] - .15) & (np.abs(P[:, 0]) < .16) & (arm < .4)
# ---- the face of her own: soft pushes (where, how wide, which way), the lids stay as they are, for the eyes fit them
lip = small("skin_lip", np.int8) / 5.; M = I["face"]["mouth"]; NOSE = np.array(I["face"]["nose"]); x, y, z = P.T; s = np.sign(x); ax = np.abs(x); D = np.zeros_like(P)
g = lambda c, r: np.exp(-(((ax - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2)); step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); mm = 1e-3
def push(w, dx=0, dy=0, dz=0): D[:, 0] += s * w * dx * mm * step(0, .006, ax); D[:, 1] += w * dy * mm; D[:, 2] += w * dz * mm
push(g((.050, EY - .030, .088), (.022, .018, .035)), 3.4, .6, 1.6)             # cheekbones
push(g((.033, EY - .043, .112), (.016, .016, .030)), .6, .3, 2.0)              # the apples of the cheeks
push(g((.046, EY - .078, .070), (.022, .024, .035)), 1.6, 0, 0)                # a softer jaw
push(g((0, EY - .100, .118), (.030, .018, .035)), 0, 3.6, -1.2)                # a shorter, rounder chin
D[:, 0] += x * .20 * g((0, NOSE[1] - .002, NOSE[2] - .012), (.024, .011, .024))   # a broader nose, lower at the bridge
push(g((0, EY - .006, .134), (.011, .016, .020)), 0, 0, -2.6); push(g((0, NOSE[1], NOSE[2]), (.010, .009, .012)), 0, -.6, -1.4); D[:, 0] += x * .10 * g((0, EY - .010, .134), (.014, .018, .020))
D[:, 0] += x * .09 * g((0, M["y"], M["z"] - .01), (.034, .016, .030))             # wider and fuller lips
L = np.clip((lip + 1.5) / 3.5, 0, 1) * (np.abs(lip) < 25); up = y > M["y"]; D[:, 1] += L * np.where(up, 1.0, -1.3) * mm * step(.026, .012, ax); D[:, 2] += L * np.where(up, 1.3, 1.6) * mm * step(.027, .012, ax)
push(g((.036, EY + .034, .108), (.030, .018, .035)), 0, .4, -1.0)              # a smoother forehead
D *= (1 - np.exp(-(((ax - EX) / .0175) ** 2 + ((y - EY) / .0125) ** 2) ** 2) * (z > EZ - .02))[:, None]; P = P + D
# ---- only head and neck
fk = keep[F].all(1); F, T = F[fk], T[fk]
def order(f): u, i = np.unique(f.ravel(), return_index=True); o = u[np.argsort(i)]; m = -np.ones(f.max() + 1, int); m[o] = np.arange(len(o)); return o, m
of, m = order(F); ot, mt = order(T); F, T = m[F], mt[T]; P, UV = P[of], UV[ot]
arrays, head = {}, {}
def put(k, a, t): r = np.asarray(a).astype(t).tobytes(); arrays[k] = (r + b"\0" * (-len(r) % 4), int(np.asarray(a).size), t)
def pl(k, a): a = np.asarray(a).ravel().astype(np.int64); assert a.min() >= 0 and a.max() < 65536; r = (a & 255).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes(); arrays[k] = (r + b"\0" * (-len(r) % 4), int(a.size), "planes")
def quant(k, p): lo, hi = p.min(0), p.max(0); top = 32767; head[k + "_q"] = [lo.tolist(), ((hi - lo) / top).tolist()]; q = np.round((p - lo) / (hi - lo) * top).astype(np.int64); pl(k, zig((np.diff(q, axis=0, prepend=0) + 32768) % 65536 - 32768).T)
def back(f):
    f = f.ravel(); o = np.empty(len(f), int); hw = -1
    for i, v in enumerate(f): o[i] = hw + 1 - v; hw = max(hw, v)
    return o
quant("skin", P); quant("skin_uv", UV); bf = back(F); pl("skin_f", bf); pl("skin_t", zig(back(T) - bf)); put("skin_wi", wi[:, of], "uint8"); put("skin_ww", ww[:, of], "uint8")
for k in ("lip", "lid"): put("skin_" + k, small("skin_" + k, np.int8)[of], "int8")
put("skin_ao", small("skin_ao")[of], "uint8"); inv = -np.ones(N, int); inv[of] = np.arange(len(of))
for k in I["morphs"]:
    i = np.cumsum(planes(f"m_{k}_i")); d = small(f"m_{k}", np.int8).reshape(3, -1); j = inv[i]; ok = j >= 0; j, d = j[ok], d[:, ok]; q = np.argsort(j); pl(f"m_{k}_i", np.diff(j[q], prepend=0)); put(f"m_{k}", d[:, q], "int8")
for k in ("teethU", "teethL", "tongue"): p = points(k); p[:, 0] *= 1.05; quant(k, p); arrays[k + "_f"] = (B[A[k + "_f"][0]:A[k + "_f"][0] + 2 * A[k + "_f"][1]], A[k + "_f"][1], "planes")
for k in ("lash1", "lash2"): quant(k, points(k)); arrays[k + "_f"] = (B[A[k + "_f"][0]:A[k + "_f"][0] + 2 * A[k + "_f"][1]], A[k + "_f"][1], "planes")
info = {k: I[k] for k in ("bones", "parents", "joints", "morphs", "parts", "man", "hc", "eye", "ears", "head", "neck", "face", "lift", "belt", "vpt")}; info["cloth"], info["clips"] = {}, {}; info["face"]["mouth"]["half"] *= 1.08; info["face"]["chin"] += .003; info["face"]["nose"][2] -= .0014
out = b""; ar = {}
for k, (r, c, t) in arrays.items(): r += b"\0" * (-len(r) % 4); ar[k] = [len(out), c, t]; out += r
info["arrays"] = {**ar, **head}; h = json.dumps(info).encode(); h += b" " * (-(len(h) + 4) % 4); z = gzip.compress(len(h).to_bytes(4, "little") + h + out, 9); open(f"{OUT}/surf-coach-head.bin", "wb").write(z); print(len(of), "points", len(F), "faces", len(z) // 1024, "KB")
# ---- the skin: the part of the sheet the head uses, in her colour (as the rest of her: surf-coach.webp)
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 1e-9, None) ** (1 / 2.4) - .055)
im = np.asarray(Image.open(f"{OUT}/hero-woman-skin.webp").convert("RGB")) / 255.; H, W = im.shape[:2]; lo, hi = UV.min(0), UV.max(0); print("uv", lo, hi, im.shape)
faceuv = UV[[mt_ for mt_ in np.unique(T[(P[F][:, :, 2].mean(1) > EZ - .03) & (P[F][:, :, 1].mean(1) > EY - .08)])]]; px = lin(im[np.clip(((1 - faceuv[:, 1]) * H).astype(int), 0, H - 1), np.clip((faceuv[:, 0] * W).astype(int), 0, W - 1)]); mean = np.median(px, 0); goal = np.array([.392, .159, .078]); print("face", srgb(mean) * 255, "->", srgb(goal) * 255)
new = srgb(np.clip(lin(im) * (goal / mean), 0, 1)); Image.fromarray((new * 255).round().astype(np.uint8)).resize((768, 768), Image.LANCZOS).save(f"{OUT}/surf-coach-head.webp", quality=72, method=6); Image.open(f"{OUT}/hero-woman-skin-h.webp").resize((768, 768), Image.LANCZOS).save(f"{OUT}/surf-coach-head-h.webp", quality=60, method=6)
