"""Fewer triangles for a car (cars.py), as many as one allows: always the edge goes whose going one would see least, over the
whole car at once. What counts is how far the shape moves and how the light on it changes (after Garland and Heckbert, with
places, normals and light told together); points only ever slide onto a neighbour, so every normal stays the exact one."""
import numpy as np, numba as nb, heapq
from cars_kit import A, M, join
D = 8 # place, normal, light, how deep in a gap
@nb.njit(cache=True)
def _add(Q, v, e1, e2, p, w):
    k = 0; d1 = 0.; d2 = 0.; pp = 0.
    for i in range(D): d1 += p[i] * e1[i]; d2 += p[i] * e2[i]; pp += p[i] * p[i]
    for i in range(D):
        for j in range(i, D): Q[v, k] += w * ((1. if i == j else 0.) - e1[i] * e1[j] - e2[i] * e2[j]); k += 1
    for i in range(D): Q[v, k] += w * (d1 * e1[i] + d2 * e2[i] - p[i]); k += 1
    Q[v, k] += w * (pp - d1 * d1 - d2 * d2)
@nb.njit(cache=True)
def _value(Q, v, x):
    k = 0; s = 0.
    for i in range(D):
        for j in range(i, D): s += Q[v, k] * x[i] * x[j] * (1. if i == j else 2.); k += 1
    for i in range(D): s += 2. * Q[v, k] * x[i]; k += 1
    return s + Q[v, k]
@nb.njit(cache=True)
def _maps(a, b, T, cls, live, nxt, head, to, used, W, kind):
    """which point of place a slides onto which of place b; how many of them, how many faces both have"""
    n = 0; shared = 0; k = head[a]
    while k >= 0:
        f = k // 3
        if live[f]:
            va = T[f, k % 3]
            for j in range(3):
                if cls[T[f, j]] == b:
                    shared += 1
                    if to[va] < 0 and n < len(used): to[va] = T[f, j]; used[n] = va; n += 1
        k = nxt[k]
    if shared: # (a point of a sharp corner that has no edge that way takes the one that looks most as it does)
        k = head[a]
        while k >= 0:
            f = k // 3; va = T[f, k % 3]
            if live[f] and to[va] < 0 and n < len(used):
                best = 9e9; q = head[b]
                while q >= 0:
                    if live[q // 3]:
                        vb = T[q // 3, q % 3]
                        if kind[vb] == kind[va]:
                            e = 0.
                            for i in range(3, D): e += (W[va, i] - W[vb, i]) ** 2
                            if e < best: best = e; to[va] = vb
                    q = nxt[q]
                if to[va] >= 0: used[n] = va; n += 1
            k = nxt[k]
    return n, shared
@nb.njit(cache=True)
def _price(a, b, stamp, P, W, T, C, cls, Q, Ar, wt, live, nxt, head, rim, to, mark, used, kind):
    n, shared = _maps(a, b, T, cls, live, nxt, head, to, used, W, kind); ok = shared > 0 and shared == (1 if rim[a] else 2); s = 0.; ar = 1e-12; common = 0
    if ok:
        k = head[b]
        while k >= 0:
            f = k // 3
            if live[f]:
                for j in range(3): mark[cls[T[f, j]]] = stamp
            k = nxt[k]
        k = head[a]
        while k >= 0:
            f = k // 3
            if live[f]:
                for j in range(3):
                    q = cls[T[f, j]]
                    if q != a and q != b and mark[q] == stamp: mark[q] = -stamp; common += 1
            k = nxt[k]
        ok = common == shared
    if ok:
        k = head[a]; o = np.zeros(3); g = np.zeros(3); A0 = C[a]; B0 = C[b]
        while k >= 0 and ok:
            f = k // 3
            if live[f]:
                j = k % 3; va = T[f, j]; x, y = T[f, (j + 1) % 3], T[f, (j + 2) % 3]
                if cls[x] != b and cls[y] != b:
                    if to[va] < 0: ok = False; break
                    e = 0.; e1 = 0.; e2 = 0.; dot = 0.; lo = 0.; lg = 0.
                    for i in range(3): i1 = (i + 1) % 3; i2 = (i + 2) % 3; o_ = (P[x, i1] - A0[i1]) * (P[y, i2] - A0[i2]) - (P[x, i2] - A0[i2]) * (P[y, i1] - A0[i1]); g_ = (P[x, i1] - B0[i1]) * (P[y, i2] - B0[i2]) - (P[x, i2] - B0[i2]) * (P[y, i1] - B0[i1]); dot += o_ * g_; lo += o_ * o_; lg += g_ * g_; e += (P[x, i] - B0[i]) ** 2; e1 += (P[y, i] - B0[i]) ** 2; e2 += (P[y, i] - P[x, i]) ** 2
                    lg = np.sqrt(lg); lo = np.sqrt(lo)
                    if lg < .008 * max(e, e1, e2) or dot < .55 * lo * lg: ok = False
            k = nxt[k]
    if ok:
        w = 0.
        for i in range(n): v = used[i]; t = to[v]; s += _value(Q, v, W[t]) + _value(Q, t, W[t]); ar += Ar[v] + Ar[t]; w = max(w, wt[v])
        l = 0.
        for i in range(3): l += (C[a, i] - C[b, i]) ** 2
        s = (max(s, 0.) / ar + l * 2e-7) * w
    for i in range(n): to[used[i]] = -1
    return s if ok else -1.
@nb.njit(cache=True)
def _run(P, W, cls, T, mult, wt, lim, cost_max, count, pairs, kind):
    n, m, nc = len(W), len(T), cls.max() + 1; S = D * (D + 1) // 2 + D + 1; Q = np.zeros((n, S)); Ar = np.zeros(n); live = np.ones(m, nb.boolean); nxt = np.full(3 * m, -1); head = np.full(nc, -1); tail = np.full(nc, -1); C = np.zeros((nc, 3)); budget = 0.; rim = np.zeros(nc, nb.boolean); used = np.zeros(256, np.int64)
    for i in range(n): C[cls[i]] = P[i]
    for f in range(m):
        a, b, c = T[f]
        if cls[a] == cls[b] or cls[b] == cls[c] or cls[a] == cls[c]: live[f] = False; continue
        budget += mult[f]; e1 = W[b] - W[a]; e1 = e1 / max(np.sqrt((e1 * e1).sum()), 1e-12); e2 = W[c] - W[a]; e2 = e2 - e1 * (e2 * e1).sum(); e2 = e2 / max(np.sqrt((e2 * e2).sum()), 1e-12); N = np.cross(P[b] - P[a], P[c] - P[a]); l = np.sqrt((N * N).sum()); ar = l / 2 + 1e-9; N = N / max(l, 1e-12)
        for j in range(3):
            v = T[f, j]; _add(Q, v, e1, e2, W[a], ar); Ar[v] += ar; k = 3 * f + j; q = cls[v]
            if head[q] < 0: head[q] = k
            else: nxt[tail[q]] = k
            tail[q] = k; u = T[f, (j + 1) % 3]
            if count[f, j] != 2: rim[q] = True; rim[cls[u]] = True
            if count[f, j] == 1: # an open edge is worth a wall that stands on it
                d = P[u] - P[v]; l = np.sqrt((d * d).sum()); o = np.cross(d / max(l, 1e-12), N); g = (o * P[v]).sum(); w = l * l * .5
                for v_ in (v, u):
                    k = 0
                    for i in range(D):
                        for h in range(i, D):
                            if h < 3: Q[v_, k] += w * o[i] * o[h]
                            k += 1
                    for i in range(3): Q[v_, k + i] -= w * g * o[i]
                    Q[v_, k + D] += w * g * g
    to = np.full(n, -1); mark = np.zeros(nc, np.int64); stamp = 0; H = [(0., 0, 0)]; H.pop()
    for i in range(len(pairs)):
        for r in range(2):
            u, v = pairs[i, r], pairs[i, 1 - r]; stamp += 1; c = _price(u, v, stamp, P, W, T, C, cls, Q, Ar, wt, live, nxt, head, rim, to, mark, used, kind)
            if c >= 0: H.append((c, u, v))
    heapq.heapify(H); worst = 0.; dead = np.zeros(nc, nb.boolean)
    while len(H) and budget > lim:
        c, a, b = heapq.heappop(H)
        if dead[a] or dead[b]: continue
        stamp += 1; c2 = _price(a, b, stamp, P, W, T, C, cls, Q, Ar, wt, live, nxt, head, rim, to, mark, used, kind)
        if c2 < 0: continue
        if c2 > c * 1.02 + 1e-14: heapq.heappush(H, (c2, a, b)); continue
        if c2 > cost_max: break
        worst = max(worst, c2); k_, _ = _maps(a, b, T, cls, live, nxt, head, to, used, W, kind); k = head[a]
        while k >= 0:
            f = k // 3
            if live[f]:
                if cls[T[f, 0]] == b or cls[T[f, 1]] == b or cls[T[f, 2]] == b: live[f] = False; budget -= mult[f]
                else: T[f, k % 3] = to[T[f, k % 3]]
            k = nxt[k]
        for i in range(k_): v = used[i]; t = to[v]; Q[t] += Q[v]; Ar[t] += Ar[v]; wt[t] = max(wt[t], wt[v]); to[v] = -1
        nxt[tail[b]] = head[a]; tail[b] = tail[a]; dead[a] = True; seen = [b]; k = head[b]
        while k >= 0:
            f = k // 3
            if live[f]:
                for j in range(3):
                    q = cls[T[f, j]]
                    if q not in seen: seen.append(q)
            k = nxt[k]
        for q in seen[1:]:
            for r in range(2):
                u, v = (q, b) if r else (b, q); stamp += 1; c = _price(u, v, stamp, P, W, T, C, cls, Q, Ar, wt, live, nxt, head, rim, to, mark, used, kind)
                if c >= 0: heapq.heappush(H, (c, u, v))
    return live, budget, worst
def less(parts, times, target, weight, edged=(), worst=1.):
    """{(piece, half): [(kind, sheet, light)]} with at most about `target` triangles in all (`times`: how often a piece is there; `weight`: how much a kind counts; `edged`: kinds whose rolled edges, told by their marks, count more: a gap has to run straight)"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    P, W, T, K, G, F, wt, mult, UV, O = [], [], [], [], [], [], [], [], [], []; n = 0; keys = list(parts)
    for g, key in enumerate(keys):
        by = {}
        for k, m, a in parts[key]: by.setdefault((k, getattr(m, "keep", 1.)), []).append((m, a))
        for (k, keep), l in by.items():
            m = join([x[0] for x in l]); a = np.concatenate([x[1] for x in l if len(x[0].T)]); q, i, inv = np.unique(np.c_[np.round(m.V, 5), np.round(m.N, 3), np.round(m.uv, 3)], axis=0, return_index=True, return_inverse=True); s = np.zeros(len(i)); c = np.zeros(len(i)); np.add.at(s, inv.ravel(), a); np.add.at(c, inv.ravel(), 1); V, N, uv, a, t = m.V[i], m.N[i], m.uv[i], s / c, inv.ravel()[m.T]
            _, part = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), (len(V), len(V))), False); lo = np.full((part.max() + 1, 3), 9.); hi = -lo; np.minimum.at(lo, part, V); np.maximum.at(hi, part, V); d = np.linalg.norm(hi - lo, axis=1) + 1e-9; ar = np.zeros(len(d)); np.add.at(ar, part[t[:, 0]], np.linalg.norm(np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]), axis=1) / 2); lam = .25 * np.clip(np.minimum(d / 4, ar / d), .0012, .08)[part] # (how much a turn of the light weighs: the narrower a thing, the less)
            P.append(V); W.append(np.c_[V, N * lam[:, None], a * .012, uv[:, 0] * .006]); T.append(t + n); K.append(np.full(len(t), k)); G.append(np.full(len(t), g)); e = np.zeros(len(V), bool); e[t[(uv[t][:, :, 0] > .01).any(1)].ravel()] = True; wt.append(float(weight(k, key[0])) * keep * np.where(e & (k in edged), 6., 1.)); mult.append(np.full(len(t), float(times(*key)))); UV.append(uv); O.append(a); n += len(V)
    P, W, T, K, G, wt, mult, UV, O = map(np.concatenate, (P, W, T, K, G, wt, mult, UV, O)); gv = np.zeros(n, int); gv[T.ravel()] = np.repeat(G, 3); kd = np.zeros(n, np.int64); kd[T.ravel()] = np.repeat(np.unique(K, return_inverse=True)[1], 3); _, cls = np.unique(np.c_[np.round(P, 5), gv], axis=0, return_inverse=True); T = T.astype(np.int64).copy(); cls = cls.ravel().astype(np.int64); X = np.sort(np.stack([cls[T], cls[np.roll(T, -1, 1)]], -1).reshape(-1, 2), 1); pairs, i, c = np.unique(X, axis=0, return_inverse=True, return_counts=True); live, got, w = _run(P, W, cls, T, mult, wt, float(target), worst, c[i.ravel()].reshape(-1, 3), pairs[pairs[:, 0] != pairs[:, 1]], kd); out = {}
    for g, key in enumerate(keys):
        for k in dict.fromkeys(K[G == g].tolist()):
            s = live & (G == g) & (K == k)
            if s.any(): u, i = np.unique(T[s], return_inverse=True); lam = np.linalg.norm(W[u, 3:6], axis=1, keepdims=True); out.setdefault(key, []).append((k, M(P[u], W[u, 3:6] / np.maximum(lam, 1e-12), i.reshape(-1, 3), UV[u]), O[u]))
    print("   less:", int(got), "of", int((mult).sum()), "off by up to", round(float(np.sqrt(w)) * 1000, 2), "mm"); return out
