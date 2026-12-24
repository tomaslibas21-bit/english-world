"""The game's film (src/game/real/light.ts, FILM_GLSL) and the way back: from the colours of a picture to the light that would give them."""
import numpy as np
I = np.array([[.842479062253094, .0784335999999992, .0792237451477643], [.0423282422610123, .878468636469772, .0791661274605434], [.0423756549057051, .0784336, .879142973793104]])
O = np.array([[1.19687900512017, -.0980208811401368, -.0990297440797205], [-.0528968517574562, 1.15190312990417, -.0989611768448433], [-.0529716355144438, -.0980434501171241, 1.15107367264116]])
W = np.array([.2126, .7152, .0722]); POW, SAT, TINT, GAIN, PRINT, OPEN, SUN = 1.2, 1.38, np.array([1.02, 1, 1.03]), 1.06, 1.2, .024, .2
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def film(c, ev, pc=True):
    """scene light (r, g, b) -> linear light of the screen; `ev`: the renderer's exposure with its steps of 16; `pc`: what a computer's film adds to black (stage.ts)"""
    k = np.floor(ev / 16.); c = np.maximum(np.asarray(c, float), 0) * (ev - 16 * k) * np.array([1, 1, 1 + .04 * k]) * GAIN; some = np.minimum(1, c.sum(-1, keepdims=True) * 20)
    c = np.clip((np.log2(np.maximum(c @ I.T, 1e-10)) + 12.47393) / 16.5, 0, 1); x2 = c * c; x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232
    c = np.maximum(c, 0) ** POW; l = (c @ W)[..., None]; c = l + (c - l) * (SAT - .24 * (ss(.02, .22, c[..., 1] - .86 * c[..., 0]) * ss(.03, .28, c[..., 1] - c[..., 2]))[..., None]); c = c * TINT; c = np.maximum(c @ O.T, 0) ** 2.2 * PRINT + .005 * some
    in_ = float(k >= .5); c = c * (1 + (1 - in_) * SUN * ss(.34, .62, c @ W)[..., None]); c = c + in_ * OPEN * some * np.maximum(c - .005, 0) / (c + .001) * np.exp(-6 * c); c = c ** 8; c = (c / (1 + c)) ** .125; return c + .005 * np.maximum(0, 1 - c * 100) if pc else c
to_screen = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.maximum(l, 1e-9) ** (1 / 2.4) - .055)
from_screen = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
def unfilm(s, ev, dark=.0056, steps=40):
    """screen colours (0 to 1, as in a picture, r g b) -> the scene's light. What is darker than the film's black counts as `dark`."""
    t0 = from_screen(np.asarray(s, float)).reshape(-1, 3); sh = np.shape(s); t = np.maximum(t0, dark); x = np.log(t / (ev % 16) * 1.2 + 1e-5); lt = np.log(t)
    for i in range(steps):
        e = lt - np.log(np.maximum(film(np.exp(x), ev), 1e-6)); m = e.mean(1, keepdims=True); x += np.clip(.62 * m + .55 * (e - m), -.8, .8)
    return (np.exp(x) * np.minimum(1, t0.max(1, keepdims=True) / dark) ** 1.5).reshape(sh) # (darker than the film shows: hardly any light)
if __name__ == "__main__":
    ev = 35.1; r = np.random.default_rng(1); s = np.concatenate([r.uniform(.12, .95, (2000, 1)) * r.uniform(.7, 1, (2000, 3)), np.repeat(np.linspace(.07, .20, 12)[:, None], 3, 1)]); c = unfilm(s, ev); b = to_screen(film(c, ev)); print("back again: mean error", np.abs(b - np.maximum(s, to_screen(.0056))).mean().round(4), "worst", np.abs(b - np.maximum(s, to_screen(.0056))).max().round(3)); print(np.c_[s[-12:, 0], c[-12:]].round(4))
