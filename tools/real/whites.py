"""The white of the eyes, inner and outer half, and the iris: ours in the talk's picture against the photograph's.
  whites.py ID:SHOT ...            only shows them (k/SHOT.jpg, photo/ID/talk.png in the folder it is started in; num.py lies there too)
  whites.py ID:SHOT ... --write    and writes into people.ts by how much light on the white has to change (`whites`: right eye inner, outer, left eye inner, outer, and how red)"""
import json, os, re, sys
import cv2, numpy as np, mediapipe as mp
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from film import unfilm
src = open('num.py').read(); exec(src[src.index('M=mp.'):src.index('who=')])
E1 = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]; E2 = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]; HERE = os.path.dirname(os.path.abspath(__file__)); PEOPLE = os.path.join(HERE, "../../src/game/real/cast/people.ts")
for a in [v for v in sys.argv[1:] if ":" in v]:
    who, shot = a.split(':'); O = cv2.imread(f'k/{shot}.jpg'); P = cv2.imread(f'photo/{who}/talk.png')[:, :, :3]; o = []
    for I in (O, P):
        L = marks(I); z = 4; J = cv2.resize(I, None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC).astype(np.float32); g = J.mean(-1); r = {}
        for n, E, c, inn in (('L', E1, 468, 133), ('R', E2, 473, 362)):
            m = np.zeros(J.shape[:2], np.uint8); cv2.fillPoly(m, [(L[E] * z).astype(np.int32)], 1); m = cv2.erode(m, np.ones((5, 5))); rr = np.mean([np.linalg.norm(L[c + i] - L[c]) for i in (1, 3)]) * z; yy, xx = np.mgrid[0:J.shape[0], 0:J.shape[1]]; d = np.hypot(xx - L[c][0] * z, yy - L[c][1] * z) / rr; w = (m > 0) & (d > 1.18); s = np.sign(L[inn][0] - L[c][0])
            for h, q in (('inner', w & ((xx - L[c][0] * z) * s > 0)), ('outer', w & ((xx - L[c][0] * z) * s < 0))):
                if q.sum() < 60: continue
                v = J[q]; b = v[g[q] > np.percentile(g[q], 55)]; r[n + h] = np.median(b, 0)[::-1].astype(int)
            q = (m > 0) & (d < .9); r[n + 'iris'] = np.percentile(J[q], [20, 50, 75], axis=0)[:, ::-1].astype(int).tolist()
        o.append(r)
    print(who); [print('  ', k, 'ours', o[0].get(k), 'photo', o[1].get(k)) for k in o[1]]
    if "--write" not in sys.argv: continue
    ev = json.load(open(f'gb/{who}.json'))["ev"]; light = lambda c: float(unfilm(np.array(c, float)[None] / 255., ev)[0] @ [.21, .72, .07]); s = open(PEOPLE).read(); i = s.index(f'\n  {who}: {{'); j = s.index('lit: true', i); assert j - i < 700; old = re.match(r'lit: true, whites: \[([^\]]*)\]', s[j:]); was = [float(v) for v in old[1].split(',')] if old else [1.] * 4; new = []
    # (never lighter than ours were: white that shines makes eyes stare. And both halves of an eye stay within reach of each other)
    for q, k in enumerate(('Linner', 'Louter', 'Rinner', 'Router')): new.append(was[q] if o[0].get(k) is None or o[1].get(k) is None else was[q] * light(o[1][k]) / max(light(o[0][k]), 1e-5))
    new = [float(np.clip(v, .38, 1.5)) for v in new]; new = [max(v, .55 * max(new[q ^ 1], .1)) for q, v in enumerate(new)]
    # (and how red it is: the less green the photograph has, the more)
    gr = lambda c: (lambda v: v[1] / max(v[0], 1e-6))(unfilm(np.array(c, float)[None] / 255., ev)[0]); both = [k for k in ('Linner', 'Louter', 'Rinner', 'Router') if o[0].get(k) is not None and o[1].get(k) is not None]; red = float(np.median([gr(o[1][k]) / max(gr(o[0][k]), 1e-4) for k in both])) if both else 1.; new.append(float(np.clip(1 - (1 - (was[4] if len(was) > 4 else 0.)) * red, 0, .24)))
    t = 'lit: true, whites: [' + ', '.join(f'{v:.2f}' for v in new) + ']'; s = s[:j] + t + s[j + (old.end() if old else len('lit: true')):]; open(PEOPLE + '.new', 'w').write(s); os.replace(PEOPLE + '.new', PEOPLE); print('   whites', new)
