// Fair-weather cumulus for the realistic look's sky, worked out once by marching rays through a cloud layer.
// Output: W x H texels of (cover, sunlight) as floats; u = azimuth atan2(z, x) / 2pi, v = (elevation / 70 deg)^(1/1.6).
// gcc -O3 -march=native -ffast-math -fopenmp clouds.c -o clouds -lm && ./clouds 4096 768 clouds.f32 [seed]
// Each cloud stands for itself: a flat foot at the same height, a body of heaps that grow over it, blue air between; many small ones, some middling, a few towers, scraps in between.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
typedef float f;
static inline f hash3(int x, int y, int z) { uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u + (uint32_t)z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return (h & 0xffffff) / 16777215.0f; }
static inline f sm(f t) { return t * t * (3 - 2 * t); }
static inline f mixf(f a, f b, f t) { return a + (b - a) * t; }
static inline f step2(f a, f b, f x) { f t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return sm(t); }
static f vn(f x, f y, f z) { int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f u = sm(x - i), v = sm(y - j), w = sm(z - k);
  return mixf(mixf(mixf(hash3(i, j, k), hash3(i + 1, j, k), u), mixf(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v), mixf(mixf(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), mixf(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w); }
static f heaps(f x, f y, f z) { int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f m = 9; for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) { int X = i + a, Y = j + b, Z = k + c; f p = X + hash3(X, Y, Z) - x, q = Y + hash3(X + 57, Y, Z) - y, r = Z + hash3(X, Y + 113, Z) - z, d = p * p + q * q + r * r; if (d < m) m = d; } return 1 - fminf(1, sqrtf(m)); }
static const f B = 900, T = 3100;
// the clouds, in two sizes of field
typedef struct { f x, z, r, h, q, a; } Cloud;
#define N1 64
#define N2 150
static const f G1 = 2300, G2 = 860;
static Cloud big[N1][N1], few[N2][N2];
static void plant(int seed) {
  for (int i = 0; i < N1; i++) for (int j = 0; j < N1; j++) { f e = hash3(i, j, seed + 1), x = (i - N1 / 2 + 0.12f + 0.76f * hash3(i, j, seed + 2)) * G1, z = (j - N1 / 2 + 0.12f + 0.76f * hash3(i, j, seed + 3)) * G1, d = sqrtf(x * x + z * z), p = 0.50f - 0.27f * step2(5000, 15000, d), s = powf(hash3(i, j, seed + 4), 2.1f);
    f area = vn(x * 0.00011f + 7, seed * 0.37f, z * 0.00011f + 3); p *= 0.30f + 1.55f * step2(0.34f, 0.60f, area); Cloud c = { x, z, 0, 0, hash3(i, j, seed + 6), hash3(i, j, seed + 7) * 6.283f }; if (e < p) { c.r = 360 + 1000 * s; if (d < 2.6f * c.r + 1500) c.r = 0; c.h = c.r * (0.42f + 0.55f * hash3(i, j, seed + 5) * (0.5f + s)); if (c.h > T - B - 150) c.h = T - B - 150; } big[i][j] = c; }
  for (int i = 0; i < N2; i++) for (int j = 0; j < N2; j++) { f e = hash3(i, j, seed + 11), x = (i - N2 / 2 + hash3(i, j, seed + 12)) * G2, z = (j - N2 / 2 + hash3(i, j, seed + 13)) * G2, d = sqrtf(x * x + z * z), p = (0.36f - 0.26f * step2(4000, 12000, d)) * (0.5f + step2(0.35f, 0.6f, vn(x * 0.0002f, 5, z * 0.0002f))); Cloud c = { x, z, 0, 0, hash3(i, j, seed + 16), hash3(i, j, seed + 17) * 6.283f }; if (e < p && d > 900) { c.r = 70 + 230 * powf(hash3(i, j, seed + 14), 1.7f); c.h = c.r * (0.45f + 0.5f * hash3(i, j, seed + 15)); } few[i][j] = c; }
}
// how far inside the nearest cloud's plain body (1 in its middle, 0 at its edge, less outside), and that cloud's size
static inline f body(const Cloud* c, f x, f y, f z) { if (c->r <= 0) return -9; f dx = x - c->x, dz = z - c->z, ca = cosf(c->a), sa = sinf(c->a), u = (dx * ca + dz * sa), v = (-dx * sa + dz * ca) * (1.15f + 0.5f * c->q), r = sqrtf(u * u + v * v) / c->r, h = (y - B) / c->h; if (h < 0 || h > 1.25f || r > 1.6f) return -9; /* (widest a little over its foot, leaning) */ f w = sqrtf(fmaxf(0, 1 - powf(h, 1.7f))) * (0.86f + 0.14f * step2(0, 0.18f, h)); return w - r - 0.25f * fmaxf(0, h - 0.8f); }
static f shape(f x, f y, f z, f* size) {
  f m = -9; int i0 = (int)floorf(x / G1) + N1 / 2, j0 = (int)floorf(z / G1) + N1 / 2; for (int i = i0 - 1; i <= i0 + 1; i++) for (int j = j0 - 1; j <= j0 + 1; j++) if (i >= 0 && j >= 0 && i < N1 && j < N1) { f s = body(&big[i][j], x, y, z); if (s > m) { m = s; *size = big[i][j].r; } }
  if (y < B + 420) { i0 = (int)floorf(x / G2) + N2 / 2; j0 = (int)floorf(z / G2) + N2 / 2; for (int i = i0 - 1; i <= i0 + 1; i++) for (int j = j0 - 1; j <= j0 + 1; j++) if (i >= 0 && j >= 0 && i < N2 && j < N2) { f s = body(&few[i][j], x, y, z); if (s > m) { m = s; *size = few[i][j].r; } } }
  return m;
}
static f density(f x, f y, f z, int fine) {
  f R = 1, s = shape(x, y, z, &R); if (s < -0.95f) return 0; f k = 1 / R, big1 = R > 330 ? 1 : 0;
  s += (vn(x * k * 0.95f + 20, y * k * 1.2f, z * k * 0.95f) - 0.5f) * 0.80f; /* (no two of the same outline) */
  f e = heaps(x * k * 1.9f + 3, y * k * 2.1f, z * k * 1.9f) * 0.62f + heaps(x * k * 4.6f, y * k * 4.8f + 9, z * k * 4.6f) * 0.34f; s += (e - 0.50f) * 1.05f; if (s < -0.2f) return 0;
  f g = heaps(x * 0.0085f + 7, y * 0.0085f, z * 0.0085f) * 0.24f + (fine ? heaps(x * 0.021f, y * 0.021f, z * 0.021f + 5) * 0.12f + (fine > 1 ? (heaps(x * 0.052f, y * 0.052f + 2, z * 0.052f) - 0.4f) * 0.06f : 0) : 0.05f); s += (g - 0.19f) * (big1 ? 0.95f : 1.25f);
  s *= step2(0, 70, y - B + (vn(x * 0.006f, 3, z * 0.006f) - 0.5f) * 60); s += (vn(x * 0.0031f, y * 0.0062f + 40, z * 0.0031f) - 0.60f) * 0.26f; return s > 0 ? fminf(1, s * s * 22 + s * (big1 ? 1.5f : 0.9f)) : 0;
}
int main(int c, char** v) {
  int W = atoi(v[1]), H = atoi(v[2]); f* out = malloc(sizeof(f) * W * H * 2); plant(c > 4 ? atoi(v[4]) : 1);
  const f sx = -0.66f, sy = 0.56f, sz = 0.50f, sl = sqrtf(sx * sx + sy * sy + sz * sz), S[3] = { sx / sl, sy / sl, sz / sl };
  #pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    f el = powf((j + 0.5f) / H, 1.6f) * 70 * (f)M_PI / 180, az = (i + 0.5f) / W * 2 * (f)M_PI;
    f d[3] = { cosf(el) * cosf(az), sinf(el), cosf(el) * sinf(az) };
    // (the layer curves down with the earth, so it meets the horizon)
    f sinel = fmaxf(d[1], 0.0f) + 0.040f, t0 = B / sinel, t1 = fminf(T / sinel, 46000), mu = d[0] * S[0] + d[1] * S[1] + d[2] * S[2], tr = 1, L = 0, jit = hash3(i, j, 77), near1 = 0;
    f ph = 0.52f * (1 - 0.36f) / powf(1 + 0.36f - 1.2f * mu, 1.5f) + 0.82f, t = t0 + jit * 40;
    while (t < t1 && tr > 0.012f) {
      f y = t * sinel, x = d[0] * t, z = d[2] * t, R = 1, s = shape(x, y, z, &R); if (s < -0.95f) { t += fmaxf(70, t * 0.009f); continue; }
      f dt = fmaxf(16, t * 0.0026f), D = density(x, y, z, t < 9000 ? 2 : 1); if (D > 0) { if (near1 == 0) near1 = t;
        f od = 0; for (int q = 0; q < 6; q++) { f l = 34 * powf(1.9f, q), w = l * 0.62f; od += density(x + S[0] * l, y + S[1] * l, z + S[2] * l, q < 2) * w; }
        f k = 0.026f, up = (y - B) / 900, lit = (expf(-od * k) * 0.76f + expf(-od * k * 0.24f) * 0.18f + expf(-od * k * 0.05f) * 0.06f) * (1 - expf(-D * 4.0f) * 0.30f) * (0.66f + 0.34f * fminf(1, up * 1.6f)), a = 1 - expf(-D * k * dt); L += tr * a * lit * ph; tr *= 1 - a; }
      t += dt; }
    f far = expf(-(near1 > 0 ? near1 : t0) / 34000); // (haze takes the far ones)
    out[(j * W + i) * 2] = (1 - tr) * far * fminf(1, (j + 0.5f) / H * 16); out[(j * W + i) * 2 + 1] = L / fmaxf(1e-3f, 1 - tr);
  }
  FILE* o = fopen(v[3], "wb"); fwrite(out, sizeof(f), W * H * 2, o); fclose(o); return 0;
}
