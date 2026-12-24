"""One more person for the cast, mixed from people it already has (all share one net of points, so a mixture is a body and a
face of its own): python3 tools/real/cast_mix.py rosa 1.52 marcus=.45 brooks=.35 walter=.2      writes public/real/cast/rosa.bin"""
import sys, gzip, json, os, numpy as np
AT = os.path.join(os.path.dirname(__file__), "../../public/real/cast/"); STEP = .00012
def read(who):
    z = gzip.open(f"{AT}{who}.bin").read(); n = int.from_bytes(z[:4], "little"); I = json.loads(z[4:4 + n]); A = {k: np.frombuffer(z, dict(uint8=np.uint8, uint16=np.uint16)[t], c, 4 + n + o) for k, (o, c, t) in I["arrays"].items()}
    d = A["d"].astype(int); w = d == 255; v = d - 128; v[w] = A["e"].astype(int) - 32768; return I, np.cumsum(v.reshape(3, -1), 1) * I["step"]
def mix(L, W):
    if isinstance(L[0], dict): return {k: mix([x[k] for x in L], W) for k in L[0]}
    if isinstance(L[0], list): return [mix([x[i] for x in L], W) for i in range(len(L[0]))]
    return round(float(sum(x * w for x, w in zip(L, W))), 5)
who, tall = sys.argv[1], float(sys.argv[2]); part = [a.split("=") for a in sys.argv[3:]]; W = np.array([float(w) for _, w in part]); W /= W.sum(); P = [read(p) for p, _ in part]
# everybody brought to one size first, then to hers
k = [tall / I["tall"] for I, _ in P]; D = sum(d * a * w for (_, d), a, w in zip(P, k, W)); marks = [{q: v for q, v in I.items() if q not in ("man", "tall", "step", "arrays")} for I, _ in P]
def size(m, a): return {q: size(v, a) for q, v in m.items()} if isinstance(m, dict) else [size(v, a) for v in m] if isinstance(m, list) else m * a
M = mix([size(m, a) for m, a in zip(marks, k)], W); q = np.round(D / STEP).astype(int); q = np.diff(q, axis=1, prepend=0) + 128; wide = (q < 0) | (q > 254); big = q[wide] - 128; low = q.copy(); low[wide] = 255
raw, head = [], {}
for n, a, t in (("d", low, "uint8"), ("e", big + 32768, "uint16")): b = a.astype(t).tobytes(); head[n] = [sum(map(len, raw)), int(a.size), t]; raw.append(b + b"\0" * (-len(b) % 4))
h = json.dumps(dict(man=False, tall=tall, step=STEP, **M, arrays=head), separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); z = gzip.compress(len(h).to_bytes(4, "little") + h + b"".join(raw), 9); open(f"{AT}{who}.bin", "wb").write(z); print(who, len(z))
