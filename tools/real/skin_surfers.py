"""Skin of the surf lesson's people, after surfers.py: python3 skin_surfers.py work-dir out-dir (runs skin_hero.py for each)"""
import subprocess, sys, os, numpy as np; from PIL import Image
W, OUT = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__))
# (skin_hero.py knows the inside of the mouth by its place in the picture; on a half body the nails are there: they get a colour of their own)
src = open(f"{here}/skin_hero.py").read(); a, b = src.index("LAB = ["), src.index("\n", src.index("LAB = [")); LAB = src[a:b]
src = src[:a] + LAB.replace("LAB = [1 if", "LAB = [0 if WB[q, 5].mean() < .5 else 1 if").replace("for t in FT]", "for q, t in zip(F, FT)]") + """
PR = {}
def _r(a):
    while PR.setdefault(a, a) != a: PR[a] = PR[PR[a]]; a = PR[a]
    return a
for t in FT:
    for x in t[1:]: PR[_r(x)] = _r(t[0])
_c = {}
for t in FT: _c[_r(t[0])] = _c.get(_r(t[0]), 0) + 1
LAB = [3 if not l and WB[q, 5].mean() < .5 and _c[_r(t[0])] < 60 else l for l, q, t in zip(LAB, F, FT)]""" + src[b:]
src = src.replace("C[M == 1] = [.30, .11, .10];", "C[M == 1] = [.30, .11, .10]; C[M == 3] = C[M == 3] * [1.06, .98, 1.02];").replace("sys.path.insert(0, __file__.rsplit(\"/\", 1)[0])", f"sys.path.insert(0, {here!r})"); src = src.replace("- .003 * ss(.042, .056, np.abs(X))", "- (.003 if MAN else .0075) * ss(.034 if not MAN else .042, .056, np.abs(X))").replace("[.074, .072, .060, .040, .010, -.020", "[.062, .0595, .050, .034, .008, -.020").replace("inn = Y - (ey + low) + (md_ - .5) * .010", "inn = Y - (ey + low) + (md_ - .5) * (.010 if MAN else .022) - (0 if MAN else .006)").replace("ss(-.004, .012, inn)", "ss(-.004, .012 if MAN else .022, inn)").replace("lid * (.45 if MAN else .8)", "lid * .4").replace("(np.abs(X) < .056) * face * ss(.3, .6, md_ + .25); mul(br * (.55 if MAN else .6)", "(np.abs(X) < .056) * face * ss(.3, .6, md_ + .25); mul(br * (.55 if MAN else .5)"); open(f"{W}/skin.py", "w").write(src)
for who in ("man", "woman", "coach"):
    d = f"{W}/sk-{who}"; os.makedirs(d, exist_ok=True); g = "man" if who == "man" else "woman"
    if not os.path.exists(f"{d}/{g}-skin.webp") or "again" in sys.argv: subprocess.run([sys.executable, f"{W}/skin.py", f"{W}/{who}.npz", d, "1536"], check=True, stdout=subprocess.DEVNULL)
    a = np.asarray(Image.open(f"{d}/{g}-skin.webp").convert("RGB")).astype(float) / 255
    if who == "coach": a = np.clip(a, 0, 1) ** np.array([1.05, 1.12, 1.16]) * np.array([.85, .815, .80])  # (her brown skin, #a8734b in the light)
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(f"{OUT}/surf-{who}.webp", quality=76, method=6)
    if who != "woman": Image.open(f"{d}/{g}-skin-h.webp").convert("L").resize((768, 768), Image.LANCZOS).save(f"{OUT}/surf-h{'-m' if who == 'man' else '-w'}.webp", quality=42, method=6)
