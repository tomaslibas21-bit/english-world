"""Real cloth for everybody's clothes, from photo-like pictures of worn cloth, 40 x 40 cm each (made up by the picture generator; how they are ordered: heads/README.md).
    python3 cloth_sheet.py PICTURES_DIR OUT_DIR       reads linen, poplin, twill, wool .png; writes OUT/cloth-a.webp (red linen, green poplin, blue twill) and cloth-b.webp (red wool)
Each is how much lighter or darker the cloth is at a place (half: as it is), with its creases in it, and goes on without a seam. cast/drape.ts lays them on."""
import sys, os, numpy as np, cv2
def even(f, size=1024):
    g = cv2.imread(f, 0).astype(np.float32); h, w = g.shape; g = g[8:h - 24, 8:w - 24]; h, w = g.shape; n = min(h, w); g = g[:n, :n]
    b = cv2.resize(cv2.GaussianBlur(cv2.resize(g, (n // 8, n // 8), interpolation=cv2.INTER_AREA), (0, 0), n / 8 / 7), (n, n), interpolation=cv2.INTER_CUBIC); g = g / b  # (no part lighter than another as a whole)
    m = n // 8; t = np.linspace(0, 1, m, dtype=np.float32); t = t * t * (3 - 2 * t); k = np.sqrt(t ** 2 + (1 - t) ** 2)  # (its edges run into each other)
    for _ in range(2): a, z = g[:, :m] - 1, g[:, -m:] - 1; g = np.concatenate([1 + (a * t + z * (1 - t)) / k, g[:, m:-m]], 1).T
    return cv2.resize(g, (size, size), interpolation=cv2.INTER_AREA)
if __name__ == "__main__":
    src, out = sys.argv[1:3]; q = {n: np.clip(127.5 + 127.5 * (even(f"{src}/{n}.png") - 1) / .42, 0, 255).astype(np.uint8) for n in ("linen", "poplin", "twill", "wool")}; print({n: (int(v.min()), int(v.max()), round(float(v.std()), 1)) for n, v in q.items()})
    for nm, im in (("a", np.dstack([q["twill"], q["poplin"], q["linen"]])), ("b", np.dstack([q["wool"]] * 3))): o = f"{out}/cloth-{nm}.webp"; cv2.imwrite(o, im, [cv2.IMWRITE_WEBP_QUALITY, 80]); print(o, os.path.getsize(o))
