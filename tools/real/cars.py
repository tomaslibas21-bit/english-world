"""The town's cars, modelled and packed: python3 cars.py show NAME OUT.jpg [clay|zebra|paint] VIEW ...; python3 cars.py pack OUT_DIR [NAME ...]
Each car is a function that adds its parts to a Car. Shapes of our own: the marque is Garza (a heron), none of them a real make."""
import numpy as np, sys, os, json, gzip
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cars_kit import *
from cars_parts import *

# ---- the convertible: an open car of the early sixties
def convertible(q=FINE):
    c = Car("convertible", q); R, zf, zr = .335, 1.36, -1.36
    C = c.info = dict(driver=dict(hip=[.4, .56, -.28], lean=.36, floor=.27), passenger=dict(hip=[-.4, .56, -.28], lean=.36, floor=.27), back=[dict(hip=[.36, .58, -1.0], lean=.3, floor=.29), dict(hip=[-.36, .58, -1.0], lean=.3, floor=.29)], wheel=dict(at=[.4, .955, .14], r=.2, tilt=.52, rim=.013), gas=[.29, .4, .62], rest=[-.4, .38, .6], door=[.82, .93, -.2], mirror=[0, 1.315, .40])
    P = line((-2.2, .795), (-1.36, .872), (-.3, .895), (.6, .893), (1.36, .872), (2.2, .80)); ys = line((-2.2, .852), (-1.36, .826), (0, .803), (1.36, .785), (2.2, .762)); yb = line((-2.2, .93), (-1.7, .945), (-1.1, .943), (0, .934), (.75, .924), (1.4, .875), (2.2, .80)); hc = line((-2.2, .885), (-1.75, .945), (-1.3, .965), (0, .96), (.72, .972), (1.36, .915), (1.8, .862), (2.2, .795)); lo = line((2.2, .30), (1.75, .262), (.9, .205), (-.9, .205), (-1.75, .285), (-2.2, .36))
    sec = crisp((-.30, .186, .01), (0, 0, .007), (.045, .0165, .022), (.20, .012, .08), (.345, .000, .030), (.385, .005, .009), (.50, .032, .03), (.62, .080, .03)); nose = line((.2, -.12), (.32, -.055), (.42, -.018), (.55, 0), (.7, .010), (.85, .012)); tail = line((.2, .15), (.32, .07), (.45, .02), (.6, 0), (.8, -.012), (.95, -.02))
    def f(x, y, z):
        u = ys(z) - y; flare = sum(arched(dict(flare=(.013, .075), lip=.007), np.hypot(z - w, y - R), r) for w, r in ((zf, .378), (zr, .372))) * ss(.2, .3, y)
        side = x - (P(z) - sec(u) + flare)
        top = y - (yb(z) + (hc(z) - yb(z)) * (1 - (x / .74) ** 2) + .010 * np.exp(-((x - .765) / .045) ** 2) + .009 * np.exp(-(x / .045) ** 2) * ss(.7, 1.1, z) + .008 * ss(.565, .535, x) * ss(.75, 1.1, z))
        fr = z - (2.158 - .045 * (x / .8) ** 2 + nose(y)); bk = -z - (2.150 - .05 * (x / .8) ** 2 - tail(y))
        b = smax(smax(side, fr, .10), bk, .07); b = smax(b, top, .034); b = smax(b, lo(z) - y, .05)
        # the front wings end in the round tubs of the headlamps, the back ones in those of the tail lamps
        h = smax(np.hypot(x - .672, y - .662) - .118 - .02 * ss(2.1, 1.6, z), z - 2.176, .03); h = np.maximum(h, 1.5 - z); t = np.maximum(smax(np.hypot((x - .715) * 1.05, (y - .775) * .85) - .083, -2.182 - z, .02), z + 1.7); return smin(smin(b, h, .05), t, .04)
    S = Surf(f); c.S = S
    m = shell(S, (.42, -1.85), (.62, .62, 1.85), np.r_[np.linspace(0, .62, 8), .7, .78, .86, .94], np.r_[.12, .2, .28, .36, .43, .5, .57, .64, .71, .78, .84, .9, 1.0], np.r_[-2.3, -2.2, -2.1, -2.0, np.linspace(-1.9, 1.9, 38), 2.0, 2.1, 2.2, 2.3]); m = score(m, S, *[lambda p, u=u: ys(p[:, 2]) - p[:, 1] - u for u in (0, .385)], *[lambda p, w=w, r=r: np.where(p[:, 1] > .12, np.hypot(p[:, 2] - w, p[:, 1] - R) - r - LIP, .3) for w, r in ((zf, .378), (zr, .372))]); m = refine(m, S, lambda p: np.where((np.abs(np.hypot(p[:, 0] - .672, p[:, 1] - .662) - .15) < .05) & (p[:, 2] > 1.75) | (np.abs(np.hypot(p[:, 0] - .715, p[:, 1] - .775) - .11) < .04) & (p[:, 2] < -1.85), .034 / q.k ** .6, 9.)); m = refine(m, S, q.L * 1.5, q.tol, q.turn, bend=q.bend)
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
        o = rim(calm(p, q.tol * .25), .0018, .014, 1, .010 * (n == 'rest'), also=lambda x: ~lip(x)); o = rim(o, .012, .05, 3, 0, also=lambda x: lip(x) & (x[:, 1] > .85), down=(0, -1, 0)) if n in ("door", "rest", "wing") else o; c.add("paint" if n == "rest" else n, o, "door" if n == "door" else "body")
    for w, r in ((zf, .396), (zr, .390)): well(c, S, w, R + .004, r, .40)
    if DEBUG: print("shell", sum(len(m.T) for k, m, *_ in c.parts if k == "paint"))
    # ---- wheels
    wheel(c, R, .192, .165, "white", [(.742, zf), (.742, zr)])
    # ---- the face: lamps, grille, bumper
    headlamp(c, .672, .662, 2.172, .088, .022); lamp(c, "amber", .672, .502, S.front([(.672, .502)])[0, 2] + .002, .026, .026, .014)
    g = [p for p in GR if p[0] > -.9]; e = even(np.r_[[(0, .515)], g, [(0, .705)]], .03); e[[0, -1], 0] = 0; c.add("chrome", strip(S, S.front(e), .019, .010))
    p = S.front([(1e-6, .742)])[0]; T4 = look(S.normal(p[None])[0]); c.add("chrome", lathe([(-.01, .036), (.004, .036), (.009, .031), (.009, .027)], q.n(26, 10), axis=(0, 0, 1)).turn(T4).move(p), half=False); c.add("sheet", M(*disc(.0275, .0085, "emblem", q.n(20, 8))).turn(T4).move(p), half=False); z = np.linspace(1.12, 1.98, q.n(12, 5)); c.add("chrome", strip(S, S.top(np.c_[z * 0 + 1e-6, z]), .014, .009, 5, taper=2.2), half=False)
    for y in np.linspace(.545, .678, 5): x1 = np.interp(y, [.515, .60, .69, .705], [.425, .502, .485, .47]); x = np.linspace(x1, 0, q.n(9, 3)); p = np.c_[x, np.full(len(x), y), S.front(np.c_[x * .9, np.full(len(x), .73)])[:, 2] - .022]; c.add("chrome", sweep(p, [(-.012, -.0045), (.004, -.0035), (.008, 0), (.004, .0035), (-.012, .0045)], (0, 1, 0), ang=.7))
    if q.small: [c.add("black", slab((.003, .185, .03), (x, .61, 2.095 - .05 * x * x)), half=x > 0) for x in np.linspace(0, .46, 11)]
    c.add("dark", grid(A([[(x, y, 2.06 - .04 * x * x) for x in (0, .3, .56)] for y in (.48, .74)]), flip=True)); c.add("dark", grid(A([[(.545, y, z) for z in (2.03, 2.13)] for y in (.48, .74)]), flip=True)); c.add("dark", grid(A([[(x, y, z) for x in (0, .3, .55)] for y, z in ((.505, 2.05), (.505, 2.13))]))); c.add("dark", grid(A([[(x, y, z) for x in (0, .3, .55)] for y, z in ((.715, 2.13), (.715, 2.05))])))
    C_ = [(-.004, -.052), (.018, -.050), (.031, -.030), (.035, 0), (.031, .030), (.018, .050), (-.004, .052), (-.002, .044), (.016, .026), (.019, 0), (.016, -.026), (-.002, -.044)]
    fb = smooth([(.880, .405, 1.80), (.886, .405, 1.93), (.868, .405, 2.06), (.80, .405, 2.15), (.62, .405, 2.195), (.3, .405, 2.222), (.05, .405, 2.227), (0, .405, 2.227)], .05 / q.k); fb[-1, 0] = 0; fb[-2, 2] = fb[-1, 2]; c.add("chrome", sweep(fb, C_, ang=.7))
    rb = smooth([(.880, .468, -1.80), (.884, .468, -1.95), (.862, .468, -2.08), (.79, .468, -2.165), (.62, .468, -2.205), (.3, .468, -2.23), (.05, .468, -2.236), (0, .468, -2.236)], .05 / q.k)[::-1]; rb[0, 0] = 0; rb[1, 2] = rb[0, 2]; c.add("chrome", sweep(rb, C_, ang=.7))
    for z, y, s in ((2.232, .41, 1), (-2.240, .472, -1)):
        def ov(p): o = p.copy(); t = p[:, 1] / .075; o[:, 2] += s * (.012 - .030 * t * t); o[:, 0] *= 1 - .22 * t * t; return o
        c.add("chrome", rbox((.046, .15, .042), .017, (1, q.n(4), 1), q.n(2, 1), ov, (.36, y, z), .9)); c.add("dark", rbox((.05, .04, .16), .004, seg=1, at=(.40, y - .005, z - s * .10)))
    number(c, (0, .345, 2.268), (1, 0, 0), (0, 1, .03)); number(c, (0, .675, S.front([(0, .675)], -1)[0, 2] - .012), (-1, 0, 0), (0, 1, .02)); c.add("chrome", rbox((.10, .024, .035), .009, seg=q.n(2, 1), at=(0, .772, S.front([(0, .772)], -1)[0, 2] - .010)), half=False)
    lamp(c, "tail", .715, .775, -2.180, .057, .072, .030, -1, .011); lamp(c, "clear", .60, .625, S.front([(.60, .625)], -1)[0, 2] - .001, .026, .026, .012, -1, .006)
    # ---- bright lines along it, handle, mirror, badges
    for a, b, pc in ((1.98, .628, "body"), (.619, -.544, "door"), (-.553, -2.04, "body")): z = np.linspace(a, b, max(3, int(abs(a - b) / .07 * q.k))); k = np.clip(np.minimum((2.03 - z) / .55, (z + 2.09) / .5), .12, 1) ** .6; p = S.side(np.c_[z, ys(z) - .003]); c.add("chrome", sweep(p, [(.015, -.003), (.0145, .003), (.009, .0085), (0, .0105), (-.009, .0085), (-.0145, .003), (-.015, -.003)] if q.k > .8 else [(.015, -.003), (.010, .007), (0, .0105), (-.010, .007), (-.015, -.003)], S.normal(p), size=np.c_[k, .4 + .6 * k], ang=1.1).lies(), pc)
    z = np.linspace(.94, -.94, q.n(26, 6)); c.add("chrome", strip(S, S.side(np.c_[z, z * 0 + .262]), .016, .004, 5, taper=1.5))
    hx = S.side([(-.435, .738), (-.285, .738)]); n = S.normal(hx); c.add("chrome", sweep(np.r_[[hx[0] + n[0] * .001], [hx[0] + n[0] * .024 + [0, 0, .012]], [hx.mean(0) + n[0] * .029], [hx[1] + n[1] * .024 - [0, 0, .012]], [hx[1] + n[1] * .001]], circle(.0135, 8, ry=.0080), (0, 1, 0), ang=1.2).dear(3.), "door"); [c.add("chrome", lathe([(-.002, .017), (.004, .015), (.006, .0005)], q.n(14), p, k), "door") for p, k in zip(hx, n)]; lk = S.side([(-.36, .690)]); ln = S.normal(lk)[0]; c.add("chrome", lathe([(-.002, .0125), (.003, .0115), (.0045, .008), (.0035, .0005)], q.n(14, 8), lk[0], ln).dear(4.), "door"); c.add("dark", rbox((.0015, .010, .0022), .0004, seg=1, at=lk[0] + ln * .0045).dear(6.), "door") # (the lock below the handle)
    mp = A([.845, .925, .50]); hd = A([.905, 1.035, .47]); c.add("chrome", tube([mp, lerp(mp, hd, .5) + [-.004, 0, 0], hd + [0, -.03, .006]], .0065, 7), "door"); c.add("chrome", lathe([(-.008, .020), (.004, .017), (.008, .008)], q.n(14), mp, (.2, 1, 0)), "door"); T3 = rot([0, 1, 0], -.12); c.add("chrome", lathe([(0, .0005), (.006, .030), (.016, .048), (.028, .055), (.034, .054), (.0335, .051)], q.n(28), axis=(0, 0, -1), ang=.8).turn(T3).move(hd + [0, 0, .012]).dear(6.), "door"); c.add("mirror", M(*disc(.051, 0, "emblem", q.n(24))[:3]).turn(rot([0, 1, 0], np.pi)).move([0, 0, -.033]).turn(T3).move(hd + [0, 0, .012]).dear(30.), "door")
    c.add("chrome", tube(np.r_[[(-.79, .905, .98)], [(-.795, .93, .975)], [(-.81, 1.62, .80)]], .0024, 5), half=False); c.add("chrome", lathe([(-.006, .012), (.012, .010), (.022, .004)], 10, (-.79, .90, .98), (0, 1, 0)), half=False)
    # ---- the windscreen in its frame
    def ws(u, v): y0 = .952 - .012 * u * u; z = lerp(.712 - .135 * np.abs(u) ** 2.4, .452 - .10 * np.abs(u) ** 2.4, v); return np.stack([u * lerp(.752, .668, v), lerp(y0, 1.388, v), z + .022 * np.sin(np.pi * v)], -1)
    u, v = np.meshgrid(np.linspace(0, .985, q.n(12, 4)), np.linspace(.015, .985, q.n(7, 3)), indexing="ij"); G = grid(ws(u, v)); nrm = grid(ws(*np.meshgrid(np.linspace(-1, 1, 25), np.linspace(0, 1, 9), indexing="ij"))); c.add("glass", G if G.N[0, 2] > 0 else G.flip())
    t = np.r_[[(u, 0.) for u in np.linspace(0, 1, q.n(12, 4))], [(1., v) for v in np.linspace(0, 1, q.n(9, 3))[1:]], [(u, 1.) for u in np.linspace(1, 0, q.n(12, 4))[1:]]]; p = ws(t[:, 0], t[:, 1]); K = len(p) - q.n(12, 4) + 1; k = q.n(12, 4); e = 1e-3; fn = unit(np.cross(ws(t[:, 0] + e, t[:, 1]) - ws(t[:, 0] - e, t[:, 1]), ws(t[:, 0], t[:, 1] + e) - ws(t[:, 0], t[:, 1] - e)))
    fr = [(-.011, -.012), (.007, -.012), (.011, -.006), (.011, .008), (.006, .013), (-.007, .013), (-.011, .008)]; c.add("chrome", sweep(p[k - 1:], fr, fn[k - 1:], ang=.7)); c.add("rubber", sweep(p[:k], [(-.014, -.014), (.012, -.014), (.014, 0), (.010, .010), (-.010, .010), (-.014, 0)], fn[:k], ang=.7))
    po = ws(A([1.]), A([0.]))[0]; c.add("chrome", rbox((.034, .03, .06), .010, seg=q.n(2, 1), at=po + [.002, -.010, .0]))
    for s in (1, -1): # wipers, sun visors
        a = A([.10 + .24 * (s > 0) - .30 * (s < 0) * 1.0, 0, 0]); x0 = .16 if s > 0 else -.46; b = A([x0, .972, .735]); tip = ws(A([(x0 + .30) / .74]), A([.20]))[0] + [0, .006, .010]; mid = lerp(b, tip, .55) + [0, .022, .012]; c.add("chrome", lathe([(-.02, .011), (.010, .009), (.014, .0005)], 10, b, (0, .85, .5)), half=False); c.add("chrome", tube([b + [0, .006, .006], mid, tip], .0032, 5), half=False); q0, q1 = [ws(A([(x0 + w) / .74]), A([h]))[0] + [0, .005, .009] for w, h in ((.08, .06), (.44, .27))]; c.add("rubber", sweep([q0, (q0 + q1) / 2 + [0, 0, .004], q1], [(-.0025, -.004), (.0025, -.004), (.001, .004), (-.001, .004)], (0, .5, .85)), half=False)
    visors(c, S, (1.372, .325, np.pi / 2 - .10), w=.44, h=.125, x=.335)
    mx, my, mz = C["mirror"]; c.add("chrome", tube([(0, 1.386, .448), (0, my + .02, mz + .015)], .0055, 6), half=False); inner_mirror(c, my, mz, .215, .058, "chrome"); rosary(c, 0, my - .024, mz + .004)
    c.add("sheet", patch(S, "front", (.24, .815, .50, .815 + .26 * .31), (7, 4), .0040, flipped("script"), -1), half=False); lettering(c, S, "script", (1.02, .690, .76, .690 + .26 * .31), "body", (6, 3))
    # ---- inside
    F = .268; rows = [(-1.22, .30), (-.70, .29), (-.66, F), (.44, F), (.50, F + .004), (.64, .395), (.78, .60), (.80, .93)]; xs = [0, .055, .10, .125, .16, .45, .738, .741]; tun = lambda x, z: .05 * (x > .74) + .115 * ss(.135, .085, x) * ss(-1.2, -1.0, z) * (1 + .5 * ss(.2, .5, z)) * ss(.8, .66, z); c.add("carpet", grid(A([[(x, y + tun(x, z), z) for x in xs] for z, y in rows])))
    X = .742
    def card(z0, z1, pc, nz):
        n = 2 * int(round((z1 - z0) / .085)) if q.small else 3; zz = np.linspace(z0, z1, n + 1); yy = [.285, .33, .52, .535, .55, .72, .735, .75, .90, .915]; dx = [0, -.004, -.006, 0, -.008, -.010, -.003, -.012, -.012, .006]; c.add("seat", grid(A([[(X + d + (.007 * (i % 2) if .54 < y < .73 and q.small else 0), y, z) for i, z in enumerate(zz)] for y, d in zip(yy, dx)]), flip=True), pc)
        for y in (.535, .735): c.add("chrome", sweep([(X - .006, y, z0 + .004), (X - .006, y, z1 - .004)], [(-.004, 0), (0, -.005), (.004, 0), (0, .005)], (1, 0, 0), ang=1.2), pc)
    card(-.549, .575, "door", 7); card(-1.27, -.551, "body", 5); c.add("carpet", grid(A([[(X - .001, y, z) for z in (.55, .68, .82)] for y in (.24, .60, .93)]), flip=True))
    def arm(p): o = p.copy(); o[:, 1] += .012 * np.sin((p[:, 2] / .3 + .5) * np.pi); return o
    c.add("seat", rbox((.055, .05, .30), .020, (1, 1, 3), q.n(2, 1), arm, (X - .032, .655, -.12), .9), "door"); crank(c, X - .013, .62, .30); hp = A([X - .012, .79, .14]); c.add("chrome", lathe([(0, .020), (.006, .018), (.010, .006)], q.n(16), hp, (-1, 0, 0)), "door"); c.add("chrome", sweep([hp + [-.008, 0, 0], hp + [-.022, .004, -.03], hp + [-.024, .006, -.085]], circle(.008, 8, ry=.0045), (-1, 0, 0), ang=1.2), "door")
    seat(c, C["driver"], .54); seat(c, C["passenger"], .54); seat(c, dict(hip=[0, .58, -1.0], lean=.3), 1.38, .50, 16, base=.29)
    # the dashboard: painted metal under a stuffed brow
    xs = np.r_[np.linspace(0, .70, q.n(8, 3)), .742]; under_ = lambda x, y, z: y if z < .6 else min(y, S.top([(max(x, 1e-6), z)])[0, 1] - .009); D0 = lambda sec: grid(A([[(x, under_(x, y - .02 * (x / .74) ** 2, z - .05 * (x / .74) ** 2), z - .05 * (x / .74) ** 2) for x in xs] for z, y in sec]), flip=True); c.add("black", D0([(.72, .952), (.66, .958), (.56, .955), (.485, .943), (.462, .930), (.455, .915), (.460, .900), (.475, .893)])); c.add("dash", D0([(.475, .893), (.482, .885), (.486, .86), (.494, .80), (.505, .765), (.52, .750), (.56, .745), (.72, .745)])); c.add("chrome", tube([(x, .884 - .02 * (x / .74) ** 2, .480 - .05 * (x / .74) ** 2) for x in xs], .004, 6))
    pod = rbox((.36, .125, .06), .028, (3, 1, 1), q.n(3, 1), at=(.40, .832, .478), ang=.9); c.add("dash", pod, half=False); tip = -.08
    gauge(c, "speedo", .40, .834, .447, .050, tip); gauge(c, "gauge1", .505, .832, .447, .034, tip); gauge(c, "gauge2", .295, .832, .447, .034, tip)
    c.add("chrome", rbox((.19, .062, .012), .005, seg=q.n(2, 1), at=(0, .825, .487)), half=False); c.add("sheet", board("radio", .175, .05, (0, .825, .4805), (-1, 0, 0)), half=False); [c.add("chrome", lathe([(0, .010), (.012, .009), (.014, .0005)], q.n(12), (x, .825, .481), (0, 0, -1)), half=False) for x in (-.078, .078, .165, -.165)]
    c.add("dash", rbox((.30, .085, .010), .004, seg=1, at=(-.42, .822, .476)).turn(rot([0, 1, 0], -.077), (-.42, .82, .476)).turn(rot([1, 0, 0], -.12), (-.42, .82, .476)), half=False); c.add("chrome", lathe([(0, .012), (.010, .010), (.013, .0005)], q.n(12), (-.42, .850, .470), (0, 0, -1)), half=False)
    steering(c, C); pedals(c, C); c.add("chrome", tube(smooth([(0, .38, .30), (0, .50, .27), (0, .635, .20)], .05), .006, 7), half=False); c.add("black", lathe([(-.018, .0005), (-.012, .015), (.004, .021), (.016, .016), (.022, .0005)], q.n(16), (0, .648, .193), (0, 1, -.2), ang=1.), half=False); c.add("black", lathe([(0, .055), (.015, .040), (.05, .018), (.07, .012)], q.n(18), (0, .378, .30), (0, 1, -.1), ang=1.), half=False)
    # the folded top under its cover
    pt = smooth([(.755, .945, -1.02), (.750, .95, -1.22), (.70, .962, -1.37), (.52, .968, -1.435), (.2, .972, -1.45), (0, .972, -1.45)], .05 / q.k); pt[-1, 0] = 0; pt[-2, 2] = pt[-1, 2]; s = np.linspace(0, 1, len(pt)); at = np.argmin(np.abs(pt[:, 0] - .33)); w = np.c_[lerp(.25, 1, ss(0, .3, s)), lerp(.18, 1, ss(0, .32, s)) * (1 - .15 * np.exp(-((pt[:, 0] - .33) / .045) ** 2) * (s > .5))]; a = np.linspace(0, np.pi, q.n(37, 19)); fold = np.abs(np.sin((a - .30) * 2.5)) ** .55; sec = np.c_[np.cos(a) * .128 * (.80 + .22 * fold), -.014 + np.sin(a) ** .7 * (.060 + .050 * fold)]; m = sweep(pt, sec, (0, 1, 0), ring=False, size=w, ang=1.2) # (four layers of cloth over each other, 3 to 5 cm deep between them)
    s_ = np.arctan2(m.V[:, 0], -m.V[:, 2] - .9); up_ = ss(.945, 1.0, m.V[:, 1]); m.V = m.V + m.N * ((np.sin(s_ * 41 + m.V[:, 1] * 30) * .0034 + np.sin(s_ * 17 + 2 + m.V[:, 1] * 55) * .0046 + np.maximum(np.sin(s_ * 67 + m.V[:, 1] * 90) - .55, 0) * .010) * up_)[:, None]; m = creased(m, 1.1)
    c.add("top", m)
    if q.small:
        b = [(w_ * np.cos(a_) * .122, -.010 + np.sin(a_) ** .7 * .104) for w_ in (1,) for a_ in np.linspace(0, np.pi, 9)]
        for i in (at,): d_ = unit(pt[i + 1] - pt[i]); W_ = np.cross((0, 1, 0), d_); P5 = A([pt[i] + W_ * u_ * w[i, 0] + A([0, v_ * w[i, 1], 0]) for u_, v_ in b]); c.add("seat2", sweep(P5, [(-.012, 0), (.012, 0), (.012, .003), (-.012, .003)], unit(P5 - pt[i]), ang=.6)); 
        for i in range(2, len(pt) - 1, 2 if q.k > .8 else 1): d_ = unit(pt[i + 1] - pt[i - 1]); W_ = np.cross((0, 1, 0), d_); p = pt[i] + W_ * .112 * w[i, 0] + A([0, .010, 0]); c.add("chrome", lathe([(0, .0055), (.003, .0045), (.004, .0005)], q.n(8, 5), p, W_ + A([0, .3, 0])))
        # what lies about: a map with dog-ears and sunglasses behind the windscreen, a little saint of plastic
        def ears(P): o = P.copy(); u_, v_ = (P[..., 0] + .43) / .15, (P[..., 2] - .60) / .055; o[..., 1] += .004 + .014 * np.clip(u_ * v_, 0, 1) ** 1.6 + .010 * np.clip(-u_ * v_, 0, 1) ** 2 + .003 * np.abs(np.sin(u_ * 4.7)); return o
        mp_ = board("map", .30, .15, (-.43, .9565, .585), (-1, 0, .10), (.10, 0, 1), (8 if q.k > .8 else 4, 4 if q.k > .8 else 2), ears); mp_ = mp_ if mp_.N[:, 1].mean() > 0 else mp_.flip(); c.add("sheet", mp_, half=False)
        g_ = A([.05, .967, .60]); [c.add("dark", lathe([(-.002, .021), (.002, .020), (.004, .0005)], q.n(14, 7), g_ + [x_, .010, 0], (0, .45, -1)), half=False) for x_ in (-.026, .026)]; c.add("wood", tube([g_ + [-.05, .016, .002], g_ + [0, .020, -.004], g_ + [.05, .016, .002]], .0024, 5), half=False); [c.add("wood", tube([g_ + [x_, .016, .002], g_ + [x_ * .9, .004, .11]], .002, 4), half=False) for x_ in (-.05, .05)]
        c.add("board", lathe([(0, .0005), (0, .015), (.004, .015), (.010, .010), (.045, .013), (.052, .006), (.060, .008), (.068, .007), (.074, .0005)][::-1], q.n(12, 6), (.0, .956, .50), (0, 1, 0), ang=.9).flip(), half=False)
    under(c, zf, zr, .40, .70, R, exhaust=-.42)
    c.info["stands"] = dict(front=zf, back=zr, side=.742, r=R); c.info["size"] = [2.17, .90, 1.40]; return c
# ---- closed cars: one way of cutting them, each with its own lines
FRONT, BACK = lambda z: (lambda p: z - p[:, 2]), lambda z: (lambda p: p[:, 2] - z)
OVER, UNDER = lambda y: (lambda p: y - p[:, 1]), lambda y: (lambda p: p[:, 1] - y)
def both(*f): return lambda p: np.max([g(p) for g in f], 0)
def coach(c, d):
    """cuts a closed body into glass, doors, wings, lids, bumpers and lamps and adds what sits on it"""
    q = c.q; R, zf, zr = d.R, d.zf, d.zr; C = c.info; c.d = d; S, m, n = body(c, d); m = join([m, n]); bl = d.belt; far = lambda p: .45 - p[:, 0] # (the joint of the two is known to `sheets`)
    for w, r in ((zf, d.af), (zr, d.ar)): m = cut(m, inside(arch(w, R + .004, r, d.get("ak", 1.)), "side"), S, both(OVER(0), lambda p: .5 - p[:, 0]))
    if "precut" in d: m = d.precut(m, S)
    # ---- glass: side windows, windscreen, back window
    up = OVER(bl + .008)
    for o, pc in d.windows: D = inside(o, "side"); m = fit(m, D, S); g, m = split(m, both(D, up, far), S); c.add("glass", M(g.V - g.N * .005, g.N, g.T), pc); frames(c, S, o, "side", pc, kind=d.get("seal", "rubber"))
    for o, a, sg in ((d.screen, FRONT(.05), 1), (d.rearwin, BACK(d.zback), -1)):
        D = inside(o, "front"); m = fit(m, D, S); g, m = split(m, both(D, a, up), S); c.add("glass", M(g.V - g.N * .004, g.N, g.T)); own = o[:, 0].min() > 0; o = o[o[:, 0] > -.9]; e = even(o, .05 / max(q.k, .5), True) if own else even([(0, d.mid[sg][0]), *o, (0, d.mid[sg][1])], .05 / max(q.k, .5)); e[[0, -1], 0] *= own; c.add(d.get("seal", "rubber"), strip(S, S.front(e, sg), .017, .0035, 4, closed=own))
    # ---- panels
    fd = d.fdoor; F, m = part(m, inside(outline(fd), "side"), S, also=far); P = [("door", F, "door", {})]; K = None
    if "rdoor" in d: K, m = part(m, inside(outline(d.rdoor), "side"), S, also=far); P.append(("rear", K, "body", {}))
    if "bonnet" in d: # (its front edge is one calm line over lamps and grille, drawn as one sees it from ahead)
        side, back_, front, r = d.bonnet; H = lambda p: np.maximum(smax(np.abs(p[:, 0]) - side(p[:, 2]), front(np.abs(p[:, 0])) - p[:, 1], r), smax(back_(np.abs(p[:, 0])) - p[:, 2], np.abs(p[:, 0]) - side(p[:, 2]), .02)); x, m = part(m, H, S, also=FRONT(zf - .75))
    else: x, m = part(m, inside(d.hood, "top"), S, also=both(OVER(d.hoody), BACK(9) if "hoodz" not in d else FRONT(d.hoodz)))
    P.append(("hood", x, "body", {}))
    if "boot" in d: b = inside(d.boot, "top"); x, m = part(m, lambda p: smax(b(p), d.booty - p[:, 1], .04), S); P.append(("boot", x, "body", {}))
    if "gate" in d: b = inside(d.gate, "front"); x, m = part(m, b, S, also=BACK(d.zback + .02)); P.append(("boot", x, "body", {}))
    fk, bk = along(d.fbump, "side"), along(d.bbump, "side"); N, m = part(m, lambda p: -fk(p), S, also=FRONT(zf + .1)); E, m = part(m, bk, S, also=BACK(zr - .1))
    zw = fd[1][0]; wing, m = part(m, lambda p: zw - p[:, 2], S, also=UNDER(d.yb(zw) + .028)); cowl, m = split(m, both(inside(d.cowl, "top"), OVER(bl - .03), UNDER(d.ws[1] + .11)), S); c.add("black", back(cowl, .006)); c.add("black", cowl.lies()) # (from inside too, or one looks under the bonnet)
    # lamps, grille, air intake: out of the front and the back
    fl = inside(d.flamp, "front"); wing = fit(wing, fl, S); L1, wing = split(wing, both(fl, FRONT(d.zn - d.get("wrap", .34))), S)
    if "amber" in d: amb, L1 = split(L1, lambda p: d.amber - p[:, 0], S); lampbox(c, amb, S, .022, back_="amber", cover="cover") if "sec" in d else c.add("amber", M(amb.V - amb.N * .002, amb.N, amb.T).lies())
    if "bare" not in d: lampbox(c, L1, S, d.get("lampdeep", .06))
    [bowl(c, x, y, S.front([(x, y)])[0, 2] - dz, r) for x, y, r, dz in d.bowls]
    if "grille" in d: g = inside(d.grille, "front"); wing = cut(wing, g, S, FRONT(d.zn - .34));
    if "intake" in d: N = cut(N, inside(d.intake, "front"), S, FRONT(d.zn - .34))
    for x, y, r, lit in d.get("fogs", ()): N = cut(N, inside(ring(x, y, r, n=20), "front"), S, FRONT(d.zn - .34)); fog(c, S, x, y, r, lit=lit)
    if "eye" in d and q.small: x, y, w = d.eye; p = S.front([(x, y)])[0]; n = S.normal(p[None])[0]; e = np.cross((0, 1, 0), n); o = outline([(-w, -w), (w, -w), (w, w), (-w, w)], .008, 3); c.add("dark", plate(o * 1.09, .0006, p, e, np.cross(n, e), .0003).dear(12.), half=False); c.add(d.get("kinds", {}).get("front", "paint"), plate(o, .0014, p, e, np.cross(n, e), .0008).dear(12.), half=False)
    rl = inside(d.rlamp, "front"); lampy = []
    for k, (nm, p, pc, kw) in enumerate(P):
        if nm == "boot": p = fit(p, rl, S); x, p = split(p, both(rl, BACK(-d.zt + .27)), S); lampy.append(x); P[k] = (nm, p, pc, kw)
    m = fit(m, rl, S); x, m = split(m, both(rl, BACK(-d.zt + .27)), S); lampy.append(x)
    for x in lampy:
        for nm, y0, y1, x0, x1 in d.rparts: o, x = split(x, both(OVER(y0), UNDER(y1), lambda p: x0 - p[:, 0], lambda p: p[:, 0] - x1), S); c.add(nm, rim(M(o.V - o.N * .001, o.N, o.T), .002, .02, 1).lies())
    if "apart" in d: x, m = part(m, lambda p: p[:, 2] - d.apart, S, .008); P.append(("bed", x, "body", {}))
    if "spoiler" in d: x, N = split(N, UNDER(d.spoiler), S); P.append(("lip", x, "body", {}))
    if "spoiler" in d: x, E = split(E, UNDER(d.get("diffuser", d.spoiler)), S); P.append(("lip", x, "body", {}))
    if "pillar" in d: # (the post between the side windows, in black: the glass runs on from door to door)
        a, b = d.pillar; o = lambda p: both(OVER(bl + .022), lambda q_: q_[:, 2] - a, lambda q_: b - q_[:, 2], UNDER(d.pillartop), far)(p); P = [e for nm, p, pc, kw in P for e in ([(nm, split(p, o, S)[1], pc, kw), ("post", split(p, o, S)[0], pc, dict(under=True))] if nm in ("door", "rear") else [(nm, p, pc, kw)])]; x, m = split(m, o, S); P.append(("post", x, "body", dict(flange=.010)))
    P += [("front", N, "body", dict(flange=.012)), ("back_", E, "body", dict(flange=.012)), ("wing", wing, "body", {}), ("rest", m, "body", dict(flange=.010))]; near = inside(outline(fd), "side"); hole = lambda x: (np.abs(near(x)) < .012) & (x[:, 1] < bl - .012)
    KD = dict(lip="black", post="black") | d.get("kinds", {}); kind = lambda n: KD.get(n, n if n in ("door", "hood", "boot", "wing") else "paint")
    near2 = inside(outline(d.rdoor), "side") if K is not None else near; beside = lambda x: (np.minimum(np.abs(near(x)), np.abs(near2(x))) < .012) & (x[:, 0] > .3) # (a ledge behind the doors' edges, or one sees daylight there)
    # (where one piece of a sheet only changes its colour there is no edge)
    a_, b_ = d.get("pillar", (9, 9)); on = lambda x: (("pillar" in d) & (x[:, 0] > .45) & (np.minimum(np.minimum(np.abs(x[:, 2] - a_), np.abs(x[:, 2] - b_)), np.minimum(np.abs(x[:, 1] - bl - .022), np.abs(x[:, 1] - d.get("pillartop", 9)))) < 8e-4)) | (("spoiler" in d) & (np.minimum(np.abs(x[:, 1] - d.get("spoiler", 9)), np.abs(x[:, 1] - d.get("diffuser", d.get("spoiler", 9)))) < 8e-4))
    for nm, p, pc, kw in P: kw = dict(kw); kw.pop("under", 0); sheets(c, d, kind(nm), p, pc, under=beside if nm in ("rear", "rest", "post") and pc == "body" else None, skip=on, **kw)
    # the doors' depth, the openings' depth, the lining of roof and pillars
    def wall(p, e, kind, pc, w):
        if WHOLE[0]: return
        u, o, pos = rims(p, e); a = p.V[u] + o * .0018 - p.N[u] * .0158; k = len(u); c.add(kind, M(np.r_[a, a - [w, 0, 0]], np.r_[o, o], np.r_[np.c_[pos[e[:, 0]], pos[e[:, 0]] + k, pos[e[:, 1]]], np.c_[pos[e[:, 1]], pos[e[:, 0]] + k, pos[e[:, 1]] + k]], np.tile([[.9, 0]], (2 * k, 1))), pc)
    for p, pc in ((F, "door"), (K, "body")):
        if p is not None: p = calm(p, q.tol * .25); wall(p, border(p, lambda x: x[:, 1] < bl - .015), "paint", pc, .075)
    p = calm(m, q.tol * .25); wall(p, border(p, hole), "paint", "body", .10)
    for nm, p, pc, _ in P:
        if nm in ("door", "rear", "rest", "boot", "post"): c.add("lining", back(split(p, both(OVER(bl + .02), lambda x: x[:, 2] - zw - .02, lambda x: x[:, 1] - d.roof(x[:, 2]) + .045), S)[0], .020), pc) # (pillars and frames; the roof's own: `cabin`)
    for w, r in ((zf, d.af + .014), (zr, d.ar + .014)): ("lorry" in d and w < 0) or well(c, S, w, R + .004, r, d.get("wellx", .42))
    wheel(c, R, d.rim, d.tw, d.wheel, [(d.track, zf), (d.track, zr)])
    # ---- what sits on it
    fz = lambda x, y: S.front(np.c_[np.maximum(x, 1e-6), np.broadcast_to(y, np.shape(x))])[:, 2]
    def tunnel(o, deep=.080): # (the dark sides of an opening, or one looks past its back at the road)
        o = o[o[:, 0] > -.9]; e = even(np.r_[[(0, o[0, 1])], o, [(0, o[-1, 1])]], .06); e[:, 0] = np.maximum(e[:, 0], 0); P_ = S.front(np.c_[np.maximum(e[:, 0], 1e-6), e[:, 1]]) - [0, 0, .010]; P_[:, 0] = e[:, 0]; m = grid(np.stack([P_, P_ - [0, 0, deep]])); c.add("dark", m if ((A([0, o[:, 1].mean(), 0]) - m.V) * m.N)[:, :2].sum() > 0 else m.flip())
    for k in ("grille", "intake"): k in d and tunnel(d[k])
    if "grille" in d:
        o = d.grille[d.grille[:, 0] > -.9]; ya, yb = o[:, 1].min(), o[:, 1].max(); w = o[:, 0].max(); xs = np.linspace(w - .012, 0, q.n(6, 2)); f0 = fz(xs, (ya + yb) / 2); wide = lambda y: np.interp(y, *zip(*sorted((float(e[1]), float(e[0])) for e in o if e[0] > w * .6))) - .006
        for i, y in enumerate(np.linspace(ya, yb, d.bars + 2)[1:-1]): xs = np.linspace(wide(y), 0, q.n(6, 2)); c.add(d.get("barkind", "black"), sweep(np.c_[xs, np.full(len(xs), y), fz(xs, y) - d.get("barin", .014)], [(-.02, -.006), (.004, -.004), (.006, 0), (.004, .004), (-.02, .006)], ang=.6))
        for x in d.get("posts", ()): f = fz(A([x, x]), A([ya, yb])); c.add("black", sweep([(x, ya, f[0] - .024), (x, yb, f[1] - .024)], [(-.004, -.010), (.004, -.010), (.004, .004), (-.004, .004)], (0, 0, 1), ang=.5), half=x > 0)
        c.add("dark", grid(A([[(x, y, z - .075) for x, z in zip(np.r_[0, w * .5, w + .015], fz(A([0, w * .5, w]), (ya + yb) / 2))] for y in (ya - .012, yb + .012)]), flip=True))
        e = even([(0, d.gmid[0]), *o, (0, d.gmid[1])], .06); e[[0, -1], 0] = 0; w, h = d.get("gframe", (.012, .005)); c.add(d.get("grillekind", "chrome"), strip(S, S.front(e), w, h, 5 if q.small and h > .006 else 4))
    if "badge" in d: y = d.badge; z = S.front([(0, y)])[0, 2]; c.add("chrome", lathe([(-.03, .034), (0, .034), (.005, .031), (.006, .028)], q.n(24, 8), (0, y, z + .004), (0, 0, 1)), half=False); c.add("sheet", M(*disc(.028, .0065, "emblem", q.n(20, 8), (0, y, z + .004))), half=False)
    if "intake" in d: o = d.intake; ya, yb, w = o[:, 1].min(), o[:, 1].max(), o[:, 0].max(); xs = A([w, w * .6, 0]); c.add("dark", grid(A([[(x, y, z - .07) for x, z in zip(xs[::-1], fz(xs[::-1], (ya + yb) / 2))] for y in (ya - .012, yb + .012)]), flip=True)); wide = lambda y: np.interp(y, *zip(*sorted((float(e[1]), float(e[0])) for e in o if e[0] > w * .6))) - .004; [c.add("black", sweep([(x, y, z - .012) for xs in (wide(y) * A([1, .6, 0]),) for x, z in zip(xs, fz(xs, y))], [(-.01, -.004), (.006, -.004), (.006, .004), (-.01, .004)], ang=.5)) for y in np.linspace(ya, yb, d.get("mouth", 4))[1:-1]]
    for y0, w, segs in d.get("strips", ()):
        for a, b, pc in segs: z = np.linspace(a, b, max(2, int(abs(a - b) / .12))); c.add("black", mould(S, S.side(np.c_[z, z * 0 + y0]), w, .012), pc); "bright" in d and q.small and c.add("chrome", mould(S, S.side(np.c_[z, z * 0 + y0]) + S.normal(S.side(np.c_[z, z * 0 + y0])) * .012, .007, .0022, .001, False), pc)
    for sg, y1, ze, w in d.get("bstrips", ()): t = np.linspace(0, .70, 9); p = S.front(np.c_[t, t * 0 + y1], sg); z = np.linspace(p[-1, 2] - sg * .06, ze, 4); p = np.r_[p, S.side(np.c_[z, z * 0 + y1])]; c.add("black", mould(S, even(p if sg < 0 else p[::-1], .07), w, .013))
    for z, y, pc in d.handles: handle(c, S, z, y, pc, bright=d.get("bright", False), kind=d.get("handlekind", kind("door")))
    mirror_(c, d.mirrorat, kind=d.get("mirrorkind", "paint"), **d.get("mirrorsize", {}))
    if "gutter" in d: rr = np.linspace(*d.gutter[0], q.n(12, 5)); c.add("rubber", strip(S, S.top(np.c_[np.interp(rr, *d.gutter[1]), rr]), .011, .0035, 4, taper=1.))
    if "beltline" in d: z = np.linspace(d.beltline[0][-1], d.beltline[0][0], q.n(14, 5)); c.add("chrome", strip(S, S.side(np.c_[z, np.interp(z, *d.beltline)]), .009, .004, 4, taper=1.))
    fy, ry = d.plates; "sec" in d and "lorry" not in d and plinth(c, S, fy); number(c, (0, fy, S.front([(0, fy)])[0, 2] + d.get("plateout", .010)), (1, 0, 0), (0, 1, 0), frame="black")
    if ry: s = S.normal(S.front([(0, ry)], -1))[0]; number(c, S.front([(0, ry)], -1)[0] + s * .004, (-1, 0, 0), np.cross(s, (-1, 0, 0)), frame="black"); hy = d.get("lidgrip", ry + .105); c.add(d.get("gripkind", "paint"), rbox((.44, .030, .030), .010, (2, 1, 1), q.n(2, 1), at=(0, hy, S.front([(0, hy)], -1)[0, 2] - .010)).lies(), half=False)
    C["wipe"] = [d.mid[1][0] - .035, .02, .50, float(np.hypot(1, d.ws[2]))]
    if q.small:
        yw = d.mid[1][0]
        for x0, l in ((-.02, .52), (-.50, .44)): b = S.front([(x0, yw - .035)])[0] + [0, .012, .015]; W1 = lambda x, y: S.front([(x, y)])[0] + [0, .006, .008]; q0, q1 = W1(x0 + .02, yw + .012), W1(x0 + l, yw + .04); mid = lerp(q0, q1, .55) + [0, .006, .010]; c.add("black", tube([b, lerp(b, mid, .5) + [0, .012, .012], mid], .005, 5), half=False); c.add("black", sweep([q0, lerp(q0, q1, .5) + [0, .001, .002], q1], [(-.003, -.004), (.003, -.004), (.001, .005), (-.001, .005)], (0, .6, .8)), half=False)
        z = d.get("aerial", .12); y = S.top([(0., z)])[0, 1]; c.add("black", tube([(0, y, z), (0, y + .17, z - .26)], .0022, 4), half=False); c.add("black", rbox((.03, .012, .05), .005, seg=1, at=(0, y - .002, z)), half=False)
        if "cap" in d: c.add("rubber", strip(S, S.side(ring(*d.cap, 24)), .0045, .0006, 3, closed=True), half=False)
    if "named" in d: n, x, y = d.named; c.add("sheet", patch(S, "front", (x, y, x + .20, y + .057), (5, 3), .0045, flipped(n), -1), half=False); c.add("sheet", patch(S, "front", (-x - .19, y + .006, -x, y + .006 + .048), (5, 3), .0045, flipped("marque"), -1), half=False)
    # ---- inside
    modern(c, d, d.seats, dash=d.get("dash", "plastic")); trim(c, d, fd[1][0] - .05, fd[-1][0] + .017, "door", crankz=C["wheel"]["at"][2] + .155)
    F_ = C["driver"]["floor"]; z = d.trimto; trim(c, d, fd[-1][0] - .025, z, "body", crankz=fd[-1][0] - .2 if K is not None else None)
    if "gate" in d and "shelf" not in d and "rdoor" in d: # (the inside of the back door and of the corners beside it)
        for nm, p, pc, _ in P:
            if nm in ("boot", "rest"): x = split(p, both(UNDER(bl + .022), OVER(F_ + .02), lambda x: x[:, 2] - d.trimto - .04), S)[0]; c.add("plastic", back(x, .024), pc)
    if "shelf" in d: z0, z1, y, w = d.shelf; X = lambda z: S.side([(z, y - .03)])[0, 0] - .022; zz = np.linspace(z0, z1, 4); c.add("rubberfloor", grid(A([[(X(z) * k, y, z) for z in zz] for k in (0, .5, 1)]), flip=True)); [c.add("dark", lathe([(0, .062), (.006, .060), (.008, .054), (.003, .048), (.003, .0005)], q.n(20, 9), (w * .74, y, (z0 + z1) / 2), (0, 1, 0)))] # (the shelf with its two loudspeakers; under it the boot is shut off)
    if "shelf" in d and "tubs" not in d: z0, z1, y, _ = d.shelf; c.add("black", grid(A([[(S.side([(z1, y - .03)])[0, 0] * k - .022 * k, h, z1 + .004) for h in (y - .012, y, C["driver"]["floor"])] for k in (0, .5, 1)]), flip=True))
    if "tubs" in d: # (a bench whose back leans over the shelf's edge)
        lo_ = C["driver"]["floor"]; m_ = grid(A([[(X(z1) * k, h, z_) for h, z_ in ((y, z1 + .004), (y - .03, z1 + .004), (lo_, z1 + .14))] for k in (0, .5, 1)])); c.add("black", m_ if m_.N[:, 2].mean() > 0 else m_.flip())
        xi, xo, rt_, zt_ = .635, d.inw + .002, d.ar + .024, zr # (beside the bench's back: the tub over the wheel, and over it the car's side)
        arc = [(R + np.sin(t) * rt_, zt_ + np.cos(t) * rt_) for t in np.linspace(.05, np.pi / 2, q.n(8, 5))] + [(R + rt_, z1)]; low_ = lambda z_: R + np.sqrt(max(rt_ ** 2 - (z_ - zt_) ** 2, 0)) if z_ > zt_ else R + rt_
        for g_, up_ in ((A([[(x, h, z_) for h, z_ in arc] for x in (xi, xo)]), (0, 1, .3)), (A([[(xo - .002, h, z_) for h in (low_(z_) - .004, d.belt - .01, d.belt + .03)] for z_ in np.r_[d.trimto + .003, np.linspace(d.trimto - .06, z1, q.n(7, 4))]]), (-1, 0, 0))): g_ = grid(g_); c.add("plastic", g_ if (g_.N.mean(0) * A(up_)).sum() > 0 else g_.flip())
    mx, my, mz = C["mirror"]; yr = lambda z: S.top([(.3, z)])[0, 1] - .034; zs = d.screen[:, 1].max(); zs = S.front([(.05, zs)])[0, 2]; za = d.get("visorat", (0, zs - (.15 if d.inw < .8 else .27)))[1]; big = d.inw > .6; vw, vx = (.38, .33) if big else (.27, .25); t_ = lambda z: S.top([(vx + vw / 2, z), (vx, z), (vx - vw / 2, z)])[:, 1].mean() - .054; sl = np.arctan2(t_(za + .075) - t_(za - .075), .15); visors(c, S, ((t_(za + .075) + t_(za - .075)) / 2, za, np.pi / 2 - sl), w=vw, x=vx, roll=float(np.arctan2(S.top([(vx - vw / 2, za)])[0, 1] - S.top([(vx + vw / 2, za)])[0, 1], vw)) + 1e-6); cabin(c, d, S, zs - .035, S.front([(.05 if d.rearwin[:, 0].min() < 0 else .3, d.rearwin[:, 1].max())], -1)[0, 2] + .030, d.get("grips", ())); c.add("black", tube([(0, yr(mz + .03) + .02, mz + .06), (0, my + .02, mz + .012)], .007, 6), half=False); inner_mirror(c, my, mz); d.get("rosary", True) and rosary(c, 0, my - .03, mz + .006)
    zb = fd[-1][0]; w = d.inw; hs = C["driver"]["hip"]; pts = [(S.side([(zb, y)])[0, 0] - .045, y, zb + .01) for y in (d.roof(zb) - .24, bl + .04)]; c.add("plastic", rbox((.045, .085, .05), .012, seg=q.n(2, 1), at=A(pts[0]) + [.008, .02, 0])); c.add("black", sweep([*pts, (w - .07, hs[1] + .14, zb + .03), (w - .10, hs[1] - .14, zb + .05)], [(-.022, -.001), (.022, -.001), (.022, .001), (-.022, .001)], (-1, 0, .1), ang=.3))
    "lorry" in d or under(c, zf, zr, d.get("wellx", .42), d.track, R, d.floory, (d.zn - .12, -d.zt + .12), d.get("exhaust", -.42)); c.info["stands"] = dict(front=zf, back=zr, side=d.track, r=R); c.info["size"] = [max(d.zn, d.zt) + .005, d.P(0.), d.roof(-.2) + .005]; c.info["hinge"] = [d.P(zw) - .05, .6, zw - .012]; c.info["roofed"] = True; return S
def places(x, y, z, tilt=.46, r=.188, back=None, floor=.285, lean=.36, door=.775, belt=.905, mirror=(0, 1.292, .335), dz=.425, dy=.385):
    """where one sits, from the driver's hip: the same way of sitting in every car"""
    C = dict(driver=dict(hip=[x, y, z], lean=lean, floor=y - floor), passenger=dict(hip=[-x, y, z], lean=lean, floor=y - floor), back=[], wheel=dict(at=[x, y + dy, z + dz], r=r, tilt=tilt, rim=.0145), gas=[x - .10, y - .155, z + .89], rest=[-x, y - .17, z + .88], door=[door, belt, z + .07], mirror=list(mirror))
    if back: C["back"] = [dict(hip=[s * back[0], back[1], back[2]], lean=back[3], floor=back[1] - .295) for s in (1, -1)]
    return C
def chairs(C, w=.50, bench=1.30, n=5, kind="cloth", rear=9, back=.50, head=(.230, .135, .035)):
    """two front seats and a bench"""
    s = [((C["driver"],), dict(w=w, head=head, kind=kind, n=n)), ((C["passenger"],), dict(w=w, head=head, kind=kind, n=n))]; b = C["back"]; return s + ([((dict(hip=[0, *b[0]["hip"][1:]], lean=b[0]["lean"]),), dict(w=bench, back=back, n=rear, kind=kind, base=b[0]["floor"]))] if b else [])

# ---- a plain saloon of the nineties; the taxi and the police car made from it
# how the sides are pressed, from the shoulder's edge down (u: below it; how far in; how soft): a ledge that looks up to the sky,
# a hollow under the edge, the door's swelling, an edge below, from which the side runs in, the step of the sill
SIDE = ((-.30, .150, .03), (-.13, .054, .03), (-.030, .014, .010), (0, 0, .007), (.050, .010, .030), (.20, .000, .06), (.330, .004, .007), (.462, .034, .02), (.476, .046, .005), (.62, .062, .02))
def sedan(q=FINE, name="sedan"):
    c = Car(name, q); is_taxi = name == "taxi"; C = c.info = places(.36, .50, -.22, back=(.34, .52, -1.04, .38))
    d = Spec(R=.306, zf=1.30, zr=-1.27, ra=.35, af=.362, ar=.358, rim=.200, tw=.180, track=.724, wheel="cover",
        P=line((-2.2, .775), (-1.7, .815), (-1.27, .832), (-.3, .845), (.6, .843), (1.3, .826), (1.8, .79), (2.2, .74)), ys=line((-2.2, .835), (-1.27, .805), (0, .775), (1.3, .745), (2.2, .69)), yb=line((-2.2, .925), (-1.9, .95), (-1.5, .952), (-.8, .925), (.6, .902), (1.0, .885), (1.5, .842), (1.95, .775), (2.2, .722)), hc=line((-2.2, .955), (-1.9, .985), (-1.5, .985), (-.8, .95), (.6, .955), (1.0, .945), (1.5, .892), (1.95, .815), (2.2, .755)), lo=line((-2.2, .27), (-1.7, .225), (-.9, .19), (.9, .19), (1.7, .193), (2.2, .195)),
        sec=SIDE, steps=(.527, .547), power=(.012, .36, .50, .035),
        zn=2.135, zt=2.13, bn=.15, bt=.12, nose=crisp((.10, -.135, .01), (.215, -.028, .03), (.30, 0, .05), (.45, .003, .05), (.527, -.004, .006), (.547, -.036, .006), (.66, -.050, .06), (.78, -.090, .05), (.9, -.17, .05)), tail=crisp((.1, .16, .01), (.215, .035, .03), (.30, .004, .04), (.45, 0, .05), (.545, .006, .006), (.565, .036, .006), (.80, .040, .05), (.90, .052, .05), (1.0, .085, .05)), rc=(.13, .11), rt=.042, crown=.80,
        gw=line((-1.6, .70), (-1.0, .752), (-.2, .772), (.5, .765), (1.0, .735)), t1=.26, t2=.18, ws=(1.03, .945, 1.68, .17, .018), bl=(1.55, .955, 1.30, .12, .02), roof=line((-1.2, 1.375), (-.7, 1.416), (-.2, 1.425), (.25, 1.408), (.5, 1.375)), rc_=.045, zr_=(-1.02, .32), inw=.745, belt=.905, dashy=.900, rearz=-1.18,
        windows=[(outline([(.70, .938, .02), (.115, 1.318, .05), (-.345, 1.332, .03), (-.365, .934, .02)]), "door"), (outline([(-.465, .934, .02), (-.445, 1.332, .03), (-.80, 1.312, .07), (-1.115, 1.055, .06), (-1.12, .955, .03)]), "body")],
        screen=outline([(-1, .990), (.45, .978), (.655, .952, .035), (.535, 1.352, .055), (-1, 1.378)]), rearwin=outline([(-1, 1.005), (.40, 1.000), (.585, .985, .05), (.50, 1.338, .06), (-1, 1.362)]), mid={1: (.990, 1.378), -1: (1.005, 1.362)}, zback=-.7,
        fdoor=[(.735, .302, .05), (.775, .60), (.79, .895, .03), (.10, 1.368, .07), (-.40, 1.383, .02), (-.415, .302, .04)], rdoor=[(-.30, .302), (-.30, 1.383), (-.80, 1.362, .09), (-1.165, 1.06, .08), (-1.165, .86, .2), (-.985, .62, .2), (-.86, .302, .05)],
        bonnet=(line((.93, .738), (1.45, .722), (2.08, .655)), line((0, 1.10), (.50, 1.035), (.735, .93)), line((0, .752), (.40, .748), (.66, .735)), .035), pillar=(-.330, -.478), pillartop=1.334, boot=outline([(-1, -1.655), (.55, -1.625, .05), (.655, -1.60, .04), (.665, -3), (-1, -3)]), booty=.596,
        fbump=[(1.2, .537), (3, .537)], bbump=[(-1.2, .555), (-3, .555)], cowl=outline([(-1, .80), (.64, .80), (.70, .95), (.5, 1.08), (-1, 1.12)]),
        flamp=outline([(.392, .604, .035), (1.2, .588), (1.2, .724), (.420, .732, .035)]), wrap=.40, amber=.728, bowls=[(.500, .664, .045, .026), (.625, .660, .050, .028)], grille=outline([(-1, .598), (.325, .600, .025), (.350, .722, .025), (-1, .730)]), gmid=(.598, .730), gframe=(.019, .010), bars=4, barin=.020, posts=(0, .11, .22), badge=.664, intake=outline([(-1, .262), (.40, .262, .025), (.44, .372, .03), (-1, .380)]), fogs=[(.565, .318, .044, True)], eye=(-.655, .395, .026), spoiler=.238,
        rlamp=outline([(.465, .600, .02), (1.2, .600), (1.2, .815), (.50, .815, .04)]), rparts=[("clear", 0, .665, 0, .60), ("amber", 0, .665, .6, 9), ("tail", .66, 9, 0, 9)],
        strips=[(.478, .045, [(.765, -.408, "door"), (-.418, -.868, "body"), (.905, .777, "body")])], bstrips=[(1, .478, 1.662, .045), (-1, .478, -1.630, .045)], handles=[(-.29, .812, "door"), (-1.03, .826, "body")], bright=True, handlekind="chrome", mirrorat=(.905, .985, .595), gutter=((.30, -1.05), ([-1.05, -.6, .0, .3], [.525, .560, .567, .545])), named=("bahia", -0.52, 0.845), plates=(.392, .72), cap=(-1.49, .80, .068, .058), seats=chairs(C), trimto=-.94, grips=[(.02, False), (-.62, True)], shelf=(-1.66, -1.44, .925, .60), tubs=True, floory=.212)
    d["beltline"] = ([-1.1, -.4, .7], [.940, .922, .926])
    S = coach(c, d); c.add("cloth", rbox((.25, .125, .085), .036, (3, 2, 1), seg=q.n(3, 2), ang=.9).turn(rot([1, 0, 0], -.30)).move([.34, .968, -1.405]).dear(6.))
    if name != "sedan": c.base = ("sedan", len(c.parts)); C["band"] = [.505, .632, -1.95, 1.92] if is_taxi else [.30, .60, -.86, .80]
    if is_taxi:
        z0, y0 = -.24, 1.424; k = lambda v: np.clip(v / .165 + .5, 0, 1)
        def sg(v): o = v.copy(); o[:, 2] *= 1 - .36 * k(v[:, 1]); o[:, 0] *= 1 - .07 * k(v[:, 1]); return o
        c.add("load3", rbox((.62, .165, .24), .022, (1, 1, 1), q.n(3, 1), sg, (0, y0 + .115, z0), .9), half=False); c.add("black", rbox((.70, .03, .26), .010, seg=1, at=(0, y0 + .018, z0)), half=False); a = np.arctan(.0432 / .165)
        for s in (1, -1): c.add("sheet", board("sign", .50, .120, (0, y0 + .115, z0 + s * .1002), (s, 0, 0), (0, np.cos(a), -s * np.sin(a))), half=False)
        lettering(c, S, "taxi", (.62, .662, -.34, .822))
    if name == "police":
        lettering(c, S, "police", (.62, .655, -.34, .795)); y0 = 1.424; c.add("black", rbox((1.02, .035, .16), .012, seg=1, at=(0, y0 + .03, -.22)), half=False); c.add("tail", rbox((.42, .085, .19), .03, (2, 1, 1), q.n(3, 1), at=(.27, y0 + .088, -.22), ang=.9), half=False); c.add("beacon", rbox((.42, .085, .19), .03, (2, 1, 1), q.n(3, 1), at=(-.27, y0 + .088, -.22), ang=.9), half=False); c.add("steel", rbox((.12, .07, .17), .01, seg=1, at=(0, y0 + .08, -.22)), half=False)
    return c
def flipped(name): u = uvs(name); return (u[2], u[1], u[0], u[3]) # (seen from behind the car, right is left)
def lettering(c, S, name, box, piece="door", n=(8, 7)):
    """the same words on both sides, to be read from both"""
    U = uvs(name); a, y0, b, y1 = box
    for s in (1, -1): o = patch(S, "side", box, n, .0055, U); t = (a - o.V[:, 2]) / (a - b); o = M(o.V, o.N, o.T, np.c_[lerp(U[0], U[2], t if s > 0 else 1 - t), o.uv[:, 1]]).lies(); c.add("sheet", o if s > 0 else o.mirror(), piece if s > 0 or piece == "body" else piece + "-", half=False)
def taxi(q=FINE): return sedan(q, "taxi")
def police(q=FINE): return sedan(q, "police")
# ---- a small hatchback, five doors, bumpers of bare plastic
def hatchback(q=FINE):
    c = Car("hatchback", q); C = c.info = places(.35, .535, -.20, back=(.33, .56, -.93, .33), belt=.945, mirror=(0, 1.34, .335))
    d = Spec(R=.300, zf=1.20, zr=-1.20, ra=.34, af=.355, ar=.352, rim=.196, tw=.178, track=.716, wheel="alloy7",
        P=line((-2, .80), (-1.2, .832), (-.3, .840), (.6, .838), (1.2, .822), (1.7, .785), (2, .74)), ys=line((-2, .87), (-1.2, .845), (0, .812), (1.2, .775), (2, .71)), yb=line((-2, 1.0), (-1.6, 1.0), (-.8, .968), (.5, .942), (.95, .922), (1.4, .876), (1.75, .815), (2, .745)), hc=line((-2, 1.03), (-1.6, 1.03), (-.8, .99), (.5, .985), (.95, .975), (1.4, .932), (1.75, .864), (2, .795)), lo=line((-2, .27), (-1.55, .225), (-.8, .19), (.8, .19), (1.5, .193), (2, .197)),
        sec=((-.30, .150, .03), (-.14, .058, .03), (-.034, .016, .012), (0, 0, .008), (.055, .010, .030), (.23, .000, .07), (.365, .005, .006), (.497, .040, .025), (.511, .053, .005), (.66, .070, .02)), steps=(.520, .542), power=(.010, .26, .42, .06), zn=1.935, zt=1.925, bn=.18, bt=.14, nose=crisp((.10, -.135, .01), (.215, -.030, .04), (.32, .004, .06), (.44, .006, .05), (.520, -.004, .010), (.542, -.030, .010), (.66, -.046, .07), (.79, -.092, .06), (.92, -.19, .05)), tail=crisp((.1, .16, .01), (.215, .035, .03), (.31, .002, .05), (.46, -.003, .04), (.555, .006, .008), (.577, .036, .008), (.85, .040, .05), (1.0, .062, .05), (1.1, .09, .05)), rc=(.13, .11), rt=.055, crown=.80,
        gw=line((-1.9, .705), (-1.2, .745), (-.2, .767), (.5, .762), (1.0, .732)), t1=.24, t2=.16, ws=(.985, .975, 1.50, .16, .018), bl=(1.785, 1.02, .80, .11, .012), roof=line((-1.7, 1.415), (-1.3, 1.455), (-.6, 1.487), (-.1, 1.490), (.3, 1.466), (.5, 1.436)), rc_=.045, zr_=(-1.35, .35), inw=.742, belt=.945, dashy=.935, rearz=-1.10,
        windows=[(outline([(.655, .978, .02), (.105, 1.375, .05), (-.355, 1.392, .03), (-.375, .974, .02)]), "door"), (outline([(-.475, .974, .02), (-.455, 1.392, .03), (-.945, 1.380, .04), (-1.02, 1.00, .04)]), "body"), (outline([(-1.125, 1.02, .03), (-1.085, 1.365, .03), (-1.21, 1.355, .04), (-1.455, 1.05, .05)]), "body")],
        screen=outline([(-1, 1.018), (.45, 1.006), (.645, .982, .035), (.530, 1.412, .055), (-1, 1.440)]), rearwin=outline([(-1, 1.085), (.42, 1.08), (.575, 1.07, .06), (.505, 1.395, .07), (-1, 1.420)]), mid={1: (1.018, 1.440), -1: (1.085, 1.420)}, zback=-1.25,
        fdoor=[(.695, .302, .06), (.735, .62), (.75, .932, .03), (.085, 1.428, .07), (-.40, 1.448, .02), (-.417, .302, .05)], rdoor=[(-.30, .302), (-.30, 1.448), (-.985, 1.434, .05), (-1.075, 1.02), (-1.075, .86, .2), (-.91, .61, .2), (-.79, .302, .05)],
        bonnet=(line((.87, .722), (1.32, .708), (1.95, .625)), line((0, 1.03), (.50, .975), (.72, .872)), line((0, .744), (.40, .756), (.66, .772)), .045), pillar=(-.340, -.490), pillartop=1.394, gate=outline([(-1, .605), (.58, .605, .05), (.635, .85), (.612, 1.06), (.535, 1.436, .05), (-1, 1.462)]),
        fbump=[(1.0, .531), (3, .531)], bbump=[(-1.0, .566), (-3, .566)], cowl=outline([(-1, .75), (.62, .75), (.69, .89), (.5, 1.02), (-1, 1.06)]),
        flamp=outline([(.375, .596, .060), (1.2, .580), (1.2, .756), (.455, .744, .070)]), wrap=.42, amber=.722, bowls=[(.505, .672, .048, .030), (.628, .668, .054, .032)], grille=outline([(-1, .648), (.250, .654, .022), (.300, .706, .022), (-1, .700)]), gmid=(.648, .700), gframe=(.013, .007), bars=2, barin=.018, badge=.676, intake=outline([(-1, .258), (.37, .262, .05), (.475, .452, .055), (-1, .464)]), mouth=5, fogs=[(.610, .335, .048, True)], eye=(-.560, .470, .024), spoiler=.240,
        rlamp=outline([(.652, .665, .02), (1.2, .665), (1.2, .985), (.640, .985, .05)]), rparts=[("clear", 0, .735, 0, 9), ("amber", .734, .815, 0, 9), ("tail", .814, 9, 0, 9)], handlekind="black", mirrorkind="black",
        handles=[(-.29, .835, "door"), (-.985, .855, "body")], mirrorat=(.900, 1.02, .555), gutter=((.28, -1.42), ([-1.42, -.7, .0, .3], [.515, .555, .565, .545])), named=("brisa", -0.52, 0.655), plates=(.375, .74), lidgrip=.875, cap=(-1.42, .82, .066, .056), seats=chairs(C, bench=1.26, back=.48, n=4, head=(.215, .120, .042)), trimto=-1.12, grips=[(.0, False), (-.70, True)], shelf=(-1.66, -1.16, 1.005, .60), floory=.212)
    S = coach(c, d); p = S.front([(-.02, 1.115)], -1)[0]; c.add("black", tube([p + [0, -.03, .01], p + [.02, .02, -.012], p + [.26, .06, -.006]], .005, 5), half=False); return c

# ---- a square four by four with wide arches and its spare wheel on the back
def suv(q=FINE):
    c = Car("suv", q); C = c.info = places(.37, .80, -.20, back=(.36, .83, -1.02, .30), door=.845, belt=1.075, mirror=(0, 1.60, .37), floor=.29)
    d = Spec(R=.37, zf=1.38, zr=-1.36, ra=.43, af=.430, ar=.425, rim=.226, tw=.232, track=.790, wheel="alloy6",
        P=line((-2.3, .880), (-1.36, .915), (0, .922), (1.36, .908), (1.9, .885), (2.3, .845)), ys=line((-2.3, 1.0), (0, .975), (1.38, .955), (2.3, .905)), yb=line((-2.3, 1.10), (-1, 1.092), (.5, 1.078), (1.0, 1.064), (1.6, 1.022), (2.0, .965), (2.3, .89)), hc=line((-2.3, 1.13), (-1, 1.12), (.5, 1.105), (1.0, 1.102), (1.6, 1.070), (2.0, 1.012), (2.3, .93)), lo=line((-2.3, .43), (-1.7, .385), (-.9, .345), (.9, .345), (1.7, .385), (2.3, .43)),
        sec=((-.30, .150, .03), (-.12, .048, .03), (-.030, .010, .012), (0, 0, .008), (.050, .008, .030), (.24, .000, .08), (.395, .005, .007), (.530, .030, .02), (.546, .042, .005), (.70, .066, .02)), steps=(.648, .668), power=(.016, .44, .60, .035), zn=2.215, zt=2.19, bn=.09, bt=.07, nose=crisp((.25, -.14, .01), (.40, -.022, .02), (.46, .006, .03), (.60, .010, .03), (.648, .004, .006), (.668, -.026, .006), (.80, -.030, .05), (.92, -.044, .04), (1.05, -.12, .04)), tail=crisp((.25, .14, .01), (.40, .02, .02), (.47, -.004, .03), (.61, -.004, .03), (.655, .006, .006), (.677, .036, .006), (.95, .040, .05), (1.2, .055, .05), (1.4, .09, .05)), rc=(.085, .07), rt=.050, crown=.86, flare=(.016, .09), lip=.010,
        gw=line((-2.1, .805), (-1, .838), (0, .846), (.6, .840), (1.0, .820)), t1=.19, t2=.10, ws=(1.045, 1.10, 1.02, .12, .012), bl=(2.112, 1.14, .20, .055, .010), roof=line((-2, 1.718), (-1.4, 1.748), (-.4, 1.760), (.2, 1.744), (.5, 1.712)), rc_=.045, zr_=(-1.75, .40), gr=(.055, .055, .055), inw=.815, belt=1.078, dashy=1.065, rearz=-1.32,
        windows=[(outline([(.74, 1.115, .02), (.225, 1.640, .05), (-.370, 1.655, .03), (-.388, 1.111, .02)]), "door"), (outline([(-.488, 1.111, .02), (-.470, 1.655, .03), (-1.115, 1.650, .04), (-1.135, 1.115, .04)]), "body"), (outline([(-1.245, 1.12, .04), (-1.225, 1.647, .04), (-1.825, 1.630, .05), (-1.885, 1.125, .05)]), "body")],
        screen=outline([(-1, 1.148), (.45, 1.140), (.715, 1.118, .035), (.625, 1.660, .055), (-1, 1.690)]), rearwin=outline([(-1, 1.175), (.55, 1.175), (.636, 1.170, .05), (.580, 1.640, .06), (-1, 1.662)]), mid={1: (1.148, 1.690), -1: (1.175, 1.662)}, zback=-1.7,
        fdoor=[(.755, .43, .06), (.795, .80), (.81, 1.062, .03), (.205, 1.692, .07), (-.415, 1.708, .02), (-.434, .43, .05)], rdoor=[(-.30, .43), (-.30, 1.708), (-1.160, 1.702, .05), (-1.188, 1.10), (-1.188, .97, .2), (-1.04, .76, .2), (-.895, .43, .05)],
        bonnet=(line((.98, .800), (1.5, .786), (2.25, .728)), line((0, 1.13), (.60, 1.075), (.80, .98)), line((0, .906), (.50, .902), (.76, .896)), .03), pillar=(-.355, -.505), pillartop=1.657, gate=outline([(-1, .705), (.650, .705, .05), (.692, .95), (.690, 1.12), (.618, 1.690, .05), (-1, 1.712)]),
        fbump=[(1.0, .658), (3, .658)], bbump=[(-1.0, .666), (-3, .666)], cowl=outline([(-1, .85), (.70, .85), (.78, 1.0), (.5, 1.12), (-1, 1.16)]),
        flamp=outline([(.500, .712, .025), (1.2, .712), (1.2, .884), (.500, .886, .025)]), wrap=.32, amber=.772, bowls=[(.630, .799, .070, .024)], grille=outline([(-1, .706), (.455, .706, .025), (.470, .884, .025), (-1, .888)]), gmid=(.706, .888), gframe=(.022, .012), bars=3, barin=.018, posts=(0, .115, .23, .345), badge=.797, intake=outline([(-1, .475), (.40, .475, .025), (.44, .585, .025), (-1, .588)]), fogs=[(.600, .530, .048, True)], eye=(-.755, .600, .024), spoiler=.415,
        rlamp=outline([(.738, .72, .02), (1.2, .72), (1.2, 1.065), (.738, 1.065, .02)]), rparts=[("clear", 0, .790, 0, 9), ("amber", .789, .870, 0, 9), ("tail", .869, 9, 0, 9)], kinds=dict(front="black", back_="black", lip="alloy"), handlekind="black", mirrorkind="black", mirrorsize=dict(w=.17, h=.16), wellx=.44,
        strips=[(.640, .060, [(.782, -.426, "door"), (-.442, -.955, "body")])], handles=[(-.29, 1.005, "door"), (-1.065, 1.005, "body")], mirrorat=(.985, 1.185, .640), gutter=((.30, -1.85), ([-1.85, -.7, .0, .3], [.615, .645, .650, .640])), named=("manglar", -0.62, 0.985), plates=(.545, .575), plateout=.012, lidgrip=.72, gripkind="black", seats=chairs(C, w=.52, bench=1.36, back=.52, n=6, head=(.245, .150, .030)), trimto=-1.90, grips=[(.08, False), (-.80, True)], floory=.365, visor=1.0, exhaust=-.50, aerial=.18)
    S = coach(c, d)
    # wide arches of plastic, side steps, rails on the roof, the spare wheel
    for w, r, a0, a1 in ((d.zf, d.af, .27, np.pi - .03), (d.zr, d.ar, .03, np.pi - .27)): a = np.linspace(a0, a1, q.n(20, 8)); c.add("black", strip(S, S.side(np.c_[w + np.cos(a) * (r + .030), d.R + .004 + np.sin(a) * (r + .030)]), .070, .022, 5))
    c.add("black", tube([(.90, .40, .84), (.945, .395, .74), (.95, .395, 0), (.945, .395, -.72), (.90, .40, -.82)], .028, q.n(10, 5))); [c.add("black", tube([(.94, .395, z), (.70, .42, z)], .014, 5)) for z in (.5, -.5)]
    z = np.linspace(-.05, -1.80, 6); p = S.top(np.c_[np.full(6, .585), z]) + [0, .052, 0]; c.add("black", tube(np.r_[[p[0] + [0, -.05, .05]], p, [p[-1] + [0, -.05, -.05]]], .013, q.n(8, 5))); [c.add("black", rbox((.024, .06, .05), .008, seg=1, at=(.585, S.top([(.585, a)])[0, 1] + .024, a))) for a in (-.5, -1.2)]; [c.add("black", rbox((1.20, .016, .045), .006, seg=1, at=(0, S.top([(.585, a)])[0, 1] + .062, a)), half=False) for a in (-.45, -1.35)]
    t = Car("spare", q); wheel(t, d.R - .01, .20, .21, "steel", []); T = rot([0, 1, 0], np.pi / 2); at = A([.10, .955, -2.29]); [c.add(k, m.turn(T).move(at), half=False) for k, m, *_ in t.parts]; c.add("black", rbox((.20, .20, .10), .02, seg=1, at=at + [0, 0, .09]), half=False); c.info["size"][0] = 2.24; return c
# ---- a small pickup with things in its bed
def pickup(q=FINE):
    c = Car("pickup", q); C = c.info = places(.37, .665, -.05, lean=.28, door=.815, belt=1.0, mirror=(0, 1.47, .36), floor=.285); zg = -.655
    bed = inside(outline([(-1, zg - .055), (.735, zg - .055, .03), (.735, -2.215, .03), (-1, -2.215)]), "top")
    d = Spec(R=.345, zf=1.42, zr=-1.37, ra=.40, af=.400, ar=.396, rim=.205, tw=.200, track=.768, wheel="steel",
        P=line((-2.4, .865), (-1.37, .888), (0, .892), (1.4, .880), (1.9, .855), (2.35, .81)), ys=line((-2.4, .915), (0, .905), (1.42, .885), (2.35, .82)), yb=line((-2.4, 1.0), (-1, 1.0), (.5, .998), (1.0, .985), (1.6, .938), (2.0, .872), (2.35, .79)), hc=line((-2.4, 1.02), (-1, 1.02), (.5, 1.03), (1.0, 1.03), (1.6, .990), (2.0, .925), (2.35, .83)), lo=line((-2.4, .40), (-1.7, .36), (-.9, .315), (.9, .315), (1.7, .355), (2.35, .40)),
        sec=((-.30, .150, .03), (-.11, .046, .03), (-.028, .010, .012), (0, 0, .008), (.050, .008, .030), (.22, .000, .07), (.355, .004, .007), (.520, .030, .02), (.534, .040, .005), (.68, .064, .02)), steps=(.592, .612), power=(.013, .40, .55, .035), zn=2.245, zt=2.27, bn=.11, bt=.035, nose=crisp((.22, -.14, .01), (.36, -.022, .02), (.43, .006, .03), (.55, .010, .03), (.592, .004, .006), (.612, -.028, .006), (.74, -.034, .05), (.84, -.052, .04), (.98, -.14, .04)), tail=line((.32, .05), (.40, .03), (.47, .028), (.6, .028), (.8, .03), (1.0, .035)), rc=(.095, .045), rt=.040, crown=.84, flare=(.012, .08), lip=.008,
        gw=line((-.8, .765), (-.4, .800), (.2, .806), (.6, .800), (1.0, .780)), t1=.22, t2=.14, ws=(1.010, 1.03, 1.32, .14, .014), bl=(.590, 1.03, .10, .035, .010), roof=line((-.6, 1.590), (-.3, 1.608), (0, 1.614), (.3, 1.598), (.5, 1.572)), rc_=.042, zr_=(-.36, .36), gr=(.055, .06, .06), inw=.775, belt=1.0, dashy=.985, rearz=-.545,
        windows=[(outline([(.67, 1.040, .02), (.150, 1.498, .05), (-.440, 1.512, .04), (-.462, 1.036, .02)]), "door")], screen=outline([(-1, 1.078), (.45, 1.068), (.682, 1.044, .035), (.583, 1.515, .055), (-1, 1.545)]), rearwin=outline([(-1, 1.105), (.48, 1.105), (.600, 1.100, .05), (.540, 1.480, .06), (-1, 1.498)]), mid={1: (1.078, 1.545), -1: (1.105, 1.498)}, zback=-.25,
        fdoor=[(.695, .37, .06), (.74, .75), (.755, .988, .03), (.130, 1.548, .07), (-.485, 1.564, .02), (-.505, .37, .05)], bonnet=(line((.94, .765), (1.5, .752), (2.25, .690)), line((0, 1.09), (.55, 1.04), (.765, .945)), line((0, .826), (.47, .822), (.72, .815)), .03), gate=outline([(-1, .545), (.690, .545, .04), (.690, 1.2), (-1, 1.2)]),
        fbump=[(1.0, .602), (3, .602)], bbump=[(-1.86, .1), (-1.865, .42), (-1.885, .505), (-1.91, .515), (-3, .515)], cowl=outline([(-1, .80), (.66, .80), (.74, .95), (.5, 1.08), (-1, 1.13)]), precut=lambda m, S: cut(m, bed, S, OVER(.75)), apart=zg,
        flamp=outline([(.488, .646, .025), (1.2, .646), (1.2, .803), (.488, .806, .025)]), wrap=.33, amber=.744, bowls=[(.612, .726, .064, .022)], grille=outline([(-1, .642), (.440, .642, .025), (.455, .806, .025), (-1, .810)]), gmid=(.642, .810), gframe=(.018, .010), grillekind="black", bars=5, barkind="chrome", barin=.016, badge=.726, intake=outline([(-1, .430), (.36, .430, .025), (.40, .520, .025), (-1, .522)]), fogs=[(.575, .480, .042, False)], spoiler=.385,
        rlamp=outline([(.712, .600, .02), (1.2, .600), (1.2, .915), (.712, .915, .02)]), rparts=[("clear", 0, .665, 0, 9), ("amber", .664, .735, 0, 9), ("tail", .734, 9, 0, 9)], kinds=dict(front="chrome", back_="black"), handlekind="black", mirrorkind="black", mirrorsize=dict(w=.18, h=.15), wellx=.43,
        strips=[(.585, .050, [(.728, -.497, "door"), (-.513, zg + .012, "body"), (zg - .012, -.925, "body")])], handles=[(-.375, .935, "door")], mirrorat=(.965, 1.115, .590), gutter=((.28, -.48), ([-.48, .0, .28], [.590, .605, .592])), named=("costena", -0.6, 0.86), plates=(.500, .640), plateout=.012, lidgrip=.845, gripkind="black", seats=chairs(C, w=.54, n=6, head=(.225, .125, .022)), trimto=-.560, grips=[(.02, False)], floory=.335, visor=1.1, exhaust=-.48, aerial=.14)
    S = coach(c, d)
    # the bed: ribbed floor, walls, the boxes over the wheels, hooks
    xb, z0, z1, yf = .732, zg - .058, -2.212, .585; xs = np.r_[0, np.repeat(np.linspace(.04, xb - .03, q.n(9, 3)), 2)[:-1], xb]; ys = yf + .010 * (np.arange(len(xs)) // 2 % 2); c.add("bedfloor", grid(A([[(x, y, z) for z in np.linspace(z1, z0, 3)] for x, y in zip(xs, ys)]), flip=True)); top = lambda x, z: S.top([(x, z)])[0, 1] - .012
    c.add("paint", grid(A([[(xb, y, z) for z in np.linspace(z1, z0, 5)] for y in (yf - .01, .80, top(xb + .01, -1.4))]), flip=True)); c.add("paint", grid(A([[(x, y, z1) for x in (0, .4, xb)] for y in (yf - .01, .80, top(.4, z1))]), flip=False)); c.add("paint", grid(A([[(x, y, z0) for x in (0, .4, xb)] for y in (yf - .01, .80, top(.4, z0))]), flip=True)); c.add("bedfloor", rbox((.20, .22, .74), .04, seg=q.n(2, 1), at=(xb - .08, yf + .085, d.zr)))
    [c.add("steel", tube([S.top([(.80, z - .03)])[0], S.top([(.80, z)])[0] + [0, .025, 0], S.top([(.80, z + .03)])[0]], .005, 5)) for z in (-.85, -2.05)]
    b = [(.62, 1.03, zg - .10), (.62, 1.60, zg - .06), (.56, 1.665, zg - .05), (0, 1.672, zg - .05)]; p = smooth(b, .06 / q.k); p[-1, 0] = 0; c.add("black", tube(p, .024, q.n(10, 5))); c.add("black", tube([(.62, 1.40, zg - .07), (.66, 1.03, zg - .62)], .019, q.n(8, 5)))
    # cargo: crates of fruit, gas bottles, a surfboard tied on (each pickup shows its own: garage.ts)
    def crate(x, y, z, a=0., k="crate"):
        T = rot([0, 1, 0], a); L, W, H = .50, .33, .27; P = [((L, .055, .012), (0, h, s * W / 2)) for h in (.035, .110, .185) for s in (1, -1)] + [((.012, .055, W), (s * L / 2, h, 0)) for h in (.035, .110, .185) for s in (1, -1)] + [((.03, H - .03, .03), (s * (L / 2 - .02), H / 2 - .02, t * (W / 2 - .02))) for s in (1, -1) for t in (1, -1)] + [((L, .010, W), (0, .012, 0))]; [c.add(k, slab(sz, at).turn(T).move([x, y, z]), half=False) for sz, at in P]
    crate(-.38, yf + .015, -1.00, .06); crate(-.36, yf + .015, -1.42, -.08); crate(-.37, yf + .230, -1.22, .1); rnd = np.random.default_rng(4)
    for (x, y, z, k) in [(-.38, .185, -1.00, "fruit1"), (-.36, .185, -1.42, "fruit2"), (-.37, .40, -1.22, "fruit1")]:
        if q.small: [c.add(k, lathe([(-.042, .001), (-.026, .034), (.006, .043), (.030, .030), (.040, .001)], 7, (x + dx + rnd.normal() * .012, yf + y + rnd.random() * .03, z + dz + rnd.normal() * .012), (rnd.normal() * .4, 1, rnd.normal() * .4), ang=1.6), half=False) for dx in (-.18, -.09, 0, .09, .18) for dz in (-.09, 0, .09)]
    for x, z in ((.22, -.92), (.55, -.90), (.40, -1.80)):
        c.add("gas", lathe([(0, .001), (0, .10), (.02, .135), (.06, .150), (.50, .150), (.57, .125), (.60, .06), (.61, .03)], q.n(18, 8), (x, yf + .01, z), (0, 1, 0), ang=.7), half=False); c.add("gas", lathe([(.55, .118), (.55, .124), (.70, .124), (.70, .118)], q.n(16, 8), (x, yf + .01, z), (0, 1, 0), part=(.6, 5.4)), half=False); c.add("brass", lathe([(.60, .018), (.66, .018), (.68, .010), (.69, .001)], 8, (x, yf + .01, z), (0, 1, 0)), half=False)
    t = np.linspace(-1, 1, q.n(16, 8)); u = np.linspace(-1, 1, q.n(8, 5)); w = .27 * (1 - np.abs(t) ** 2.6 * .98); y0 = 1.715 + .03 * t ** 2 + .05 * np.maximum(t, 0) ** 3; brd = lambda sg: A([[(a * wd, y + sg * .032 * (1 - a * a) * (1 - .8 * tt ** 4) * .9, -.42 - tt * -1.02) for a in u] for tt, wd, y in zip(t, w, y0)]); c.add("board", grid(brd(1)), half=False); c.add("board", grid(brd(-1), flip=True), half=False); [c.add("strap", sweep(smooth([(-.33, 1.70, z), (-.27, 1.735, z), (0, 1.762, z), (.27, 1.735, z), (.33, 1.70, z)], .08), [(-.018, 0), (.018, 0)], ring=False), half=False) for z in (zg - .05, .02)]; c.add("black", rbox((.90, .045, .05), .012, seg=1, at=(0, 1.645, .02)), half=False); [c.add("black", rbox((.05, .05, .07), .01, seg=1, at=(x, 1.62, .02)), half=False) for x in (-.42, .42)]
    return c

# ---- a delivery van without side windows, and the colectivo with twelve seats and its load on the roof
def van(q=FINE, name="van"):
    bus = name == "colectivo"; c = Car(name, q); L = .36 if bus else 0.; T = .12 if bus else 0.; C = c.info = places(.42, .845, .60, lean=.22, floor=.325, tilt=.66, r=.20, door=.865, belt=1.10, mirror=(0, 1.615 + T * .8, .97), dz=.40, dy=.37)
    if bus: C["back"] = [dict(hip=[x, .90, z], lean=.20, floor=.565) for z in (-.28, -1.06) for x in (.54, .12, -.36)] + [dict(hip=[x, .90, -1.86], lean=.20, floor=.565) for x in (.56, .19, -.19, -.56)]
    ry = 1.840 + T; zt = 2.24 + L; zr = -1.33 - L * .55; bw = [(-1, 1.165), (.045, 1.165)]
    d = Spec(R=.325, zf=1.44, zr=zr, ra=.37, af=.382, ar=.378, rim=.200, tw=.190, track=.782, wheel="steel",
        P=line((-zt - .1, .895), (-1.3, .920), (0, .925), (1.44, .910), (1.9, .875), (2.3, .82)), ys=line((-zt - .1, 1.00), (0, .99), (1.42, .955), (2.3, .86)), yb=line((-zt - .1, 1.115), (0, 1.112), (1.2, 1.095), (1.7, 1.03), (2.0, .945), (2.3, .82)), hc=line((-zt - .1, 1.14), (0, 1.14), (1.2, 1.145), (1.7, 1.105), (2.0, 1.015), (2.3, .87)), lo=line((-zt - .1, .36), (-1.7, .315), (-.9, .285), (.9, .285), (1.7, .30), (2.3, .345)),
        sec=((-.34, .150, .04), (-.12, .044, .03), (-.026, .008, .014), (0, 0, .010), (.050, .008, .030), (.26, .000, .09), (.42, .005, .008), (.625, .034, .02), (.640, .044, .005), (.76, .064, .02)), steps=(.587, .607), power=(.010, .32, .48, .04), zn=2.235, zt=zt, bn=.15, bt=.055, nose=crisp((.18, -.14, .01), (.31, -.022, .02), (.38, .006, .03), (.54, .010, .03), (.587, .004, .008), (.607, -.030, .008), (.74, -.038, .05), (.86, -.070, .05), (1.0, -.19, .05)), tail=line((.28, .06), (.36, .005), (.44, -.008), (.54, -.008), (.58, .006), (.62, .026), (.9, .028), (1.2, .03)), rc=(.12, .065), rt=.05, crown=.90,
        gw=line((-zt, .855), (-1, .880), (.4, .880), (1.0, .865), (1.6, .82)), t1=.135, t2=.07, ws=(1.745, 1.115, .86, .17, .016), bl=(zt - .032, 1.15, .035, .045, .008), roof=line((-zt, ry - .05), (-1.4, ry - .008), (-.2, ry), (.7, ry - .012), (1.1, ry - .05)), rc_=.045, zr_=(-zt + .45, 1.02), gr=(.07, .075, .075), inw=.850, belt=1.10, dashy=1.095, rearz=-.02 if not bus else -zt + .10,
        windows=[(outline([(1.375, 1.150, .03), (.985, 1.615 + T * .7, .06), (.335, 1.640 + T * .8, .04), (.310, 1.138, .03)]), "door")] + ([(outline([(a, 1.142, .045), (a, 1.665 + T * .7, .045), (b, 1.665 + T * .7, .045), (b, 1.142, .045)]), "body") for a, b in ((.175, -.66), (-.76, -1.52), (-1.62, -2.36))] if bus else []),
        screen=outline([(-1, 1.165), (.45, 1.155), (.735, 1.128, .045), (.655, 1.640 + T * .8, .07), (-1, 1.685 + T * .9)]), rearwin=outline([(.07 if not bus else -1, 1.19, .04), (.70, 1.185, .06), (.655, 1.62 + T * .8, .07), (.07 if not bus else -1, 1.635 + T * .8, .04)]), mid={1: (1.165, 1.685 + T * .9), -1: (1.19, 1.635 + T * .8)}, zback=-1.6,
        fdoor=[(1.030, .37, .07), (1.045, .62, .2), (1.300, .86, .12), (1.425, 1.085, .04), (1.000, 1.675 + T * .8, .08), (.285, 1.700 + T * .85, .02), (.262, .37, .05)], rdoor=[(.40, .37), (.40, 1.703 + T * .85), (-.700, 1.703 + T * .85, .05), (-.715, .37, .05)],
        bonnet=(line((1.5, .802), (1.7, .780), (2.25, .690)), line((0, 1.80), (.55, 1.72), (.80, 1.52)), line((0, .856), (.45, .850), (.70, .838)), .04), gate=outline([(-1, .60), (.735, .60, .05), (.760, 1.1), (.695, 1.680 + T * .85, .07), (-1, 1.715 + T * .85)]),
        fbump=[(1.0, .597), (3, .597)], bbump=[(-zt + .38, .1), (-zt + .375, .38), (-zt + .35, .565), (-zt + .32, .580), (-9, .580)], cowl=outline([(-1, 1.40), (.66, 1.40), (.735, 1.545), (.52, 1.75), (-1, 1.84)]),
        flamp=outline([(.455, .640, .035), (1.2, .628), (1.2, .822), (.490, .832, .045)]), wrap=.40, amber=.750, bowls=[(.608, .735, .068, .030)], grille=outline([(-1, .646), (.405, .646, .03), (.440, .830, .03), (-1, .838)]), gmid=(.646, .838), gframe=(.016, .008), grillekind="black", bars=4, barin=.016, posts=(.14, .28), badge=.742, intake=outline([(-1, .375), (.42, .375, .025), (.46, .505, .03), (-1, .510)]), fogs=[(.620, .445, .044, False)], eye=(-.690, .535, .024), spoiler=.34,
        rlamp=outline([(.782, .70, .02), (1.2, .70), (1.2, 1.08), (.782, 1.08, .02)]), rparts=[("clear", 0, .775, 0, 9), ("amber", .774, .865, 0, 9), ("tail", .864, 9, 0, 9)], kinds=dict(front="black", back_="black"), handlekind="black", mirrorkind="black", mirrorsize=dict(w=.17, h=.24), wellx=.45,
        strips=[(.580, .055, [(1.020, .285, "door"), (.248, -.688, "body"), (-.722, zr + .43, "body")])], handles=[(.395, 1.02, "door"), (.12, 1.02, "body")], mirrorat=(1.000, 1.27, 1.235), named=("bodega", -0.62, 0.885), plates=(.395, .700), plateout=.012, lidgrip=.865, gripkind="black", seats=chairs(C, w=.52, n=6, head=(.235, .145, .040)), trimto=-.70 if not bus else -zt + .16, grips=[(.66, False)], floory=.31, visor=.75, exhaust=-.50, aerial=.80, rosary=True, diffuser=-1)
    d["seats"] = d["seats"] + ([((dict(hip=[x, .90, z], lean=.20),), dict(w=w, back=.58, n=n, kind="seat", base=.56)) for z in (-.28, -1.06) for x, w, n in ((.33, .84, 6), (-.36, .42, 3))] + [((dict(hip=[0, .90, -1.86], lean=.20),), dict(w=1.50, back=.58, n=10, kind="seat", base=.56))] if bus else [])
    S = coach(c, d)
    if bus: C["band"] = [.62, .80, -9, 1.86]
    # the rail of the sliding door, the seam of the two doors at the back, the raised floor behind
    z = np.linspace(-.74, -zt + .16, q.n(8, 3)); c.add("black", mould(S, S.side(np.c_[z, z * 0 + 1.055]), .026, .006).dear(3.)); y = np.linspace(.615, 1.70 + T * .85, q.n(10, 4)); c.add("dark", strip(S, S.front(np.c_[y * 0 + 1e-6, y], -1), .007, .0008, 3), half=False) if not bus else None; [c.add("black", rbox((.05, .10, .035), .008, seg=1, at=S.front([(.735, y)], -1)[0] + [.008, 0, -.004])) for y in (.80, 1.02, 1.50)] if not bus else None
    W = d.inw; F = .565 if bus else .50; c.add("carpet" if bus else "bedfloor", grid(A([[(x, F, z) for z in (-zt + .09, .20)] for x in (0, W)]), flip=True)); c.add("under", grid(A([[(x, y, .20) for x in (0, W)] for y in (.30, F)]), flip=False))
    if not bus:
        c.add("bedfloor", grid(A([[(S.side([(z, y)])[0, 0] - .055, y, z) for z in np.linspace(-zt + .12, .2, 5)] for y in (F, .8, 1.08, 1.4, 1.68)]), flip=True)); c.add("bedfloor", grid(A([[(x, y, .22) for x in (0, W)] for y in (F, 1.25)]), flip=True)); c.add("bedfloor", grid(A([[(x, y, .24) for x in (0, W)] for y in (F, 1.25)]))); w = Car("w", q); crates = [(-.4, -.6, .5), (.35, -.9, .62), (-.2, -1.5, .45)]; [c.add("carton", rbox((h, h * .8, h * .9), .008, seg=1).turn(rot([0, 1, 0], x)).move([x, F + h * .4, z]), half=False) for x, z, h in crates]
    else:
        # luggage rack with sacks, boxes and a folded sunshade; the route in the windscreen and on the sides
        zz = (.55, -2.20); y1 = ry + .115; rail = lambda x, y: [(x, y, zz[0]), (x, y, zz[1])]; c.add("steel", tube(rail(.70, y1), .013, 6)); c.add("steel", tube(rail(.70, y1 + .13), .013, 6)); [c.add("steel", tube([(x, S.top([(abs(x) * .97, z)])[0, 1] - .01, z), (x, y1 + .13, z)], .010, 5)) for z in np.linspace(*zz, 5) for x in (.70,)]; [c.add("steel", tube([(-.70, y1, z), (.70, y1, z)], .011, 5), half=False) for z in np.linspace(*zz, 7)]; [c.add("steel", tube([(-.70, y1 + .13, z), (.70, y1 + .13, z)], .013, 6), half=False) for z in zz]
        for k, sz, at, a in (("carton", (.55, .34, .42), (-.30, y1 + .185, -.05), .1), ("carton", (.40, .28, .40), (.28, y1 + .155, .12), -.15), ("load2", (.62, .26, .44), (.22, y1 + .145, -.72), .05), ("carton", (.46, .40, .5), (-.35, y1 + .215, -.75), -.06), ("load1", (.50, .24, .36), (.25, y1 + .135, -1.42), .2)): c.add(k, rbox(sz, .03 if k != "carton" else .008, seg=q.n(2, 1) if k != "carton" else 1).turn(rot([0, 1, 0], a)).move(at), half=False)
        def sack(p): o = p.copy(); o[:, 1] *= 1 - .3 * (np.abs(p[:, 0]) / .34) ** 3; o[:, 2] *= 1 - .25 * (np.abs(p[:, 0]) / .34) ** 2; o[:, 1] += .02 * np.sin(p[:, 0] * 19) * (p[:, 1] > 0); return o
        c.add("sack", rbox((.68, .24, .40), .10, (4, 1, 2), q.n(3, 1), sack, (-.28, y1 + .13, -1.55), .9), half=False); c.add("board", tube([(.45, y1 + .06, .4), (.47, y1 + .06, -1.9)], .055, q.n(8, 5)), half=False); lettering(c, S, "routeside", (.13, .855, -.63, 1.035), "body", (6, 3)); w = d.screen; yb = 1.60 + T * .8; p = S.front([(.0, yb)])[0]; n = S.normal(S.front([(0., yb)]))[0]; c.add("sheet", board("route", .74, .17, p - n * .025, (1, 0, 0), np.cross(n, (1, 0, 0))), half=False)
    if name == "ambulance":
        c.base = ("van", len(c.parts)); C["band"] = [.64, .84, -9, 1.86]; lettering(c, S, "ambulance", (.10, 1.20, -1.30, 1.375), "body", (6, 4)); y0 = ry + .005; c.add("black", rbox((1.16, .035, .18), .012, seg=1, at=(0, y0 + .02, .60)), half=False); [c.add(k_, rbox((.48, .10, .21), .03, (2, 1, 1), q.n(3, 1), at=(x, y0 + .085, .60), ang=.9), half=False) for x, k_ in ((.31, "tail"), (-.31, "beacon"))]
    return c
def colectivo(q=FINE): return van(q, "colectivo")
def ambulance(q=FINE): return van(q, "ambulance")
# ---- a small round car of the sixties, of our own drawing: an egg between four loose wings
def beetle(q=FINE):
    q = Q(q.L * 1.2, q.tol * 1.6, q.turn * 1.2, q.k, q.small, q.bend and q.bend * 1.7); c = Car("beetle", q); C = c.info = places(.31, .52, -.14, back=(.29, .56, -.83, .30), door=.66, belt=.905, mirror=(0, 1.305, .36), lean=.30, r=.195, tilt=.62)
    R, zf, zr = .318, 1.22, -1.16
    def wings(f):
        # (each wing is a drop laid over a wheel, softly grown together with the body)
        def g(x, y, z):
            b = f(x, y, z); w1 = np.sqrt(((x - .655) / .150) ** 2 + ((y - .36) / (.375 - .05 * ss(1.2, 1.9, z))) ** 2 + ((z - 1.26) / (.60 + .10 * (z < 1.26))) ** 2) - 1; w2 = np.sqrt(((x - .655) / .150) ** 2 + ((y - .355) / .375) ** 2 + ((z + 1.19) / (.62 + .04 * (z > -1.19))) ** 2) - 1; h = np.hypot(x - .605, y - .640) - .112 - .05 * ss(1.72, 1.35, z); h = np.maximum(smax(h, z - 1.755, .03), 1.2 - z)
            return smin(smin(smin(b, w1 * .150, .045), w2 * .150, .045), h, .06)
        return g
    d = Spec(more=wings, R=R, zf=zf, zr=zr, ra=.35, af=.352, ar=.345, rim=.195, tw=.150, track=.668, wheel="white",
        P=line((-2.1, .30), (-1.7, .44), (-1.2, .58), (-.6, .665), (0, .690), (.6, .672), (1.1, .60), (1.5, .50), (1.9, .36)), ys=line((-2, .70), (-1, .78), (0, .80), (1, .80), (2, .70)), yb=line((-2.1, .52), (-1.8, .74), (-1.4, .92), (-.8, .955), (0, .925), (.6, .915), (1.0, .885), (1.4, .80), (1.7, .68), (2.0, .44)), hc=line((-2.1, .60), (-1.8, .86), (-1.4, 1.07), (-.8, 1.12), (0, 1.0), (.6, .985), (1.0, .955), (1.4, .875), (1.7, .755), (2.0, .50)), lo=line((-2.1, .30), (-1.6, .25), (-.8, .225), (.8, .225), (1.5, .30), (1.8, .37), (2, .40)),
        low=line((0, 0), (.12, .002), (.28, .008), (.42, .022), (.55, .05)), slope=.10, zn=1.845, zt=1.93, bn=.40, bt=.42, nose=line((.2, -.12), (.32, -.04), (.45, 0), (.58, -.02), (.72, -.10), (.85, -.24)), tail=line((.2, .16), (.32, .06), (.45, .01), (.6, .03), (.75, .10), (.95, .28), (1.1, .5)), rc=(.16, .18), rt=.13, crown=.62, flare=(0., .05),
        gw=line((-1.6, .46), (-1.0, .588), (-.3, .640), (.3, .636), (.75, .60)), t1=.20, t2=.30, ws=(.735, .965, 1.05, .13, .020), bl=(1.52, 1.02, 1.18, .12, .035), roof=line((-1.3, 1.31), (-.9, 1.435), (-.4, 1.492), (-.05, 1.497), (.25, 1.462), (.45, 1.41)), rc_=.075, zr_=(-1.0, .28), gr=(.085, .11, .11), join=.05, inw=.592, belt=.905, dashy=.930, rearz=-1.06, wheelkind="old", dash="dash", seal="chrome",
        windows=[(outline([(.500, .965, .035), (.150, 1.345, .08), (-.300, 1.375, .06), (-.335, .958, .035)]), "door"), (outline([(-.430, .960, .05), (-.400, 1.372, .07), (-.790, 1.290, .13), (-.930, 1.00, .07)]), "body")],
        screen=outline([(-1, 1.022), (.35, 1.012), (.520, .990, .06), (.455, 1.362, .09), (-1, 1.405)]), rearwin=outline([(-1, 1.115), (.40, 1.115, .10), (.400, 1.345, .11), (-1, 1.385)]), mid={1: (1.022, 1.405), -1: (1.115, 1.385)}, zback=-.8,
        fdoor=[(.555, .30, .07), (.585, .60), (.560, .915, .06), (.140, 1.392, .11), (-.335, 1.425, .05), (-.375, .92), (-.365, .30, .07)], hood=outline([(-1, .965), (.36, .925, .10), (.455, 1.20), (.36, 1.66, .16), (-1, 1.765)]), hoody=.62, boot=outline([(-1, -1.36), (.30, -1.38, .10), (.395, -1.70), (.40, -3), (-1, -3)]), booty=.52,
        fbump=[(1.70, -.9), (1.71, -.8), (1.72, -.7), (3, -.7)], bbump=[(-1.70, -.9), (-1.71, -.8), (-1.72, -.7), (-3, -.7)], cowl=outline([(-1, .60), (.46, .60), (.52, .68), (.40, .79), (-1, .84)]),
        flamp=ring(.605, .640, .0905), bowls=[], bare=True, grille=outline([(-1, .485), (.27, .485, .055), (.315, .600, .05), (-1, .600)]), gmid=(.485, .600), bars=4, barkind="chrome", visorat=(1.395, .175), rlamp=outline(ring(9, 9, .01)), rparts=[], kinds={}, bright=True, wellx=.42,
        handles=[(-.27, .870, "door")], mirrorat=(.780, 1.02, .455), mirrorkind="chrome", mirrorsize=dict(w=.12, h=.10, foot=(-.05, -.04, .02)), plates=(.335, .600), plateout=.17, lidgrip=.745, gripkind="chrome", seats=chairs(C, w=.48, bench=1.00, n=6, kind="seat", rear=9, back=.46, head=False), trimto=-.96, shelf=(-1.42, -1.02, 1.03, .45), floory=.245, visor=1.1, exhaust=-.20, aerial=.05)
    S = coach(c, d); q1 = lambda n, m=3: q.n(n, m)
    headlamp(c, .605, .640, 1.752, .085, .020); lamp(c, "amber", .655, .800, 1.36, .020, .032, .03, 1, .006, rot([1, 0, 0], -1.1))
    for y, k in ((.560, "tail"),): p = S.front([(.655, y)], -1)[0]; n = S.normal(p[None])[0]; lamp(c, k, *(p + n * .002), .044, .070, .030, 1, .009, look(n))
    # slim chrome: along the waist, round the front lid, the running boards, bumpers with their bows
    z = np.linspace(.90, -1.30, q1(22, 6)); c.add("chrome", strip(S, S.side(np.c_[z, np.interp(z, [-1.3, -.4, .56, .9], [.890, .905, .905, .880])]), .012, .006, 4, taper=1.2)); z = np.linspace(1.00, 1.70, q1(9, 4)); c.add("chrome", strip(S, S.top(np.c_[z * 0 + 1e-6, z]), .012, .010, 4, taper=1.), half=False)
    c.add("black", rbox((.145, .035, 1.62), .014, (1, 1, 3), q1(2, 1), at=(.700, .255, .04))); c.add("chrome", rbox((.010, .020, 1.56), .004, seg=1, at=(.775, .262, .04)))
    B = [(-.004, -.040), (.012, -.040), (.024, -.024), (.028, 0), (.024, .024), (.012, .040), (-.004, .040), (.010, .020), (.014, 0), (.010, -.020)]
    for sg, z0, y in ((1, 1.965, .405), (-1, -2.005, .415)):
        p = smooth([(.745, y, z0 - sg * .24), (.735, y, z0 - sg * .13), (.66, y, z0 - sg * .055), (.42, y, z0 - sg * .012), (.06, y, z0), (0, y, z0)], .05 / q.k); p[-1, 0] = 0; p[-2, 2] = p[-1, 2]; c.add("chrome", sweep(p if sg > 0 else p[::-1], B, ang=.7)); [c.add("chrome", tube(smooth([(x, y - .035, z0 + sg * .02), (x, y + .055, z0 + sg * .028), (x * .96, y + .115, z0 - sg * .01)], .05), .011, 7)) for x in (.33,)]; c.add("chrome", tube(smooth([(.33, y + .105, z0 + sg * .004), (.18, y + .115, z0 + sg * .010), (0, y + .118, z0 + sg * .012)], .06), .009, 6)); c.add("dark", rbox((.035, .03, .26), .005, seg=1, at=(.40, y, z0 - sg * .14)))
    c.add("chrome", lathe([(-.004, .030), (.004, .030), (.007, .026)], q1(20, 8), S.top([(1e-6, 1.735)])[0] - [0, .004, 0], (0, .6, .8)), half=False); [c.add("chrome", tube([(x, .30, -1.80), (x, .295, -2.04)], .017, 8, caps=True)) for x in (.17,)]
    c.info["size"] = [2.03, .80, 1.50]; return c
def look(n):
    """turns something that looks along +z towards n"""
    n = unit(A(n)); x = unit(np.cross([0, 1, 0], n)); return np.c_[x, np.cross(n, x), n]

# ---- a small lorry with a box: things for the shops
def lorry(q=FINE, name="lorry"):
    c = Car(name, q); C = c.info = places(.44, 1.03, .86, lean=.20, floor=.33, tilt=.80, r=.205, door=.86, belt=1.28, mirror=(0, 1.80, 1.36), dz=.40, dy=.35); zg = .46
    bed = lambda p: np.maximum(p[:, 2] - zg + .02, .42 - p[:, 1])
    d = Spec(R=.36, zf=1.44, zr=-1.30, ra=.41, af=.41, ar=.42, rim=.215, tw=.200, track=.808, wheel="steel",
        P=line((-2.4, .90), (0, .92), (1.44, .915), (1.9, .885), (2.4, .84)), ys=line((-2.4, 1.10), (0, 1.12), (1.44, 1.10), (2.4, 1.04)), yb=line((-2.4, 1.30), (0, 1.30), (1.5, 1.285), (1.9, 1.225), (2.2, 1.09), (2.4, .95)), hc=line((-2.4, 1.32), (0, 1.33), (1.5, 1.335), (1.9, 1.29), (2.2, 1.155), (2.4, 1.01)), lo=line((-2.4, .46), (.2, .44), (.9, .40), (1.8, .40), (2.4, .44)),
        sec=((-.30, .100, .04), (-.12, .034, .03), (-.026, .006, .014), (0, 0, .010), (.050, .006, .030), (.30, .000, .10), (.55, .012, .02), (.80, .060, .03)), steps=(.720, .742), zn=2.335, zt=1.0, bn=.15, bt=.02, nose=crisp((.26, -.12, .01), (.44, -.014, .02), (.52, .008, .03), (.67, .012, .03), (.720, .004, .008), (.742, -.028, .008), (.95, -.040, .06), (1.08, -.072, .05), (1.2, -.15, .05)), tail=line((.3, 0), (1.3, 0)), rc=(.12, .04), rt=.06, crown=.90,
        gw=line((-.4, .86), (.6, .880), (1.2, .870), (1.7, .83)), t1=.10, t2=.06, ws=(2.005, 1.30, .62, .16, .014), bl=(-.44, 1.32, .02, .02, .006), roof=line((.2, 2.015), (.7, 2.035), (1.1, 2.030), (1.4, 1.995)), rc_=.045, zr_=(.62, 1.42), gr=(.07, .08, .08), inw=.845, belt=1.285, dashy=1.275, rearz=.56,
        windows=[(outline([(1.655, 1.330, .03), (1.345, 1.830, .06), (.660, 1.850, .05), (.640, 1.320, .03)]), "door")], screen=outline([(-1, 1.365), (.45, 1.355), (.745, 1.325, .05), (.690, 1.860, .07), (-1, 1.895)]), rearwin=outline([(-1, 1.42), (.50, 1.42, .05), (.50, 1.78, .06), (-1, 1.78)]), mid={1: (1.365, 1.895), -1: (1.42, 1.78)}, zback=.62,
        fdoor=[(1.020, .50, .07), (1.050, .72, .2), (1.44, 1.02, .2), (1.700, 1.27, .04), (1.365, 1.885, .08), (.605, 1.915, .02), (.585, .50, .05)], bonnet=(line((1.8, .818), (1.95, .800), (2.35, .720)), line((0, 2.05), (.55, 1.985), (.815, 1.83)), line((0, 1.030), (.50, 1.024), (.75, 1.010)), .04),
        fbump=[(1.0, .731), (3, .731)], bbump=[(-9, -.9), (-9.1, -.8), (-9.2, -.7), (-10, -.7)], cowl=outline([(-1, 1.66), (.68, 1.66), (.755, 1.81), (.53, 2.0), (-1, 2.09)]), precut=lambda m, S: split(m, lambda p: zg - p[:, 2], S)[0],
        flamp=outline([(.545, .785, .03), (1.2, .780), (1.2, .985), (.560, .990, .035)]), wrap=.36, amber=.790, bowls=[(.676, .890, .072, .026)], grille=outline([(-1, .790), (.500, .790, .03), (.515, 1.000, .03), (-1, 1.004)]), gmid=(.790, 1.004), gframe=(.018, .010), grillekind="black", bars=5, barin=.018, posts=(.17, .34), badge=.897, intake=outline([(-1, .50), (.42, .50, .03), (.46, .63, .03), (-1, .635)]), fogs=[(.655, .575, .050, True)], spoiler=.45,
        rlamp=outline(ring(9, 9, .01)), rparts=[], kinds=dict(front="black"), handlekind="black", mirrorkind="black", mirrorsize=dict(w=.18, h=.30), wellx=.46, handles=[(.70, 1.20, "door")], mirrorat=(1.030, 1.47, 1.56), plates=(.575, None), plateout=.012, seats=chairs(C, w=.52, n=6), trimto=.565, floory=.44, visor=.55, exhaust=-.45, aerial=1.10, lorry=True)
    S = coach(c, d); c.add("under", grid(A([[(x, .47, z) for x in (0, .46)] for z in (zg - .02, 2.20)]), flip=True)); c.add("under", grid(A([[(x, .47, z) for x in (.46, .84)] for z in (zg - .02, 1.02)]), flip=True)); c.add("under", grid(A([[(x, y, zg - .015) for x in (0, .88)] for y in (.46, 1.30)]), flip=True)); [c.add("steel", tube([(0, d.R - .02, z), (.72, d.R - .02, z)], .05, q.n(10, 5))) for z in (d.zf, d.zr)]; c.add("steel", lathe([(-.14, .03), (-.10, .14), (.10, .14), (.14, .03)], q.n(16, 8), (0, d.R, d.zr), (0, 0, 1)), half=False); c.add("steel", tube([(0, .42, d.zr + .1), (0, .50, 1.2)], .035, q.n(8, 5)), half=False); c.add("steel", tube([(-.45, .42, 1.0), (-.45, .40, -.6), (-.62, .42, -1.9)], .028, q.n(8, 5)), half=False); [c.add("steel", sweep([(.60, .62, d.zr - .55), (.60, .50, d.zr), (.60, .62, d.zr + .55)], [(-.035, -.02), (.035, -.02), (.035, .02), (-.035, .02)], ang=.4)) for _ in (0,)]
    # the box: smooth walls with rails at their edges, two doors at the back with their bars, lamps, a step; the frame under it
    x1, y0, y1, z0, z1 = .985, .86, 2.33, -2.33, .36; c.add("paint2", rbox((2 * x1 - .02, y1 - y0 - .02, z1 - z0 - .02), .012, (4, 4, 6), 1, at=(0, (y0 + y1) / 2, (z0 + z1) / 2)), half=False)
    for x in (x1 - .012,): [c.add("alloy", rbox((.05, .05, z1 - z0), .012, seg=q.n(2, 1), at=(x, y, (z0 + z1) / 2)).lies()) for y in (y0 + .012, y1 - .012)]; [c.add("alloy", rbox((.05, y1 - y0, .05), .012, seg=q.n(2, 1), at=(x, (y0 + y1) / 2, z)).lies()) for z in (z0 + .012, z1 - .012)]
    [c.add("alloy", rbox((2 * x1, .05, .05), .012, seg=1, at=(0, y, z)).lies(), half=False) for y in (y0 + .012, y1 - .012) for z in (z0 + .012, z1 - .012)]; c.add("dark", slab((.008, y1 - y0 - .12, .004), (0, (y0 + y1) / 2, z0 + .005)), half=False)
    for x in (.20, .62): c.add("chrome", tube([(x, y0 + .08, z0 - .022), (x, y1 - .08, z0 - .022)], .011, q.n(8, 5)).lies()); [c.add("steel", rbox((.05, .05, .03), .006, seg=1, at=(x, y, z0 - .008))) for y in (y0 + .12, 1.35, y1 - .12)]; c.add("chrome", rbox((.03, .16, .014), .005, seg=1, at=(x + .02, 1.28, z0 - .04)))
    [c.add("steel", rbox((.06, .10, .04), .008, seg=1, at=(x1 - .03, y, z0 + .002))) for y in (1.05, 1.60, 2.12)]; c.add("black", rbox((1.86, .12, .09), .02, seg=q.n(2, 1), at=(0, .60, z0 + .02)), half=False)
    for x, k in ((.86, "tail"), (.74, "amber"), (.62, "clear")): c.add(k, rbox((.11, .09, .035), .010, seg=q.n(2, 1), at=(x, .75, z0 - .005))); c.add("black", rbox((.44, .13, .04), .01, seg=1, at=(.74, .75, z0 + .02)))
    number(c, (0, .72, z0 - .030), (-1, 0, 0), (0, 1, 0), frame="black"); c.add("under", rbox((.10, .16, 3.2), .01, seg=1, at=(.38, .70, -.72))); c.add("under", slab((1.9, .03, 2.6), (0, .845, -1.0)), half=False); c.add("black", grid(A([[(.70 + x, d.R + .02 + np.sin(a) * .43, d.zr + np.cos(a) * .43) for a in np.linspace(.35, np.pi - .35, q.n(12, 5))] for x in (-.02, .25)]))); c.add("black", grid(A([[(.70 + x, d.R + .02 + np.sin(a) * .425, d.zr + np.cos(a) * .425) for a in np.linspace(.35, np.pi - .35, q.n(12, 5))] for x in (-.02, .25)]), flip=True)); c.add("steel", lathe([(-.28, .001), (-.28, .17), (.28, .17), (.28, .001)], q.n(16, 8), (.66, .60, -.42), (0, 0, 1)), half=False)
    B = Surf(lambda x, y, z: np.maximum(np.maximum(x - x1 + .010, z - z1), np.maximum(z0 - z, y - y1)))
    if name != "lorry": c.base = ("lorry", len(c.parts)); C["blast"] = []
    if name == "delivery": lettering(c, B, "boxside", (.18, 1.18, -2.10, 1.94), "body", (2, 2))
    if name == "garbage": lettering(c, B, "limpia", (.10, 1.45, -1.90, 1.70), "body", (2, 2)); c.add("steel", rbox((1.80, .55, .34), .06, seg=q.n(2, 1), at=(0, 1.02, z0 - .16)), half=False); c.add("dark", slab((1.55, .02, .26), (0, 1.30, z0 - .17)), half=False); [c.add("steel", tube([(x, 1.30, z0 - .30), (x, 1.85, z0 - .12), (x, 1.90, z0 + .02)], .028, q.n(8, 5))) for x in (.80,)]; c.add("sack", rbox((.46, .30, .30), .12, (2, 1, 1), q.n(3, 1), at=(.30, 1.42, z0 - .15), ang=.9), half=False); c.add("dark", rbox((.50, .32, .30), .13, (2, 1, 1), q.n(3, 1), at=(-.25, 1.43, z0 - .16), ang=.9), half=False); c.add("beacon", lathe([(0, .055), (.07, .05), (.09, .02), (.092, .001)], q.n(14, 6), (0, 2.045, .95), (0, 1, 0)), half=False)
    if name == "firetruck":
        lettering(c, B, "bomberos", (.05, 1.62, -1.95, 1.87), "body", (2, 2)); y0 = 2.33
        for x in (.18, .52): c.add("alloy", rbox((.045, .07, 2.7), .01, seg=1, at=(x, y0 + .10, -.95)), half=False)
        [c.add("alloy", tube([(.18, y0 + .10, z), (.52, y0 + .10, z)], .014, 6), half=False) for z in np.linspace(-2.2, .3, q.n(10, 5))]; [c.add("steel", rbox((.44, .06, .04), .01, seg=1, at=(.35, y0 + .04, z)), half=False) for z in (-1.9, 0.)]
        for a, b in ((-2.05, -1.35), (-1.25, -.55), (-.45, .20)): c.add("alloy", rbox((.012, .62, b - a), .005, seg=1, at=(x1 + .002, 1.24, (a + b) / 2)).lies()); [c.add("steel", slab((.004, .006, b - a - .04), (x1 + .010, y, (a + b) / 2)).lies()) for y in np.linspace(.98, 1.50, q.n(8, 3))]; c.add("chrome", rbox((.02, .02, .14), .006, seg=1, at=(x1 + .016, .985, (a + b) / 2)))
        c.add("black", rbox((1.02, .035, .16), .012, seg=1, at=(0, 2.055, 1.02)), half=False); [c.add(k, rbox((.42, .10, .19), .03, (2, 1, 1), q.n(3, 1), at=(x, 2.12, 1.02), ang=.9), half=False) for x, k in ((.27, "tail"), (-.27, "tail"))]; c.add("tyre", lathe([(-.05, .11), (-.05, .19), (.05, .19), (.05, .11)], q.n(20, 8), (-.45, y0 + .20, -1.6), (0, 0, 1)), half=False)
    c.info["size"] = [2.37, 1.0, 2.35]; return c
def delivery(q=FINE): return lorry(q, "delivery")
def firetruck(q=FINE): return lorry(q, "firetruck")
def garbage(q=FINE): return lorry(q, "garbage")

# ---- the bus along the coast: nine metres, some thirty seats, the town's colours
def bus(q=FINE):
    c = Car("bus", q); R, zf, zr = .47, 2.62, -2.35; fl = .84; ze = 4.64; W = 1.20; q0 = Q(max(q.L * 1.9, .14), q.tol * 1.5, q.turn, q.k, q.small, q.bend and q.bend * 1.6)
    seats = [(x, z) for z in np.arange(2.05, -3.6, -.80) for x in (.86, .42, -.42, -.86) if not (x < 0 and -.75 < z < .75)] + [(x, -4.05) for x in (.90, .45, 0, -.45, -.90)]
    C = c.info = places(.70, fl + .62, 3.42, lean=.12, floor=.50, tilt=1.02, r=.235, door=1.13, belt=1.45, mirror=(0, 2.22, 4.10), dz=.44, dy=.27); C["gas"] = [.60, fl + .17, 4.12]; C["rest"] = [.80, fl + .15, 4.12]; C["passenger"] = dict(hip=[-.42, fl + .46, 2.05], lean=.12, floor=fl); C["back"] = [dict(hip=[x, fl + .46, z], lean=.12, floor=fl) for x, z in seats]; C["roofed"] = True; C["leaves"] = []; C["band"] = [1.235, 9, -9, 9]
    d = c.d = Spec(belt=1.30, lo=lambda z: .36 + 0 * z, inw=1.10); low = line((.3, .035), (.45, .010), (.7, 0), (1.2, .004), (1.7, .022), (2.3, .070), (2.8, .13)); fn = line((.3, -.06), (.5, -.01), (.8, .005), (1.2, -.010), (1.7, -.075), (2.3, -.175), (2.7, -.26))
    def f(x, y, z):
        side = x - (W - low(y) + sum(.012 * np.exp(-((np.hypot(z - w, y - R) - .60) / .05) ** 2) for w in (zf, zr))); fr = z - (ze - .16 * np.abs(x / W) ** 2.6 + fn(y)); bk = -z - (ze - .09 * np.abs(x / W) ** 2.6 - .05 * np.maximum(y - 1.2, 0)); return smax(smax(smax(smax(side, fr, .17), bk, .13), y - (2.945 - .075 * (x / W) ** 2 - .05 * ss(3.0, 4.6, z)), .17), .36 - y, .05)
    S = Surf(f); c.S = S; c.seam = lambda p: np.zeros(len(p), bool); wz = [3.30, 3.92, 3.96, -4.40] + [e for lo_, hi_, n in ((3.25, -4.32, 6), (3.02, .70, 2), (-.70, -4.32, 3)) for i in range(n) for e in (lo_ - (lo_ - hi_) * (i + 1) / n + .045, lo_ - (lo_ - hi_) * i / n - .045)] + [3.13, -.6, .6, zf - .6, zf, zf + .6, zr - .6, zr, zr + .6]
    m = (shell(S, (.9, -4.2), (.90, 2.45, 4.1), np.r_[np.linspace(0, .9, 7), 1.0, 1.1, 1.2, 1.3], np.r_[.30, .42, .55, .7, .9, 1.1, 1.3, 1.6, 1.95, 2.3, 2.5, 2.65, 2.8, 2.92, 3.05], np.r_[-4.8, -4.65, -4.5, -4.35, np.linspace(-4.2, 4.1, 48), 4.3, 4.45, 4.6, 4.75])); m = refine(m, S, q0.L, q0.tol, q0.turn, bend=q0.bend)
    for w in (zf, zr): m = cut(m, inside(arch(w, R + .004, .555, 1.), "side"), S)
    far = lambda p: .8 - p[:, 0]; box = lambda a, b, y0, y1, r=.07: outline([(a, y0, r), (a, y1, r), (b, y1, r), (b, y0, r)])
    # glass in front and at the back, the route's window
    for o, sg in ((outline([(.030, 1.36, .05), (1.02, 1.36, .16), (.985, 2.33, .14), (.030, 2.36, .05)]), 1), (outline([(-1, 2.455), (.74, 2.45, .05), (.73, 2.665, .05), (-1, 2.675)]), 1), (outline([(-1, 1.62), (.90, 1.62, .12), (.86, 2.32, .12), (-1, 2.34)]), -1)):
        D = inside(o, "front"); m = fit(m, D, S); g, m = split(m, both(D, FRONT(3.) if sg > 0 else BACK(-3.)), S); c.add("glass", M(g.V - g.N * .005, g.N, g.T)); e = even(o, .08 / q.k, True) if o[:, 0].min() > 0 else even([(0, o[0, 1]), *o[o[:, 0] > 0], (0, o[-1, 1])], .08 / q.k); e[np.abs(e[:, 0]) < 1e-6, 0] = 0; c.add("rubber", strip(S, S.front(e, sg), .040, .008, 4, closed=o[:, 0].min() > 0))
    face, m = split(m, lambda p: 3.96 - p[:, 2] + 9 * (p[:, 1] < 0), S); rear, m = split(m, lambda p: p[:, 2] + 4.40, S)
    # the two sides are not alike: windows all along on the left, two doors on the right
    P0 = [(box(3.30, 3.92, 1.42, 2.30), "glass")]; row = lambda a, b, n: [(box(a - (a - b) * (i + 1) / n + .045, a - (a - b) * i / n - .045, 1.36, 2.32), "glass") for i in range(n)]
    left = P0 + row(3.25, -4.32, 6); right = row(3.02, .70, 2) + row(-.70, -4.32, 3); doors = ((3.13, 3.93), (-.60, .60))
    for sx, wins in ((1, left), (-1, right)):
        o = m.copy(); put = lambda k, a: c.add(k, a if sx > 0 else a.mirror(), half=False)
        if sx < 0:
            for a, b in doors:
                D, o = part(o, inside(box(a, b, .44, 2.42, .05), "side"), S, also=far); mid = (a + b) / 2; two = part(D, lambda p: p[:, 2] - mid, S)
                for z0, z1, D, hz in ((a, mid, two[0], a), (mid, b, two[1], b)): # (each door has two leaves that swing in, each on its own side of the way)
                    leaf = f"leaf{len(C['leaves'])}"; C["leaves"].append(dict(at=[-S.side([(hz, 1.2)])[0, 0] + .03, 0, hz], turn=1.45 if hz == a else -1.45)); on = lambda k, a: c.add(k, a.mirror(), leaf, half=False)
                    w = box(z0 + .055, z1 - .055, .62, 2.30, .06); I = inside(w, "side"); D = fit(D, I, S); g, D = split(D, I, S); on("glass", M(g.V - g.N * .005, g.N, g.T)); on("rubber", strip(S, S.side(even(w, .10 / q.k, True)), .028, .005, 3, closed=True)); D = calm(D, .001); on("paint", rim(D, .0018, .032, 1)); on("plastic", back(D, .030))
                    e_ = mid - .012 if hz == a else mid + .012; y = np.linspace(.47, 2.39, 5); on("rubber", strip(S, S.side(np.c_[y * 0 + e_, y]), .020, .006, 3)); e_ = mid - .10 if hz == a else mid + .10; on("chrome", tube(S.side([(e_, 1.0), (e_, 1.75)]) - [.09, 0, 0], .014, 6))
                for x0, x1, y in ((1.02, 1.17, .44), (.86, 1.02, .64)): c.add("rubberfloor", rbox((x1 - x0, y - .36, b - a - .04), .012, seg=1, at=(-(x0 + x1) / 2, (y + .36) / 2, mid)), half=False) # (steps up to the floor)
        for w, _ in wins: I = inside(w, "side"); o = fit(o, I, S); g, o = split(o, both(I, far), S); put("glass", M(g.V - g.N * .005, g.N, g.T)); put("rubber", strip(S, S.side(even(w, .11 / q.k, True)), .034, .007, 3, closed=True)); z = np.linspace(w[:, 0].min() + .02, w[:, 0].max() - .02, 3); put("rubber", strip(S, S.side(np.c_[z, z * 0 + 2.06]), .020, .004, 3))
        fl_ = [(-1.75, -.80, .48, 1.0), (.75, 1.95, .48, 1.0)] if sx > 0 else [(-1.75, -.80, .48, 1.0), (.90, 1.95, .48, 1.0)] # flaps of the boot under the floor
        for a, b, y0, y1 in fl_: x, o = part(o, inside(box(a, b, y0, y1, .03), "side"), S, also=far); put("paint", rim(calm(x, .001), .003, .014, 1))
        e = border(o); keep = lambda x: (np.abs(x[:, 2] - 3.96) > 1e-3) & (np.abs(x[:, 2] + 4.40) > 1e-3); put("paint", rim(calm(o, .001, keep=lambda x: ~keep(x)), .003, .030, 1, also=keep)); t, _ = split(o, OVER(1.0), S); put("lining", back(t, .032))
        for z in (3.96,): put("rubber", strip(S, S.side([(z, y) for y in np.linspace(.50, 2.55, 8)]), .012, .002, 3))
        z = np.linspace(3.95, 3.95 - 8.3, q.n(26, 8)); put("chrome", strip(S, S.side(np.c_[z, z * 0 + 1.235]), .030, .010, 4)); [put("black", strip(S, S.side(np.c_[np.linspace(a, b, 4), [.60] * 4]), .06, .014, 4)) for a, b in (((3.95, 3.25), (1.98, -1.72), (-2.98, -4.35)) if sx > 0 else ((2.0, .62), (-.62, -1.72), (-2.98, -4.35)))]
    for o in (face, rear):
        z = 3.96 if o is face else -4.40; far_ = lambda x: np.abs(x[:, 2] - z) > 1e-3
        if o is face: o = cut(o, inside(outline([(-1, .735), (.52, .735, .03), (.52, .925, .03), (-1, .925)]), "front"), S)
        c.add("paint", rim(calm(o, .001, keep=lambda x: ~far_(x)), .003, .030, 1, also=far_)); c.add("lining", back(split(o, OVER(1.0), S)[0], .032))
    # ---- the face and the back: lamps in bright rings, grille, bumpers, plates, the route
    zf_ = lambda x, y, s=1: S.front([(x, y)], s)[0]
    for x, r in ((.70, .088), (.915, .088)): p = zf_(x, .83); headlamp(c, x, .83, p[2] + .012, r, .018)
    lamp(c, "amber", 1.045, 1.045, zf_(1.045, 1.045)[2] + .004, .045, .045, .02, 1, .008, look(S.normal(zf_(1.045, 1.045)[None])[0])); xs = np.linspace(.50, 0, 4); [c.add("chrome", sweep(np.c_[xs, xs * 0 + y, S.front(np.c_[np.maximum(xs, 1e-6), xs * 0 + y])[:, 2] - .012], [(-.02, -.010), (.006, -.007), (.010, 0), (.006, .007), (-.02, .010)], ang=.6)) for y in np.linspace(.760, .900, 5)]; c.add("dark", grid(A([[(x, y, 4.54) for x in (0, .56)] for y in (.70, .96)]), flip=True))
    e = even([(0, .735), (.50, .735), (.52, .755), (.52, .905), (.50, .925), (0, .925)], .08); e[[0, -1], 0] = 0; c.add("chrome", strip(S, S.front(e), .018, .008, 4)); p = zf_(1e-6, 1.10); c.add("chrome", lathe([(-.01, .085), (.006, .085), (.012, .078), (.012, .070)], q.n(28, 10), p, (0, 0, 1)), half=False); c.add("sheet", M(*disc(.070, .012, "emblem", q.n(24, 10), tuple(p))), half=False)
    for sg in (1, -1): x = np.r_[np.linspace(0, 1.02, 8), 1.14, 1.185]; pp = S.front(np.c_[np.minimum(x, 1.13) + 1e-6, x * 0 + .52], sg); pp[-1] = S.side([(sg * 4.18, .52)])[0]; pp[-2] = S.side([(sg * 4.42, .52)])[0]; pp[:, 2] += sg * .03 * (np.arange(len(pp)) < 8); pp = smooth(pp, .10 / q.k); pp[0, 0] = 0; c.add("black" if sg < 0 else "chrome", sweep(pp if sg < 0 else pp[::-1], [(-.02, -.12), (.03, -.115), (.055, -.08), (.06, 0), (.055, .08), (.03, .115), (-.02, .12)], ang=.7))
    number(c, (0, .52, zf_(1e-6, .52)[2] + .098), (1, 0, 0), (0, 1, 0), frame="black"); number(c, (0, .90, zf_(1e-6, .90, -1)[2] - .008), (-1, 0, 0), (0, 1, 0), frame="black"); n = S.normal(zf_(.1, 2.56)[None])[0] * [0, 1, 1]; c.add("sheet", board("route", 1.36, .20, zf_(1e-6, 2.56) - unit(n) * .05, (1, 0, 0), np.cross(unit(n), (1, 0, 0))), half=False); c.add("dark", grid(A([[(x, y, 4.20) for x in (0, .82)] for y in (2.40, 2.74)]), flip=True))
    for y, k in ((1.02, "tail"), (1.18, "amber"), (.86, "clear")): p = zf_(1.00, y, -1); lamp(c, k, *p, .062, .062, .022, -1, .012)
    for y in np.linspace(1.22, 1.46, 6): c.add("dark", strip(S, S.front(np.c_[np.linspace(.02, .60, 4), np.full(4, y)], -1), .020, .003, 3)); 
    for x0, l in ((.10, .80), (-.90, .78)): b = zf_(abs(x0), 1.30) * [np.sign(x0), 1, 1] + [0, 0, .02]; t = zf_(abs(x0 + l * .85) + 1e-6, 1.55) * [np.sign(x0 + l * .85), 1, 1] + [0, 0, .014]; c.add("black", tube([b, lerp(b, t, .5) + [0, .0, .02], t], .008, 5), half=False); c.add("black", sweep([lerp(b, t, .35) + [0, .02, .006], t + [.06, .03, .002]], [(-.005, -.008), (.005, -.008), (.003, .010), (-.003, .010)], (0, .3, 1)), half=False)
    for s in (1,): c.add("black", tube(smooth([(1.02, 2.50, 4.36), (1.20, 2.55, 4.60), (1.30, 2.40, 4.66), (1.30, 2.25, 4.66)], .10), .014, 6)); c.add("black", rbox((.20, .40, .07), .03, (1, 2, 1), q.n(2, 1), at=(1.30, 2.06, 4.66))); c.add("mirror", grid(A([[(x, y, 4.6235) for y in (1.89, 2.23)] for x in (1.225, 1.375)]), flip=True))
    for z in (2.0, -2.0): c.add("paint", rbox((.80, .06, .62), .03, seg=q.n(2, 1), at=(0, S.top([(1e-6, z)])[0, 1] + .02, z)), half=False)
    wheel(c, R, .285, .27, "steel", [(1.02, zf), (1.02, zr)]); [well(c, S, w, R + .004, .575, .70) for w in (zf, zr)]
    # ---- inside: floor, seats in rows, yellow rails, the driver's place
    c.add("rubberfloor", grid(A([[(x, fl, z) for z in np.linspace(-4.5, 4.35, 4)] for x in (0, 1.14)]), flip=True)); c.add("under", grid(A([[(x, .42, z) for x in (0, 1.12)] for z in (-4.45, zr - .62)]), flip=True)); c.add("under", grid(A([[(x, .42, z) for x in (0, 1.12)] for z in (zr + .62, zf - .62)]), flip=True)); c.add("under", grid(A([[(x, .42, z) for x in (0, 1.12)] for z in (zf + .62, 4.3)]), flip=True)); c.add("under", grid(A([[(x, .55, z) for x in (0, .70)] for z in (-4.4, 4.3)]), flip=True))
    sm = Q(q.L, q.tol, q.turn, q.k * .55, False); keep_ = c.q; c.q = sm
    for z in sorted({z for _, z in seats}, reverse=True):
        for s in (1, -1):
            if z < -4: continue
            if s < 0 and -.75 < z < .75: continue
            seat(c, dict(hip=[s * .64, fl + .46, z], lean=.12), .84, .52, 4, kind="busseat", base=fl, one=False); c.add("steel", tube([(s * .40, fl, z + .08), (s * .40, fl + .24, z + .08)], .018, 5), half=False); c.add("rail", tube([(s * .24, fl + .55, z - .10), (s * .24, fl + 1.00, z - .22), (s * .36, fl + 1.02, z - .23)], .014, 5), half=False)
    seat(c, dict(hip=[0, fl + .46, -4.05], lean=.10), 2.2, .55, 8, kind="busseat", base=fl); c.q = keep_; seat(c, C["driver"], .50, head=True, kind="cloth", n=5, base=fl + .02); steering(c, C, "new3")
    [c.add("rail", tube([(s * .36, 2.60, 3.0), (s * .36, 2.60, -4.2)], .016, 6), half=False) for s in (1, -1)]; [c.add("rail", tube([(s * .36, fl, z), (s * .36, 2.72, z)], .016, 6), half=False) for s, z in ((1, 2.72), (-1, 2.72), (-1, .78), (-1, -.78), (1, -.9), (-1, -2.7), (1, -2.7))]; c.add("plastic", rbox((.02, .95, .55), .006, seg=1, at=(.40, fl + .55, 2.98)), half=False); c.add("plastic", rbox((.80, .95, .02), .006, seg=1, at=(.80, fl + .55, 2.92)), half=False)
    def dsh(p): o = p.copy(); o[:, 2] -= .10 * (p[:, 0] / 1.1) ** 2; return o
    c.add("plastic", rbox((2.10, .42, .46), .08, (6, 1, 1), q.n(3, 1), dsh, (0, fl + .36, 4.26), .9), half=False); c.add("plastic", rbox((.62, .16, .26), .06, (2, 1, 1), q.n(3, 1), at=(.70, fl + .60, 4.10)), half=False); c.add("sheet", board("cluster", .42, .13, (.70, fl + .62, 3.965), (-1, 0, 0), (0, 1, .25)), half=False); pedals(c, C, True); rosary(c, 0, 2.18, 4.10); c.add("black", rbox((.34, .11, .03), .012, seg=1, at=(0, 2.22, 4.11)), half=False); c.add("mirror", grid(A([[(x, y, 4.0945) for y in (2.18, 2.26)] for x in (-.155, .155)]), flip=True), half=False)
    lettering(c, S, "busside", (2.35, .985, -.55, 1.165), "body", (4, 2)); c.info["stands"] = dict(front=zf, back=zr, side=1.02, r=R); c.info["size"] = [4.68, 1.2, 2.96]; c.info["hinge"] = [1.1, 1, 3.9]; return c
CARS = dict(convertible=convertible, sedan=sedan, taxi=taxi, police=police, hatchback=hatchback, suv=suv, pickup=pickup, van=van, colectivo=colectivo, beetle=beetle, lorry=lorry, delivery=delivery, firetruck=firetruck, garbage=garbage, ambulance=ambulance, bus=bus)
LOOK = {**{k: ((.62, .16, .22), .35, 0, 1) for k in ("paint", "hood", "boot", "door", "wing")}, "dash": ((.62, .16, .22), .35, 0, 1), "chrome": ((.75, .76, .78), .08, 1), "mirror": ((.8, .8, .8), .02, 1), "alloy": ((.6, .6, .62), .3, .8), "steel": ((.12, .12, .12), .6, .5), "tyre": ((.02, .02, .02), .8), "rubber": ((.02, .02, .02), .6), "black": ((.02, .02, .02), .4), "wheelrim": ((.6, .55, .45), .3), "dark": ((.01, .01, .011), .7), "under": ((.03, .028, .025), .9), "white": ((.75, .72, .66), .6), "seat": ((.72, .62, .46), .45), "seat2": ((.62, .16, .22), .45), "carpet": ((.12, .08, .06), 1.), "top": ((.55, .47, .36), .9), "tail": ((.45, .008, .008), .12), "amber": ((.8, .28, .02), .12), "clear": ((.8, .8, .8), .1), "bulb": ((.9, .9, .85), .2), "wood": ((.12, .05, .02), .4), "paint2": ((.012, .2, .105), .3, 0, 1), "cloth": ((.12, .125, .135), .95), "lining": ((.5, .47, .4), .95), "plastic": ((.06, .058, .055), .6), "beacon": ((.01, .05, .4), .12), "busseat": ((.02, .2, .3), .5), "rail": ((.7, .4, .03), .35), "rubberfloor": ((.09, .09, .1), .8), "crate": ((.42, .27, .14), .8), "fruit1": ((.7, .3, .03), .4), "fruit2": ((.5, .55, .08), .4), "gas": ((.45, .5, .52), .4), "brass": ((.6, .4, .1), .3, 1), "board": ((.8, .75, .6), .3), "strap": ((.02, .1, .3), .8), "bedfloor": ((.2, .2, .2), .6), "carton": ((.45, .32, .19), .9), "sack": ((.5, .42, .28), .95), "load1": ((.42, .27, .14), .8), "load2": ((.13, .27, .42), .5), "load3": ((.7, .68, .6), .35), "sheet": ((.5, .5, .45), .4), "plate": ((.8, .8, .76), .4), "glass": ((.7, .8, .78), .02, 0, 0, .15), "lens": ((.9, .92, .95), .05, 0, 0, .25), "cover": ((.9, .92, .95), .05, 0, 0, .2), "visor": ((.4, .37, .3), .7), "reflector": ((.6, .6, .62), .12, 1)}
KINDS = "visor cover reflector busseat rail rubberfloor crate fruit1 fruit2 gas brass board strap bedfloor carton sack paint hood boot door wing paint2 beacon dash chrome mirror alloy steel tyre white rubber black wheelrim dark under plastic seat seat2 cloth carpet top wood sheet plate tail amber clear bulb lining load1 load2 load3 glass lens".split()
SEE = ("glass", "lens", "cover")
PICTURES = ("sheet", "plate", "seat2")
PANELS = ("paint", "hood", "boot", "door", "wing", "paint2")
# how much a thing's shape and light count when triangles go (cars_less.py): what one sees first most, what lies in the dark least
DEAR = dict(sheet=9., plate=9., tyre=5., white=4., glass=3., paint=2., hood=2., boot=2., door=2., wing=2., paint2=1., chrome=1.6, alloy=1.6, cover=1.5, reflector=1.2, mirror=1.2, lens=2., tail=1.5, amber=1.2, clear=1., bulb=.6, wood=3., strap=.3, wheelrim=2., seat=.9, seat2=.8, top=1.2, cloth=1.5, lining=.8, visor=.6, plastic=.4, black=.8, rubber=1.1, steel=.25, under=.15, dark=.2, carpet=.15, busseat=.4, rail=.6, rubberfloor=.2, crate=.5, fruit1=.8, fruit2=.8)
FORM = 2 # (how the files are written: one higher here and in pack.ts after any change to that, so that no browser reads an old one it has kept)
FINENESS = {"": (11, .0005), "-s": (10, .0008)} # (how finely directions and places are told)
QUICK = os.environ.get("QUICK") # (for looking only: the near level with rough light)
def clean(m, a):
    """the light on a panel's gap sides is that of the panel beside them; `uv` says how deep in the gap"""
    from scipy.spatial import cKDTree
    g = m.uv[:, 0] > .02
    if g.any() and not g.all(): a = a.copy(); a[g] = a[~g][cKDTree(m.V[~g]).query(m.V[g])[1]]
    return a
HIDDEN = ("carpet", "sheet", "plate", "lining", "rubber", "wheelrim", "strap", "brass", "fruit1", "fruit2", "rubberfloor", "bulb", "rail", "lens", "cover", "bedfloor", "visor", "under", "plastic", "steel") # (from forty metres on)
def pieces(m, least, area=0.):
    """the faces of those pieces of a sheet that are larger than `least` and `area`"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, i = np.unique(np.round(m.V, 5), axis=0, return_inverse=True); t = i.ravel()[m.T]; n = i.max() + 1; _, q = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), (n, n)), False); q = q[i.ravel()]; lo = np.full((q.max() + 1, 3), 9.); hi = -lo; np.minimum.at(lo, q, m.V); np.maximum.at(hi, q, m.V); return (np.linalg.norm(hi - lo, axis=1) > least)[q[m.T[:, 0]]] & (np.bincount(q[m.T[:, 0]], np.linalg.norm(np.cross(m.V[m.T[:, 1]] - m.V[m.T[:, 0]], m.V[m.T[:, 2]] - m.V[m.T[:, 0]]), axis=1) / 2, q.max() + 1) >= area)[q[m.T[:, 0]]]
BUDGET = {"": (54400, 11000, 2450, 880), "-s": (18750, 4800, 1900, 640)} # (triangles of the whole car at each level)
SHARE = dict(suv=.93, pickup=.88, colectivo=.86, bus=.82) # (those with the most in them get a little less of it, for the files' sake)
def pack(name, out):
    """the car as made with its light, then ever fewer triangles (cars_less.py); the phone begins with a third. What is made from another car keeps only what it has besides"""
    from cars_pack import Box, bake, put, even as calmed
    from cars_less import less
    times = lambda p, h: 4 if p == "wheel" else 2 if h else 1; n3 = lambda parts: sum(len(m.T) * times(*k) for k, x in parts.items() for _, m, _ in x); dear = lambda k, p: dict(dark=6., alloy=3., white=80., tyre=14.).get(k, DEAR.get(k, .5)) if p == "wheel" else DEAR.get(k, .5)
    def lit(q, samples):
        """{(piece, half): [(kind, sheet, light)]}, of these only what is its own, and what share of it all that is"""
        c = CARS[name](q); of = {}; w = c.whole(True); [of.setdefault(i, []).append(a) for (_, _, i), a in zip(w, bake([(k, m) for k, m, _ in w], samples=samples))]; parts, rest = {}, {}; first = getattr(c, "base", (None, 0))[1]
        for i, (k, m, p, h) in enumerate(c.parts):
            a = calmed(m, np.mean(of[i], 0))
            if k in PANELS: a = clean(m, a) # (a gap's sides are told apart: the shader makes them dark, less so from afar)
            elif k not in PICTURES: a = a * (1 - m.uv[:, 0]); m = M(m.V, m.N, m.T).dear(m.keep)
            (parts if i >= first else rest).setdefault((p, h), []).append((k, m, a))
        return c, parts, n3(parts) / max(1, n3(parts) + n3(rest))
    def one(c, parts):
        """body and all that hangs on it in one piece, without what one can't see any more"""
        o = {}; put_ = lambda m, p: m if p != "steer" else m.turn(rot([1, 0, 0], np.pi + c.info["wheel"]["tilt"])).move(c.info["wheel"]["at"])
        for (p, h), x in parts.items():
            for k, m, a in x:
                if p == "wheel": o.setdefault((p, h), []).append((k, m, a))
                elif k not in ("wood", "bulb", "seat2", "strap"): o.setdefault(("body", h), []).append((k, put_(m, p), a))
        return o
    def seen(c, parts, least, gone, wheels=None, area=0.):
        """without what is smaller than `least` (m, `area`: m²; lamps stay) and what one can't see any more; `wheels`: plain ones with so many corners"""
        o = {}
        for (p, h), x in parts.items():
            if p == "wheel" and wheels: continue
            for k, m, a in x:
                if k == "mirror" and wheels: m = m.where(lambda p: p[:, 2] > 1.) if (m.V[:, 2] > 1).all() else join([]) # (the headlamps' only)
                q = pieces(m, least if k not in ("mirror", "amber", "tail", "reflector", "clear") else min(least, .11), 0. if k in ("mirror", "amber", "tail", "reflector", "clear") else min(area, .02) if k == "dark" else area) if k not in gone and len(m.T) else None
                if q is not None and q.any(): i, t = np.unique(m.T[q], return_inverse=True); o.setdefault((p, h), []).append((k, M(m.V[i], m.N[i], t.reshape(-1, 3), m.uv[i]), a[i]))
        if wheels and ("wheel", True) in parts:
            for x, z, R in c.info["wheels"]:
                b, r = c.info["disc"][:2]; [o.setdefault(("body", True), []).append((k, m.move([x, R, z]), np.full(len(m.V), l))) for k, m, l in (("tyre", lathe([(b, r), (b * .96, R - .02), (b * .78, R), (-b * .8, R)][::-1] if wheels > 8 else [(b, r), (b * .85, R), (-b * .8, R)][::-1], wheels, ang=.9), .5), (c.info["disc"][2], lathe([(b, r), (b * .62, r * .62), (b * .6, .001)], wheels, ang=.7), .75))]
        return o
    c, near, share = lit(FINE, 128 if not QUICK else 12); base = getattr(c, "base", (None, 0))[0]
    if not QUICK: WHOLE[0] = 1; _, w, _ = lit(FINE, 64); WHOLE[0] = 0; w = one(c, w); far = [seen(c, w, .035, ("strap", "carpet")), seen(c, w, .11, HIDDEN, 14), seen(c, w, .26, HIDDEN + ("clear", "cloth", "seat", "busseat", "chrome"), 8, .10)]
    for sfx in ("", "-s"):
        if os.environ.get("ONLY", sfx or "pc") != (sfx or "pc"): continue # (ONLY=-s: the phone's, ONLY=pc)
        box, lods = Box(), []
        for i, (parts, n) in enumerate(zip([near, *far] if not QUICK else [near], BUDGET[sfx])):
            if sfx and i == 0: parts = {a: [e for e in x if getattr(e[1], "keep", 1.) != PC] for a, x in parts.items()}
            n = max(n * share, min(n3(parts) * .5, n * .12) if base else 0) * SHARE.get(name, 1.); got = less(parts, times, n, dear if i < 2 else lambda k, p: dict(black=.3, dark=.5, cloth=.1, seat=.2, chrome=.8, tyre=2.).get(k, dear(k, p)), PANELS) if n3(parts) > n else parts; o = []; tr = 0
            for (p, h), x in got.items():
                for g in (0, 1):
                    y = [e for e in x if (e[0] in SEE) == bool(g)]
                    if y: key = f"{i}{p}{'h' if h else 'w'}{'g' if g else ''}"; tr += put(box, key, y, KINDS, *FINENESS[sfx]) * times(p, h); o.append([key, p, int(h), g])
            lods.append(o); print(name + sfx, i, tr, "triangles")
        finish(name, sfx, out, c, base, lods, box)
def finish(name, sfx, out, c, base, lods, box):
    info = json.dumps(dict(form=FORM, name=name, base=base, step=FINENESS[sfx][1], bits=FINENESS[sfx][0], info=c.info, kinds=KINDS, lods=lods, at=box.at), default=lambda v: v.tolist() if hasattr(v, "tolist") else float(v)).encode(); info += b" " * (-(len(info) + 4) % 4); os.makedirs(out, exist_ok=True); b = gzip.compress(len(info).to_bytes(4, "little") + info + b"".join(box.b), 9, mtime=0); open(f"{out}/{name}{sfx}.bin", "wb").write(b); print(name + sfx, len(b) // 1024, "KB")
    if DEBUG: z = {}; [z.__setitem__(k[-1], z.get(k[-1], 0) + len(gzip.compress(box.b[i], 9))) for i, k in enumerate(box.at)]; print(z)
if __name__ == "__main__":
    if sys.argv[1] == "show":
        from cars_show import show; c = CARS[sys.argv[2]](FINE); k = {}; [k.__setitem__(a, k.get(a, 0) + len(m.T)) for a, m in c.whole()]; print(c.tris(), "triangles", sorted(k.items(), key=lambda x: -x[1])); show([(a, m.V, m.N, m.T) for a, m in c.whole()], sys.argv[3], sys.argv[4], sys.argv[5:], colours=LOOK)
    elif sys.argv[1] == "pack":
        import bpy
        for n in sys.argv[3:] or CARS: pack(n, sys.argv[2])
