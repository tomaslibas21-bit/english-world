"""The colour of open shade. The sky alone is two and a half times as blue as it is red; eyes and cameras set themselves to the place and
see a cool grey. `shade(L)` takes the blue back to about 1.6 times, by how blue a point is (warm light from walls and ground stays), and makes open
shade a quarter brighter (sun to shade on asphalt was 5.7 to 1 on the screen, about 3 to 1 is what one sees). Used by light.py (the town's light) and bake.py (the light over the ground)."""
import numpy as np
Y = np.array([.2126, .7152, .0722], np.float32)
def shade(L):
    L = np.maximum(np.asarray(L, np.float32), 0); l = np.maximum(L @ Y, 1e-6)[..., None]; q = L[..., 2:3] / np.maximum(L[..., 0:1], 1e-5); t = np.clip((q - 1.) / .8, 0, 1); m = t * t * (3 - 2 * t); k = 1 - .46 * m
    c = np.maximum(L / l, 1e-4) ** k; return np.where(l > 2e-6, c / np.maximum(c @ Y, 1e-6)[..., None] * l * (1 + .25 * m), L).astype(np.float32)
