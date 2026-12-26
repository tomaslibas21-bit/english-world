# irisfit.py [-n] ID… : somebody's irises as brown as in the photograph of the talk: the ring's lower half in both pictures, back to light; what is missing goes on the three colours in people.ts (-n: only says it)
import sys,re,json,cv2,numpy as np
A=[a for a in sys.argv[1:] if a!='-n']; dry='-n' in sys.argv; sys.argv=['x']; sys.path.insert(0,__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','..')); sys.dont_write_bytecode=True
from film import unfilm
import mediapipe as mp
fm=mp.solutions.face_mesh.FaceMesh(static_image_mode=True,refine_landmarks=True,max_num_faces=1,min_detection_confidence=.2); W=__import__('os').environ.get('HEADS_WORK','/home/claude/work/'); F=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','..','..','..','src/game/real/cast/people.ts')
def marks(i):
    r=fm.process(cv2.cvtColor(i,cv2.COLOR_BGR2RGB)); return np.array([[p.x*i.shape[1],p.y*i.shape[0]] for p in r.multi_face_landmarks[0].landmark]) if r.multi_face_landmarks else None
def ring(i):
    """three places of an iris: its rim, its sides beside the pupil, and the lower part where the light falls that comes in from above"""
    m=marks(i); o=[]
    if m is None: return None
    for a,b in ((468,(469,471)),(473,(474,476))):
        rad=np.linalg.norm(m[b[0]]-m[b[1]])/2; k=60/rad; s=int(rad*1.2)+2; x,y=int(round(m[a][0])),int(round(m[a][1])); p=cv2.GaussianBlur(cv2.resize(i[y-s:y+s+1,x-s:x+s+1],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC),(0,0),2.); h=p.shape[0]; yy,xx=(np.mgrid[:h,:h]-h/2)/60; r=np.hypot(xx,yy); q=[]
        for z in ((r>.80)&(r<.93)&(yy>-.1)&(yy<.7),(r>.45)&(r<.78)&(yy>-.22)&(yy<.18),(r>.36)&(r<.74)&(yy>.24)&(np.abs(xx)<.5)): v=p[z].astype(float); l=v.sum(1); v=v[(l>=np.percentile(l,20))&(l<=np.percentile(l,80))]; q.append(v.mean(0)[::-1])
        o.append(q)
    return np.mean(o,0)
lin=lambda c: np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); srgb=lambda c: np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
for w in A:
    ev=json.load(open(f'{W}gb/{w}.json'))['ev']; p,o=ring(cv2.imread(f'{W}photo/{w}/talk.png')[:,:,:3]),ring(cv2.imread(f'{W}gb/{w}.png')[:,:,:3])
    if p is None or o is None: print(w,'no eyes found'); continue
    u=lambda c: np.maximum(np.asarray(unfilm((c/255.).reshape(1,-1,3).astype(np.float32),ev)).reshape(-1,3),3e-4); p[:,2]=np.maximum(p[:,2],20.5); K=np.clip(u(p)/u(o),.45,2.4); s=open(F).read(); i=s.index(f'\n  {w}: {{'); m=re.search(r'irises: \["(#[0-9a-f]{6})", "(#[0-9a-f]{6})", "(#[0-9a-f]{6})"\]',s[i:i+900]); old=m.groups(); new=[]
    # (always a brown: on film dark colours lose their blue, and what is measured there went to olive and to plum)
    for c,k in zip(old,K): v=lin(np.array([int(c[j:j+2],16) for j in (1,3,5)])/255.); v=np.clip(v*k**.85,.0006,.5); v[1]=np.clip(v[1],.38*v[0],.80*v[0]); v[2]=np.clip(v[2],.35*v[1],.95*v[1]); v=srgb(v); new.append('#'+''.join(f'{int(round(x*255)):02x}' for x in v))
    print(w,'photograph (rim, sides, below)',p.round().astype(int).tolist(),'ours',o.round().astype(int).tolist(),old,'->',new)
    if not dry: a=i+m.start(); s=s[:a]+'irises: ["'+'", "'.join(new)+'"]'+s[i+m.end():]; open(F,'w').write(s)
