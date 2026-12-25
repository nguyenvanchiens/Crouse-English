/**
 * The lands beyond the farm, each its own map: the Pine Forest at the west end of the road, Sunny Beach down the
 * trail south of the lake, and the Snowy Peaks up the path north out of the forest. Each has things to pick up
 * that come back every day, a few of them rare.
 */

export type RegionId = "forest" | "beach" | "peaks";
/** where the farmer can be outdoors: the farm (with its village, orchard and wood round it) or one of the lands */
export type Place = "farm" | RegionId;

export interface RegionKind {
  id: RegionId;
  en: string;
  vi: string;
  emoji: string;
  /** what is found there, the commoner ones more often; a rare one now and then */
  finds: { item: string; weight: number }[];
  /** how many things lie about on a day */
  perDay: number;
}

export const REGIONS: Record<RegionId, RegionKind> = {
  forest: {
    id: "forest",
    en: "Pine Forest",
    vi: "Rừng Thông",
    emoji: "🌲",
    finds: [
      { item: "mushroom", weight: 5 },
      { item: "blackberry", weight: 4 },
      { item: "pinecone", weight: 5 },
      { item: "truffle", weight: 1 },
    ],
    perDay: 14,
  },
  beach: {
    id: "beach",
    en: "Sunny Beach",
    vi: "Bãi Biển",
    emoji: "🏖️",
    finds: [
      { item: "seashell", weight: 6 },
      { item: "starfish", weight: 4 },
      { item: "coral", weight: 3 },
      { item: "pearl", weight: 1 },
    ],
    perDay: 14,
  },
  peaks: {
    id: "peaks",
    en: "Snowy Peaks",
    vi: "Núi Tuyết",
    emoji: "🏔️",
    finds: [
      { item: "snowberry", weight: 5 },
      { item: "icicle", weight: 5 },
      { item: "frostflower", weight: 3 },
      { item: "icecrystal", weight: 1 },
    ],
    perDay: 14,
  },
};

export const PLACES: { id: Place; en: string; vi: string; emoji: string }[] = [
  { id: "farm", en: "The Farm", vi: "Nông trại", emoji: "🏡" },
  ...Object.values(REGIONS).map(({ id, en, vi, emoji }) => ({ id, en, vi, emoji })),
];
export const placeOf = (id: Place) => PLACES.find((p) => p.id === id)!;
