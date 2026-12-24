// Rain on a height field: drops run down, take soft ground with them and leave it where they slow down, so slopes get
// gullies and fans while hard rock stays. Used by desert.py (built and called by it).
// gcc -O3 -march=native -ffast-math -shared -fPIC desert_rain.c -o desert_rain.so -lm
#include <math.h>
#include <stdint.h>
typedef float f;
static uint32_t S = 1; static inline f rnd(void) { S ^= S << 13; S ^= S >> 17; S ^= S << 5; return (S & 0xffffff) / 16777216.0f; }
void rain(f* h, const f* soft, int W, int H, int wrap, int drops, uint32_t seed, f carry, f take, f leave, f dry, int life, f cell) {
  S = seed; const f inertia = 0.06f, g = 6.0f;
  for (int n = 0; n < drops; n++) {
    f x = 1 + rnd() * (W - 3), y = 1 + rnd() * (H - 3), dx = 0, dy = 0, v = 1, w = 1, m = 0;
    for (int l = 0; l < life; l++) {
      int i = (int)x, j = (int)y, k = j * W + i; f u = x - i, q = y - j, a = h[k], b = h[k + 1], c = h[k + W], d = h[k + W + 1], gx = ((b - a) * (1 - q) + (d - c) * q) / cell, gy = ((c - a) * (1 - u) + (d - b) * u) / cell, z = a * (1 - u) * (1 - q) + b * u * (1 - q) + c * (1 - u) * q + d * u * q;
      dx = dx * inertia - gx * (1 - inertia); dy = dy * inertia - gy * (1 - inertia); f L = sqrtf(dx * dx + dy * dy); if (L < 1e-5f) { f t = rnd() * 6.2832f; dx = cosf(t); dy = sinf(t); } else { dx /= L; dy /= L; }
      x += dx; y += dy; if (x < 1 || y < 1 || x >= W - 2 || y >= H - 2) break; int i2 = (int)x, j2 = (int)y, k2 = j2 * W + i2; f u2 = x - i2, q2 = y - j2, z2 = h[k2] * (1 - u2) * (1 - q2) + h[k2 + 1] * u2 * (1 - q2) + h[k2 + W] * (1 - u2) * q2 + h[k2 + W + 1] * u2 * q2, dz = z2 - z;
      f cap = fminf(0.75f, fmaxf(-dz / cell, 0.01f)) * v * w * carry * cell;
      if (m > cap || dz > 0) { f p = dz > 0 ? fminf(dz, m) : (m - cap) * leave; m -= p; h[k] += p * (1 - u) * (1 - q); h[k + 1] += p * u * (1 - q); h[k + W] += p * (1 - u) * q; h[k + W + 1] += p * u * q; }
      else { f so = soft[k], p = fminf((cap - m) * take * so, fmaxf(0, -dz)); if (p > 0) { m += p; f t = 0; f wt[9]; int id[9], c0 = 0; for (int b2 = -1; b2 <= 1; b2++) for (int a2 = -1; a2 <= 1; a2++) { f e = 1.45f - sqrtf((a2 - u + 0.5f - 0.5f) * (a2 - u) + (b2 - q) * (b2 - q)); if (e < 0) e = 0; wt[c0] = e; id[c0++] = k + b2 * W + a2; t += e; } for (int e = 0; e < 9; e++) h[id[e]] -= p * wt[e] / t; } }
      v = sqrtf(fmaxf(0.02f, v * v - dz / cell * g * 0.12f)); if (v > 4) v = 4; w *= 1 - dry; if (w < 0.02f) break;
    }
  }
  (void)wrap;
}
