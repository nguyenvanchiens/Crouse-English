/** Sizes of the sprite sheets in public/farm, written by scripts/farm-sprites.mjs: do not edit by hand. Sprite pixels, two to a map pixel (the crop icons and the mascot are at their own size). */
export const SHEETS = {
  "farmer": {
    "cw": 26,
    "ch": 41
  },
  "crops": {
    "cw": 32,
    "ch": 32,
    "icon": 12
  },
  "animals": {
    "cw": 58,
    "ch": 37
  },
  "home": {
    "w": 168,
    "h": 155
  },
  "barn": {
    "w": 160,
    "h": 139
  },
  "shop": {
    "w": 132,
    "h": 135
  },
  "board": {
    "w": 76,
    "h": 86
  },
  "mascot": {
    "w": 60,
    "h": 96
  }
} as const;
