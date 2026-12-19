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
  },
  "goods": {
    "icon": 12,
    "ids": [
      "egg",
      "wool",
      "milk",
      "honey",
      "apple",
      "orange",
      "lemon",
      "peach"
    ]
  }
} as const;

/** The land's frames on land.png: [x, y, w, h, ax, ay] in sprite pixels, (ax, ay) the point each stands on. */
export const LAND = {"plot":[[0,0,68,68,0,0],[69,0,68,68,0,0],[138,0,68,68,0,0]],"pen":[[0,69,116,71,0,0],[117,69,116,72,0,0]],"pond":[[0,142,341,128,0,0]],"oak":[[0,271,75,92,38,92],[76,271,80,92,37,92]],"pine":[[0,364,56,96,29,96],[57,364,47,88,23,88]],"apple":[[0,461,76,88,38,88]],"bush":[[0,550,30,28,14,28],[31,550,34,30,17,30]],"rock":[[0,581,30,26,14,26],[31,581,18,14,8,14]],"stump":[[0,608,32,24,16,24]],"flowers":[[0,633,26,24,12,24],[27,633,23,22,11,22]],"grass":[[0,658,16,18,8,18],[17,658,19,22,10,22]],"sign":[[0,681,35,48,18,48]],"signpost":[[0,730,28,44,12,44]],"hay":[[0,775,25,24,10,24]],"scarecrow":[[0,800,46,52,21,52]],"shelf":[[0,853,92,30,0,0],[93,853,108,46,0,0]],"cottage":[[0,900,116,114,58,114],[117,900,116,114,58,114],[234,900,116,114,58,114],[351,900,116,109,58,109],[468,900,116,109,58,109]],"lot":[[0,1015,112,78,0,0]],"basket":[[0,1094,60,38,0,0]],"gate":[[0,1133,128,111,64,111]]} as const;
