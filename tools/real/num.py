# num.py ID SHOT… : our picture against the photograph of the same moment, in numbers: how wide the face is, how light and brown each place, how grainy the skin (python of mediapipe)
import sys,cv2,numpy as np,mediapipe as mp
M=mp.solutions.face_mesh.FaceMesh(static_image_mode=True,refine_landmarks=True,max_num_faces=1,min_detection_confidence=.2)
def marks(a,k=1.5): r=M.process(cv2.cvtColor(cv2.resize(a,None,fx=k,fy=k),cv2.COLOR_BGR2RGB)).multi_face_landmarks[0].landmark; return np.array([[v.x*a.shape[1],v.y*a.shape[0]] for v in r])
OV=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
IN=[33,133,362,263,1,4,5,6,168,61,291,0,17,13,14,70,105,107,336,334,300,2,98,327]
who=sys.argv[1]; P0=cv2.imread(f'photo/{who}/talk.png')[:,:,:3]
for shot in sys.argv[2:]:
    O=cv2.imread(f'k/{shot}.jpg'); A,B=marks(O),marks(P0); S,_=cv2.estimateAffinePartial2D(B[IN].astype(np.float32),A[IN].astype(np.float32)); P=cv2.warpAffine(P0,S,(O.shape[1],O.shape[0]),flags=cv2.INTER_AREA if S[0,0]<1 else cv2.INTER_CUBIC); B=np.c_[B,np.ones(len(B))]@S.T; mm=np.linalg.norm(A[33]-A[263])/88.
    print(who,shot,'eye corners',round(np.linalg.norm(A[33]-A[263]),1),'dots; photo dots per dot',round(1/np.hypot(S[0,0],S[1,0]),2))
    # the outline: rows at heights, from the middle line of the face
    f=lambda L,h: (lambda c: (min(c),max(c)))([L[OV[i]][0]+(h-L[OV[i]][1])/(L[OV[(i+1)%36]][1]-L[OV[i]][1])*(L[OV[(i+1)%36]][0]-L[OV[i]][0]) for i in range(36) if (L[OV[i]][1]-h)*(L[OV[(i+1)%36]][1]-h)<0])
    for n,h in (('cheekbones',.5*(A[4][1]+A[6][1])),('nose',A[2][1]),('mouth',A[13][1]),('under lip',A[17][1]+3*mm),('chin',.45*A[17][1]+.55*A[152][1])): a,b=f(A,h),f(B,h); print(f'  {n:10s} left {(b[0]-a[0])/mm:5.1f} right {(a[1]-b[1])/mm:5.1f}  (mm the game\'s face reaches further out)')
    print('  chin lower by',round((A[152][1]-B[152][1])/mm,1),'mm; brows',round((A[105][1]-B[105][1])/mm,1),round((A[334][1]-B[334][1])/mm,1),'eyes open',[round(np.linalg.norm(L[159]-L[145])/mm,1) for L in (A,B)],[round(np.linalg.norm(L[386]-L[374])/mm,1) for L in (A,B)])
    def patch(I,c,r): x,y=int(c[0]),int(c[1]); return I[y-r:y+r+1,x-r:x+r+1].reshape(-1,3)
    R=dict(forehead=(lambda L:.5*(L[9]+L[10]),14),cheekL=(lambda L:L[50],12),cheekR=(lambda L:L[280],12),underL=(lambda L:.5*(L[145]+L[230])+[0,3*mm],5),underR=(lambda L:.5*(L[374]+L[450])+[0,3*mm],5),nose=(lambda L:L[4],6),chin=(lambda L:.5*(L[199]+L[152]),10),lip_low=(lambda L:.5*(L[14]+L[17]),4),jawL=(lambda L:L[172]*.85+L[13]*.15,8),jawR=(lambda L:L[397]*.85+L[13]*.15,8),irisL=(lambda L:L[468],3),irisR=(lambda L:L[473],3))
    for n,(g,r) in R.items(): a,b=np.median(patch(O,g(A),r),0)[::-1],np.median(patch(P,g(B),r),0)[::-1]; print(f'  {n:9s} ours {a.astype(int)} photo {b.astype(int)}  light x{(a.sum()/max(b.sum(),1)):.2f}')
    # irises: the ring between pupil and edge, and the brightest dot (the light in the eye)
    for n,L_,c in (('L',A,468),('R',A,473)):
        for nm,I,L in (('ours',O,A),('photo',P,B)):
            r=np.mean([np.linalg.norm(L[c+i]-L[c]) for i in (1,3)]); yy,xx=np.mgrid[0:I.shape[0],0:I.shape[1]]; d=np.hypot(xx-L[c][0],yy-L[c][1])/r; q=(d>.5)&(d<.85)&(np.abs(yy-L[c][1])<.5*r); s=(np.abs(yy-L[c][1])<.4*r)&(d>1.25)&(d<1.9); e=d<1.0; g=I.max(2); print(f'    iris {n} {nm:5s} radius {r/mm:.1f} mm ring {np.median(I[q],0)[::-1].astype(int)} white {np.median(I[s],0)[::-1].astype(int)} brightest {np.percentile(g[e],99.5):.0f} darkest {np.percentile(g[e],8):.0f}')
    G=lambda I: cv2.cvtColor(I,cv2.COLOR_BGR2GRAY).astype(np.float32)
    for lo,hi in ((.7,1.5),(1.5,3.),(3.,6.)):
        o=[]
        for I,L in ((O,A),(P,B)): g=G(I); b=cv2.GaussianBlur(g,(0,0),lo)-cv2.GaussianBlur(g,(0,0),hi); o.append([round(float(np.std(patch(np.repeat(b[...,None],3,2),k(L),r)[:,0])),2) for k,r in ((R['cheekL'][0],16),(R['cheekR'][0],16),(R['forehead'][0],18),(R['chin'][0],14))])
        print(f'  grain {lo}-{hi} dots: ours',o[0],'photo',o[1])
