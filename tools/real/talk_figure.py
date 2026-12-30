#!/usr/bin/env python3
"""A fuller figure in the picture a talk film begins with (the owner, 29 December: most women's chests came out flat, twenty younger ones get new films). For grown women only, always clothed, natural and modest.
    python3 talk_figure.py NAME IN.jpg OUT.jpg [c=… h=… y=… m=…]      NAME: one of WHO, or anybody with numbers of her own (dots of a picture 720 wide: the chest's middle, half its width, how high the bust lies; m: how much larger)
IN.jpg: the woman's upright picture before a flat green or blue ground, in clothes of a fitted cut (asked for in Google Flow, Nano Banana 3: the picture model changes a cut, but gives the same figure back when it is asked for a fuller one).
Two soft lenses let the chest come forward, the cloth's own weave and buttons grow with it, the outline goes out over the arms; the waist is a little slimmer, soft light and shade follow the form. `fix`: small folds at the ends of seams that
would look like something else: there the cloth goes on smoothly. The clips made from such a picture keep the figure by themselves, so nothing in a clip is changed afterwards. (Bending finished clips looked bad: "That's really bad".)
Needs numpy, opencv."""
import sys, ast
import numpy as np, cv2
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
D = dict(p=8.5, dx=8.6, bridge=.62, loose=.62, full=.85, drape=17., side=6.6, inner=8.0, up=13.0, down=6.8, out=15.2, waist=0., waist_y=15., strength=1.4, low=6.5, half=14.8, amb=.42, lean=0., ao=.10)
def maps(shape, c, h, y, **k):
    """c, h, y: the chest's middle, half its width and how high the bust lies, dots of the picture. -> R (how much lighter, linear), dx, dy (how far the cloth moves in the picture, dots)"""
    q = dict(D, **k); s = h / 14.8; hh, w = shape[:2]; Y, X = np.mgrid[0:hh, 0:w].astype(np.float32); x = (X - c) / s; v = (Y - y) / s; x = x - q["lean"] * v
    ax = np.abs(x); sg = np.sign(x)
    # its height over the ribs, cm: two round forms, long and soft above, round below; over them the cloth, that bridges the middle and hangs from them down to the waist
    o = ax - q["dx"]; f = lambda x_, y_: np.clip(1 - (np.where(x_ > 0, x_ / q["side"], x_ / q["inner"])) ** 2 - (np.where(y_ < 0, y_ / q["up"], y_ / q["down"])) ** 2, 0, 1) ** q["full"]
    b = q["p"] * f(o, v); br = q["bridge"]; hx = np.where(o > 0, np.clip(1 - (o / (q["side"] * 1.15)) ** 2, 0, 1), br + (1 - br) * np.clip(1 - (o / q["dx"]) ** 2, 0, 1)); hang = np.where(v < 0, np.clip(1 + v / (q["up"] * 1.02), 0, 1) ** 1.25, np.clip(1 - v / q["drape"], 0, 1) ** 1.35); c_ = q["p"] * q["loose"] * hang * hx
    soft = .55; z = soft * np.logaddexp(b / soft, c_ / soft) - soft * np.log(2.) * np.exp(-np.maximum(b, c_)); z = cv2.GaussianBlur(z.astype(np.float32), (0, 0), .62 * s)
    gy, gx = np.gradient(z); gx, gy = gx, gy  # (cm a dot; the slope is that times dots a cm)
    sx, sy = gx * s, gy * s
    # the ribs under it: an oval
    a, b = q["half"] + 1.2, 10.5; t = np.clip(x / a, -.97, .97); bz = b * np.sqrt(1 - t * t); bs = -b * t / (a * np.sqrt(1 - t * t))
    def light(px, py):
        n = np.stack([-px, py, np.ones_like(px)], -1)  # (y up: a surface that comes forward further down looks up)
        n = np.stack([-px, -(-py), np.ones_like(px)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); L = np.array([.10, .62, .78]); L /= np.linalg.norm(L); d = np.clip((n @ L + .22) / 1.22, 0, 1); sky = .5 + .5 * n[..., 1]; return q["amb"] * (.55 + .75 * sky) + .78 * d
    R = light(bs + sx, sy) / light(bs, np.zeros_like(sy)); rr = np.sqrt(np.where(o > 0, o / q["side"], o / q["inner"]) ** 2 + (np.maximum(v, 0) / q["down"]) ** 2); occ = q["ao"] * np.exp(-((rr - 1.06) / .26) ** 2) * smooth(0., 4., v); R = R * (1 - occ)
    edge = (1 - smooth(q["out"] - 1.8, q["out"] + .6, ax)) * smooth(-q["up"] - 3, -q["up"] + 3, v) * (1 - smooth(q["drape"] - 3, q["drape"] + 3, v)); R = np.exp(np.log(np.maximum(R, .05)) * edge * q["strength"])
    # seen from eye height, three metres off: what comes forward goes down in the picture
    dy = z * .125 * s * edge; dx = x * (z / 300.) * s * edge
    # the waist
    if q["waist"]: wv = np.exp(-((v - q["waist_y"]) / np.where(v < q["waist_y"], 8., 9.)) ** 2); wh = q["half"]; inn = 1 - smooth(wh - .5, wh + 4.5, ax); dx = dx - sg * q["waist"] * s * wv * np.clip(ax / wh, 0, 1) * inn
    return R.astype(np.float32), dx.astype(np.float32), dy.astype(np.float32)
# the twenty women who have such films (read off the pictures with a grid)
WHO = dict(
    diaz=dict(c=362, h=161, y=668, m=1.38),
    olivia=dict(c=360, h=160, y=665, m=1.5),
    maria=dict(c=363, h=164, y=680, m=1.5, fix=[(312,1083,13),(781,1083,13)]),
    emily=dict(c=368, h=165, y=693, m=1.5),
    nora=dict(c=370, h=158, y=700, m=1.38, fix=[(787,1102,15)]),
    vanessa=dict(c=363, h=160, y=698, m=1.5),
    jordan=dict(c=362, h=150, y=670, m=1.25),
    marco_host=dict(c=374, h=165, y=696, m=1.5),
    kate=dict(c=365, h=168, y=690, m=1.5),
    chloe=dict(c=361, h=158, y=680, m=1.5),
    lucy=dict(c=365, h=165, y=672, m=1.5),
    sophie=dict(c=361, h=155, y=688, m=1.5),
    mh_kate=dict(c=360, h=155, y=690, m=1.5, fix=[(301,1028,14)]),
    mh_emma=dict(c=358, h=157, y=690, m=1.5, fix=[(310,1042,17),(774,1041,17)]),
    mh_chloe=dict(c=357, h=154, y=680, m=1.38, fix=[(316,1047,15),(764,1047,14)]),
    mh_lucy=dict(c=358, h=155, y=680, m=1.5),
    mh_sophie=dict(c=356, h=160, y=708, m=1.5, fix=[(302,1126,13),(784,1128,13)]),
    mh_maren=dict(c=358, h=152, y=670, m=1.25),
    mh_mia=dict(c=358, h=152, y=680, m=1.5),
    mia=dict(c=363, h=158, y=690, m=1.6, waist=.5, light=1.0),
)
a = cv2.imread(sys.argv[2]); q=dict(c=360,h=155,y=690,m=1.42,dx=7.9,out=12.5,inn=7.6,up=14.,down=10.5,cy=1.5,waist=.9,wy=16.,p=13.,light=.55,ao=.05,drop=1.2); q["spots"]=[]; q["fix"]=[]; q.update(WHO.get(sys.argv[1], {})); q.update({k:ast.literal_eval(v) for k,v in (x.split("=",1) for x in sys.argv[4:])})
if a.shape[0]!=1920: a=cv2.resize(a,(1080,1920),interpolation=cv2.INTER_LANCZOS4)
z=1.5
for x0,y0,r0 in q["spots"]:  # (small folds that look like something else: painted over with the cloth round them; dots of the 720 picture)
    M=np.zeros(a.shape[:2],np.uint8); cv2.circle(M,(int(x0*z),int(y0*z)),int(r0*z),255,-1); I=cv2.GaussianBlur(cv2.inpaint(a,M,5,cv2.INPAINT_TELEA),(0,0),2.2); f=cv2.GaussianBlur(M.astype(np.float32)/255,(0,0),r0*z*.28)[...,None]; g=np.random.default_rng(1).normal(0,1.6,a.shape[:2])[...,None]; a=np.clip(a*(1-f)+(I+g)*f,0,255).astype(np.uint8)
c,y=q["c"]*z,q["y"]*z; s=q["h"]*z/14.8; hh,w=a.shape[:2]; Y,X=np.mgrid[0:hh,0:w].astype(np.float32); x=(X-c)/s; v=(Y-y)/s; k=1-1/q["m"]
Dx=np.zeros_like(x); Dy=np.zeros_like(x)
for sg in (-1,1):
    o=(x-sg*q["dx"])*sg; u=v-(-q["cy"])  # (its middle lies a little above the highest point)
    r=np.sqrt((o/np.where(o>0,q["out"],q["inn"]))**2+(u/np.where(u<0,q["up"],q["down"]))**2); g=np.clip(1-r*r,0,1)**1.6
    Dx+=sg*o*k*g; Dy+=(u*k+q["drop"]*k)*g
wv=np.exp(-((v-q["wy"])/np.where(v<q["wy"],6.5,10.))**2); ax=np.abs(x); inn=1-smooth(13.2,16.5,ax); Dx-=np.sign(x)*q["waist"]*wv*np.clip(ax/14.8,0,1)*inn
R,_,_=maps((hh,w),c=c,h=q["h"]*z,y=y+1.0*s,p=q["p"],strength=q["light"],bridge=.4,loose=.55,ao=q["ao"],waist=0.)
o=cv2.remap(a,X-Dx*s,Y-Dy*s,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
hsv=cv2.cvtColor(o,cv2.COLOR_BGR2HSV); bg=((hsv[...,1]>200)&(hsv[...,2]>200)&(((hsv[...,0]>50)&(hsv[...,0]<70))|((hsv[...,0]>108)&(hsv[...,0]<128)))).astype(np.float32); R=1+(R-1)*(1-cv2.GaussianBlur(bg,(0,0),1.2))
l=(o.astype(np.float32)/255)**2.2; e=1+.55*(1-l/np.maximum(l.max(-1,keepdims=True),1e-4)); l=l*np.where(R[...,None]<1,R[...,None]**e,R[...,None]);  # (shade keeps the cloth's colour, it even gets fuller there)
l=np.where(l>.8,.8+(1-np.exp(-(l-.8)/.2))*.2,l); O=(np.clip(l,0,1)**(1/2.2)*255+.5).astype(np.uint8)
for x0,y0,r0 in q["fix"]:  # (small folds at the ends of the seams that would look like something else: the cloth goes on smoothly there; dots of the 1080 picture)
    M=np.zeros(O.shape[:2],np.uint8); cv2.circle(M,(x0,y0),r0,255,-1); I=cv2.GaussianBlur(O,(0,0),sigmaX=2.2,sigmaY=r0*.95); f=cv2.GaussianBlur(M.astype(np.float32)/255,(0,0),r0*.22)[...,None]; g=cv2.GaussianBlur(np.random.default_rng(1).normal(0,3.2,O.shape[:2]).astype(np.float32),(0,0),.8)[...,None]; O=np.clip(O*(1-f)+(I+g)*f,0,255).astype(np.uint8)
cv2.imwrite(sys.argv[3],O,[1,94])
