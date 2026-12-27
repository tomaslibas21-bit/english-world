#!/usr/bin/env python3
"""The lower part of photographed clothes, when their photograph ended higher up (a counter was before them): taken from the first picture of the person's talk film, where one sees all of it, and laid on to ID-worn.webp below the part that is known.
    python3 worn_low.py ID CLIP.mp4 OUT_DIR WAS-worn.webp      (where things lie in both: PLACE)"""
import sys, numpy as np, cv2
who, clip, out, was = sys.argv[1:5]
# film picture (of 505 dots across): the middle of the shirt's strip and a height, and the same on the sheet; how many dots of the sheet one of the film's is, across and down; the known part's lower edge and what of the torso an arm hid (on the sheet)
PLACE = {"okafor": dict(film=(270., 540.), sheet=(631., 612.6), k=(2.60, 2.63), known=[(0, 0), (1280, 0), (1280, 400), (962, 420), (962, 590), (850, 735), (690, 752), (560, 764), (420, 800), (300, 830), (262, 830), (246, 420), (0, 400)], torso=(236, 985))}[who]
c = cv2.VideoCapture(clip); ok, F = c.read(); S = cv2.imread(was, cv2.IMREAD_UNCHANGED); s = S[..., :3].astype(np.float32); H, W = s.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); z = F.shape[1] / 505.
fx, fy = ((X - PLACE["sheet"][0]) / PLACE["k"][0] + PLACE["film"][0]) * z, ((Y - PLACE["sheet"][1]) / PLACE["k"][1] + PLACE["film"][1]) * z; f = cv2.remap(F, fx, fy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(PLACE["known"], np.int32)], 255); known = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 14)
green = (f[..., 1] > 1.25 * np.maximum(f[..., 0], f[..., 2]) + 12).astype(np.float32); green = cv2.GaussianBlur(cv2.dilate(green, np.ones((9, 9))), (0, 0), 3)
# (the film's colours to the sheet's: from what both show)
b = lambda a: cv2.GaussianBlur(a, (0, 0), 6); on = (known > .97) & (Y > 470) & (Y < 730) & (X > 380) & (X < 900) & (green < .02); fb, sb = b(f), b(s); r = np.empty_like(f)
for i in range(3): p = np.polyfit(np.log(fb[..., i][on][::7] + 2), np.log(sb[..., i][on][::7] + 2), 1); print("bgr"[i], p.round(2)); r[..., i] = np.exp(np.polyval(p, np.log(f[..., i] + 2))) - 2
# (what is left of a difference near the edge fades out downwards)
near = cv2.GaussianBlur((known > .9).astype(np.float32) * (1 - green), (0, 0), 40); d = np.stack([cv2.GaussianBlur((np.log(sb[..., i] + 2) - np.log(b(r)[..., i] + 2)) * (known > .9) * (1 - green), (0, 0), 40) / np.maximum(near, .02) for i in range(3)], -1); r = (r + 2) * np.exp(np.clip(d, -.5, .5) * np.clip(near * 3, 0, 1)[..., None]) - 2
# (white cloth as white as above)
white = lambda a: np.clip((a.min(-1) - 118) / 30, 0, 1) * np.clip(1 - (a.max(-1) - a.min(-1) - 22) / 16, 0, 1); ws, wr = white(sb) * (known > .97) * (Y > 330) * (X > 330) * (X < 900), white(b(r)) * (known < .3) * (X > PLACE["torso"][0] + 40) * (X < PLACE["torso"][1] - 60) * (1 - green); cs, cr = [np.array([(a[..., i] * w_).sum() / w_.sum() for i in range(3)]) for a, w_ in ((s, ws), (r, wr))]; print("white above", cs.round(), "below", cr.round()); r *= 1 + (cs / cr * .985 - 1) * white(b(r))[..., None]
t = cv2.GaussianBlur(((X > PLACE["torso"][0]) & (X < PLACE["torso"][1])).astype(np.float32), (0, 0), 8); w = ((1 - known) * t * (1 - green))[..., None]; o = s * (1 - w) + np.clip(r, 0, 255) * w; S[..., :3] = np.clip(o + .5, 0, 255).astype(np.uint8); from PIL import Image
# (what is left of a forearm in the lower corners, and a bright smear beside an elbow: plain cloth is better than a spot)
y1 = int(H * (1.56 - 1.0265) / .64); S[y1:, :int(W * .1665), 3] = 0; S[y1:, W - int(W * .1665):, 3] = 0; e = np.zeros((H, W), np.uint8); e[int(H * .60):y1, int(W * .885):] = 255; e[int(H * .60):y1, :int(W * .10)] = 255; q = S[..., :3].astype(np.float32); base = np.array([np.median(q[int(H * .60):y1, int(W * .80):int(W * .86), i]) for i in range(3)]); e = cv2.GaussianBlur(e.astype(np.float32) / 255, (0, 0), 9)[..., None]; S[..., :3] = (q * (1 - e) + base * e + .5).astype(np.uint8)
im = Image.fromarray(cv2.cvtColor(S, cv2.COLOR_BGRA2RGBA)); im.save(f"{out}/{who}-worn.webp", quality=88, method=6, exact=True); im.resize((640, 640 * H // W), Image.LANCZOS).save(f"{out}/{who}-worn-s.webp", quality=88, method=6, exact=True); cv2.imwrite("/tmp/ck/l2/okw.jpg", cv2.resize(S[..., :3], (760, 760)))
