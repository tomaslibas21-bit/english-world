// Cenote Ka'an's rock as one formula, outdoors: how far a point is from the stone (metres; above 0: air), round the
// pool's middle (x east, y up, z south). shape.py makes the shapes of it. The game's own plan (west/plan.ts,
// cave/groundsPlan.ts) says where the cliff, the ledge, its stair, the cleft, the sinkhole, the two ways down and the pool's
// bed are; everything else here gives them the look of Yucatan's limestone: level beds, the notch the water has cut,
// overhangs with drips, holes, ridges as sharp as knives, blocks that fell. The helpers are the grotto's (grotto/rock.c).
// cc -O3 -march=native -ffast-math -shared -fPIC -o rock.so rock.c -lm -lpthread
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
typedef float F;
#define PI 3.14159265f
typedef struct { int type, mat; F a[3], b[3], ra, rb, k, seed; } Prim;
static Prim *PR; static int NP; static int *GS, *GI; static F GX, GZ; static int GW, GH; static const F GC = 1.0f;
static inline F cl(F x, F a, F b) { return x < a ? a : x > b ? b : x; }
static inline F ss(F a, F b, F x) { F t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static inline F mix(F a, F b, F t) { return a + (b - a) * t; }
static inline F smin(F a, F b, F k) { F h = cl(.5f + .5f * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }
static inline F smax(F a, F b, F k) { return -smin(-a, -b, k); }
static inline F hs(int x, int y, int z) { unsigned h = (unsigned)x * 374761393u + (unsigned)y * 668265263u + (unsigned)z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return (h & 0xffffff) / 16777216.f; }
static F vn(F x, F y, F z) { F fx = floorf(x), fy = floorf(y), fz = floorf(z); int i = fx, j = fy, k = fz; x -= fx; y -= fy; z -= fz; F u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
  return mix(mix(mix(hs(i, j, k), hs(i + 1, j, k), u), mix(hs(i, j + 1, k), hs(i + 1, j + 1, k), u), v), mix(mix(hs(i, j, k + 1), hs(i + 1, j, k + 1), u), mix(hs(i, j + 1, k + 1), hs(i + 1, j + 1, k + 1), u), v), w); }
static F fbm(F x, F y, F z, int o) { F s = 0, a = .5f, t = 0; for (int i = 0; i < o; i++) { s += a * vn(x, y, z); t += a; a *= .5f; F q = x * 2.03f + 11.3f; x = q; y = y * 2.01f + 5.7f; z = z * 1.98f + 3.1f; } return s / t; }
// nearest and second nearest point of a scattered set
static void worley(F x, F y, F z, F *d1, F *d2, F *id) { int i = floorf(x), j = floorf(y), k = floorf(z); F a = 9, b = 9, q = 0; for (int c = -1; c <= 1; c++) for (int m = -1; m <= 1; m++) for (int n = -1; n <= 1; n++) { int X = i + n, Y = j + m, Z = k + c; F h = hs(X, Y, Z), px = X + .15f + .7f * h - x, py = Y + .15f + .7f * hs(X + 71, Y, Z) - y, pz = Z + .15f + .7f * hs(X, Y + 53, Z) - z, d = px * px + py * py + pz * pz; if (d < a) { b = a; a = d; q = hs(X, Y, Z + 91); } else if (d < b) b = d; } *d1 = sqrtf(a); *d2 = sqrtf(b); *id = q; }
static F roundcone(const F *p, const Prim *q) { F ba[3] = { q->b[0] - q->a[0], q->b[1] - q->a[1], q->b[2] - q->a[2] }, pa[3] = { p[0] - q->a[0], p[1] - q->a[1], p[2] - q->a[2] }; F l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2], rr = q->ra - q->rb, a2 = l2 - rr * rr, il2 = 1 / l2, y = pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2], z = y - l2; F vx = pa[0] * l2 - ba[0] * y, vy = pa[1] * l2 - ba[1] * y, vz = pa[2] * l2 - ba[2] * y, x2 = vx * vx + vy * vy + vz * vz, y2 = y * y * l2, z2 = z * z * l2, k = (rr > 0 ? 1 : -1) * rr * rr * x2; if ((z > 0 ? 1 : -1) * a2 * z2 > k) return sqrtf(x2 + z2) * il2 - q->rb; if ((y > 0 ? 1 : -1) * a2 * y2 < k) return sqrtf(x2 + y2) * il2 - q->ra; return (sqrtf(x2 * a2 * il2) + y * rr) * il2 - q->ra; }
static F boulder(const F *p, const Prim *q) { F v[3] = { (p[0] - q->a[0]) / q->b[0], (p[1] - q->a[1]) / q->b[1], (p[2] - q->a[2]) / q->b[2] }, d = -9; int s = q->seed; for (int i = 0; i < 11; i++) { F a = hs(s, i, 1) * 6.2832f, c = hs(s, i, 2) * 2 - 1, r = sqrtf(1 - c * c), e = v[0] * cosf(a) * r + v[1] * c + v[2] * sinf(a) * r - (.74f + .3f * hs(s, i, 3)); d = i ? smax(d, e, .055f) : e; } F l = sqrtf(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) - 1.15f; d = smax(d, l, .1f); return d * fminf(q->b[0], fminf(q->b[1], q->b[2])); }
static inline F sq(F x) { return x * x; }
static inline F angd(F a) { return atan2f(sinf(a), cosf(a)); }
static const F GP[2] = { -.27f * PI, .27f * PI }, HALF = .46f, LEDGE = 4.6f, L0 = 5.3f, L1 = 8.2f, FOOT = 13.4f, WY = .04f, AG = .68f * PI, OX = -7.6412f, OZ = -10.5172f;
static F gap(F a, int i) { return ss(HALF + .11f, HALF - .05f, fabsf(angd(a - GP[i])) ); }
/** How high the rock stands at an angle: the crescent in the west, a low rim in the east, nothing in the two gaps. `c`: how much it is the cliff there. */
static F topY(F a, F x, F z, F *c) {
  F t = (a / PI - .42f) / 1.16f; *c = ss(-.04f, .035f, t) * ss(1.04f, .965f, t); F k = t > 0 && t < 1 ? sinf(PI * t) : 0, T = 3.5f + 2.3f * k - 1.25f * expf(-sq((a - .775f * PI) / .27f)); /* (lower where the sun comes over it: so it gets onto the water) */
  F q = t * 8.5f, i = floorf(q), f = q - i; T += (mix(hs(i, 7, 1), hs(i + 1, 7, 1), ss(.72f, .95f, f)) - .5f) * 1.25f + (vn(x * .9f, 3, z * .9f) - .5f) * .7f;
  if (x < 0) { F l = fabsf(z), g = ss(2.15f, 1.6f, l + .35f * (vn(x * 1.3f, z, 5) - .5f)); T += .7f * expf(-sq(l - 2.6f) / .42f); T = mix(T, LEDGE, g); }
  T = mix(.42f + .3f * vn(x * 1.1f, 9, z * 1.1f), T, *c); F gg = fmaxf(gap(a, 0), gap(a, 1)); T = mix(T, -.4f, gg); if (x > 0) T = mix(T, .22f, ss(1.7f, 1.2f, fabsf(z))); return T; }
/** The pool's bed, and the bank beside it. */
static F bedY(F x, F z, F r, F a, F c, F *sand) {
  F Rb = 5.9f + 1.45f * c, t = fminf(1, r / Rb), k = 1 - t * t, h = WY - .45f - 2.95f * k * (2 - k); h -= 3.4f * ss(-.6f, -5.6f, x) * ss(1, .55f, t * .8f); F lo = h; *sand = ss(.96f, .80f, t);
  h -= (.05f + .22f * fbm(x * .45f, 2, z * .45f, 3) + .05f * vn(x * 1.7f, 4, z * 1.7f)) * *sand; F out = r - Rb; if (out > 0) { F q = out + (vn(x * 2.3f, 1, z * 2.3f) - .5f) * .16f, up = mix(lo, .075f + (vn(x * 1.4f, 6, z * 1.4f) - .45f) * .11f, ss(0, .30f, q)); h = mix(up, -.09f, ss(.75f, 1.45f, q + (vn(x * 1.1f, 2, z * 1.1f) - .5f) * .7f)); }
  F g = gap(a, 0); if (g > 0) { F s = r < Rb ? h : r < 6.62f ? -.41f * (6.62f - r) / .72f + .045f * ss(6.2f, 6.62f, r) : .045f + (.012f - .075f * ss(7.3f, 8.6f, r + (vn(x * 1.3f, 8, z * 1.3f) - .5f) * 1.3f)); s += (vn(x * 1.6f, 3, z * 1.6f) - .5f) * .03f + (vn(x * 7, 3, z * 7) - .5f) * .012f * ss(6.3f, 6.7f, r); h = mix(h, s, g); *sand = fmaxf(*sand, g); }
  // (the way down in the south-east: one worn sheet of stone that the water has licked round, eaten into hollows and channels, and that goes on under the water in soft shelves)
  g = gap(a, 1); if (g > 0) { static const F e[6] = { 8.72f, 7.72f, 6.62f, 6.24f, 5.84f, 5.46f }, y[7] = { -.1f, .040f, .058f, -.10f, -.34f, -.74f, -1.22f }, so[6] = { .06f, .10f, .07f, .10f, .13f, .16f }; F q = r + (vn(x * 1.5f, 6, z * 1.5f) - .5f) * .34f + (vn(x * 4.3f, 2, z * 4.3f) - .5f) * .14f, s = -.1f; for (int i = 0; i < 6; i++) s = mix(s, y[i + 1], ss(e[i] + so[i], e[i] - so[i], q));
    F w1, w2, wi, dry = ss(6.45f, 6.8f, q), am = mix(.62f, .28f, dry); s += (fbm(x * 1.5f + 4, 6, z * 1.5f, 3) - .5f) * .11f * am + (vn(x * 5, 6, z * 5) - .5f) * .022f; F ch = fabsf(2 * fbm(x * .9f + 7, 3, z * .9f + 2, 3) - 1); s -= .055f * am * expf(-ch * ch / .0032f);
    worley(x * 2.3f, .4f, z * 2.3f, &w1, &w2, &wi); s -= ss(.50f, .12f, w1) * ss(.35f, .8f, wi) * .06f * am; worley(x * 5.2f, .4f, z * 5.2f, &w1, &w2, &wi); s -= ss(.52f, .12f, w1) * ss(.4f, .8f, wi) * .035f * am; if (q > 5.1f) h = mix(h, s, g * ss(5.1f, 5.3f, q)); *sand *= 1 - g * ss(4.8f, 5.2f, q); }
  if (x < 0) { F m = ss(mix(3.0f, 1.9f, ss(7, 9.5f, -x)), mix(2.45f, 1.35f, ss(7, 9.5f, -x)), fabsf(z)) * ss(4.5f, 6.5f, -x) * ss(11.4f, 10.7f, -x); h = mix(h, -3.3f + .5f * ss(8, 10, -x), m); } return h; }
// a big stone of level beds, leaning (La Grieta): half its size, how far it leans
static F slab(F u, F y, F v, F s) { F du = u - s * 1.06f, dy = y - 2.05f, C = .9553f, S = .2955f * s, lu = du * C + dy * S, ly = -du * S + dy * C, R = .16f; F ax = fabsf(lu) - .82f + R - .10f * vn(ly * 2.1f, s, v), ay = fabsf(ly) - 2.45f + R, az = fabsf(v) - .78f + R - .12f * vn(ly * 1.7f + 3, s, lu); return sqrtf(sq(fmaxf(ax, 0)) + sq(fmaxf(ay, 0)) + sq(fmaxf(az, 0))) + fminf(fmaxf(ax, fmaxf(ay, az)), 0) - R; }

/** `m`: what the stone is like there: 0 wet, 1 lime, 2 moss, 3 bark, 4 sand, 5 earth, 6 black stain, 7 inside (a cave, the cleft, the pit) */
static F field(F x, F y, F z, F *m) {
  F p[3] = { x, y, z }, r = hypotf(x, z), a = atan2f(z, x); if (a < 0) a += 2 * PI;
  if (m) memset(m, 0, 32);
  // ---- El Ojo, by itself: a round pit that grows wider below, with a broken edge
  { F ro = hypotf(x - OX, z - OZ); if (ro < 3.1f) {
    F by = y * 1.9f + .5f * vn(x * .7f, 1, z * .7f), li = floorf(by), lf = by - li, bed = mix(hs(li, 5, 9), hs(li + 1, 5, 9), ss(.7f, .95f, lf)) - .5f, H = 1.34f + (fbm(x * 1.4f, y * .7f, z * 1.4f, 3) - .5f) * 1.0f + bed * .5f + 1.1f * ss(-.7f, -3.4f, y), c = fminf(H - ro, y + 7.2f), d = smax(y + .085f - .05f * vn(x * 2, 3, z * 2), c, .1f); F in = ss(.05f, -.7f, y); d += (fbm(x * 3.1f, y * 4, z * 3.1f, 3) - .5f) * .2f * in + (1 - fabsf(2 * vn(x * 2.2f, y * 2.8f, z * 2.2f) - 1)) * .08f * in;
    F bark = 0; int gx = (x - GX) / GC, gz = (z - GZ) / GC; if (gx >= 0 && gz >= 0 && gx < GW && gz < GH) for (int g = GS[gz * GW + gx]; g < GS[gz * GW + gx + 1]; g++) { Prim *q = &PR[GI[g]]; F e = q->type == 0 ? roundcone(p, q) : boulder(p, q) - (fbm(x * 3, y * 4, z * 3, 3) - .5f) * .07f; if (q->mat == 2 && e < .4f) e -= (fbm(x * 5, y * 5, z * 5, 3) - .5f) * .1f * cl(q->ra * 4, .1f, 1); F w = cl(.5f + .5f * (d - e) / fmaxf(q->k, .02f), 0, 1); bark = q->mat == 2 ? mix(bark, 1, w) : bark * (1 - w); d = smin(d, e, q->k); }
    if (m) { m[0] = .35f + .4f * in; m[2] = .9f * ss(-2.2f, -.1f, y) * ss(.35f, .6f, fbm(x * 1.3f, y, z * 1.3f, 3)); m[3] = bark; m[5] = ss(-.35f, .0f, y) * .7f; m[6] = .5f * in * vn(x * 2, y * .3f, z * 2); m[7] = ss(-.4f, -1.5f, y); } return d; } }
  F c, T = topY(a, x, z, &c), l = fabsf(z), led = x < 0 ? ss(2.1f, 1.6f, l) * c : 0, hy = cl(y / fmaxf(T, .3f), -1, 1.2f);
  // ---- how far the wall stands back: big bays and noses, a notch at the water, a brow at the top
  F wr = (fbm(x * .33f, y * .10f, z * .33f, 3) - .5f) * 2.3f, wx = (vn(x * .9f, y * .3f, z * .9f) - .5f) * .5f; F Ri = 6.32f + (wr * .85f + wx) * mix(.35f, 1, c) + .62f * expf(-sq((y - .10f) / .40f)) * c - .78f * ss(.40f, .88f, hy) * c + 1.0f * ss(-.1f, -2.0f, y) * c; if (c < 1) Ri -= .12f * (1 - c);
  F Ro = mix(7.25f + .5f * vn(x * .8f, 5, z * .8f), 8.35f, c) - .95f * cl(hy, 0, 1) * c + wr * .45f * c + (vn(x * 1.1f, y * .8f + 4, z * 1.1f) - .5f) * .8f * c; Ri = fminf(Ri, mix(9, fminf(Ro, 8.3f) - 1.2f, c * ss(-.6f, .1f, y) * ss(1.1f, .8f, hy))); F in = r - Ri; if (led > 0) { F q = -x - (L0 - .15f + .55f * vn(z * 1.1f + 3, y * .8f, 3) + .25f * vn(z * 3.1f, y * 2, 5) + .5f * ss(4.4f, 3.4f, y)); in = mix(in, fmaxf(in, q), led * ss(3.25f, 3.75f, y + .5f * vn(z * 1.1f, 3, 1))); }
  // ---- the beds, each a little further in or out, dark joints between them
  F by = y + (fbm(x * .13f, 1, z * .13f, 3) - .5f) * 1.1f + .035f * z, L = by * 1.75f + .6f * sinf(by * 1.1f) + .25f * sinf(by * 2.9f + 1), li = floorf(L), lf = L - li; int I = li;
  F o0 = hs(I, 3, 5), o1 = hs(I + 1, 3, 5), bed = mix(o0, o1, ss(.80f, 1.0f, lf)) - .5f, joint = expf(-sq(lf - .9f) / .0036f), soft = ss(.40f, .64f, fbm(x * .25f + 5, y * .16f, z * .25f, 3));
  F block = vn(x * .95f + li * 7.7f, li * 3.1f, z * .95f) - .5f, disp = (bed * .52f + block * .50f) * (1 - .6f * soft) - joint * .17f * (1 - .5f * soft);
  // (upright cracks, some way apart)
  { F s = a * 6.6f + .5f * vn(y * .5f, a * 3, 2) + (hs(I, 8, 2) - .5f) * 1.6f, q = floorf(s / 1.35f), f = s / 1.35f - q - .5f; if (hs(q, I >> 1, 6) > .45f) disp -= .16f * expf(-f * f / .0016f) * (1 - .5f * soft); }
  // ---- holes the water has eaten, scallops, knife edges
  F u1, u2, id; worley(x * .85f, y * 1.0f, z * .85f, &u1, &u2, &id); F pk = ss(.60f, .10f, u1) * ss(.45f, .8f, id); disp -= pk * .42f * (.4f + .6f * soft); worley(x * 2.6f, y * 2.9f, z * 2.6f, &u1, &u2, &id); disp -= ss(.55f, .1f, u1) * ss(.4f, .8f, id) * .16f; worley(x * 6.5f, y * 7, z * 6.5f, &u1, &u2, &id); disp -= ss(.5f, .1f, u1) * ss(.5f, .8f, id) * .05f;
  F fine = fbm(x * 3.1f, y * 4.3f, z * 3.1f, 4) - .5f, rid = 1 - fabsf(2 * fbm(x * 1.7f + 3, y * 2.1f, z * 1.7f, 4) - 1); disp += fine * .16f + (rid - .8f) * .30f * (1 - .4f * soft);
  // (rills the rain has cut down from the top)
  F rill = fabsf(sinf(a * 34 + 3 * vn(x * 1.3f, y * .3f, z * 1.3f))); disp -= .09f * (1 - rill) * ss(.55f, .95f, hy) * c;
  F keep = mix(.42f, 1, c), flat = led * ss(3.9f, 4.35f, y); disp *= keep * (1 - flat * .93f); // (the ledge is trodden level)
  disp = mix(disp, fmaxf(disp, -fmaxf(.5f * (Ro - fmaxf(Ri, 6.f)) - .28f, .05f)), c * ss(1.f, .75f, hy)); /* (nowhere right through) */ F top = T - y; F body = smin(smin(in, Ro - r, .3f), top - flat * (.10f * (vn(z * 2.3f, 1, x * 2.3f) - .5f) + .22f * vn(z * 1.9f, 4, 2) * ss(-L0 - .55f, -L0 + .05f, x)), mix(.32f, .05f + .5f * ss(-L0 - .7f, -L0 + .1f, x), flat)) + cl(disp, -.7f, .62f); F d = -body;
  // ---- the cave's mouth under it: a wide low arch, its roof goes down into the water behind
  F cave = 0; if (x < -3.5f && l < 4) { F tx = -x, hw = 2.42f - 1.22f * ss(6.6f, 9, tx) + (vn(x * .9f, y * .9f, z * .4f) - .5f) * .5f, tp = mix(2.12f, .55f, ss(7.2f, 10.2f, tx)) + (vn(x * 1.1f, 7, z * 1.1f) - .5f) * .35f, zz = z - .2f * sinf(x * 1.1f), e = sqrtf(sq(zz / hw) + sq(fmaxf(y + .5f, 0) / (tp + .5f))), q = fminf((1 - e) * 1.7f, 10.6f - tx) + disp * .35f; d = smax(d, q, .22f); cave = ss(-.25f, .25f, q) * ss(5.6f, 7.6f, tx); }
  // ---- La Grieta: two slabs lean together against its outer side, the dark between them
  F cleft = 0; { F u = -x * sinf(AG) + z * cosf(AG), v = x * cosf(AG) + z * sinf(AG) - 8.15f; if (fabsf(u) < 3.2f && v > -3 && v < 2.5f) { F s = fminf(slab(u, y, v, 1), slab(u, y, v, -1)) - fine * .24f - (bed * .34f + block * .30f - joint * .22f) - (rid - .8f) * .26f + pk * .16f - .06f; d = smin(d, s, .1f); F w = .86f * (1 - cl(y, 0, 4) / 3.55f) * mix(1, .6f, ss(.4f, -1.1f, v)) + (vn(y * 1.3f, v, 7) - .5f) * .22f, q = fminf(w - fabsf(u + .12f * sinf(y * 1.6f)), v + 1.15f); d = smax(d, q + disp * .2f, .08f); cleft = ss(-.3f, .1f, q) * ss(.75f, -.2f, v); } }
  // ---- the stair up its back, hewn long ago and worn
  F stair = 0; if (x < -L1 + 1.5f && x > -FOOT - .5f && l < 2.2f) { F s = smax(smax((y - (x + FOOT) * .8846f + .16f) * .749f, l - 1.62f - .22f * (vn(x * 1.7f, y * 2, z > 0) - .5f), .1f), x + L1 - .2f, .05f) - fine * .1f;
    { F br = smax(smax(fmaxf(y - LEDGE + .05f, 3.2f + .5f * vn(x * 1.3f, 2, z * 1.3f) - y), l - 1.62f - .22f * (vn(x * 1.7f, y * 2, z > 0) - .5f), .1f), fmaxf(x + L1 - 1.15f, -L1 + .02f - x), .05f) - fine * .04f; s = smin(s, br, .06f); } /* (a stone between stair and ledge: before, a crack two metres deep lay across the way; it ends over the cave's roof) */ s = smax(s, -FOOT + .06f - x, .05f); F w = cl(.5f + .5f * (d - s) / .05f, 0, 1); d = smin(d, s, .05f); stair = w; } /* (a rough ramp: the steps themselves are slabs laid on it, west/hut.ts) */
  // ---- the pool's bed and its bank
  F sand, h = bedY(x, z, r, a, c, &sand), rough = (1 - sand) * cl(fine * .2f + (rid - .8f) * .16f + bed * .12f - joint * .05f, -.12f, .12f) * ss(.03f, -.12f, h), df = y - h - rough, fw = ss(.08f, -.08f, df - d); d = smin(d, df, mix(.05f, .16f, sand));
  // ---- what hangs, lies and grows
  F bark = 0, cal = 0; int gx = (x - GX) / GC, gz = (z - GZ) / GC; if (gx >= 0 && gz >= 0 && gx < GW && gz < GH) for (int g = GS[gz * GW + gx]; g < GS[gz * GW + gx + 1]; g++) { Prim *q = &PR[GI[g]]; F e;
    if (q->type == 0) { F lo = fminf(q->a[1] - q->ra, q->b[1] - q->rb) - .5f, hi = fmaxf(q->a[1] + q->ra, q->b[1] + q->rb) + .5f; if (y < lo || y > hi) continue; e = roundcone(p, q); if (q->mat == 1 && e < .4f) e -= .010f * sinf(y * 11 + 2 * vn(x * 3, y, z * 3)) * cl(q->ra * 5, 0, 1) + fine * .10f * cl(q->ra * 4, 0, 1) - .09f * fabsf(2 * vn(x * 4.1f + 5, y * .3f, z * 4.1f) - 1) * cl(q->ra * 3, 0, 1); if (q->mat == 2 && e < .4f) e -= (fbm(x * 5, y * 1.6f, z * 5, 3) - .5f) * .12f * cl(q->ra * 3, .1f, 1); }
    else { if (fabsf(y - q->a[1]) > fabsf(q->b[1]) * 1.3f + .5f) continue; e = boulder(p, q); if (e < .5f) { F bb = q->b[1]; e -= fine * .16f * cl(bb, .3f, 1) + (rid - .8f) * .16f * cl(bb, .3f, 1) + (bed * .14f - joint * .07f) * cl(bb * 1.3f - .2f, 0, 1) - ss(.60f, .1f, u1) * ss(.35f, .75f, id) * .06f * cl(bb * 1.6f, .3f, 1) - (vn(x * 1.9f + 3, y * 2.3f, z * 1.9f) - .5f) * .22f * cl(bb - .25f, 0, .7f); } }
    F w = cl(.5f + .5f * (d - e) / fmaxf(q->k, .02f), 0, 1); if (q->mat == 2) bark = mix(bark, 1, w); else bark *= 1 - w; if (q->mat == 1) cal = mix(cal, 1, w); else cal *= 1 - w * .8f; if (q->type) { fw *= 1 - w; stair *= 1 - w; } d = smin(d, e, q->k); }
  if (m) { F shade = c * ss(.95f, .5f, hy) * ss(7.6f, 6.6f, r), run = vn(x * 2.6f, y * .12f, z * 2.6f), hi = ss(.45f, .7f, fbm(x * .6f + 3, y * .06f, z * .6f, 3)), up = ss(.75f, 1.0f, hy) * c;
    m[0] = cl(.9f * ss(.34f, .06f, y + .16f * (run - .5f)) * (r < 7.6f) + .55f * hi * run * shade + .4f * cal + .5f * cave + .3f * cleft, 0, 1); m[1] = cl(cal + .8f * ss(.60f, .78f, fbm(x * .45f + 9, y * .10f, z * .45f, 3)) * shade, 0, 1);
    m[2] = cl(.8f * up * ss(.38f, .62f, fbm(x * .8f, y * .8f, z * .8f, 3)) + .75f * ss(.9f, .15f, y) * ss(.02f, .2f, y) * ss(.42f, .62f, vn(x * .8f, 3, z * .8f)) * mix(.8f, 1, c) + .6f * (r > 7.3f) * ss(.4f, .6f, fbm(x * .9f + 4, y * .7f, z * .9f, 3)) + .85f * gap(a, 1) * ss(.02f, .05f, fabsf(y) + .04f) * ss(-.35f, -.02f, y) * ss(.22f, .10f, y) * ss(.44f, .60f, fbm(x * .8f + 2, 3, z * .8f, 3)) + .5f * cleft, 0, 1) * (1 - .8f * stair) * (1 - .9f * flat); m[3] = bark;
    F g0 = gap(a, 0); m[4] = cl(fw * fmaxf(sand * ss(-.05f, -.3f, y), g0), 0, 1); m[5] = cl(ss(.30f, -.02f, y) * ss(6.5f, 6.9f, r) * (1 - g0) * (1 - .8f * gap(a, 1)) + .65f * up * ss(.5f, .7f, fbm(x * .7f + 8, y, z * .7f, 3)) + (.35f + .35f * vn(x * 1.3f, 3, z * 1.3f)) * flat + .3f * stair, 0, 1);
    m[6] = cl(shade * ss(.50f, .72f, vn(x * 1.9f + 3, y * .10f, z * 1.9f) * .6f + run * .4f) * ss(.2f, .7f, y) + .5f * cave, 0, 1); m[7] = cl(cave + cleft, 0, 1); }
  return d; }
void prims(Prim *p, int n, F x0, F z0, int w, int h) { free(PR); free(GS); free(GI); PR = malloc(sizeof(Prim) * (n + 1)); memcpy(PR, p, sizeof(Prim) * n); NP = n; GX = x0; GZ = z0; GW = w; GH = h; GS = calloc(w * h + 1, 4); GI = 0;
  for (int pass = 0; pass < 2; pass++) { int *c = calloc(w * h + 1, 4); for (int i = 0; i < n; i++) { Prim *q = PR + i; F r = (q->type ? fmaxf(q->b[0], q->b[2]) * 1.45f : fmaxf(q->ra, q->rb)) + .45f + q->k, xa = q->a[0], xb = q->type ? xa : q->b[0], za = q->a[2], zb = q->type ? za : q->b[2]; int i0 = (fminf(xa, xb) - r - x0) / GC, i1 = (fmaxf(xa, xb) + r - x0) / GC, j0 = (fminf(za, zb) - r - z0) / GC, j1 = (fmaxf(za, zb) + r - z0) / GC; for (int j = j0 < 0 ? 0 : j0; j <= j1 && j < h; j++) for (int k = i0 < 0 ? 0 : i0; k <= i1 && k < w; k++) { int cell = j * w + k; if (pass) GI[GS[cell] + c[cell]] = i; c[cell]++; } }
    if (!pass) { int s = 0; for (int i = 0; i < w * h; i++) { GS[i] = s; s += c[i]; } GS[w * h] = s; GI = malloc(4 * (s + 1)); } free(c); } }
typedef struct { const F *p; F *d, *m; long a, b; } Job; static void *run(void *v) { Job *j = v; for (long i = j->a; i < j->b; i++) { F m[8]; F d = field(j->p[i * 3], j->p[i * 3 + 1], j->p[i * 3 + 2], j->m ? m : 0); if (j->d) j->d[i] = d; if (j->m) memcpy(j->m + i * 8, m, 32); } return 0; }
void eval(const F *p, F *d, F *m, long n) { pthread_t t; Job a = { p, d, m, 0, n / 2 }, b = { p, d, m, n / 2, n }; pthread_create(&t, 0, run, &a); run(&b); pthread_join(t, 0); }
// a block of (n+1)^3 points, x fastest
typedef struct { const F *o; F *d; int n, count; F s; int *next; pthread_mutex_t *mu; } Blk; static void *brun(void *v) { Blk *b = v; int N = b->n + 1; for (;;) { pthread_mutex_lock(b->mu); int i = (*b->next)++; pthread_mutex_unlock(b->mu); if (i >= b->count) return 0; F *d = b->d + (long)i * N * N * N; const F *o = b->o + i * 3; for (int z = 0; z < N; z++) for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) *d++ = field(o[0] + x * b->s, o[1] + y * b->s, o[2] + z * b->s, 0); } }
void blocks(const F *o, F *d, int count, int n, F s) { int next = 0; pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER; Blk b = { o, d, n, count, s, &next, &mu }; pthread_t t; pthread_create(&t, 0, brun, &b); brun(&b); pthread_join(t, 0); }
