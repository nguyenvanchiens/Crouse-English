/** Sizes of the fish ponds' sprite sheets in public/farm, written by scripts/pond-sprites.mjs: do not edit by hand. Sprite pixels, two to a map pixel pond and lot: [x, y, w, h] on ponds.png. */
export const POND_SHEETS = {
  "ponds": {
    "w": 108,
    "h": 71,
    "pond": [
      0,
      5,
      108,
      66
    ],
    "lot": [
      108,
      0,
      108,
      71
    ]
  },
  "fish": {
    "cw": 43,
    "ch": 23,
    "ids": [
      "tilapia",
      "salmon",
      "lobster"
    ]
  },
  "ice": {
    "w": 64,
    "h": 54
  }
} as const;
