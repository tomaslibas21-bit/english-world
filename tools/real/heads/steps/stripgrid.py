# stripgrid.py ID OUT : the collar's strip drawn as a net over the wide picture (gb/ID-w-strip.f32): red: seen from outside, blue: from inside
import sys,json,cv2,numpy as np
W=__import__('os').environ.get('HEADS_WORK','/home/claude/work/'); w,out=sys.argv[1:3]; J=json.load(open(f'{W}gb/{w}-w.json')); c=json.load(open(f'{W}gb/{w}-w-crop.json')); S=np.fromfile(f'{W}gb/{w}-w-strip.f32',np.float32).reshape(192,-1,4)[::-1]; N=S.shape[1]; a=cv2.imread(f'{W}gb/{w}-w-alone.png'); k=4
x,y,f=S[...,0],J['h']-S[...,1],S[...,2]; x0,x1,y0,y1=int(np.nanmin(x)-25),int(np.nanmax(x)+25),int(np.nanmin(y)-25),int(np.nanmax(y)+25); p=cv2.resize(a[y0:y1,x0:x1],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
for u in range(0,N,N//60):
    q=np.stack([(x[:,u]-x0)*k,(y[:,u]-y0)*k],1).astype(np.int32); col=(0,0,255) if np.median(f[:,u])>0 else (255,80,0); cv2.polylines(p,[np.ascontiguousarray(q[::8])],False,col,1,cv2.LINE_AA); u%(N//12)==0 and cv2.putText(p,f'{u/N:.2f}',tuple(int(v) for v in q[0]),0,.55,(0,255,255),2)
for r in (0,96,191):
    q=np.stack([(x[r]-x0)*k,(y[r]-y0)*k],1).astype(np.int32); cv2.polylines(p,[np.ascontiguousarray(q[::4])],True,(0,255,0),1,cv2.LINE_AA)
cv2.imwrite(out,p,[1,90]); print(p.shape,x0,y0)
