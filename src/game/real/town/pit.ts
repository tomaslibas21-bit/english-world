// A hole in the ground, for what is dug there (the other town's hotel pool: basin.ts). None here.
export const BASIN: [number, number, number, number] = [1e5, 1e5, 1e5, 1e5];
/** What is around a hole in a flat piece of ground. */
export const around = (x0: number, z0: number, x1: number, z1: number): [number, number, number, number][] => [[x0, z0, x1, z1]];
