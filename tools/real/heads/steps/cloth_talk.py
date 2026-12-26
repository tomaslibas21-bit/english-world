# cloth_talk.py ID : somebody's clothes cut out of the photograph of the talk itself (for people whose clothes ChatGPT has not drawn alone) -> photo/ID/cloth.png, cloth-a.png, gb/ID-w-crop.json (the photograph's own field in the wide view)
#   needs photo/ID/talk.png, talk.npy, talk-hair-a.png and gb/ID.png, ID.f32, ID.npy (marks of the game's talk picture). What hair hides is filled in with the cloth beside it.
import sys,json,os,cv2,numpy as np
W=__import__('os').environ.get('HEADS_WORK','/home/claude/work/'); w=sys.argv[1]; T=dict(marco=dict(),
  dan=dict(), jake=dict(), tienda=dict(), nora=dict(under=1), marcus=dict(under=1,pieces=3), rita=dict(under=1,print=1,bg=[[(0,.80),(.10,.80),(.045,.95),(.02,1),(0,1)],[(.985,.95),(1,.95),(1,1),(.985,1)],[(.436,.655),(.4525,.695),(.477,.73),(.497,.765),(.502,.80),(.574,.80),(.585,.76),(.612,.712),(.628,.675),(.62,.63),(.44,.63)]],fg=[[(.414,.650),(.422,.667),(.432,.684),(.447,.703),(.466,.731),(.483,.765),(.491,.795),(.47,.80),(.44,.76),(.42,.72),(.405,.69),(.405,.66)],[(.635,.686),(.624,.710),(.609,.737),(.600,.754),(.593,.777),(.586,.80),(.62,.80),(.655,.76),(.655,.70)]],yes=[[(.414,.648),(.405,.615),(.37,.64),(.35,.70),(.405,.70)],[(.635,.684),(.648,.640),(.685,.66),(.71,.72),(.655,.70)]])).get(w,{})
T.update({k:eval(v) for k,v in (a.split('=',1) for a in sys.argv[2:] if '=' in a)})
t=cv2.imread(f'{W}photo/{w}/talk.png')[:,:,:3]; h,b=t.shape[:2]; J=json.load(open(f'{W}gb/{w}.json')); H,B=J['h'],J['w']; d=np.fromfile(f'{W}gb/{w}.f32',np.float32).reshape(2,H,B,4)[:,::-1]
A=np.load(f'{W}gb/{w}.npy')[:,:2]; P=np.load(f'{W}photo/{w}/talk.npy')[:,:2]; S,_=cv2.estimateAffinePartial2D(A.astype(np.float32),P.astype(np.float32)); s=float(np.hypot(S[0,0],S[1,0])); mid=A.mean(0); sh=P.mean(0)-s*mid; M=np.float32([[s,0,sh[0]],[0,s,sh[1]]])
kind=np.where(d[0,...,3]==2,1,0)*(d[1,...,1]>.93); game=cv2.warpAffine(kind.astype(np.uint8),M,(b,h),flags=cv2.INTER_NEAREST)>0; skin=cv2.warpAffine((d[0,...,3]==1).astype(np.uint8),M,(b,h),flags=cv2.INTER_NEAREST)>0
hair=cv2.imread(f'{W}photo/{w}/talk-hair-a.png',0); hair=cv2.resize(hair,(b,h)).astype(np.float32)/255 if hair is not None else np.zeros((h,b),np.float32)
k=max(1,round(h/650)); el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*(n*h//1300)+1,)*2); lab=cv2.cvtColor(cv2.GaussianBlur(t,(0,0),2),cv2.COLOR_BGR2LAB).astype(np.float32)
far=cv2.dilate((game|skin).astype(np.uint8),el(70))==0; deep=cv2.erode(cv2.copyMakeBorder(game.astype(np.uint8),60,60,60,60,cv2.BORDER_REPLICATE),el(38))[60:-60,60:-60]>0; hull=np.zeros((h,b),np.uint8); cv2.fillConvexPoly(hull,cv2.convexHull(P.astype(np.int32)),1)
c=np.median(lab[deep&(hair<.05)],0); near=np.linalg.norm((lab-c)*[.6,1.3,1.3],axis=2); same=near<T.get('near',26)
m=np.where(game,cv2.GC_PR_FGD,cv2.GC_PR_BGD).astype(np.uint8); m[deep&same&(hair<.05)]=cv2.GC_FGD; m[deep&~same]=cv2.GC_PR_BGD; m[far|(hull>0)]=cv2.GC_BGD; m[hair>.6]=cv2.GC_BGD
for q in T.get('fg',[]): cv2.fillPoly(m,[np.round(np.array(q)*[b,h]).astype(np.int32)],cv2.GC_FGD)
for q in T.get('bg',[]): cv2.fillPoly(m,[np.round(np.array(q)*[b,h]).astype(np.int32)],cv2.GC_BGD)
z=lambda i,f:cv2.resize(i,(b//k,h//k),interpolation=f); mk=z(m,cv2.INTER_NEAREST); cv2.grabCut(z(t,cv2.INTER_AREA),mk,None,np.zeros((1,65)),np.zeros((1,65)),T.get('turns',5),cv2.GC_INIT_WITH_MASK); c0=np.isin(mk,(1,3)).astype(np.float32)
a=cv2.GaussianBlur(cv2.resize(c0,(b,h),interpolation=cv2.INTER_CUBIC),(0,0),k*.9); a=np.clip((a-.5)*2.2+.5,0,1); q=(a>.5).astype(np.uint8); q=cv2.morphologyEx(cv2.morphologyEx(q,cv2.MORPH_OPEN,el(5)),cv2.MORPH_CLOSE,el(5)); n,lb,st,_=cv2.connectedComponentsWithStats(q); keep=np.isin(lb,[i for i in range(1,n) if st[i,4]>h*b*.004]); n,lb,st,_=cv2.connectedComponentsWithStats(1-keep.astype(np.uint8)); keep|=np.isin(lb,[i for i in range(1,n) if st[i,4]<h*b*.0015])
a=np.where(cv2.dilate(keep.astype(np.uint8),el(2))>0,np.maximum(a,cv2.GaussianBlur(keep.astype(np.float32),(0,0),.8)),0)
np.savez_compressed(f'/tmp/ct/{w}.npz',a=a,hair=hair,game=game,skin=skin,M=M)
x0,y0=(0-sh[0])/s,(0-sh[1])/s; crop=dict(x=int(round(.6*x0+306.4)),y=int(round(.6*y0+288)),w=int(round(.6*b/s)),h=int(round(.6*h/s))); print(w,t.shape,'one dot of the talk is',round(s,3),'of the photograph; field in the wide view',crop,'cloth',round(float((a>.5).mean()),3),'game',round(float(game.mean()),3))
json.dump(crop,open(f'/tmp/ct/{w}-crop.json','w'))
o=t.copy(); e=cv2.morphologyEx((a>.5).astype(np.uint8),cv2.MORPH_GRADIENT,np.ones((3,3)))>0; o[a<=.5]=(o[a<=.5]*.35+np.array([0,160,0])*.65).astype(np.uint8); o[e]=(255,0,255); cv2.imwrite(f'/tmp/ct/{w}.jpg',cv2.resize(o,None,fx=900/h,fy=900/h,interpolation=cv2.INTER_AREA),[1,90])

# ---- what hair hides: there the garment goes on where the game's own lies; each place gets the colour of the piece of cloth nearest to it, and threads (or a print) laid together from what one sees
def under_hair(F,a):
    cover=cv2.dilate((hair>.06).astype(np.uint8),el(7))>0; body=cv2.morphologyEx(game.astype(np.uint8),cv2.MORPH_CLOSE,el(9)); n0,l0,s0,_=cv2.connectedComponentsWithStats(body); body=np.isin(l0,[i for i in range(1,n0) if s0[i,4]>.02*h*b]); know=(a>.9)&~cover; hid=cover&body&(hull==0)
    for q in T.get('no',[]): z_=np.zeros((h,b),np.uint8); cv2.fillPoly(z_,[np.round(np.array(q)*[b,h]).astype(np.int32)],1); hid&=z_==0
    for q in T.get('yes',[]): z_=np.zeros((h,b),np.uint8); cv2.fillPoly(z_,[np.round(np.array(q)*[b,h]).astype(np.int32)],1); hid|=(z_>0)&cover
    if hid.sum()<200: return F,a
    f=F.astype(np.float32); K=T.get('pieces',2); L_=cv2.cvtColor(np.clip(cv2.GaussianBlur(f,(0,0),3),0,255).astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32)*[.5,1.4,1.4]; kn=cv2.erode(know.astype(np.uint8),el(3))>0
    wide_=cv2.dilate(hid.astype(np.uint8),el(12))>0
    if T.get('print'):  # a print: pieces of what one sees, each the one that goes on best with what is there already
        r=int(T.get('tile',74)*h/1300); st_=int(r*.6); out=f.copy(); done=kn.copy(); src=cv2.erode(kn.astype(np.uint8),np.ones((r,r)),borderValue=0); sy,sx=np.where(src>0); rng=np.random.default_rng(5); far_=cv2.distanceTransform(1-kn.astype(np.uint8),cv2.DIST_L2,5); cells=[(far_[min(h-1,y+r//2),min(b-1,x+r//2)],y,x) for y in range(0,h-r,st_) for x in range(0,b-r,st_) if (wide_[y:y+r,x:x+r]&~kn[y:y+r,x:x+r]).any()]
        ramp=np.minimum(np.arange(r)+1,np.arange(r)[::-1]+1)/(r*.22); win=np.clip(np.minimum(ramp[:,None],ramp[None]),0,1).astype(np.float32)
        for _,y,x in sorted(cells):
            t_=out[y:y+r,x:x+r]; m_=done[y:y+r,x:x+r]; pick=rng.integers(0,len(sy),2200); best=None
            for i in pick:
                yy,xx=sy[i]-r//2,sx[i]-r//2
                if yy<0 or xx<0 or yy+r>h or xx+r>b: continue
                c_=f[yy:yy+r,xx:xx+r]; e=(((c_-t_)**2).sum(-1)*m_)[::2,::2].sum()/max(m_[::2,::2].sum(),1)+(.0004*((yy-y)**2+(xx-x)**2)/(h/1300)**2)
                if best is None or e<best[0]: best=(e,c_)
            w_=np.where(m_,win*.0,1.)[...,None]; edge_=cv2.GaussianBlur(np.where(m_,0,1).astype(np.float32),(0,0),r*.07)[...,None]; k_=np.where(m_[...,None],np.clip(edge_*1.6,0,1)*win[...,None],1.); k_=np.where(kn[y:y+r,x:x+r][...,None],0,k_); out[y:y+r,x:x+r]=t_*(1-k_)+best[1]*k_; done[y:y+r,x:x+r]=True
        full=out
    else:
        v_=L_[kn].astype(np.float32); _,lb_,mid_=cv2.kmeans(v_[::max(1,len(v_)//20000)],K,None,(3,40,.1),4,cv2.KMEANS_PP_CENTERS); which=np.argmin([((L_-m_)**2).sum(-1) for m_ in mid_],0); _,near_=cv2.distanceTransformWithLabels(1-kn.astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ky,kx=np.where(kn); at=np.zeros((near_.max()+1,2),int); at[near_[ky,kx]]=np.stack([ky,kx],1); w2=which[at[near_][...,0],at[near_][...,1]]; w2=np.where(kn,which,w2); w2=np.argmax([cv2.GaussianBlur((w2==i).astype(np.float32),(0,0),6*h/1300) for i in range(K)],0); full=np.zeros_like(f)
        for i in range(K):
            m_=(kn&(which==i)).astype(np.float32); m_=cv2.erode(m_,el(4)); 
            if m_.sum()<400: continue
            low=np.zeros_like(f); left=np.ones((h,b,1),np.float32)
            for s_ in (8,18,40,90,200): g_=cv2.GaussianBlur(m_,(0,0),s_*h/1300)[...,None]; v2=cv2.GaussianBlur(f*m_[...,None],(0,0),s_*h/1300)/np.maximum(g_,1e-5); k_=np.clip(g_*3,0,1)*left; low+=v2*k_; left=left-k_
            low+=left*f[m_>0].mean(0)
            # (its threads: the evenest piece of it one sees, laid down turn about)
            n_=int(90*h/1300); hi=f/np.maximum(cv2.GaussianBlur(f*m_[...,None],(0,0),7*h/1300)/np.maximum(cv2.GaussianBlur(m_,(0,0),7*h/1300)[...,None],1e-3),4); ok_=cv2.erode(m_,np.ones((n_,n_)),borderValue=0); 
            if ok_.sum()<9: n_=int(44*h/1300); ok_=cv2.erode(m_,np.ones((n_,n_)),borderValue=0)
            if ok_.sum()>0:
                l_=np.log(np.maximum(cv2.GaussianBlur(f.mean(-1),(0,0),3),2)); rough=cv2.boxFilter(l_*l_,-1,(n_,n_))-cv2.boxFilter(l_,-1,(n_,n_))**2; rough=np.where(ok_>0,rough,9); cy,cx=np.unravel_index(rough.argmin(),rough.shape); p_=hi[cy-n_//2:cy-n_//2+n_,cx-n_//2:cx-n_//2+n_]; p_=np.concatenate([p_,p_[::-1]],0); p_=np.concatenate([p_,p_[:,::-1]],1); th=np.tile(p_,(h//p_.shape[0]+1,b//p_.shape[1]+1,1))[:h,:b]; low=low*np.clip(th,.6,1.5)
            full[w2==i]=low[w2==i]
    soft_=cv2.GaussianBlur((hid&~kn).astype(np.float32),(0,0),1.6*h/1300)[...,None]; soft_=np.where(kn[...,None],np.minimum(soft_,.5),1.)*(hid|kn)[...,None]; F2=np.where((hid&~know)[...,None],full,f*(1-soft_*0)); in_=((a>.5)|hid).astype(np.uint8); in_=cv2.morphologyEx(in_,cv2.MORPH_CLOSE,el(8)); n0,l0,s0,_=cv2.connectedComponentsWithStats(1-in_); in_=(in_>0)|np.isin(l0,[i for i in range(1,n0) if s0[i,4]<.004*h*b]); more=in_&~(a>.5); F2=np.where((more&~hid)[...,None],full,F2); a2=np.maximum(a,cv2.GaussianBlur(more.astype(np.float32),(0,0),1.)*in_); print('hidden by hair and laid together:',int((hid&~know).sum()),'dots'); return F2,a2
if T.get('under'):
    f_,a=under_hair(t.astype(np.float32),a); t=np.clip(f_,0,255).astype(np.uint8); cv2.imwrite(f'/tmp/ct/{w}-full.jpg',cv2.resize(np.where(a[...,None]>.5,t,(0,160,0)).astype(np.uint8),None,fx=900/h,fy=900/h,interpolation=cv2.INTER_AREA),[1,90])
# ---- the colours without anything of what lies around them, and (hidden by hair) filled in
W_=f'{W}photo/{w}/'; F=t.astype(np.float32); sure=(cv2.erode((a>.98).astype(np.uint8),np.ones((3,3)))).astype(np.float32); lo=lambda s_: cv2.GaussianBlur(F*sure[...,None],(0,0),s_)/np.maximum(cv2.GaussianBlur(sure,(0,0),s_),1e-4)[...,None]; L=np.where(cv2.GaussianBlur(sure,(0,0),2.5)[...,None]>.02,lo(2.5),lo(9)); q=np.clip((a-.55)/.4,0,1)[...,None]; F=np.clip(F*q+L*(1-q),0,255)
if '-write' in sys.argv or T.get('write'):
    cv2.imwrite(W_+'cloth.png',F.astype(np.uint8)); cv2.imwrite(W_+'cloth-a.png',(a*255).astype(np.uint8)); json.dump(crop,open(f'{W}gb/{w}-w-crop.json','w')); print('written')
