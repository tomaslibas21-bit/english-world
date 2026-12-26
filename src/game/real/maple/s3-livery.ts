// The same paint follows a car from the kerb into traffic.
import * as THREE from "three";

export const cabYellow = "#ffb20e";
export const livery: Record<string, THREE.Color> = {
  taxi: new THREE.Color(cabYellow),
  police: new THREE.Color("#13191d"),
  delivery: new THREE.Color("#e7e9e5"),
  bus: new THREE.Color("#203952"),
  colectivo: new THREE.Color("#e6ebe7"),
};
