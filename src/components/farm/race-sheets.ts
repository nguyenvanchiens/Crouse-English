/** Sizes of the race track's drawn art in public/farm and where its lanes are, written by scripts/race-sprites.mjs: do not edit by hand. The house in sprite pixels (two to a map pixel), the runners' cells in sprite pixels (two to a track pixel), the track in track pixels. */
export const RACE_SHEETS = {
  "house": {
    "w": 176,
    "h": 172
  },
  "runners": {
    "cw": 44,
    "ch": 35,
    "frames": 4,
    "ids": [
      "rabbit",
      "dog",
      "goat",
      "pig",
      "duck",
      "tortoise"
    ]
  },
  "track": {
    "w": 320,
    "h": 180,
    "laneY0": 67.19,
    "laneH": 14.9,
    "startX": 30,
    "finishX": 279.69,
    "crowd": [
      21.88,
      48.75
    ],
    "bays": [
      9.69,
      59.38,
      109.38,
      159.38,
      212.5,
      262.5,
      312.5
    ]
  }
} as const;
