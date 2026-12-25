# sticks.py OUT.jpg A.json [B.json ...]: every file three rows: from the side (from their left), from behind (as the game's camera saw them), from above
import sys, json, math
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]; W, H1, H2 = 150, 250, 170; SC = 118
S = [json.load(open(f)) for f in files]; n = max(len(s["F"]) for s in S); im = Image.new("RGB", (W * n, (2 * H1 + H2) * len(S)), "white"); d = ImageDraw.Draw(im)
PEL,S1,S2,S3,NECK,HEAD,CLA,UP,LOW,HAND,THIGH,CALF,FOOT,BALL = range(14); L, R = (30, 90, 220), (220, 50, 40)
def line(a, b, c, w): d.line([a, b], fill=c, width=w); r = w / 2; d.ellipse([a[0]-r, a[1]-r, a[0]+r, a[1]+r], fill=c); d.ellipse([b[0]-r, b[1]-r, b[0]+r, b[1]+r], fill=c)
for k, s in enumerate(S):
    y0 = k * (2 * H1 + H2)
    for i, f in enumerate(s["F"]):
        P = f["P"]; x0 = i * W; cx, cz = P[PEL][0], P[PEL][2]; gz, gx = s["F"][0]["root"][1], 0
        for v in (0, 1):  # 0: side, looking along +x ... their left is +x: seen from +x, ahead (z) is to the left; 1: from behind (from -z): left is on the left
            yb = y0 + H1 * (v + 1) - 14; ref = 0.30  # fixed place in the world, so that one sees them come and go
            pr = (lambda p: (x0 + W/2 - (p[2] - ref) * SC * 0.8, yb - p[1] * SC)) if v == 0 else (lambda p: (x0 + W/2 - p[0] * SC, yb - p[1] * SC))
            d.line([(x0, yb + 1), (x0 + W, yb + 1)], fill=(190, 190, 190))
            far = [0, 1] if v == 0 else [0, 1]
            order = sorted([0, 1], key=lambda q: P[THIGH + q*8][0] if v == 0 else -P[THIGH + q*8][2])
            for q in order:
                o, c = q * 8, (L, R)[q]
                line(pr(P[THIGH+o]), pr(P[CALF+o]), c, 7); line(pr(P[CALF+o]), pr(P[FOOT+o]), c, 6); pts = [pr(p) for p in f["pts"][q]]; line(pr(P[FOOT+o]), pts[1], c, 5); d.line([pts[0], pts[1], pts[2]], fill=(0, 0, 0) if f["down"][q] else c, width=3)
                line(pr(P[UP+o]), pr(P[LOW+o]), c, 4); line(pr(P[LOW+o]), pr(P[HAND+o]), c, 4)
            line(pr(P[THIGH]), pr(P[THIGH+8]), (90, 90, 90), 6); line(pr(P[PEL]), pr(P[S3]), (90, 90, 90), 8); line(pr(P[S3]), pr(P[NECK]), (90, 90, 90), 8); line(pr(P[UP]), pr(P[UP+8]), (90, 90, 90), 6); h = P[HEAD]; hp = pr([h[0], h[1] + 0.09, h[2]]); d.ellipse([hp[0]-11, hp[1]-13, hp[0]+11, hp[1]+13], outline=(60, 60, 60), width=3); a = math.radians(f["yaw"][2]); nose = pr([h[0] + 0.17 * math.sin(a), h[1] + 0.08, h[2] + 0.17 * math.cos(a)]); d.line([hp, nose], fill=(0, 150, 0), width=4)
            if v == 0: rx = x0 + W/2 - (f["root"][1] - ref) * SC * 0.8; d.line([(rx, yb), (rx, yb + 9)], fill=(0, 0, 0), width=3); d.text((x0 + 3, y0 + 2), f"{f['t']}ms v{f['v']:.1f} {f['tk']}", fill=(0, 0, 0)); d.text((x0 + 3, y0 + 13), "h%d c%d H%d" % tuple(round(abs(y)) for y in f["yaw"]), fill=(0, 0, 0))
        # above: z up on the page, x to the left (as seen from above with their left on the left)
        yb = y0 + 2 * H1 + H2 / 2; pr = lambda x, z: (x0 + W/2 - x * SC, yb - (z - 0.25) * SC * 0.95); d.line([(x0, y0 + 2*H1), (x0, y0 + 2*H1 + H2)], fill=(220, 220, 220))
        for q in (0, 1): p = f["pts"][q]; c = (L, R)[q]; d.line([pr(p[0][0], p[0][2]), pr(p[1][0], p[1][2]), pr(p[2][0], p[2][2])], fill=c, width=9 if f["down"][q] else 3)
        for (a, b), c, w in (((THIGH, THIGH+8), (90, 90, 90), 5), ((UP, UP+8), (240, 150, 0), 4)): line(pr(P[a][0], P[a][2]), pr(P[b][0], P[b][2]), c, w)
        for b, ang, c, l in ((PEL, 0, (90, 90, 90), .22), (S3, 1, (240, 150, 0), .26), (HEAD, 2, (0, 150, 0), .3)): a = math.radians(f["yaw"][ang]); d.line([pr(P[b][0], P[b][2]), pr(P[b][0] + l*math.sin(a), P[b][2] + l*math.cos(a))], fill=c, width=2)
        r = pr(f["root"][0], f["root"][1]); d.ellipse([r[0]-4, r[1]-4, r[0]+4, r[1]+4], outline=(200, 0, 200), width=2)
    d.text((3, y0 + 2 * H1 + 3), f"{s['who']} {s['kind']} {s['t0']} {s['told']}", fill=(0, 0, 0))
im.save(out, quality=90); print(im.size)
