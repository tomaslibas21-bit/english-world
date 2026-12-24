// The grotto's rock as one formula: how far a point is from the rock (metres; above 0: air). shape.py builds the shapes
// from it. The plan's own walls, roof and floor (src/game/cave/plan.ts) decide where the rock may be; everything here
// only gives them the look of a limestone cave: beds, solution pockets, flowstone, dripstone, rubble, basins with rims.
// cc -O3 -march=native -ffast-math -shared -fPIC -o rock.so rock.c -lm -lpthread
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
typedef float F;
typedef struct { int type, mat; F a[3], b[3], ra, rb, k, seed; } Prim;
static Prim *PR; static int NP; static int *GS, *GI; static F GX, GZ; static int GW, GH; static const F GC = 1.0f;
static F CH[8][5]; static int NCH; static F PA[8][5]; static int NPA; static F PO[16][6]; static int NPO; static F SA[64][2]; static int NSA; static F EY[16][4]; static int NEY; static F SUNL[2];
static F BR[4], ISL[3]; static F TUN[8][8]; static int NTUN;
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

// ---- the game's plan (plan.ts), word for word, and a softer one (no creases where a passage meets a hall)
static F segd(F x, F z, const F *p) { F dx = p[2] - p[0], dz = p[3] - p[1], t = cl(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz), 0, 1); return hypotf(x - p[0] - dx * t, z - p[1] - dz * t); }
F inside(F x, F z) { F best = -99; for (int i = 0; i < NCH; i++) { F *c = CH[i]; if (fabsf(z - c[1]) > c[3] + 2 || fabsf(x - c[0]) > c[2] + 2) continue; F k = hypotf((x - c[0]) / c[2], (z - c[1]) / c[3]), v = (1 - k) * fminf(c[2], c[3]); if (v > best) best = v; } for (int i = 0; i < NPA; i++) { F v = PA[i][4] / 2 - segd(x, z, PA[i]); if (v > best) best = v; } return best; }
static F insoft(F x, F z) { F best = -99; for (int i = 0; i < NCH; i++) { F *c = CH[i]; if (fabsf(z - c[1]) > c[3] + 6 || fabsf(x - c[0]) > c[2] + 6) continue; F u = (x - c[0]) / c[2], w = (z - c[1]) / c[3], k = sqrtf(u * u + w * w), g = sqrtf(u * u / (c[2] * c[2]) + w * w / (c[3] * c[3])) / fmaxf(k, 1e-4f), v = k > .02f ? (1 - k) / fmaxf(g, 1e-3f) : fminf(c[2], c[3]); best = best < -90 ? v : smax(best, v, .9f); } for (int i = 0; i < NPA; i++) { F v = PA[i][4] / 2 - segd(x, z, PA[i]); best = best < -90 ? v : smax(best, v, .9f); } return best; }
F roofY(F x, F z) { F d = fmaxf(0, inside(x, z)), top = 5.2f; for (int i = 0; i < NCH; i++) { F *c = CH[i], k = hypotf((x - c[0]) / c[2], (z - c[1]) / c[3]); if (k < 1) top = fmaxf(top, 5.2f + (c[4] - 5.2f) * powf(1 - k * k, .8f)); } F lip = fminf(1, d / 4.5f); return 3.9f + (top - 3.9f) * lip * (2 - lip) + .5f * sinf(x * .7f + z * .33f) * cosf(z * .52f - x * .21f); }
static F pathd(F x, F z) { F d = 99; for (int i = 0; i + 1 < NSA; i++) { F p[4] = { SA[i][0], SA[i][1], SA[i + 1][0], SA[i + 1][1] }, q = segd(x, z, p); if (q < d) d = q; } return d; }

/** The floor's height: silt with small waves, banks at the walls' feet, basins with a pale rim. */
static F floorh(F x, F z, F ins, F *rim, F *deep) {
  F pd = pathd(x, z), n = fbm(x * .55f, 3, z * .55f, 4), f = -.012f + (n - .52f) * .27f * ss(1.3f, 2.4f, pd); *rim = 0; *deep = 0;
  f += ss(.9f, -.2f, ins) * (.10f + .34f * vn(x * .8f, 9, z * .8f)) ;
  f += .028f * ss(1.55f, 1.25f, pd); // (the old road is a little proud of the floor)
  F isl = hypotf(x - ISL[0], z - ISL[1]);
  for (int i = 0; i < NPO; i++) { F *p = PO[i]; F u = (x - p[0]) / p[2], w = (z - p[1]) / p[3]; F k = sqrtf(u * u + w * w); if (k > 2.2f) continue; F g = sqrtf(u * u / (p[2] * p[2]) + w * w / (p[3] * p[3])) / fmaxf(k, 1e-3f), e = (k - 1) / fmaxf(g, .05f); // metres outside the rim
    int ford = p[4] > .5f, deck = p[5] > .5f; F wob = (fbm(x * .9f + 7 * i, 1, z * .9f, 3) - .5f) * .55f + (vn(x * 3.1f, 5, z * 3.1f) - .5f) * .12f; if (!ford) e += wob * .8f; else e += wob * .25f;
    if (deck) { F t = ss(.4f, -.5f, e); f = mix(f, -1.1f, t); *deep = fmaxf(*deep, t); continue; }
    if (ford) { F t = ss(.35f, -.45f, e), d = -.235f - .02f * n; if (z > 7.6f && i == 0) d -= ss(7.6f, 13.2f, z) * ss(7.6f, 13.2f, z) * 2.4f; /* (the cave's mouth goes down) */ if (isl < ISL[2] + 9) { F land = ss(ISL[2] + .45f, ISL[2] - .35f, isl + (vn(x * 1.3f, 2, z * 1.3f) - .5f) * .5f); d -= .07f * vn(x * .6f, 12, z * .6f) * ss(-.3f, -1.5f, e); /* (one wades all over it) */ d = mix(d, .10f + .06f * (n - .5f) + .22f * ss(2.6f, 1.2f, isl), land); }
      f = mix(f, d, t); *deep = fmaxf(*deep, t); *rim = fmaxf(*rim, expf(-(e - .16f) * (e - .16f) / .03f)); }
    else { F t = ss(.10f, -.35f, e), D = -.55f - 1.9f * ss(-.2f, -3.0f, e) - .35f * vn(x * .9f, 4, z * .9f); f = mix(f, D, t); *deep = fmaxf(*deep, t); F sc = .6f + .4f * sinf(atan2f(u, w) * 23 + 3 * vn(x, 6, z)); F r = expf(-(e - .17f) * (e - .17f) / .012f); f += r * .055f * sc; *rim = fmaxf(*rim, expf(-(e - .1f) * (e - .1f) / .09f)); } }
  { F *t = TUN[0]; F q = ss(t[4] + .5f, t[4] - .3f, fabsf(x - t[0])) * ss(12.6f, 13.6f, z); f = mix(f, -2.35f, q); *deep = fmaxf(*deep, q); } // (the water goes on out through the cave's mouth)
  return f; }

static F roundcone(const F *p, const Prim *q) { F ba[3] = { q->b[0] - q->a[0], q->b[1] - q->a[1], q->b[2] - q->a[2] }, pa[3] = { p[0] - q->a[0], p[1] - q->a[1], p[2] - q->a[2] }; F l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2], rr = q->ra - q->rb, a2 = l2 - rr * rr, il2 = 1 / l2, y = pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2], z = y - l2; F vx = pa[0] * l2 - ba[0] * y, vy = pa[1] * l2 - ba[1] * y, vz = pa[2] * l2 - ba[2] * y, x2 = vx * vx + vy * vy + vz * vz, y2 = y * y * l2, z2 = z * z * l2, k = (rr > 0 ? 1 : -1) * rr * rr * x2; if ((z > 0 ? 1 : -1) * a2 * z2 > k) return sqrtf(x2 + z2) * il2 - q->rb; if ((y > 0 ? 1 : -1) * a2 * y2 < k) return sqrtf(x2 + y2) * il2 - q->ra; return (sqrtf(x2 * a2 * il2) + y * rr) * il2 - q->ra; }
// a broken block of limestone: flat faces, worn edges
static F boulder(const F *p, const Prim *q) { F v[3] = { (p[0] - q->a[0]) / q->b[0], (p[1] - q->a[1]) / q->b[1], (p[2] - q->a[2]) / q->b[2] }, d = -9; int s = q->seed; for (int i = 0; i < 11; i++) { F a = hs(s, i, 1) * 6.2832f, c = hs(s, i, 2) * 2 - 1, r = sqrtf(1 - c * c), e = v[0] * cosf(a) * r + v[1] * c + v[2] * sinf(a) * r - (.74f + .3f * hs(s, i, 3)); d = i ? smax(d, e, .14f) : e; } F l = sqrtf(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) - 1.15f; d = smax(d, l, .1f); return d * fminf(q->b[0], fminf(q->b[1], q->b[2])); }

// a cut stone: worn edges, small chips (ra: its turn, rb: how round its edges are; mat 3 with b[1] < 0: a rounded head)
static F cut(const F *p, const Prim *q) { F c = cosf(q->ra), s = sinf(q->ra), X = p[0] - q->a[0], Y = p[1] - q->a[1], Z = p[2] - q->a[2], u = X * c - Z * s, w = X * s + Z * c, hy = fabsf(q->b[1]), r = q->rb; F ch = (fbm(p[0] * 5, p[1] * 5, p[2] * 5, 3) - .5f);
  if (q->b[1] < 0) { F dc = hypotf(u, Y) - q->b[0], dz = fabsf(w) - q->b[2]; return smax(smax(dc, dz, .07f), -Y - .1f, .02f) + ch * .035f; }
  F dx = fabsf(u) - q->b[0] + r, dy = fabsf(Y) - hy + r, dz = fabsf(w) - q->b[2] + r, o = sqrtf(fmaxf(dx, 0) * fmaxf(dx, 0) + fmaxf(dy, 0) * fmaxf(dy, 0) + fmaxf(dz, 0) * fmaxf(dz, 0)) + fminf(fmaxf(dx, fmaxf(dy, dz)), 0) - r; F edge = ss(-.16f, 0, dx) * ss(-.16f, 0, dy) + ss(-.16f, 0, dy) * ss(-.16f, 0, dz) + ss(-.16f, 0, dx) * ss(-.16f, 0, dz); return o + ch * .02f + edge * fmaxf(0, ch - .06f) * .28f; }
/** `m`: what the rock is like there: 0 wet, 1 calcite, 2 moss, 3 bark, 4 road, 5 silt, 6 stain, 7 underwater */
static F field(F x, F y, F z, F *m) {
  F p[3] = { x, y, z };
  // ---- the hollow: walls and roof, warped a little (less where one walks along them)
  F up = ss(1.8f, 5.0f, y), wa = .30f + .8f * up, wx = (fbm(x * .16f, y * .10f, z * .16f, 3) - .5f) * 2 * wa, wz = (fbm(x * .16f + 40, y * .10f, z * .16f + 9, 3) - .5f) * 2 * wa, ins = insoft(x + wx, z + wz), in0 = inside(x, z), rY = roofY(x, z), d_alc;
  F R = rY + .15f + 1.9f * ss(.35f, .8f, fbm(x * .13f, 5, z * .13f, 3)) + .7f * ss(.0f, 4.0f, in0) * vn(x * .4f, 8, z * .4f), dr = R - y, dw = ins + .12f;
  // (niches run into the rock under overhanging beds, and here and there a wall leans out high up: never at a way through)
  F gate = 9; for (int i = 0; i < NPA; i++) gate = fminf(gate, segd(x, z, PA[i])); F cutd = 99; for (int i = 1; i < NPA - 1; i++) { F *q = PA[i], l = hypotf(q[2] - q[0], q[3] - q[1]); static const F CG[5][2] = { { 0, 0 }, { -9, -46.5f }, { -11.5f, -82 }, { 4.5f, -119.5f }, { 10.5f, -155 } }; cutd = fminf(cutd, fabsf(((x - CG[i][0]) * (q[2] - q[0]) + (z - CG[i][1]) * (q[3] - q[1])) / l)); } /* (nor over the seam between two halls) */ F room = ss(3.4f, 5.4f, gate) * ss(2.4f, 5.0f, cutd), an = fbm(x * .17f + 20, 2, z * .17f, 2), alc = room * ss(.50f, .66f, an) * ss(3.9f, 2.3f, y + 2.2f * (fbm(x * .3f, 4, z * .3f, 2) - .5f)), lean = room * ss(4.6f, 6.4f, y) * ss(.44f, .66f, fbm(x * .15f + 3, y * .10f, z * .15f + 50, 2)); dw += 3.1f * alc - 1.5f * lean; F gul = (1 - fabsf(2 * fbm(x * .45f + 7, y * .07f, z * .45f, 3) - 1)); dw += (gul - .72f) * 1.5f * mix(.12f, 1, up) * room; d_alc = alc;
  F d = smin(dw, dr, 1.7f);
  // ---- the beds: layers of uneven thickness, each a little further in or out, with dark joints between them
  F by = y + (fbm(x * .11f, 1, z * .11f, 3) - .5f) * 1.6f + .05f * x * .3f, L = by * 1.45f + .55f * sinf(by * .9f) + .3f * sinf(by * 2.3f + 1), li = floorf(L), lf = L - li; int I = li;
  F o0 = hs(I, 3, 5), o1 = hs(I + 1, 3, 5), bed = mix(o0, o1, ss(.80f, 1.0f, lf)) - .5f, joint = expf(-(lf - .9f) * (lf - .9f) / .0036f), soft = ss(.38f, .62f, fbm(x * .21f + 5, y * .15f, z * .21f, 3)); // (`soft`: where water has worn the beds round)
  F block = vn(x * .75f + li * 7.7f, li * 3.1f, z * .75f) - .5f; F disp = (bed * .55f + block * .42f) * (1 - .65f * soft) - joint * .16f * (1 - .6f * soft);
  // ---- solution pockets and cupolas, scallops, small sharp karst
  F a, b, id; worley(x * .62f + .3f * wx, y * .75f, z * .62f, &a, &b, &id); F pk = ss(.62f, .10f, a) * ss(.35f, .75f, id); disp -= pk * (.30f + .75f * up) * (.35f + .65f * soft); worley(x * 2.1f, y * 2.4f, z * 2.1f, &a, &b, &id); disp -= ss(.6f, .12f, a) * .11f * (.3f + soft) * ss(.2f, .5f, id); disp += (b - a) * .05f * (1 - soft);
  F fine = fbm(x * 2.9f, y * 3.9f, z * 2.9f, 3) - .5f, rid = 1 - fabsf(2 * fbm(x * 1.5f + 3, y * 1.9f, z * 1.5f, 4) - 1); disp += fine * .11f + (rid - .8f) * .30f * (1 - .5f * soft);
  // (where one walks along the wall the rock stays off the walkway)
  F low = ss(2.7f, 2.0f, y); disp = mix(fminf(disp, .75f), cl(disp, -.6f, .24f), low * (1 - d_alc)); F free_ = ss(.8f, 2.2f, in0) ; disp *= mix(1, mix(1, .75f, free_), 1); d -= disp;
  // ---- the eye and the other openings: chimneys of rock up to the day, leaning the way the sun comes in
  F day = 0; for (int i = 0; i < NEY; i++) { F *e = EY[i], h = y - e[3], ex = e[0] - SUNL[0] * fmaxf(h, 0) * .75f, ez = e[1] - SUNL[1] * fmaxf(h, 0) * .75f, r = hypotf(x - ex, z - ez); if (r > e[2] * 2 + 3) continue; F an = atan2f(z - ez, x - ex), rag = (fbm(cosf(an) * 1.3f + i * 9, y * .22f, sinf(an) * 1.3f, 3) - .5f) * e[2] * .55f; F c = e[2] + rag + (bed * .5f + block * .5f - joint * .12f) * fminf(1, e[2] * .5f) + fine * .1f + ss(0, -1.6f, h) * e[2] * .22f + ss(3.5f, 6, h) * .5f - r; c = fminf(c, (h + 2.2f)); d = smax(d, c, .7f); day = fmaxf(day, ss(e[2] + 2.5f, e[2], r) * ss(-6, 1, h)); }
  // ---- low ways out to the day: [ax az bx bz half-width y0 y1]
  for (int i = 0; i < NTUN; i++) { F *t = TUN[i]; F q = segd(x, z, t); if (q > 5) continue; F c = smin(t[4] + (vn(x * .9f, y * .9f, z * .9f) - .5f) * .5f - q, fminf(t[6] + (vn(x, 7, z) - .5f) * .4f - y, y - t[5]), .5f); d = smax(d, c + fine * .1f, .3f); }
  // ---- the floor
  F rim, deep, f = floorh(x, z, in0, &rim, &deep), df = y - f; F base = smin(d, df, .16f), floorw = ss(.10f, -.10f, df - d);
  // ---- what stands and hangs: dripstone, blocks, roots, trunks
  F bark = 0, cal = 0, cutw = 0, D = base; int gx = (x - GX) / GC, gz = (z - GZ) / GC; if (gx >= 0 && gz >= 0 && gx < GW && gz < GH) for (int g = GS[gz * GW + gx]; g < GS[gz * GW + gx + 1]; g++) { Prim *q = &PR[GI[g]]; F e; if (q->type == 0) { F lo = fminf(q->a[1] - q->ra, q->b[1] - q->rb) - .6f, hi = fmaxf(q->a[1] + q->ra, q->b[1] + q->rb) + .6f; if (y < lo || y > hi) continue; e = roundcone(p, q); if (q->mat == 1 && e < .4f) { F dy = y * 9 + 2 * vn(x * 3, y, z * 3); F th = cl(q->ra * 3 - .15f, 0, 1); e -= .012f * sinf(dy) * cl(q->ra * 4, 0, 1) + (fine) * .05f * cl(q->ra * 3, 0, 1) + th * (.10f - (1 - fabsf(2 * vn(x * 3.1f + 5, y * .22f, z * 3.1f) - 1)) * .34f + (fbm(x * .8f, y * 1.3f, z * .8f, 3) - .5f) * .42f + .02f * sinf(y * 4 + 5 * vn(x * 1.4f, y * .4f, z * 1.4f))); } if (q->mat == 2 && e < .5f) e -= (fbm(x * 4, y * 1.1f, z * 4, 3) - .5f) * .16f * cl(q->ra * 2, .12f, 1); } else { if (fabsf(y - q->a[1]) > fabsf(q->b[1]) * 1.3f + .5f) continue; e = q->mat == 3 ? cut(p, q) : boulder(p, q) - fine * .07f; }
    F w = cl(.5f + .5f * (D - e) / fmaxf(q->k, .02f), 0, 1); if (q->mat == 2) bark = mix(bark, 1, w); else bark *= 1 - w; if (q->mat == 1) cal = mix(cal, 1, w); else cal *= 1 - w * .8f; if (q->mat == 3) cutw = mix(cutw, 1, w); else cutw *= 1 - w; if (q->mat != 1) floorw *= 1 - w; else floorw *= 1 - w; D = smin(D, e, q->k); }
  if (m) { F pd = pathd(x, z), wl = ss(.55f, -.05f, y) , nearw = fmaxf(rim, deep), st = fbm(x * .5f + 3, y * .06f, z * .5f, 3), run = vn(x * 2.6f, y * .12f, z * 2.6f), hi = ss(.45f, .7f, st);
    m[0] = cl(.18f + .55f * nearw * wl + .5f * hi * run + .35f * cal, 0, 1); m[1] = cl(cal + .8f * rim * wl * ss(-.4f, .02f, y) + .35f * ss(.62f, .8f, fbm(x * .3f + 9, y * .1f, z * .3f, 3)) * (1 - floorw), 0, 1);
    m[2] = cl(day * 1.2f * ss(.3f, .6f, fbm(x * .8f, y * .8f, z * .8f, 3)) + .75f * rim * ss(.35f, .7f, vn(x * .7f, 2, z * .7f)) + .7f * ss(1.0f, .1f, y) * ss(1.2f, .1f, in0) * ss(.4f, .65f, vn(x * .45f, 3, z * .45f)), 0, 1); m[3] = bark; m[4] = cutw + floorw * ss(1.42f, 1.22f, pd + (vn(x * 2.3f, 1, z * 2.3f) - .5f) * .35f) * (1 - deep); m[5] = floorw; m[6] = cl(hi * run * (1 - floorw) + joint * .4f, 0, 1); m[7] = ss(-.03f, -.12f, y); }
  return D; }

void setup(F *ch, int nch, F *pa, int npa, F *po, int npo, F *sa, int nsa, F *ey, int ney, F *sun, F *isl, F *tun, int ntun) { memcpy(CH, ch, nch * 20); NCH = nch; memcpy(PA, pa, npa * 20); NPA = npa; memcpy(PO, po, npo * 24); NPO = npo; memcpy(SA, sa, nsa * 8); NSA = nsa; memcpy(EY, ey, ney * 16); NEY = ney; SUNL[0] = sun[0]; SUNL[1] = sun[1]; memcpy(ISL, isl, 12); memcpy(TUN, tun, ntun * 32); NTUN = ntun; }
void prims(Prim *p, int n, F x0, F z0, int w, int h) { free(PR); free(GS); free(GI); PR = malloc(sizeof(Prim) * (n + 1)); memcpy(PR, p, sizeof(Prim) * n); NP = n; GX = x0; GZ = z0; GW = w; GH = h; GS = calloc(w * h + 1, 4); GI = 0;
  for (int pass = 0; pass < 2; pass++) { int *c = calloc(w * h + 1, 4); for (int i = 0; i < n; i++) { Prim *q = PR + i; F r = (q->type ? fmaxf(q->b[0], q->b[2]) * 1.45f : fmaxf(q->ra, q->rb)) + .45f + q->k, xa = q->a[0], xb = q->type ? xa : q->b[0], za = q->a[2], zb = q->type ? za : q->b[2]; int i0 = (fminf(xa, xb) - r - x0) / GC, i1 = (fmaxf(xa, xb) + r - x0) / GC, j0 = (fminf(za, zb) - r - z0) / GC, j1 = (fmaxf(za, zb) + r - z0) / GC; for (int j = j0 < 0 ? 0 : j0; j <= j1 && j < h; j++) for (int k = i0 < 0 ? 0 : i0; k <= i1 && k < w; k++) { int cell = j * w + k; if (pass) GI[GS[cell] + c[cell]] = i; c[cell]++; } }
    if (!pass) { int s = 0; for (int i = 0; i < w * h; i++) { GS[i] = s; s += c[i]; } GS[w * h] = s; GI = malloc(4 * (s + 1)); } free(c); } }
typedef struct { const F *p; F *d, *m; long a, b; } Job; static void *run(void *v) { Job *j = v; for (long i = j->a; i < j->b; i++) { F m[8]; F d = field(j->p[i * 3], j->p[i * 3 + 1], j->p[i * 3 + 2], j->m ? m : 0); if (j->d) j->d[i] = d; if (j->m) memcpy(j->m + i * 8, m, 32); } return 0; }
void eval(const F *p, F *d, F *m, long n) { pthread_t t; Job a = { p, d, m, 0, n / 2 }, b = { p, d, m, n / 2, n }; pthread_create(&t, 0, run, &a); run(&b); pthread_join(t, 0); }
// a block of (n+1)^3 points, x fastest
typedef struct { const F *o; F *d; int n, count; F s; int *next; pthread_mutex_t *mu; } Blk; static void *brun(void *v) { Blk *b = v; int N = b->n + 1; for (;;) { pthread_mutex_lock(b->mu); int i = (*b->next)++; pthread_mutex_unlock(b->mu); if (i >= b->count) return 0; F *d = b->d + (long)i * N * N * N; const F *o = b->o + i * 3; for (int z = 0; z < N; z++) for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) *d++ = field(o[0] + x * b->s, o[1] + y * b->s, o[2] + z * b->s, 0); } }
void blocks(const F *o, F *d, int count, int n, F s) { int next = 0; pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER; Blk b = { o, d, n, count, s, &next, &mu }; pthread_t t; pthread_create(&t, 0, brun, &b); brun(&b); pthread_join(t, 0); }
