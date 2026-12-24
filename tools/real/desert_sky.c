// The desert road's clouds, worked out once: small flat-based fair-weather clouds far out over the ranges, lit by the sun
// of the afternoon and again by the sun just over the hills, and above them thin ice clouds combed by the wind.
// Output: W x H texels of (cover, sunlight in the afternoon, sunlight at dusk, ice cover) as
// floats; u = the way one looks round (0 straight ahead, a quarter: right) / 2pi, v = (height / 70 deg)^(1/1.6).
// gcc -O3 -march=native -ffast-math -fopenmp desert_sky.c -o desert_sky -lm && ./desert_sky 2048 512 desert_sky.f32
// then: python3 desert_sky.py desert_sky.f32 2048 512 ../../public/real/desert-sky.webp
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
typedef float f;
static inline f hash3(int x, int y, int z) { uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u + (uint32_t)z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return (h & 0xffffff) / 16777215.0f; }
static inline f sm(f t) { return t * t * (3 - 2 * t); }
static inline f mixf(f a, f b, f t) { return a + (b - a) * t; }
static inline f clampf(f a) { return a < 0 ? 0 : a > 1 ? 1 : a; }
static f vn(f x, f y, f z) { int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f u = sm(x - i), v = sm(y - j), w = sm(z - k);
  return mixf(mixf(mixf(hash3(i, j, k), hash3(i + 1, j, k), u), mixf(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v), mixf(mixf(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), mixf(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w); }
static f worley(f x, f y, f z) { int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f m = 9; for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) { int X = i + a, Y = j + b, Z = k + c; f p = X + hash3(X, Y, Z) - x, q = Y + hash3(X + 57, Y, Z) - y, r = Z + hash3(X, Y + 113, Z) - z, d = p * p + q * q + r * r; if (d < m) m = d; } return 1 - fminf(1, sqrtf(m)); }
static f fbm(f x, f y, f z, int n) { f s = 0, a = 0.5f, t = 0; for (int i = 0; i < n; i++) { s += a * vn(x + i * 17.3f, y + i * 5.1f, z); t += a; a *= 0.5f; x *= 2.03f; y *= 2.03f; z *= 2.03f; } return s / t; }
static const f B = 2300, T = 3700;
static f density(f x, f y, f z, int fine) {
  f h = (y - B) / (T - B); if (h < 0 || h > 1) return 0;
  f cov = vn(x * 0.000085f + 71, 5, z * 0.000085f + 43) * 0.55f + vn(x * 0.00031f + 3, 9, z * 0.00031f) * 0.45f;
  f big = worley(x * 0.00052f, y * 0.0006f + 3, z * 0.00052f) * 0.72f + vn(x * 0.0012f, y * 0.0012f, z * 0.0012f) * 0.28f;
  f shape = big + (cov - 0.5f) * 1.9f - 0.80f - h * h * (1.2f - cov * 0.75f) * 0.62f;
  shape *= fminf(1, h * 16);
  if (shape <= -0.12f) return 0;
  f e = worley(x * 0.0026f, y * 0.0028f, z * 0.0026f) * 0.55f + worley(x * 0.0063f + 7, y * 0.0064f, z * 0.0063f) * 0.3f;
  if (fine) e += worley(x * 0.0145f, y * 0.0145f, z * 0.0145f + 5) * 0.15f + (vn(x * 0.036f, y * 0.036f, z * 0.036f) - 0.5f) * 0.09f; else e += 0.07f;
  f d = shape - (0.62f - e) * 0.46f;
  return d > 0 ? fminf(1, d * 5.0f) : 0;
}
// ice clouds: long streaks along the wind, frayed across it, gathered in a few fields
static f ice(f x, f z) {
  const f c = 0.82f, s = 0.57f; f a = (x * c + z * s) * 0.001f, b = (-x * s + z * c) * 0.001f; // km along and across the wind
  f field = fbm(a * 0.045f + 9, b * 0.075f + 2, 1.5f, 4), w = fbm(a * 0.11f, b * 0.2f, 7.7f, 4) - 0.5f;
  f fray = fbm(a * 0.16f + w * 1.6f, b * 1.5f + w * 5.5f, 3.1f, 6), comb = fbm(a * 0.42f + w * 3, b * 6.5f + w * 11, 12.7f, 5), puff = fbm(a * 1.5f + 4, b * 1.9f + w * 4, 21.0f, 5);
  f d = clampf((field - 0.44f) * 3.4f) * clampf((fray - 0.36f) * 2.6f) * (0.35f + 1.1f * comb);
  f mack = clampf((fbm(a * 0.06f + 40, b * 0.06f + 13, 5.5f, 3) - 0.55f) * 6) * clampf((puff - 0.47f) * 4.2f); // (a field of small ripples)
  return clampf(d * 0.95f + mack * 0.42f);
}
int main(int c, char** v) {
  int W = atoi(v[1]), H = atoi(v[2]); f* out = malloc(sizeof(f) * W * H * 4); const f D2R = (f)M_PI / 180, az0 = 0.22f, EL[2] = { 20 * D2R, 4.5f * D2R };
  #pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    f el = powf((j + 0.5f) / H, 1.6f) * 70 * D2R, az = (i + 0.5f) / W * 2 * (f)M_PI, d[3] = { cosf(el) * sinf(az), sinf(el), -cosf(el) * cosf(az) }; f* o = out + (j * W + i) * 4;
    f sinel = fmaxf(d[1], 0.0f) + 0.035f, t0 = B / sinel, t1 = fminf(T / sinel, 95000); int n = sinel < 0.2f ? 360 : 190; f dt = (t1 - t0) / n, tr = 1, L[2] = { 0, 0 }, jit = hash3(i, j, 77);
    if (t1 > t0) for (int s = 0; s < n && tr > 0.01f; s++) {
      f t = t0 + (s + jit) * dt, y = t * sinel, x = d[0] * t, z = d[2] * t, D = density(x, y, z, 1); if (D <= 0) continue; f k = 0.0095f, a = 1 - expf(-D * k * fminf(dt, 90));
      for (int q = 0; q < 2; q++) { f S[3] = { cosf(EL[q]) * sinf(az0), sinf(EL[q]), -cosf(EL[q]) * cosf(az0) }, od = 0, mu = d[0] * S[0] + d[1] * S[1] + d[2] * S[2]; for (int g = 0; g < 6; g++) { f l = 60 * powf(1.75f, g), w = l * 0.6f; od += density(x + S[0] * l, y + S[1] * l, z + S[2] * l, g < 2) * w; }
        f ph = 0.55f * (1 - 0.36f) / powf(1 + 0.36f - 1.2f * mu, 1.5f) + 0.62f, lit = (expf(-od * k) * 0.75f + expf(-od * k * 0.25f) * 0.25f) * (1 - expf(-D * 3.2f) * 0.35f); L[q] += tr * a * lit * ph; }
      tr *= 1 - a;
    }
    f far = expf(-t0 / 70000); o[0] = (1 - tr) * far; o[1] = L[0] / fmaxf(1e-3f, 1 - tr); o[2] = L[1] / fmaxf(1e-3f, 1 - tr);
    f ti = 8500 / (fmaxf(d[1], 0) + 0.045f), x = d[0] * ti, z = d[2] * ti; o[3] = ice(x, z) * expf(-ti / 62000) * fminf(1, (j + 0.5f) / H * 9);
  }
  FILE* fo = fopen(v[3], "wb"); fwrite(out, sizeof(f), W * H * 4, fo); fclose(fo); return 0;
}
