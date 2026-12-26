# tonemap.py ID… : the skin's colours at named places of the face, photograph of the talk and ours (median of 9 x 9 dots), and how strong what is fine is there (dots 0.7 to 3 wide)
import sys,cv2,numpy as np
W=__import__('os').environ.get('HEADS_WORK','/home/claude/work/')
N={'forehead':151,'lid R':223,'lid L':443,'under R':119,'under L':348,'under2 R':230,'under2 L':450,'cheek R':50,'cheek L':280,'nose':4,'lip above':164,'chin':199,'jaw R':172,'jaw L':397}
for w in sys.argv[1:]:
    g=cv2.imread(f'{W}gb/{w}.png')[:,:,:3]; A=np.load(f'{W}gb/{w}.npy')[:,:2]; t=cv2.imread(f'{W}photo/{w}/talk.png')[:,:,:3]; P=np.load(f'{W}photo/{w}/talk.npy')[:,:2]; S,_=cv2.estimateAffinePartial2D(A.astype(np.float32),P.astype(np.float32)); s=float(np.hypot(S[0,0],S[1,0])); t2=cv2.resize(t,None,fx=1/s,fy=1/s,interpolation=cv2.INTER_AREA); P=P/s
    fine=lambda i:(lambda l:cv2.GaussianBlur(l,(0,0),.7)-cv2.GaussianBlur(l,(0,0),3.))(np.log(np.maximum(cv2.cvtColor(i,cv2.COLOR_BGR2GRAY).astype(np.float32),4))); fa,fb=fine(t2),fine(g); print(w); r=[]
    for n,m in N.items():
        a,b=P[m].astype(int),A[m].astype(int); c=lambda i,q,k=5: np.median(i[q[1]-k:q[1]+k,q[0]-k:q[0]+k].reshape(-1,3),0)[::-1].astype(int); f=lambda i,q,k=14: float(i[q[1]-k:q[1]+k,q[0]-k:q[0]+k].std()); x,y=c(t2,a),c(g,b); u,v=f(fa,a),f(fb,b); print(f"  {n:10s} photo {x} ours {y}  ours-photo {y-x}  hue R-G/R photo {(x[0]-x[1])/x[0]:.2f} ours {(y[0]-y[1])/y[0]:.2f} | fine photo {u*100:.1f} ours {v*100:.1f}")
