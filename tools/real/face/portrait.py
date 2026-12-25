"""Bake the playable heads straight from the supplied three flat views.

From the root run python3 tools/real/face/portrait.py shots/targets/skin public/real
The geometry input is the shipped rig itself. No face detector, training data, browser
or external body model is required. All measurements below are in millimetres from
the left eye level and the vertical axis of the head, or pixels in the originals.
"""
import argparse
from pathlib import Path
import gzip
import json
import sys
import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from raster import raster, pick

# Use exactly the Catmull-Clark pass from the clothes baker (as in head_skin.py),
# without importing its dependencies on the original tailoring files.
source = (HERE.parent / 'hero_wear.py').read_text()
ops = {'np': np}
exec(source[source.index('def refine('):source.index('# ---- cutting out')], ops)
W, H = 2048, 1536


def head(who):
    with gzip.open(HERE.parents[2] / 'public/real' / ('hero-' + who + '.bin')) as f:
        info = json.loads(f.read(int.from_bytes(f.read(4), 'little')))
        data = f.read()
    layout = info['arrays']

    def words(key):
        start, n = layout[key][:2]
        a, b = np.frombuffer(data, np.uint8, n * 2, start).reshape(2, n).astype(int)
        return a + 256 * b

    lo, scale = layout['skin_q']
    a = words('skin').reshape(3, -1).T
    p = lo + ((np.cumsum((a >> 1) ^ -(a & 1), axis=0)) & 65535) * scale
    idx, last = [], -1
    for d in words('skin_f'):
        idx.append(last + 1 - d)
        last = max(last, idx[-1])
    off = np.array([0, info['eye']['l']['c'][1], info['hc'][2]])
    f, (v,) = ops['refine'](np.reshape(idx, (-1, 4)), [(p - off) * 1000])
    mouth = info['face']['mouth']
    d = np.linalg.norm((v - (np.array([mouth['half'], mouth['y'], mouth['z']]) - off) * 1000) * [1, 1, .5], axis=1)
    v[:, 1] -= .4 * smooth(20, 4, d)
    f = f[(v[f, 1] > -187).all(1)]
    return info, v, f


def smooth(a, b, d):
    t = np.clip((d - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def wrap(v):
    u = np.arctan2(v[:, 0], v[:, 2]) / 1.95
    return np.stack([(u * .5 + .5) * W, (98 - v[:, 1]) * (H / 268)], axis=-1)


# Each lid is traced from the tear duct to the temple. The two sides really
# differ. Keep that asymmetry, particularly at the inner ends of the brows.
LIDS = {
    'woman': [
        [(482,641),(459,627),(437,609),(411,596),(379,593),(347,596),(317,605),(291,619)],
        [(482,641),(456,644),(422,649),(381,653),(342,650),(311,635),(291,619)],
        [(679,640),(704,619),(735,596),(770,590),(803,593),(833,601),(862,617)],
        [(679,640),(714,646),(747,650),(785,651),(822,645),(848,632),(862,617)]],
    'man': [
        [(481,617),(450,597),(422,578),(393,572),(359,573),(326,580),(300,590),(276,602)],
        [(481,617),(449,620),(412,627),(372,629),(327,624),(295,614),(276,602)],
        [(688,617),(715,597),(745,578),(775,572),(810,572),(840,579),(863,587),(887,600)],
        [(688,617),(721,622),(759,628),(796,629),(837,625),(866,614),(887,600)]]
}
# Anchors on the face in mm and their correspondences on the scan.
PINS = {
    'woman': [
        (0,64,578,114),(-30,61,360,144),(30,61,799,142),(-51,45,208,265),(51,45,928,261),
        (-11,17,502,504),(-29,19,378,487),(-42,21,290,478),(-56,16,197,510),
        (11,17,657,504),(29,19,779,486),(42,21,864,474),(56,16,948,509),
        (0,0,580,613),(0,-32.5,586,844),(-8.2,-39.4,529,902),(8.2,-39.4,645,902),
        (-15.6,-40,477,903),(15.6,-40,695,903),(0,-45,586,938),
        (-25,-64.25,423,1076),(-16,-66.7,477,1080),(-8,-67.5,531,1081),(0,-67.73,585,1083),
        (8,-67.5,639,1081),(16,-66.9,697,1077),(25,-64.65,751,1068),
        (0,-61,584,1043),(-7,-59.9,533,1033),(7,-59.9,635,1033),
        (0,-78.3,585,1159),(-14,-75.5,488,1137),(14,-75.5,679,1135),
        (0,-109.6,582,1351),(-44,-69,285,1075),(44,-69,861,1072)],
    'man': [
        (0,69,579,136),(-34,73,345,115),(34,73,807,118),(-57,51,202,251),(57,51,965,254),
        (-11,16,516,499),(-31,18,383,480),(-45,19,287,477),(-61,13,181,511),
        (11,16,650,499),(31,18,782,480),(45,19,883,476),(61,13,972,511),
        (0,0,582,590),(0,-40,589,849),(-10,-45,521,898),(10,-45,662,898),
        (-18,-46,469,895),(18,-46,709,895),(0,-51,588,930),
        (-26,-74.7,416,1079),(-16,-75.1,482,1082),(-8,-75.5,536,1083),(0,-75.64,589,1086),
        (8,-75.5,640,1083),(16,-75.3,693,1082),(26,-75,756,1078),
        (0,-69,589,1040),(-7.4,-67.5,539,1031),(7.4,-67.5,637,1031),
        (0,-86,588,1154),(-15,-83.3,490,1135),(15,-83.3,686,1135),
        (0,-122,584,1386),(-49,-73,271,1060),(49,-73,899,1060)]
}


def bend(info, v, who, x, y):
    """Solve a continuous warp in front projection with a linear radial basis.
    Evaluate on a dense lattice. Check the actual interpolated displacements."""
    scale = 6.46 if who == 'man' else 6.86
    pins = list(PINS[who])
    held = []
    for j, sd in enumerate(('r', 'l')):
        for k, edge in enumerate(('up', 'low')):
            rim = v[info['rim'][sd][edge], :2]
            # Tiny return edges inside the duct are under the wet line.
            trace = np.array(LIDS[who][2*j+k])
            u = np.abs(rim[:, 0])
            dist = (u - u.min()) / np.ptp(u)
            a = (trace[:, 0] - trace[0, 0]) / (trace[-1, 0] - trace[0, 0])
            anchors = [0,5,6,7,8,9,10,12,16] if not k else [4,5,6,7,8,9]
            for i in range(len(rim)):
                px, py = [np.interp(dist[i], a, t) for t in trace.T]
                (pins if i in anchors else held).append((*rim[i], px, py))
    pts = np.array(pins)
    p, dest = pts[:, :2], pts[:, 2:]
    poly = np.c_[p, np.ones(len(p))]
    kernel = lambda xy: np.linalg.norm(xy[:, None] - p, axis=-1)
    mat = np.block([[kernel(p), poly], [poly.T, np.zeros((3, 3))]])
    weights = np.linalg.solve(mat, np.vstack((dest, np.zeros((3, 2)))))
    yy, xx = np.mgrid[-128:93:1., -90:91:1.]
    def eval_at(q):
        return kernel(q) @ weights[:-3] + np.c_[q, np.ones(len(q))] @ weights[-3:]
    grid = np.vstack([eval_at(q) for q in np.array_split(np.c_[xx.ravel(), yy.ravel()], 32)])
    grid = grid.reshape((*xx.shape, 2)).astype('f')
    def lut(a, b):
        return cv2.remap(grid, (a+90).astype('f'), (b+128).astype('f'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    err = np.linalg.norm(lut(p[:,0,None], p[:,1,None])[:,0] - dest, axis=1) / scale
    print(who, len(pts), 'front anchors, interpolation residual in mm, median/max', np.round([np.median(err),err.max()],3))
    # Check every remaining rim vertex against the original trace, independent
    # of the control points. This measures the projection before padding the lid.
    h = np.array(held)
    test = lut(h[:, 0, None], h[:, 1, None])[:, 0]
    margin = np.linalg.norm(test - h[:, 2:], axis=1) / scale
    print(who, len(h), 'held-out lid points, median/max mm', np.round([np.median(margin), margin.max()], 3))
    if max(err.max(), margin.max()) >= 1:
        raise ValueError(f'{who} facial registration exceeds 1 mm')
    return lut(x, y)


def soft(a, sigma):
    if sigma <= 9:
        return cv2.GaussianBlur(a, (0,0), sigma, borderType=cv2.BORDER_REPLICATE)
    sub = cv2.resize(a, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)
    return cv2.resize(cv2.GaussianBlur(sub, (0,0), sigma/4), a.shape[1::-1])


def mix(c, d, w):
    return c + (d - c) * w[...,None]


def sample(pic, u, v):
    return cv2.remap(pic, u.astype('f'), v.astype('f'), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)


def eyes(a, front, man):
    """Two iris discs plus sclera in the bottom 80 rows outside the neck.
    Fold a little of the visible lower arc over the occluded top. The window
    caught in the source is excluded so a new reflection can move on the eye.
    """
    centres = [(369,590,39), (794,589,39)] if man else [(378,612,38), (779,611,38)]
    for k, (cx, cy, r) in enumerate(centres):
        iy, ix = np.mgrid[-40:40,-40:40].astype('f') + .5
        u, v = ix/36, iy/36
        d = np.hypot(u,v)
        # Work only in the sector below the lashes. Reconstruct the pupil
        # separately in the shader. Avoid the photographed lower waterline.
        angle = np.arctan2(v, u)
        angle = np.where(angle < -.23, -angle-.46, angle)
        angle += .17 * smooth(0,-.8,v)
        scale = np.minimum(.995,d) * r
        rgb = sample(front,cx+scale*np.cos(angle),cy+scale*np.sin(angle)*.92)
        iris = (rgb+14.025)/269.025
        iris = np.clip(iris,0.,1.)**1.2
        # Separate the very narrow dark rim from the adjacent sclera.
        iris *= (1.-.48*smooth(.87,1.,d))[...,None]
        iris *= (1.-.75*smooth(.46,.29,d))[...,None]
        ox = 704+640*k
        a[-84:-4,ox-40:ox+40] = np.clip(iris[:,:,::-1]*255,0,255)
        # Each white comes from the two slivers either side of its own iris.
        for j,sgn in enumerate((-1,1)):
            sx = cx+sgn*(54+ix*.235)
            sy = cy+11.+.22*iy+sgn*.06*ix
            rgb = sample(front,sx,sy)
            white = ((rgb+14.025)/269.025)**1.2
            ox = 832+128*(2*k+j)
            a[-84:-4,ox-40:ox+40] = np.clip(white[:,:,::-1]*255,0,255)


def check_lip_line(info, path):
    """Compare the dark crease in the delivered WebP to the closed-mouth
    curve in heroSkin. This is a vertical alignment check in mm. It also
    catches a shift introduced during resampling or compression.
    """
    sheet = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)
    if sheet is None:
        raise OSError(f'Could not reopen {path}')
    h, w = sheet.shape
    mouth = info['face']['mouth']
    x = np.linspace(-.97, .97, 45) * mouth['half']
    y = (mouth['y'] - info['eye']['l']['c'][1]
         + mouth['corner'] * (np.abs(x) / mouth['half']) ** 2.6)
    z = mouth['z'] - 22 * x**2 - info['hc'][2]
    delta = np.linspace(-3, 3, 121)
    u = np.broadcast_to(w * (.5 + np.arctan2(x, z)/3.9) - .5, (len(delta), len(x)))
    v = h * (98 - y*1000 - delta[:, None])/268 - .5
    lum = cv2.remap(sheet, u.astype('f'), v.astype('f'), cv2.INTER_CUBIC)
    # Median across three neighbouring columns to ignore isolated dark hairs.
    stripe = np.median([lum[:, :-2], lum[:, 1:-1], lum[:, 2:]], axis=0)
    offset = np.abs(delta[np.argmin(stripe, axis=0)])
    print(path.name, len(offset), 'lip samples, median/max mm',
          np.round([np.median(offset), offset.max()], 3))


def portrait(who, src, dest):
    man = who == 'man'
    info, v, f = head(who)
    uv = wrap(v)
    f = f[(np.abs(uv[f,0] / W - .5) < .6).all(1)]
    tris = np.vstack((f[:,[0,1,2]], f[:,[0,2,3]]))
    it, b, _ = raster(uv, np.hypot(v[:,0], v[:,2]), tris, W, H)
    pos = pick(v, tris, it, b)
    # Pad the eye openings from their own rims. Projection across the front
    # should follow the surface continuously, even where an eyelid turns under.
    x, y, z = [np.ascontiguousarray(q) for q in pos.transpose(2,0,1)]
    theta = ((np.arange(W, dtype='f')+.5) / W - .5)[None,:] * 3.90
    angle = np.abs(theta)
    y = (98 - (np.arange(H, dtype='f')+.5) * (268/H))[:,None] * np.ones_like(x)
    void = (it < 0).astype(np.uint8)
    x = cv2.inpaint(x, void, 3, cv2.INPAINT_NS)
    z = cv2.inpaint(z, void, 3, cv2.INPAINT_NS)
    ax = np.abs(x)
    def read(k):
        path = src / f'{who}-{k}.png'
        image = cv2.imread(str(path))
        if image is None or image.shape[:2] != (1402,1122):
            raise ValueError(f'Expected the 1122 by 1402 flat portrait at {path}')
        return image[:,:,::-1].astype('f')
    front, three, side = map(read, ['front','3q','side'])
    # Front around the features. Oblique views supply temples and jaw. Only
    # one side was photographed, so borrow from it outside the far silhouette.
    coords = bend(info, v, who, x, y)
    # Protect the lids from sclera when a mip footprint crosses the free rim.
    # Extend a strip of actual lid margin into the opening on each side.
    u0, v0 = coords.transpose(2,0,1)
    for k in (0, 2):
        top, bottom = [np.array(sorted(q)) for q in LIDS[who][k:k+2]]
        on = (u0 >= top[0,0]) & (u0 <= top[-1,0]) & (angle < .67)
        above, below = [np.interp(u0[on], *q.T) for q in (top, bottom)]
        inside = v0[on]
        on_top = inside < (above+below)/2
        v0[on] = np.where(on_top, np.minimum(inside, above-2.), np.maximum(inside, below+2.))
    c = sample(front, u0, v0)
    u = (548 if man else 508) + (.525*z-.85*ax) * (6.36 if man else 6.82)
    q = sample(three, u, (594 if man else 619) - (6.29 if man else 6.8)*y)
    u = (232 if man else 176) + (6.44 if man else 7.07)*z + (1.14 if man else 1.33)*((87 if man else 77)-ax)
    s = sample(side, u, (616 if man else 643) - (6.25 if man else 6.81)*y)
    brow = smooth(6,13,y) * smooth(34,26,y)
    mid = smooth(.40, .79, angle) * smooth(6, 21, ax)
    mid *= 1 - smooth(-16,-9,y) * smooth(35,28,y) * smooth(.84,.72,angle)
    mid = np.maximum(mid,smooth(.68,.84,angle))
    mid *= 1 - smooth(-49,-62,y) * smooth(-92,-83,y) * smooth(41,32,ax)
    # At the temples the 3/4 scan is already in the shadow of the hair.
    # Hand over to the profile before that shadow, outside the brow tail.
    # Match the exposures on the skin between brow and hair. The profile
    # still supplies the individual roots, right out to the sideburn.
    temple = smooth(12,26,y)*smooth(64,43,y)
    mid = np.maximum(mid, smooth(.64,.74,angle)*smooth(15,24,y)*smooth(65,49,y))
    far = smooth(.85,1.24,angle)
    far = np.maximum(far,temple*smooth(.70, .90 if man else 1.07,angle))
    feather = smooth(.55,.78,angle)*smooth(1.17,.92,angle)
    q *= (1.-.029*temple*feather)[...,None]
    s *= (1.-(.077 if man else .103)*temple*feather)[...,None]
    # No brows from the side views, no second marks on the far cheek.
    use = np.maximum(mid, far)
    oblique = mix(q, s, far)
    mirrored = smooth(0,40,x) * smooth(-75,-61,y) * smooth(11,-5,y)
    spots = smooth(15,46,soft(oblique[:,:,1],8)-oblique[:,:,1])
    oblique = mix(oblique,soft(oblique,6),soft(spots*mirrored,1.5))
    c = mix(c, oblique, use)
    # Below the jaw the frontal photograph runs out of information. Rejoin
    # the body under the chin using the local position, not a row on the map.
    jaw = (122 if man else 109) - (1 - smooth(17,89,z)) * (41 if man else 35)
    seen = smooth(-jaw-6, -jaw+3, y) * smooth(1.94,1.77,angle) * smooth(92,75,y)
    seen *= smooth(7,22,c[:,:,0]-c[:,:,2]) + (1 - smooth(7,22,c[:,:,0]-c[:,:,2]))*smooth(-55,-35,y)
    # Fit the low frequency light of the softbox only on open skin. Pigment,
    # fine lines, and the darkness of a root stay at their measured location.

    ref = np.float32([.445,.220,.142] if man else [.532,.273,.182])
    lin = ((np.maximum(c,1) + 14.025)/269.025)**2.4
    lg = np.log(np.maximum(lin,.0015))
    lum = lg @ np.float32([.28,.56,.16])
    open_skin = (seen>.9) & (angle<1.12) & (y<55) & (y>-90) & (lum>-1.55)
    open_skin &= ((y>28) | ((y<-17) & ((ax>21) | (y>-33))))
    med = np.median(lg[open_skin],axis=0)
    # Calibrate the reference exposure/white point once for the game's film.
    # The falloff common to all channels varies with the scan viewing angle.
    lg -= med - np.log(ref)
    lg -= (.092*np.exp(-((y-28)/71)**2)*smooth(.8,.05,angle) - .045)[...,None]
    small = soft(lum, 1.15)
    pores = lum-small
    lines = small-soft(lum,6.0)
    patches = soft(lum,6.0)-soft(lum,29)
    free = smooth(-2.7,-1.65,small) * (1.-.6*brow)
    gain = .50*np.clip(pores,-.42,.19) + .39*np.clip(lines,-.34,.25) + .24*np.clip(patches,-.30,.24)
    if man:
        # Leave darker stubble at photographic contrast. Further gain here
        # darkens the lower face and turns the dense moustache roots to dots.
        whiskers = smooth(-38,-60,y)*smooth(-123,-108,y)
        gain *= 1.-.72*whiskers
    lg += (gain*free)[...,None]
    # The dark edge between lips is also cast by geometry. Compress only
    # that deep occlusion so the line can open into a speaking mouth.
    mouth = smooth(31,24,ax)*smooth(4,1,np.abs(y+(75.6 if man else 67.7)))
    lg += (.36 * mouth * np.clip(-lum-2.0,0,1.9))[...,None]
    rgb = np.exp(lg*.5)
    rgb = mix(np.sqrt(ref),rgb,soft(seen,3))
    a = np.rint(np.clip(rgb[:,:,::-1]*255,0,255)).astype(np.uint8)
    eyes(a, front, man)
    for suffix, width, quality in [('',W,92), ('-s',1280,84)]:
        out = dest / f'hero-{who}-face{suffix}.webp'
        im = a if width == W else cv2.resize(a,(width,width*3//4),interpolation=cv2.INTER_AREA)
        if not cv2.imwrite(str(out), im, [cv2.IMWRITE_WEBP_QUALITY, quality]):
            raise OSError(f'Could not write {out}')
        print(out,out.stat().st_size)
        check_lip_line(info, out)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('destination', type=Path)
    parser.add_argument('who', nargs='?', choices=['woman', 'man'])
    args = parser.parse_args()
    args.destination.mkdir(parents=True, exist_ok=True)
    for name in ([args.who] if args.who else ['woman', 'man']):
        portrait(name, args.source, args.destination)
