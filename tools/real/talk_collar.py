#!/usr/bin/env python3
# The picture a talk film begins with (upright, before one flat colour), when somebody's collar came out far too large: the collar is
# drawn together towards the neck, the shirt under it goes up with it and is stretched a little further down. Head and shoulders stay.
#   talk_collar.py IN.jpg OUT.jpg Y0 XC NECK RX Y1 Y3 Y4 SY SX [INN]
# All in dots of the picture: Y0 where the collar meets the neck, XC the neck's middle, NECK half its width, RX half the collar's width, Y1 the collar's lowest
# point, Y3 how far down the shirt goes up as it is (the first button), Y4 from where nothing changes (the belt); SY, SX: how much of the collar's height and
# width is left (0.65, 0.75); INN: how far to the side the shirt goes with it (340: as far as a pocket).
import sys, cv2, numpy as np
from scipy.interpolate import PchipInterpolator
y0, xc, neck, rx, y1, y3, y4, sy, sx = map(float, sys.argv[3:12]); inn = float(sys.argv[12]) if len(sys.argv) > 12 else 340; I = cv2.imread(sys.argv[1]); H, W = I.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(np.float32); a = y1 - y0; up = (1 - sy) * a; yy = np.arange(H, dtype=np.float64)
soft = lambda t: t * t * (3 - 2 * t)
# down: which height of the old picture is seen at each height of the new one
src = PchipInterpolator([0, y0 - 60, y0, y0 + sy * a * .5, y0 + sy * a, (y1 + y3) / 2 - up, y3 - up, y4, H], [0, y0 - 60, y0, y0 + a * .5, y1, (y1 + y3) / 2, y3, y4, H])(yy); assert (np.diff(src) > 0).all(), "the numbers fold the picture"
S = np.interp(y.ravel(), yy, src).reshape(y.shape).astype(np.float32); ad = np.abs(x - xc); at = [0, y0 + a * .45, y0 + a, H]; r0, r1 = (np.interp(yy, at, [rx * k, rx * k, inn * m, inn * m])[:, None] for k, m in ((.80, 1), (1.75, 1.75))); S = (y + (S - y) * (1 - soft(np.clip((ad - r0) / (r1 - r0), 0, 1)))).astype(np.float32)
# across: only the collar, not what lies below it
w = soft(np.clip((y - (y0 - 6)) / 30, 0, 1)) * (1 - soft(np.clip((y - (y0 + a * sy)) / (a * .6), 0, 1))); k = 1 / sx - 1; g = np.clip((ad - neck) / (rx - neck), 0, 1.6); push = np.minimum(k * (ad - neck).clip(0) * np.clip(1 - (g - 1).clip(0) / .6, 0, 1) * w, k * (rx - neck))
cv2.imwrite(sys.argv[2], cv2.remap(I, (x + np.sign(x - xc) * push).astype(np.float32), S, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), [cv2.IMWRITE_JPEG_QUALITY, 95]); print(sys.argv[2])
