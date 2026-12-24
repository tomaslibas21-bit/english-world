"""What is different from body to body among the people one talks to indoors (cast.py): sex, age (0 to 1: twenty-five to
ninety), weight and muscle (0 to 1), height in metres, where the family comes from, and `d`: what is particular, in words
(WORDS says which of MakeHuman's shapes each word stands for) with how much of it.
After their portraits (public/scenes-es/ref/cast/<id>.webp). Skin, hair and clothes are in src/game/real/cast/people.ts."""
RACE = dict(mx=dict(caucasian=.42, asian=.30, african=.28), mix=dict(caucasian=.55, asian=.24, african=.21), pale=dict(caucasian=.86, asian=.10, african=.04), dark=dict(caucasian=.22, asian=.16, african=.62), cafe=dict(caucasian=.40, asian=.20, african=.40), maya=dict(caucasian=.30, asian=.48, african=.22))
M, F = "male", "female"
WORDS = {k.strip(): v.split() for k, v in (l.split(":") for l in """
oval: head/head-oval
round: head/head-round
square: head/head-square
long face: head/head-rectangular
heart: head/head-invertedtriangular
full face: head/head-fat-incr
lean face: head/head-fat-decr
narrow head: head/head-scale-horiz-decr
young: head/head-age-decr
aged: head/head-age-incr
cheekbones: cheek/l-cheek-bones-incr
cheeks: cheek/l-cheek-volume-incr
flat cheeks: cheek/l-cheek-volume-decr
wide chin: chin/chin-width-incr
narrow chin: chin/chin-width-decr
short chin: chin/chin-height-decr
long chin: chin/chin-height-incr
strong chin: chin/chin-prominent-incr
double chin: neck/neck-double-incr
narrow nose: nose/nose-scale-horiz-decr
broad nose: nose/nose-scale-horiz-incr
narrow wings: nose/nose-width3-decr
wide wings: nose/nose-width3-incr
fine tip: nose/nose-point-width-decr
round tip: nose/nose-point-width-incr
tip up: nose/nose-point-up
long nose: nose/nose-scale-vert-incr
short nose: nose/nose-scale-vert-decr
hooked: nose/nose-hump-incr
lips: mouth/mouth-upperlip-volume-incr mouth/mouth-lowerlip-volume-incr
thin lips: mouth/mouth-upperlip-volume-decr mouth/mouth-lowerlip-volume-decr
wide mouth: mouth/mouth-scale-horiz-incr
big eyes: eyes/l-eye-scale-incr
small eyes: eyes/l-eye-scale-decr
eyes up: eyes/l-eye-corner2-up
eyes down: eyes/l-eye-corner2-down
bags: eyes/l-eye-bag-incr
big ears: ears/l-ear-scale-incr
belly: stomach/stomach-pregnant-incr
hips: hip/hip-scale-horiz-incr
shoulders: torso/measure-shoulder-dist-incr
trained: torso/torso-vshape-incr
strong arms: arms/l-upperarm-fat-incr
neck: neck/neck-scale-horiz-incr
thin neck: neck/neck-scale-horiz-decr
""".strip().split("\n"))}
def shapes(said):
    """"oval .5, big eyes .4" as a dict of MakeHuman's targets."""
    d = {}
    for w in filter(None, (x.strip() for x in said.split(","))):
        k, v = w.rsplit(" ", 1)
        for t in WORDS[k]: d[t] = d.get(t, 0) + float(v)
    return d
def who(sex, old, weight, muscle, tall, race, d, **more): return dict(sex=sex, old=old, weight=weight, muscle=muscle, tall=tall, race=race, d=shapes(d), **more)
CAST = {
    "mia": who(F, .05, .40, .52, 1.65, "cafe", "oval .5, young .3, cheekbones .4, cheeks .15, narrow chin .25, short chin .25, narrow nose .45, narrow wings .3, fine tip .25, short nose .15, lips .25, wide mouth .45, big eyes .55, eyes up .4"),
    "marco_host": who(F, .14, .64, .50, 1.62, "maya", "round .5, cheekbones .35, cheeks .35, wide chin .1, broad nose .1, wide wings .15, short nose .1, lips .22, wide mouth .45, big eyes .6, eyes up .3, strong arms .2"),
    "marco": who(M, .04, .44, .58, 1.75, "mx", "oval .3, long face .2, narrow head .25, wide chin .15, strong chin .2, cheekbones .35, narrow nose .2, long nose .1, wide mouth .45, big eyes .6, big ears .15, trained .1"),
    # ---- behind a counter
    "chloe": who(F, .06, .38, .48, 1.66, "pale", "oval .5, young .3, cheekbones .35, narrow chin .3, narrow nose .45, narrow wings .4, fine tip .35, short nose .15, lips .2, wide mouth .4, big eyes .6, eyes up .3"),
    "okafor": who(M, .42, .46, .52, 1.78, "dark", "oval .3, long face .25, cheekbones .3, aged .25, broad nose .2, wide wings .2, lips .1, wide mouth .3, big eyes .3, big ears .15, lean face .15"),
    "aaron": who(M, .03, .40, .52, 1.76, "mx", "oval .4, young .3, narrow head .2, cheekbones .25, narrow nose .3, wide mouth .4, big eyes .55, big ears .2"),
    "gloria": who(F, .34, .74, .48, 1.62, "cafe", "round .4, full face .15, cheekbones .3, cheeks .3, broad nose .15, wide wings .1, lips .3, wide mouth .4, big eyes .5, strong arms .3, aged .1, full face .25, double chin .15"),
    "olivia": who(F, .10, .40, .50, 1.68, "mix", "oval .5, cheekbones .4, narrow chin .25, narrow nose .4, narrow wings .3, fine tip .2, lips .3, wide mouth .45, big eyes .55, eyes up .35"),
    "chuck": who(M, .58, .74, .48, 1.70, "mx", "round .7, aged .25, cheeks .5, full face .5, broad nose .3, round tip .35, wide mouth .3, big eyes .5, big ears .4, belly .30, double chin .2"),
    "ben": who(M, .02, .40, .54, 1.74, "mx", "oval .4, narrow head .25, cheekbones .35, strong chin .15, narrow nose .15, wide mouth .15, big eyes .45, big ears .1"),
    "walter": who(M, .62, .38, .44, 1.67, "mix", "long face .25, aged .45, narrow head .2, flat cheeks .25, long nose .2, narrow nose .15, wide mouth .3, small eyes .1, big ears .35, eyes down .2, lean face .3"),
    "priya": who(F, .07, .40, .50, 1.63, "maya", "oval .4, cheekbones .45, narrow chin .2, narrow nose .2, lips .3, wide mouth .4, big eyes .55, eyes up .45"),
    "kevin": who(M, .05, .43, .55, 1.80, "mx", "oval .2, square .2, narrow head .15, strong chin .25, cheekbones .3, narrow nose .3, wide mouth .4, big eyes .45, trained .15"),
    "nina": who(F, .06, .38, .50, 1.67, "pale", "heart .2, oval .4, young .2, cheekbones .35, narrow chin .3, narrow nose .45, narrow wings .35, fine tip .3, lips .2, wide mouth .4, big eyes .6, eyes up .25"),
    "jake": who(M, .05, .46, .66, 1.80, "pale", "square .3, narrow head .1, strong chin .3, cheekbones .25, narrow nose .3, wide mouth .4, big eyes .35, trained .3, neck .15"),
    "tienda": who(M, .04, .42, .52, 1.73, "mx", "oval .4, narrow head .25, cheekbones .3, narrow nose .2, wide mouth .2, big eyes .4, big ears .1"),
    "reyes": who(M, .16, .50, .66, 1.78, "mx", "square .25, strong chin .2, cheekbones .35, broad nose .1, wide mouth .15, big eyes .3, trained .25, neck .2"),
    "marcus": who(F, .55, .84, .44, 1.58, "maya", "round .55, full face .3, cheeks .45, aged .35, broad nose .3, round tip .3, wide wings .25, lips .15, wide mouth .3, small eyes .05, double chin .35, strong arms .45, belly .15, cheeks .2"),
    "whitaker": who(M, .40, .50, .60, 1.80, "cafe", "square .2, long face .2, aged .25, strong chin .2, cheekbones .35, broad nose .15, wide mouth .25, big eyes .25, trained .15, neck .15"),
    # ---- at desks and tables
    "brooks": who(F, .46, .40, .46, 1.66, "pale", "oval .5, aged .2, cheekbones .45, narrow chin .25, narrow nose .45, fine tip .2, lips .1, wide mouth .4, big eyes .45, eyes up .1, lean face .2, long nose .1"),
    "greg": who(M, .42, .46, .56, 1.80, "pale", "square .2, long face .2, aged .3, strong chin .25, cheekbones .35, narrow nose .2, wide mouth .25, big eyes .15, trained .15, lean face .15"),
    "kate": who(F, .05, .38, .48, 1.66, "pale", "oval .5, young .3, cheekbones .3, narrow chin .25, narrow nose .4, fine tip .3, tip up .2, lips .2, wide mouth .4, big eyes .55, eyes up .2, short nose .2, round tip .1"),
    "paul": who(M, .14, .47, .50, 1.74, "mx", "oval .3, cheekbones .25, cheeks .15, narrow nose .1, long nose .1, wide mouth .2, big eyes .45, big ears .15"),
    "emily": who(F, .07, .42, .48, 1.65, "mx", "oval .5, cheekbones .35, narrow chin .2, narrow nose .3, lips .25, wide mouth .4, big eyes .55, eyes up .35, round .1"),
    "sam": who(M, .10, .45, .58, 1.80, "mix", "oval .2, long face .2, narrow head .2, strong chin .2, cheekbones .35, narrow nose .25, wide mouth .35, big eyes .4, trained .2"),
    "emma": who(F, .07, .42, .50, 1.67, "mx", "oval .5, cheekbones .45, narrow chin .3, narrow nose .4, narrow wings .25, lips .4, wide mouth .4, big eyes .6, eyes up .5"),
    # ---- standing
    "jessie": who(F, .14, .52, .52, 1.66, "mix", "oval .3, round .2, cheekbones .45, narrow chin .2, narrow nose .3, lips .35, wide mouth .5, big eyes .55, eyes up .5, strong arms .1"),
    "harold": who(M, .58, .68, .56, 1.82, "pale", "square .4, aged .4, strong chin .3, wide chin .2, broad nose .2, round tip .15, wide mouth .1, small eyes .15, big ears .2, neck .3, belly .12, shoulders .2, full face .2, double chin .15"),
    "denise": who(F, .32, .50, .50, 1.66, "dark", "oval .4, cheekbones .45, aged .1, broad nose .1, lips .35, wide mouth .35, big eyes .4, eyes up .3, lean face .1"),
    "diaz": who(F, .10, .44, .58, 1.66, "mx", "oval .4, cheekbones .4, narrow chin .15, narrow nose .2, lips .25, wide mouth .2, big eyes .5, eyes up .35"),
    "grant": who(M, .18, .54, .78, 1.86, "dark", "square .25, strong chin .2, cheekbones .35, broad nose .25, wide wings .2, lips .25, wide mouth .25, big eyes .25, trained .4, neck .4, shoulders .35, wide chin .15"),
    "rita": who(F, .24, .46, .48, 1.66, "pale", "oval .3, round .2, cheekbones .35, cheeks .25, narrow nose .25, round tip .1, tip up .15, lips .2, wide mouth .5, big eyes .6, eyes up .1, full face .1"),
    "patel": who(M, .54, .80, .48, 1.70, "mx", "round .45, full face .35, aged .3, cheeks .4, broad nose .3, round tip .3, wide mouth .25, big eyes .15, double chin .35, belly .35, neck .3, double chin .2, wide chin .2"),
    "dan": who(M, .06, .42, .54, 1.79, "dark", "oval .4, narrow head .25, cheekbones .35, wide wings .1, lips .25, wide mouth .45, big eyes .45, big ears .2, lean face .2"),
    "nora": who(F, .10, .40, .48, 1.68, "pale", "oval .5, heart .1, cheekbones .35, narrow chin .3, narrow nose .45, fine tip .3, lips .25, wide mouth .4, big eyes .55, eyes up .2, long nose .1"),
    "maria": who(F, .08, .42, .50, 1.62, "mx", "oval .3, round .15, cheekbones .35, cheeks .1, narrow nose .2, lips .3, wide mouth .4, big eyes .55, eyes up .25"),
    "vanessa": who(F, .12, .42, .50, 1.67, "pale", "oval .4, cheekbones .45, narrow chin .2, narrow nose .3, lips .3, wide mouth .5, big eyes .55, eyes up .35, lean face .1, strong chin .1"),
    "russo": who(F, .10, .46, .50, 1.63, "maya", "round .3, oval .2, cheekbones .35, cheeks .2, broad nose .05, lips .25, wide mouth .4, big eyes .6, eyes down .1, full face .15"),
    "carter": who(F, .12, .42, .50, 1.66, "cafe", "oval .5, cheekbones .4, narrow chin .2, narrow nose .1, lips .3, wide mouth .4, big eyes .5, eyes up .25"),
    "jordan": who(F, .06, .42, .72, 1.68, "mx", "oval .4, cheekbones .4, narrow chin .2, narrow nose .3, lips .2, wide mouth .4, big eyes .5, eyes up .3, square .1"),
    "tyler": who(M, .10, .42, .54, 1.80, "mx", "long face .3, narrow head .25, strong chin .2, cheekbones .35, narrow nose .2, long nose .15, wide mouth .4, big eyes .4, trained .1, lean face .25"),
    "aduana": who(F, .14, .46, .56, 1.67, "mix", "oval .4, cheekbones .35, narrow chin .15, narrow nose .3, lips .2, wide mouth .2, big eyes .5, eyes up .2"),
    "memo": who(M, .52, .62, .50, 1.69, "maya", "round .35, aged .35, cheeks .25, broad nose .3, round tip .25, wide wings .15, wide mouth .2, big ears .3, belly .25, double chin .15, neck .2, full face .25"),
}
