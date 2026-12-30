"""Very light skin stays skin-coloured. Where the light is taken out of a photograph (head_skin.py) the places in shade under brow and nose are made so much lighter that red is at its end while green and blue
go on: on the sheet that is cream, in the game's own shade it is a grey-green patch on the lid, beside a nostril and along a nose. Here green and blue go with the red again.
    python3 skin_warm.py ID…     for the sheets in public/real/cast that exist (head_skin.py does it by itself). Not for whoever has a white moustache or white brows (WHITE): those would turn pink"""
import sys, os, numpy as np, cv2
WHITE = {"walter", "frank", "mh_frank", "mh_patel", "earl"}
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def warm(face):
    f = face.astype(np.float32); h, w = f.shape[:2]; r = np.maximum(f[..., 2], 1.); g, b = f[..., 1] / r, f[..., 0] / r
    c = np.concatenate([f[int(.50 * h):int(.60 * h), int(x * w):int((x + .10) * w)].reshape(-1, 3) for x in (.26, .64)]); c = c[(c[:, 2] > 120) & (c[:, 2] < 235)]; g0, b0 = float(np.median(c[:, 1] / c[:, 2])), float(np.median(c[:, 0] / c[:, 2]))
    k = ss(185, 246, r); lg, lb = g0 + .105 - .065 * k, b0 + .150 - .085 * k; w_ = cv2.GaussianBlur(ss(180, 215, r).astype(np.float32), (0, 0), 1.2); soft = lambda v, top: np.where(v > top, top + (v - top) * .22, v)
    o = np.stack([r * (b * (1 - w_) + soft(b, lb) * w_), r * (g * (1 - w_) + soft(g, lg) * w_), f[..., 2]], -1); n = int((np.abs(o - f).max(-1) > 6).sum()); return np.clip(o + .5, 0, 255).astype(np.uint8), (g0, b0, n)
if __name__ == "__main__":
    for who in sys.argv[1:]:
        p = f"{os.path.dirname(os.path.abspath(__file__))}/../../public/real/cast/{who}-face.webp"; a = cv2.imread(p); o, (g0, b0, n) = warm(a); share = n / a.shape[0] / a.shape[1] * 100
        if who in WHITE or share < .25: print(who, "left as it is"); continue
        for q in (94, 92, 90, 88):
            cv2.imwrite(p + ".new.webp", o, [cv2.IMWRITE_WEBP_QUALITY, q])
            if os.path.getsize(p + ".new.webp") <= os.path.getsize(p) * 1.04: break
        was = os.path.getsize(p); os.replace(p + ".new.webp", p); print(who, f"{share:.1f} of 100 dots warmer, {was} -> {os.path.getsize(p)} bytes")
