"""The two pictures a part of the town's light is kept in: how bright each point is (light-PART.webp) and, half as fine, its colour (light-PART-c.webp: blue on the left, red on the right). Used by light.py; put together again on
the graphics card (src/game/real/town/lightsheet.ts). Why two: a sheet holds thousands of pieces, WebP keeps colour in squares of sixteen points, and in one picture thin pieces (posts, beams) took on their neighbours' colour."""
import numpy as np, cv2
from PIL import Image
W = np.array([.299, .587, .114], np.float32); GAIN = 2.0736 # (town.ts TOWN_LIGHT is its square: 99.9 % of the town's light is below a quarter of light.py's SCALE)
def pieces(uv, S):
    """uv: the corners of all triangles (n x 3 x 2, 0 to 1). A picture of S points with the number of the piece on each (0: none)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    p = np.round(uv.reshape(-1, 2) * S * 32).astype(np.int64); _, at = np.unique(p[:, 0] * (1 << 32) + p[:, 1], return_inverse=True); at = at.reshape(-1, 3); n = at.max() + 1
    a = np.concatenate([at[:, 0], at[:, 1]]); b = np.concatenate([at[:, 1], at[:, 2]]); k, of = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), (n, n)), False); of = of[at[:, 0]]
    q = uv.reshape(-1, 3, 2) * S; d, e = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; size = np.abs(d[:, 0] * e[:, 1] - d[:, 1] * e[:, 0]); M = np.zeros((S, S), np.int32); t = np.round(q * 16 - 8).astype(np.int32)
    for i in np.argsort(-size, kind="stable"): cv2.fillConvexPoly(M, t[i], int(of[i]) + 1, cv2.LINE_8, 4)
    for _ in range(3): f = cv2.dilate(M.astype(np.float32), np.ones((3, 3), np.uint8)).astype(np.int32); M = np.where(M == 0, f, M) # (the margin round each piece belongs to it)
    return M
def even(a, M):
    """a: square root of the light, 0 to 255. Brightness, and the colour (blue and red over brightness, less one) evened within each piece: what is left of the path tracer's grain in it."""
    y = a @ W; k = np.maximum(y, 6.); on = ((y > 4) & (M > 0)).astype(np.float32); w = on * np.minimum(k, 60.); num = np.stack([(a[..., 2] - y) / k, (a[..., 0] - y) / k], -1) * w[..., None]; den = w; s = 10. * len(a) / 2048; st = max(1, round(s / 5)); r = int(2.2 * s // st) * st
    for axis in (1, 0): # (along and across, never over a border)
        N, D = np.zeros_like(num), np.zeros_like(den)
        for d in range(-r, r + 1, st): g = float(np.exp(-.5 * (d / s) ** 2)); same = np.roll(M, d, axis) == M; N += g * np.roll(num, d, axis) * same[..., None]; D += g * np.roll(den, d, axis) * same
        num, den = N, D
    return y, num / np.maximum(den, 1e-3)[..., None], on
def save(a, uv, to, q=72):
    S = len(a); y, c, on = even(a, pieces(uv, S)); H = S // 2; half = lambda x, n: cv2.resize(x, (n, n), interpolation=cv2.INTER_AREA); grey = lambda x: Image.fromarray(np.clip(x + .5, 0, 255).astype(np.uint8)).convert("RGB")
    far = [cv2.GaussianBlur(x, (0, 0), 12) for x in (c * on[..., None], on)]; fill = far[0] / np.maximum(far[1], 1e-3)[..., None]; fill = np.where(far[1][..., None] > .01, fill, np.array([.10, -.06], np.float32)) # (between the pieces: as beside them)
    for end, n, q1, q2 in (("", H, q, 45), ("-s", H // 2, 36, 26)):
        w = half(on, n)[..., None]; lo = np.where(w > .02, half(c * on[..., None], n) / np.maximum(w, .02), half(fill, n)); grey((y if not end else half(y, H)) * GAIN).save(to.replace(".webp", end + ".webp"), quality=q1, method=6)
        grey(np.concatenate([lo[..., 0], lo[..., 1]], 1) * 255 / .6 + 128).save(to.replace(".webp", "-c" + end + ".webp"), quality=q2, method=6)
