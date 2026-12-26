"""Cleans up bake.py's light and saves it as the game's picture: square root of the light over LIGHT_SCALE (stage.ts).
python3 light.py light.npy shapes-dir out.webp [quality]   (with Intel's Open Image Denoise if it is there: pip install
oidn, and its lib folder on LD_LIBRARY_PATH; else a gentle blur that keeps edges)"""
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter
import cv2
L = np.load(sys.argv[1]).astype(np.float32); S = L.shape[0]; SCALE = 2.4; first = (L.sum(-1) > 0); lit = first.astype(np.float32)
def fill(L, lit, sizes):
    # empty texels take their neighbours' light, so nothing dark bleeds in at the edges or in the smaller sizes
    for s in sizes: w = gaussian_filter(lit, s); f = np.stack([gaussian_filter(L[..., c] * lit, s) for c in range(3)], -1) / np.maximum(w, 1e-4)[..., None]; g = (lit == 0) & (w > 0.02); L = np.where(g[..., None], f, L); lit = np.where(g, 1, lit)
    return L.astype(np.float32), lit
L, lit = fill(L, lit, (1.0, 2.5, 7.0))
try:
    import oidn
    d = oidn.NewDevice(); oidn.CommitDevice(d); f = oidn.NewFilter(d, "RTLightmap"); src = np.ascontiguousarray(L); out = np.zeros_like(src); oidn.SetSharedFilterImage(f, "color", src, oidn.FORMAT_FLOAT3, S, S); oidn.SetSharedFilterImage(f, "output", out, oidn.FORMAT_FLOAT3, S, S); oidn.CommitFilter(f); oidn.ExecuteFilter(f); print("denoised", out.mean() / src.mean(), oidn.GetDeviceError(d)); L = np.where(lit[..., None] > 0, np.maximum(out, 0), L)
except Exception as e:
    print("no denoiser:", e); x = np.log1p(L * 4).astype(np.float32); L = np.expm1(cv2.bilateralFilter(x, 5, 0.12, 1.6)) / 4
sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.'); from shade import shade
L = shade(L) # (open shade as eyes see it: a cool grey, not navy blue)
q = next((int(x) for x in sys.argv[4:] if x.isdigit()), 80); part = next((x[5:] for x in sys.argv if x.startswith("--uv=")), None) or f"{sys.argv[2]}/{sys.argv[3].rsplit('/', 1)[-1].removeprefix('light-').removesuffix('.webp')}.uv.f32"
a = np.sqrt(np.clip(L / SCALE, 0, 1)) * 255; import os
if os.path.exists(part) and "/light-" in "/" + sys.argv[3]: # (a part of the town: thin pieces without their neighbours' colour, and the whole range of the picture used: 99.9 % of the town's light is below a quarter of SCALE. The game knows: town/town.ts TOWN_LIGHT)
    from calm_light import calm, pieces
    a = calm(a, *pieces(np.fromfile(part, np.float32).reshape(-1, 3, 2), S))[0] * 2.0736; small = 62
else: small = 78; print("no", part, ": saved as it is")
im = Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8))
im.save(sys.argv[3], quality=q, method=6); im.resize((S // 2, S // 2), Image.BOX).save(sys.argv[3].replace(".webp", "-s.webp"), quality=small, method=6)
