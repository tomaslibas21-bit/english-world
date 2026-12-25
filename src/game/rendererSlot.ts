// The canvas the game is played on may have been made before the game itself: the realistic look does that while somebody still fills in the title page (real/early.ts).
// Nobody else puts anything in here, and then the game makes its own as ever.
import type * as THREE from "three";
/** `take`: hands the canvas over, if there is one of this kind. */
export const rendererSlot: { take: ((kind: THREE.WebGLRendererParameters) => THREE.WebGLRenderer | null) | null } = { take: null };
