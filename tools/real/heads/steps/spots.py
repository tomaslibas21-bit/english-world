# spots.py ID OUT x,y,w[,dx,dy] … : pieces of the photograph of the talk (above) and of our picture (below) at the same places; x,y,w in dots of our picture (k/n-IDz.jpg); laid over each other by the marks of both faces
import sys,cv2,numpy as np,os
W=__import__('os').environ.get('HEADS_WORK','/home/claude/work/'); w,o=sys.argv[1:3]; a=cv2.imread(f'{W}k/n-{w}z.jpg'); t=cv2.imread(f'{W}photo/{w}/talk.png')[:,:,:3]; A=np.load(f'{W}gb/{w}.npy')[:,:2]; P=np.load(f'{W}photo/{w}/talk.npy')[:,:2]; S,_=cv2.estimateAffinePartial2D(A.astype(np.float32),P.astype(np.float32)); s=float(np.hypot(S[0,0],S[1,0])); m=A.mean(0); sh=P.mean(0)-s*m; R=[]
for q in sys.argv[3:]:
    v=[float(i) for i in q.split(',')]; x,y,n=v[:3]; dx,dy=(v+[0,0])[3:5] if len(v)>3 else (0,0); M=np.float32([[n/640,0,x],[0,n/640,y]]); b=cv2.warpAffine(a,M,(640,640),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP); M2=np.float32([[s*n/640,0,s*(x+dx)+sh[0]],[0,s*n/640,s*(y+dy)+sh[1]]]); p=cv2.warpAffine(t,M2,(640,640),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP); R.append(np.vstack([p,b]))
cv2.imwrite(o,np.hstack(R),[1,92]); print('one dot of ours is',round(s,3),'of the photograph')
