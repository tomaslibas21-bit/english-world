// Fair-weather cumulus for the realistic look's sky, worked out once by marching rays through a cloud layer.
// Output: W x H texels of (cover, sunlight) as floats; u = azimuth atan2(z, x) / 2pi, v = (elevation / 70 deg)^(1/1.6).
// gcc -O3 -march=native -ffast-math -fopenmp clouds.c -o clouds -lm && ./clouds 2048 512 clouds.f32
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
typedef float f;
static inline f hash3(int x, int y, int z) { uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u + (uint32_t)z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return (h & 0xffffff) / 16777215.0f; }
static inline f sm(f t) { return t * t * (3 - 2 * t); }
static inline f mixf(f a, f b, f t) { return a + (b - a) * t; }
static f vn(f x, f y, f z) { int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f u = sm(x - i), v = sm(y - j), w = sm(z - k);
  return mixf(mixf(mixf(hash3(i, j, k), hash3(i + 1, j, k), u), mixf(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v), mixf(mixf(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), mixf(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w); }
static f worley(f x, f y, f z) { int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f m = 9; for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) { int X = i + a, Y = j + b, Z = k + c; f p = X + hash3(X, Y, Z) - x, q = Y + hash3(X + 57, Y, Z) - y, r = Z + hash3(X, Y + 113, Z) - z, d = p * p + q * q + r * r; if (d < m) m = d; } return 1 - fminf(1, sqrtf(m)); }
static const f B = 950, T = 2150;
// how thick the cloud is at a point (metres), 0 outside
static f density(f x, f y, f z, int fine) {
  f h = (y - B) / (T - B); if (h < 0 || h > 1) return 0;
  f cov = vn(x * 0.00016f + 31, 5, z * 0.00016f + 11) * 0.62f + vn(x * 0.00047f + 3, 9, z * 0.00047f) * 0.38f;
  f big = worley(x * 0.00062f, y * 0.0007f + 3, z * 0.00062f) * 0.7f + vn(x * 0.0013f, y * 0.0013f, z * 0.0013f) * 0.3f;
  f top = cov * 1.25f; // taller where the cover is thick
  f shape = big + (cov - 0.5f) * 1.7f - 0.575f - h * h * (1.15f - top * 0.55f) * 0.62f;
  shape *= fminf(1, h * 14); // a flat base
  if (shape <= -0.12f) return 0;
  f e = worley(x * 0.0031f, y * 0.0033f, z * 0.0031f) * 0.55f + worley(x * 0.0072f + 7, y * 0.0074f, z * 0.0072f) * 0.3f;
  if (fine) e += worley(x * 0.017f, y * 0.017f, z * 0.017f + 5) * 0.15f + (vn(x * 0.04f, y * 0.04f, z * 0.04f) - 0.5f) * 0.07f; else e += 0.07f;
  f d = shape - (0.62f - e) * 0.42f;
  return d > 0 ? fminf(1, d * 5.5f) : 0;
}
int main(int c, char** v) {
  int W = atoi(v[1]), H = atoi(v[2]); f* out = malloc(sizeof(f) * W * H * 2);
  const f sx = -0.66f, sy = 0.56f, sz = 0.50f, sl = sqrtf(sx * sx + sy * sy + sz * sz), S[3] = { sx / sl, sy / sl, sz / sl };
  #pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    f el = powf((j + 0.5f) / H, 1.6f) * 70 * (f)M_PI / 180, az = (i + 0.5f) / W * 2 * (f)M_PI;
    f d[3] = { cosf(el) * cosf(az), sinf(el), cosf(el) * sinf(az) };
    // (the layer curves down with the earth, so it meets the horizon)
    f sinel = fmaxf(d[1], 0.0f) + 0.045f; f t0 = B / sinel, t1 = fminf(T / sinel, 42000), mu = d[0] * S[0] + d[1] * S[1] + d[2] * S[2];
    int n = 200; f dt = (t1 - t0) / n, tr = 1, L = 0; f jit = hash3(i, j, 77);
    f ph = 0.55f * (1 - 0.36f) / powf(1 + 0.36f - 1.2f * mu, 1.5f) + 0.62f;
    for (int s = 0; s < n && tr > 0.01f; s++) {
      f t = t0 + (s + jit) * dt, y = t * sinel, x = d[0] * t, z = d[2] * t;
      f D = density(x, y, z, 1); if (D <= 0) continue;
      f od = 0; for (int q = 0; q < 6; q++) { f l = 55 * powf(1.75f, q), w = l * 0.6f; od += density(x + S[0] * l, y + S[1] * l, z + S[2] * l, q < 2) * w; }
      f k = 0.0105f, lit = (expf(-od * k) * 0.75f + expf(-od * k * 0.25f) * 0.25f) * (1 - expf(-D * 3.2f) * 0.35f);
      f a = 1 - expf(-D * k * fminf(dt, 90));
      L += tr * a * lit * ph; tr *= 1 - a;
    }
    // haze takes the far ones
    f far = expf(-t0 / 26000);
    out[(j * W + i) * 2] = (1 - tr) * far * fminf(1, (j + 0.5f) / H * 14); out[(j * W + i) * 2 + 1] = L / fmaxf(1e-3f, 1 - tr);
  }
  FILE* o = fopen(v[3], "wb"); fwrite(out, sizeof(f), W * H * 2, o); fclose(o); return 0;
}
