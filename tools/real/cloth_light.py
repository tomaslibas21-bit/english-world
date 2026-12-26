"""The broad light on somebody's photographed clothes as the photograph of the talk has it (sun on one shoulder, shade under the hair, a whole shirt a little darker). Their colours come from another picture (cloth.png, drawn over the game's frame), and in one even light they looked cut out.
What is left between the photograph and the game's own picture, where both show the same cloth, is smoothed over a hand's breadth and added to PHOTO_DIR/ID/cloth-light.npz, a small field over that picture that cloth_photo.py multiplies it by.
  python3 tools/real/cloth_light.py ID MOMENT PHOTO_DIR      (after head_light.py, which leaves MOMENT-warped.png and MOMENT-hair.png; then cloth_photo.py; twice is enough)"""
import json, os, sys
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from film import unfilm
CELL = 16; WIDE = (.6, 306.4, 288.)  # (a dot of the talk is .6 of one in the wide picture the clothes were drawn on)
def g_(a, s): return cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
def main():
    who, moment, dir_ = sys.argv[1:4]; f = f"{dir_}/{who}/cloth.png"
    if not os.path.exists(f): print(who, "no picture of the clothes"); return
    j = json.load(open(moment + ".json")); W, H, ev = j["w"], j["h"], j["ev"]; g = np.fromfile(moment + ".f32", np.float32).reshape(2, H, W, 4)[:, ::-1]; own = cv2.imread(moment + ".png")[:, :, :3]; kind = np.round(g[0, ..., 3]).astype(int); y, x = np.where((kind > 0) & (kind < 5)); x0, y0 = max(0, x.min() - 20), max(0, y.min() - 20); P = cv2.imread(moment + "-warped.png"); h, w = P.shape[:2]; own, kind = own[y0:y0 + h, x0:x0 + w], kind[y0:y0 + h, x0:x0 + w]; hair = cv2.imread(moment + "-hair.png", 0)
    lab = lambda i: cv2.cvtColor(g_(i, 4.) / 255, cv2.COLOR_BGR2LAB); a, p = lab(own), lab(P); near = lambda m, n: cv2.erode(m.astype(np.uint8), np.ones((n, n), np.uint8)) > 0; ok = near(kind == 2, 9); ok[-6:] = False
    if hair is not None and hair.shape == ok.shape: ok &= cv2.dilate((hair > 25).astype(np.uint8), np.ones((9, 9), np.uint8)) == 0  # (hair that hangs before them in the photograph)
    d = p - a; ok &= (np.linalg.norm(d[..., 1:], axis=2) < 20) & (np.abs(d[..., 0]) < 32); ok = near(ok, 5)
    if ok.sum() < 6000: print(who, "too little of the same cloth in both:", int(ok.sum())); return
    lit = lambda i: np.log2(np.maximum(unfilm(g_(i, 2.5)[..., ::-1] / 255., ev, dark=.0054), 1e-4)).astype(np.float32); r = np.clip(lit(P) - lit(own), -1.4, 1.4); mid = np.median(r[ok], 0)
    from heads import CLOTH
    if CLOTH.get(who, {}).get("own"): r = np.repeat(r.mean(-1, keepdims=True) - mid.mean(), 3, -1); mid = np.zeros(3, np.float32)  # (`own`: the drawn picture's colours are the right ones, only where it is light and dark is the photograph's)
    c = json.load(open(f"{dir_}/../gb/{who}-w-crop.json")); C = cv2.imread(f); ph, pw = C.shape[:2]; n = (ph // CELL + 1, pw // CELL + 1); yy, xx = np.where(ok); u = ((xx + x0) * WIDE[0] + WIDE[1] - c["x"]) * pw / c["w"] / CELL; v = ((yy + y0) * WIDE[0] + WIDE[2] - c["y"]) * ph / c["h"] / CELL; i, k = np.floor(u).astype(int), np.floor(v).astype(int); s = (i >= 0) & (k >= 0) & (i < n[1]) & (k < n[0]); num, den = np.zeros((*n, 3)), np.zeros(n); [np.add.at(num[..., q], (k[s], i[s]), r[yy[s], xx[s], q]) for q in range(3)]; np.add.at(den, (k[s], i[s]), 1.); full = np.median(den[den > 0]); wt = np.minimum(den / full, 1.).astype(np.float32); val = (num / np.maximum(den, 1)[..., None] - mid).astype(np.float32)
    # smooth over about 3.5 cm, looser where little is seen, and nothing but the middle far from it
    cm = pw / c["w"] * .6 * 24. / CELL / 1.05; o = np.zeros_like(val); left = np.ones(n, np.float32)
    for size, much in ((2.6, 1.), (5., .8), (10., .45)): b = g_(wt, size * cm); m = g_(val * wt[..., None], size * cm) / np.maximum(b, 1e-4)[..., None]; t = np.clip(b * 2.4, 0, 1) * left; o += m * t[..., None] * much; left = left - t
    lum = o.mean(-1, keepdims=True); o = lum + np.clip(o - lum, -.10, .10); note = f"{dir_}/{who}/cloth-light.npz"; fresh = os.path.exists(note) and os.path.getmtime(note) > os.path.getmtime(f)  # (a new picture begins anew)
    was = np.load(note)["field"] if fresh and np.load(note)["field"].shape == o.shape else np.zeros_like(o); new = was + .92 * (o + mid); m0 = np.median(new.reshape(-1, 3), 0); l2 = (new - m0).mean(-1, keepdims=True); new = m0 + np.clip(new - m0 - l2, -.16, .16) + np.clip(l2, -.85, .60); np.savez_compressed(note, field=new.astype(np.float32))
    print(f"{who}: light on the clothes, seen in both {int(ok.sum())} dots; missing {np.round(mid, 2).tolist()} stops, uneven by {float((val[wt > .3]).mean(-1).std()):.2f}; the field now {np.round(m0, 2).tolist()}, from {float((new - m0).mean(-1).min()):.2f} to {float((new - m0).mean(-1).max()):.2f}")
main()
