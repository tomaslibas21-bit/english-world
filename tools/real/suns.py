# For each room the direction of the sun that lays the best patches of light on the part of the floor one sees from the door (src/game/real/rooms/sun.json; rooms that have enough of them by the sun of the town keep that one).
#   python3 tools/real/suns.py ROOMS_DIR src/game/real/rooms/plans.json OUT.json room,room ...      (ROOMS_DIR: the .json of `room.mjs --shapes`)
import json, sys, math
import numpy as np
D, plans, out, ids = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4].split(',')
N = {'front': (0, 1), 'back': (0, -1), 'left': (-1, 0), 'right': (1, 0)}; R = {}
for id in ids:
    I = json.load(open(f'{D}/{id}.json')); P = plans[id]; W, L, H = I['w'], I['d'], I['h']; G = I['glass']; s0 = np.array(I['sun'])
    st = .12; X, Z = np.meshgrid(np.arange(-W / 2 + .1, W / 2 - .05, st), np.arange(-L / 2 + .1, L / 2 - .05, st)); X, Z = X.ravel(), Z.ravel()
    B = [b[:4] for b in P['boxes'] if len(b) < 5 or b[4] != 'edge'] + [[q[0] - q[2] * .8, q[1] - q[2] * .8, q[0] + q[2] * .8, q[1] + q[2] * .8] for q in P['rounds']]
    free = np.ones(len(X), bool)
    for b in B: free &= ~((X > b[0]) & (X < b[2]) & (Z > b[1]) & (Z < b[3]))
    cam = np.array([P['spawn']['x'], 1.75, P['spawn']['z'] + .5]); look = np.array([0, 1.3, -L / 2]) - cam; look /= np.linalg.norm(look); right = np.cross(look, [0, 1, 0]); right /= np.linalg.norm(right); up = np.cross(right, look)
    d = np.stack([X - cam[0], np.full(len(X), -cam[1]), Z - cam[2]], -1); depth = d @ look; tx = (d @ right) / np.maximum(depth, .01); ty = (d @ up) / np.maximum(depth, .01); t = math.tan(math.radians(32)); see = free & (depth > 3.2) & (np.abs(tx) < t * 16 / 9 * .97) & (np.abs(ty) < t * .95)
    for b in B: # (furniture, a metre high, in front of it)
        for u in np.linspace(.05, .95, 10): hx, hz, hy = cam[0] + d[:, 0] * u, cam[2] + d[:, 2] * u, cam[1] * (1 - u); see &= ~((hy < .9) & (hx > b[0]) & (hx < b[2]) & (hz > b[1]) & (hz < b[3]))
    px = np.where(see, st * st * cam[1] / np.maximum(depth, .3) ** 3 / (4 * t * t * 16 / 9), 0) # share of the picture
    def lit(s):
        o = np.zeros(len(X), bool)
        for g in G:
            n = N[g['side']]; c = s[0] * n[0] + s[2] * n[1]
            if c < .05: continue
            p, U, V = (np.array(g[k], float) for k in 'puv'); nn = np.array([n[0], 0, n[1]]); k = ((p[0] - X) * nn[0] + (p[2] - Z) * nn[2]) / (s @ nn); q = np.stack([X + s[0] * k, s[1] * k, Z + s[2] * k], -1) - p; a, b2 = (q @ U) / (U @ U), (q @ V) / (V @ V); o |= (k > 0) & (a > 0) & (a < 1) & (b2 > 0) & (b2 < 1)
        for b in B: # (under and behind furniture it's dark)
            for y in (.2, .45, .7): k = y / s[1]; hx, hz = X + s[0] * k, Z + s[2] * k; o &= ~((hx > b[0]) & (hx < b[2]) & (hz > b[1]) & (hz < b[3]))
        return o
    now = lit(s0); best = None
    for el in (20, 23, 26, 30, 34, 39, 44, 50):
        for az in range(0, 360, 6):
            e, a = math.radians(el), math.radians(az); s = np.array([math.cos(e) * math.sin(a), math.sin(e), math.cos(e) * math.cos(a)]); o = lit(s); pic, m2 = float((px * o).sum()), float(o.sum() * st * st)
            off = min(az % 90, 90 - az % 90); v = min(pic, .042) * (.8 + .2 * min(1, off / 20)) - max(0, pic - .055) * .7 - max(0, m2 - .16 * W * L) * .001 - abs(el - 34) * .00012
            if best is None or v > best[0]: best = (v, el, az, pic, m2, s)
    v, el, az, pic, m2, s = best; p0 = float((px * now).sum()); print('%-14s now %.1f %% of the picture, %4.1f m2 -> %.1f %%, %4.1f m2 (height %d, from %d)' % (id, p0 * 100, now.sum() * st * st, pic * 100, m2, el, az)); keep = p0 > .02; print('               keeps the town\'s' if keep else '               far %.1f %%' % (0,)); R.update({} if keep else {id: [round(float(x), 4) for x in s]})
json.dump(R, open(out, 'w'), indent=1)
