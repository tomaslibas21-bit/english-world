"""The parts every car has (cars.py): wheels, seats, steering wheel, lamps, plates, dashboards, floor, wheel tubs ..."""
import numpy as np, os
from cars_kit import *

class Q:
    """how fine: L the longest edge on a panel, tol how far a face may be off the surface, k the number of corners of round things"""
    def __init__(s, L=.075, tol=.002, turn=.36, k=1., small=True, bend=.045): s.L, s.tol, s.turn, s.k, s.small, s.bend = L, tol, turn, k, small, bend
    def n(s, n, least=3): return max(least, int(round(n * s.k)))
PC = 3.001 # (how dear a part is that only computers get: threads and seams, slivers when few triangles are left)
FINE = Q(); DEBUG = os.environ.get("DEBUG")
class Car:
    def __init__(s, name, q=FINE): s.name, s.q, s.parts, s.info = name, q, [], {}
    def add(s, kind, m, piece="body", half=True):
        """half: made for the left side only and mirrored later"""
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
    """a wheel round x, its outer side towards +x; at: [(x, z)] of the left side. Styles: white (whitewall, chrome cap), steel (bare, with holes and nuts), cover (a silver cover with slots), alloy5, 6, 7"""
    q = c.q; n = q.n(44, 22); s = R - rim; h = w / 2; c.info["wheels"] = [(x, z, R) for x, z in at]; c.info["disc"] = (w / 2, rim, "white" if style == "white" else "alloy"); add = lambda k, m: c.add(k, m, "wheel"); b = h * 1.02; fine = q.k > .8
    wall = [(b * .84, rim + .001), (b * .95, rim + s * .10), (b * 1.0, rim + s * .28), (b * 1.0, rim + s * .60), (b * .93, rim + s * .86), (h * .80, R - .004), (h * .72, R)] # (ribs and letters on it: paint.ts)
    if style == "white": add("tyre", lathe(wall[:3][::-1], n)); add("white", lathe(wall[2:4][::-1], n)); add("tyre", lathe(wall[3:][::-1], n))
    else: add("tyre", lathe(wall[::-1], n, ang=.9))
    add("tyre", lathe([(h * .72, R), (-h * .72, R), (-b * .93, rim + s * .8), (-b * .86, rim + .004)][::-1], n, ang=.7))
    lip = [(b * .80, rim + .003), (b * .87, rim + .004), (b * .88, rim - .003), (b * .82, rim - .008), (b * .66, rim - .015)] if fine else [(b * .80, rim + .003), (b * .88, rim), (b * .66, rim - .015)]; d = b * .30; X = [1., 0, 0]
    def holes(k, r, z, rx, ry, m=8, kind="dark"): [add(kind, M(e * r + A([z, 0, 0]) + o[:, :1] * t + o[:, 1:] * e, np.broadcast_to(X, (m, 3)), [(0, k_ + 1, k_ + 2) for k_ in range(m - 2)])) for a in np.arange(k) / k * 2 * np.pi for e in [A([0, np.cos(a), np.sin(a)])] for t in [np.cross(e, X)] for o in [ring(0, 0, rx, ry, m)]]
    def nuts(k, r, z, kind="steel"): [add(kind, lathe([(z, .0095), (z + .012, .0085), (z + .014, .004), (z + .014, .0005)] if fine else [(z, .0095), (z + .012, .008), (z + .013, .0005)], 6 if fine else 5, (0, np.cos(a) * r, np.sin(a) * r), ang=.4)) for a in (np.arange(k) + .5) / k * 2 * np.pi]
    if style == "white":
        add("chrome", lathe(lip, n)); add("paint", lathe([(b * .66, rim - .015), (d, rim - .022), (d + .004, rim * .78), (d + .020, rim * .64)], n, ang=.9)); holes(10, rim * .845, d + .0052, .017, .0065)
        r0 = rim * .64; g = .034; add("chrome", lathe([(d + .018, r0), (d + .026, r0 * .985), (d + .020 + g * .55, r0 * .84), (d + .018 + g * .86, r0 * .55), (d + .018 + g * .95, r0 * .40), (d + .018 + g, r0 * .385), (d + .021 + g, r0 * .28), (d + .022 + g, .0005)], n, ang=.5)); add("sheet", M(*disc(r0 * .27, 0, "emblem", q.n(14, 8))).turn(rot([0, 1, 0], np.pi / 2)).move([d + .0232 + g, 0, 0]))
    elif style == "cover": # (a cover of silver plastic: a rim, slots, a round middle)
        f = b * .74; add("steel", lathe(lip, n)); add("alloy", lathe([(b * .80, rim - .010), (f + .004, rim - .020), (f, rim * .84), (f - .002, rim * .60), (f + .010, rim * .42), (f + .016, rim * .34), (f + .010, rim * .31), (f + .013, rim * .14), (f + .014, .0005)] if fine else [(b * .80, rim - .010), (f, rim * .84), (f + .012, rim * .40), (f + .014, .0005)], n, ang=.45)); k = 14
        m = []
        for a in (np.arange(k) + .5) / k * 2 * np.pi:
            e, t = A([0, np.cos(a), np.sin(a)]), A([0, -np.sin(a), np.cos(a)]); r0, r1 = rim * .64, rim * .85; w0, w1 = r0 * np.pi / k * .42, r1 * np.pi / k * .62; m.append(M([e * r0 - t * w0 + A(X) * (f + .0030), e * r0 + t * w0 + A(X) * (f + .0030), e * r1 + t * w1 + A(X) * (f + .0050), e * r1 - t * w1 + A(X) * (f + .0050)], [X] * 4, [(0, 2, 1), (0, 3, 2)]))
        add("dark", join(m)); add("sheet", M(*disc(rim * .125, 0, "emblem", q.n(14, 8))).turn(rot([0, 1, 0], np.pi / 2)).move([f + .0148, 0, 0]))
    elif style == "steel": # (pressed steel in silver: a dish with holes, the nuts, a small black cap)
        add("alloy", lathe(lip + ([(d + .006, rim - .022), (d + .006, rim * .80), (d + .030, rim * .60), (d + .026, rim * .46), (d + .010, rim * .40), (d + .010, rim * .26)] if fine else [(d + .006, rim * .82), (d + .030, rim * .58), (d + .010, rim * .40), (d + .010, rim * .26)]), n, ang=.6)); holes(10, rim * .715, d + .0215, .019, .013); nuts(5, rim * .335, d + .010); add("black", lathe([(d + .008, rim * .235), (d + .034, rim * .215), (d + .040, rim * .16), (d + .041, .0005)], q.n(20, 8), ang=.6))
    else: # cast wheels: spokes between hub and rim, the disc brake behind
        k = int(style[-1]); add("alloy", lathe(lip + [(b * .5, rim - .024), (-b * .7, rim - .028)], n)); f = b * .66; m = []
        for i in range(k):
            a = i / k * 2 * np.pi; e, t = A([0, np.cos(a), np.sin(a)]), A([0, -np.sin(a), np.cos(a)]); X_ = A(X); u = 6. / k; st = [(.030, .032 * u, f - .004), (.06, .025 * u, f + .002), (rim * .62, .023 * u, f - .001), (rim - .012, .036 * u, f + .012)]
            m.append(sweep([e * r + X_ * z for r, _, z in st], [(-1, -.018), (1, -.018), (.80, -.002), (.35, .001), (-.35, .001), (-.80, -.002)], X_, size=[(wd, 1) for _, wd, _ in st], caps=False, ang=.7))
        add("alloy", join(m)); add("alloy", lathe([(f - .02, .054), (f + .004, .050), (f + .008, .036), (f + .004, .033), (f + .010, .030), (f + .011, .0005)] if fine else [(f - .02, .054), (f + .006, .048), (f + .010, .0005)], q.n(24, 10))); add("sheet", M(*disc(.024, 0, "emblem", q.n(14, 8))).turn(rot([0, 1, 0], np.pi / 2)).move([f + .0118, 0, 0]))
        add("steel", lathe([(b * .02, rim * .80), (b * .05, rim * .79), (b * .05, .05)], n)); nuts(5, .041, f - .002) if fine else None
    if fine: add("black", tube([(b * .74, 0, rim - .014), (b * .92, 0, rim - .026)], .0035, 5)) # (the valve)
    add("dark", lathe([(-b * .75, rim - .004), (-b * .1, rim * .93), (-b * .05, .05)], q.n(28, 12))); add("steel", lathe([(-b * .1, rim * .74), (-b * .95, rim * .6), (-b * .95, .001)], q.n(20, 10)))
def seat(c, s, w, back=.56, n=7, kind="seat", head=False, half=False, piece="body", base=.27, one=True, up=.03):
    """a seat for somebody who sits at s = (hip, lean): it gives way to them by some centimetres"""
    (x, y, z), lean = s["hip"], s["lean"]; q = c.q
    q = c.q; P = (q.n(2) if n < 10 else 1) if q.small else 1; col = n * P; wv = lambda u, k: np.abs(np.sin(u * np.pi * n)) ** .5 * k * (1.5 if n > 7 else 1.25)
    def cu(p): u = p[:, 0] / w + .5; o = p.copy(); t = p[:, 2] / .27; o[:, 1] += np.where(p[:, 1] > 0, wv(np.clip((u - .5) * 1.12 + .5, 0, 1), .008) * (np.abs(u - .5) < .446) * (np.abs(t) < .85) + .014 * (1 - (2 * u - 1) ** 2) - .024 * np.exp(-(((u - .5) * 2.4) ** 2 + (t + .25) ** 2) * 1.6), 0) + up * ss(-.3, 1, t) - .03 * ss(.6, 1.05, t) * (p[:, 1] < 0); o[:, 0] *= 1 - .05 * ss(.3, 1, t); return o
    def sewn(m, box, faces): # (between two tufts it is darker: a seam)
        p = (m.V - box[0]) / box[1]; e = np.abs(np.sin(np.clip(p[:, 0] * 1.12 + .5, 0, 1) * np.pi * n)); m.uv[:, 0] = np.where((np.abs(p[:, 0]) < .45) & (p[:, faces] > (.3 if faces == 1 else .1)), .62 * ss(.45, .05, e), 0) * (np.abs(p[:, 2 if faces == 1 else 1]) < .42); return m
    D, H = .54, .15; m = sewn(rbox((w, H, D), .045, (col, 1, q.n(5)), q.n(2, 1), cu, ang=.9), (A([0, 0, 0]), A([w, H, D])), 1).turn(rot([1, 0, 0], -.03)).move([x, y - .115 - H / 2 + .012, z + .125]); c.add(kind, m, piece, half); T = .115
    def bk(p): u = p[:, 0] / w + .5; t = p[:, 1] / back + .5; o = p.copy(); o[:, 2] += np.where(p[:, 2] > 0, wv(np.clip((u - .5) * 1.14 + .5, 0, 1), .008) * (np.abs(u - .5) < .44) * (t > .1) * (t < .88) - .020 * np.exp(-(((u - .5) * 2.1) ** 2 + ((t - .55) * 2) ** 2) * 1.4) + .014 * np.exp(-((t - .28) / .16) ** 2), 0) - .025 * t * t; o[:, 0] *= 1 - .13 * ss(.45, 1.05, t); o[:, 1] -= .035 * np.abs(2 * u - 1) ** 3 * ss(.7, 1, t); return o
    b = sewn(rbox((w, back, T), .042, (col, q.n(5), 1), q.n(2, 1), bk, ang=.9), (A([0, 0, 0]), A([w, back, T])), 2).move([0, back / 2, -T / 2]).turn(rot([1, 0, 0], -lean)).move([x, y - .075, z - .118]); c.add(kind, b, piece, half)
    if q.small and kind == "seat": # piping round the edges
        L = lambda pts, f: [f(A(pts, float))]; e = w / 2 - .012; pth = smooth([(-e, 0, .02), (-e * .98, 0, .30), (-e * .85, 0, .505), (0, 0, .52), (e * .85, 0, .505), (e * .98, 0, .30), (e, 0, .02)], .035); pth[:, 1] = up * ss(-.3, 1, (pth[:, 2] - .27) / .27) - .004; c.add("seat2", tube(pth[::1 if q.k > .8 else 2], .0045, 5 if q.k > .8 else 3).turn(rot([1, 0, 0], -.03)).move([x, y - .115 + .010, z + .125 - .27]), piece, half)
        pb = smooth([(-e, .06, 0), (-e * .97, back * .55, 0), (-e * .86, back * .90, 0), (-e * .6, back - .008, 0), (0, back + .001, 0), (e * .6, back - .008, 0), (e * .86, back * .90, 0), (e * .97, back * .55, 0), (e, .06, 0)], .035); pb[:, 2] = -.030 - .025 * (pb[:, 1] / back) ** 2; c.add("seat2", tube(pb[::1 if q.k > .8 else 2], .0045, 5 if q.k > .8 else 3, up=(0, 0, 1)).turn(rot([1, 0, 0], -lean)).move([x, y - .075, z - .118]), piece, half)
    if head: # (a slim cushion on two thin pins; `head`: how wide, how high, how high it is pulled out)
        hw, hh, hu = (.235, .140, .035) if head is True else head
        def puff(p): o = p.copy(); a, b_ = p[:, 0] / hw * 2, p[:, 1] / hh * 2; o[:, 2] = p[:, 2] * (1 - .30 * a ** 2 * (np.abs(a) > .5) - .25 * np.maximum(b_, 0) ** 2) + .012 * a * a; o[:, 0] *= 1 - .10 * np.maximum(b_, 0) ** 2 - .07 * np.minimum(b_, 0) ** 2; return o
        P_ = lambda m: m.turn(rot([1, 0, 0], -lean)).move([x, y - .075, z - .118]); c.add(kind, P_(rbox((hw, hh, .078), .036, (3, 2, 1) if q.k > .8 else (2, 1, 1), q.n(3, 2), puff).move([0, back + hu + hh / 2, -.066])).dear(9.), piece, half); o_ = outline([(-hw / 2 + .010, -hh / 2 + .006), (hw / 2 - .010, -hh / 2 + .006), (hw / 2 - .012, hh / 2 - .008), (-hw / 2 + .012, hh / 2 - .008)], .040, 4 if q.k > .8 else 3); [c.add("plastic", P_(tube(np.c_[t_[:, 0] * 1.005, t_[:, 1] * 1.01 + back + hu + hh / 2, t_[:, 2] - .066], .0017, 4 if q.k > .8 else 3, closed=True, up=(0, 0, 1))).dear(PC), piece, half) for t_ in (puff(np.c_[o_, np.full(len(o_), z_)]) for z_ in ((.0335, -.0335) if q.small else ()))]; [c.add("chrome", P_(tube([(k, back - .03, -.066), (k, back + hu + .02, -.066)], .0042, q.n(6, 4), caps=False)), piece, half) for k in (-.048, .048)]; [c.add("black", P_(lathe([(-.012, .011), (.004, .010), (.006, .005)], q.n(10, 5), (k, back - .001, -.066), (0, 1, 0))), piece, half) for k in (-.048, .048) if q.k > .8]
    if one: c.add("dark", rbox((w - .08, max(.03, y - .115 - H - base), .40), .008, seg=1).move([x, (y - .115 - H + base) / 2 + .012, z + .10]), piece, half)
def steering(c, C, kind="old"):
    """the steering wheel in its own frame (z towards the driver), the column behind it"""
    q = c.q; w = C["wheel"]; r, th = w["r"], w["rim"]; n = q.n(48, 14); rk = "wheelrim" if kind == "old" else "plastic"; add = lambda k, m: c.add(k, m, "steer", False); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    add(rk, sweep(np.c_[np.cos(a) * r, np.sin(a) * r, a * 0], circle(th, q.n(9, 5), ry=th * .92), (0, 0, 1), True, ang=1.3).dear(9. if rk == "plastic" else 3.)); hub = -.045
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
UV |= {"map": (128, 192, 192, 64), "ambulance": (0, 448, 512, 64), "bomberos": (0, 960, 512, 64), "limpia": (512, 960, 512, 64), "busside": (512, 416, 512, 96), "boxside": (0, 256, 512, 192), "routeside": (512, 864, 512, 96), "police": (0, 864, 512, 96), "taxi": (0, 512, 1024, 192), "sign": (0, 704, 512, 160), "route": (512, 704, 512, 160), "blank": (1000, 100, 8, 8), "emblem": (0, 0, 128, 128), "speedo": (128, 0, 192, 192), "gauge1": (320, 0, 128, 128), "gauge2": (448, 0, 128, 128), "radio": (576, 0, 256, 96), "plate": (0, 256, 512, 256), "script": (512, 256, 512, 160), "tyre": (0, 960, 1024, 64), "cluster": (576, 96, 448, 160), "script2": (512, 416, 512, 96)}
def gauge(c, name, x, y, z, r, tip=.0, half=False):
    q = c.q; T = rot([1, 0, 0], tip) @ rot([0, 1, 0], np.pi); at = A([x, y, z]); c.add("chrome", lathe([(-.004, r + .009), (.006, r + .008), (.010, r + .003), (.008, r - .001), (0, r - .001)], q.n(28), axis=(0, 0, 1)).turn(T).move(at), "body", half); c.add("sheet", M(*disc(r, .001, name, q.n(24))).turn(T).move(at), "body", half)
def headlamp(c, x, y, z, r, ringed=.02, kind="chrome", clear=.022):
    q = c.q; n = q.n(32, 12); Z = (0, 0, 1); p = (x, y, z)
    if ringed: c.add(kind, lathe([(-.035, r + ringed + .002), (-.004, r + ringed), (.008, r + ringed * .75), (.012, r + ringed * .35), (.008, r), (-.006, r - .003)], n, p, Z, ang=.7).dear(16.))
    c.add("mirror", lathe([(-.008 - .075 * (1 - (t / r) ** 2), max(t, .0005)) for t in np.linspace(r * .99, 0, q.n(7, 3))], n, p, Z, ang=1.)); c.add("bulb", lathe([(-.062, .012), (-.035, .012), (-.026, .008), (-.024, .0005)], q.n(12, 5), p, Z)); c.add("lens", lathe([(-.004 + clear * (1 - (t / r) ** 2), max(t, .0005)) for t in np.linspace(r * .995, 0, q.n(6, 3))], n, p, Z, ang=1.))
def lamp(c, kind, x, y, z, rx, ry, h=.018, dirz=1, bezel=.008, axis=None):
    """a round or oval lamp of coloured glass in a bright ring"""
    q = c.q; n = q.n(32, 10); T = np.eye(3) if dirz > 0 else rot([0, 1, 0], np.pi); T = T if axis is None else axis; k = ry / rx
    if bezel: c.add("chrome", lathe([(-.03, rx + bezel), (.004, rx + bezel * .9), (.008, rx + bezel * .45), (.004, rx), (-.004, rx - .001)], n, axis=(0, 0, 1), ang=.7).scale([1, k, 1]).turn(T).move([x, y, z]).dear(5. if rx < .04 else 1.))
    c.add(kind, lathe([(h * (1 - (t / rx) ** 2.6), max(t, .0005)) for t in np.linspace(rx * .995, 0, q.n(7, 3))], n, axis=(0, 0, 1), ang=1.).scale([1, k, 1]).turn(T).move([x, y, z]).dear(5. if rx < .04 else 1.))
def well(c, S, zw, y, r, x0, end=.16):
    """the dark tub over a wheel; its edge lies just behind the wing's skin"""
    q = c.q; a = np.linspace(-end, np.pi + end, q.n(20, 7)); zy = np.c_[zw + np.cos(a) * r, y + np.sin(a) * r]; low = c.d.lo if hasattr(c, "d") else (lambda z: .27); x1 = S.side(np.c_[zy[:, 0], np.maximum(zy[:, 1], low(zy[:, 0]) + .06)])[:, 0] - .016; P = lambda x, k=1.: np.c_[np.broadcast_to(x, len(a)), y + np.sin(a) * r * k, zw + np.cos(a) * r * k]; c.add("under", grid(np.stack([P(x1), P((x1 + x0) / 2), P(x0)]))); c.add("under", grid(np.stack([P(x0), P(x0, .5), P(x0, .02)])))
def number(c, at, right, up, w=.30, h=.15, frame="chrome"):
    r, u = unit(A(right, float)), unit(A(up, float)); n = np.cross(r, u); at = A(at, float); c.add(frame, plate(outline([(-w / 2 - .006, -h / 2 - .006), (w / 2 + .006, -h / 2 - .006), (w / 2 + .006, h / 2 + .006), (-w / 2 - .006, h / 2 + .006)], .012, 2), .005, at, r, u, .002, backside=True).lies(), half=False); c.add("plate", board("plate", w, h, at + n * .0062, r, u).lies(), half=False)
    if c.q.small: [c.add("steel", lathe([(0, .0055), (.0022, .005), (.0032, .0005)], 8, at + n * .0062 + r * s * w * .36 + u * h * .40, n).lies(), half=False) for s in (-1, 1)]
def plinth(c, S, y, w=.34, h=.17, dz=.012):
    """the flat black pad on a bumper that carries the plate"""
    z = S.front([(0, y)])[0, 2]; c.add("black", rbox((w, h, .05), .012, (2, 1, 1), c.q.n(2, 1), at=(0, y, z + dz - .025)).lies(), half=False)
def rosary(c, x, y, z, l=.13):
    """round beads on a thread and a cross on the mirror's stem"""
    k = 10 if c.q.k > .8 else 8; a = (np.arange(k) + .7) / k; o = x + .013 * np.sin(a * np.pi) ** .7; r = .0036 if c.q.k > .8 else .0043; t = np.linspace(-np.pi / 2, np.pi / 2, 5 if c.q.k > .8 else 4)
    if c.q.small: [c.add("wood", lathe([(np.sin(e) * r, max(np.cos(e) * r, 1e-4)) for e in t], c.q.n(8, 5), p, (.35, 1, 0), ang=2).dear(12.)) for p in np.c_[o, y - a * l, np.full(k, z)]]
    c.add("wood", tube(np.r_[[(x, y, z)], np.c_[o, y - a * l, np.full(k, z)][::2], [(x, y - l - .004, z)]], .0006, 3, caps=False).dear(40.)); X = [(-.003, -.024), (.003, -.024), (.003, .006), (.013, .006), (.013, .012), (.003, .012), (.003, .022), (-.003, .022), (-.003, .012), (-.013, .012), (-.013, .006), (-.003, .006)]; c.add("wood", plate(X, .004, (x, y - l - .026, z - .002), (-1, 0, 0), (0, 1, 0), .0008, backside=True).dear(8.), half=False)
def inner_mirror(c, my, mz, w=.215, h=.062, kind="black"):
    """the mirror over the windscreen: a frame with round corners, the glass a little inside it"""
    k = 5 if c.q.k > .8 else 3; o = lambda e, r: outline([(-w / 2 + e, -h / 2 + e), (w / 2 - e, -h / 2 + e * .9), (w / 2 - e, h / 2 - e), (-w / 2 + e, h / 2 - e)], r, k); b = o(0, .022); D = (0, my, mz + .012); f = (-1, 0, 0), (0, 1, 0)
    c.add(kind, plate(b, .018, D, *f, .004).dear(25.), half=False); s = [(b * [1 - .03 * i - .10 * (i > 1), 1 - .10 * i - .25 * (i > 1)], z) for i, z in enumerate((0., .008, .014))]; V = A([[(-p[0], my + p[1], mz + .012 + z) for p in r] for r, z in s]); c.add(kind, grid(np.concatenate([V, np.broadcast_to(V[-1:].mean(1, keepdims=True), (1,) + V.shape[1:])]), wrap=(False, True), flip=True).dear(12.), half=False)
    v, t = flat(o(.0055, .018)); c.add("mirror", M(np.c_[-v[:, 0], my + v[:, 1], np.full(len(v), mz - .0078)], np.broadcast_to([0, 0, -1.], (len(v), 3)), t).dear(25.), half=False)
def pedals(c, C, old=True):
    x, y, z = C["gas"]; q = c.q
    for px, w, h, dy, dz in ((x, .05, .12, 0, .022), (x + .105, .075, .062, .01, .002)) + (((x + .205, .068, .062, .01, .002),) if old else ()): c.add("rubber", rbox((w, h, .014), .005, seg=1).turn(rot([1, 0, 0], .75)).move([px, y + dy, z + dz]), half=False); c.add("dark", tube([(px, y + dy + .004, z + dz + .008), (px, y + .10, z + .09), (px, y + .26, z + .07)], .007, 6), half=False)
def crank(c, x, y, z, a=.7):
    """the window's handle on the door card (looks towards -x)"""
    q = c.q; X = (-1, 0, 0); d = A([0, np.sin(a), np.cos(a)]); p = A([x, y, z]); c.add("chrome", lathe([(0, .024), (.008, .022), (.014, .014), (.016, .0005)], q.n(18), p, X), "door"); c.add("chrome", sweep([p + [-.012, 0, 0], p + d * .05 + [-.018, 0, 0], p + d * .095 + [-.018, 0, 0]], circle(.0085, 8, ry=.004), (-1, 0, 0), ang=1.2), "door"); c.add("black", lathe([(.014, .009), (.032, .012), (.040, .009), (.042, .0005)], q.n(12), p + d * .09, X), "door")

def under(c, zf, zr, x0, x1, R, y=.205, ends=(2.10, -2.11), exhaust=-.4, up=.115):
    """what one sees under a car: floor, beams, axles, engine sump, exhaust"""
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
        u = d.ys(z) - y; flare = sum(arched(d, np.hypot(z - w, y - d.R), a) for w, a in ((d.zf, d.af), (d.zr, d.ar))) * ss(.2, .32, y) if "sec" in d else sum(fl[0] * np.exp(-((np.hypot(z - w, y - d.R) - d.ra) / fl[1]) ** 2) for w in (d.zf, d.zr)) * ss(.2, .32, y); side = x - (d.P(z) - (crisp(*d.sec)(u) if "sec" in d else d.low(hinge(u, soft)) + slope * hinge(-u, soft)) + flare)
        top = y - (d.yb(z) + (d.hc(z) - d.yb(z)) * (1 - np.abs(x / cw) ** 2) + (0 if "power" not in d else pressed(d, x, z))); fr = z - (zn - bn * np.abs(x / .8) ** 2.4 + d.nose(y)); bk = -z - (zt - bt * np.abs(x / .8) ** 2.4 - d.tail(y)); b = smax(smax(side, fr, rc[0]), bk, rc[1]); return smax(smax(b, top, rt), d.lo(z) - y, .05)
    return d.more(f) if "more" in d else f
LIP = .030 # (how wide the lip round a wheel's arch is)
def arched(d, r, s):
    """how far the side comes out round a wheel: a soft swelling and a lip with a clear edge"""
    a, w = d.get("flare", (.012, .07)); lip = d.get("lip", .006); return a * np.exp(-(np.maximum(r - s, 0) / w) ** 2) + lip * (1 - ss(s + LIP - .004, s + LIP + .005, r))
def pressed(d, x, z):
    """the bonnet's two pressed edges: the middle stands a little higher"""
    h, x0, x1, w = d.power; a = np.interp(z, [d.zf - .4, d.zn], [x1, x0]); return h * ss(a + w, a, x) * ss(d.zf - .7, d.zf - .35, z)
def seams(d):
    """where the pressed lines run, for `score`"""
    L = []
    if "sec" not in d: return L
    for u, _, w in d.sec[1:-1]:
        if w < .02: L += [lambda p, u=u: d.ys(p[:, 2]) - p[:, 1] - u]
    for y in d.get("steps", ()): L.append(lambda p, y=y: p[:, 1] - y)
    L += [lambda p, w=w: np.where(p[:, 1] > .12, np.hypot(p[:, 2] - w, p[:, 1] - d.R) - (d.af if w > 0 else d.ar) - LIP, .3) for w in (d.zf, d.zr)]
    return L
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
    m = shell(L, (.42, -zt + .3), (w - .27, h - .3, zn - .3), np.r_[np.linspace(0, w - .27, 8), w - .19, w - .11, w - .03, w + .05], np.r_[.12, .2, .28, .36, .43, .5, .57, .64, .71, .78, *np.linspace(.84, h + .06, 3)], zz); m = refine(score(m, L, *seams(d)), L, q.L * 1.5, q.tol, q.turn, bend=q.bend)
    lo, hi = d.zr_; top = d.roof(-.3); G = Surf(lambda x, y, z: smax(g(x, y, z), h - .16 - y, .03)); n = shell(G, (h, lo), (.42, top - .22, hi), np.r_[np.linspace(0, .42, 6), .5, .58, .66, w], np.r_[h - .25, h - .15, h - .02, np.linspace(h + .06, top - .1, 5), top - .02, top + .08], np.r_[lo - .6, lo - .4, lo - .2, np.linspace(lo, hi, 16), hi + .2, hi + .45, hi + .7]); _, n = split(n, lambda p: p[:, 1] - (h - .11), G); n = refine(n, U, q.L * 1.5, q.tol, q.turn, bend=q.bend)
    _, m = split(m, lambda p: U.f(p), L); _, n = split(n, lambda p: L.f(p), U)
    for o in (m, n): o.V = S.settle(o.V, 5); o.V[np.abs(o.V[:, 0]) < 1e-6, 0] = 0; o.N = S.normal(o.V)
    c.seam = lambda p: np.abs(L.f(p) - U.f(p)) < .0014; return S, m, n
def sheets(c, d, name, m, piece="body", r=.0018, depth=.014, flange=0., skip=None, kind=None, under=None):
    """a panel with rolled edges (not where it runs on into the next: the joint of both sheets)"""
    also = lambda x: ~c.seam(x) & (True if skip is None else ~skip(x)); hi = lambda x: x[:, 1] > d.belt + .02; o = rim(calm(m, c.q.tol * .25, keep=lambda x: c.seam(x) | (False if skip is None else skip(x))), r, depth, 1, flange, also=lambda x: also(x) & ~hi(x)); lip = lambda x: also(x) & hi(x) & (under(x) if under else False); o = rim(o, r, .019, 1, .013, also=lip) if under else o; o = rim(o, r, .019, 1, 0, also=lambda x: also(x) & hi(x) & (~under(x) if under else True)); c.add(kind or name, o, piece); return o
def frames(c, S, pts, view, piece="body", w=.011, h=.0035, kind="rubber", sign=1, also=None, step=.05):
    """a seal or a bright frame along a window's outline"""
    p = even(pts, step / max(c.q.k, .5), True); p = p[p[:, 0] > -.02] if view != "side" else p; P = S.side(p) if view == "side" else S.front(p, sign); c.add(kind, strip(S, P, w, h, 4 if c.q.small else 3, closed=view == "side"), piece)
def modern(c, d, seats, kind="cloth", box=None, dash="plastic"):
    """the inside of a plain car of the nineties: dashboard, console, seats, belts, headlining comes with the roof"""
    q = c.q; C = c.info; x0, wy, wz = C["wheel"]["at"]; W = d.inw; F = C["driver"]["floor"]; zd = wz + .30; top = d.dashy; zw = d.ws[0] + .02; X = np.r_[np.linspace(0, W - .05, q.n(9, 4)), W]
    hood = lambda x: .038 * np.exp(-((np.abs(x) - x0) / .17) ** 4); sec = [(zw, top - .01), (zd + .22, top), (zd + .08, top - .002), (zd + .015, top - .014), (zd - .008, top - .034), (zd, top - .055), (zd + .035, top - .075), (zd + .045, top - .15), (zd + .03, top - .20), (zd + .05, top - .25), (zd + .10, top - .32), (zd + .22, top - .34)]
    def D(sgn): return grid(A([[(x * sgn, y + (hood(x) if sgn > 0 and i in (2, 3, 4, 5) else 0) - .03 * (x / W) ** 2 * (i < 5), z - (hood(x) * .9 if sgn > 0 and i in (3, 4, 5) else 0) - (.05 * (x / W) ** 2 if i < 11 else 0)) for x in X] for i, (z, y) in enumerate(sec)]), flip=sgn > 0)
    yt = c.S.top(np.c_[np.maximum(X * .97, 1e-6), np.full(len(X), zw)])[:, 1] - .006; bulk = [(X, top - .03 - .03 * (X / W) ** 2), (X, np.maximum(yt, top - .02))]; m = grid(A([[(x, y, zw - .004 - .05 * (x / W) ** 2) for x, y in zip(*r)] for r in bulk])); c.add("black", m if m.N[:, 2].mean() < 0 else m.flip()) # (shuts the dashboard off against the bonnet: one would look under it at the grille)
    c.add(dash, D(1), half=False); c.add(dash, D(-1), half=False); c.add("sheet", board("cluster", .27, .095, (x0, top - .072, zd + .012), (-1, 0, 0), (0, 1, .25)), half=False)
    # the middle: vents, radio, knobs; glovebox; vents at the sides
    def vent(x, y, z, w, h, half=False): c.add("black", rbox((w, h, .02), .006, seg=1, at=(x, y, z)), half=half); [c.add("dark", slab((w - .016, .0035, .004), (x, y + t * h, z - .0105)), half=half) for t in (-.26, 0, .26)] if q.small else None
    for x in (-.062, .062): vent(x, top - .062, zd + .008, .105, .058)
    vent(W - .10, top - .085, zd - .035, .10, .055, True); c.add("plastic", rbox((.25, .20, .05), .014, seg=1, at=(0, top - .205, zd + .045)).dear(4.), half=False); c.add("sheet", board("radio", .18, .052, (0, top - .148, zd + .0185), (-1, 0, 0)), half=False); [c.add("steel", lathe([(0, .017), (.012, .015), (.014, .0005)], q.n(12, 5), (x, top - .235, zd + .02), (0, 0, -1)), half=False) for x in (-.07, 0, .07)]
    c.add("plastic", rbox((.40, .13, .012), .008, seg=1, at=(-W * .58, top - .165, zd + .036)).dear(6.), half=False); c.add("steel", rbox((.07, .012, .008), .003, seg=1, at=(-W * .58, top - .118, zd + .028)), half=False)
    # floor, tunnel, sides of the footwell, console with lever and hand brake
    zt = C["gas"][2] + .05; gy = C["gas"][1]; rear = d.rearz; rows = [(rear, F + .10), (rear + .28, F + .03), (-.62, F + .02), (-.58, F), (zt - .22, F), (zt - .14, F + .01), (zt, gy - .0), (zt + .12, gy + .20), (zt + .15, top - .02)]; tun = lambda x, z: .05 * (x > W - .003) + .13 * ss(.14, .09, x) * ss(zt + .1, zt - .1, z) * ss(rear, rear + .2, z); xs = [0, .06, .10, .125, .16, .42, W - .005, W]; c.add("carpet", grid(A([[(x, y + tun(x, z), z) for x in xs] for z, y in rows])))
    c.add("plastic", rbox((.19, .13, .62), .02, (1, 1, 3), q.n(2, 1), at=(0, F + .17, wz - .02)), half=False); c.add("black", lathe([(0, .055), (.02, .042), (.06, .020), (.09, .013)], q.n(14, 6), (0, F + .23, wz + .08), (0, 1, -.15), ang=1.), half=False); c.add("chrome", tube([(0, F + .30, wz + .07), (0, F + .37, wz + .055)], .006, 6), half=False); c.add("black", lathe([(-.022, .0005), (-.014, .017), (.004, .023), (.018, .018), (.026, .0005)], q.n(14, 6), (0, F + .39, wz + .05), (0, 1, -.15), ang=1.), half=False); c.add("black", tube([(.03, F + .22, wz - .30), (.03, F + .29, wz - .12), (.03, F + .305, wz - .05)], .013, 7), half=False)
    for s in seats: seat(c, *s[0], **s[1])
    steering(c, C, d.get("wheelkind", "new3")); pedals(c, C, True)
def trim(c, d, z0, z1, piece, X=None, y0=None, y1=None, crankz=None, kind="cloth"):
    """a door's inside: plastic with a cloth middle, armrest, handle, window crank; X: how far out"""
    q = c.q; X = d.inw if X is None else X; F = c.info["driver"]["floor"]; z0, z1 = min(z0, z1), max(z0, z1); y0, y1 = y0 or F + .015, y1 or d.belt - .012; zz = np.linspace(z0, z1, q.n(6, 3)); h = y1 - y0; prof = [(0, 0), (.03, -.006), (.30, -.008), (.31, -.030), (.40, -.052), (.46, -.056), (.49, -.050), (.50, -.018), (.54, -.012), (.88, -.010), (.97, -.004), (1, .030)]; x = lambda t, z: X + 0. ; G = lambda a, b: grid(A([[(x(t, z) + o, y0 + t * h, z) for z in zz] for t, o in prof[a:b]]), flip=True); c.add("plastic", G(0, 8), piece); c.add(kind, G(7, 10), piece); c.add("plastic", G(9, 12), piece)
    if q.small and crankz is not None: crank(c, X - .010, y0 + h * .26, crankz, 2.4); p = A([X - .012, y0 + h * .68, z1 - .20]); c.add("black", rbox((.012, .045, .10), .005, seg=1, at=p), piece); c.add("chrome", rbox((.010, .016, .065), .004, seg=1, at=p + [-.008, .002, 0]), piece)
def lampbox(c, m, S, d=.055, wall="black", back_="reflector", down=(0, 0, -1), cover="cover"):
    """the clear cover of a lamp unit and the bright box behind it"""
    c.add(cover, M(m.V - m.N * .002, m.N, m.T)); D = unit(A(down, float)); i = M(m.V + D * d - m.N * .004, m.N, m.T); c.add(back_, i); e = rim(M(m.V - m.N * .004, m.N, m.T), .001, d, 1, down=down); n = len(m.T); w = e.use(np.arange(len(e.T)) >= n); c.add(wall, M(w.V, -w.N, w.T[:, ::-1]))
def bowl(c, x, y, z, r, tip=0.):
    """a round reflector with its bulb, in a lamp unit"""
    q = c.q; n = q.n(28, 10); Z = (0, 0, 1); c.add("chrome", lathe([(-.03, r + .004), (.002, r + .004), (.004, r + .001), (.002, r - .002)], n, (x, y, z), Z)); c.add("mirror", lathe([(-.055 * (1 - (t / r) ** 2), max(t, .0005)) for t in np.linspace(r, 0, q.n(6, 3))], n, (x, y, z), Z, ang=1.)); c.add("bulb", lathe([(-.05, .010), (-.022, .010), (-.014, .006), (-.012, .0005)], q.n(12, 5), (x, y, z), Z))
def fog(c, S, x, y, r, dz=.03, lit=True):
    """a round fog lamp (or its blank) in a tube of black plastic, set back into the bumper"""
    q = c.q; n = q.n(24, 10); z = S.front([(x, y)])[0, 2]; p, Z = (x, y, z), (0, 0, 1); c.add("black", lathe([(-.075, r - .003), (-dz, r - .002), (-.004, r + .006), (.003, r + .010), (.001, r + .016)], n, p, Z, ang=.6).dear(6.))
    if lit: c.add("reflector", lathe([(-dz - .035 * (1 - (t / r) ** 2), max(t, .0005)) for t in np.linspace(r * .98, 0, q.n(5, 3))], n, p, Z, ang=1.).dear(4.)); c.add("cover", lathe([(-dz + .008 * (1 - (t / r) ** 2), max(t, .0005)) for t in np.linspace(r * .99, 0, q.n(5, 3))], n, p, Z, ang=1.).dear(4.)); c.add("bulb", lathe([(-dz - .03, .007), (-dz - .012, .006), (-dz - .008, .0005)], 7, p, Z))
    else: c.add("black", lathe([(-dz, r), (-dz, .0005)], n, p, Z).dear(4.))
def mirror_(c, at, w=.19, h=.115, kind="paint", foot=(-.055, -.03, .03)):
    """an outside mirror in its shell"""
    q = c.q; p = A(at, float)
    def wp(v): o = v.copy(); t = v[:, 2] / .045; o[:, 0] *= 1 - .10 * np.maximum(t, 0); o[:, 1] *= 1 - .14 * np.maximum(t, 0); o[:, 2] += .02 * (1 - (v[:, 0] / (w / 2)) ** 2) * (t > 0); return o
    c.add(kind, rbox((w, h, .09), .034, (3, 2, 1), q.n(3, 1), wp, p, .9).dear(2.), "door"); a = outline([(-w / 2 + .012, -h / 2 + .012), (w / 2 - .012, -h / 2 + .012), (w / 2 - .012, h / 2 - .012), (-w / 2 + .012, h / 2 - .012)], .028, 4); v, f = flat(a); c.add("mirror", M(np.c_[-v[:, 0], v[:, 1], v[:, 0] * 0 - .0462] + p, np.broadcast_to([0, 0, -1.], (len(v), 3)), f).dear(5.), "door"); c.add("black", rbox((.07, .045, .05), .014, seg=q.n(2, 1), at=p + [-w / 2 - .012, foot[1], .01]), "door")
def handle(c, S, z, y, piece, w=.15, kind="paint", bright=False):
    """a door handle: a black dish with round ends, a bar over it, the lock's button"""
    q = c.q; e = S.side([(z - w / 2, y), (z, y), (z + w / 2, y)]); n = S.normal(e); p = e[1] + n[1] * .0004; t = unit(e[0] - e[2]); u = np.cross(n[1], t); u = u if u[1] > 0 else -u; r = np.cross(u, n[1]); o = outline([(-w / 2, -.019), (w / 2, -.019), (w / 2, .019), (-w / 2, .019)], .017, 4 if q.k > .8 else 2)
    c.add("black", plate(o, .004, p, r, u, .0016), piece); c.add("dark", plate(o * [.78, .52], .0008, p + n[1] * .0042 - u * .004, r, u, .0004).lies(), piece)
    g = [p + r * a + n[1] * h + u * .005 for a, h in ((-w * .42, .004), (-w * .34, .016), (0, .021), (w * .34, .016), (w * .42, .004))]; c.add("chrome" if bright else kind, sweep(g, circle(.0095, q.n(8, 5), ry=.0055), u, ang=1.2), piece); c.add("steel", lathe([(0, .0075), (.0025, .007), (.003, .0005)], q.n(12, 5), p + r * (w / 2 + .022) * (1 if r[2] > 0 else -1) + n[1] * .0004, n[1]), piece)
def cabin(c, d, S, zf_, zr_, sides=()):
    """what hangs under the roof of a closed car: the lining with its seams (their dark lines: paint.ts), a lamp, handles, two visors; `sides`: (z, both sides or only the passenger's) for the handles"""
    q = c.q; fine = q.k > .8; zz = np.linspace(zf_, zr_, 13 if fine else 7); yy = lambda x, z: S.top(np.c_[np.maximum(x, 1e-6), z])[:, 1]; w = np.array([S.side([(z, d.roof(z) - .085)])[0, 0] - .035 for z in zz]); t = np.r_[0, .3, .55, .75, .88, .96, 1.] if fine else np.r_[0, .45, .8, 1.]
    P = np.stack([np.c_[w * k, yy(w * k * .97, zz) - .034 - .016 * k ** 6, zz] for k in t]); c.add("lining", grid(P, flip=bool(zz[0] < zz[-1]) ^ True).dear(4.))
    z = c.info["mirror"][2] - .30; y = yy(np.zeros(1), np.array([z]))[0] - .036; c.add("plastic", rbox((.155, .022, .075), .009, (1, 1, 1), q.n(2, 1), at=(0, y - .009, z)), half=False); c.add("clear", rbox((.105, .014, .052), .006, seg=q.n(2, 1), at=(.012, y - .020, z)), half=False)
    for z, both_ in sides:
        x = S.side([(z, d.roof(z) - .085)])[0, 0] - .050; y = d.roof(z) - .092; p = smooth([(x, y, z + .085), (x - .024, y - .016, z + .072), (x - .034, y - .024, z + .03), (x - .034, y - .024, z - .03), (x - .024, y - .016, z - .072), (x, y, z - .085)], .024 if fine else .045); h = sweep(p, circle(.0095, q.n(8, 5), ry=.007), (0, 1, 0), ang=1.2); c.add("plastic", h if both_ else h.mirror(), half=both_)
def visors(c, S, at, w=.36, h=.135, kind="visor", tilt=None, x=.32, roll=0.):
    """two sun visors folded up under the roof: stuffed boards with a sewn edge, on their rods"""
    q = c.q; y, z, a = at
    def soft(p): o = p.copy(); u, v = np.abs(p[:, 0]) / w * 2, np.abs(p[:, 1]) / h * 2; o[:, 2] *= 1 - .45 * np.maximum(u ** 6, v ** 6); o[:, 0] *= 1 - .05 * v ** 4; return o
    T = rot([0, 0, 1], -roll) @ rot([1, 0, 0], a); b = rbox((w, h, .021), .010, (4, 2, 1) if q.k > .8 else (2, 1, 1), q.n(2, 1), soft, ang=.9); c.add(kind, b.turn(T).move([x, y, z]).dear(16.)); e = T @ A([0, h / 2 - .004, -.002]); r_ = T @ A([0, 0, 1.]); r_ = r_ if r_[1] > 0 else -r_; a_, b_ = [A([x, y, z]) + e + T @ A([s_ * (w / 2 + .010), 0, 0]) for s_ in (-1, 1)]; c.add(kind, tube([a_ + [-.004, 0, 0], b_], .0042, q.n(6, 4))); [c.add(kind, rbox((.020, .034, .026), .006, seg=q.n(2, 1), at=p_ + r_ * .012).dear(6.)) for p_ in (a_ - [.004, 0, 0], b_ + [.004, 0, 0]) if roll]
    if q.small: f_ = outline([(-w / 2 + .012, -h / 2 + .010), (w / 2 - .012, -h / 2 + .010), (w / 2 - .012, h / 2 - .014), (-w / 2 + .012, h / 2 - .014)], .012, 2); [c.add("plastic", tube(np.c_[soft(np.c_[f_, np.full(len(f_), .0103)])[:, :2], np.full(len(f_), sg_ * .0098)], .0011, 3, closed=True, up=(0, 0, 1)).turn(T).move([x, y, z]).dear(PC)) for sg_ in (1, -1)] # (sewn all round)
