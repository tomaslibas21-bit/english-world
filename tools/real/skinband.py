# skinband.py ID… : how strong pores, spots and blotches are on the face, ours (gb/ID.png) against the photograph laid over it, over the same places (cheeks, forehead, chin; not eyes, brows, lips, nostrils): spread of the light in bands
import sys,json,cv2,numpy as np
for w in sys.argv[1:]:
    im=cv2.imread(f'gb/{w}.png')[:,:,:3]; P=cv2.imread(f'gb/{w}-warped.png'); j=json.load(open(f'gb/{w}.json')); W,H=j['w'],j['h']; g=np.fromfile(f'gb/{w}.f32',np.float32).reshape(2,H,W,4)[:,::-1]; k=np.round(g[0,...,3]).astype(int); y,x=np.where((k>0)&(k<5)); x0,y0=max(0,x.min()-20),max(0,y.min()-20); own=im[y0:y0+P.shape[0],x0:x0+P.shape[1]]; f=g[0][y0:y0+P.shape[0],x0:x0+P.shape[1]]; k=k[y0:y0+P.shape[0],x0:x0+P.shape[1]]; P=P[:own.shape[0],:own.shape[1]]; k=k[:P.shape[0],:P.shape[1]]; f=f[:P.shape[0],:P.shape[1]]
    L=lambda i: np.log2(i.astype(np.float32)@np.array([.114,.587,.299],np.float32)+3); a,b=L(own),L(P); m=(k==1)&(f[...,2]>.95)&(f[...,2]<1.5); m=cv2.erode(m.astype(np.uint8),np.ones((9,9)))>0; dark=np.minimum(cv2.GaussianBlur(a,(0,0),2)-cv2.GaussianBlur(a,(0,0),14),cv2.GaussianBlur(b,(0,0),2)-cv2.GaussianBlur(b,(0,0),14)); m&=cv2.dilate((dark<-.32).astype(np.uint8),np.ones((13,13)))==0
    o=[]; bl=lambda i,s: cv2.GaussianBlur(i,(0,0),s) if s>.35 else i
    for s,t in ((0,.8),(.8,1.6),(1.6,3.2),(3.2,6.4),(6.4,13)):
        A,B=[(bl(i,s)-bl(i,t))[m] for i in (a,b)]; o.append((A.std(),B.std(),A.std()/B.std()))
    print(w,int(m.sum()),'pores..blotches: ours',' '.join('%.3f'%q[0] for q in o),'photo',' '.join('%.3f'%q[1] for q in o),'ratio',' '.join('%.2f'%q[2] for q in o))
