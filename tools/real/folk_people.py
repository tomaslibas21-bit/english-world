"""Who the townspeople are: each one's body, face, hair and clothes in a few lines (folk.py makes them, all by one method). Colours are only
what they wear by themselves: rooms and streets give the same people others (`wear` in folk.ts).
`says`: what is particular about a face, in words with how much of it; SHAPES: which of MakeHuman's shapes a word stands for, SIZES: what it
means in millimetres (face_shape.py), for each whole 1 of it."""
RACE = dict(mx=dict(caucasian=.42, asian=.30, african=.28), mix=dict(caucasian=.55, asian=.24, african=.21), pale=dict(caucasian=.86, asian=.10, african=.04), dark=dict(caucasian=.22, asian=.16, african=.62), cafe=dict(caucasian=.40, asian=.20, african=.40), maya=dict(caucasian=.30, asian=.48, african=.22))
SHAPES = {k.strip(): v.split() for k, v in (l.split(":") for l in """
oval: head/head-oval
round: head/head-round
square: head/head-square
long face: head/head-rectangular
heart: head/head-invertedtriangular
full face: head/head-fat-incr
lean face: head/head-fat-decr
young: head/head-age-decr
aged: head/head-age-incr
cheekbones: cheek/l-cheek-bones-incr
cheeks: cheek/l-cheek-volume-incr
flat cheeks: cheek/l-cheek-volume-decr
double chin: neck/neck-double-incr
broad nose: nose/nose-scale-horiz-incr
fine tip: nose/nose-point-width-decr
round tip: nose/nose-point-width-incr
hooked: nose/nose-hump-incr
lips: mouth/mouth-upperlip-volume-incr mouth/mouth-lowerlip-volume-incr
bags: eyes/l-eye-bag-incr
big ears: ears/l-ear-scale-incr
belly: stomach/stomach-pregnant-incr
hips: hip/hip-scale-horiz-incr
trained: torso/torso-vshape-incr
strong arms: arms/l-upperarm-fat-incr
full bust: breast/female-young-averagemuscle-averageweight-maxcup-maxfirmness
firm bust: breast/female-young-averagemuscle-averageweight-averagecup-maxfirmness
""".strip().split("\n"))}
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
wide chin: chin_w 14
narrow chin: chin_w -8 jaw_w -3
short chin: mouth_chin -7
long chin: mouth_chin 8
strong chin: chin_out 5 chin_w 4
narrow nose: nose_w -5
broad nose: nose_w 7
tip up: nose_tip 3
long nose: eye_nose 7
short nose: eye_nose -6
lips: lip_up 3.4 lip_low 3.6
thin lips: lip_up -4 lip_low -4
wide mouth: mouth_w 7
small mouth: mouth_w -6
big eyes: eye_len 4 eye_open 1.8
small eyes: eye_len -4 eye_open -2.4
eyes up: eye_tilt 5
eyes down: eye_tilt -8
""".strip().split("\n"))}
def words(says):
    d, more = {}, {}
    for w in filter(None, (x.strip() for x in says.split(","))):
        k, v = w.rsplit(" ", 1); v = float(v)
        for t in SHAPES.get(k, []): d[t] = d.get(t, 0) + v * (.6 if k in SIZES else 1)
        for t, mm in SIZES.get(k, {}).items(): more[t] = more.get(t, 0) + mm * v
    return d, more
M, F = "male", "female"
def who(sex, old, weight, tall, race, skin, says, hair, colour, top, bottom, shoes, extra=(), muscle=.5, **more):
    """`hair`: a cut (folk_hair.py) with what is particular; `top`, `bottom`, `shoes`: (recipe, colour, ...) for folk.py's DRESS."""
    d, m = words(says); return dict(sex=sex, old=old, weight=weight, muscle=muscle, tall=tall, race=RACE[race], skin=skin, d=d, face=dict(more=m), hair=dict(hair, colour=colour), top=top, bottom=bottom, shoes=shoes, extra=list(extra), **more)
H = lambda cut, **k: dict(cut=cut, **k)
FOLK = {
    # ---- young women
    "ana": who(F, .10, .46, 1.62, "mx", "#b07a52", "oval .4, cheekbones .3, lips .35, big eyes .5", H("wavy", part=.016), "#2b1d16", ("dress", "#f2c14e", dict(hem=.36)), None, ("sandal", "#c9a27a"), ["earrings"]),
    "sophie": who(F, .06, .42, 1.65, "maya", "#ae744c", "oval .3, lips .4, cheekbones .5, eyes up .4, short nose .3", H("tail", curl=(.004, .10)), "#1f1a17", ("tank", "#3f7f83"), ("trousers", "#f3e9da", dict(wide=1.2, low=.10)), ("sandal", "#d8b98a"), ["earrings"]),
    "lucy": who(F, .10, .40, 1.67, "pale", "#dcb08c", "heart .3, oval .3, narrow nose .4, big eyes .5, wide mouth .3", H("bob", part=-.016), "#5a3a24", ("tee", "#e2592c", dict(ease=.6)), ("trousers", "#4a6a8c", dict(wide=.7, taper=.86)), ("flat", "#c9a27a"), ["earrings"]),
    "ines": who(F, .18, .50, 1.70, "dark", "#7a5238", "oval .3, lips .5, cheekbones .4, broad nose .3", H("curls", locks=130, long=.24, curl=(.0075, .046), clear=1), "#17120f", ("dress", "#d8447a", dict(hem=.33, flare=1.2)), None, ("sandal", "#b98a5a"), ["earrings"]),
    "pili": who(F, .36, .58, 1.60, "mix", "#c68e63", "round .4, cheeks .2, big eyes .3, short nose .3", H("bun", part=0.), "#3b2618", ("blouse", "#e9f0ea"), ("skirt", "#b5442f", dict(hem=.35)), ("flat", "#6b4a32"), ["earrings"]),
    "surf": who(F, .05, .42, 1.68, "mx", "#a06a42", "oval .3, cheekbones .5, wide mouth .4", H("braid", long=.24), "#3a2a1f", ("tee", "#ee5f38", dict(ease=.35, sleeve=.5)), ("shorts", "#17708a"), None, ["earrings"], muscle=.7),
    "itzel": who(F, .08, .44, 1.58, "maya", "#a8714a", "round .3, cheekbones .5, eyes up .6, lips .3, firm bust .5, full bust .42", H("long", part=.0, long=.40), "#15100d", ("blouse", "#f6f1e6"), ("trousers", "#6e7f5c", dict(wide=1.1, low=.10)), ("sandal", "#8a5f3c"), ["earrings"]),
    "vera": who(F, .14, .48, 1.72, "cafe", "#8c5a3a", "long face .3, lips .4, narrow nose .2, big eyes .4", H("mane", long=.15), "#1a130f", ("shirt", "#dfe6ea", dict(vee=.16)), ("trousers", "#2f3a48", dict(wide=.9)), ("sneaker", "#efece4"), ["earrings"]),
    # ---- older women
    "maggie": who(F, .78, .50, 1.63, "pale", "#d6a988", "oval .3, aged .3, thin lips .3, narrow nose .2", H("pixie", part=-.02), "#cfc7bf", ("tee", "#5570a4", dict(ease=.9)), ("trousers", "#ece0cc", dict(wide=1.1)), ("loafer", "#8a6a4a"), ["glasses", "earrings"], age=.7),
    "dot": who(F, .50, .68, 1.60, "mx", "#aa754c", "round .5, cheeks .5, full face .3, double chin .2, wide mouth .3", H("curls", locks=150, long=.150, curl=(.0062, .040), wide=.9), "#5e2a1c", ("tee", "#b2332c", dict(ease=1.0, hem=-.05)), ("trousers", "#2f4656", dict(wide=1.1)), ("sneaker", "#e8e2d6"), ["earrings"], age=.3),
    "mrs_lee": who(F, .74, .62, 1.55, "maya", "#a2724a", "round .6, cheeks .4, aged .2, short nose .2", H("bun", part=0., big=.026), "#8a847c", ("tee", "#7a9459", dict(ease=.9)), ("skirt", "#4d5a48", dict(hem=.32)), ("flat", "#3a2f28"), [("apron", "#cf552d"), "glasses", "earrings"], age=.65),
    "rosa": who(F, .88, .52, 1.52, "maya", "#a8734b", "aged .5, round .3, cheekbones .3, broad nose .2", H("braids", long=.26, part=0.), "#d8d2ca", ("huipil", "#f6f1e8"), ("skirt", "#c2306a", dict(hem=.24, flare=.8)), ("flat", "#6b4a32"), [("shawl", "#e9a93a"), "glasses", "earrings"], age=.95),
    "tona": who(F, .95, .64, 1.50, "maya", "#9c6a4e", "round .5, aged .6, cheeks .3, broad nose .3", H("bun", part=0., big=.024), "#e2ddd6", ("huipil", "#c894ae"), ("skirt", "#4b2a47", dict(hem=.28, flare=.9)), ("flat", "#2f2622"), [("shawl", "#60498d"), "earrings"], age=1.),
    # ---- young men
    "luis": who(M, .13, .44, 1.76, "mx", "#a0694a", "long face .3, strong chin .3, big eyes .3", H("side", part=.022), "#1c1714", ("tee", "#f1ece0", dict(ease=.9)), ("trousers", "#35506e", dict(wide=.8, taper=.95)), ("sneaker", "#e6e0d4"), muscle=.62, stubble=.45),
    "mark": who(M, .22, .56, 1.78, "mix", "#bd855a", "square .4, wide chin .2, big eyes .2", H("short"), "#2a1f18", ("tee", "#d8562f", dict(ease=1.0)), ("shorts", "#4a5a6a"), ("sneaker", "#3a4048"), muscle=.66, beard=.85, calm={"mouth-corner-puller": .74, "eye-left-slit": .26, "eye-right-slit": .26, "eyebrows-left-up": .26, "eyebrows-right-up": .26, "eyebrows-left-inner-up": .14, "eyebrows-right-inner-up": .14}),  # (he smiles, with his eyes too)
    "rene": who(M, .28, .56, 1.74, "dark", "#6e4630", "broad nose .4, lips .4, square .2", H("crop"), "#15110f", ("shirt", "#f3e2b8", dict(vee=.15)), ("trousers", "#5c5648", dict(wide=1.0)), ("loafer", "#5a3f2a"), muscle=.6, beard=.9),
    "gael": who(M, .05, .40, 1.80, "pale", "#d9a783", "long face .4, strong chin .3, narrow nose .2, wide mouth .3", H("mane", long=.13, locks=100), "#8a6236", ("tee", "#2a8f9d", dict(ease=.8)), ("shorts", "#e0a13a", dict(wide=1.3)), ("sandal", "#4a3a2c"), muscle=.70, stubble=.5),
    "teo": who(M, .08, .42, 1.72, "maya", "#a4704a", "oval .3, cheekbones .4, lips .2, big ears .2", H("curly"), "#17110e", ("tee", "#7d9a6a", dict(ease=1.0)), ("trousers", "#c4b08a", dict(wide=1.0)), ("sneaker", "#f0ede6"), muscle=.56),
    # ---- older men
    "beto": who(M, .55, .64, 1.70, "mx", "#a56d4a", "square .3, aged .2, broad nose .2, full face .2", H("side", part=-.02), "#5b534b", ("shirt", "#7fa9a4", dict(vee=.10)), ("trousers", "#4f4034", dict(wide=1.1)), ("loafer", "#3a2a1f"), [("moustache", "#4a433c")], muscle=.52, age=.45),
    "frank": who(M, .90, .50, 1.69, "pale", "#d3a07c", "long nose .4, hooked .3, big ears .4, aged .4, thin lips .3", H("fringe"), "#e2ddd5", ("shirt", "#a9bda4", dict(vee=.10)), ("trousers", "#6b6455", dict(wide=1.1)), ("loafer", "#4a3626"), ["glasses", ("moustache", "#e6e1d9")], muscle=.4, age=.9),
    "st_polo": who(M, .42, .68, 1.70, "maya", "#a06b45", "round .5, full face .3, broad nose .3, belly .25", H("short"), "#241c18", ("tee", "#e07a47", dict(ease=1.0)), ("trousers", "#364c52", dict(wide=1.1)), ("sneaker", "#5a4030"), [("moustache", "#1f1a17"), ("apron", "#257c75")], muscle=.52, age=.3),
    "vinnie": who(M, .74, .66, 1.68, "mx", "#b9805a", "round .3, aged .3, broad nose .2, belly .2", H("fringe"), "#a8a49c", ("shirt", "#e3ae22", dict(vee=.10)), ("trousers", "#2c4a56", dict(wide=1.1)), ("loafer", "#3a2a20"), [("cap", "#5a6a38"), ("moustache", "#b4afa6")], muscle=.42, age=.7),
    # ---- the trio under the kiosk's roof (band.ts)
    "chema": who(M, .58, .66, 1.69, "mx", "#9c6844", "round .4, broad nose .4, belly .12, aged .2", H("short"), "#6b645c", ("shirt", "#f6f2e8", dict(vee=.08, ease=.8)), ("trousers", "#26282c", dict(wide=1.0)), ("loafer", "#2a1c14"), [("hat", "#e6d6ae"), ("moustache", "#4a433c")], age=.5),
    "nacho": who(M, .85, .46, 1.67, "mx", "#a8734c", "long face .3, hooked .3, big ears .4, lean face .4, aged .4", H("fringe"), "#ddd8d0", ("shirt", "#f6f2e8", dict(vee=.08, ease=.8)), ("trousers", "#26282c", dict(wide=1.0)), ("loafer", "#3a2618"), [("hat", "#e9dcb8"), ("moustache", "#e2ddd5")], muscle=.44, age=.9),
    "kiko": who(M, .20, .50, 1.77, "dark", "#6f4731", "broad nose .4, lips .4, long face .2", H("crop"), "#15110f", ("shirt", "#f6f2e8", dict(vee=.08, ease=.8)), ("trousers", "#26282c", dict(wide=.95)), ("loafer", "#2a1c14"), [("hat", "#e2cf9e")], muscle=.62, beard=.8),
}
# Whose face after which photo-like portrait (folk_heads.py; `guest0` … `guest9` are invented people): one of them, or a second one laid over it (`mix`: how much of it is in the skin,
# `shape`: in the bones, else as much). `tone`: the skin's colour, else the portrait's own; `calm`: how much of what is redder than the rest goes; `bald`: no hair on the forehead's
# upper part; `lip`: whose moustache, in which colour; `eyes`: the iris.
FACES = dict(
    sophie=dict(of="guest0", tone="#c18a63"), ines=dict(of="guest2"), rosa=dict(of="guest1"), luis=dict(of="guest5"), gael=dict(of="guest7", calm=.5, eyes="#434f55"), rene=dict(of="guest8"), beto=dict(of="guest6"),
    ana=dict(of="guest0", mix=("guest2", .40), tone="#b07a52"), pili=dict(of="guest4", mix=("guest3", .35), tone="#c68e63"), itzel=dict(of="guest0", mix=("guest4", .35), shape=.50, tone="#a8714a"),
    lucy=dict(of="guest3", mix=("guest0", .50), tone="#d9ac88", eyes="#4a4930"), surf=dict(of="guest2", mix=("guest0", .50), tone="#a06a42"), vera=dict(of="guest2", mix=("guest3", .45), tone="#8c5a3a"),
    dot=dict(of="guest4", tone="#aa754c"), maggie=dict(of="guest3", mix=("guest1", .42), eyes="#404b50"), mrs_lee=dict(of="guest1", mix=("guest4", .40), tone="#a2724a"), tona=dict(of="guest1", mix=("guest2", .32), tone="#9c6a4e"),
    teo=dict(of="guest5", mix=("guest8", .35), tone="#a4704a"), mark=dict(of="guest5", mix=("guest7", .45), tone="#bd855a"), kiko=dict(of="guest8", mix=("guest5", .40), tone="#6f4731"),
    st_polo=dict(of="guest5", mix=("guest6", .14), shape=.55, tone="#a06b45", lip=("guest6", "#3b3029")), chema=dict(of="guest6", mix=("guest8", .38), tone="#9c6844"), vinnie=dict(of="guest9", mix=("guest1", .42), tone="#b9805a", lip=("guest6", "#bdb6aa")), nacho=dict(of="guest9", lip=("guest6", "#ddd6cc")), frank=dict(of="guest9", mix=("guest3", .36), tone="#d3a07c", bald=1, eyes="#404b50", lip=("guest6", "#dcd6cc")),
)
for k_, v_ in FACES.items():
    FOLK[k_]["head"] = v_
    if v_["of"] == "guest6" or "lip" in v_: FOLK[k_]["extra"] = [e for e in FOLK[k_]["extra"] if (e[0] if isinstance(e, tuple) else e) != "moustache"]  # (he has his own)
    if "eyes" in v_: FOLK[k_]["eyes"] = v_["eyes"]
