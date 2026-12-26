"""The colour of shade. The sky alone is two and a half times as blue as it is red; eyes and cameras set themselves to the place and
see a cool grey. `shade(L)` takes the blue back to about 1.6 times, by how blue a point is, and makes open shade a quarter brighter (sun to
shade on asphalt was 5.7 to 1 on the screen, about 3 to 1 is what one sees). Under roofs, where nearly all light comes off walls and ground, it is
brown instead (three times as red as blue): that goes back by 45 in 100, and the deepest shade opens a little, as an eye does in there. Used by
light.py (the town's light) and bake.py (the light over the ground)."""
import numpy as np
Y = np.array([.2126, .7152, .0722], np.float32)
step = lambda t: (lambda c: c * c * (3 - 2 * c))(np.clip(t, 0, 1))
def shade(L):
    L = np.maximum(np.asarray(L, np.float32), 0); l = np.maximum(L @ Y, 1e-6)[..., None]; q = L[..., 2:3] / np.maximum(L[..., 0:1], 1e-5); m, w = step((q - 1.) / .8), step((.66 - q) / .36); k = (1 - .46 * m) * (1 - .45 * w)
    c = np.maximum(L / l, 1e-4) ** k; deep = np.where(l < .24, (np.maximum(l, .004) / .24) ** -.2, 1); return np.where(l > 2e-6, c / np.maximum(c @ Y, 1e-6)[..., None] * l * (1 + .25 * m) * deep, L).astype(np.float32)
