import type { Ad } from "@/content/ads/types";

export async function loadAdData(): Promise<Ad[]> {
  return (await import("./ads-pc.json")).default as Ad[];
}
