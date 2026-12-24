"""Packs what the learner needs for the water (hero-swim.ts): the skin below the neck, as far as their clothes hide it on land and a
little more, bare feet, and what they swim in. With the tools of hero_pack.py, whose bones, places and numbers it shares.
python3 swim_pack.py man|woman DIR OUT_DIR [layout]   (DIR: <who>-body.npz, <who>-*-cloth.npz of swim_wear.py; writes OUT_DIR/swim-<who>.bin)"""
import sys, types, numpy as np
HERE = __file__.rsplit("/", 1)[0]; sys.path.insert(0, HERE); WHO, DIR, OUT = sys.argv[1:4]; MODE = sys.argv[4] if len(sys.argv) > 4 else ""
face = types.ModuleType("hero_face"); face.lines = lambda V: (np.zeros(13380), np.zeros(13380), np.zeros(13380)); face.rim = lambda V: {}; sys.modules["hero_face"] = face; sys.argv = [f"{HERE}/hero_pack.py", WHO, DIR, "-", OUT] + ([MODE] if MODE else [])
src = open(HERE + "/hero_pack.py").read()
def swap(a, b, n=1): global src; assert src.count(a) >= 1, a; src = src.replace(a, b)
# ---- which skin: all of it from the neck to the wrists and the toes, but for what the swimwear covers for certain
i, j = src.index("if MAN: use ="), src.index("fi = [i for i"); src = src[:j] + '''
LAND = use.copy()
if MAN: use = (y < NK[1] + .050) & (hd < .93) & (hand < .985)
else:  # (much of hers shows on land already: only what is missing there, and four rows more)
    more = ~use
    for _ in range(4):
        was = more.copy()
        for q, g in zip(BASE_F, BASE_G):
            if g == "body" and was[q].any(): more[q] = True
    use = (y < NK[1] + .050) & more & (hand < .5) & (y > TH - .15)
WEAR = ("trunks",) if MAN else ("suit", "surfs"); COVER = np.zeros(len(V), bool)
for k in WEAR:
    c = np.load(f"{DIR}/{WHO}-{k}-cloth.npz"); q = c["v"] + LIFT; ff = c["f1"]; e = np.sort(np.concatenate([np.stack([ff[:, a], ff[:, (a + 1) % 4]], 1) for a in range(4)]), 1); e = e[e[:, 0] != e[:, 1]]; e, n_ = np.unique(e, axis=0, return_counts=True); rim = q[np.unique(e[n_ == 1])]; d, at = cKDTree(q).query(V); d2, _ = cKDTree(rim).query(V)
    low = q[:, 1].min() + (.165 if k != "suit" else -9); COVER |= (d < .035) & (d2 > .024) & (y > low) & (arm < .4)
use_all = use.copy(); use &= ~COVER
''' + src[j:]
swap('F = np.array([BASE_F[i] for i in fi])', 'fi = [i for i, g in enumerate(BASE_G) if g == "body" and use_all[BASE_F[i]].all() and use[BASE_F[i]].any()]; F = np.array([BASE_F[i] for i in fi])')
swap("(.50, .80) if not MAN else (.56, .92)", "(0., 0.)"); swap("big = len(ks) > 1200 and a[0] > .6;", "big = False;"); swap("free = [[HX + .004, .004, .994 - HX, .992]] + ([[.004, HY + .004, HX - .004, .992 - HY]])", "free = [[.004, .004, .992, .992]]"); swap('f"{DIR}/{WHO}-uv.npz"', 'f"{DIR}/{WHO}-swim-uv.npz"')
swap('PARTS = ("trousers", "belt", "shirt", "collar", "placket", "cuffs") if MAN else ("top", "shorts", "belt", "shirt", "collar")', "PARTS = WEAR"); swap('if k in ("trousers", "shorts"): code', 'if k in ("trunks", "surfs"): code'); swap('if k in ("shirt", "trousers", "shorts", "top"): return f, ft', 'return f, ft'); swap('14 if k == "trousers" else 7', '12'); swap('3e-4 if k == "trousers" else 6e-5', '2.4e-4 if k != "suit" else 6e-5')
swap('if k.startswith("m_"):', "if False:")
# (and how much light reaches the skin that shows on land, without a collar and sleeves over it: in the order hero_pack.py has it)
swap('put("skin_ao", light(V[used], fb, arms_of(WB[used])), "uint8")', '''put("skin_ao", light(V[used], fb, arms_of(WB[used])), "uint8"); f_ = np.array([BASE_F[i] for i, g in enumerate(BASE_G) if g == "body" and LAND[BASE_F[i]].all()]); o_, u_, m_ = tidy(f_, len(V)); put("land_ao", light(V[u_], m_[f_[o_]], arms_of(WB[u_])), "uint8")''')
# ---- no mouth, no movement, no face
a, b = src.index("# ---- mouth: teeth and tongue"), src.index('out = b""; ar = {}'); src = src[:a] + 'info = dict(bones=BONES, parents=PAR, joints=[J[b].tolist() for b in BONES], morphs={}, lift=float(LIFT[1]), cloth=cl, man=MAN)\n' + src[b:]
swap('f"{OUT}/hero-{WHO}.bin"', 'f"{OUT}/swim-{WHO}.bin"')
for nm in ("skin_nos", "skin_lip", "skin_lid"): swap(f'put("{nm}"', f'(lambda *a: None)("{nm}"')
exec(compile(src, "hero_pack.py", "exec"), dict(__file__=f"{HERE}/hero_pack.py", __name__="__main__"))
