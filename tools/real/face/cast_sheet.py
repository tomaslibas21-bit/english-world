"""The skin everybody of the cast shares, with what the two main characters' sheets (hero-*-face.webp, themselves from generated pictures) show of a real skin: pores, redness, moles, a shaved jaw.
Both bodies come from the same mesh, so face for face is followed from a point on the cheek (match), and each spot of the cast's sheet looks up its colour there (warp); brows and hairlines are left out,
large patches count 62 % and are evened to the old skin's mean, so nobody's tone changes (make). python3 cast_sheet.py OLD_SKIN.webp   (writes public/real/cast/skin.webp women and children, skin-m.webp men, skin-s.webp phones)
OLD_SKIN.webp: the skin before (skin_cast.py makes it)."""
import gzip,json,os,sys,cv2,numpy as np
R=os.path.dirname(os.path.abspath(__file__))+"/../../../public/real/"; OLD=sys.argv[1]
def opn(f):
    raw=gzip.decompress(open(R+f,'rb').read()); n=int.from_bytes(raw[:4],'little'); return json.loads(raw[4:4+n]), raw[4+n:]
class H: pass
def hero(w):
    I,b=opn(f"hero-{w}.bin"); A=I['arrays']
    def pl(k): o,n,t=A[k]; lo=np.frombuffer(b,np.uint8,n,o).astype(np.int64); hi=np.frombuffer(b,np.uint8,n,o+n).astype(np.int64); return lo|hi<<8
    uz=lambda x: np.where(x&1,-(x+1)//2,x//2)
    def pts(k,c=3): q=uz(pl(k)).reshape(c,-1); q=np.cumsum(q,1)&65535; lo,s=[np.array(v) for v in A.get(k+"_q",I.get(k+"_q"))]; return q.T*s+lo
    def fw(c): 
        o=[];hw=-1
        for v in c.tolist():
            x=hw+1-v; o.append(x); hw=max(hw,x)
        return np.array(o).reshape(-1,4)
    c=pl("skin_f"); h=H(); h.F=fw(c); h.FT=fw(uz(pl("skin_t"))+c); h.V=pts("skin"); h.UV=pts("skin_uv",2); h.I=I; return h
def cast():
    I,b=opn("cast/cast.bin"); A=I['arrays']
    def a(k): o,n,t=A[k]; return np.frombuffer(b,t,n,o).astype(np.int64)
    dl=lambda k: np.cumsum(a(k)-32768)&65535
    h=H(); h.F=dl("skin_f").reshape(-1,4); h.FT=dl("skin_t").reshape(-1,4); q=a("uv").reshape(2,-1); q=np.cumsum(q-32768,1); h.UV=(q%65536).T/16383; q=(a("p").reshape(3,-1)-32768); q=np.cumsum(q,1)&65535; lo,s=I['q']['p_q'] if 'p_q' in I.get('q',{}) else A['p_q']; h.V=np.array(lo)+q.T/16383*np.array(s); h.I=I; return h
from collections import deque
def edges(F):
    E={}
    for f,q in enumerate(F.tolist()):
        for k in range(4):
            a,b=q[k],q[(k+1)%4]
            if a!=b: E[(a,b)]=(f,k)
    return E
def grow(Fa,Ea,Fb,Eb,fa,fb,rot,limit=10**9):
    # face map fa->(fb,rot): corner k of a = corner (k+rot)%4 of b
    M={fa:(fb,rot)}; V={}; Q=deque([fa]); bad=0
    while Q:
        f=Q.popleft(); g,r=M[f]
        for k in range(4):
            a,b=Fa[f][k],Fb[g][(k+r)%4]
            if V.setdefault(a,b)!=b: bad+=1
        if bad>3: return M,V,bad
        for k in range(4):
            a,b=Fa[f][k],Fa[f][(k+1)%4]
            if a==b: continue
            n=Ea.get((b,a)); c,d=Fb[g][(k+r)%4],Fb[g][(k+1+r)%4]; h=Eb.get((d,c))
            if n is None or h is None: continue
            nf,nk=n; hf,hk=h
            if nf in M: continue
            M[nf]=(hf,(hk-nk)%4); Q.append(nf)
        if len(M)>limit: break
    return M,V,bad
def match(c,h,seedpt_c,seedpt_h):
    Fc=np.minimum(c.F,len(c.V)-1); Ec,Eh=edges(c.F),edges(h.F); C=c.V[Fc].mean(1); Hc=h.V[h.F].mean(1)
    best=(0,)
    for fa in np.argsort(np.linalg.norm(C-seedpt_c,axis=1))[:1]:
        for fb in np.argsort(np.linalg.norm(Hc-seedpt_h,axis=1))[:220]:
            for r in range(4):
                M,V,bad=grow(c.F.tolist(),Ec,h.F.tolist(),Eh,int(fa),int(fb),r)
                if bad<=3 and len(M)>best[0]: best=(len(M),M,V,bad,fb,r)
    print(best[0],best[3:] ); return best
c=cast(); P={}
for n in ("man","woman"):
    h=hero(n); d=np.array([.012,-.03,.0]); P[n]=match(c,h,np.array(c.I["template"]["eye"]["c"])+d,np.array(h.I["eye"]["l"]["c"])+d*1.05)[1:3]
S=2048; A_,LOW,HIGH=1.95,.170,.098
def warp(n,side=1):
    h=hero(n); M,V=P[n]; EY=h.I['eye']['l']['c'][1]; hz=h.I['hc'][2]
    sheet=cv2.imread(R+f"hero-{n}-face.webp").astype(np.float32)[...,::-1]/255; sheet=sheet**2; HS,WS=sheet.shape[:2]
    pos=np.zeros((S,S,3),np.float32); hit=np.zeros((S,S),bool)
    for f,(g,r) in M.items():
        uv=c.UV[c.FT[f]]*S; uv[:,1]=S-uv[:,1]; X=h.V[[h.F[g][(k+r)%4] for k in range(4)]]
        for t in ((0,1,2),(0,2,3)):
            p=uv[list(t)]-.5; x=X[list(t)]; d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
            if abs(d)<1e-9: continue
            lo=np.floor(p.min(0)-1).astype(int).clip(0); hi=np.ceil(p.max(0)+1).astype(int).clip(max=S-1)
            gx,gy=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); a=((gx-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(gy-p[0,1]))/d; b=((p[1,0]-p[0,0])*(gy-p[0,1])-(gx-p[0,0])*(p[1,1]-p[0,1]))/d
            m=(a>-.04)&(b>-.04)&(a+b<1.04); pos[gy[m],gx[m]]=x[0]+a[m][:,None]*(x[1]-x[0])+b[m][:,None]*(x[2]-x[0]); hit[gy[m],gx[m]]=1
    x=pos[...,0]*side; u=.5+np.arctan2(x,pos[...,2]-hz)/(2*A_); v=1-(pos[...,1]-EY+LOW)/(LOW+HIGH)
    ok=hit&(v>.0)&(v<1)&(u>0)&(u<1); im=cv2.remap(sheet,(u*WS-.5).astype(np.float32),(v*HS-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); im[~ok]=0
    return im,ok,pos
D={}
for n in ("man","woman"):
    for s in (1,-1): D[f"{n}{s}"],D[n+"ok"],D[n+"pos"]=warp(n,s)
toL=lambda s: np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4); toS=lambda l: np.where(l<=.0031308,l*12.92,1.055*np.clip(l,1e-9,None)**(1/2.4)-.055)
T0=toL(cv2.imread(OLD).astype(np.float32)[...,::-1]/255); MEAN=np.array([.516,.251,.138],np.float32); lum=lambda a:(a*[.3,.5,.2]).sum(-1).astype(np.float32)
def nb(a,m,s):
    k=cv2.GaussianBlur(m.astype(np.float32),(0,0),s)+1e-5; b=np.stack([cv2.GaussianBlur((a[...,c]*m).astype(np.float32),(0,0),s) for c in range(a.shape[2])],-1) if a.ndim==3 else cv2.GaussianBlur((a*m).astype(np.float32),(0,0),s)
    return b/(k[...,None] if a.ndim==3 else k), k
def one(n,stub):
    ok=D[n+"ok"]; pos=D[n+"pos"]; yy,xx=np.mgrid[0:S,0:S]
    face=ok&(yy>1180)&(xx<1500); a,b=D[n+"1"],D[n+"-1"]
    # the side with fewer moles gives the fine things, the mean of both the broad ones
    L=a if n=="man" else a; big=np.where(face[...,None],(a+b)/2,0)
    l=lum(L); lb,_=nb(l,face,46); hair=(l<lb*.80)&face; 
    # (brows and hairline: taken out wholly; stubble below the mouth's height stays)
    y=pos[...,1]; ey={"man":1.7313,"woman":1.5858}.get(n)
    h=hero(n); ey=h.I['eye']['l']['c'][1]; my=h.I['face']['mouth']['y'] if 'mouth' in h.I['face'] else ey-.075; ex=h.I['eye']['l']['c'][0]
    X=np.abs(pos[...,0]); hc=h.I['hc'][2]; brow=face&(y>ey+.008)&(y<ey+.040)&(pos[...,2]>hc+.02)
    H=np.zeros((S,S),np.uint8); H[hair&(brow|(y>ey+.045)|((X>.058)&(y>ey-.02)))]=1; H=cv2.dilate(H,np.ones((3,3),np.uint8),iterations=7)
    m=face&(H==0); s1=7.
    lo,_=nb(L,m,s1*2.2); hf=np.where(m[...,None],L/np.maximum(lo,1e-3),1.); hf=np.clip(hf,.45,1.6)
    if n=="man":
        jaw=np.clip((ey-.045-y)/.02,0,1)*face; hf=hf**(1-jaw[...,None]*(1-stub))
    ref=face&(X>.03)&(X<.055)&(y<ey-.02)&(y>ey-.045)&(pos[...,2]>hc+.03)&(H==0); med=np.median(L[ref],0) if ref.sum()>50 else np.median(L[m],0)
    med2=np.median(big[ref],0); lf,_=nb(big,m,16); lf=lf/med2
    if n=="man": g=lum(lf); lf=lf*(1+jaw*.0)[...,None]; lf=lf/((1-jaw*.6)+jaw*.6*np.clip(g/g[ref].mean(),.6,1.2))[...,None]
    # where it counts: the front and sides of the face, softly gone towards the hair, the ear's back and the neck
    ez=h.I['eye']['l']['c'][2]; near_=np.sqrt((X-ex)**2+((y-ey)*1.25)**2); lidk=np.clip((near_-.0125)/.008,0,1); Hs=cv2.GaussianBlur(H.astype(np.float32),(0,0),9); w=(1-np.clip(Hs*1.6,0,1))*np.clip((pos[...,2]-(hc+.012))/.032,0,1)*np.clip((ey+.066-y)/.018,0,1)*np.clip((y-(ey-.125))/.025,0,1)*face; w=cv2.GaussianBlur(w.astype(np.float32),(0,0),8)*face
    lipm=cv2.resize(cv2.imread(R+"cast/marks.webp")[...,2].astype(np.float32)/255,(S,S)); 
    base=T0/MEAN; b0=np.stack([cv2.GaussianBlur(base[...,c],(0,0),10) for c in range(3)],-1); core=w>.7; mt=(T0[core]/MEAN).mean(0); ml=lf[core].mean(0); lf=lf/ml*mt; lf=np.clip(lf,.35,1.5); print(n,'lf',ml.round(3))
    k=.62*w*(1-lipm*.8)*(.35+.65*lidk); br=b0*(1-k[...,None])+lf*k[...,None]
    fine=(base/np.maximum(b0,1e-3))*(1-w[...,None])+hf**((.45+.55*lidk)[...,None])*w[...,None]
    dark=np.clip((.55-lum(base))/.2,0,1) # inside of mouth, nostrils, lashes' edge: as painted
    out=np.where(dark[...,None]>0,(br*fine)*(1-dark[...,None])+base*dark[...,None],br*fine)*MEAN
    print(n,"mean ratio in face",(out[w>.8]/MEAN).mean(0).round(3),(T0[w>.8]/MEAN).mean(0).round(3)); return np.clip(out,0,1),w
r={n:one(n,.55) for n in ("man","woman")}
P8=lambda n: (toS(r[n][0])*255).round().clip(0,255).astype(np.uint8)[...,::-1]
for f,a,q in (("skin",P8("woman"),82),("skin-m",P8("man"),82),("skin-s",cv2.resize(P8("woman"),(1024,1024),interpolation=cv2.INTER_AREA),68)): cv2.imwrite(R+f"cast/{f}.webp",a,[cv2.IMWRITE_WEBP_QUALITY,q])
