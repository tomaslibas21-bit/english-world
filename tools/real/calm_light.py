"""Takes the false tints out of a light picture. A picture of the light is a sheet of thousands of pieces; WebP keeps colour in squares of sixteen points, so pieces thinner than that (posts, beams, frames) take on some of their
neighbours' colour: a white post is pink here and green there. Here each piece gets its own colour evened within its borders, and the thinner a piece is, the nearer its colour comes to the mean of that part of the sheet, so that
there is less to take on. Brightness stays, and so does the colour of everything larger.
python3 calm_light.py PART.uv.f32 FILE.webp … [--q=86]     (writes over FILE; -s: the phone's, 78. PART.uv.f32: export-bake.mjs)     light.py does it by itself when the light is new."""
import sys, os
import numpy as np, cv2
W = np.array([.299, .587, .114], np.float32)
def pieces(uv, S):
    """uv: corners of all triangles (n x 3 x 2, 0 to 1). A picture of S points with the number of the piece on each (0: none), and how thin each piece is in points of a sheet of 2048."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    p = np.round(uv.reshape(-1, 2) * 2048 * 32).astype(np.int64); _, at = np.unique(p[:, 0] * (1 << 32) + p[:, 1], return_inverse=True); at = at.reshape(-1, 3); n = at.max() + 1
    a = np.concatenate([at[:, 0], at[:, 1]]); b = np.concatenate([at[:, 1], at[:, 2]]); k, of = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), (n, n)), False); of = of[at[:, 0]]
    lo = np.full((k, 2), 9e9); hi = np.full((k, 2), -9e9); q = uv.reshape(-1, 3, 2) * 2048
    for c in range(3): np.minimum.at(lo, of, q[:, c]); np.maximum.at(hi, of, q[:, c])
    thin = np.concatenate([[0], (hi - lo).min(1)]).astype(np.float32); M = np.zeros((S, S), np.int32); t = np.round(uv.reshape(-1, 3, 2) * S * 16 - 8).astype(np.int32)
    order = np.argsort(-(hi - lo).prod(1)[of], kind="stable")
    for i in order: cv2.fillConvexPoly(M, t[i], int(of[i]) + 1, cv2.LINE_8, 4)
    for _ in range(3): # (the margin round each piece belongs to it)
        g = M == 0; f = cv2.dilate(M.astype(np.float32), np.ones((3, 3), np.uint8)).astype(np.int32); M = np.where(g, f, M)
    return M, thin
def calm(a, M, thin, fine=1.):
    """a: the picture as it is written (square root of the light, 0 to 255). `fine`: 1 for a sheet of 2048 points, 2 for one of 1024."""
    y = a @ W; k = np.maximum(y, 6.); c = np.stack([(a[..., 2] - y) / k, (a[..., 0] - y) / k], -1); on = ((y > 4) & (M > 0)).astype(np.float32); w = on * np.minimum(k, 60.)
    s = 26. / fine; step = max(1, round(3 / fine)); r = int(2.2 * s // step) * step; num = c * w[..., None]; den = w.copy(); num0, den0 = num.copy(), den.copy()
    for axis in (1, 0): # (evened along and across, never over a border)
        N, D = np.zeros_like(num), np.zeros_like(den)
        for d in range(-r, r + 1, step):
            g = float(np.exp(-.5 * (d / s) ** 2)); same = np.roll(M, d, axis) == M; N += g * np.roll(num, d, axis) * same[..., None]; D += g * np.roll(den, d, axis) * same
        num, den = N, D
    own = num / np.maximum(den, 1e-3)[..., None]; q = 80. / fine; wide = cv2.GaussianBlur(num0, (0, 0), q) / np.maximum(cv2.GaussianBlur(den0, (0, 0), q), 1e-3)[..., None]
    T = thin[M]; t = np.clip((40. - T) / 32., 0, 1); big = np.clip((T - 40.) / 60., 0, 1)[..., None]; soft = cv2.GaussianBlur(num0, (0, 0), 1.5) / np.maximum(cv2.GaussianBlur(den0, (0, 0), 1.5), 1e-3)[..., None]
    c2 = own * (1 - big) + soft * big; c2 = c2 + (wide - c2) * (.7 * t)[..., None]
    red, blue = y + c2[..., 1] * y, y + c2[..., 0] * y; o = np.stack([red, (y - W[0] * red - W[2] * blue) / W[1], blue], -1); return np.where(on[..., None] > 0, o, a), c2, on
if __name__ == "__main__":
    from PIL import Image
    q0 = next((int(x[4:]) for x in sys.argv if x.startswith("--q=")), None); F = [x for x in sys.argv[1:] if not x.startswith("--")]; uv = np.fromfile(F[0], np.float32).reshape(-1, 3, 2)
    for f in F[1:]:
        small = f.endswith("-s.webp"); a = np.asarray(Image.open(f).convert("RGB")).astype(np.float32); M, thin = pieces(uv, a.shape[0]); o, want, on = calm(a, M, thin, 2048. / a.shape[0]); n = os.path.getsize(f)
        Image.fromarray(np.clip(o + .5, 0, 255).astype(np.uint8)).save(f, quality=q0 or (78 if small else 86), method=6); d = np.asarray(Image.open(f).convert("RGB")).astype(np.float32)
        def off(x, c): y = x @ W; k = np.maximum(y, 6.); return np.abs(np.stack([(x[..., 2] - y) / k, (x[..., 0] - y) / k], -1) - c).max(-1)[(on > 0) & (thin[M] < 24)]
        own = calm(a, M, np.where(thin > 0, 41., 0.).astype(np.float32), 2048. / a.shape[0])[1]; print(os.path.basename(f), f"{n // 1000} -> {os.path.getsize(f) // 1000} KB; {len(thin) - 1} pieces; false tint of the thin ones {100 * off(a, own).mean():.1f} -> {100 * off(d, want).mean():.1f} %, worst twentieth {100 * np.percentile(off(a, own), 95):.0f} -> {100 * np.percentile(off(d, want), 95):.0f} %; brightness moved by {np.abs(d @ W - a @ W)[on > 0].mean():.2f} of 255")
