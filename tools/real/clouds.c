// Fair-weather cumulus for the realistic look's sky, worked out once by marching rays through a cloud layer.
// Output: W x H texels of (cover, sunlight) as floats; u = azimuth atan2(z, x) / 2pi, v = (elevation / 70 deg)^(1/1.6).
// gcc -O3 -march=native -ffast-math -fopenmp clouds.c -o clouds -lm && ./clouds 4096 1024 clouds.f32 [seed]
// Each cloud is a heap of several towers on one flat foot; its tops are crisp heaps, its flanks fray into veils one sees the blue through; torn scraps in between; far off they close up
// into a pale band over the horizon; high above a few thin streaks of ice.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
typedef float f;
static inline f hash3(int x, int y, int z) { uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u + (uint32_t)z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return (h & 0xffffff) / 16777215.0f; }
static inline f sm(f t) { return t * t * (3 - 2 * t); }
static inline f mixf(f a, f b, f t) { return a + (b - a) * t; }
static inline f clampf(f x, f a, f b) { return x < a ? a : x > b ? b : x; }
static inline f step2(f a, f b, f x) { return sm(clampf((x - a) / (b - a), 0, 1)); }
static f vn(f x, f y, f z) { int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f u = sm(x - i), v = sm(y - j), w = sm(z - k);
  return mixf(mixf(mixf(hash3(i, j, k), hash3(i + 1, j, k), u), mixf(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v), mixf(mixf(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), mixf(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w); }
static f fbm(f x, f y, f z, int n) { f s = 0, a = 0.5f, t = 0; for (int i = 0; i < n; i++) { s += a * vn(x, y, z); t += a; a *= 0.5f; x = x * 2.03f + 17.1f; y = y * 2.03f + 5.7f; z = z * 2.03f + 9.3f; } return s / t; }
// (round heaps, 1 in the middle of each, 0 between them)
static f heaps(f x, f y, f z) { int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f m = 9; for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) { int X = i + a, Y = j + b, Z = k + c; f p = X + hash3(X, Y, Z) - x, q = Y + hash3(X + 57, Y, Z) - y, r = Z + hash3(X, Y + 113, Z) - z, d = p * p + q * q + r * r; if (d < m) m = d; } return 1 - fminf(1, sqrtf(m)); }
static const f B = 900, T = 3300;
#define TW 9
typedef struct { f x, z, R; int n; f tx[TW], tz[TW], tr[TW], th[TW]; } Heap;
#define N1 72
#define N2 160
static const f G1 = 2500, G2 = 900;
static Heap big[N1][N1], few[N2][N2];
static void grow(Heap* c, int i, int j, int seed, f R, int n, f tall) { c->R = R; c->n = n; f a0 = hash3(i, j, seed + 9) * 6.283f, sq = 0.45f + 0.35f * hash3(i, j, seed + 8);
  for (int q = 0; q < n; q++) { f a = a0 + q * 2.39996f, d = q == 0 ? 0 : R * sqrtf((q + 0.3f) / n) * 0.80f, u = cosf(a) * d, v = sinf(a) * d * sq, k = 1 - 0.55f * (d / R), e = hash3(i * 31 + q, j * 17 + q, seed + 21), e2 = hash3(i * 13 + q, j * 29 + q, seed + 22); c->tx[q] = c->x + u * cosf(a0) - v * sinf(a0); c->tz[q] = c->z + u * sinf(a0) + v * cosf(a0); c->tr[q] = R * (0.30f + 0.26f * e) * (0.7f + 0.3f * k); c->th[q] = clampf(c->tr[q] * (0.75f + tall * e2 * k * 1.5f), 60, T - B - 200); } }
static void plant(int seed) {
  for (int i = 0; i < N1; i++) for (int j = 0; j < N1; j++) { Heap* c = &big[i][j]; c->R = 0; c->n = 0; c->x = (i - N1 / 2 + 0.1f + 0.8f * hash3(i, j, seed + 2)) * G1; c->z = (j - N1 / 2 + 0.1f + 0.8f * hash3(i, j, seed + 3)) * G1; f d = sqrtf(c->x * c->x + c->z * c->z), s = powf(hash3(i, j, seed + 4), 1.6f), area = vn(c->x * 0.00010f + 7, seed * 0.37f, c->z * 0.00010f + 3), p = 0.44f - 0.33f * step2(6500, 21000, d); /* (far off a line of sight goes through many of them: fewer there, or they close up into a white wall over the horizon) */ p *= 0.22f + 1.6f * step2(0.36f, 0.62f, area);
    if (hash3(i, j, seed + 1) < p && !(seed == 1 && i == 34 && j == 36) /* (a blob with a ring on its head, right over the end of the avenue) */) { f R = 340 + 1000 * s; if (d > 2.1f * R + 1500 && d > 4300 /* (nearer ones are large soft blobs overhead) */) grow(c, i, j, seed, R, 4 + (int)(5 * s), 0.6f + 0.9f * hash3(i, j, seed + 5)); } }
  for (int i = 0; i < N2; i++) for (int j = 0; j < N2; j++) { Heap* c = &few[i][j]; c->R = 0; c->n = 0; c->x = (i - N2 / 2 + hash3(i, j, seed + 12)) * G2; c->z = (j - N2 / 2 + hash3(i, j, seed + 13)) * G2; f d = sqrtf(c->x * c->x + c->z * c->z), p = (0.30f - 0.23f * step2(5000, 15000, d)) * (0.35f + 1.3f * step2(0.38f, 0.6f, vn(c->x * 0.0002f, 5, c->z * 0.0002f)));
    if (hash3(i, j, seed + 11) < p && d > 2300) grow(c, i, j, seed + 40, 110 + 240 * hash3(i, j, seed + 14), 3 + (int)(3 * hash3(i, j, seed + 15)), 0.35f); }
}
// how far inside the nearest heap (1 in a tower's middle, 0 at its skin, less outside); `R`: how big that cloud is
static inline f inside(const Heap* c, f x, f y, f z) { f dx = x - c->x, dz = z - c->z; if (c->R <= 0 || dx * dx + dz * dz > c->R * c->R * 2.6f) return -9; f m = -9, h = y - B; for (int q = 0; q < c->n; q++) { f u = (x - c->tx[q]) / c->tr[q], v = (z - c->tz[q]) / c->tr[q], w = h / c->th[q], d = 1 - sqrtf(u * u + v * v + w * w); if (d > m - 0.35f) { f k = clampf(0.5f + 0.5f * (d - m) / 0.35f, 0, 1); m = m < -8 ? d : mixf(m, d, k) + 0.35f * k * (1 - k); } } return m; }
static f shape(f x, f y, f z, f* R) { f m = -9; int i0 = (int)floorf(x / G1) + N1 / 2, j0 = (int)floorf(z / G1) + N1 / 2; for (int i = i0 - 1; i <= i0 + 1; i++) for (int j = j0 - 1; j <= j0 + 1; j++) if (i >= 0 && j >= 0 && i < N1 && j < N1) { f s = inside(&big[i][j], x, y, z); if (s > m) { m = s; *R = big[i][j].R; } }
  if (y < B + 420) { i0 = (int)floorf(x / G2) + N2 / 2; j0 = (int)floorf(z / G2) + N2 / 2; for (int i = i0 - 1; i <= i0 + 1; i++) for (int j = j0 - 1; j <= j0 + 1; j++) if (i >= 0 && j >= 0 && i < N2 && j < N2) { f s = inside(&few[i][j], x, y, z); if (s > m) { m = s; *R = few[i][j].R; } } }
  return m; }
static f density(f x, f y, f z, int fine) {
  f R = 1, s = shape(x, y, z, &R); if (s < -0.8f) return 0; int scrap = R < 360; f up = clampf((y - B) / (scrap ? 160 : 700), 0, 1), k = scrap ? 2.1f : 1;
  f q = scrap ? 3.6f : 1; s += (fbm(x * 0.0021f * q + 20, y * 0.0026f * q, z * 0.0021f * q, 3) - 0.5f) * (scrap ? 1.9f : 1.05f) - (scrap ? 0.10f : 0); if (s < -0.42f) return 0; /* (no two of the same outline) */
  f c1 = heaps(x * 0.0040f * k + 3, y * 0.0044f * k, z * 0.0040f * k), c2 = heaps(x * 0.0098f * k + 7, y * 0.0104f * k, z * 0.0098f * k + 5); s += ((c1 - 0.42f) * 0.62f + (c2 - 0.42f) * 0.30f) * (0.55f + 0.45f * up);
  if (fine) { f w = fbm(x * 0.0125f * k, y * 0.0150f * k + 11, z * 0.0125f * k, fine > 1 ? 4 : 2); s += (w - 0.5f) * (0.62f - 0.25f * up); if (fine > 1) s += (heaps(x * 0.026f * k, y * 0.026f * k + 2, z * 0.026f * k) - 0.42f) * 0.13f * up; }
  s *= step2(0, 1, clampf((y - B + (vn(x * 0.005f, 3, z * 0.005f) - 0.5f) * 90) / (scrap ? 50 : 110), 0, 1)); if (s <= 0) return 0;
  /* (thin where it frays, thick a little further in) */ f D = s * 0.35f + step2(0.05f, 0.42f, s) * 0.95f; return scrap ? fminf(0.40f, D * 0.7f) : fminf(1.1f, D); }
int main(int c, char** v) {
  int W = atoi(v[1]), H = atoi(v[2]); f* out = malloc(sizeof(f) * W * H * 2); int seed = c > 4 ? atoi(v[4]) : 1; plant(seed);
  const f sx = -0.66f, sy = 0.56f, sz = 0.50f, sl = sqrtf(sx * sx + sy * sy + sz * sz), S[3] = { sx / sl, sy / sl, sz / sl };
  #pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    f el = powf((j + 0.5f) / H, 1.6f) * 70 * (f)M_PI / 180, az = (i + 0.5f) / W * 2 * (f)M_PI, d[3] = { cosf(el) * cosf(az), sinf(el), cosf(el) * sinf(az) };
    // (the layer curves down with the earth, so it meets the horizon)
    f sinel = fmaxf(d[1], 0.0f) + 0.034f, t0 = B / sinel, t1 = fminf(T / sinel, 60000), mu = d[0] * S[0] + d[1] * S[1] + d[2] * S[2], tr = 1, L = 0, jit = hash3(i, j, 77), first = 0;
    f ph = 0.52f * (1 - 0.36f) / powf(1 + 0.36f - 1.2f * mu, 1.5f) + 0.82f, t = t0 + jit * 40;
    while (t < t1 && tr > 0.01f) {
      f y = t * sinel, x = d[0] * t, z = d[2] * t, R = 1, s = shape(x, y, z, &R); if (s < -0.8f) { t += fmaxf(60, t * 0.008f); continue; }
      f dt = fmaxf(14, t * 0.0024f), D = density(x, y, z, t < 11000 ? 2 : 1); if (D > 0) { if (first == 0) first = t;
        f od = 0; for (int q = 0; q < 7; q++) { f l = 26 * powf(1.85f, q), w = l * 0.60f; od += density(x + S[0] * l, y + S[1] * l, z + S[2] * l, q < 3) * w; }
        f k = 0.024f, up = clampf((y - B) / 1000, 0, 1), lit = (expf(-od * k) * 0.70f + expf(-od * k * 0.25f) * 0.21f + expf(-od * k * 0.06f) * 0.09f) * (0.74f + 0.26f * step2(0, 0.5f, D)) * (0.62f + 0.38f * fminf(1, up * 1.7f)), a = 1 - expf(-D * k * dt); L += tr * a * lit * ph; tr *= 1 - a; }
      t += dt; }
    f far = expf(-(first > 0 ? first : t0) / 40000), a = (1 - tr) * far * fminf(1, (j + 0.5f) / H * 14), l = L / fmaxf(1e-3f, 1 - tr);
    // (ice, high above: thin streaks drawn out by the wind, in a few places)
    { f q = 8000 / (fmaxf(d[1], 0) + 0.05f), x = d[0] * q, z = d[2] * q, turn = 0.64f + 1.1f * (fbm(x * 0.00005f + 5, 2, z * 0.00005f, 2) - 0.5f), ct = cosf(turn), st = sinf(turn), u0 = x * ct + z * st, w0 = -x * st + z * ct, u = u0 + 2600 * (fbm(x * 0.00022f, 7, z * 0.00022f, 3) - 0.5f), w = w0 + 2100 * (fbm(u0 * 0.00016f, 9, w0 * 0.00030f, 4) - 0.5f) /* (no two streaks run alike: the wind up there bends, their ends fray) */, n = fbm(u * 0.00016f + 3, 1, w * 0.00058f, 5), n2 = fbm(u * 0.0008f + 9, 4, w * 0.0026f, 4), where = step2(0.52f, 0.76f, vn(x * 0.00007f + 2, seed, z * 0.00007f + 8) * 0.8f + 0.25f * vn(x * 0.0003f, seed + 3, z * 0.0003f)), ice = step2(0.46f, 0.80f, n * 0.75f + n2 * 0.30f) * where * 0.28f * step2(0.05f, 0.30f, d[1]); if (ice > 0.002f) { f A = 1 - (1 - a) * (1 - ice), b = ice * (1 - a); l = (l * a + 1.05f * b) / fmaxf(1e-3f, A); a = A; } }
    out[(j * W + i) * 2] = a; out[(j * W + i) * 2 + 1] = l;
  }
  FILE* o = fopen(v[3], "wb"); fwrite(out, sizeof(f), W * H * 2, o); fclose(o); return 0;
}
