import { beds, type Flower } from "./planting";

// Set the roots in the soil of the old boat, with the taller flowers on the seaward side.
export const planter = {x:15.47,z:-65.15,yaw:-.146};
export const flowers:[number,number,Flower,number][] = [
  [-1.672,.051,"aster",.953],[-1.137,-.129,"hydrangea",.64],[-.491,-.25,"rust",1.01],
  [.076,-.182,"aster",1.08],[.668,-.199,"hydrangea",.675],[1.231,-.059,"rust",1.12],
  [1.667,.025,"mum",.713],[-1.12,.286,"mum",.869],[-.58,.236,"aster",.922],
  [-.038,.277,"mum",.824],[.431,.236,"rust",.824],[.963,.307,"mum",.835]
];
const {x,z,yaw} = planter, c=Math.cos(yaw), s=Math.sin(yaw);
for (const [a,b,f,size] of flowers) beds.push([x+a*c+b*s,z+b*c-a*s,f,size,"vase"]);

