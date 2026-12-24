"""What is different from body to body among the people one talks to indoors (cast.py): sex, age (0 to 1: twenty-five to
ninety), weight and muscle (0 to 1), height in metres, where the family comes from, and `d`: MakeHuman's own shape targets.
After their portraits (public/scenes-es/ref/cast/<id>.webp). Skin, hair and clothes are in src/game/real/cast/people.ts."""
RACE = dict(mx=dict(caucasian=.42, asian=.30, african=.28), mix=dict(caucasian=.55, asian=.24, african=.21), pale=dict(caucasian=.86, asian=.10, african=.04), dark=dict(caucasian=.22, asian=.16, african=.62), cafe=dict(caucasian=.40, asian=.20, african=.40), maya=dict(caucasian=.30, asian=.48, african=.22))
M, F = "male", "female"
CAST = {
    "mia": dict(sex=F, old=.05, weight=.40, muscle=.52, tall=1.65, race="cafe", d={
        "head/head-oval": .5, "head/head-age-decr": .3, "cheek/l-cheek-bones-incr": .4, "cheek/l-cheek-volume-incr": .15, "chin/chin-width-decr": .25, "chin/chin-height-decr": .25, "nose/nose-scale-horiz-decr": .45, "nose/nose-width3-decr": .3, "nose/nose-point-width-decr": .25, "nose/nose-scale-vert-decr": .15,
        "mouth/mouth-upperlip-volume-incr": .25, "mouth/mouth-lowerlip-volume-incr": .25, "mouth/mouth-scale-horiz-incr": .45, "eyes/l-eye-scale-incr": .55, "eyes/l-eye-corner2-up": .4}),
}
