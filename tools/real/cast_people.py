"""What is different from body to body among the people one talks to indoors (cast.py): sex, age (0 to 1: twenty-five to
ninety), weight and muscle (0 to 1), height in metres, where the family comes from, and `d`: what is particular, in words
(WORDS says which of MakeHuman's shapes each word stands for) with how much of it.
After their portraits (public/scenes-es/ref/cast/<id>.webp). Skin, hair and clothes are in src/game/real/cast/people.ts."""
RACE = dict(mx=dict(caucasian=.42, asian=.30, african=.28), mix=dict(caucasian=.55, asian=.24, african=.21), pale=dict(caucasian=.86, asian=.10, african=.04), dark=dict(caucasian=.22, asian=.16, african=.62), cafe=dict(caucasian=.40, asian=.20, african=.40), maya=dict(caucasian=.30, asian=.48, african=.22), asia=dict(caucasian=.08, asian=.90, african=.02))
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
bust: breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness
old bust: breast/female-old-averagemuscle-averageweight-maxcup-averagefirmness
full bust: breast/female-young-averagemuscle-averageweight-maxcup-maxfirmness
firm bust: breast/female-young-averagemuscle-averageweight-averagecup-maxfirmness
near bust: breast/breast-dist-decr
round bust: breast/breast-point-decr
thin arms: arms/l-upperarm-fat-decr arms/l-lowerarm-fat-decr
narrow shoulders: torso/measure-shoulder-dist-decr
""".strip().split("\n"))}
# what a word means in millimetres on the face (face_shape.py), for each whole 1 of it
SIZES = {k.strip(): {a: float(b) for a, b in zip(v.split()[::2], v.split()[1::2])} for k, v in (l.split(":") for l in """
oval: jaw_w -3 chin_w -2
round: cheek_w 7 jaw_w 5 mouth_chin -3
square: jaw_w 11 chin_w 7
long face: mouth_chin 3 eye_nose 3 face_w -4
heart: jaw_w -7 chin_w -6
full face: cheek_w 8 jaw_w 9
lean face: cheek_w -6 jaw_w -4
narrow head: face_w -7 cheek_w -5 jaw_w -4
cheekbones: face_w 2 cheek_out 2
cheeks: cheek_w 5 jaw_w 3
wide chin: chin_w 14
narrow chin: chin_w -8 jaw_w -3
short chin: mouth_chin -7
long chin: mouth_chin 8
strong chin: chin_out 5 chin_w 4
narrow nose: nose_w -5
broad nose: nose_w 9
narrow wings: nose_w -4
wide wings: nose_w 7
tip up: nose_tip 3
long nose: eye_nose 7
short nose: eye_nose -6
lips: lip_up 3.4 lip_low 3.6
thin lips: lip_up -4 lip_low -4
wide mouth: mouth_w 7
big eyes: eye_len 4 eye_open 1.8
small eyes: eye_len -6 eye_open -3
eyes up: eye_tilt 5
eyes down: eye_tilt -8
""".strip().split("\n"))}
def sizes(said, own):
    """The same words as sizes on top of the average's; `own`: what was measured on the portrait, which counts more."""
    d = {}
    for w in filter(None, (x.strip() for x in said.split(","))):
        k, v = w.rsplit(" ", 1)
        for t, mm in SIZES.get(k, {}).items(): d[t] = d.get(t, 0) + mm * float(v)
    return dict(more=d, own=own)
# (words that are sizes, but whose shape is wanted too: that much of it)
KEEP = dict(oval=.8, round=.8, square=.7, heart=.6, cheekbones=.8, cheeks=.8, lips=.5, **{"long face": .4, "full face": .8, "lean face": .8, "narrow head": .3, "strong chin": .6, "broad nose": .4, "wide wings": .4, "thin lips": .5})
def shapes(said):
    """"oval .5, big eyes .4" as a dict of MakeHuman's targets."""
    d = {}
    for w in filter(None, (x.strip() for x in said.split(","))):
        k, v = w.rsplit(" ", 1)
        for t in WORDS[k]:
            if k not in SIZES or k in KEEP: d[t] = d.get(t, 0) + float(v) * KEEP.get(k, 1)
    return d
def who(sex, old, weight, muscle, tall, race, d, face={}, **more): return dict(sex=sex, old=old, weight=weight, muscle=muscle, tall=tall, race=race, d=shapes(d), face=sizes(d, face), **more)
CAST = {
    "mia": who(F, .05, .40, .52, 1.65, "cafe", "oval .4, young .15, cheekbones .35, cheeks .1, fine tip .2",
               face=dict(face_w=134, cheek_w=118, jaw_w=96, chin_w=35.5, eye_len=34.6, eye_open=13.0, eye_gap=33, eye_tilt=6, eye_nose=40.5, nose_w=32.5, nose_tip=1, nose_mouth=12.5, mouth_w=52, lip_up=7.7, lip_low=9.8, mouth_chin=31.5)),
    "marco_host": who(F, .14, .64, .50, 1.62, "maya", "round .5, cheekbones .35, cheeks .35, wide chin .1, broad nose .1, wide wings .15, short nose .1, lips .22, wide mouth .45, big eyes .6, eyes up .3, strong arms .2, bust .55",
               face=dict(face_w=133, cheek_w=123, jaw_w=104, chin_w=41, eye_len=34.5, eye_open=12.5, eye_gap=32, eye_tilt=5, eye_nose=40, nose_w=37, nose_mouth=12.5, mouth_w=52, lip_up=7.7, lip_low=9.8, mouth_chin=33)),
    "marco": who(M, .04, .44, .58, 1.75, "mx", "oval .3, long face .2, narrow head .25, wide chin .15, strong chin .2, cheekbones .35, narrow nose .2, long nose .1, wide mouth .45, big eyes .6, big ears .15, trained .1",
               face=dict(face_w=139.5, cheek_w=129, jaw_w=114, chin_w=45, eye_len=33, eye_open=12, eye_gap=33, eye_tilt=3, eye_nose=44.5, nose_w=36.5, nose_mouth=14, mouth_w=57, lip_up=6.5, lip_low=8.9, mouth_chin=35.5)),
    # ---- behind a counter
    "chloe": who(F, .06, .28, .44, 1.66, "pale", "oval .5, young .3, cheekbones .35, narrow chin .3, narrow nose .45, narrow wings .4, fine tip .35, short nose .15, lips .2, wide mouth .4, big eyes .6, eyes up .3, firm bust .55, near bust .15, round bust .9, thin arms .5, narrow shoulders .4", smooth=24,
               face=dict(face_w=134.5, cheek_w=116.5, jaw_w=95, chin_w=35, eye_len=36, eye_open=13.5, eye_gap=35.5, eye_tilt=7, eye_nose=39, nose_w=31, nose_tip=1.5, nose_mouth=12.5, mouth_w=53, lip_up=8, lip_low=10.2, mouth_chin=31)),
    "okafor": who(M, .42, .46, .52, 1.78, "dark", "oval .3, long face .25, cheekbones .3, aged .25, broad nose .2, wide wings .2, lips .1, wide mouth .3, big eyes .3, big ears .15, lean face .15",
               face=dict(face_w=141.5, cheek_w=129, jaw_w=112.5, chin_w=44.5, eye_len=32.5, eye_open=10.3, eye_gap=34, eye_tilt=2, eye_nose=46.5, nose_w=39.5, nose_mouth=14, mouth_w=54.5, lip_up=7.3, lip_low=9.7, mouth_chin=37)),
    "aaron": who(M, .03, .40, .52, 1.76, "mx", "oval .4, young .3, narrow head .2, cheekbones .25, narrow nose .3, wide mouth .4, big eyes .55, big ears .2",
               face=dict(face_w=141, cheek_w=129, jaw_w=108.5, chin_w=42.5, eye_len=34, eye_open=11.4, eye_gap=33.5, eye_tilt=3, eye_nose=43.5, nose_w=35.5, nose_mouth=14, mouth_w=55, lip_up=6.4, lip_low=8.8, mouth_chin=35.5)),
    "gloria": who(F, .34, .74, .48, 1.62, "cafe", "round .4, full face .15, cheekbones .3, cheeks .3, broad nose .15, wide wings .1, lips .3, wide mouth .4, big eyes .5, strong arms .3, aged .1, full face .25, double chin .15",
               face=dict(face_w=132, cheek_w=125, jaw_w=101.5, chin_w=39, eye_len=33, eye_open=12.1, eye_gap=32.5, eye_tilt=5, eye_nose=40, nose_w=37.5, nose_mouth=12.5, mouth_w=54, lip_up=8.2, lip_low=10.4, mouth_chin=33)),
    "olivia": who(F, .10, .40, .50, 1.68, "mix", "oval .5, cheekbones .4, narrow chin .25, narrow nose .4, narrow wings .3, fine tip .2, lips .3, wide mouth .45, big eyes .55, eyes up .35",
               face=dict(face_w=134, cheek_w=121, jaw_w=95.5, chin_w=36, eye_len=35, eye_open=13.2, eye_gap=33, eye_tilt=7, eye_nose=39, nose_w=32.5, nose_tip=0.5, nose_mouth=12.5, mouth_w=55, lip_up=8.1, lip_low=10.3, mouth_chin=32.5)),
    "chuck": who(M, .58, .74, .48, 1.70, "mx", "round .7, aged .25, cheeks .5, full face .5, broad nose .3, round tip .35, wide mouth .3, big eyes .5, big ears .4, belly .30, double chin .2",
               face=dict(face_w=142, cheek_w=135, jaw_w=120, chin_w=47.5, eye_len=29.5, eye_open=11, eye_gap=33, eye_tilt=0, eye_nose=41, nose_w=39, nose_mouth=14, mouth_w=54, lip_up=6, lip_low=8.4, mouth_chin=38)),
    "ben": who(M, .02, .40, .54, 1.74, "mx", "oval .4, narrow head .25, cheekbones .35, strong chin .15, narrow nose .15, wide mouth .15, big eyes .45, big ears .1",
               face=dict(face_w=142, cheek_w=126, jaw_w=109, chin_w=42, eye_len=33.5, eye_open=11.1, eye_gap=34, eye_tilt=4, eye_nose=45.5, nose_w=36, nose_mouth=14, mouth_w=54, lip_up=7, lip_low=9.4, mouth_chin=39)),
    "walter": who(M, .62, .38, .44, 1.67, "mix", "long face .25, aged .45, narrow head .2, flat cheeks .25, long nose .2, narrow nose .15, wide mouth .3, small eyes .1, big ears .35, eyes down .2, lean face .3",
               face=dict(face_w=142.5, cheek_w=128.5, jaw_w=111, chin_w=44, eye_len=31.5, eye_open=10.2, eye_gap=35, eye_tilt=0, eye_nose=48, nose_w=38, nose_mouth=14, mouth_w=56, lip_up=5.9, lip_low=8.3, mouth_chin=40)),
    "priya": who(F, .07, .40, .50, 1.63, "maya", "oval .4, cheekbones .45, narrow chin .2, narrow nose .2, lips .3, wide mouth .4, big eyes .55, eyes up .45",
               face=dict(face_w=134.5, cheek_w=121, jaw_w=92.5, chin_w=33.5, eye_len=35.5, eye_open=13.4, eye_gap=33, eye_tilt=8, eye_nose=38.5, nose_w=33.5, nose_mouth=12.5, mouth_w=54.5, lip_up=8.1, lip_low=10.3, mouth_chin=30.5)),
    "kevin": who(M, .05, .43, .55, 1.80, "mx", "oval .2, square .2, narrow head .15, strong chin .25, cheekbones .3, narrow nose .3, wide mouth .4, big eyes .45, trained .15",
               face=dict(face_w=141, cheek_w=128, jaw_w=110, chin_w=44, eye_len=33, eye_open=10.9, eye_gap=35, eye_tilt=3, eye_nose=47, nose_w=36, nose_mouth=14, mouth_w=55, lip_up=6.4, lip_low=8.8, mouth_chin=38)),
    "nina": who(F, .06, .27, .44, 1.67, "pale", "heart .2, oval .4, young .2, cheekbones .35, narrow chin .3, narrow nose .45, narrow wings .35, fine tip .3, lips .2, wide mouth .4, big eyes .6, eyes up .25, firm bust .55, near bust .15, round bust .9, thin arms .5, narrow shoulders .4", smooth=24,
               face=dict(face_w=133.5, cheek_w=121, jaw_w=93.5, chin_w=34, eye_len=34, eye_open=12.5, eye_gap=33.5, eye_tilt=6, eye_nose=41.5, nose_w=31, nose_tip=1, nose_mouth=12.5, mouth_w=53, lip_up=7.8, lip_low=9.9, mouth_chin=31)),
    "jake": who(M, .05, .46, .66, 1.80, "pale", "square .3, narrow head .1, strong chin .3, cheekbones .25, narrow nose .3, wide mouth .4, big eyes .35, trained .3, neck .15",
               face=dict(face_w=139, cheek_w=127, jaw_w=113, chin_w=46, eye_len=32, eye_open=10.8, eye_gap=32.5, eye_tilt=2, eye_nose=46.5, nose_w=34.5, nose_mouth=14, mouth_w=56, lip_up=6, lip_low=8.4, mouth_chin=38.5)),
    "tienda": who(M, .04, .42, .52, 1.73, "mx", "oval .4, narrow head .25, cheekbones .3, narrow nose .2, wide mouth .2, big eyes .4, big ears .1",
               face=dict(face_w=141.5, cheek_w=126, jaw_w=107.5, chin_w=42, eye_len=32.5, eye_open=11.4, eye_gap=35.5, eye_tilt=3, eye_nose=45, nose_w=35, nose_mouth=14, mouth_w=54, lip_up=6.5, lip_low=8.9, mouth_chin=41.5)),
    "reyes": who(M, .16, .50, .66, 1.78, "mx", "square .25, strong chin .2, cheekbones .35, broad nose .1, wide mouth .15, big eyes .3, trained .25, neck .2",
               face=dict(face_w=140, cheek_w=127, jaw_w=113.5, chin_w=45, eye_len=31.5, eye_open=10.7, eye_gap=34, eye_tilt=2, eye_nose=43.5, nose_w=38, nose_mouth=14, mouth_w=54.5, lip_up=7.4, lip_low=9.8, mouth_chin=39.5)),
    "marcus": who(F, .55, .84, .44, 1.58, "maya", "round .55, full face .3, cheeks .45, aged .35, broad nose .3, round tip .3, wide wings .25, lips .15, wide mouth .3, small eyes .05, double chin .35, strong arms .45, belly .15, cheeks .2",
               face=dict(face_w=134.5, cheek_w=128, jaw_w=110.5, chin_w=44.5, eye_len=32.5, eye_open=12, eye_gap=32, eye_tilt=4, eye_nose=39, nose_w=37, nose_mouth=12.5, mouth_w=53, lip_up=7.9, lip_low=10.1, mouth_chin=37)),
    "whitaker": who(M, .40, .50, .60, 1.80, "cafe", "square .2, long face .2, aged .25, strong chin .2, cheekbones .35, broad nose .15, wide mouth .25, big eyes .25, trained .15, neck .15",
               face=dict(face_w=140, cheek_w=126, jaw_w=111.5, chin_w=44.5, eye_len=31, eye_open=10.8, eye_gap=33, eye_tilt=1, eye_nose=45, nose_w=39, nose_mouth=14, mouth_w=53.5, lip_up=6.8, lip_low=9.2, mouth_chin=41)),
    # ---- at desks and tables
    "brooks": who(F, .46, .40, .46, 1.66, "pale", "oval .5, aged .2, cheekbones .45, narrow chin .25, narrow nose .45, fine tip .2, lips .1, wide mouth .4, big eyes .45, eyes up .1, lean face .2, long nose .1",
               face=dict(face_w=132, cheek_w=118.5, jaw_w=97, chin_w=37, eye_len=34, eye_open=11.8, eye_gap=33.5, eye_tilt=5, eye_nose=41.5, nose_w=34, nose_mouth=12.5, mouth_w=51.5, lip_up=7.4, lip_low=9.4, mouth_chin=32.5)),
    "greg": who(M, .42, .46, .56, 1.80, "pale", "square .2, long face .2, aged .3, strong chin .25, cheekbones .35, narrow nose .2, wide mouth .25, big eyes .15, trained .15, lean face .15",
               face=dict(face_w=141.5, cheek_w=128, jaw_w=112.5, chin_w=45, eye_len=32, eye_open=9.8, eye_gap=33, eye_tilt=0, eye_nose=44, nose_w=35, nose_mouth=14, mouth_w=54.5, lip_up=5.9, lip_low=8.3, mouth_chin=42.5)),
    "kate": who(F, .05, .38, .48, 1.66, "pale", "oval .5, young .3, cheekbones .3, narrow chin .25, narrow nose .4, fine tip .3, tip up .2, lips .2, wide mouth .4, big eyes .55, eyes up .2, short nose .2, round tip .1",
               face=dict(face_w=131, cheek_w=122, jaw_w=98.5, chin_w=37, eye_len=34, eye_open=13.1, eye_gap=33.5, eye_tilt=5, eye_nose=43, nose_w=31.5, nose_tip=1, nose_mouth=12.5, mouth_w=53.5, lip_up=8.1, lip_low=10.3, mouth_chin=32)),
    "paul": who(M, .14, .47, .50, 1.74, "mx", "oval .3, cheekbones .25, cheeks .15, narrow nose .1, long nose .1, wide mouth .2, big eyes .45, big ears .15",
               face=dict(face_w=141, cheek_w=128, jaw_w=112, chin_w=44, eye_len=32.5, eye_open=11.9, eye_gap=34.5, eye_tilt=3, eye_nose=46, nose_w=38, nose_mouth=14, mouth_w=56.5, lip_up=6.6, lip_low=9, mouth_chin=38.5)),
    "emily": who(F, .07, .42, .48, 1.65, "mx", "oval .5, cheekbones .35, narrow chin .2, narrow nose .3, lips .25, wide mouth .4, big eyes .55, eyes up .35, round .1",
               face=dict(face_w=132.5, cheek_w=120, jaw_w=95.5, chin_w=35.5, eye_len=34.5, eye_open=13.5, eye_gap=33.5, eye_tilt=7, eye_nose=41.5, nose_w=33.5, nose_mouth=12.5, mouth_w=53, lip_up=7.9, lip_low=10, mouth_chin=31.5)),
    "sam": who(M, .10, .45, .58, 1.80, "mix", "oval .2, long face .2, narrow head .2, strong chin .2, cheekbones .35, narrow nose .25, wide mouth .35, big eyes .4, trained .2",
               face=dict(face_w=141.5, cheek_w=129, jaw_w=110.5, chin_w=44.5, eye_len=34, eye_open=11.6, eye_gap=35.5, eye_tilt=3, eye_nose=44, nose_w=35, nose_mouth=14, mouth_w=54.5, lip_up=6.2, lip_low=8.6, mouth_chin=39.5)),
    "emma": who(F, .07, .36, .48, 1.67, "mx", "oval .5, cheekbones .45, narrow chin .3, narrow nose .4, narrow wings .25, lips .4, wide mouth .4, big eyes .6, eyes up .5, firm bust .4, full bust .55, near bust .35, round bust 1.0, thin arms .25", smooth=24,
               face=dict(face_w=131.5, cheek_w=120.5, jaw_w=94.5, chin_w=35.5, eye_len=33.5, eye_open=13.5, eye_gap=34.5, eye_tilt=7, eye_nose=41.5, nose_w=32.5, nose_mouth=12.5, mouth_w=52.5, lip_up=8.3, lip_low=10.5, mouth_chin=31)),
    # ---- standing
    "jessie": who(F, .14, .52, .52, 1.66, "mix", "oval .3, round .2, cheekbones .45, narrow chin .2, narrow nose .3, lips .35, wide mouth .5, big eyes .55, eyes up .5, strong arms .1",
               face=dict(face_w=130, cheek_w=119.5, jaw_w=96, chin_w=37, eye_len=33.5, eye_open=14.4, eye_gap=32, eye_tilt=9, eye_nose=41.5, nose_w=32, nose_mouth=12.5, mouth_w=54, lip_up=8.3, lip_low=10.6, mouth_chin=32)),
    "harold": who(M, .58, .68, .56, 1.82, "pale", "square .4, aged .4, strong chin .3, wide chin .2, broad nose .2, round tip .15, wide mouth .1, small eyes .15, big ears .2, neck .3, belly .12, shoulders .2, full face .2, double chin .15",
               face=dict(face_w=140.5, cheek_w=133.5, jaw_w=120, chin_w=49.5, eye_len=31, eye_open=9.7, eye_gap=31, eye_tilt=-1, eye_nose=45, nose_w=38, nose_mouth=14, mouth_w=56.5, lip_up=5.2, lip_low=7.6, mouth_chin=45.5)),
    "denise": who(F, .32, .50, .50, 1.66, "dark", "oval .4, cheekbones .45, aged .1, broad nose .1, lips .35, wide mouth .35, big eyes .4, eyes up .3, lean face .1",
               face=dict(face_w=133, cheek_w=120.5, jaw_w=99, chin_w=38.5, eye_len=33, eye_open=12.1, eye_gap=32, eye_tilt=5, eye_nose=41.5, nose_w=36.5, nose_mouth=12.5, mouth_w=52.5, lip_up=8.3, lip_low=10.5, mouth_chin=36.5)),
    "diaz": who(F, .10, .44, .58, 1.66, "mx", "oval .4, cheekbones .4, narrow chin .15, narrow nose .2, lips .25, wide mouth .2, big eyes .5, eyes up .35, full bust .55, near bust .2, round bust .9",
               face=dict(face_w=132.5, cheek_w=119, jaw_w=99, chin_w=38, eye_len=32.5, eye_open=12, eye_gap=32.5, eye_tilt=6, eye_nose=42, nose_w=35.5, nose_mouth=12.5, mouth_w=52, lip_up=7.9, lip_low=10.1, mouth_chin=34.5)),
    "grant": who(M, .18, .54, .78, 1.86, "dark", "square .25, strong chin .2, cheekbones .35, broad nose .25, wide wings .2, lips .25, wide mouth .25, big eyes .25, trained .4, neck .4, shoulders .35, wide chin .15",
               face=dict(face_w=140, cheek_w=128.5, jaw_w=115, chin_w=46, eye_len=31.5, eye_open=11.3, eye_gap=33.5, eye_tilt=2, eye_nose=43, nose_w=38.5, nose_mouth=14, mouth_w=54.5, lip_up=7.2, lip_low=9.6, mouth_chin=44)),
    "rita": who(F, .24, .46, .48, 1.66, "pale", "oval .3, round .2, cheekbones .35, cheeks .25, narrow nose .25, round tip .1, tip up .15, lips .2, wide mouth .5, big eyes .6, eyes up .1, full face .1",
               face=dict(face_w=132.5, cheek_w=118, jaw_w=96, chin_w=36.5, eye_len=34, eye_open=13.5, eye_gap=34.5, eye_tilt=4, eye_nose=42, nose_w=35, nose_tip=0.5, nose_mouth=12.5, mouth_w=54, lip_up=7.8, lip_low=9.9, mouth_chin=31.5)),
    "patel": who(M, .54, .80, .48, 1.70, "mx", "round .45, full face .35, aged .3, cheeks .4, broad nose .3, round tip .3, wide mouth .25, big eyes .15, double chin .35, belly .35, neck .3, double chin .2, wide chin .2",
               face=dict(face_w=144, cheek_w=137.5, jaw_w=122, chin_w=48, eye_len=30, eye_open=10.7, eye_gap=33, eye_tilt=0, eye_nose=40.5, nose_w=39, nose_mouth=14, mouth_w=54.5, lip_up=6.2, lip_low=8.6, mouth_chin=39.5)),
    # (the two of the lotería: loteria.ts)
    "beto": who(M, .50, .80, .48, 1.70, "mx", "round .45, full face .35, aged .3, cheeks .4, broad nose .3, round tip .3, wide mouth .25, big eyes .15, double chin .35, belly .35, neck .3, double chin .2, wide chin .2",
               face=dict(face_w=144, cheek_w=137.5, jaw_w=122, chin_w=48, eye_len=30, eye_open=10.7, eye_gap=33, eye_tilt=0, eye_nose=40.5, nose_w=39, nose_mouth=14, mouth_w=54.5, lip_up=6.2, lip_low=8.6, mouth_chin=39.5)),
    "tona": who(F, .72, .66, .42, 1.55, "cafe", "round .4, full face .15, cheekbones .3, cheeks .3, broad nose .15, wide wings .1, lips .3, wide mouth .4, big eyes .5, strong arms .3, aged .1, full face .25, double chin .15",
               face=dict(face_w=132, cheek_w=125, jaw_w=101.5, chin_w=39, eye_len=33, eye_open=12.1, eye_gap=32.5, eye_tilt=5, eye_nose=40, nose_w=37.5, nose_mouth=12.5, mouth_w=54, lip_up=8.2, lip_low=10.4, mouth_chin=33)),
    "dan": who(M, .06, .42, .54, 1.79, "dark", "oval .4, narrow head .25, cheekbones .35, wide wings .1, lips .25, wide mouth .45, big eyes .45, big ears .2, lean face .2",
               face=dict(face_w=141, cheek_w=125.5, jaw_w=107, chin_w=41.5, eye_len=32, eye_open=10.8, eye_gap=35, eye_tilt=2, eye_nose=42, nose_w=40, nose_mouth=14, mouth_w=57.5, lip_up=7.1, lip_low=9.5, mouth_chin=36)),
    "nora": who(F, .10, .40, .48, 1.68, "pale", "oval .5, heart .1, cheekbones .35, narrow chin .3, narrow nose .45, fine tip .3, lips .25, wide mouth .4, big eyes .55, eyes up .2, long nose .1",
               face=dict(face_w=132.5, cheek_w=119, jaw_w=95, chin_w=34.5, eye_len=33.5, eye_open=13.9, eye_gap=33, eye_tilt=6, eye_nose=44.5, nose_w=32, nose_tip=0.5, nose_mouth=12.5, mouth_w=52.5, lip_up=8, lip_low=10.2, mouth_chin=31)),
    "maria": who(F, .08, .42, .50, 1.62, "mx", "oval .3, round .15, cheekbones .35, cheeks .1, narrow nose .2, lips .3, wide mouth .4, big eyes .55, eyes up .25",
               face=dict(face_w=134, cheek_w=121, jaw_w=95.5, chin_w=36, eye_len=36, eye_open=13.6, eye_gap=34, eye_tilt=6, eye_nose=42, nose_w=32, nose_tip=0.5, nose_mouth=12.5, mouth_w=51.5, lip_up=7.9, lip_low=10, mouth_chin=30.5)),
    "vanessa": who(F, .12, .42, .50, 1.67, "pale", "oval .4, cheekbones .45, narrow chin .2, narrow nose .3, lips .3, wide mouth .5, big eyes .55, eyes up .35, lean face .1, strong chin .1",
               face=dict(face_w=130, cheek_w=118, jaw_w=98, chin_w=37, eye_len=35, eye_open=13.7, eye_gap=32.5, eye_tilt=7, eye_nose=43, nose_w=32.5, nose_mouth=12.5, mouth_w=53.5, lip_up=8.4, lip_low=10.7, mouth_chin=32.5)),
    "russo": who(F, .10, .46, .50, 1.63, "maya", "round .3, oval .2, cheekbones .35, cheeks .2, broad nose .05, lips .25, wide mouth .4, big eyes .6, eyes down .1, full face .15",
               face=dict(face_w=137, cheek_w=121, jaw_w=97, chin_w=35.5, eye_len=36, eye_open=14.5, eye_gap=32.5, eye_tilt=2, eye_nose=39.5, nose_w=31.5, nose_tip=0.5, nose_mouth=12.5, mouth_w=50.5, lip_up=7.5, lip_low=9.6, mouth_chin=32.5)),
    "carter": who(F, .12, .31, .46, 1.68, "cafe", "oval .5, cheekbones .4, narrow chin .2, narrow nose .1, lips .3, wide mouth .4, big eyes .5, eyes up .25, firm bust .55, near bust .15, round bust .9, thin arms .4, narrow shoulders .3", smooth=24,
               face=dict(face_w=134.5, cheek_w=120.5, jaw_w=98, chin_w=37.5, eye_len=33.5, eye_open=13.1, eye_gap=32.5, eye_tilt=6, eye_nose=42, nose_w=34.5, nose_mouth=12.5, mouth_w=52.5, lip_up=7.9, lip_low=10.1, mouth_chin=31)),
    "jordan": who(F, .06, .28, .62, 1.68, "mx", "oval .4, cheekbones .4, narrow chin .2, narrow nose .3, lips .2, wide mouth .4, big eyes .5, eyes up .3, square .1, firm bust .7, near bust .2, round bust 1.0, thin arms .5, narrow shoulders .4", smooth=24,
               face=dict(face_w=134, cheek_w=118, jaw_w=95.5, chin_w=35.5, eye_len=36, eye_open=13.8, eye_gap=33, eye_tilt=6, eye_nose=41, nose_w=31.5, nose_mouth=12.5, mouth_w=51, lip_up=7.8, lip_low=9.9, mouth_chin=32)),
    "tyler": who(M, .10, .42, .54, 1.80, "mx", "long face .3, narrow head .25, strong chin .2, cheekbones .35, narrow nose .2, long nose .15, wide mouth .4, big eyes .4, trained .1, lean face .25",
               face=dict(face_w=139, cheek_w=125.5, jaw_w=109, chin_w=44, eye_len=33, eye_open=11.2, eye_gap=35.5, eye_tilt=2, eye_nose=43.5, nose_w=34.5, nose_mouth=14, mouth_w=55, lip_up=6.1, lip_low=8.5, mouth_chin=40)),
    "aduana": who(F, .14, .46, .56, 1.67, "mix", "oval .4, cheekbones .35, narrow chin .15, narrow nose .3, lips .2, wide mouth .2, big eyes .2, eyes up .2",
               face=dict(face_w=131.5, cheek_w=116.5, jaw_w=95.5, chin_w=36, eye_len=31.8, eye_open=11.6, eye_gap=32, eye_tilt=5, eye_nose=42.5, nose_w=31, nose_mouth=12.5, mouth_w=51, lip_up=7.8, lip_low=9.9, mouth_chin=35)),
    "memo": who(M, .52, .62, .50, 1.69, "maya", "round .35, aged .35, cheeks .25, broad nose .3, round tip .25, wide wings .15, wide mouth .2, big ears .3, belly .25, double chin .15, neck .2, full face .25"),
    # ---- the three who play ball in the hotel's pool: nine, eleven and six years old, in swim shirts and long shorts
    # ---- the friend who rings one up and waits before a door (phone/meeting.ts)
    "lizzie": who(F, .06, .40, .52, 1.67, "pale", "oval .45, round .15, cheekbones .45, cheeks .1, narrow chin .25, narrow nose .6, narrow wings .4, fine tip .4, tip up .2, lips .2, wide mouth .45, big eyes .55, eyes up .25, short nose .1"),
    # (a colleague one meets only on the screen of a video call)
    "sara": who(F, .07, .42, .50, 1.66, "cafe", "oval .5, cheekbones .4, narrow chin .2, narrow nose .1, lips .35, wide mouth .45, big eyes .55, eyes up .35"),
    # ---- whom one talks to in the street (town/neighbours.ts), all grown up: Paola, a friend from school days; Ximena, who gives the party; Doña Mari with her flowers; Doña Queta; Renata, a tourist; Nayeli, who teaches surfing
    "lucy": who(F, .07, .27, .44, 1.67, "pale", "oval .5, heart .1, cheekbones .4, narrow chin .25, narrow nose .45, fine tip .3, tip up .15, lips .3, wide mouth .45, big eyes .34, eyes up .35, firm bust .7, near bust .2, round bust 1.0, thin arms .5, narrow shoulders .4", smooth=24,
               face=dict(face_w=131.5, cheek_w=119.5, jaw_w=95.5, chin_w=35.5, eye_len=34.5, eye_open=13.4, eye_gap=33, eye_tilt=7, eye_nose=42, nose_w=31.5, nose_tip=0.8, nose_mouth=12.5, mouth_w=53.5, lip_up=8, lip_low=10.2, mouth_chin=31.5)),
    "sophie": who(F, .10, .45, .48, 1.65, "mx", "oval .4, round .1, cheekbones .45, narrow chin .2, narrow nose .3, lips .4, wide mouth .5, big eyes .34, eyes up .4, bust .72",
               face=dict(face_w=132.5, cheek_w=121, jaw_w=96.5, chin_w=36, eye_len=35, eye_open=13.4, eye_gap=33, eye_tilt=7, eye_nose=41, nose_w=33.5, nose_mouth=12.5, mouth_w=54, lip_up=8.6, lip_low=10.9, mouth_chin=32)),
    "mrs_lee": who(F, .66, .58, .42, 1.56, "maya", "round .4, full face .12, cheeks .3, aged .22, cheekbones .25, short nose .1, round tip .15, lips .2, wide mouth .3, big eyes .35, old bust .60, bust .20",
               face=dict(face_w=133, cheek_w=125.5, jaw_w=103, chin_w=39, eye_len=32.5, eye_open=11.8, eye_gap=32.5, eye_tilt=4, eye_nose=40, nose_w=35.5, nose_mouth=12.5, mouth_w=53, lip_up=7.4, lip_low=9.6, mouth_chin=35)),
    "queta": who(F, .74, .52, .42, 1.54, "maya", "oval .3, round .2, cheeks .2, aged .3, cheekbones .35, broad nose .1, lips .1, wide mouth .3, big eyes .3, old bust .45",
               face=dict(face_w=132.5, cheek_w=123, jaw_w=101, chin_w=38.5, eye_len=32.5, eye_open=11.4, eye_gap=32.5, eye_tilt=3, eye_nose=41.5, nose_w=36, nose_mouth=13, mouth_w=52.5, lip_up=6.6, lip_low=8.8, mouth_chin=35.5)),
    "renata": who(F, .08, .42, .48, 1.66, "mix", "oval .5, cheekbones .35, cheeks .1, narrow chin .2, narrow nose .35, tip up .1, lips .3, wide mouth .45, big eyes .34, eyes up .25, bust .48",
               face=dict(face_w=132, cheek_w=120.5, jaw_w=96, chin_w=36, eye_len=34.5, eye_open=13.5, eye_gap=33.5, eye_tilt=5, eye_nose=42, nose_w=32.5, nose_tip=0.6, nose_mouth=12.5, mouth_w=53, lip_up=8, lip_low=10.2, mouth_chin=32)),
    "surf": who(F, .06, .42, .64, 1.68, "mx", "oval .45, cheekbones .45, narrow chin .2, narrow nose .3, lips .3, wide mouth .5, big eyes .34, eyes up .35, firm bust .35, full bust .52, near bust .25, round bust 1.0", smooth=24,
               face=dict(face_w=133, cheek_w=119.5, jaw_w=96, chin_w=36, eye_len=35, eye_open=13.4, eye_gap=33.5, eye_tilt=6, eye_nose=41.5, nose_w=32.5, nose_mouth=12.5, mouth_w=54, lip_up=8, lip_low=10.2, mouth_chin=32)),
    # Don Pancho, an old neighbour; Don Efraín, who keeps the ruins
    "frank": who(M, .74, .46, .44, 1.69, "mix", "oval .2, long face .2, aged .62, cheeks .15, long nose .3, narrow nose .1, wide mouth .2, big ears .35, big eyes .2, eyes down .15, belly .18",
               face=dict(face_w=141, cheek_w=129.5, jaw_w=112.5, chin_w=44.5, eye_len=31, eye_open=10.6, eye_gap=34, eye_tilt=0, eye_nose=46.5, nose_w=38, nose_mouth=14, mouth_w=55, lip_up=5.9, lip_low=8.3, mouth_chin=38)),
    "custodio": who(M, .70, .52, .56, 1.70, "maya", "square .2, round .15, aged .72, cheekbones .3, broad nose .3, wide wings .2, wide mouth .2, big ears .3, big eyes .2, belly .18, neck .1",
               face=dict(face_w=143.5, cheek_w=132, jaw_w=117, chin_w=46.5, eye_len=30.5, eye_open=10.4, eye_gap=33.5, eye_tilt=0, eye_nose=44, nose_w=41, nose_mouth=14, mouth_w=55, lip_up=6.4, lip_low=8.9, mouth_chin=38)),
    # ---- those one meets only in Maple Harbor: Tina, who owns the pool hall; Hana, a tourist with a camera; Earl, who has lived there all his life
    "tina": who(F, .30, .38, .46, 1.65, "pale", "oval .5, cheekbones .2, cheeks .1, narrow nose .3, wide mouth .4, big eyes .3, bust .46, near bust .15, round bust .7, thin arms .3, narrow shoulders .25, hips .1", smooth=16),
    "hana": who(F, .06, .26, .44, 1.63, "asia", "oval .4, round .15, cheekbones .3, narrow chin .2, lips .2, wide mouth .2, bust .30, near bust .15, round bust .7, thin arms .4, narrow shoulders .4", smooth=16),
    "earl": who(M, .78, .38, .38, 1.70, "pale", "oval .2, long face .15, aged .6, long nose .3, big ears .3, belly .16, narrow shoulders .5"),
    # Marcus, the cashier of the supermarket in Maple Harbor: a young man (in Puerto Colibrí his name's figure is Doña Licha)
    "cashier": who(M, .04, .35, .44, 1.80, "dark", "oval .4, narrow head .2, cheekbones .3, wide wings .1, lips .25, wide mouth .3, big eyes .3, thin neck 1, lean face .1"),
    # Doña Chela at the petrol station (Dot in Maple Harbor): until 28 December only a simple figure of the street
    "dot": who(F, .30, .68, .48, 1.62, "cafe", "round .4, cheeks .2, cheekbones .2, wide mouth .3, big eyes .3, strong arms .25, bust .62, near bust .1, round bust .7, hips .1", smooth=16),
    # ---- Maple Harbor's own people where its drawings show somebody else than Puerto Colibrí's (28 December; heads after their film pictures)
    "mh_nina": who(F, .07, .30, .44, 1.67, "pale", "oval .4, young .1, cheekbones .3, narrow nose .3, wide mouth .3, big eyes .4, firm bust .52, near bust .15, round bust .9, thin arms .45, narrow shoulders .35", smooth=24),
    "mh_mia": who(F, .06, .34, .46, 1.64, "mx", "oval .4, cheekbones .35, cheeks .1, wide mouth .3, big eyes .4, firm bust .50, near bust .15, round bust .9, thin arms .3, narrow shoulders .25", smooth=24),
    "mh_ben": who(M, .06, .42, .58, 1.80, "dark", "oval .4, cheekbones .3, wide wings .1, lips .2, wide mouth .3, big eyes .3, trained .15"),
    "mh_chloe": who(F, .05, .28, .43, 1.67, "pale", "oval .5, young .2, cheekbones .3, narrow nose .35, wide mouth .3, big eyes .5, firm bust .52, near bust .15, round bust .9, thin arms .5, narrow shoulders .4", smooth=24),
    "mh_okafor": who(M, .42, .45, .52, 1.79, "dark", "oval .3, cheekbones .3, aged .2, broad nose .2, wide mouth .3, big eyes .2, big ears .1"),
    "mh_jessie": who(F, .10, .37, .48, 1.67, "pale", "oval .4, cheekbones .35, narrow nose .25, wide mouth .4, big eyes .4, firm bust .55, near bust .18, round bust .9, thin arms .2, narrow shoulders .2", smooth=24),
    "mh_patel": who(M, .52, .48, .46, 1.71, "mx", "oval .3, aged .35, broad nose .2, wide mouth .2, big ears .2, belly .12"),
    "mh_brooks": who(F, .20, .36, .48, 1.69, "dark", "oval .5, cheekbones .35, lips .2, wide mouth .3, big eyes .3, bust .55, near bust .15, round bust .8, thin arms .3, narrow shoulders .3", smooth=20),
    "mh_kate": who(F, .08, .32, .46, 1.69, "pale", "oval .5, cheekbones .3, narrow nose .3, wide mouth .3, big eyes .4, firm bust .50, near bust .15, round bust .9, thin arms .4, narrow shoulders .3", smooth=24),
    "mh_emma": who(F, .07, .34, .46, 1.67, "pale", "oval .5, cheekbones .3, narrow nose .3, lips .2, wide mouth .3, big eyes .5, firm bust .58, near bust .22, round bust .95, thin arms .3, narrow shoulders .25", smooth=24),
    "mh_tyler": who(M, .06, .41, .54, 1.81, "pale", "oval .3, narrow head .1, cheekbones .25, narrow nose .2, wide mouth .4, big eyes .3, trained .12"),
    "mh_cave_bram": who(M, .34, .70, .56, 1.58, "pale", "round .4, full face .3, cheeks .35, aged .15, broad nose .2, wide mouth .3, belly .28, neck .25, strong arms .2"),
    "mh_cave_fern": who(F, .06, .33, .46, 1.60, "mix", "oval .4, cheekbones .3, narrow nose .2, wide mouth .2, big eyes .4, firm bust .48, near bust .15, round bust .9, thin arms .35, narrow shoulders .3", smooth=24),
    "mh_lucy": who(F, .06, .33, .46, 1.68, "pale", "oval .5, cheekbones .3, narrow nose .3, wide mouth .4, big eyes .4, firm bust .54, near bust .18, round bust .9, thin arms .35, narrow shoulders .3", smooth=24),
    "mh_mrs_lee": who(F, .66, .40, .40, 1.57, "asia", "oval .4, aged .2, cheekbones .25, wide mouth .2, old bust .38, bust .14"),
    "mh_sophie": who(F, .12, .40, .46, 1.66, "pale", "oval .4, round .1, cheekbones .3, narrow nose .2, wide mouth .4, big eyes .4, firm bust .58, near bust .20, round bust .9, thin arms .2, narrow shoulders .2, hips .1", smooth=24),
    "mh_frank": who(M, .72, .58, .46, 1.72, "pale", "oval .2, round .15, aged .55, cheeks .2, long nose .2, wide mouth .2, big ears .3, belly .30, neck .15, double chin .1"),
    "mh_maggie": who(F, .46, .40, .46, 1.68, "pale", "oval .5, aged .1, cheekbones .35, wide mouth .3, big eyes .2, bust .50, near bust .1, round bust .6, thin arms .1", smooth=16),
    "mh_maren": who(F, .08, .37, .62, 1.71, "mix", "oval .45, cheekbones .35, wide mouth .3, big eyes .2, firm bust .46, near bust .15, round bust .9, thin arms .1", smooth=24),
    "vale": who(F, 0, .46, .5, 1.34, "mx", "round .35, cheeks .25, tip up .2, short nose .15, wide mouth .2, big eyes .35", kid=.95, baby=.06, ideal=0),
    "diego": who(M, 0, .40, .5, 1.45, "maya", "oval .3, cheekbones .1, short nose .1, wide mouth .25, big eyes .25, big ears .2", kid=.9, ideal=0),
    "santi": who(M, 0, .55, .5, 1.17, "mx", "round .5, cheeks .45, tip up .25, short nose .25, big eyes .45, big ears .15", kid=1, baby=.34, ideal=0),
}
for _k, _v in CAST.items(): _v["head"] = _k  # (heads/ID.npz, where there is one)
# ---- long loose hair (cast_hair.py): how many locks, how long hanging down, how thick (at the root, further down; m), how far it stands
# up at the root (`lift`), where the parting is (m to their left), how many of the front ones come over the shoulders (their left, their right),
# how free the ears are (left, right), and `extra`: single curls laid by hand
HAIR = {
    "mia": dict(locks=262, long=.530, thick=(.0036, .0092), lift=.40, rise=.30, mess=.046, part=.011, front=(.95, .10), tuck=(1, 1), open=(.040, .030), out=2.4, stiff=.026, uneven=.24, ears=(1, 1), nape=.026,
                extra=[(4, [(8, 76, 2), (12, 70, 12), (18, 58, 14), (20, 45, 12), (17, 32, 8), (18, 25, 7)])], free=[(-58, 52, 2.6, .29), (-50, 62, 2.0, .15), (63, 46, 1.9, .060)], **{"in": 1.7}),
    "marco": dict(kind="short", comb="curls", locks=430, top=.062, sides=.030, nape=.016, high=(.034, .030), side_high=.014, fringe=.30, mess=.5, thick=(.0024, .0044), uneven=.25, fade=.6),
    "marco_host": dict(kind="plait", over=1, locks=250, long=.47, thick=.0265, full=1.3, part=.004, up=-.005, back=-.008, dip=.42, over_ears=-.010, free=[(-62, 36, 1.7, .15), (62, 38, 1.7, .16)]),
    "aaron": dict(kind="short", comb="side", part=.030, flow=-1, locks=420, top=.066, sides=.020, nape=.010, high=(.030, .014), fringe=.0, mess=.25, thick=(.0024, .0040)),
}
# ---- clothes that are draped (cast_wear.py), in the order they are put on: garment, what is particular about it, "colour fabric [how thick
# its edges are, m] [fine: it has points enough]". Heights are on a body of 1.66 m
WHITE = "#e4e1da"; SEAT, TIGHT, CREW = "open", (1.366, 1.400, 1.424), (1.346, 1.386, 1.414)  # (where the neck's seam sits in front, beside, behind: an open shirt, a closed one, a T-shirt)
ARMS = dict(short=dict(sleeve=.68), long=dict(sleeve=2.04, cuff=1.90), rolled=dict(sleeve=1.42, cuff=1.17))
def shirt(c, arm="short", vee=1.285, gap=.046, kind="shirt", button="#cfc6b4", inside=True, waist=None, pockets=(), flap=False, pleats=(), press=None, on=("straps",), ys=None, low=None, soft=.22, puff=1.0, fab="linen", seat=None, **more):
    """A shirt with a collar, buttoned from `vee` down. `kind`: "camp" (an open collar with turned back fronts), "shirt", "polo", "closed"; `inside`: tucked in."""
    w = (waist or 1.0) if inside else None; low = low or ((w or .87) + .012); f = f"{c} {fab}"; how = dict(**ARMS[arm], vee=vee, gap=gap, seat=seat or ("close" if vee is None else SEAT), hem=.92 if inside else .855, waist=w, soft=soft, puff=puff, **more); top = vee or 1.332
    if press: how["press"] = press
    if not inside: how.setdefault("straight", .74)
    L = [("shirt", how, f + (" .0016" if arm == "short" else ""))]
    if pleats: L.append(("pleats", dict(xs=pleats, low=low), f + " fine"))
    L.append(("placket", dict(low=1.20 if kind == "polo" else low, **({} if vee else dict(top=1.332))), f + " fine"))
    if pockets: L.append(("pockets", dict(at=tuple(pockets), flap=flap), f + " fine"))
    ys = ys or ([top - .018, top - .052] if kind == "polo" else [y for y in (top - .015 - .082 * i for i in range(6)) if y > low + .02]); L.append(("buttons", dict(ys=tuple(round(y, 3) for y in ys), **(dict(xs=tuple([(0, round(y, 3)) for y in ys] + [(x, round(y + h / 2 - .024, 3)) for x, y, w_, h in pockets])) if flap else {})), f"{button} plain fine"))
    if kind == "camp": k = dict(notch=round(vee + .073, 3), stand=(0, .014, .024), wide=(.066, .052), tip=.080, slant=.40, lapel=(.036, .008))
    elif kind == "stand": k = dict(notch=round(vee + .052, 3), stand=(.021, .025, .030), wide=(.052, .044), tip=.060, slant=.06, lapel=None, close=.0040, tab=.020, hug=.9, on=(*on, "placket"))  # (a shirt's own: points on a stand whose round ends show in front)
    elif kind == "polo": k = dict(notch=1.336, stand=(.006, .015, .021), wide=(.050, .044), tip=.062, slant=.45, lapel=(.006, .003))
    elif vee is None: k = dict(notch=None, start=.004, stand=(.020, .027, .034), wide=(.052, .046), tip=.070, slant=.75, lapel=None)
    else: k = dict(notch=1.338, stand=(.010, .021, .029), wide=(.054, .047), tip=.074, slant=.50, lapel=(.013, .004))
    L.append(("collar", dict(dict(on=on), **k), f + " fine"))
    if arm != "short": L.append(("cuffs", dict(flat=True, cuff=1.90, wide=.060, room=.007) if arm == "long" else {}, f + (" fine" if arm == "long" else " .0014 fine")))
    return L
def put_in(L, at, *more):
    """`more` garments right after the one called `at`."""
    i = [n for n, *_ in L].index(at) + 1; return L[:i] + list(more) + L[i:]
def apron(c, y=1.055, hem=.60, side=.075, bib={}, fab="twill"): return ([("bib", bib, f"{c} {fab} .0018"), ("straps", {}, f"{c} {fab} fine")] if bib is not None else []) + [("skirt", dict(y=y, hem=hem), f"{c} {fab} .0018 fine"), ("sash", dict(y=y, side=side), f"{c} {fab} .0016 fine")]
def jacket(c, button=1.05, apart=.0, gap=.076, below=.035, lapel=.072, hem=.83, sleeve=1.93, fab="twill", ys=(1.045,), dark="#3a3a44", **more):
    """A blazer: the jacket and what is sewn on it."""
    return [("jacket", dict(sleeve=sleeve, hem=hem, button=button, gap=gap, apart=apart, below=below, **more), f"{c} {fab} .0022")], [("revers", dict(above=button + .015, lapel=(lapel, .004, .8)), f"{c} {fab} fine")] + ([("buttons", dict(of="jacket", ys=tuple(ys), edge=.013, r=.009), f"{dark} plain fine")] if ys else [])
def under(shirt_, jacket_): body, rest = jacket_; return shirt_[:1] + body + shirt_[1:] + rest
def top(c, fab="linen", **how): return [("shirt", dict(vee=None, hem=.92, waist=1.03, **how), f"{c} {fab} .0014")]
CHEST = ((.094, 1.165, .086, .098),); BOTH = ((.090, 1.160, .094, .104), (-.090, 1.160, .094, .104)); SHOWN = (.007, .078)
WEAR = {
    "mia": shirt("#d6cfc2", "rolled", vee=1.276, gap=.070, most=.058, seat="near", waist=1.055, soft=.09, puff=1.15, button="#cbbfa6", low=1.10, ys=(1.246,))[:-2] + apron("#2f3f37", bib=dict(top=1.293, w0=.116, w1=.150)) + [("collar", dict(notch=1.340, stand=(.019, .024, .029), wide=(.050, .043), tip=.053, slant=.10, lapel=None, close=.0040, tab=.020, hug=.9, lie=.0020, roll=.0022, on=("straps", "placket")), "#dad4c8 linen fine"), ("cuffs", {}, "#d6cfc2 linen .0014 fine")],
    "marco_host": [("shirt", dict(vee=None, square=(.086, 1.283), sleeve=.78, hem=.985, waist=1.03, soft=.15, puff=1.7, full=1.3), "#741f33 linen .0016"), ("gown", dict(y=1.045, hem=.20), "#1f4650 twill .0018"), ("sash", dict(y=1.035, side=.095), "#1f4650 twill .0016 fine")],
    "marco": shirt(WHITE, vee=1.262, gap=.056, kind="camp", pleats=(-.076, .076), pockets=((.112, 1.165, .078, .092),)) + apron("#232327", y=1.0, hem=.55, side=-.09, bib=None),
    # ---- behind a counter
    "chloe": [("shirt", dict(vee=1.225, gap=.034, seat=SEAT, sleeve=2.04, cuff=1.89, hem=.92, waist=1.04, soft=.08, puff=1.8), "#c98480 linen"), ("placket", dict(low=1.05, wide=.022), "#c98480 linen fine"), ("buttons", dict(ys=(1.20, 1.14, 1.08), r=.0045), "#b87874 plain fine"),
              ("band_collar", dict(notch=1.342, high=(.016, .026)), "#c98480 linen fine"), ("cuffs", dict(flat=True, cuff=1.89, wide=.045, room=.007), "#c98480 linen fine")],
    "okafor": under(shirt("#8aaedb", "long", vee=1.300, gap=.040, press=SHOWN, puff=.4), jacket("#dfdfdb", button=1.02, apart=.048, gap=.055, below=.02, lapel=.064, hem=.84, fab="linen", ys=(), soft=1.1, waist=.05)) + [("tails", dict(apart=.055), "#dfdfdb linen .0018"), ("pockets", dict(of="jacket", at=((.112, 1.160, .086, .100),), point=0), "#dfdfdb linen fine")],
    "aaron": put_in(shirt("#b4cde6", "long", vee=None, puff=.75, soft=.35), "buttons", ("tie", {}, "#22355a twill fine")),
    "gloria": shirt("#456fa8", vee=1.235, gap=.062, kind="camp", button="#33507f", pockets=((.098, 1.160, .088, .100),), waist=1.02),
    "olivia": under(top("#d9d0be", square=(.052, 1.205), sleeve=.5, press=(.007, .090)), jacket("#1f4653", button=1.02, apart=.036, gap=.070, below=.03, ys=())),
    "chuck": (lambda L, c: L[:1] + [("jacket", dict(bare=.150, hem=.91, button=1.0, apart=.052, gap=.040, below=.012, seat=(1.335, 1.384, 1.410), soft=1.8), f"{c} twill .0020")] + L[1:-1] + [("collar", dict(L[-1][1], on=("jacket",)), L[-1][2]), ("pockets", dict(of="jacket", at=((.118, 1.190, .076, .086), (-.118, 1.190, .076, .086), (.120, 1.030, .092, .112), (-.120, 1.030, .092, .112)), flap=True, puff=.006, point=.004), f"{c} twill fine")])(shirt("#ddd3bf", vee=1.262, gap=.056, kind="camp", inside=False, pleats=(-.036, .036)), "#525c3c"),
    "ben": shirt("#4f2c49", vee=1.288, gap=.030, kind="polo", button="#3c2038", inside=False),
    "walter": (lambda L, c: L[:1] + [("vest", dict(vee=1.200, gap=.060), f"{c} linen .0016")] + L[1:-2] + [("collar", dict(L[-2][1], on=("vest",)), L[-2][2]), L[-1], ("rims", dict(of="vest", wide=.022, which=("neck", "arms")), f"{c} rib fine")])(shirt(WHITE, "long", vee=1.300, gap=.038, press=(.007, .0, False)), "#4c1b22"),
    "priya": shirt("#b9463a", vee=1.235, gap=.056, kind="camp", waist=1.03),
    "kevin": under(put_in(shirt(WHITE, "long", vee=None, press=SHOWN, puff=.4), "buttons", ("tie", dict(low=1.08), "#cf9436 twill fine")), jacket("#22304d", button=1.06, ys=(1.055, .965), dark="#b08a48")),
    "nina": under(top(WHITE, scoop=(.074, 1.275), sleeve=.5, press=SHOWN), jacket("#263857", button=1.055, gap=.070, ys=(1.045,), dark="#1c2a44")),
    "jake": shirt("#1d5560", vee=1.288, gap=.030, kind="polo", button="#163f48"),
    "tienda": shirt("#a82a22", vee=1.288, gap=.030, kind="polo", button="#8a211b"),
    "reyes": shirt("#27354f", vee=1.285, gap=.046, button="#1d273c", pockets=BOTH, flap=True, fab="twill"),
    "marcus": [("shirt", dict(vee=1.262, gap=.052, seat=(1.340, 1.384, 1.408), sleeve=.80, hem=.92, waist=1.03, soft=.13, puff=1.6, full=1.25), "#b5432f linen .0016")] + apron("#cf9a30", y=1.03, hem=.52, bib=dict(low=1.03, top=1.262, w0=.120, w1=.158)) + [("gown", dict(y=1.02, hem=.20), "#6b2029 twill .0018")],
    "whitaker": [("shirt", dict(vee=None, seat="close", sleeve=1.42, cuff=1.17, hem=.855, soft=.6, puff=.9, straight=.70), WHITE + " twill .0018"), ("pockets", dict(at=((.004, 1.105, .165, .440),), point=0), WHITE + " twill fine"), ("buttons", dict(ys=(), xs=tuple((x, y) for x in (-.060, .068) for y in (1.290, 1.205, 1.120, 1.035)), r=.008), "#cfccc4 plain fine"), ("band_collar", dict(high=(.028, .036), apart=.008), WHITE + " twill fine"), ("cuffs", {}, WHITE + " twill .0014 fine")] + apron("#dcdad4", y=1.0, hem=.52, side=-.09, bib=None),
    # ---- at desks and tables
    "brooks": under(top("#d9d4ca", scoop=(.080, 1.320), sleeve=.5, press=(.007, .085)), jacket("#26344f", button=1.02, apart=.040, gap=.060, below=.03, ys=())),
    "greg": shirt("#727b6d", "rolled", vee=1.282, gap=.048, button="#c5beb0", pockets=CHEST),
    "kate": shirt("#4f74b8", "rolled", vee=1.248, gap=.058, button="#3a5890", waist=1.03),
    "paul": shirt("#743c24", "rolled", vee=1.290, gap=.044, button="#d8cdb8", pockets=CHEST),
    "emily": shirt("#bb7b27", "rolled", vee=1.250, gap=.056, button="#a56c22", waist=1.03),
    "sam": shirt("#2c4e70", "rolled", vee=1.232, gap=.056, button="#d8d2c4", pockets=CHEST),
    "emma": [("shirt", dict(vee=None, square=(.30, 1.238, 1.205), bare=.158, hem=.985, waist=1.04, soft=.10, full=.5), "#8c1c2b linen .0014"), ("cords", dict(x=.088, top=1.236, low=1.20), "#8c1c2b linen fine"), ("gown", dict(y=1.05, hem=.42, flare=.05), "#8c1c2b linen .0016")],
    # ---- standing
    "jessie": [("shirt", dict(vee=None, scoop=(.076, 1.300), sleeve=.66, hem=.92, waist=1.045, soft=.2), "#242328 linen .0014")] + apron("#8c2653", y=1.045, hem=.52, bib=dict(top=1.262, w0=.112, w1=.146)) + [("rims", dict(of="shirt", wide=.012, which=("neck",)), "#242328 rib fine")],
    "harold": put_in(shirt("#294470", "long", vee=None, button="#c0c4ca", pockets=BOTH, flap=True, fab="twill"), "buttons", ("tie", {}, "#1b1e26 twill fine")),
    "denise": shirt("#658dc4", vee=1.255, gap=.058, kind="camp", button="#466698", pockets=((.096, 1.160, .088, .100),), waist=1.02),
    "diaz": put_in(shirt("#96b0e6", puff=1.4, full=.5, vee=1.312, gap=.066, most=.056, seat="near", kind="stand", button="#d9dde2", pockets=((.097, 1.214, .096, .112), (-.097, 1.214, .096, .112)), fab="twill", waist=1.02, ys=(1.301, 1.222, 1.143, 1.064)), "collar", ("boards", {}, "#1d2234 twill fine")),
    "grant": shirt("#dddcd8", vee=1.285, gap=.046, button="#bfbdb6", pockets=BOTH, flap=True, fab="twill"),
    "rita": shirt("#ffffff", vee=1.240, gap=.054, kind="camp", button="#e8ddc8", waist=1.02),
    "patel": shirt("#d6cbb3", vee=1.262, gap=.056, kind="camp", inside=False, pleats=(-.072, .072), pockets=((.098, 1.160, .088, .098), (-.098, 1.160, .088, .098))),
    "dan": shirt("#9ab7da", "rolled", vee=1.285, gap=.046, button="#ddd8cc", pockets=CHEST),
    "nora": shirt("#934229", "rolled", vee=1.236, gap=.056, button="#7f3722", waist=1.03),
    "maria": shirt("#c68f33", "rolled", vee=1.245, gap=.056, button="#a9782a", waist=1.03),
    "vanessa": under(top("#232327", square=(.078, 1.262), sleeve=.4, press=(.007, .085)), jacket("#a92e23", button=1.02, apart=.038, gap=.066, below=.03, ys=())),
    "russo": [("shirt", dict(vee=None, seat="close", sleeve=1.42, cuff=1.17, hem=.90, waist=1.055, soft=.4, puff=.9), "#dedad0 twill .0016"), ("pockets", dict(at=((.004, 1.200, .160, .270),), point=0), "#dedad0 twill fine"), ("buttons", dict(ys=(), xs=((-.056, 1.312), (.062, 1.312)), r=.008), "#cfccc4 plain fine")] + apron("#22304d", bib=dict(top=1.262, w0=.108)) + [("band_collar", dict(high=(.026, .034), apart=.008), "#dedad0 twill fine"), ("cuffs", {}, "#dedad0 twill .0014 fine")],
    "carter": under([("shirt", dict(vee=1.235, gap=.060, seat=(1.345, 1.388, 1.412), hem=.90, sleeve=.6, soft=.3, press=(.007, .085)), "#22395c linen .0016")], jacket("#dfdfdb", button=1.02, apart=.046, gap=.060, below=.02, lapel=.062, hem=.84, fab="linen", ys=(), soft=1.1, waist=.10)) + [("tails", dict(apart=.055), "#dfdfdb linen .0018"), ("pockets", dict(of="jacket", at=((.110, 1.155, .082, .096),), point=0), "#dfdfdb linen fine")],
    "jordan": [("shirt", dict(vee=None, scoop=(.082, 1.258, .075), bare=.112, hem=.90, waist=None, soft=.15, full=.4, ease=-.002, straight=.12), "#1c5260 linen .0012"), ("rims", dict(of="shirt", wide=.009, thick=.0012, which=("neck", "arms")), "#1c5260 rib fine")],
    "tyler": [("shirt", dict(vee=None, seat=(1.340, 1.384, 1.410), sleeve=.5, hem=.88, soft=.2, press=(.007, .085)), "#414a2d linen .0014"), ("jacket", dict(sleeve=1.42, cuff=None, hem=.90, button=1.05, apart=.052, gap=.030, below=.012, seat=(1.342, 1.386, 1.411), soft=.6, puff=1.1), "#cbbfa6 linen .0018"), ("rims", dict(of="shirt", wide=.016, which=("neck",)), "#414a2d rib fine"),
              ("collar", dict(of="jacket", notch=1.338, above=1.05, stand=(.008, .016, .022), wide=(.058, .050), tip=.076, slant=.45, lapel=(.012, .004), clear=("shirt",)), "#cbbfa6 linen fine"), ("pockets", dict(of="jacket", at=((.112, 1.165, .084, .098), (-.112, 1.165, .084, .098))), "#cbbfa6 linen fine")],
    "aduana": shirt("#2f4260", vee=1.262, gap=.054, kind="camp", button="#22304a", pockets=BOTH, flap=True, fab="twill", waist=1.02),
    "memo": shirt("#d3c6aa", vee=1.262, gap=.056, kind="camp", inside=False, pleats=(-.072, .072)),
}
