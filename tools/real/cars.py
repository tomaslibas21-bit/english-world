"""The town's cars, modelled and packed: python3 cars.py show NAME OUT.jpg [clay|zebra|paint] VIEW ...; python3 cars.py pack OUT_DIR [NAME ...]
Each car is a function that adds its parts to a Car. Shapes of our own: the marque is Garza (a heron), none of them a real make."""
import numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cars_kit import *
from cars_parts import *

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
        o = rim(calm(p, q.tol * .25), .0025, .014, 1, .010 * (n == 'rest'), also=lambda x: ~lip(x)); o = rim(o, .012, .05, 3, 0, also=lambda x: lip(x) & (x[:, 1] > .85), down=(0, -1, 0)) if n in ("door", "rest", "wing") else o; c.add("paint" if n == "rest" else n, o, "door" if n == "door" else "body")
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
# ---- closed cars: one way of cutting them, each with its own lines
FRONT, BACK = lambda z: (lambda p: z - p[:, 2]), lambda z: (lambda p: p[:, 2] - z)
OVER, UNDER = lambda y: (lambda p: y - p[:, 1]), lambda y: (lambda p: p[:, 1] - y)
def both(*f): return lambda p: np.max([g(p) for g in f], 0)
def coach(c, d, band=None):
    """cuts a closed body into glass, doors, wings, lids, bumpers and lamps and adds what sits on it; `band`: a stripe in a second colour (from, to)"""
    q = c.q; R, zf, zr = d.R, d.zf, d.zr; C = c.info; S, m, n = body(c, d); m = join([m, n]); bl = d.belt; far = lambda p: .45 - p[:, 0] # (the joint of the two is known to `sheets`)
    for w, r in ((zf, d.af), (zr, d.ar)): m = cut(m, inside(arch(w, R + .004, r, d.get("ak", 1.)), "side"), S, both(OVER(0), lambda p: .5 - p[:, 0]))
    # ---- glass: side windows, windscreen, back window
    up = OVER(bl + .008)
    for o, pc in d.windows: D = inside(o, "side"); m = fit(m, D, S); g, m = split(m, both(D, up, far), S); c.add("glass", M(g.V - g.N * .005, g.N, g.T), pc); frames(c, S, o, "side", pc, kind=d.get("seal", "rubber"))
    for o, a, sg in ((d.screen, FRONT(.05), 1), (d.rearwin, BACK(d.zback), -1)):
        D = inside(o, "front"); m = fit(m, D, S); g, m = split(m, both(D, a, up), S); c.add("glass", M(g.V - g.N * .004, g.N, g.T)); o = o[o[:, 0] > -.9]; e = even([(0, d.mid[sg][0]), *o, (0, d.mid[sg][1])], .05 / max(q.k, .5)); e[[0, -1], 0] = 0; c.add(d.get("seal", "rubber"), strip(S, S.front(e, sg), .022, .004, 4))
    # ---- panels
    fd = d.fdoor; F, m = part(m, inside(outline(fd), "side"), S, also=far); P = [("door", F, "door", {})]; K = None
    if "rdoor" in d: K, m = part(m, inside(outline(d.rdoor), "side"), S, also=far); P.append(("rear", K, "body", {}))
    x, m = part(m, inside(d.hood, "top"), S, also=both(OVER(d.hoody), BACK(9) if "hoodz" not in d else FRONT(d.hoodz))); P.append(("hood", x, "body", {}))
    if "boot" in d: b = inside(d.boot, "top"); x, m = part(m, lambda p: smax(b(p), d.booty - p[:, 1], .04), S); P.append(("boot", x, "body", {}))
    if "gate" in d: b = inside(d.gate, "front"); x, m = part(m, b, S, also=BACK(d.zback + .02)); P.append(("boot", x, "body", {}))
    fk, bk = along(d.fbump, "side"), along(d.bbump, "side"); N, m = part(m, lambda p: -fk(p), S, also=FRONT(zf + .1)); E, m = part(m, bk, S, also=BACK(zr - .1))
    zw = fd[1][0]; wing, m = part(m, lambda p: zw - p[:, 2], S, also=UNDER(d.yb(zw) + .028)); cowl, m = split(m, both(inside(d.cowl, "top"), OVER(bl - .03), UNDER(d.ws[1] + .11)), S); c.add("black", cowl.lies())
    # lamps, grille, air intake: out of the front and the back
    fl = inside(d.flamp, "front"); wing = fit(wing, fl, S); L1, wing = split(wing, both(fl, FRONT(d.zn - .34)), S)
    if "amber" in d: amb, L1 = split(L1, lambda p: d.amber - p[:, 0], S); c.add("amber", M(amb.V - amb.N * .002, amb.N, amb.T).lies())
    lampbox(c, L1, S, d.get("lampdeep", .06)); [bowl(c, x, y, S.front([(x, y)])[0, 2] - dz, r) for x, y, r, dz in d.bowls]
    if "grille" in d: g = inside(d.grille, "front"); wing = cut(wing, g, S, FRONT(d.zn - .34));
    if "intake" in d: N = cut(N, inside(d.intake, "front"), S, FRONT(d.zn - .34))
    rl = inside(d.rlamp, "front"); lampy = []
    for k, (nm, p, pc, kw) in enumerate(P):
        if nm == "boot": p = fit(p, rl, S); x, p = split(p, both(rl, BACK(-d.zt + .27)), S); lampy.append(x); P[k] = (nm, p, pc, kw)
    m = fit(m, rl, S); x, m = split(m, both(rl, BACK(-d.zt + .27)), S); lampy.append(x)
    for x in lampy:
        for nm, y0, y1, x0, x1 in d.rparts: o, x = split(x, both(OVER(y0), UNDER(y1), lambda p: x0 - p[:, 0], lambda p: p[:, 0] - x1), S); c.add(nm, rim(M(o.V - o.N * .001, o.N, o.T), .002, .02, 1).lies())
    P += [("front", N, "body", {}), ("back_", E, "body", {}), ("wing", wing, "body", {}), ("rest", m, "body", dict(flange=.010))]; near = inside(outline(fd), "side"); hole = lambda x: (np.abs(near(x)) < .012) & (x[:, 1] < bl - .012); on = lambda x: (np.abs(x[:, 1] - band[0]) < 1e-3) | (np.abs(x[:, 1] - band[1]) < 1e-3)
    KD = d.get("kinds", {}); kind = lambda n: KD.get(n, n if n in ("door", "hood", "boot", "wing") else "paint")
    for nm, p, pc, kw in P:
        if band and nm not in ("hood", "boot", "front", "back_"):
            lo, r = split(p, UNDER(band[0]), S); mid, hi = split(r, UNDER(band[1]), S)
            for kd, o in ((kind(nm), lo), ("paint2", mid), (kind(nm), hi)): sheets(c, d, kd, o, pc, skip=on, **kw)
        else: sheets(c, d, kind(nm), p, pc, **kw)
    # the doors' depth, the openings' depth, the lining of roof and pillars
    def wall(p, e, kind, pc, w): u, o, pos = rims(p, e); a = p.V[u] + o * .0025 - p.N[u] * .0165; k = len(u); c.add(kind, M(np.r_[a, a - [w, 0, 0]], np.r_[o, o], np.r_[np.c_[pos[e[:, 0]], pos[e[:, 0]] + k, pos[e[:, 1]]], np.c_[pos[e[:, 1]], pos[e[:, 0]] + k, pos[e[:, 1]] + k]]), pc)
    for p, pc in ((F, "door"), (K, "body")):
        if p is not None: p = calm(p, q.tol * .25); wall(p, border(p, lambda x: x[:, 1] < bl - .015), "paint", pc, .075)
    p = calm(m, q.tol * .25); wall(p, border(p, hole), "paint", "body", .10)
    for nm, p, pc, _ in P:
        if nm in ("door", "rear", "rest", "boot"): c.add("lining", back(split(p, both(OVER(bl + .02), lambda x: x[:, 2] - zw - .02), S)[0], .020), pc)
    for w, r in ((zf, d.af + .014), (zr, d.ar + .014)): well(c, S, w, R + .004, r, d.get("wellx", .42))
    wheel(c, R, d.rim, d.tw, d.wheel, [(d.track, zf), (d.track, zr)])
    # ---- what sits on it
    fz = lambda x, y: S.front(np.c_[np.maximum(x, 1e-6), np.broadcast_to(y, np.shape(x))])[:, 2]
    if "grille" in d:
        o = d.grille[d.grille[:, 0] > -.9]; ya, yb = o[:, 1].min(), o[:, 1].max(); w = o[:, 0].max(); xs = np.linspace(w - .012, 0, q.n(6, 2)); f0 = fz(xs, (ya + yb) / 2)
        for y in np.linspace(ya, yb, d.bars + 2)[1:-1]: c.add(d.get("barkind", "black"), sweep(np.c_[xs, np.full(len(xs), y), fz(xs, y) - .014], [(-.02, -.006), (.004, -.004), (.006, 0), (.004, .004), (-.02, .006)], ang=.6))
        c.add("dark", grid(A([[(x, y, z - .075) for x, z in zip(np.r_[0, w * .5, w + .015], fz(A([0, w * .5, w]), (ya + yb) / 2))] for y in (ya - .012, yb + .012)]), flip=True))
        e = even([(0, d.gmid[0]), *o, (0, d.gmid[1])], .06); e[[0, -1], 0] = 0; c.add(d.get("grillekind", "chrome"), strip(S, S.front(e), .012, .005, 4))
    if "badge" in d: y = d.badge; z = S.front([(0, y)])[0, 2]; c.add("chrome", lathe([(-.03, .034), (0, .034), (.005, .031), (.006, .028)], q.n(24, 8), (0, y, z + .004), (0, 0, 1)), half=False); c.add("sheet", M(*disc(.028, .0065, "emblem", q.n(20, 8), (0, y, z + .004))), half=False)
    if "intake" in d: o = d.intake; ya, yb, w = o[:, 1].min(), o[:, 1].max(), o[:, 0].max(); xs = A([w, w * .6, 0]); c.add("dark", grid(A([[(x, y, z - .07) for x, z in zip(xs[::-1], fz(xs[::-1], (ya + yb) / 2))] for y in (ya - .012, yb + .012)]), flip=True)); [c.add("black", sweep([(x, y, z - .012) for x, z in zip(xs, fz(xs, y))], [(-.01, -.004), (.006, -.004), (.006, .004), (-.01, .004)], ang=.5)) for y in np.linspace(ya, yb, 4)[1:-1]]
    for y0, w, segs in d.get("strips", ()):
        for a, b, pc in segs: z = np.linspace(a, b, max(2, int(abs(a - b) / .12))); c.add("black", strip(S, S.side(np.c_[z, z * 0 + y0]), w, .010, 5, taper=.6), pc)
    for sg, y1, ze, w in d.get("bstrips", ()): t = np.linspace(0, .70, 9); p = S.front(np.c_[t, t * 0 + y1], sg); z = np.linspace(p[-1, 2] - sg * .06, ze, 4); p = np.r_[p, S.side(np.c_[z, z * 0 + y1])]; c.add("black", strip(S, even(p if sg < 0 else p[::-1], .07), w, .012, 5))
    for z, y, pc in d.handles: handle(c, S, z, y, pc, bright=d.get("bright", False), kind=d.get("handlekind", kind("door")))
    mirror_(c, d.mirrorat, kind=d.get("mirrorkind", "paint"), **d.get("mirrorsize", {}))
    if "gutter" in d: rr = np.linspace(*d.gutter[0], q.n(12, 5)); c.add("rubber", strip(S, S.top(np.c_[np.interp(rr, *d.gutter[1]), rr]), .011, .0035, 4, taper=1.))
    if "beltline" in d: z = np.linspace(d.beltline[0][-1], d.beltline[0][0], q.n(14, 5)); c.add("chrome", strip(S, S.side(np.c_[z, np.interp(z, *d.beltline)]), .009, .004, 4, taper=1.))
    fy, ry = d.plates; number(c, (0, fy, S.front([(0, fy)])[0, 2] + d.get("plateout", .010)), (1, 0, 0), (0, 1, 0), frame="black"); s = S.normal(S.front([(0, ry)], -1))[0]; number(c, S.front([(0, ry)], -1)[0] + s * .004, (-1, 0, 0), np.cross(s, (-1, 0, 0)), frame="black"); hy = d.get("lidgrip", ry + .105); c.add(d.get("gripkind", "paint"), rbox((.44, .030, .030), .010, (2, 1, 1), q.n(2, 1), at=(0, hy, S.front([(0, hy)], -1)[0, 2] - .010)), half=False)
    if q.small:
        yw = d.mid[1][0]
        for x0, l in ((-.02, .52), (-.50, .44)): b = S.front([(x0, yw - .035)])[0] + [0, .012, .015]; W1 = lambda x, y: S.front([(x, y)])[0] + [0, .006, .008]; q0, q1 = W1(x0 + .02, yw + .012), W1(x0 + l, yw + .04); mid = lerp(q0, q1, .55) + [0, .006, .010]; c.add("black", tube([b, lerp(b, mid, .5) + [0, .012, .012], mid], .005, 5), half=False); c.add("black", sweep([q0, lerp(q0, q1, .5) + [0, .001, .002], q1], [(-.004, -.006), (.004, -.006), (.002, .007), (-.002, .007)], (0, .6, .8)), half=False)
        z = d.get("aerial", .12); y = S.top([(0., z)])[0, 1]; c.add("black", tube([(0, y, z), (0, y + .17, z - .26)], .0022, 4), half=False); c.add("black", rbox((.03, .012, .05), .005, seg=1, at=(0, y - .002, z)), half=False)
        if "cap" in d: c.add("dark", strip(S, S.side(ring(*d.cap, 24)), .004, .0006, 3, closed=True), half=False)
    # ---- inside
    modern(c, d, d.seats, dash=d.get("dash", "plastic")); trim(c, d, fd[1][0] - .05, fd[-1][0] + .017, "door", crankz=C["wheel"]["at"][2] + .155)
    z = d.trimto; trim(c, d, fd[-1][0] - .025, z, "body", crankz=fd[-1][0] - .2 if K is not None else None)
    if "shelf" in d: z0, z1, y, w = d.shelf; c.add("black", grid(A([[(x, y, z) for z in (z0, z1)] for x in (0, w)]), flip=True))
    mx, my, mz = C["mirror"]; yr = lambda z: S.top([(.3, z)])[0, 1] - .034; vz = mz - .10; vr = d.get("visor", 1.22); c.add("lining", rbox((.40, .125, .016), .007, (2, 1, 1), 1).turn(rot([1, 0, 0], vr)).move([.33, yr(vz - .05) - .035, vz]).lies()); c.add("black", tube([(0, yr(mz + .03) + .02, mz + .06), (0, my + .02, mz + .012)], .007, 6), half=False); c.add("black", rbox((.23, .064, .024), .010, (2, 1, 1), q.n(2, 1), at=(0, my, mz + .006)), half=False); c.add("mirror", grid(A([[(x, y, mz - .0068) for y in (my - .025, my + .025)] for x in (-.105, .105)]), flip=True), half=False); d.get("rosary", True) and rosary(c, 0, my - .03, mz + .006)
    zb = fd[-1][0]; w = d.inw; hs = C["driver"]["hip"]; pts = [(S.side([(zb, y)])[0, 0] - .045, y, zb + .01) for y in (d.roof(zb) - .24, bl + .04)]; c.add("black", sweep([*pts, (w - .07, hs[1] + .14, zb + .03), (w - .10, hs[1] - .14, zb + .05)], [(-.022, -.001), (.022, -.001), (.022, .001), (-.022, .001)], (-1, 0, .1), ang=.3))
    under(c, zf, zr, d.get("wellx", .42), d.track, R, d.floory, (d.zn - .12, -d.zt + .12), d.get("exhaust", -.42)); c.info["stands"] = dict(front=zf, back=zr, side=d.track, r=R); c.info["size"] = [max(d.zn, d.zt) + .005, d.P(0.), d.roof(-.2) + .005]; c.info["hinge"] = [d.P(zw) - .05, .6, zw - .012]; c.info["roofed"] = True; return S
def places(x, y, z, tilt=.46, r=.188, back=None, floor=.285, lean=.36, door=.775, belt=.905, mirror=(0, 1.292, .335), dz=.425, dy=.385):
    """where one sits, from the driver's hip: the same way of sitting in every car"""
    C = dict(driver=dict(hip=[x, y, z], lean=lean, floor=y - floor), passenger=dict(hip=[-x, y, z], lean=lean, floor=y - floor), back=[], wheel=dict(at=[x, y + dy, z + dz], r=r, tilt=tilt, rim=.0145), gas=[x - .10, y - .155, z + .89], rest=[-x, y - .17, z + .88], door=[door, belt, z + .07], mirror=list(mirror))
    if back: C["back"] = [dict(hip=[s * back[0], back[1], back[2]], lean=back[3], floor=back[1] - .295) for s in (1, -1)]
    return C
def chairs(C, w=.50, bench=1.30, n=5, kind="cloth", rear=9, back=.50, head=True):
    """two front seats and a bench"""
    s = [((C["driver"],), dict(w=w, head=head, kind=kind, n=n)), ((C["passenger"],), dict(w=w, head=head, kind=kind, n=n))]; b = C["back"]; return s + ([((dict(hip=[0, *b[0]["hip"][1:]], lean=b[0]["lean"]),), dict(w=bench, back=back, n=rear, kind=kind, base=b[0]["floor"]))] if b else [])

# ---- a plain saloon of the nineties; the taxi and the police car made from it
def sedan(q=FINE, name="sedan"):
    c = Car(name, q); is_taxi = name == "taxi"; C = c.info = places(.36, .50, -.22, back=(.34, .52, -1.04, .38))
    d = Spec(R=.312, zf=1.30, zr=-1.27, ra=.35, af=.352, ar=.348, rim=.178, tw=.175, track=.735, wheel="alloy7" if name == "sedan" else "steel",
        P=line((-2.2, .775), (-1.7, .815), (-1.27, .832), (-.3, .845), (.6, .843), (1.3, .826), (1.8, .79), (2.2, .74)), ys=line((-2.2, .835), (-1.27, .805), (0, .775), (1.3, .745), (2.2, .69)), yb=line((-2.2, .925), (-1.9, .95), (-1.5, .952), (-.8, .925), (.6, .902), (1.0, .885), (1.5, .832), (1.95, .745), (2.2, .67)), hc=line((-2.2, .955), (-1.9, .985), (-1.5, .985), (-.8, .95), (.6, .955), (1.0, .945), (1.5, .892), (1.95, .795), (2.2, .705)), lo=line((-2.2, .27), (-1.7, .225), (-.9, .19), (.9, .19), (1.7, .20), (2.2, .235)),
        low=line((0, 0), (.08, .006), (.2, .004), (.32, .010), (.44, .034), (.56, .075)), zn=2.135, zt=2.13, bn=.20, bt=.14, nose=line((.18, -.09), (.25, -.03), (.33, .004), (.44, .006), (.50, -.006), (.545, -.030), (.62, -.040), (.70, -.075), (.8, -.17)), tail=line((.2, .09), (.28, .03), (.36, 0), (.47, 0), (.52, .010), (.56, .030), (.7, .036), (.85, .046), (.95, .07)), rc=(.12, .10), rt=.055, crown=.80,
        gw=line((-1.6, .70), (-1.0, .752), (-.2, .772), (.5, .765), (1.0, .735)), t1=.26, t2=.18, ws=(1.03, .945, 1.68, .17, .018), bl=(1.55, .955, 1.30, .12, .02), roof=line((-1.2, 1.375), (-.7, 1.416), (-.2, 1.425), (.25, 1.408), (.5, 1.375)), rc_=.045, zr_=(-1.02, .32), inw=.745, belt=.905, dashy=.900, rearz=-1.18,
        windows=[(outline([(.70, .938, .02), (.115, 1.318, .05), (-.345, 1.332, .03), (-.365, .934, .02)]), "door"), (outline([(-.465, .934, .02), (-.445, 1.332, .03), (-.80, 1.312, .07), (-1.115, 1.055, .06), (-1.12, .955, .03)]), "body")],
        screen=outline([(-1, .990), (.45, .978), (.655, .952, .035), (.535, 1.352, .055), (-1, 1.378)]), rearwin=outline([(-1, 1.005), (.40, 1.000), (.585, .985, .05), (.50, 1.338, .06), (-1, 1.362)]), mid={1: (.990, 1.378), -1: (1.005, 1.362)}, zback=-.7,
        fdoor=[(.735, .27, .06), (.775, .60), (.79, .895, .03), (.10, 1.368, .07), (-.40, 1.383, .02), (-.415, .27, .05)], rdoor=[(-.30, .27), (-.30, 1.383), (-.80, 1.362, .09), (-1.165, 1.06, .08), (-1.165, .86, .2), (-.985, .62, .2), (-.86, .27, .05)],
        hood=outline([(-1, 1.10), (.50, 1.035), (.735, .93, .03), (.715, 1.45), (.60, 1.955, .10), (.3, 2.02, .4), (-1, 2.03)]), hoody=.66, boot=outline([(-1, -1.655), (.55, -1.625, .05), (.655, -1.60, .04), (.665, -3), (-1, -3)]), booty=.575,
        fbump=[(1.60, .1), (1.615, .30), (1.665, .535), (1.70, .552), (3, .552)], bbump=[(-1.60, .1), (-1.615, .30), (-1.665, .555), (-1.70, .572), (-3, .572)], cowl=outline([(-1, .80), (.64, .80), (.70, .95), (.5, 1.08), (-1, 1.12)]),
        flamp=outline([(.415, .585, .03), (1.2, .585), (1.2, .705), (.44, .700, .04)]), amber=.735, bowls=[(.51, .642, .040, .024), (.625, .642, .047, .024)], grille=outline([(-1, .598), (.33, .598, .02), (.345, .672, .02), (-1, .682)]), gmid=(.598, .682), bars=3, badge=.640, intake=outline([(-1, .285), (.44, .285, .02), (.50, .385, .03), (-1, .395)]),
        rlamp=outline([(.465, .600, .02), (1.2, .600), (1.2, .815), (.50, .815, .04)]), rparts=[("clear", 0, .665, 0, .60), ("amber", 0, .665, .6, 9), ("tail", .66, 9, 0, 9)],
        strips=[(.468, .040, [(.70, -.38, "door"), (-.445, -.86, "body"), (.95, .80, "body")])], bstrips=[(1, .455, 1.68, .046), (-1, .435, -1.68, .046)], handles=[(-.29, .795, "door"), (-1.03, .812, "body")], mirrorat=(.905, .985, .595), gutter=((.30, -1.05), ([-1.05, -.6, .0, .3], [.525, .560, .567, .545])), plates=(.345, .72), cap=(-1.49, .80, .068, .058), seats=chairs(C), trimto=-1.17, shelf=(-1.62, -1.18, .93, .60), floory=.212)
    if name == "sedan": d["beltline"] = ([-1.1, -.4, .7], [.940, .922, .926])
    S = coach(c, d, (.505, .632) if is_taxi else (.30, .60) if name == "police" else None); c.add("cloth", rbox((.24, .13, .08), .03, seg=q.n(2, 1), at=(.34, 1.03, -1.30)))
    if is_taxi:
        z0, y0 = -.24, 1.424; k = lambda v: np.clip(v / .165 + .5, 0, 1)
        def sg(v): o = v.copy(); o[:, 2] *= 1 - .36 * k(v[:, 1]); o[:, 0] *= 1 - .07 * k(v[:, 1]); return o
        c.add("load3", rbox((.62, .165, .24), .022, (1, 1, 1), q.n(3, 1), sg, (0, y0 + .115, z0), .9), half=False); c.add("black", rbox((.70, .03, .26), .010, seg=1, at=(0, y0 + .018, z0)), half=False); a = np.arctan(.0432 / .165)
        for s in (1, -1): c.add("sheet", board("sign", .50, .120, (0, y0 + .115, z0 + s * .1002), (s, 0, 0), (0, np.cos(a), -s * np.sin(a))), half=False)
        lettering(c, S, "taxi", (.62, .662, -.34, .822))
    if name == "police":
        lettering(c, S, "police", (.62, .655, -.34, .795)); y0 = 1.424; c.add("black", rbox((1.02, .035, .16), .012, seg=1, at=(0, y0 + .03, -.22)), half=False); c.add("tail", rbox((.42, .085, .19), .03, (2, 1, 1), q.n(3, 1), at=(.27, y0 + .088, -.22), ang=.9), half=False); c.add("beacon", rbox((.42, .085, .19), .03, (2, 1, 1), q.n(3, 1), at=(-.27, y0 + .088, -.22), ang=.9), half=False); c.add("steel", rbox((.12, .07, .17), .01, seg=1, at=(0, y0 + .08, -.22)), half=False)
    return c
def lettering(c, S, name, box, piece="door", n=(8, 7)):
    """the same words on both sides, to be read from both"""
    U = uvs(name); a, y0, b, y1 = box
    for s in (1, -1): o = patch(S, "side", box, n, .002, U); t = (a - o.V[:, 2]) / (a - b); o = M(o.V, o.N, o.T, np.c_[lerp(U[0], U[2], t if s > 0 else 1 - t), o.uv[:, 1]]).lies(); c.add("sheet", o if s > 0 else o.mirror(), piece if s > 0 or piece == "body" else piece + "-", half=False)
def taxi(q=FINE): return sedan(q, "taxi")
def police(q=FINE): return sedan(q, "police")
# ---- a small hatchback, five doors, bumpers of bare plastic
def hatchback(q=FINE):
    c = Car("hatchback", q); C = c.info = places(.35, .535, -.20, back=(.33, .56, -.93, .33), belt=.945, mirror=(0, 1.34, .335))
    d = Spec(R=.305, zf=1.20, zr=-1.20, ra=.34, af=.345, ar=.341, rim=.168, tw=.17, track=.725, wheel="steel",
        P=line((-2, .80), (-1.2, .832), (-.3, .840), (.6, .838), (1.2, .822), (1.7, .785), (2, .74)), ys=line((-2, .87), (-1.2, .845), (0, .812), (1.2, .775), (2, .71)), yb=line((-2, 1.0), (-1.6, 1.0), (-.8, .968), (.5, .942), (.95, .922), (1.4, .862), (1.75, .772), (2, .68)), hc=line((-2, 1.03), (-1.6, 1.03), (-.8, .99), (.5, .985), (.95, .975), (1.4, .918), (1.75, .822), (2, .715)), lo=line((-2, .27), (-1.55, .225), (-.8, .19), (.8, .19), (1.5, .20), (2, .235)),
        low=line((0, 0), (.08, .008), (.18, .004), (.32, .008), (.45, .032), (.58, .075)), slope=.36, zn=1.935, zt=1.925, bn=.21, bt=.15, nose=line((.18, -.09), (.25, -.03), (.33, .006), (.44, .008), (.50, -.004), (.545, -.030), (.62, -.045), (.70, -.085), (.8, -.19)), tail=line((.2, .09), (.28, .02), (.36, -.005), (.47, -.005), (.53, .008), (.565, .035), (.7, .038), (.9, .045), (1.05, .075)), rc=(.13, .11), rt=.055, crown=.80,
        gw=line((-1.9, .705), (-1.2, .745), (-.2, .767), (.5, .762), (1.0, .732)), t1=.24, t2=.16, ws=(.985, .975, 1.50, .16, .018), bl=(1.80, 1.02, .80, .11, .012), roof=line((-1.7, 1.415), (-1.3, 1.455), (-.6, 1.487), (-.1, 1.490), (.3, 1.466), (.5, 1.436)), rc_=.045, zr_=(-1.35, .35), inw=.742, belt=.945, dashy=.935, rearz=-1.10,
        windows=[(outline([(.655, .978, .02), (.105, 1.375, .05), (-.355, 1.392, .03), (-.375, .974, .02)]), "door"), (outline([(-.475, .974, .02), (-.455, 1.392, .03), (-.945, 1.380, .04), (-1.02, 1.00, .04)]), "body"), (outline([(-1.125, 1.02, .03), (-1.085, 1.365, .03), (-1.21, 1.355, .04), (-1.455, 1.05, .05)]), "body")],
        screen=outline([(-1, 1.018), (.45, 1.006), (.645, .982, .035), (.530, 1.412, .055), (-1, 1.440)]), rearwin=outline([(-1, 1.085), (.42, 1.08), (.575, 1.07, .06), (.505, 1.395, .07), (-1, 1.420)]), mid={1: (1.018, 1.440), -1: (1.085, 1.420)}, zback=-1.25,
        fdoor=[(.695, .27, .06), (.735, .62), (.75, .932, .03), (.085, 1.428, .07), (-.40, 1.448, .02), (-.417, .27, .05)], rdoor=[(-.30, .27), (-.30, 1.448), (-.985, 1.434, .05), (-1.075, 1.02), (-1.075, .86, .2), (-.91, .61, .2), (-.79, .27, .05)],
        hood=outline([(-1, 1.03), (.50, .975), (.72, .872, .03), (.705, 1.32), (.57, 1.765, .12), (.3, 1.825, .4), (-1, 1.835)]), hoody=.665, gate=outline([(-1, .585), (.58, .585, .05), (.635, .85), (.612, 1.06), (.535, 1.436, .05), (-1, 1.462)]),
        fbump=[(1.49, .1), (1.505, .30), (1.555, .535), (1.59, .552), (3, .552)], bbump=[(-1.50, .1), (-1.515, .30), (-1.565, .555), (-1.60, .572), (-3, .572)], cowl=outline([(-1, .75), (.62, .75), (.69, .89), (.5, 1.02), (-1, 1.06)]),
        flamp=outline([(.40, .590, .05), (1.2, .575), (1.2, .715), (.46, .715, .06)]), amber=.738, bowls=[(.555, .648, .050, .030)], grille=outline([(-1, .615), (.30, .615, .02), (.31, .668, .018), (-1, .676)]), gmid=(.615, .676), bars=1, badge=.646, intake=outline([(-1, .275), (.46, .275, .03), (.50, .40, .04), (-1, .41)]),
        rlamp=outline([(.652, .665, .02), (1.2, .665), (1.2, .985), (.640, .985, .05)]), rparts=[("clear", 0, .735, 0, 9), ("amber", .734, .815, 0, 9), ("tail", .814, 9, 0, 9)], kinds=dict(front="black", back_="black"), handlekind="black", mirrorkind="black",
        strips=[(.485, .036, [(.65, -.38, "door"), (-.455, -.78, "body")])], handles=[(-.29, .835, "door"), (-.985, .855, "body")], mirrorat=(.900, 1.02, .555), gutter=((.28, -1.42), ([-1.42, -.7, .0, .3], [.515, .555, .565, .545])), plates=(.335, .74), lidgrip=.875, cap=(-1.42, .82, .066, .056), seats=chairs(C, bench=1.26, back=.48), trimto=-1.12, shelf=(-1.62, -1.16, 1.005, .60), floory=.212)
    S = coach(c, d); p = S.front([(-.02, 1.115)], -1)[0]; c.add("black", tube([p + [0, -.03, .01], p + [.02, .02, -.012], p + [.26, .06, -.006]], .005, 5), half=False); return c

# ---- a square four by four with wide arches and its spare wheel on the back
def suv(q=FINE):
    c = Car("suv", q); C = c.info = places(.37, .80, -.20, back=(.36, .83, -1.02, .30), door=.845, belt=1.075, mirror=(0, 1.60, .37), floor=.29)
    d = Spec(R=.37, zf=1.38, zr=-1.36, ra=.43, af=.425, ar=.420, rim=.205, tw=.225, track=.785, wheel="alloy6",
        P=line((-2.3, .880), (-1.36, .915), (0, .922), (1.36, .908), (1.9, .885), (2.3, .845)), ys=line((-2.3, 1.0), (0, .975), (1.38, .955), (2.3, .905)), yb=line((-2.3, 1.10), (-1, 1.092), (.5, 1.078), (1.0, 1.064), (1.6, 1.022), (2.0, .965), (2.3, .89)), hc=line((-2.3, 1.13), (-1, 1.12), (.5, 1.105), (1.0, 1.102), (1.6, 1.070), (2.0, 1.012), (2.3, .93)), lo=line((-2.3, .43), (-1.7, .385), (-.9, .345), (.9, .345), (1.7, .385), (2.3, .43)),
        low=line((0, 0), (.1, .005), (.22, .002), (.34, .006), (.5, .022), (.65, .065)), slope=.42, zn=2.215, zt=2.19, bn=.10, bt=.07, nose=line((.33, -.08), (.41, -.015), (.49, .010), (.60, .010), (.645, -.004), (.67, -.028), (.80, -.034), (.90, -.050), (1.0, -.14)), tail=line((.35, .07), (.42, .01), (.50, -.005), (.61, -.005), (.65, .012), (.68, .035), (.9, .040), (1.1, .048), (1.3, .07)), rc=(.085, .07), rt=.050, crown=.86, flare=(.018, .06),
        gw=line((-2.1, .805), (-1, .838), (0, .846), (.6, .840), (1.0, .820)), t1=.19, t2=.10, ws=(1.045, 1.10, 1.02, .12, .012), bl=(2.135, 1.14, .20, .055, .010), roof=line((-2, 1.718), (-1.4, 1.748), (-.4, 1.760), (.2, 1.744), (.5, 1.712)), rc_=.045, zr_=(-1.75, .40), gr=(.055, .055, .055), inw=.815, belt=1.078, dashy=1.065, rearz=-1.32,
        windows=[(outline([(.74, 1.115, .02), (.225, 1.640, .05), (-.370, 1.655, .03), (-.388, 1.111, .02)]), "door"), (outline([(-.488, 1.111, .02), (-.470, 1.655, .03), (-1.115, 1.650, .04), (-1.135, 1.115, .04)]), "body"), (outline([(-1.245, 1.12, .04), (-1.225, 1.647, .04), (-1.825, 1.630, .05), (-1.885, 1.125, .05)]), "body")],
        screen=outline([(-1, 1.148), (.45, 1.140), (.715, 1.118, .035), (.625, 1.660, .055), (-1, 1.690)]), rearwin=outline([(-1, 1.175), (.55, 1.175), (.655, 1.170, .05), (.600, 1.640, .06), (-1, 1.662)]), mid={1: (1.148, 1.690), -1: (1.175, 1.662)}, zback=-1.7,
        fdoor=[(.755, .43, .06), (.795, .80), (.81, 1.062, .03), (.205, 1.692, .07), (-.415, 1.708, .02), (-.434, .43, .05)], rdoor=[(-.30, .43), (-.30, 1.708), (-1.160, 1.702, .05), (-1.188, 1.10), (-1.188, .97, .2), (-1.04, .76, .2), (-.895, .43, .05)],
        hood=outline([(-1, 1.13), (.60, 1.075), (.80, .98, .03), (.785, 1.5), (.735, 2.105, .06), (-1, 2.150)]), hoody=.872, gate=outline([(-1, .675), (.665, .675, .05), (.715, .95), (.715, 1.12), (.640, 1.690, .05), (-1, 1.712)]),
        fbump=[(1.82, .1), (1.825, .45), (1.85, .650), (1.875, .665), (3, .665)], bbump=[(-1.80, .1), (-1.805, .45), (-1.83, .655), (-1.855, .670), (-3, .670)], cowl=outline([(-1, .85), (.70, .85), (.78, 1.0), (.5, 1.12), (-1, 1.16)]),
        flamp=outline([(.505, .700, .025), (1.2, .700), (1.2, .858), (.505, .858, .025)]), amber=.765, bowls=[(.635, .779, .064, .020)], grille=outline([(-1, .700), (.475, .700, .02), (.475, .858, .02), (-1, .862)]), gmid=(.700, .862), bars=5, badge=.780, barkind="chrome", intake=outline([(-1, .50), (.45, .50, .02), (.45, .59, .02), (-1, .59)]),
        rlamp=outline([(.738, .72, .02), (1.2, .72), (1.2, 1.065), (.738, 1.065, .02)]), rparts=[("clear", 0, .790, 0, 9), ("amber", .789, .870, 0, 9), ("tail", .869, 9, 0, 9)], kinds=dict(front="black", back_="black"), handlekind="black", mirrorkind="black", mirrorsize=dict(w=.17, h=.16), wellx=.44,
        strips=[(.600, .060, [(.70, -.40, "door"), (-.465, -.88, "body")])], handles=[(-.29, 1.005, "door"), (-1.065, 1.005, "body")], mirrorat=(.985, 1.185, .640), gutter=((.30, -1.85), ([-1.85, -.7, .0, .3], [.615, .645, .650, .640])), plates=(.545, .565), plateout=.012, lidgrip=.72, gripkind="black", seats=chairs(C, w=.52, bench=1.36, back=.52, n=6), trimto=-1.90, floory=.365, visor=1.0, exhaust=-.50, aerial=.18)
    S = coach(c, d)
    # wide arches of plastic, side steps, rails on the roof, the spare wheel
    for w, r, a0, a1 in ((d.zf, d.af, .16, np.pi - .16), (d.zr, d.ar, .16, np.pi - .16)): a = np.linspace(a0, a1, q.n(20, 8)); c.add("black", strip(S, S.side(np.c_[w + np.cos(a) * (r + .030), d.R + .004 + np.sin(a) * (r + .030)]), .070, .022, 5))
    c.add("black", tube([(.90, .40, .84), (.945, .395, .74), (.95, .395, 0), (.945, .395, -.72), (.90, .40, -.82)], .028, q.n(10, 5))); [c.add("black", tube([(.94, .395, z), (.70, .42, z)], .014, 5)) for z in (.5, -.5)]
    z = np.linspace(-.05, -1.80, 6); p = S.top(np.c_[np.full(6, .585), z]) + [0, .052, 0]; c.add("black", tube(np.r_[[p[0] + [0, -.05, .05]], p, [p[-1] + [0, -.05, -.05]]], .013, q.n(8, 5))); [c.add("black", rbox((.024, .06, .05), .008, seg=1, at=(.585, S.top([(.585, a)])[0, 1] + .024, a))) for a in (-.5, -1.2)]; [c.add("black", rbox((1.20, .016, .045), .006, seg=1, at=(0, S.top([(.585, a)])[0, 1] + .062, a)), half=False) for a in (-.45, -1.35)]
    t = Car("spare", q); wheel(t, d.R - .01, .20, .21, "steel", []); T = rot([0, 1, 0], np.pi / 2); at = A([.10, .955, -2.29]); [c.add(k, m.turn(T).move(at), half=False) for k, m, *_ in t.parts]; c.add("black", rbox((.20, .20, .10), .02, seg=1, at=at + [0, 0, .09]), half=False); c.info["size"][0] = 2.24; return c
CARS = dict(convertible=convertible, sedan=sedan, taxi=taxi, police=police, hatchback=hatchback, suv=suv)
LOOK = {**{k: ((.62, .16, .22), .35, 0, 1) for k in ("paint", "hood", "boot", "door", "wing")}, "dash": ((.62, .16, .22), .35, 0, 1), "chrome": ((.75, .76, .78), .08, 1), "mirror": ((.8, .8, .8), .02, 1), "alloy": ((.6, .6, .62), .3, .8), "steel": ((.12, .12, .12), .6, .5), "tyre": ((.02, .02, .02), .8), "rubber": ((.02, .02, .02), .6), "black": ((.02, .02, .02), .4), "wheelrim": ((.6, .55, .45), .3), "dark": ((.01, .01, .011), .7), "under": ((.03, .028, .025), .9), "white": ((.75, .72, .66), .6), "seat": ((.72, .62, .46), .45), "seat2": ((.62, .16, .22), .45), "carpet": ((.12, .08, .06), 1.), "top": ((.55, .47, .36), .9), "tail": ((.45, .008, .008), .12), "amber": ((.8, .28, .02), .12), "clear": ((.8, .8, .8), .1), "bulb": ((.9, .9, .85), .2), "wood": ((.12, .05, .02), .4), "paint2": ((.012, .2, .105), .3, 0, 1), "cloth": ((.12, .125, .135), .95), "lining": ((.5, .47, .4), .95), "plastic": ((.06, .058, .055), .6), "beacon": ((.01, .05, .4), .12), "load3": ((.7, .68, .6), .35), "sheet": ((.5, .5, .45), .4), "plate": ((.8, .8, .76), .4), "glass": ((.7, .8, .78), .02, 0, 0, .15), "lens": ((.9, .92, .95), .05, 0, 0, .25)}
KINDS = "paint hood boot door wing paint2 beacon dash chrome mirror alloy steel tyre white rubber black wheelrim dark under plastic seat seat2 cloth carpet top wood sheet plate tail amber clear bulb lining load1 load2 load3 glass lens".split()
SEE = ("glass", "lens")
PANELS = ("paint", "hood", "boot", "door", "wing", "paint2")
PLAIN = ("sheet", "plate", "carpet", "under", "dark", "dash", "mirror", "glass", "lens", "lining", "wheelrim", "tyre", "white", "tail", "amber", "clear", "beacon") # (few faces already)
def pack(name, out):
    """near (panels as made, everything small with fewer faces), then ever rougher ones; the phone begins with fewer"""
    from cars_pack import Box, bake, put, rough
    n3 = lambda x: sum(len(m.T) for _, m, _ in x)
    for sfx, q, near, mid in (("", FINE, 64000, 12000), ("-s", PHONE, 24000, 7000)):
        box, lods = Box(), []; c = CARS[name](q); light = bake([(k, m) for k, m, _ in c.whole(True)], samples=128); own = {}; [own.setdefault(i, []).append(a) for (_, _, i), a in zip(c.whole(True), light)]; parts = {}
        for i, (k, m, p, h) in enumerate(c.parts): parts.setdefault((p, h), []).append((k, m, np.mean(own[i], 0)))
        times = lambda p, h: 4 if p == "wheel" else 2 if h else 1; whole = sum(n3(x) * times(*k) for k, x in parts.items()); fixed = sum(n3([e for e in x if e[0] in (PLAIN if sfx else PLAIN + PANELS + tuple(KINDS) * (k[0] == "wheel"))]) * times(*k) for k, x in parts.items()); f = float(np.clip((near - fixed) / (whole - fixed), .5 if sfx else .75, 1))
        def level(got):
            """{(piece, half): sheets} into the file"""
            o = []; tr = 0
            for (p, h), x in got.items():
                for g in (0, 1):
                    y = [e for e in x if (e[0] in SEE) == bool(g)]
                    if y: key = f"{len(lods)}{p}{'h' if h else 'w'}{'g' if g else ''}"; tr += put(box, key, y, KINDS, *((9, .0006) if sfx else (10, .0004))) * times(p, h); o.append([key, p, int(h), g])
            lods.append(o); print(name + sfx, len(lods) - 1, tr, "triangles")
        def fewer(p, h, x, f): keep = PLAIN if sfx else PLAIN + PANELS + tuple(KINDS) * (p == "wheel"); a = [e for e in x if e[0] in keep]; b = [e for e in x if e[0] not in keep]; return a + (rough(b, n3(b) * f, h and p != "wheel") if b else [])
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
