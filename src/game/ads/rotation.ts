import type { Ad, AdKind } from "../../content/ads/types";
import { readAdsSeen, type AdsSeen } from "../../state/adsSeen";

export const AD_AWAY_SECONDS = 40;
export const AD_SEEN_SECONDS = 2;

interface Mount {
  id: string;
  kind: AdKind;
  near?: string;
  preferSong?: boolean;
  preferSurf?: boolean;
}

const surfRefs = new Set(["harbor-surf", "surf", "beach", "sea"]);

function isSurfAd(ad: Ad) {
  return ad.sponsor === "harbor-surf" || (ad.subject === "game"
    && (surfRefs.has(ad.sponsor) || surfRefs.has(ad.find ?? "")
      || (ad.picture.kind === "render" && surfRefs.has(ad.picture.ref))));
}

interface Placement {
  ad: Ad;
  lastVisible: number;
  visibleSince?: number;
  seen: boolean;
}

export class AdRotation {
  private readonly byKind = new Map<AdKind, Ad[]>();
  private readonly placements = new Map<string, Placement>();
  private tomasShown = false;
  private saved: AdsSeen;

  constructor(ads: readonly Ad[], saved: AdsSeen | undefined, private readonly save: (value: AdsSeen) => void,
    private readonly random = Math.random, private readonly opened?: (target: NonNullable<Ad["open"]>) => boolean) {
    this.saved = readAdsSeen(saved);
    for (const ad of ads) for (const kind of ad.spots) {
      const pool = this.byKind.get(kind);
      if (pool) pool.push(ad);
      else this.byKind.set(kind, [ad]);
    }
  }

  seen() { return this.saved.ids.slice(); }
  at(id: string) { return this.placements.get(id)?.ad; }
  release(id: string) { this.placements.delete(id); }

  expired(id: string, now: number) {
    const current = this.placements.get(id);
    return !!current && now - current.lastVisible >= AD_AWAY_SECONDS;
  }

  available(ad: Ad, id: string) {
    if (this.at(id) === ad) return true;
    return (ad.subject !== "tomas" || !this.tomasShown)
      && ![...this.placements.values()].some((entry) => entry.ad === ad);
  }

  place(mount: Mount, ad: Ad, now: number) {
    if (!ad.spots.includes(mount.kind) || !this.available(ad, mount.id)) return false;
    if (this.at(mount.id) === ad) return true;
    this.placements.set(mount.id, { ad, lastVisible: now, seen: false });
    if (ad.subject === "tomas") this.tomasShown = true;
    return true;
  }

  choose(mount: Mount, now: number): Ad | undefined {
    const previous = this.at(mount.id);
    const eligible = (this.byKind.get(mount.kind) ?? []).filter((ad) => ad.subject !== "tomas" || !this.tomasShown);
    const cycle = new Set(this.saved.cycles[mount.kind] ?? []);
    const unseen = eligible.filter((ad) => !cycle.has(ad.id));
    const free = (ad: Ad) => this.available(ad, mount.id);
    let pool = (unseen.length ? unseen : eligible).filter(free);
    if (!pool.length) return previous;
    if (pool.length > 1) pool = pool.filter((ad) => ad !== previous);
    else if (pool[0] === previous && unseen.length) return previous;
    if (!unseen.length) this.cycle(mount.kind, []);
    if (mount.preferSurf) {
      const local = pool.filter(isSurfAd);
      if (local.length) pool = local;
    }
    const weights = pool.map((ad) => (ad.subject === "tomas" ? 0.04 : 1)
      * (mount.preferSong && ad.open?.kind === "song" && ad.picture.kind === "cover" ? 8 : 1)
      * (ad.sponsor === mount.near ? 4 : 1) * (ad.open && this.opened && !this.opened(ad.open) ? 1.3 : 1));
    let point = this.random() * weights.reduce((sum, weight) => sum + weight, 0);
    const chosen = pool.find((_ad, index) => (point -= weights[index]) < 0) ?? pool[pool.length - 1];
    if (chosen === previous) this.release(mount.id);
    this.place(mount, chosen, now);
    return chosen;
  }

  observe(id: string, visible: boolean, near: boolean, now: number) {
    const current = this.placements.get(id);
    if (!current) return;
    if (visible) current.lastVisible = now;
    if (!visible || !near) current.visibleSince = undefined;
    else if (!current.seen) {
      current.visibleSince ??= now;
      if (now - current.visibleSince >= AD_SEEN_SECONDS) {
        current.seen = true;
        this.mark(current.ad);
      }
    }
  }

  mark(ad: Ad) {
    const ids = this.saved.ids.includes(ad.id) ? this.saved.ids : [...this.saved.ids, ad.id];
    const cycles = { ...this.saved.cycles };
    let changed = ids !== this.saved.ids;
    for (const kind of ad.spots) {
      const previous = cycles[kind] ?? [];
      if (!previous.includes(ad.id)) {
        cycles[kind] = [...previous, ad.id];
        changed = true;
      }
    }
    if (changed) this.save(this.saved = { version: 1, ids, cycles });
  }

  private cycle(kind: AdKind, ids: string[]) {
    this.save(this.saved = { ...this.saved, cycles: { ...this.saved.cycles, [kind]: ids } });
  }
}
