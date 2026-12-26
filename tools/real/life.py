"""The town's animals: python3 life.py OUT_DIR [name,name]   writes life.bin (computers) and life-s.bin (phones). A minute or two each.
Without names all are made; made ones are kept beside (CACHE=dir, default /tmp/life) so that one can be done again alone."""
import gzip, json, os, pickle, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
KINDS = {}
def kinds():
    import life_dog as d
    KINDS["dog"] = dict(make=lambda n: d.dog(n, .92), coat=d.dog_coat, bones=d.ALL, up=d.UP, lod=[7600, 2200, 420])
    for m in ("life_cat", "life_birds", "life_crawl"):
        try: KINDS.update(__import__(m).KINDS)
        except ModuleNotFoundError as e:
            if e.name != m: raise
def make(name):
    K = KINDS[name]; out = dict(bones=K["bones"], parents=[K["bones"].index(K["up"][b]) if K["up"][b] else -1 for b in K["bones"]], lod=[])
    for n in K["lod"]: t = time.time(); J, S = K["make"](n); C = K["coat"](S); out["joints"] = [[round(float(c), 4) for c in J[b]] for b in K["bones"]]; out["lod"].append((S, C)); print(name, n, "→", len(S.I), "triangles", len(S.P), "points", f"{time.time() - t:.0f} s", flush=True)
    return out
def order(S, C):
    """Points in the order the triangles need them, so that neighbours' numbers are alike."""
    I = S.I; c = S.P[I].mean(1); I = I[np.lexsort((c[:, 1], np.floor(c[:, 2] * 25)))]; _, first, inv = np.unique(I.ravel(), return_index=True, return_inverse=True); o = I.ravel()[np.sort(first)]; to = np.empty(len(S.P), int); to[o] = np.arange(len(o)); return to[I], o
def write(path, made, lods):
    A, head, info = [], {}, dict(kinds={}, arrays={})
    def put(name, a, t): a = np.asarray(a).astype(t); raw = a.tobytes(); info["arrays"][name] = [sum(len(b) for b in A), int(a.size), t]; A.append(raw + b"\0" * (-len(raw) % 4))
    for nm, K in made.items():
        q = dict(bones=K["bones"], parents=K["parents"], joints=K["joints"], lod=[]); info["kinds"][nm] = q
        for li in lods:
            S, C = K["lod"][li]; I, o = order(S, C); P = S.P[o]; lo = P.min(0); st = float((P.max(0) - lo).max()) / 16383; Q = np.round((P - lo) / st).astype(int); u = lambda a: np.diff(a, axis=0, prepend=0).T.ravel(); k = f"{nm}{len(q['lod'])}"; N = np.round(S.N[o] * 127).astype(int); D = np.round(S.D[o] * 127).astype(int); w = np.round(S.W[o][:, 1:] * 255).astype(int)
            put(k + "_p", u(Q) + 32768, "uint16"); put(k + "_n", u(N) & 255, "uint8"); put(k + "_d", u(D) & 255, "uint8"); put(k + "_c", u(np.round(np.clip(C[o], 0, 1.2) / 1.2 * 255).astype(int)) & 255, "uint8"); put(k + "_b", S.B[o].T, "uint8"); put(k + "_w", w.T, "uint8"); put(k + "_k", S.K[o], "uint8"); put(k + "_o", u(np.round(S.O[o] * 255).astype(int)[:, None]) & 255, "uint8"); put(k + "_l", np.round(np.clip(S.L[o] / 3, 0, 1) * 255), "uint8"); put(k + "_u", np.round(np.clip(S.U[o], 0, 1) * 255).T, "uint8")
            f = I.ravel(); d = np.empty(len(f), int); hw = -1
            for i, x in enumerate(f): d[i] = hw + 1 - x; hw = max(hw, x)
            put(k + "_i", d, "uint16"); q["lod"].append(dict(n=len(P), t=len(I), lo=[round(float(c), 5) for c in lo], st=st))
    j = json.dumps(info, separators=(",", ":")).encode(); j += b" " * (-(4 + len(j)) % 4); raw = len(j).to_bytes(4, "little") + j + b"".join(A); z = gzip.compress(raw, 9); open(path, "wb").write(z); print(os.path.basename(path), len(z) // 1024, "kB, open", len(raw) // 1024, "kB")
if __name__ == "__main__":
    out, only = sys.argv[1], sys.argv[2].split(",") if len(sys.argv) > 2 else None; kinds(); C = os.environ.get("CACHE", "/tmp/life"); os.makedirs(C, exist_ok=True); made = {}
    for nm in KINDS:
        p = f"{C}/{nm}.pkl"
        if only is None or nm in only or not os.path.exists(p): pickle.dump(make(nm), open(p, "wb"))
        made[nm] = pickle.load(open(p, "rb"))
    write(out + "/life.bin", made, [0, 1, 2]); write(out + "/life-s.bin", made, [1, 2, 2][:2])
