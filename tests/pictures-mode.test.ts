import { expect, it } from "vitest";
import { picturesOn, type Settings } from "../src/state/store";

it.each<{ play: Settings["play"]; scenes?: boolean; illustrated: boolean }>([
  { play: "light", scenes: false, illustrated: true },
  { play: "town", illustrated: false },
  { play: "town", scenes: true, illustrated: true },
])("uses illustrated scenes in $play with scenes=$scenes: $illustrated", ({ play, scenes, illustrated }) => {
  expect(picturesOn({ play, scenes })).toBe(illustrated);
});
