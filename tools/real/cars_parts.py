"""The parts every car has (cars.py): wheels, seats, steering wheel, lamps, plates, dashboards, floor, wheel tubs ..."""
import numpy as np, os
from cars_kit import *

class Q:
    """how fine: L the longest edge on a panel, tol how far a face may be off the surface, k the number of corners of round things"""
    def __init__(s, L=.075, tol=.002, turn=.36, k=1., small=True, bend=.045): s.L, s.tol, s.turn, s.k, s.small, s.bend = L, tol, turn, k, small, bend
    def n(s, n, least=3): return max(least, int(round(n * s.k)))
FINE = Q(); PHONE = Q(.12, .0045, .6, .5, True, .13); DEBUG = os.environ.get("DEBUG")
UNSEEN = ("carpet", "mirror", "sheet", "plate", "lining", "rubber", "wheelrim", "dash", "strap", "brass", "fruit1", "fruit2", "wood", "rubberfloor", "seat2", "bulb", "rail", "lens", "bedfloor") # (from forty metres on)
class Car:
    def __init__(s, name, q=FINE): s.name, s.q, s.parts, s.info = name, q, [], {}
    def add(s, kind, m, piece="body", half=True):
        """half: made for the left side only and mirrored later"""
        if FAR[0]: # (from far off: no small things, no inside but a dark one)
            big = len(m.V) and np.linalg.norm(m.V.max(0) - m.V.min(0)); m = m if (big > (.16 if FAR[0] < 3 else .4) or kind in ("tail", "amber", "clear", "chrome") and len(m.T) < 30) and kind not in UNSEEN else join([]); kind = "black" if kind in ("cloth", "seat", "busseat", "plastic") else kind
        if len(m.T) and half and piece not in ("wheel", "steer"): i = (np.abs(m.V[:, 0]) < 1e-5) & (np.abs(m.N[:, 0]) < .6); m.N[i, 0] = 0; m.N[i] = unit(m.N[i]) # (both halves look the same way where they meet)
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
    if FAR[0]: n = 12 if FAR[0] < 3 else 8; add("tyre", lathe([(b, rim), (b, R - .03), (h * .8, R), (-h * .8, R), (-b, rim)][::-1], n, ang=.9)); add("white" if style == "white" else "alloy", lathe([(b, rim), (b * .7, rim * .7), (b * .5, .001)], n, ang=.9)); return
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
    (x, y, z), lean = s["hip"], s["lean"]; q = c.q
    if FAR[0]: FAR[0] < 3 and c.add("black", slab((w, back, .13), (0, back / 2, -.065)).turn(rot([1, 0, 0], -lean)).move([x, y - .075, z - .118]), piece, half); return
    q = c.q; P = (q.n(2) if n < 10 else 1) if q.small else 1; col = n * P; wv = lambda u, k: np.abs(np.sin(u * np.pi * n)) ** .5 * k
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
    if FAR[0]: return
    q = c.q; w = C["wheel"]; r, th = w["r"], w["rim"]; n = q.n(48, 14); rk = "wheelrim" if kind == "old" else "plastic"; add = lambda k, m: c.add(k, m, "steer", False); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    add(rk, sweep(np.c_[np.cos(a) * r, np.sin(a) * r, a * 0], circle(th, q.n(9, 5), ry=th * .92), (0, 0, 1), True, ang=1.3)); hub = -.045
    if kind == "old":
        for t in (np.pi * .06, np.pi * .94, np.pi * 1.5): d = A([np.cos(t), np.sin(t), 0]); add("chrome", sweep([d * .03 + [0, 0, hub + .012], d * r * .45 + [0, 0, hub + .016], d * r * .85 + [0, 0, -.012], d * (r - .004)], circle(.011, q.n(8, 4), ry=.0035), (0, 0, 1), ang=1.2))
        a = np.linspace(np.pi * .97, np.pi * 2.03, q.n(24)); add("chrome", tube(np.c_[np.cos(a) * r * .62, np.sin(a) * r * .62, a * 0 + hub + .022], .0042, 6, up=(0, 0, 1)))
        add("wheelrim", lathe([(hub - .035, .036), (hub, .040), (hub + .018, .036)], q.n(24), axis=(0, 0, 1))); add("chrome", lathe([(hub + .018, .036), (hub + .023, .033), (hub + .026, .026)], q.n(24), axis=(0, 0, 1))); add("sheet", M(*disc(.026, hub + .0265, "emblem", q.n(24))))
    else:
        for t in (np.pi * .04, np.pi * .96, np.pi * 1.36, np.pi * 1.64) if kind == "new4" else (0, np.pi, np.pi * 1.5): d = A([np.cos(t), np.sin(t), 0]); add(rk, sweep([d * .05 + [0, 0, hub + .012], d * r * .55 + [0, 0, hub + .018], d * (r - .003)], circle(.018, q.n(8, 4), ry=.008), (0, 0, 1), ang=1.2, size=[(1.3, 1), (.95, 1), (.9, .9)]))
        add(rk, rbox((.15, .115, .05), .022, (2, 2, 1), q.n(3, 1)).move([0, -.008, hub + .008])); add("sheet", M(*disc(.020, hub + .0345, "emblem", q.n(20))))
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
UV |= {n: (832 + 84 * (i % 2), 24 * (i // 2), 84, 24) for i, n in enumerate(("bahia", "brisa", "manglar", "costena", "bodega", "marque"))}
UV |= {"ambulance": (0, 448, 512, 64), "bomberos": (0, 960, 512, 64), "limpia": (512, 960, 512, 64), "busside": (512, 416, 512, 96), "boxside": (0, 256, 512, 192), "routeside": (512, 864, 512, 96), "police": (0, 864, 512, 96), "taxi": (0, 512, 1024, 192), "sign": (0, 704, 512, 160), "route": (512, 704, 512, 160), "blank": (1000, 100, 8, 8), "emblem": (0, 0, 128, 128), "speedo": (128, 0, 192, 192), "gauge1": (320, 0, 128, 128), "gauge2": (448, 0, 128, 128), "radio": (576, 0, 256, 96), "plate": (0, 256, 512, 256), "script": (512, 256, 512, 160), "tyre": (0, 960, 1024, 64), "cluster": (576, 96, 448, 160), "script2": (512, 416, 512, 96)}
def gauge(c, name, x, y, z, r, tip=.0, half=False):
    q = c.q; T = rot([1, 0, 0], tip) @ rot([0, 1, 0], np.pi); at = A([x, y, z]); c.add("chrome", lathe([(-.004, r + .009), (.006, r + .008), (.010, r + .003), (.008, r - .001), (0, r - .001)], q.n(28), axis=(0, 0, 1)).turn(T).move(at), "body", half); c.add("sheet", M(*disc(r, .001, name, q.n(24))).turn(T).move(at), "body", half)
def headlamp(c, x, y, z, r, ringed=.02, kind="chrome", clear=.022):
    if FAR[0]: c.add(kind, lathe([(.022, .001), (.006, r + ringed), (-.03, r + ringed)][::-1], 8, (x, y, z), (0, 0, 1), ang=.4)); return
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
    q = c.q; a = np.linspace(-end, np.pi + end, q.n(20, 7)); zy = np.c_[zw + np.cos(a) * r, y + np.sin(a) * r]; low = c.d.lo if hasattr(c, "d") else (lambda z: .27); x1 = S.side(np.c_[zy[:, 0], np.maximum(zy[:, 1], low(zy[:, 0]) + .06)])[:, 0] - .016; P = lambda x, k=1.: np.c_[np.broadcast_to(x, len(a)), y + np.sin(a) * r * k, zw + np.cos(a) * r * k]; c.add("under", grid(np.stack([P(x1), P((x1 + x0) / 2), P(x0)]))); c.add("under", grid(np.stack([P(x0), P(x0, .5), P(x0, .02)])))
def number(c, at, right, up, w=.30, h=.15, frame="chrome"):
    r, u = unit(A(right, float)), unit(A(up, float)); n = np.cross(r, u); at = A(at, float); c.add(frame, plate(outline([(-w / 2 - .006, -h / 2 - .006), (w / 2 + .006, -h / 2 - .006), (w / 2 + .006, h / 2 + .006), (-w / 2 - .006, h / 2 + .006)], .012, 2), .005, at, r, u, .002, backside=True), half=False); c.add("plate", board("plate", w, h, at + n * .0062, r, u), half=False)
    if c.q.small: [c.add("steel", lathe([(0, .0055), (.0022, .005), (.0032, .0005)], 8, at + n * .0062 + r * s * w * .36 + u * h * .40, n), half=False) for s in (-1, 1)]
def rosary(c, x, y, z, l=.13):
    """beads and a cross on the mirror's stem"""
    if FAR[0]: return
    a = np.linspace(0, 1, 15)[1:-1]; L = lambda s: np.c_[x + s * .012 * np.sin(a * np.pi), y - a * l, np.full(len(a), z)]
    if c.q.small: [c.add("wood", lathe([(-.0035, .0005), (0, .0036), (.0035, .0005)], 5, p, (0, 1, 0), ang=2)) for s in (1,) for p in L(s)]
    c.add("wood", tube([(x, y, z), (x + .012, y - l / 2, z), (x, y - l, z)], .0009, 4)); c.add("wood", rbox((.006, .045, .004), .001, seg=1, at=(x, y - l - .022, z)), half=False); c.add("wood", rbox((.026, .006, .004), .001, seg=1, at=(x, y - l - .014, z)), half=False)
def pedals(c, C, old=True):
    if FAR[0]: return
    x, y, z = C["gas"]; q = c.q
    for px, w, h, dy, dz in ((x, .05, .12, 0, .022), (x + .105, .075, .062, .01, .002)) + (((x + .205, .068, .062, .01, .002),) if old else ()): c.add("rubber", rbox((w, h, .014), .005, seg=1).turn(rot([1, 0, 0], .75)).move([px, y + dy, z + dz]), half=False); c.add("dark", tube([(px, y + dy + .004, z + dz + .008), (px, y + .10, z + .09), (px, y + .26, z + .07)], .007, 6), half=False)
def crank(c, x, y, z, a=.7):
    """the window's handle on the door card (looks towards -x)"""
    if FAR[0]: return
    q = c.q; X = (-1, 0, 0); d = A([0, np.sin(a), np.cos(a)]); p = A([x, y, z]); c.add("chrome", lathe([(0, .024), (.008, .022), (.014, .014), (.016, .0005)], q.n(18), p, X), "door"); c.add("chrome", sweep([p + [-.012, 0, 0], p + d * .05 + [-.018, 0, 0], p + d * .095 + [-.018, 0, 0]], circle(.0085, 8, ry=.004), (-1, 0, 0), ang=1.2), "door"); c.add("black", lathe([(.014, .009), (.032, .012), (.040, .009), (.042, .0005)], q.n(12), p + d * .09, X), "door")

def under(c, zf, zr, x0, x1, R, y=.205, ends=(2.10, -2.11), exhaust=-.4, up=.115):
    """what one sees under a car: floor, beams, axles, engine sump, exhaust"""
    if FAR[0]: c.add("under", grid(A([[(x, y, z) for x in (0, x1 - .04)] for z in (ends[1] + .1, zr - .45)]), flip=True)); c.add("under", grid(A([[(x, y, z) for x in (0, x1 - .04)] for z in (zr + .45, zf - .45)]), flip=True)); c.add("under", grid(A([[(x, y, z) for x in (0, x1 - .04)] for z in (zf + .45, ends[0] - .1)]), flip=True)); c.add("under", grid(A([[(x, y + .02, z) for x in (0, x0)] for z in (ends[1] + .1, ends[0] - .1)]), flip=True)); return
    q = c.q; yy = lambda z: y + up * max(0, (abs(z) - 1.0) / 1.1) ** 1.3; z = np.r_[ends[1], zr - .42, zr + .42, zf - .42, zf + .42, ends[0]]; sheet = lambda xs, zs: c.add("under", grid(A([[(x, yy(b), b) for x in xs] for b in zs]), flip=True))
    sheet((0, x0), z); sheet((x0, x1), np.linspace(zr + .40, zf - .40, 3)); sheet((x0, x1 - .03), (zf + .40, ends[0] - .06)); sheet((x0, x1 - .03), (ends[1] + .06, zr - .40))
    c.add("steel", tube([(0, R - .02, zr), (.62, R - .02, zr)], .035, q.n(10, 5))); c.add("steel", tube([(0, R - .10, zf), (.62, R - .06, zf)], .025, q.n(10, 5))); c.add("steel", lathe([(-.10, .02), (-.07, .10), (.07, .10), (.10, .02)], q.n(16), (0, R - .02, zr), (0, 0, 1)), half=False); c.add("steel", rbox((.34, .16, .55), .03, seg=1, at=(0, y + .02, zf - .05)), half=False)
    e = exhaust; p = smooth([(.12 * np.sign(e), y - .015, zf - .3), (e * .6, y - .025, .5), (e * .6, y - .025, zr + .5), (e, y - .01, zr + .35), (e, y - .0, zr - .45), (e, y + .035, ends[1] - .03), (e, y + .03, ends[1] - .07)], .12); c.add("steel", tube(p, .021, q.n(8, 5), caps=False), half=False); c.add("dark", lathe([(.0, .019), (-.03, .019), (-.03, .0005)], q.n(8, 5), p[-1], (0, 0, -1)), half=False); c.add("steel", sweep([(e * .6, y - .035, -.15), (e * .6, y - .035, .35)], circle(.085, q.n(12, 6), ry=.045), ang=.9), half=False)

# ---- closed cars
class Spec(dict):
    """a car's lines, by name"""
    __getattr__ = dict.__getitem__
def lower(d):
    """the body below the windows, as a function: d has its lines"""
    zn, zt, bn, bt, rc, rt = d.zn, d.zt, d.bn, d.bt, d.rc, d.rt; fl = d.get("flare", (.006, .045)); slope = d.get("slope", .30); cw = d.get("crown", .74); soft = d.get("soft", .012)
    def f(x, y, z):
        u = d.ys(z) - y; flare = sum(fl[0] * np.exp(-((np.hypot(z - w, y - d.R) - d.ra) / fl[1]) ** 2) for w in (d.zf, d.zr)) * ss(.2, .32, y); side = x - (d.P(z) - d.low(hinge(u, soft)) - slope * hinge(-u, soft) + flare)
        top = y - (d.yb(z) + (d.hc(z) - d.yb(z)) * (1 - np.abs(x / cw) ** 2)); fr = z - (zn - bn * np.abs(x / .8) ** 2.4 + d.nose(y)); bk = -z - (zt - bt * np.abs(x / .8) ** 2.4 - d.tail(y)); b = smax(smax(side, fr, rc[0]), bk, rc[1]); return smax(smax(b, top, rt), d.lo(z) - y, .05)
    return d.more(f) if "more" in d else f
def upper(d):
    """the glasshouse: side windows, windscreen, back window and roof as four bent sheets"""
    (zw, yw, sw, kw, bw), (zb, yB, sb, kb, bb) = d.ws, d.bl; nw, nb = np.hypot(1, sw), np.hypot(1, sb); rs, rf, rr = d.get("gr", (.06, .07, .07)); foot = d.yb(0.) - .13
    def g(x, y, z):
        h = y - .9; side = x - (d.gw(z) - d.t1 * h - d.t2 * h * np.abs(h)); fr = (z - (zw - sw * (y - yw) - kw * (x / .7) ** 2 + bw * (1 - np.clip((y - yw) / .25 - 1, -1.6, 1.6) ** 2))) / nw; bk = (-z - (zb - sb * (hinge(y - yB, .05) - .025 - .1 * hinge(yB - y, .05)) - kb * (x / .7) ** 2 + bb * (1 - np.clip((y - yB) / .25 - 1, -1.6, 1.6) ** 2))) / nb
        return np.maximum(smax(smax(smax(side, fr, rs), bk, rs), y - (d.roof(z) - d.rc_ * (x / .6) ** 2), rf), foot - y)
    return g
def body(c, d):
    """both together as one sheet each, joined with a soft hollow: (surface, below, above)"""
    q = c.q; b, g = lower(d), upper(d); j = d.get("join", .022); L, U, S = Surf(b), Surf(g), Surf(lambda x, y, z: smin(b(x, y, z), g(x, y, z), j)); c.S, c.L, c.U = S, L, U; zn, zt = d.zn, d.zt; w = d.P(0.); h = d.yb(0.); zz = np.r_[-zt - .14, -zt - .06, -zt + .03, np.linspace(-zt + .13, zn - .13, 38), zn - .03, zn + .06, zn + .14]
    m = shell(L, (.42, -zt + .3), (w - .27, h - .3, zn - .3), np.r_[np.linspace(0, w - .27, 8), w - .19, w - .11, w - .03, w + .05], np.r_[.12, .2, .28, .36, .43, .5, .57, .64, .71, .78, *np.linspace(.84, h + .06, 3)], zz); m = refine(m, L, q.L * 1.5, q.tol, q.turn, bend=q.bend)
    lo, hi = d.zr_; top = d.roof(-.3); G = Surf(lambda x, y, z: smax(g(x, y, z), h - .16 - y, .03)); n = shell(G, (h, lo), (.42, top - .22, hi), np.r_[np.linspace(0, .42, 6), .5, .58, .66, w], np.r_[h - .25, h - .15, h - .02, np.linspace(h + .06, top - .1, 5), top - .02, top + .08], np.r_[lo - .6, lo - .4, lo - .2, np.linspace(lo, hi, 16), hi + .2, hi + .45, hi + .7]); _, n = split(n, lambda p: p[:, 1] - (h - .11), G); n = refine(n, U, q.L * 1.5, q.tol, q.turn, bend=q.bend)
    _, m = split(m, lambda p: U.f(p), L); _, n = split(n, lambda p: L.f(p), U)
    for o in (m, n): o.V = S.settle(o.V, 5); o.V[np.abs(o.V[:, 0]) < 1e-6, 0] = 0; o.N = S.normal(o.V)
    c.seam = lambda p: np.abs(L.f(p) - U.f(p)) < .0014; return S, m, n
def sheets(c, d, name, m, piece="body", r=.0025, depth=.014, flange=0., skip=None, kind=None, under=None):
    """a panel with rolled edges (not where it runs on into the next: the joint of both sheets)"""
    also = lambda x: ~c.seam(x) & (True if skip is None else ~skip(x)); hi = lambda x: x[:, 1] > d.belt + .02; o = rim(calm(m, c.q.tol * .25, keep=lambda x: c.seam(x) | (False if skip is None else skip(x))), r, depth, 1, flange, also=lambda x: also(x) & ~hi(x)); lip = lambda x: also(x) & hi(x) & (under(x) if under else False); o = rim(o, r, .019, 1, .013, also=lip) if under else o; o = rim(o, r, .019, 1, 0, also=lambda x: also(x) & hi(x) & (~under(x) if under else True)); c.add(kind or name, o, piece); return o
def frames(c, S, pts, view, piece="body", w=.016, h=.004, kind="rubber", sign=1, also=None, step=.05):
    """a seal or a bright frame along a window's outline"""
    p = even(pts, step / max(c.q.k, .5), True); p = p[p[:, 0] > -.02] if view != "side" else p; P = S.side(p) if view == "side" else S.front(p, sign); c.add(kind, strip(S, P, w, h, 4 if c.q.small else 3, closed=view == "side"), piece)
def modern(c, d, seats, kind="cloth", box=None, dash="plastic"):
    """the inside of a plain car of the nineties: dashboard, console, seats, belts, headlining comes with the roof"""
    if FAR[0]: # (a dark inside up to the windows)
        z0, z1 = d.rearz - .1, d.ws[0] - .15; c.add("black", grid(A([[(x, d.belt - .10, z) for z in (z0, z1)] for x in (0, d.inw)]), flip=True)); [seat(c, *s[0], **s[1]) for s in seats]; return
    q = c.q; C = c.info; x0, wy, wz = C["wheel"]["at"]; W = d.inw; F = C["driver"]["floor"]; zd = wz + .30; top = d.dashy; zw = d.ws[0] + .02; X = np.r_[np.linspace(0, W - .05, q.n(9, 4)), W]
    hood = lambda x: .038 * np.exp(-((np.abs(x) - x0) / .17) ** 4); sec = [(zw, top - .01), (zd + .22, top), (zd + .08, top - .002), (zd + .015, top - .014), (zd - .008, top - .034), (zd, top - .055), (zd + .035, top - .075), (zd + .045, top - .15), (zd + .03, top - .20), (zd + .05, top - .25), (zd + .10, top - .32), (zd + .22, top - .34)]
    def D(sgn): return grid(A([[(x * sgn, y + (hood(x) if sgn > 0 and i in (2, 3, 4, 5) else 0) - .03 * (x / W) ** 2 * (i < 5), z - (hood(x) * .9 if sgn > 0 and i in (3, 4, 5) else 0) - (.05 * (x / W) ** 2 if i < 11 else 0)) for x in X] for i, (z, y) in enumerate(sec)]), flip=sgn > 0)
    c.add(dash, D(1), half=False); c.add(dash, D(-1), half=False); c.add("sheet", board("cluster", .27, .095, (x0, top - .072, zd + .012), (-1, 0, 0), (0, 1, .25)), half=False)
    # the middle: vents, radio, knobs; glovebox; vents at the sides
    def vent(x, y, z, w, h, half=False): c.add("black", rbox((w, h, .02), .006, seg=1, at=(x, y, z)), half=half); [c.add("dark", slab((w - .016, .0035, .004), (x, y + t * h, z - .0105)), half=half) for t in (-.26, 0, .26)] if q.small else None
    for x in (-.062, .062): vent(x, top - .062, zd + .008, .105, .058)
    vent(W - .10, top - .085, zd - .035, .10, .055, True); c.add("plastic", rbox((.25, .20, .05), .014, seg=1, at=(0, top - .205, zd + .045)), half=False); c.add("sheet", board("radio", .18, .052, (0, top - .148, zd + .0185), (-1, 0, 0)), half=False); [c.add("steel", lathe([(0, .017), (.012, .015), (.014, .0005)], q.n(12, 5), (x, top - .235, zd + .02), (0, 0, -1)), half=False) for x in (-.07, 0, .07)]
    c.add("plastic", rbox((.40, .13, .012), .008, seg=1, at=(-W * .58, top - .165, zd + .036)), half=False); c.add("steel", rbox((.07, .012, .008), .003, seg=1, at=(-W * .58, top - .118, zd + .028)), half=False)
    # floor, tunnel, sides of the footwell, console with lever and hand brake
    zt = C["gas"][2] + .05; gy = C["gas"][1]; rear = d.rearz; rows = [(rear, F + .10), (rear + .28, F + .03), (-.62, F + .02), (-.58, F), (zt - .22, F), (zt - .14, F + .01), (zt, gy - .0), (zt + .12, gy + .20), (zt + .15, top - .02)]; tun = lambda x, z: .05 * (x > W - .003) + .13 * ss(.14, .09, x) * ss(zt + .1, zt - .1, z) * ss(rear, rear + .2, z); xs = [0, .06, .10, .125, .16, .42, W - .005, W]; c.add("carpet", grid(A([[(x, y + tun(x, z), z) for x in xs] for z, y in rows])))
    c.add("plastic", rbox((.19, .13, .62), .02, (1, 1, 3), q.n(2, 1), at=(0, F + .17, wz - .02)), half=False); c.add("black", lathe([(0, .055), (.02, .042), (.06, .020), (.09, .013)], q.n(14, 6), (0, F + .23, wz + .08), (0, 1, -.15), ang=1.), half=False); c.add("chrome", tube([(0, F + .30, wz + .07), (0, F + .37, wz + .055)], .006, 6), half=False); c.add("black", lathe([(-.022, .0005), (-.014, .017), (.004, .023), (.018, .018), (.026, .0005)], q.n(14, 6), (0, F + .39, wz + .05), (0, 1, -.15), ang=1.), half=False); c.add("black", tube([(.03, F + .22, wz - .30), (.03, F + .29, wz - .12), (.03, F + .305, wz - .05)], .013, 7), half=False)
    for s in seats: seat(c, *s[0], **s[1])
    steering(c, C, d.get("wheelkind", "new3")); pedals(c, C, True)
def trim(c, d, z0, z1, piece, X=None, y0=None, y1=None, crankz=None, kind="cloth"):
    """a door's inside: plastic with a cloth middle, armrest, handle, window crank; X: how far out"""
    if FAR[0]: return
    q = c.q; X = d.inw if X is None else X; F = c.info["driver"]["floor"]; z0, z1 = min(z0, z1), max(z0, z1); y0, y1 = y0 or F + .015, y1 or d.belt - .012; zz = np.linspace(z0, z1, q.n(6, 3)); h = y1 - y0; prof = [(0, 0), (.03, -.006), (.30, -.008), (.31, -.030), (.40, -.052), (.46, -.056), (.49, -.050), (.50, -.018), (.54, -.012), (.88, -.010), (.97, -.004), (1, .030)]; x = lambda t, z: X + 0. ; G = lambda a, b: grid(A([[(x(t, z) + o, y0 + t * h, z) for z in zz] for t, o in prof[a:b]]), flip=True); c.add("plastic", G(0, 8), piece); c.add(kind, G(7, 10), piece); c.add("plastic", G(9, 12), piece)
    if q.small and crankz is not None: crank(c, X - .010, y0 + h * .26, crankz, 2.4); p = A([X - .012, y0 + h * .68, z1 - .20]); c.add("black", rbox((.012, .045, .10), .005, seg=1, at=p), piece); c.add("chrome", rbox((.010, .016, .065), .004, seg=1, at=p + [-.008, .002, 0]), piece)
def lampbox(c, m, S, d=.055, wall="black", back_="mirror", down=(0, 0, -1)):
    """the clear cover of a lamp unit and the bright box behind it"""
    if FAR[0]: c.add("chrome", m); return
    c.add("lens", M(m.V - m.N * .002, m.N, m.T)); D = unit(A(down, float)); i = M(m.V + D * d - m.N * .004, m.N, m.T); c.add(back_, i); e = rim(M(m.V - m.N * .004, m.N, m.T), .001, d, 1, down=down); n = len(m.T); w = e.use(np.arange(len(e.T)) >= n); c.add(wall, M(w.V, -w.N, w.T[:, ::-1]))
def bowl(c, x, y, z, r, tip=0.):
    """a round reflector with its bulb, in a lamp unit"""
    if FAR[0]: return
    q = c.q; n = q.n(28, 10); Z = (0, 0, 1); c.add("chrome", lathe([(-.03, r + .004), (.002, r + .004), (.004, r + .001), (.002, r - .002)], n, (x, y, z), Z)); c.add("mirror", lathe([(-.055 * (1 - (t / r) ** 2), max(t, .0005)) for t in np.linspace(r, 0, q.n(6, 3))], n, (x, y, z), Z, ang=1.)); c.add("bulb", lathe([(-.05, .010), (-.022, .010), (-.014, .006), (-.012, .0005)], q.n(12, 5), (x, y, z), Z))
def mirror_(c, at, w=.19, h=.115, kind="paint", foot=(-.055, -.03, .03)):
    """an outside mirror in its shell"""
    q = c.q; p = A(at, float)
    def wp(v): o = v.copy(); t = v[:, 2] / .045; o[:, 0] *= 1 - .10 * np.maximum(t, 0); o[:, 1] *= 1 - .14 * np.maximum(t, 0); o[:, 2] += .02 * (1 - (v[:, 0] / (w / 2)) ** 2) * (t > 0); return o
    c.add(kind, rbox((w, h, .09), .034, (3, 2, 1), q.n(3, 1), wp, p, .9), "door"); a = outline([(-w / 2 + .012, -h / 2 + .012), (w / 2 - .012, -h / 2 + .012), (w / 2 - .012, h / 2 - .012), (-w / 2 + .012, h / 2 - .012)], .028, 4); v, f = flat(a); c.add("mirror", M(np.c_[-v[:, 0], v[:, 1], v[:, 0] * 0 - .0462] + p, np.broadcast_to([0, 0, -1.], (len(v), 3)), f), "door"); c.add("black", rbox((.07, .045, .05), .014, seg=q.n(2, 1), at=p + [-w / 2 - .012, foot[1], .01]), "door")
def handle(c, S, z, y, piece, w=.16, kind="paint", bright=False):
    """a door handle: a bar over a small hollow"""
    q = c.q; e = S.side([(z - w / 2, y), (z, y), (z + w / 2, y)]); n = S.normal(e); c.add("dark", patch(S, "side", (z - w * .36, y - .020, z + w * .36, y + .020), (3, 1), .0012, uvs("blank")), piece); p = np.r_[[e[0] + n[0] * .002], [e[0] + n[0] * .022 + [0, 0, w * .12]], [e[1] + n[1] * .030], [e[2] + n[2] * .022 - [0, 0, w * .12]], [e[2] + n[2] * .002]]; c.add("chrome" if bright else kind, sweep(p, circle(.013, q.n(8, 5), ry=.0065)[:, ::1], (0, 1, 0), ang=1.2), piece)
