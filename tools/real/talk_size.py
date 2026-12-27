#!/usr/bin/env python3
# How large somebody is in their clips (src/game/real/talkfilm.ts, `m`): how much one dot is, in metres, written into NAME.json.
#   talk_size.py DIR_OF_JSON DIR_OF_POINTS NAME=he|she …
# A face is as wide and as high as faces are (a woman's 138 and 170 mm from ear to ear and from the hairline to the chin, a man's 144
# and 180): both are measured in the picture the clips begin with, from the points talk_clips.py has kept (NAME-hear.npy).
import sys, json, numpy as np
D, P = sys.argv[1:3]
for a in sys.argv[3:]:
    n, s = a.split("="); f = f"{D}/{n}.json"; p = np.load(f"{P}/{n}-hear.npy")[0]; d = lambda i, j: float(np.linalg.norm((p[i] - p[j])[:2])); W, H = (.144, .180) if s == "he" else (.138, .170); J = json.load(open(f)); a, b = W / d(234, 454), H / d(10, 152); m = (a + b) / 2
    J.pop("m", None); J = {**{k: J[k] for k in ("w", "h")}, "m": round(m, 6), **{k: v for k, v in J.items() if k not in ("w", "h")}}; json.dump(J, open(f, "w"), separators=(",", ":")); print(f"{n:12s} {m * 1000:.3f} mm a dot ({a * 1000:.3f} by the width, {b * 1000:.3f} by the height); eyes at {J['eye']}, the clip ends {(J['h'] - J['eye'][1]) * m:.2f} m under them")
