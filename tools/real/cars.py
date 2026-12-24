"""The town's cars, modelled and packed: python3 cars.py show NAME OUT.jpg [clay|zebra|paint] VIEW ...; python3 cars.py pack OUT_DIR [NAME ...]
Each car is a function that adds its parts to a Car. Shapes of our own: the marque is Garza (a heron), none of them a real make."""
import numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cars_kit import *

class Q:
    """how fine: L the longest edge on a panel, tol how far a face may be off the surface, k the number of corners of round things"""
    def __init__(s, L=.075, tol=.002, turn=.36, k=1., small=True, bend=.045): s.L, s.tol, s.turn, s.k, s.small, s.bend = L, tol, turn, k, small, bend
    def n(s, n, least=3): return max(least, int(round(n * s.k)))
FINE = Q(); PHONE = Q(.11, .004, .55, .6, True, .10); DEBUG = os.environ.get("DEBUG")
class Car:
    def __init__(s, name, q=FINE): s.name, s.q, s.parts, s.info = name, q, [], {}
    def add(s, kind, m, piece="body", half=True):
        """half: made for the left side only and mirrored later"""
        if len(m.T): s.parts.append((kind, m, piece, half))
        return m
    def whole(s, of=False):
        """every part where it is; `of`: with the number of the part it comes from"""
        out = []
        for i, (kind, m, piece, half) in enumerate(s.parts):
            if piece == "wheel":
                for x, z, r in s.info["wheels"]: q = m.move([x, r, z]); out += [(kind, q, i), (kind, q.mirror(), i)]
                continue
            if piece == "steer": a = s.info["wheel"]; m = m.turn(rot([1, 0, 0], np.pi + a["tilt"])).move(a["at"])
            out.append((kind, m, i)); half and out.append((kind, m.mirror(), i))
        return out if of else [x[:2] for x in out]
    def tris(s): return sum(len(m.T) for _, m in s.whole())

# ---- parts every car has
def ring(cx, cy, rx, ry=None, n=36): a = np.linspace(0, 2 * np.pi, n, endpoint=False); return np.c_[cx + np.cos(a) * rx, cy + np.sin(a) * (ry or rx)]
def arch(w, y, r, k=1.): return np.r_[[(w + np.cos(a) * r, y + np.sin(a) * r * k) for a in np.linspace(-.5, np.pi + .5, 44)], [(w - r, -.6), (w + r, -.6)]]
def wheel(c, R, rim, w, style, at):
    """a wheel round x, its outer side towards +x; at: [(x, z)] of the left side"""
    q = c.q; n = q.n(40, 12); s = R - rim; h = w / 2; c.info["wheels"] = [(x, z, R) for x, z in at]; add = lambda k, m: c.add(k, m, "wheel"); b = h * 1.02
    wall = [(b * .86, rim + .004), (b * .985, rim + s * .16), (b * 1.0, rim + s * .28), (b * 1.0, rim + s * .60), (b * .985, rim + s * .66), (b * .93, rim + s * .86), (h * .80, R - .004), (h * .74, R)]
    tread = [(h * .74, R), (0, R + .001), (-h * .74, R)]; inn = [(-b * .93, rim + s * .86), (-b, rim + s * .5), (-b * .86, rim + .004)]
    if style == "white": add("tyre", lathe(wall[:3][::-1], n)); add("white", lathe(wall[2:4][::-1], n)); add("tyre", lathe(wall[3:][::-1], n))
    else: add("tyre", lathe(wall[::-1], n, ang=.7))
    add("tyre", lathe(tread[::-1], n)); add("tyre", lathe([(-h * .74, R), *inn][::-1], n, ang=.9))
    lip = [(b * .80, rim + .004), (b * .88, rim + .006), (b * .90, rim - .002), (b * .84, rim - .008), (b * .72, rim - .016)]
    if style in ("white", "steel", "cap"):
        add("chrome" if style == "white" else "steel", lathe(lip, n)); d = b * .30
        add("paint" if style == "white" else "alloy", lathe([(b * .72, rim - .016), (d, rim - .022), (d + .004, rim * .78), (d + .022, rim * .66), (d + .020, rim * .5), (d + .010, rim * .40)], n, ang=.9))
        if q.small: # the holes in the wheel's disc
            for a in np.arange(10) / 10 * 2 * np.pi: e = A([0, np.cos(a), np.sin(a)]); t = np.cross(e, [1, 0, 0]); o = ring(0, 0, .017, .0065, 8); add("dark", M(e * rim * .845 + A([d + .0034, 0, 0]) + o[:, :1] * t + o[:, 1:] * e, np.broadcast_to([1., 0, 0], (8, 3)), [(0, k + 1, k + 2) for k in range(6)]))
        r0 = rim * (.64 if style == "white" else .50); hgt = .034 if style == "white" else .026; add("chrome" if style == "white" else "alloy", lathe([(d + .018, r0), (d + .026, r0 * .985), (d + .020 + hgt * .55, r0 * .84), (d + .018 + hgt * .86, r0 * .55), (d + .018 + hgt * .95, r0 * .40), (d + .018 + hgt * 1.0, r0 * .385), (d + .021 + hgt * 1.0, r0 * .28), (d + .022 + hgt, .0005)], n, ang=.5))
    else: # cast wheels: spokes between hub and rim, the disc brake behind
        k = {"alloy5": 5, "alloy7": 7, "alloy6": 6}[style]; add("alloy", lathe(lip + [(b * .5, rim - .026), (-b * .7, rim - .03)], n)); f = b * .62; m = []
        for i in range(k):
            a = i / k * 2 * np.pi; e, t = A([0, np.cos(a), np.sin(a)]), A([0, -np.sin(a), np.cos(a)]); X = A([1., 0, 0]); st = [(.030, .030, f + .002), (.06, .023, f + .006), (rim * .62, .021, f - .001), (rim - .017, .034, f + .010)]
            m.append(sweep([e * r + X * z for r, _, z in st], [(-1, -.016), (1, -.016), (.86, -.004), (.55, 0), (-.55, 0), (-.86, -.004)], X, size=[(wd, 1) for _, wd, _ in st], caps=False, ang=.7))
        add("alloy", join(m)); add("alloy", lathe([(f - .02, .05), (f + .006, .046), (f + .010, .034), (f + .006, .031), (f + .012, .028), (f + .013, .0005)], q.n(24)))
        add("steel", lathe([(b * .02, rim * .80), (b * .04, rim * .79), (b * .04, .05), (b * .3, .048)], n))
        if q.small:
            for i in range(5): a = (i + .5) / 5 * 2 * np.pi; add("dark", lathe([(f + .002, .0075), (f + .0075, .006), (f + .0075, .0005)], 6, (0, np.cos(a) * .039, np.sin(a) * .039)))
    add("dark", lathe([(-b * .75, rim - .004), (-b * .1, rim * .93), (-b * .05, .05)], n)); add("steel", lathe([(-b * .1, rim * .74), (-b * .8, rim * .72), (-b * .95, rim * .5), (-b * .95, .001)], q.n(28))) 
def seat(c, s, w, back=.56, n=7, kind="seat", head=False, half=False, piece="body", base=.27, one=True, up=.03):
    """a seat for somebody who sits at s = (hip, lean): it gives way to them by some centimetres"""
    (x, y, z), lean = s["hip"], s["lean"]; q = c.q; P = (q.n(2) if n < 10 else 1) if q.small else 1; col = n * P; wv = lambda u, k: np.abs(np.sin(u * np.pi * n)) ** .5 * k
    def cu(p): u = p[:, 0] / w + .5; o = p.copy(); t = p[:, 2] / .27; o[:, 1] += np.where(p[:, 1] > 0, wv(np.clip((u - .5) * 1.12 + .5, 0, 1), .008) * (np.abs(u - .5) < .446) * (np.abs(t) < .85) + .014 * (1 - (2 * u - 1) ** 2) - .024 * np.exp(-(((u - .5) * 2.4) ** 2 + (t + .25) ** 2) * 1.6), 0) + up * ss(-.3, 1, t) - .03 * ss(.6, 1.05, t) * (p[:, 1] < 0); o[:, 0] *= 1 - .05 * ss(.3, 1, t); return o
    D, H = .54, .15; m = rbox((w, H, D), .045, (col, 1, q.n(5)), q.n(2, 1), cu, ang=.9).turn(rot([1, 0, 0], -.03)).move([x, y - .115 - H / 2 + .012, z + .125]); c.add(kind, m, piece, half); T = .115
    def bk(p): u = p[:, 0] / w + .5; t = p[:, 1] / back + .5; o = p.copy(); o[:, 2] += np.where(p[:, 2] > 0, wv(np.clip((u - .5) * 1.14 + .5, 0, 1), .008) * (np.abs(u - .5) < .44) * (t > .1) * (t < .88) - .020 * np.exp(-(((u - .5) * 2.1) ** 2 + ((t - .55) * 2) ** 2) * 1.4) + .014 * np.exp(-((t - .28) / .16) ** 2), 0) - .025 * t * t; o[:, 0] *= 1 - .13 * ss(.45, 1.05, t); o[:, 1] -= .035 * np.abs(2 * u - 1) ** 3 * ss(.7, 1, t); return o
    b = rbox((w, back, T), .042, (col, q.n(5), 1), q.n(2, 1), bk, ang=.9).move([0, back / 2, -T / 2]).turn(rot([1, 0, 0], -lean)).move([x, y - .075, z - .118]); c.add(kind, b, piece, half)
    if q.small: # piping round the edges
        L = lambda pts, f: [f(A(pts, float))]; e = w / 2 - .012; pth = smooth([(-e, 0, .02), (-e * .98, 0, .30), (-e * .85, 0, .505), (0, 0, .52), (e * .85, 0, .505), (e * .98, 0, .30), (e, 0, .02)], .035); pth[:, 1] = up * ss(-.3, 1, (pth[:, 2] - .27) / .27) - .004; c.add("seat2", tube(pth, .0045, 5).turn(rot([1, 0, 0], -.03)).move([x, y - .115 + .010, z + .125 - .27]), piece, half)
        pb = smooth([(-e, .06, 0), (-e * .97, back * .55, 0), (-e * .86, back * .90, 0), (-e * .6, back - .008, 0), (0, back + .001, 0), (e * .6, back - .008, 0), (e * .86, back * .90, 0), (e * .97, back * .55, 0), (e, .06, 0)], .035); pb[:, 2] = -.030 - .025 * (pb[:, 1] / back) ** 2; c.add("seat2", tube(pb, .0045, 5, up=(0, 0, 1)).turn(rot([1, 0, 0], -lean)).move([x, y - .075, z - .118]), piece, half)
    if head: h = rbox((.27, .17, .09), .04, (2, 1, 1), q.n(3, 1)).move([0, back + .115, -.075]).turn(rot([1, 0, 0], -lean)).move([x, y - .075, z - .118]); c.add(kind, h, piece, half); [c.add("chrome", tube([(k, back - .04, -.07), (k, back + .06, -.07)], .005, 5).turn(rot([1, 0, 0], -lean)).move([x, y - .075, z - .118]), piece, half) for k in (-.06, .06)]
    if one: c.add("dark", rbox((w - .08, max(.03, y - .115 - H - base), .40), .008, seg=1).move([x, (y - .115 - H + base) / 2 + .012, z + .10]), piece, half)
def steering(c, C, kind="old"):
    """the steering wheel in its own frame (z towards the driver), the column behind it"""
    q = c.q; w = C["wheel"]; r, th = w["r"], w["rim"]; n = q.n(48, 14); add = lambda k, m: c.add(k, m, "steer", False); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    add("wheelrim", sweep(np.c_[np.cos(a) * r, np.sin(a) * r, a * 0], circle(th, q.n(9, 5), ry=th * .92), (0, 0, 1), True, ang=1.3)); hub = -.045
    if kind == "old":
        for t in (np.pi * .06, np.pi * .94, np.pi * 1.5): d = A([np.cos(t), np.sin(t), 0]); add("chrome", sweep([d * .03 + [0, 0, hub + .012], d * r * .45 + [0, 0, hub + .016], d * r * .85 + [0, 0, -.012], d * (r - .004)], circle(.011, q.n(8, 4), ry=.0035), (0, 0, 1), ang=1.2))
        a = np.linspace(np.pi * .97, np.pi * 2.03, q.n(24)); add("chrome", tube(np.c_[np.cos(a) * r * .62, np.sin(a) * r * .62, a * 0 + hub + .022], .0042, 6, up=(0, 0, 1)))
        add("wheelrim", lathe([(hub - .035, .036), (hub, .040), (hub + .018, .036)], q.n(24), axis=(0, 0, 1))); add("chrome", lathe([(hub + .018, .036), (hub + .023, .033), (hub + .026, .026)], q.n(24), axis=(0, 0, 1))); add("sheet", M(*disc(.026, hub + .0265, "emblem", q.n(24))))
    else:
        for t in (np.pi * .04, np.pi * .96, np.pi * 1.36, np.pi * 1.64) if kind == "new4" else (0, np.pi, np.pi * 1.5): d = A([np.cos(t), np.sin(t), 0]); add("wheelrim", sweep([d * .05 + [0, 0, hub + .012], d * r * .55 + [0, 0, hub + .018], d * (r - .003)], circle(.018, q.n(8, 4), ry=.008), (0, 0, 1), ang=1.2, size=[(1.3, 1), (.95, 1), (.9, .9)]))
        add("wheelrim", rbox((.15, .115, .05), .022, (2, 2, 1), q.n(3, 1)).move([0, -.008, hub + .008])); add("sheet", M(*disc(.020, hub + .0345, "emblem", q.n(20))))
    R3 = rot([1, 0, 0], np.pi + w["tilt"]); ax = R3 @ [0, 0, 1.]; at = A(w["at"]); c.add("black", tube([at - ax * .055, at - ax * .14, at - ax * .20], .030, q.n(14, 6)), "body", False); c.add("black", tube([at - ax * .19, at - ax * .75], .022, q.n(10, 5)), "body", False)
    for sg, k in ((1, 0), (-1, 1)): e = R3 @ [0, 0, 1.] ; p = at - ax * .115; c.add("chrome" if kind == "old" else "black", tube([p + [sg * .025, 0, 0], p + [sg * .10, .012, 0], p + [sg * .15, .03, -.004]], .0045, 6), "body", False)
UV = {} # the places on the sheet of pictures (garage.ts draws it): x, y, w, h of 1024
def uvs(name): x, y, w, h = UV[name]; return ((x + 1) / 1024, 1 - (y + h - 1) / 1024, (x + w - 1) / 1024, 1 - (y + 1) / 1024)
def disc(r, z, name, n=24, at=(0, 0, 0)):
    """a round picture that looks along +z"""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); u = uvs(name); p = np.c_[np.cos(a), np.sin(a)]; p = np.r_[[[0, 0]], p]; i = np.arange(n) + 1; return np.c_[p * r, np.full(n + 1, z)] + A(at), np.broadcast_to([0, 0, 1.], (n + 1, 3)), np.c_[np.zeros(n, int), i, np.roll(i, -1)], np.c_[lerp(u[0], u[2], p[:, 0] / 2 + .5), lerp(u[1], u[3], p[:, 1] / 2 + .5)]
def board(name, w, h, at, right=(1, 0, 0), up=(0, 1, 0), n=(1, 1), bend=None):
    """a flat picture w x h round `at`"""
    u = uvs(name); a, b = np.meshgrid(np.linspace(0, 1, n[0] + 1), np.linspace(0, 1, n[1] + 1), indexing="ij"); r, t = unit(A(right, float)), unit(A(up, float)); P = A(at) + (a[..., None] - .5) * w * r + (b[..., None] - .5) * h * t; P = P if bend is None else bend(P); return grid(P, np.stack([lerp(u[0], u[2], a), lerp(u[1], u[3], b)], -1))
UV |= {"blank": (1000, 100, 8, 8), "emblem": (0, 0, 128, 128), "speedo": (128, 0, 192, 192), "gauge1": (320, 0, 128, 128), "gauge2": (448, 0, 128, 128), "radio": (576, 0, 256, 96), "plate": (0, 256, 512, 256), "script": (512, 256, 512, 160), "tyre": (0, 960, 1024, 64), "cluster": (576, 96, 448, 160), "script2": (512, 416, 512, 96)}
def gauge(c, name, x, y, z, r, tip=.0, half=False):
    q = c.q; T = rot([1, 0, 0], tip) @ rot([0, 1, 0], np.pi); at = A([x, y, z]); c.add("chrome", lathe([(-.004, r + .009), (.006, r + .008), (.010, r + .003), (.008, r - .001), (0, r - .001)], q.n(28), axis=(0, 0, 1)).turn(T).move(at), "body", half); c.add("sheet", M(*disc(r, .001, name, q.n(24))).turn(T).move(at), "body", half)
def headlamp(c, x, y, z, r, ringed=.02, kind="chrome", clear=.022):
    q = c.q; n = q.n(32, 12); Z = (0, 0, 1); p = (x, y, z)
    if ringed: c.add(kind, lathe([(-.035, r + ringed + .002), (-.004, r + ringed), (.008, r + ringed * .75), (.012, r + ringed * .35), (.008, r), (-.006, r - .003)], n, p, Z, ang=.7))
    c.add("mirror", lathe([(-.008 - .075 * (1 - (t / r) ** 2), max(t, .0005)) for t in np.linspace(r * .99, 0, q.n(7, 3))], n, p, Z, ang=1.)); c.add("bulb", lathe([(-.062, .012), (-.035, .012), (-.026, .008), (-.024, .0005)], q.n(12, 5), p, Z)); c.add("lens", lathe([(-.004 + clear * (1 - (t / r) ** 2), max(t, .0005)) for t in np.linspace(r * .995, 0, q.n(6, 3))], n, p, Z, ang=1.))
def lamp(c, kind, x, y, z, rx, ry, h=.018, dirz=1, bezel=.008, axis=None):
    """a round or oval lamp of coloured glass in a bright ring"""
    q = c.q; n = q.n(32, 10); T = np.eye(3) if dirz > 0 else rot([0, 1, 0], np.pi); T = T if axis is None else axis; k = ry / rx
    if bezel: c.add("chrome", lathe([(-.03, rx + bezel), (.004, rx + bezel * .9), (.008, rx + bezel * .45), (.004, rx), (-.004, rx - .001)], n, axis=(0, 0, 1), ang=.7).scale([1, k, 1]).turn(T).move([x, y, z]))
    c.add(kind, lathe([(h * (1 - (t / rx) ** 2.6), max(t, .0005)) for t in np.linspace(rx * .995, 0, q.n(7, 3))], n, axis=(0, 0, 1), ang=1.).scale([1, k, 1]).turn(T).move([x, y, z]))
def well(c, S, zw, y, r, x0, end=.16):
    """the dark tub over a wheel; its edge lies just behind the wing's skin"""
    q = c.q; a = np.linspace(-end, np.pi + end, q.n(20, 7)); zy = np.c_[zw + np.cos(a) * r, y + np.sin(a) * r]; x1 = S.side(zy)[:, 0] - .016; P = lambda x, k=1.: np.c_[np.broadcast_to(x, len(a)), y + np.sin(a) * r * k, zw + np.cos(a) * r * k]; c.add("under", grid(np.stack([P(x1), P((x1 + x0) / 2), P(x0)]))); c.add("under", grid(np.stack([P(x0), P(x0, .5), P(x0, .02)])))
def slab(size, at):
    """a plain box"""
    s = A(size, float) / 2; V, N, T = [], [], []
    for k in range(3):
        for g in (1, -1): i, j = (k + 1) % 3, (k + 2) % 3; n = np.zeros(3); n[k] = g; b = len(V); V += [A(at) + A([{k: g, i: u, j: v}[e] * s[e] for e in range(3)]) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; N += [n] * 4; T += [(b, b + 1, b + 2), (b, b + 2, b + 3)] if g > 0 else [(b, b + 2, b + 1), (b, b + 3, b + 2)]
    return M(V, N, T)
def number(c, at, right, up, w=.30, h=.15, frame="chrome"):
    r, u = unit(A(right, float)), unit(A(up, float)); n = np.cross(r, u); at = A(at, float); c.add(frame, plate(outline([(-w / 2 - .006, -h / 2 - .006), (w / 2 + .006, -h / 2 - .006), (w / 2 + .006, h / 2 + .006), (-w / 2 - .006, h / 2 + .006)], .012, 2), .005, at, r, u, .002, backside=True), half=False); c.add("plate", board("plate", w, h, at + n * .0062, r, u), half=False)
    if c.q.small: [c.add("steel", lathe([(0, .0055), (.0022, .005), (.0032, .0005)], 8, at + n * .0062 + r * s * w * .36 + u * h * .40, n), half=False) for s in (-1, 1)]
def rosary(c, x, y, z, l=.13):
    """beads and a cross on the mirror's stem"""
    a = np.linspace(0, 1, 15)[1:-1]; L = lambda s: np.c_[x + s * .012 * np.sin(a * np.pi), y - a * l, np.full(len(a), z)]
    if c.q.small: [c.add("wood", lathe([(-.0035, .0005), (0, .0036), (.0035, .0005)], 5, p, (0, 1, 0), ang=2)) for s in (1,) for p in L(s)]
    c.add("wood", tube([(x, y, z), (x + .012, y - l / 2, z), (x, y - l, z)], .0009, 4)); c.add("wood", rbox((.006, .045, .004), .001, seg=1, at=(x, y - l - .022, z)), half=False); c.add("wood", rbox((.026, .006, .004), .001, seg=1, at=(x, y - l - .014, z)), half=False)
def pedals(c, C, old=True):
    x, y, z = C["gas"]; q = c.q
    for px, w, h, dy, dz in ((x, .05, .12, 0, .022), (x + .105, .075, .062, .01, .002)) + (((x + .205, .068, .062, .01, .002),) if old else ()): c.add("rubber", rbox((w, h, .014), .005, seg=1).turn(rot([1, 0, 0], .75)).move([px, y + dy, z + dz]), half=False); c.add("dark", tube([(px, y + dy + .004, z + dz + .008), (px, y + .10, z + .09), (px, y + .26, z + .07)], .007, 6), half=False)
def crank(c, x, y, z, a=.7):
    """the window's handle on the door card (looks towards -x)"""
    q = c.q; X = (-1, 0, 0); d = A([0, np.sin(a), np.cos(a)]); p = A([x, y, z]); c.add("chrome", lathe([(0, .024), (.008, .022), (.014, .014), (.016, .0005)], q.n(18), p, X), "door"); c.add("chrome", sweep([p + [-.012, 0, 0], p + d * .05 + [-.018, 0, 0], p + d * .095 + [-.018, 0, 0]], circle(.0085, 8, ry=.004), (-1, 0, 0), ang=1.2), "door"); c.add("black", lathe([(.014, .009), (.032, .012), (.040, .009), (.042, .0005)], q.n(12), p + d * .09, X), "door")

# ---- the convertible: an open car of the early sixties
def convertible(q=FINE):
    c = Car("convertible", q); R, zf, zr = .335, 1.36, -1.36
    C = c.info = dict(driver=dict(hip=[.4, .56, -.28], lean=.36, floor=.27), passenger=dict(hip=[-.4, .56, -.28], lean=.36, floor=.27), back=[dict(hip=[.36, .58, -1.0], lean=.3, floor=.29), dict(hip=[-.36, .58, -1.0], lean=.3, floor=.29)], wheel=dict(at=[.4, .955, .14], r=.2, tilt=.52, rim=.013), gas=[.29, .4, .62], rest=[-.4, .38, .6], door=[.82, .93, -.2], mirror=[0, 1.315, .40])
    P = line((-2.2, .795), (-1.36, .872), (-.3, .895), (.6, .893), (1.36, .872), (2.2, .80)); ys = line((-2.2, .852), (-1.36, .826), (0, .803), (1.36, .785), (2.2, .762)); yb = line((-2.2, .93), (-1.7, .945), (-1.1, .943), (0, .934), (.75, .924), (1.4, .875), (2.2, .80)); hc = line((-2.2, .885), (-1.75, .945), (-1.3, .965), (0, .96), (.72, .972), (1.36, .915), (1.8, .862), (2.2, .795)); lo = line((2.2, .30), (1.75, .262), (.9, .205), (-.9, .205), (-1.75, .262), (-2.2, .32))
    low = line((0, 0), (.06, .0105), (.16, .0115), (.3, .004), (.42, .012), (.52, .040), (.62, .078)); nose = line((.2, -.12), (.32, -.055), (.42, -.018), (.55, 0), (.7, .010), (.85, .012)); tail = line((.2, .15), (.32, .07), (.45, .02), (.6, 0), (.8, -.012), (.95, -.02))
    def f(x, y, z):
        u = ys(z) - y; flare = sum(.007 * np.exp(-((np.hypot(z - w, y - R) - .37) / .05) ** 2) for w in (zf, zr)) * ss(.2, .3, y)
        side = x - (P(z) - low(hinge(u, .008)) - .62 * hinge(-u, .008) + flare)
        top = y - (yb(z) + (hc(z) - yb(z)) * (1 - (x / .74) ** 2) + .010 * np.exp(-((x - .765) / .045) ** 2) + .006 * np.exp(-(x / .05) ** 2) * ss(.7, 1.1, z))
        fr = z - (2.158 - .045 * (x / .8) ** 2 + nose(y)); bk = -z - (2.150 - .05 * (x / .8) ** 2 - tail(y))
        b = smax(smax(side, fr, .10), bk, .07); b = smax(b, top, .034); b = smax(b, lo(z) - y, .05)
        # the front wings end in the round tubs of the headlamps, the back ones in those of the tail lamps
        h = smax(np.hypot(x - .672, y - .662) - .118 - .02 * ss(2.1, 1.6, z), z - 2.176, .03); h = np.maximum(h, 1.5 - z); t = np.maximum(smax(np.hypot((x - .715) * 1.05, (y - .775) * .85) - .083, -2.182 - z, .02), z + 1.7); return smin(smin(b, h, .05), t, .04)
    S = Surf(f); c.S = S
    m = shell(S, (.42, -1.85), (.62, .62, 1.85), np.r_[np.linspace(0, .62, 8), .7, .78, .86, .94], np.r_[.12, .2, .28, .36, .43, .5, .57, .64, .71, .78, .84, .9, 1.0], np.r_[-2.3, -2.2, -2.1, -2.0, np.linspace(-1.9, 1.9, 38), 2.0, 2.1, 2.2, 2.3]); m = refine(m, S, q.L * 1.5, q.tol, q.turn, bend=q.bend)
    fwd, aft, high = lambda p: 1.9 - p[:, 2], lambda p: 1.9 + p[:, 2], lambda p: .7 - p[:, 1]
    for w, r in ((zf, .378), (zr, .372)): m = cut(m, inside(arch(w, R + .004, r, .985), "side"), S)
    pit = inside(outline([(-1, .645), (.60, .645), (.735, .53), (.748, .1), (.745, -.9), (.70, -1.28), (.5, -1.33), (-1, -1.35)], .07), "top"); m = cut(m, pit, S, high)
    m = cut(m, inside(ring(.672, .662, .0935), "front"), S, fwd); m = cut(m, inside(ring(.715, .775, .058, .073), "front"), S, aft)
    GR = outline([(-1, .515), (.40, .515, .02), (.515, .60, .035), (.485, .69, .04), (-1, .705)], .03); m = cut(m, inside(GR, "front"), S, fwd)
    H, m = part(m, inside(outline([(-1, .80), (.655, .775, .03), (.625, 1.4), (.575, 2.085, .05), (-1, 2.115)], .02), "top"), S, also=high)
    m = refine(m, S, lambda p: np.where(np.linalg.norm(p - [.56, .58, -2.13], axis=1) < .07, .022, 9.))
    boot = inside(outline([(-1, -1.575), (.60, -1.56, .06), (.575, -3, 0), (-1, -3)], .02), "top"); T, m = part(m, lambda p: smax(boot(p), .565 - p[:, 1], .05), S)
    front = [(.612, 2), (.625, .80), (.60, .45), (.55, .30, .06)]; D, m = part(m, inside(outline([*front, (-.50, .30, .06), (-.535, .45), (-.55, .80), (-.56, 2)], .3), "side"), S)
    wing, m = part(m, along([*[p[:2] for p in front[:3]], (.57, .33), (.555, .1)], "side"), S)
    lip = lambda p: (np.abs(pit(p)) < .012) & (p[:, 1] > .8)
    for n, p in dict(hood=H, boot=T, door=D, wing=wing, rest=m).items():
        o = rim(p, .0025, .014, 2, .010, also=lambda x: ~lip(x)); o = rim(o, .012, .05, 3, 0, also=lambda x: lip(x) & (x[:, 1] > .85), down=(0, -1, 0)) if n in ("door", "rest", "wing") else o; c.add("paint" if n == "rest" else n, o, "door" if n == "door" else "body")
    for w, r in ((zf, .396), (zr, .390)): well(c, S, w, R + .004, r, .40)
    if DEBUG: print("shell", sum(len(m.T) for k, m, *_ in c.parts if k == "paint"))
    # ---- wheels
    wheel(c, R, .192, .165, "white", [(.742, zf), (.742, zr)])
    # ---- the face: lamps, grille, bumper
    headlamp(c, .672, .662, 2.172, .088, .022); lamp(c, "amber", .672, .502, S.front([(.672, .502)])[0, 2] + .002, .026, .026, .014)
    g = [p for p in GR if p[0] > -.9]; e = even(np.r_[[(0, .515)], g, [(0, .705)]], .03); e[[0, -1], 0] = 0; c.add("chrome", strip(S, S.front(e), .013, .006))
    for y in np.linspace(.545, .678, 5): x1 = np.interp(y, [.515, .60, .69, .705], [.425, .502, .485, .47]); x = np.linspace(x1, 0, q.n(9, 3)); p = np.c_[x, np.full(len(x), y), S.front(np.c_[x * .9, np.full(len(x), .73)])[:, 2] - .022]; c.add("chrome", sweep(p, [(-.012, -.0045), (.004, -.0035), (.008, 0), (.004, .0035), (-.012, .0045)], (0, 1, 0), ang=.7))
    if q.small: [c.add("black", slab((.003, .185, .03), (x, .61, 2.095 - .05 * x * x)), half=x > 0) for x in np.linspace(0, .46, 11)]
    c.add("dark", grid(A([[(x, y, 2.06 - .04 * x * x) for x in (0, .3, .56)] for y in (.48, .74)]), flip=True)); c.add("dark", grid(A([[(.545, y, z) for z in (2.03, 2.13)] for y in (.48, .74)]), flip=True)); c.add("dark", grid(A([[(x, y, z) for x in (0, .3, .55)] for y, z in ((.505, 2.05), (.505, 2.13))]))); c.add("dark", grid(A([[(x, y, z) for x in (0, .3, .55)] for y, z in ((.715, 2.13), (.715, 2.05))])))
    C_ = [(-.004, -.052), (.018, -.050), (.031, -.030), (.035, 0), (.031, .030), (.018, .050), (-.004, .052), (-.002, .044), (.016, .026), (.019, 0), (.016, -.026), (-.002, -.044)]
    fb = smooth([(.880, .405, 1.80), (.886, .405, 1.93), (.868, .405, 2.06), (.80, .405, 2.15), (.62, .405, 2.195), (.3, .405, 2.222), (.05, .405, 2.227), (0, .405, 2.227)], .05 / q.k); fb[-1, 0] = 0; fb[-2, 2] = fb[-1, 2]; c.add("chrome", sweep(fb, C_, ang=.7))
    rb = smooth([(.880, .435, -1.80), (.884, .435, -1.95), (.862, .435, -2.08), (.79, .435, -2.165), (.62, .435, -2.205), (.3, .435, -2.23), (.05, .435, -2.236), (0, .435, -2.236)], .05 / q.k)[::-1]; rb[0, 0] = 0; rb[1, 2] = rb[0, 2]; c.add("chrome", sweep(rb, C_, ang=.7))
    for z, y, s in ((2.232, .41, 1), (-2.240, .44, -1)):
        def ov(p): o = p.copy(); t = p[:, 1] / .075; o[:, 2] += s * (.012 - .030 * t * t); o[:, 0] *= 1 - .22 * t * t; return o
        c.add("chrome", rbox((.046, .15, .042), .017, (1, q.n(4), 1), q.n(2, 1), ov, (.36, y, z), .9)); c.add("dark", rbox((.05, .04, .16), .004, seg=1, at=(.40, y - .005, z - s * .10)))
    number(c, (0, .345, 2.268), (1, 0, 0), (0, 1, .03)); number(c, (0, .675, S.front([(0, .675)], -1)[0, 2] - .012), (-1, 0, 0), (0, 1, .02)); c.add("chrome", rbox((.10, .024, .035), .009, seg=q.n(2, 1), at=(0, .772, S.front([(0, .772)], -1)[0, 2] - .010)), half=False)
    lamp(c, "tail", .715, .775, -2.180, .057, .072, .030, -1, .011); lamp(c, "clear", .60, .625, S.front([(.60, .625)], -1)[0, 2] - .001, .026, .026, .012, -1, .006)
    # ---- bright lines along it, handle, mirror, badges
    for a, b, pc in ((2.02, .632, "body"), (.612, -.538, "door"), (-.558, -2.06, "body")): z = np.linspace(a, b, max(3, int(abs(a - b) / .07 * q.k))); c.add("chrome", strip(S, S.side(np.c_[z, ys(z)]), .013, .0055, 5, taper=1.2), pc)
    z = np.linspace(.94, -.94, q.n(26, 6)); c.add("chrome", strip(S, S.side(np.c_[z, z * 0 + .262]), .016, .004, 5, taper=1.5))
    hx = S.side([(-.42, .738), (-.30, .738)]); n = S.normal(hx); c.add("chrome", sweep(np.r_[[hx[0] + n[0] * .001], [hx[0] + n[0] * .024 + [0, 0, .012]], [hx.mean(0) + n[0] * .029], [hx[1] + n[1] * .024 - [0, 0, .012]], [hx[1] + n[1] * .001]], circle(.0095, 8, ry=.0055), (0, 1, 0), ang=1.2), "door"); [c.add("chrome", lathe([(-.002, .015), (.004, .013), (.006, .0005)], q.n(14), p, k), "door") for p, k in zip(hx, n)]
    mp = A([.845, .925, .50]); hd = A([.905, 1.035, .47]); c.add("chrome", tube([mp, lerp(mp, hd, .5) + [-.004, 0, 0], hd + [0, -.03, .006]], .0065, 7), "door"); c.add("chrome", lathe([(-.008, .020), (.004, .017), (.008, .008)], q.n(14), mp, (.2, 1, 0)), "door"); T3 = rot([0, 1, 0], -.12); c.add("chrome", lathe([(0, .0005), (.006, .030), (.016, .048), (.028, .055), (.034, .054), (.0335, .051)], q.n(28), axis=(0, 0, -1), ang=.8).turn(T3).move(hd + [0, 0, .012]), "door"); c.add("mirror", M(*disc(.051, 0, "emblem", q.n(24))[:3]).turn(rot([0, 1, 0], np.pi)).move([0, 0, -.033]).turn(T3).move(hd + [0, 0, .012]), "door")
    c.add("chrome", tube(np.r_[[(-.79, .905, .98)], [(-.795, .93, .975)], [(-.81, 1.62, .80)]], .0024, 5), half=False); c.add("chrome", lathe([(-.006, .012), (.012, .010), (.022, .004)], 10, (-.79, .90, .98), (0, 1, 0)), half=False)
    # ---- the windscreen in its frame
    def ws(u, v): y0 = .952 - .012 * u * u; z = lerp(.712 - .135 * np.abs(u) ** 2.4, .452 - .10 * np.abs(u) ** 2.4, v); return np.stack([u * lerp(.752, .668, v), lerp(y0, 1.388, v), z + .022 * np.sin(np.pi * v)], -1)
    u, v = np.meshgrid(np.linspace(0, .985, q.n(12, 4)), np.linspace(.015, .985, q.n(7, 3)), indexing="ij"); G = grid(ws(u, v)); nrm = grid(ws(*np.meshgrid(np.linspace(-1, 1, 25), np.linspace(0, 1, 9), indexing="ij"))); c.add("glass", G if G.N[0, 2] > 0 else G.flip())
    t = np.r_[[(u, 0.) for u in np.linspace(0, 1, q.n(12, 4))], [(1., v) for v in np.linspace(0, 1, q.n(9, 3))[1:]], [(u, 1.) for u in np.linspace(1, 0, q.n(12, 4))[1:]]]; p = ws(t[:, 0], t[:, 1]); K = len(p) - q.n(12, 4) + 1; k = q.n(12, 4); e = 1e-3; fn = unit(np.cross(ws(t[:, 0] + e, t[:, 1]) - ws(t[:, 0] - e, t[:, 1]), ws(t[:, 0], t[:, 1] + e) - ws(t[:, 0], t[:, 1] - e)))
    fr = [(-.011, -.012), (.007, -.012), (.011, -.006), (.011, .008), (.006, .013), (-.007, .013), (-.011, .008)]; c.add("chrome", sweep(p[k - 1:], fr, fn[k - 1:], ang=.7)); c.add("rubber", sweep(p[:k], [(-.014, -.014), (.012, -.014), (.014, 0), (.010, .010), (-.010, .010), (-.014, 0)], fn[:k], ang=.7))
    po = ws(A([1.]), A([0.]))[0]; c.add("chrome", rbox((.034, .03, .06), .010, seg=q.n(2, 1), at=po + [.002, -.010, .0]))
    for s in (1, -1): # wipers, sun visors
        a = A([.10 + .24 * (s > 0) - .30 * (s < 0) * 1.0, 0, 0]); x0 = .16 if s > 0 else -.46; b = A([x0, .972, .735]); tip = ws(A([(x0 + .30) / .74]), A([.20]))[0] + [0, .006, .010]; mid = lerp(b, tip, .55) + [0, .022, .012]; c.add("chrome", lathe([(-.02, .011), (.010, .009), (.014, .0005)], 10, b, (0, .85, .5)), half=False); c.add("chrome", tube([b + [0, .006, .006], mid, tip], .0032, 5), half=False); q0, q1 = [ws(A([(x0 + w) / .74]), A([h]))[0] + [0, .005, .009] for w, h in ((.08, .06), (.44, .27))]; c.add("rubber", sweep([q0, (q0 + q1) / 2 + [0, 0, .004], q1], [(-.004, -.006), (.004, -.006), (.002, .006), (-.002, .006)], (0, .5, .85)), half=False)
    vz = ws(A([.5]), A([.96]))[0]; c.add("seat", rbox((.42, .115, .016), .007, (3, 1, 1), q.n(2, 1)).turn(rot([1, 0, 0], .95)).move([.33, 1.352, .385])); c.add("chrome", tube([(.12, 1.376, .420), (.54, 1.374, .400)], .0045, 6))
    mx, my, mz = C["mirror"]; c.add("chrome", tube([(0, 1.386, .448), (0, my + .02, mz + .015)], .0055, 6), half=False); c.add("chrome", rbox((.21, .056, .018), .008, (2, 1, 1), q.n(3, 1), at=(0, my, mz + .004)), half=False); c.add("mirror", grid(A([[(x, y, mz - .0055) for y in (my - .023, my + .023)] for x in (-.097, .097)]), flip=True), half=False); rosary(c, 0, my - .024, mz + .004)
    # ---- inside
    F = .268; rows = [(-1.22, .30), (-.70, .29), (-.66, F), (.44, F), (.50, F + .004), (.64, .395), (.78, .60), (.80, .93)]; xs = [0, .055, .10, .125, .16, .45, .738, .741]; tun = lambda x, z: .05 * (x > .74) + .115 * ss(.135, .085, x) * ss(-1.2, -1.0, z) * (1 + .5 * ss(.2, .5, z)) * ss(.8, .66, z); c.add("carpet", grid(A([[(x, y + tun(x, z), z) for x in xs] for z, y in rows])))
    X = .742
    def card(z0, z1, pc, nz):
        zz = np.linspace(z0, z1, q.n(nz, 3)); yy = [.285, .33, .52, .535, .55, .72, .735, .75, .90, .915]; dx = [0, -.004, -.006, 0, -.008, -.010, -.003, -.012, -.012, .006]; c.add("seat", grid(A([[(X + d, y, z) for z in zz] for y, d in zip(yy, dx)]), flip=True), pc)
        for y in (.535, .735): c.add("chrome", sweep([(X - .006, y, z0 + .004), (X - .006, y, z1 - .004)], [(-.004, 0), (0, -.005), (.004, 0), (0, .005)], (1, 0, 0), ang=1.2), pc)
    card(-.549, .575, "door", 7); card(-1.27, -.551, "body", 5); c.add("carpet", grid(A([[(X - .001, y, z) for z in (.55, .68, .82)] for y in (.24, .60, .93)]), flip=True))
    if q.small: [c.add("seat2", board("blank", .004, .165, (X - .0095, .632, z), (0, 0, 1), (0, 1, 0)), pc) for z0, z1, pc in ((-.49, .55, "door"), (-1.24, -.58, "body")) for z in np.arange(z0, z1, .075)]
    def arm(p): o = p.copy(); o[:, 1] += .012 * np.sin((p[:, 2] / .3 + .5) * np.pi); return o
    c.add("seat", rbox((.055, .05, .30), .020, (1, 1, 3), q.n(2, 1), arm, (X - .032, .655, -.12), .9), "door"); crank(c, X - .013, .62, .30); hp = A([X - .012, .79, .14]); c.add("chrome", lathe([(0, .020), (.006, .018), (.010, .006)], q.n(16), hp, (-1, 0, 0)), "door"); c.add("chrome", sweep([hp + [-.008, 0, 0], hp + [-.022, .004, -.03], hp + [-.024, .006, -.085]], circle(.008, 8, ry=.0045), (-1, 0, 0), ang=1.2), "door")
    seat(c, C["driver"], .54); seat(c, C["passenger"], .54); seat(c, dict(hip=[0, .58, -1.0], lean=.3), 1.38, .50, 16, base=.29)
    # the dashboard: painted metal under a stuffed brow
    xs = np.r_[np.linspace(0, .70, q.n(8, 3)), .742]; D0 = lambda sec: grid(A([[(x, y - .02 * (x / .74) ** 2, z - .05 * (x / .74) ** 2) for x in xs] for z, y in sec]), flip=True); c.add("black", D0([(.72, .952), (.66, .958), (.56, .955), (.485, .943), (.462, .930), (.455, .915), (.460, .900), (.475, .893)])); c.add("dash", D0([(.475, .893), (.482, .885), (.486, .86), (.494, .80), (.505, .765), (.52, .750), (.56, .745), (.72, .745)])); c.add("chrome", tube([(x, .884 - .02 * (x / .74) ** 2, .480 - .05 * (x / .74) ** 2) for x in xs], .004, 6))
    pod = rbox((.36, .125, .06), .028, (3, 1, 1), q.n(3, 1), at=(.40, .832, .478), ang=.9); c.add("dash", pod, half=False); tip = -.08
    gauge(c, "speedo", .40, .834, .447, .050, tip); gauge(c, "gauge1", .505, .832, .447, .034, tip); gauge(c, "gauge2", .295, .832, .447, .034, tip)
    c.add("chrome", rbox((.19, .062, .012), .005, seg=q.n(2, 1), at=(0, .825, .487)), half=False); c.add("sheet", board("radio", .175, .05, (0, .825, .4805), (-1, 0, 0)), half=False); [c.add("chrome", lathe([(0, .010), (.012, .009), (.014, .0005)], q.n(12), (x, .825, .481), (0, 0, -1)), half=False) for x in (-.078, .078, .165, -.165)]
    c.add("dash", rbox((.32, .092, .010), .004, seg=1, at=(-.42, .825, .478)).turn(rot([0, 1, 0], -.05), (-.42, .82, .478)), half=False); c.add("chrome", lathe([(0, .012), (.010, .010), (.013, .0005)], q.n(12), (-.42, .855, .472), (0, 0, -1)), half=False)
    steering(c, C); pedals(c, C); c.add("chrome", tube(smooth([(0, .38, .30), (0, .50, .27), (0, .635, .20)], .05), .006, 7), half=False); c.add("black", lathe([(-.018, .0005), (-.012, .015), (.004, .021), (.016, .016), (.022, .0005)], q.n(16), (0, .648, .193), (0, 1, -.2), ang=1.), half=False); c.add("black", lathe([(0, .055), (.015, .040), (.05, .018), (.07, .012)], q.n(18), (0, .378, .30), (0, 1, -.1), ang=1.), half=False)
    # the folded top under its cover
    pt = smooth([(.755, .945, -1.02), (.750, .95, -1.22), (.70, .962, -1.37), (.52, .968, -1.435), (.2, .972, -1.45), (0, .972, -1.45)], .05 / q.k); pt[-1, 0] = 0; pt[-2, 2] = pt[-1, 2]; s = np.linspace(0, 1, len(pt)); w = np.c_[lerp(.25, 1, ss(0, .3, s)), lerp(.18, 1, ss(0, .32, s))]; a = np.linspace(0, np.pi, q.n(13, 6)); sec = np.c_[np.cos(a) * .115 * (1 + .06 * np.sin(a * 5)), -.012 + np.sin(a) ** .75 * (.088 + .008 * np.sin(a * 7))]; c.add("top", sweep(pt, sec, (0, 1, 0), ring=False, size=w, ang=1.2))
    under(c, zf, zr, .40, .70, R, exhaust=-.42)
    c.info["stands"] = dict(front=zf, back=zr, side=.742, r=R); c.info["size"] = [2.17, .90, 1.40]; return c
def under(c, zf, zr, x0, x1, R, y=.205, ends=(2.10, -2.11), exhaust=-.4, up=.115):
    """what one sees under a car: floor, beams, axles, engine sump, exhaust"""
    q = c.q; yy = lambda z: y + up * max(0, (abs(z) - 1.0) / 1.1) ** 1.3; z = np.r_[ends[1], zr - .42, zr + .42, zf - .42, zf + .42, ends[0]]; sheet = lambda xs, zs: c.add("under", grid(A([[(x, yy(b), b) for x in xs] for b in zs]), flip=True))
    sheet((0, x0), z); sheet((x0, x1), np.linspace(zr + .40, zf - .40, 3)); sheet((x0, x1 - .03), (zf + .40, ends[0] - .06)); sheet((x0, x1 - .03), (ends[1] + .06, zr - .40))
    c.add("steel", tube([(0, R - .02, zr), (.62, R - .02, zr)], .035, q.n(10, 5))); c.add("steel", tube([(0, R - .10, zf), (.62, R - .06, zf)], .025, q.n(10, 5))); c.add("steel", lathe([(-.10, .02), (-.07, .10), (.07, .10), (.10, .02)], q.n(16), (0, R - .02, zr), (0, 0, 1)), half=False); c.add("steel", rbox((.34, .16, .55), .03, seg=1, at=(0, y + .02, zf - .05)), half=False)
    e = exhaust; p = smooth([(.12 * np.sign(e), y - .015, zf - .3), (e * .6, y - .025, .5), (e * .6, y - .025, zr + .5), (e, y - .01, zr + .35), (e, y - .0, zr - .45), (e, y + .035, ends[1] - .03), (e, y + .03, ends[1] - .12)], .12); c.add("steel", tube(p, .021, q.n(8, 5), caps=False), half=False); c.add("dark", lathe([(.0, .019), (-.03, .019), (-.03, .0005)], q.n(8, 5), p[-1], (0, 0, -1)), half=False); c.add("steel", sweep([(e * .6, y - .035, -.15), (e * .6, y - .035, .35)], circle(.085, q.n(12, 6), ry=.045), ang=.9), half=False)
CARS = dict(convertible=convertible)
LOOK = {**{k: ((.62, .16, .22), .35, 0, 1) for k in ("paint", "hood", "boot", "door", "wing")}, "dash": ((.62, .16, .22), .35, 0, 1), "chrome": ((.75, .76, .78), .08, 1), "mirror": ((.8, .8, .8), .02, 1), "alloy": ((.6, .6, .62), .3, .8), "steel": ((.12, .12, .12), .6, .5), "tyre": ((.02, .02, .02), .8), "rubber": ((.02, .02, .02), .6), "black": ((.02, .02, .02), .4), "wheelrim": ((.6, .55, .45), .3), "dark": ((.01, .01, .011), .7), "under": ((.03, .028, .025), .9), "white": ((.75, .72, .66), .6), "seat": ((.72, .62, .46), .45), "seat2": ((.62, .16, .22), .45), "carpet": ((.12, .08, .06), 1.), "top": ((.55, .47, .36), .9), "tail": ((.45, .008, .008), .12), "amber": ((.8, .28, .02), .12), "clear": ((.8, .8, .8), .1), "bulb": ((.9, .9, .85), .2), "wood": ((.12, .05, .02), .4), "sheet": ((.5, .5, .45), .4), "plate": ((.8, .8, .76), .4), "glass": ((.7, .8, .78), .02, 0, 0, .15), "lens": ((.9, .92, .95), .05, 0, 0, .25)}
KINDS = "paint hood boot door wing paint2 dash chrome mirror alloy steel tyre white rubber black wheelrim dark under seat seat2 cloth carpet top wood sheet plate tail amber clear bulb lining load1 load2 load3 glass lens".split()
SEE = ("glass", "lens")
PANELS = ("paint", "hood", "boot", "door", "wing", "paint2")
PLAIN = ("sheet", "plate", "carpet", "under", "dark", "dash", "mirror", "glass", "lens", "lining", "wheelrim", "tyre", "white") # (few faces already)
def pack(name, out):
    """near (panels as made, everything small with fewer faces), then ever rougher ones; the phone begins with fewer"""
    from cars_pack import Box, bake, put, rough
    n3 = lambda x: sum(len(m.T) for _, m, _ in x)
    for sfx, q, near, mid in (("", FINE, 64000, 12000), ("-s", PHONE, 24000, 7000)):
        box, lods = Box(), []; c = CARS[name](q); light = bake([(k, m) for k, m, _ in c.whole(True)], samples=128); own = {}; [own.setdefault(i, []).append(a) for (_, _, i), a in zip(c.whole(True), light)]; parts = {}
        for i, (k, m, p, h) in enumerate(c.parts): parts.setdefault((p, h), []).append((k, m, np.mean(own[i], 0)))
        times = lambda p, h: 4 if p == "wheel" else 2 if h else 1; whole = sum(n3(x) * times(*k) for k, x in parts.items()); fixed = sum(n3([e for e in x if e[0] in (PLAIN if sfx else PLAIN + PANELS)]) * times(*k) for k, x in parts.items()); f = min(1, (near - fixed) / (whole - fixed))
        def level(got):
            """{(piece, half): sheets} into the file"""
            o = []; tr = 0
            for (p, h), x in got.items():
                for g in (0, 1):
                    y = [e for e in x if (e[0] in SEE) == bool(g)]
                    if y: key = f"{len(lods)}{p}{'h' if h else 'w'}{'g' if g else ''}"; tr += put(box, key, y, KINDS, *((9, .0006) if sfx else (10, .0004))) * times(p, h); o.append([key, p, int(h), g])
            lods.append(o); print(name + sfx, len(lods) - 1, tr, "triangles")
        def fewer(p, h, x, f): keep = PLAIN if sfx else PLAIN + PANELS; a = [e for e in x if e[0] in keep]; b = [e for e in x if e[0] not in keep]; return a + (rough(b, n3(b) * f, h and p != "wheel") if b else [])
        level({k: fewer(*k, x, f) for k, x in parts.items()})
        # further off: body in one piece without what one can't see any more; then the wheels in it too
        body = [(k, r, a) for (p, h), x in parts.items() if p != "wheel" for k, m, a in x if k not in ("wood", "bulb", "seat2") for r in ((m, m.mirror()) if h else (m,))]; body = [(k, m.turn(rot([1, 0, 0], np.pi + c.info["wheel"]["tilt"])).move(c.info["wheel"]["at"]) if any(m is q[1] for q in parts.get(("steer", False), ())) else m, a) for k, m, a in body]; wh = [x for (p, h), v in parts.items() if p == "wheel" for x in v]
        level({("body", False): rough(body, mid * .8), ("wheel", True): rough(wh, mid * .05)}); wh = [(k, r, a) for x0, z, R in c.info["wheels"] for k, m, a in wh for r in (m.move([x0, R, z]), m.move([x0, R, z]).mirror())]; body = [e for e in body if e[0] not in ("carpet", "mirror", "sheet", "plate")]
        for n in (2800, 700): level({("body", False): rough(body, n * .8) + rough(wh, n * .2)})
        info = json.dumps(dict(name=name, step=.0006 if sfx else .0004, bits=9 if sfx else 10, info=c.info, kinds=KINDS, lods=lods, at=box.at), default=lambda v: v.tolist() if hasattr(v, "tolist") else float(v)).encode(); info += b" " * (-(len(info) + 4) % 4); os.makedirs(out, exist_ok=True); b = gzip.compress(len(info).to_bytes(4, "little") + info + b"".join(box.b), 9); open(f"{out}/{name}{sfx}.bin", "wb").write(b); print(name + sfx, len(b) // 1024, "KB")
        if DEBUG: z = {}; [z.__setitem__(k[-1], z.get(k[-1], 0) + len(gzip.compress(box.b[i], 9))) for i, k in enumerate(box.at)]; print(z)
if __name__ == "__main__":
    if sys.argv[1] == "show":
        from cars_show import show; q = dict(fine=FINE, phone=PHONE)[os.environ.get("LOD", "fine")]; c = CARS[sys.argv[2]](q); k = {}; [k.__setitem__(a, k.get(a, 0) + len(m.T)) for a, m in c.whole()]; print(c.tris(), "triangles", sorted(k.items(), key=lambda x: -x[1])); show([(a, m.V, m.N, m.T) for a, m in c.whole()], sys.argv[3], sys.argv[4], sys.argv[5:], colours=LOOK)
    elif sys.argv[1] == "pack":
        import json, gzip; import bpy
        for n in sys.argv[3:] or CARS: pack(n, sys.argv[2])
