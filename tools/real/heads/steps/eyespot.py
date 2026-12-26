# eyespot.py ID… : both eyes of the photograph of the talk (above) and of our picture (below) -> /tmp/eyes.jpg
import sys,cv2,numpy as np
W=__import__('os').environ.get('HEADS_WORK','/home/claude/work/'); R=[]
for w in sys.argv[1:]:
    a=cv2.imread(f'{W}gb/{w}.png')[:,:,:3]; t=cv2.imread(f'{W}photo/{w}/talk.png')[:,:,:3]; A=np.load(f'{W}gb/{w}.npy')[:,:2]; P=np.load(f'{W}photo/{w}/talk.npy')[:,:2]; C=[]
    for e in ([33,133,159,145],[263,362,386,374]):
        r=[]
        for i,m in ((t,P),(a,A)): q=m[e]; c=q.mean(0); n=np.ptp(q[:,0])*1.75; M=np.float32([[n/420,0,c[0]-n/2],[0,n/420,c[1]-n*.31]]); r.append(cv2.warpAffine(i,M,(420,260),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP))
        C.append(np.vstack(r))
    p=np.hstack(C); cv2.putText(p,w,(8,24),0,.8,(0,255,255),2); R.append(p)
if len(R)%2: R.append(np.zeros_like(R[0]))
cv2.imwrite('/tmp/eyes.jpg',np.vstack([np.hstack(R[i:i+2]) for i in range(0,len(R),2)]),[1,93])
