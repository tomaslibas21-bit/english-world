"""Paints the skin that swim_pack.py laid out, with the brush of hero_skin.py: the same tones at the same places, so that it goes on
without a seam from what shows on land. python3 swim_skin.py man|woman DIR OUT_DIR [size]   (writes OUT_DIR/swim-<who>-skin.webp and -h.webp)"""
import sys
HERE = __file__.rsplit("/", 1)[0]; sys.path.insert(0, HERE); WHO, DIR, OUT = sys.argv[1:4]; SIZE = sys.argv[4] if len(sys.argv) > 4 else "1024"; src = open(HERE + "/hero_skin.py").read(); sys.argv = [HERE + "/hero_skin.py", WHO, DIR, OUT, SIZE]
def swap(a, b): global src; assert a in src, a; src = src.replace(a, b)
swap('f"{DIR}/{WHO}-uv.npz"', 'f"{DIR}/{WHO}-swim-uv.npz"'); swap("if not MAN:  # her bare feet", "if True:  # bare feet"); swap("np.array([.80, .42, .36], np.float32) * nl[..., None] * .85", "np.array([.800, .600, .520] if MAN else [.80, .42, .36], np.float32) * nl[..., None] * .85")
swap("LAB = [1 if", "LAB = [0 if True else 1 if"); swap("(1 - np.clip(AO, 0, 1)) * (1 - .75 * hand)", "(1 - np.clip(AO, 0, 1)) * (.12 + .88 * legs * ss(.14, .08, Y))")  # (arms go up in the water: no shade painted under them)
# (his chest: a little darker round the nipples; the sun has been on shoulders, back and arms more than on the belly)
swap("# ---- brows and the scalp", '''if MAN:
    np_ = np.linalg.norm(target("breast/nipple-size-incr"), axis=1)[:13380]; arms_ = 0
    for k in (1, -1): m_ = np.where((np_ > np_.max() * .5) & (V[:13380, 0] * k > 0))[0]; near_t = V[m_].mean(0); r_ = np.sqrt(((pos - near_t) ** 2).sum(-1)); mul(ss(.0150, .0115, r_ * (1 + .12 * (md_ - .5))) * .80, [.83, .70, .65]); mul(ss(.0052, .0030, r_) * .5, [.90, .78, .74]); H += ss(.0048, .0026, r_) * .05 + .03 * ss(.0150, .0115, r_) * (noise3(pos, 700, 77) - .5) * 2; print("nipple", near_t.round(3))
    hair_ = ss(.62, .80, noise3(pos * [1, .35, 1], 900, 78)) * np.exp(-(X / .045) ** 2) * ss(J["upperarm_l"][1] - .20, J["upperarm_l"][1] - .10, Y) * ss(J["neck_01"][1] - .05, J["neck_01"][1] - .10, Y) * (Zz > J["neck_01"][2]) * (1 - arms); mul(hair_ * .16, [.62, .55, .52])
    shin = legs * ss(.60, .82, noise3(pos * [1, .22, 1], 760, 79)) * ss(.10, .18, Y) * ss(.80, .55, Y); mul(shin * .22, [.62, .54, .50])
# ---- brows and the scalp''')
swap('f"{OUT}/hero-{WHO}-skin.webp"', 'f"{OUT}/swim-{WHO}-skin.webp"'); swap('f"{OUT}/hero-{WHO}-skin-h.webp"', 'f"{OUT}/swim-{WHO}-skin-h.webp"'); swap("(1024, 1024)", "(512, 512)"); swap("im.resize((1000, 1000)).save(f\"{DIR}/{WHO}-skin.jpg\"", "im.resize((1000, 1000)).save(f\"{DIR}/{WHO}-swim-skin.jpg\"")
exec(compile(src, "hero_skin.py", "exec"), dict(__file__=HERE + "/hero_skin.py", __name__="__main__"))
