"""Which ways of holding the arms folk.py tries its clothes in:  python3 folk_arms.py FILE   (FILE: from `check_folk.ts ROOM --arms=FILE`, one room after the other)
Of all the ways people in the rooms hold their arms just now, some that stand for the rest, into folk_arms.json: for standing and for sitting, each a left arm's
collarbone, upper arm and forearm, turned beside the chest (rows of three)."""
import json, sys, numpy as np
R = dict(up=[], sit=[]); [R[a[0].split()[0]].append(a[1:]) for a in map(json.loads, open(sys.argv[1]))]; out = {}
for k, v in R.items():
    X = np.array(v).reshape(-1, 3, 3, 3); off = lambda i: np.degrees(np.arccos(np.clip((np.einsum("nij,ij->n", X[:, 1], X[i, 1]) - 1) / 2, -1, 1))) + .35 * np.degrees(np.arccos(np.clip((np.einsum("nij,ij->n", X[:, 2], X[i, 2]) - 1) / 2, -1, 1))); D = np.array([off(i) for i in np.random.RandomState(1).choice(len(X), min(len(X), 700), False)]); ids = np.random.RandomState(1).choice(len(X), min(len(X), 700), False); far = np.full(len(X), 90.); pick = []
    while len(pick) < 18: gain = np.maximum(0, far[None] - D).sum(1); i = int(np.argmax(gain)); pick.append(int(ids[i])); far = np.minimum(far, D[i])  # (always the one that is nearest to most of what isn't near one yet)
    out[k] = X[pick].reshape(len(pick), 27).round(3).tolist(); print(k, len(X), "arms;", len(pick), "stand for them, on average", far.mean().round(1), "degrees off, nine in ten within", np.percentile(far, 90).round(1))
json.dump(out, open(__file__.rsplit("/", 1)[0] + "/folk_arms.json", "w"), separators=(",", ":"))
