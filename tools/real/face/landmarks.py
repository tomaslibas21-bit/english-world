"""Finds 468 points of a face in a picture, a photograph or our own render alike (MediaPipe's face mesh, Apache 2.0; bash tools/real/face/setup.sh DIR first, then FACE=DIR).
   from landmarks import points; q, score = points(rgb_uint8)      q: (468, 3), x and y in pixels of the picture, z towards the back in the same unit; score: over 20 is sure, a view from the side gives 4 to 8
   python3 landmarks.py picture.png [out.png]                      draws them
The same number is the same spot of the face in every picture (1 tip of the nose, 33 and 263 outer corners of the eyes, 133 and 362 inner ones, 61 and 291 corners of the mouth, 152 chin, 10 top of the forehead, 234 and 454 sides at the ears),
so the points of a target picture and of our render from the same place say by how much our head has to move, spot by spot, and how a picture has to be bent to lie on our head."""
import os, sys; F = os.environ.get("FACE", "/tmp/face"); sys.path.insert(0, F + "/py")
import numpy as np, cv2
from ai_edge_litert.interpreter import Interpreter
I = Interpreter(model_path=F + "/w/mediapipe/modules/face_landmark/face_landmark.tflite", num_threads=2); I.allocate_tensors(); IN = I.get_input_details()[0]; OUT = I.get_output_details()
def run(img, cx, cy, s, a):
    c, t = np.cos(a), np.sin(a); A = np.float32([[c * s / 192, -t * s / 192, cx - (c - t) * s / 2], [t * s / 192, c * s / 192, cy - (t + c) * s / 2]])
    crop = cv2.warpAffine(img, A, (192, 192), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE); I.set_tensor(IN["index"], crop[None].astype(np.float32) / 255); I.invoke()
    o = [I.get_tensor(d["index"]) for d in OUT]; p = next(v for v in o if v.size == 1404).reshape(468, 3); sc = max(float(v.ravel()[0]) for v in o if v.size == 1)
    return np.c_[p[:, :2] @ A[:, :2].T + A[:, 2], p[:, 2] * s / 192], sc
def points(img, box=None):
    """box: middle x, y and side of the square the face is in, if it doesn't fill the picture"""
    h, w = img.shape[:2]; cx, cy, s = box if box else (w * .5, h * .42, min(w, h) * .95); a = 0.
    for _ in range(4):
        q, sc = run(img, cx, cy, s, a); lo, hi = q[:, :2].min(0), q[:, :2].max(0); cx, cy = (lo + hi) / 2; s = max(hi - lo) * 1.5; e = q[263, :2] - q[33, :2]; a = float(np.arctan2(e[1], e[0]))
    return q, sc
if __name__ == "__main__":
    im = cv2.cvtColor(cv2.imread(sys.argv[1]), cv2.COLOR_BGR2RGB); q, sc = points(im); print("score", round(sc, 1), "width", round(float(np.ptp(q[:, 0])), 1), "height", round(float(np.ptp(q[:, 1])), 1))
    if len(sys.argv) > 2:
        d = cv2.cvtColor(im, cv2.COLOR_RGB2BGR)
        for x, y, _ in q: cv2.circle(d, (int(round(x)), int(round(y))), 1, (0, 255, 0), -1)
        cv2.imwrite(sys.argv[2], d)
