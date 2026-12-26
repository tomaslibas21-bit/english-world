# eyecmp.py OUT ID… : both eyes, photograph above, ours below, large
import cv2,numpy as np,sys
W=__import__('os').environ.get('HEADS_WORK','/home/claude/work/')
o=[]
for i in sys.argv[2:]:
    g=cv2.imread(f'{W}gb/{i}.png')[:,:,:3]; A=np.load(f'{W}gb/{i}.npy')[:,:2]; t=cv2.imread(f'{W}photo/{i}/talk.png')[:,:,:3]; P=np.load(f'{W}photo/{i}/talk.npy')[:,:2]
    S,_=cv2.estimateAffinePartial2D(A.astype(np.float32),P.astype(np.float32)); s=float(np.hypot(S[0,0],S[1,0])); col=[]
    for m in ((33,133),(362,263)):
        c=(A[m[0]]+A[m[1]])/2; p=(P[m[0]]+P[m[1]])/2; r=36
        f=lambda im,q,k: cv2.warpAffine(im,np.float32([[k*2*r/470,0,q[0]-r*k],[0,k*1.3*r/305,q[1]-.65*r*k]]),(470,305),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP)
        col.append(np.vstack([f(t,p,s),f(g,c,1.)]))
    o.append(np.hstack(col))
rows=[np.hstack(o[k:k+2]) for k in range(0,len(o),2)]; w=max(r.shape[1] for r in rows); cv2.imwrite(sys.argv[1],np.vstack([cv2.copyMakeBorder(r,0,6,0,w-r.shape[1],cv2.BORDER_CONSTANT) for r in rows]),[1,93])
