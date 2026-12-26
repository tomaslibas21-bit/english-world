// Whatever moves about the town and is heard from where it is just now: put it here, keep its place up to date, take it out when it
// goes. The desk does the rest (distance, walls, left and right), and nothing sounds when the look's sound is off.
//   const bike: Noisy = { x, z, loop: "bike", loud: -20 }; NOISY.add(bike);  bike.x = ...;  bike.rate = 0.6 + v * 0.1;  NOISY.delete(bike);
//   dog.call = "dog";   (once, from where it is; it is cleared as soon as it has been heard)
/** loops: "scooter", "bike", "engine", "diesel", "tyres", "water", "fry"; calls: "dog", "cat", "grackle", "dove", "gull", "warbler", "wings", "flag", "china", "carDoor", "horn", "cart" */
export interface Noisy { x: number; z: number; /** what goes round while it is there, how loud (dB: a passing car is -18, a step -14), how fast */ loop?: string; loud?: number; rate?: number; /** one sound, once */ call?: string | null; callLoud?: number }
export const NOISY = new Set<Noisy>();
