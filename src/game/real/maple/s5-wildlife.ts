import type { Kind } from "@/game/real/life/zoo";
import { ss } from "@/game/real/life/legs";

// Reuse the joint weights, feather fans and all three meshes in life.bin.
// Change the silhouette and coat once on loading. Shadows use the same points.
export function wildlife(source:Kind,name:"squirrel"|"cormorant"|"songbird"):Kind {
  const a=source.at;
  const squirrel=name==="squirrel",bird=name==="songbird";
  // Shorter legs, with the feet left on the same plane. Shorten the
  // skeleton by the same amount so the moving knee still meets the foot.
  const height=(y:number)=>squirrel?y-.057*ss(.019,.151,y)+.32*Math.max(0,y-.249)
    :bird?y-.033*ss(.008,.113,y)-.018*ss(.172,.232,y):y;
  const J=source.J.slice();
  for(let i=1;i<J.length;i+=3) J[i]=height(J[i]);
  return {...source,name,J,lod:source.lod.map(l=>{
    const g=l.g.clone(),P=g.getAttribute("position").array as Float32Array;
    const mask=g.getAttribute("color"),skin=g.getAttribute("aK");
    for(let i=0;i<l.n;i++) {
      const j=3*i,x=P[j],y=P[j+1],z=P[j+2],k=l.B[j],part=skin.getX(i);
      if(name==="squirrel") {
        if(z<-.164 && y>.161) {
          // A broad brush with pale guard hairs along the sides.
          const t=ss(-.164,-.275,z),tip=ss(-.37,-.421,z);
          const axis=.213-.003*ss(-.224,-.29,z)+.003*ss(-.29,-.355,z)+.019*ss(-.355,-.413,z);
          const w=t*(1-.68*tip);
          const ang=Math.atan2(y-axis,x),r=Math.hypot(y-axis,x)+.032*w;
          P[j]=Math.cos(ang)*r; P[j+1]=axis+Math.sin(ang)*r*(1+.17*w);
          mask.setXY(i,.48+.34*w,.56*ss(.004,.012,Math.abs(x))*t+.26*tip);
        } else if(k===a.earL || k===a.earR) {
          P[j]=x*1.04;
          P[j+1]=Math.min(y,.308)+Math.atan(Math.max(0,y-.308)*38)*.033;
        } else if(y>.235 && z>.127) {
          P[j]=x*1.38;
          if(part===2) P[j]*=1.19;
          P[j+2]=.127+(z-.127)*1.12+.34*Math.max(0,z-.192);
          if(part===0) mask.setXY(i,.12,.19+.51*ss(.278,.259,y));
        } else if(part===0) {
          mask.setXY(i,.16+.26*ss(.17,.254,y),Math.max(mask.getY(i),.78*ss(.174,.131,y)*ss(.07,.105,y)));
          P[j]*=1+.38*ss(.05,.13,y);
        }
      } else if(name==="cormorant") {
        // Bring the hook forward. The small patch of bare skin ends at the jaw.
        if(k===a.jaw || (k===a.head && part===5)) {
          const jaw=k===a.jaw,t=Math.max(0,z-.2),v=y-.662+t*.94;
          P[j]=x*.7;
          P[j+1]=.662-.187*t+.51*v+(jaw?.003:0)-.014*ss(.411,.43,z);
          P[j+2]=Math.min(z,.2)+.416*t;
          if(jaw && z>.244) skin.setX(i,5);
        }
        if(k===a.tail) P[j+2]+=.46*Math.min(0,z+.292);
        if(k===a.neck1 || k===a.neck2) P[j]*=.85;
        if((k===a.legL || k===a.legR || k===a.shankL || k===a.shankR || k===a.toeL || k===a.toeR) && part===1) skin.setX(i,5);
      } else {
        if(k===a.tail) P[j+2]-=.55*Math.min(0,z+.081);
        if(k===a.head) {
          P[j]*=1.46;
          if(z>.112) P[j+2]=.112+.59*(z-.112);
          if(part===5) P[j+1]+=.22*(y-.242);
          // A dark cap, a pale brow and a fine line through the eye.
          if(part===0) {
            const eye=ss(.007,.002,Math.abs(y-.245));
            const cap=ss(.249,.254,y);
            mask.setXY(i,.85*(eye+cap),.74*(1-eye)*(1-cap));
          }
        }
        if(k===a.root || k===a.neck1 || k===a.neck2) {
          const chest=ss(.084,.145,y)*ss(.228,.17,y)*ss(-.027,.058,z);
          P[j]*=1.26+.18*chest;
          P[j+1]-=.013*chest;
          P[j+2]+=.016*chest;
          if(part===0) {
            const bib=ss(.065,.083,z)*ss(.185,.222,y)*ss(.013,.005,Math.abs(x));
            mask.setXY(i,.91*bib,(1-bib)*.87*ss(.205,.146,y));
          }
        } else if(k===a.foldL || k===a.foldR) {
          P[j]*=1.17;
          const stripe=ss(.012,.002,Math.abs(z-.63*(y-.15)+.04));
          mask.setXY(i,.78*(1-stripe),.7*stripe);
        }
      }
      P[j+1]=height(P[j+1]);
    }
    return {...l,g,P};
  })};
}
