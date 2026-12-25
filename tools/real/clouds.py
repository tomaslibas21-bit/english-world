"""Fair-weather clouds for Puerto Colibri. Run python3 tools/real/clouds.py.

The wind and the sunlight are worked out here, once, in three dimensions.
The picture wraps east to west. Its upper half holds cover, the lower one
the square root of the light. The windows read the same two strips as the sky.
"""
from pathlib import Path
import math
import numpy as np
from numba import njit
from scipy.ndimage import distance_transform_edt, gaussian_filter
from PIL import Image

SUN = np.array([-.66, .56, .5])
SUN /= np.linalg.norm(SUN)
BASE = 900.   # metres
TOP = math.radians(70)
TAU = math.tau


def weather():
    # Azimuth in degrees, distance, half width and height in metres, then
    # a seed so we can move a bank and keep its shape. A few deep towers
    # down the coast. Low ones trail off to leeward, with clear air between.
    banks = [
        (14, 6400, 1130, 780, 283), (45, 4900, 985, 1020, 319), (59, 5700, 620, 340, 293),
        (92, 6900, 1350, 850, 271), (125, 4700, 1200, 1460, 321), (159, 6800, 920, 580, 273),
        (182, 5100, 1170, 1170, 309), (203, 5900, 690, 390, 290),
        (243, 5050, 1280, 1300, 316), (256, 6200, 580, 315, 287),
        (292, 5950, 1180, 800, 288), (301, 5100, 550, 385, 310), (341, 5100, 1320, 690, 311),
    ]
    rng = np.random.default_rng(42)
    groups = []
    for az, dist, r, h, seed in banks:
        groups.append((az, dist, r, h, 1., seed))
        for _ in range(rng.integers(3, 8)):
            a = az + rng.choice([-1, 1]) * rng.uniform(.45, 1.9) * math.degrees(r / dist)
            d = dist * rng.uniform(.71, 1.46)
            w = r * rng.uniform(.06, .30)
            groups.append((a, d, w, w * rng.uniform(.25, .79), rng.uniform(.26, .85), None))
    # Far out, the view crosses more and more rows of clouds.
    for n, low, high in [(33, 8500, 14900), (63, 15400, 24600), (158, 25000, 52500)]:
        for _ in range(n):
            angle = rng.uniform(0, 360)
            distance = rng.uniform(low, high)
            r = rng.uniform(330, 1260)
            groups.append((angle, distance, r, r*rng.uniform(.18, .92), .9, None))
    for angle in (18, 30, 79, 107, 169, 205, 235, 250, 283, 305, 345):
        for _ in range(10):
            d = rng.uniform(22000, 46500)
            r = rng.uniform(1000, 2250)
            groups.append((angle+rng.normal(0, 4.5), d, r, r*rng.uniform(.2, .82), .95, None))
    return sorted(groups, key=lambda g: -g[1])


def towers(rng, r, h):
    # The tallest updraught need not be in the middle. Smaller bubbles
    # rise out of the sides of each head, some just clear of their parent.
    u = rng.uniform
    peak = u(-.48, .48)
    b = [(0., .03*h, 0., .83*r, min(.22*r, .41*h), .42*r)]
    for x in [peak, *u(-.92, .92, 8)]:
        z = u(-.25, .25) * r
        height = h if x == peak else h*u(.38, .93) * math.exp(-1.35 * abs(x-peak))
        w = min(r*u(.18, .4), height*u(.64, 1.35))
        depth = w * u(.78, 1.32)
        y = height * u(.48, .63)
        b.append((x*r, .39*height, z, .91*w, .48*height, depth))
        b.append((x*r, y, z, w, height-y, depth))
        for _ in range(10):
            a, t = u(0, TAU), u(-.42, 1.)
            s = math.sqrt(1-t*t)
            size = w * u(.18, .52)
            b.append((x*r + w*s*math.cos(a), y+(height-y)*t, z+depth*s*math.sin(a),
                      size, size*u(.75, 1.21), size*u(.8, 1.22)))
    heads = b[2:]
    for x, y, z, w, v, d in heads:
        if v < h*.06: continue
        for _ in range(5):
            a, t = u(0, TAU), u(-.7, .95)
            s = math.sqrt(1-t*t)
            size = w * u(.13, .45)
            b.append((x+w*s*math.cos(a), y+v*t, z+d*s*math.sin(a),
                      size, size*u(.75, 1.31), size))
    return np.array(b)


def turbulence():
    # A little cube of air that tiles on all six faces. There are eddies
    # from one end of the cube to the other, down to two points across.
    rng = np.random.default_rng(103)
    n = 128
    air = np.zeros((n, n, n), np.float32)
    for radius, strength in [(14, .68), (7, .50), (3.5, .37), (1.7, .25), (.82, .15), (.41, .07)]:
        t = gaussian_filter(rng.standard_normal(air.shape, dtype=np.float32), radius, mode='wrap')
        air += (t-t.mean()) * (strength/t.std())
    # Round swells under the finer ripples. Wrap the field before taking
    # distances so the swells cross the sides of the cube as well.
    seeds = rng.random(air.shape) > .00022
    cells = distance_transform_edt(np.pad(seeds, 24, mode='wrap'))[24:-24, 24:-24, 24:-24]
    cells = ((cells.mean()-cells)/cells.std()).astype(np.float32)
    return air, cells


@njit
def shape(nx, ny, nz, bubbles, pitch, floor, r):
    # Distance to the skin of the cloud. Melt the heads into one another
    # a little where they touch.
    field = np.full((ny, nx, nz), -r, np.float32)
    for x, y, z, w, h, d in bubbles:
        k = min(w, h, d)
        bottom = max(0, int((floor+y-1.6*h)/pitch))
        top = min(ny, int((floor+y+1.6*h)/pitch)+1)
        left = max(0, int(nx*.5+(x-1.6*w)/pitch))
        right = min(nx, int(nx*.5+(x+1.6*w)/pitch)+1)
        near = max(0, int(nz*.5+(z-1.6*d)/pitch))
        far = min(nz, int(nz*.5+(z+1.6*d)/pitch)+1)
        for j in range(bottom, top):
            for i in range(left, right):
                q = ((pitch*j-floor-y)/h)**2 + ((pitch*(i-nx*.5)-x)/w)**2
                for m in range(near, far):
                    a = field[j, i, m]
                    t = 1-math.sqrt(q+((pitch*(m-nz*.5)-z)/d)**2)
                    # Taper before we leave the bubble. Otherwise a strong
                    # eddy can fill the corner of its rectangular box.
                    if t <= -.58: continue
                    b = k * t / (1 + min(t, 0.)/.58)
                    field[j, i, m] = max(a, b) + max(.24*k-abs(a-b), 0.)**2 / (.96*k)
    return field


@njit(inline='always')
def sample(data, y, x, z, tile):
    j, i, m = math.floor(y), math.floor(x), math.floor(z)
    v, u, w = y-j, x-i, z-m
    if tile:
        j, i, m = j&127, i&127, m&127
        j1, i1, m1 = (j+1)&127, (i+1)&127, (m+1)&127
    else:
        j1, i1, m1 = j+1, i+1, m+1
    return ((1-v)*((1-u)*((1-w)*data[j, i, m]+w*data[j, i, m1])+u*((1-w)*data[j, i1, m]+w*data[j, i1, m1])) +
            v*((1-u)*((1-w)*data[j1, i, m]+w*data[j1, i, m1])+u*((1-w)*data[j1, i1, m]+w*data[j1, i1, m1])))


@njit(inline='always')
def smooth(t):
    t = min(1., max(t, 0.))
    return t*t*(3-2*t)


@njit
def density(field, pitch, floor, r, h, weight, noise, offset):
    ny, nx, nz = field.shape
    air, cells = noise
    scale = min(r, 1.5*h)
    cut = .17*scale
    for j in range(ny):
        y = pitch*j-floor
        for i in range(nx):
            x = pitch*(i-nx*.5)
            for m in range(nz):
                s = field[j, i, m]
                field[j, i, m] = 0.
                if s < -cut:
                    continue
                z = pitch*(m-nz*.5)
                a, b, c = x/scale*83+offset[0], y/scale*98+offset[1], z/scale*83+offset[2]
                big = sample(air, a, b, c, True)
                fine = sample(air, c*3.1, a*3.1, b*3.1, True)
                rough = sample(air, b*9.5, c*9.5, a*9.5, True)
                foot = y + min(24., h*.10) * (.68*big+.32*fine)
                t = smooth(y / (.65*h))
                p = a+1.5*fine
                q = b+1.7*rough
                billow = sample(cells, p, q, c, True)
                bubble = sample(cells, q*2.7, c*2.7, p*2.7, True)
                curl = (.030*big+.017*fine+.008*rough) * (1.5-.67*t)
                curl += (.037*billow+.016*bubble)*(.56+.44*t)
                depth = min(s + scale*curl, foot*1.35)
                field[j, i, m] = smooth(depth/(.068*scale)) * weight
    return field


@njit
def sunlight(cloud, pitch, floor, sx, sy, sz, k):
    # Follow the sun down through the cloud one slice at a time. The
    # longer paths of scattered light still reach into the folds.
    ny, nx, nz = cloud.shape
    light = np.empty_like(cloud)
    above = np.zeros((nx, nz), np.float32)
    below = np.empty_like(above)
    sky = np.zeros_like(above)
    side = np.zeros_like(above)
    for j in range(ny-1, -1, -1):
        up = smooth((pitch*j-floor)/780.)
        for i in range(nx):
            x = i+sx/sy
            ix = math.floor(x)
            u = x-ix
            for m in range(nz-1, -1, -1):
                z = m+sz/sy
                iz = math.floor(z)
                v = z-iz
                tau = 0.
                if 0 <= ix < nx-1 and 0 <= iz < nz-1:
                    tau = ((1-u)*((1-v)*above[ix, iz]+v*above[ix, iz+1])+
                           u*((1-v)*above[ix+1, iz]+v*above[ix+1, iz+1]))
                od = k*cloud[j, i, m]*pitch/sy
                below[i, m] = tau+od
                tau += .5*od
                sky[i, m] += od * sy
                # Skylight reaches a shoulder even when the head shades it.
                # Light from the sky behind us reaches the underside too.
                side[i, m] = (.54*side[i, m-1]+.46*side[i, m-2] if m > 1 else 0.)*.962 + od
                fill = .145*math.exp(-.19*sky[i, m]) + .075*math.exp(-.032*sky[i, m])
                fill += .135*math.exp(-.31*side[i, m])
                direct = .99*math.exp(-1.18*tau) + .29*math.exp(-.33*tau) + .135*math.exp(-.060*tau)
                light[j, i, m] = (.49+.45*up)*direct + fill*(.67+.33*up) + .023*up
        above, below = below, above
    return light


@njit
def photograph(out, cloud, light, pitch, base, dist, az, k):
    # Look through a box of cloud in perspective. A ray slopes up and
    # sideways as it goes from the front of the box to the back.
    height, width = out.shape[:2]
    ny, nx, nz = cloud.shape
    front = dist - nz*.5*pitch
    span = math.atan2(nx*.5*pitch, front)
    low = math.atan2(base, math.hypot(dist+.5*nz*pitch, .5*nx*pitch))
    high = math.atan2(base+ny*pitch, front)
    near = int((low/TOP)**.625*height)
    far = min(height, int((high/TOP)**.625*height)+1)
    air = math.exp(-(dist/30200.)**1.16)
    for col in range(math.floor((az-span)*width/TAU), int((az+span)*width/TAU)+1):
        angle = TAU*(col+.5)/width-az
        x = math.tan(angle)
        i = col % width
        for j in range(near, far):
            alt = TOP*((j+.5)/height)**1.6
            y = math.tan(alt)/math.cos(angle)
            step = k*pitch*math.sqrt(1+x*x+y*y)
            t, lit = 1., 0.
            for m in range(nz-1):
                d = front/pitch + m
                u, v = nx*.5+x*d, y*d-base/pitch
                if v >= ny-1 or u < 0 or u >= nx-1: break
                if v < 0: continue
                rho = sample(cloud, v, u, float(m), False)
                if rho > 0.:
                    a = 1-math.exp(-rho*step)
                    lit += t*a*sample(light, v, u, float(m), False)
                    t *= 1-a
                    if t < .002: break
            if t == 1: continue
            # Air fades each bank into the blue. Only the part we can
            # see through lets the next bank show behind it.
            a = (1-t)*air
            out[j, i, 1] = lit*air + t*out[j, i, 1]
            out[j, i, 0] = a + t*out[j, i, 0]


def draw(bank, out, air):
    index, (az, dist, r, h, weight, seed) = bank
    rng = np.random.default_rng(603 + (index if seed is None else seed))
    # The box faces us. Turn the sun into its axes, with z going away from us.
    az = math.radians(az)
    x, y, z = SUN
    sx, sz = z*math.cos(az)-x*math.sin(az), x*math.cos(az)+z*math.sin(az)
    pitch = max(r/164, dist*.00078, 2.5)
    floor = .16*min(h, r)+2*pitch
    b = towers(rng, r, h)
    bounds = (abs(b[:,:3])+1.35*b[:, 3:]).max(axis=0)
    nx, ny, nz = (int(math.ceil(v/pitch))+2 for v in (2*bounds[0], bounds[1]+floor, 2*bounds[2]))
    grid = shape(nx, ny, nz, b, pitch, floor, r)
    cloud = density(grid, pitch, floor, r, h, weight, air, rng.uniform(200, 340, 3))
    k = .035  # how quickly the light falls off in thick cloud, per metre
    light = sunlight(cloud, pitch, floor, sx, y, sz, k)
    photograph(out, cloud, light, pitch, BASE-floor, dist, az, k)


@njit
def streaks(out, air, wind):
    # A thin layer of ice much higher up, drawn out along the wind.
    height, width = out.shape[:2]
    for j in range(height):
        el = TOP*((j+.5)/height)**1.6
        high = smooth((el-.42)/.40)
        fade = smooth((el-.31)/.36)*smooth((1.04-el)/.195)
        if fade == 0: continue
        r = 1/math.tan(el)
        for i in range(width):
            angle = TAU*(i+.5)/width-.39
            x, z = r*math.cos(angle), r*math.sin(angle)
            mask = sample(air, 104.+x*19, 91., 127.+z*17, True) + .9*high
            if mask < -.35: continue
            u = 500 + x*35
            v = z + .11*sample(wind, 31., u*.57, 151.+z*8, True)
            v += .012*sample(air, 78., u*1.1, 360.+v*37, True)
            strip = sample(air, u, v*155+820., 59., True)
            fly = sample(air, u*2.9, v*630+3300., 4., True)
            hairs = sample(air, u*7.7, v*1850+10300., 39., True)
            veil = smooth((mask+.35)*.50)
            a = .148*fade*veil*smooth((strip+.65*fly+.42*hairs+.68+high*.18)*.34)
            a += .031*fade*veil*high
            a *= 1-out[j, i, 0]
            out[j, i, 0] += a
            out[j, i, 1] += .99*a


def curl():
    # A few sizes of eddy. The two slopes of a height field turned
    # a quarter turn give a flow that will not pinch into points.
    rng = np.random.default_rng(59)
    u = np.zeros((2, 128, 128))
    for scale, amp in [(5.6, .6), (2.6, .46), (1.2, .36), (.58, .17)]:
        n = gaussian_filter(rng.standard_normal((128, 128)), scale, mode='wrap')
        field = np.array([np.roll(n, 1, i)-np.roll(n, -1, i) for i in [0, 1]])
        u += field * (amp/field.std())
    u[1] *= -1
    return (.5+.21*u).clip(0, 1)


def smaller(out):
    # Reduce the light with its cover, so a very thin edge keeps its colour.
    # Let the filter see the other end of the picture at either side.
    layers = []
    for layer in out.transpose(2, 0, 1):
        im = Image.fromarray(np.pad(layer, ((0, 0), (16, 16)), mode='wrap'))
        small = im.resize((2056, 512), Image.Resampling.LANCZOS)
        layers.append(np.asarray(small)[:, 4:-4])
    return np.stack(layers, axis=2).clip(min=0)


def render(width, height):
    air = turbulence()
    out = np.zeros((height, width, 2), np.float32)
    for bank in enumerate(weather()):
        draw(bank, out, air)
    streaks(out, air[0], gaussian_filter(air[0], 4, mode='wrap'))
    return out


def pack(out, path, quality):
    a, radiance = out[..., 0], out[..., 1]
    # Carry light a little way out past the edge. That is the colour the
    # smaller copies of the picture will pick up next to a clear patch.
    def blur(t):
        return gaussian_filter(t, 3, mode=("nearest", "wrap"))
    sun = np.where(a > .018, radiance/np.maximum(a, .001),
                   (blur(radiance)+.0003)/(blur(a)+.0005))
    data = np.concatenate([a[::-1], np.sqrt(np.clip(sun[::-1]*.94/1.7, 0, 1))])
    if a.shape == (1792, 8192):
        # The top of the light strip, well above the highest clouds. Repeat
        # sixteen points around each tile for the smaller copies of the picture.
        assert not a[-160:].any()
        rows = data[len(a):len(a)+160]
        for j, t in enumerate(curl()):
            rows[:, 160*j:160*j+160] = np.pad(t, 16, mode='wrap')[::-1]
    Image.fromarray((data.clip(0, 1)*255+.5).astype('uint8')).save(path, quality=quality, method=6)
    print(path, path.stat().st_size)


if __name__ == '__main__':
    out = render(8192, 1792)
    folder = Path(__file__).resolve().parents[2] / 'public/real'
    pack(out, folder/'clouds.webp', 86)
    pack(smaller(out), folder/'clouds-s.webp', 76)
