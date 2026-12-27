#!/usr/bin/env python3
# A thin light line along somebody's jaw on their sheet of light (head_light.py, public/real/cast/ID-light.webp): there the edge of the photograph's jaw lies a dot or two beside
# ours, so one sees a pale thread between chin and neck, like the edge of a mask. In the boxes given it becomes as light as the skin below it, and chin and neck run into each other.
#   light_line.py ID X0,Y0,X1,Y1 …       boxes on the head's part of the sheet (512 dots wide; the part begins 1280 dots above the sheet's lower end)
# Ricardo: light_line.py aaron 150,322,430,440     Doctora Herrera: light_line.py carter 180,330,430,440
import sys, numpy as np, cv2
from PIL import Image
P = __file__.rsplit("/tools/", 1)[0] + f"/public/real/cast/{sys.argv[1]}-light.webp"; a = np.array(Image.open(P).convert("RGB")).astype(np.float32); o = a.shape[0] - 1280; h = a[o:o + 512]
for box in sys.argv[2:]:
    x0, y0, x1, y1 = map(int, box.split(",")); w = np.zeros((512, 512), np.float32); w[y0:y1, x0:x1] = 1; w = cv2.GaussianBlur(cv2.erode(w, np.ones((25, 25))), (0, 0), 6)[..., None]; k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (45, 45))
    calm = cv2.GaussianBlur(np.dstack([cv2.morphologyEx(h[..., c], cv2.MORPH_OPEN, k) for c in range(3)]), (0, 0), 3.5); over = np.clip((h - calm).mean(2) / 10 - .4, 0, 1); over = cv2.GaussianBlur(cv2.dilate(over, np.ones((5, 5))), (0, 0), 2.2)[..., None] * w
    print(sys.argv[1], box, "dots changed:", int((over > .1).sum()), "lightest over the skin round it before:", float(np.round(((h - calm).mean(2) * w[..., 0]).max(), 1))); h[:] = h * (1 - over) + calm * over
Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8)).save(P, quality=92, method=6)
