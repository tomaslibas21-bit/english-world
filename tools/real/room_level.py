"""How much light a room has: every room is brought to the same middle, dark enough that the sun on its floor is several times brighter than what
lies beside it (a review measured 0.4 stops where a real room has 1.5). K over 1: more between corners and windows (1.15 made corners look dirty beside photographs). Used by room_bake.py;
for rooms whose light is there already: python3 tools/real/room_level.py ROOMS_DIR room [room …] (ROOMS_DIR: the .json of `room.mjs --shapes`)."""
import numpy as np
Y = np.array([.2126, .7152, .0722], np.float32); MIDDLE, K = .056, 1.0
def middle(L, lit): l = L @ Y; return float(np.median(l[lit]))
def level(L, m): l = np.maximum(L @ Y, 1e-6); return L * (MIDDLE / m * np.clip(l / m, .02, 4) ** (K - 1))[..., None]
if __name__ == "__main__":
    import json, os, sys
    from PIL import Image
    D, R = sys.argv[1], os.environ.get("OUT", "public/real/rooms"); rd = lambda f: (np.asarray(Image.open(f).convert("RGB"), np.float32) / 255) ** 2
    pk = lambda a: Image.fromarray((np.clip(np.sqrt(np.clip(a, 0, 1)), 0, 1) * 255 + .5).astype(np.uint8))
    for id in sys.argv[2:]:
        I = json.load(open(f"{D}/{id}.json")); S = I["scale"]; L = rd(f"{R}/{id}.webp") * S; F = rd(f"{R}/{id}-f.webp") * S; q = L.shape[0] / I["size"]; lit = np.zeros(L.shape[:2], bool)
        for m, x, y, pw, ph, *_ in I["pieces"]: lit[int(y * q):int((y + ph) * q), int(x * q):int((x + pw) * q)] = True
        lit &= L.sum(-1) > 1e-4; m = middle(L, lit); im = pk(level(L, m) / S); im.save(f"{R}/{id}.webp", quality=90, method=6); im.resize((im.width // 2, im.height // 2), Image.BOX).save(f"{R}/{id}-s.webp", quality=82, method=6); pk(level(F, m) / S).save(f"{R}/{id}-f.webp", quality=95, method=6); print(id, "middle", round(m, 3), "->", MIDDLE)
