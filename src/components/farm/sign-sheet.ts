/** made by scripts/sign-sprites.mjs: where each piece of the signpost is on public/farm/signpost.png ([x, y, w, h],
 * twice the map's resolution), the seam's height down the board and the post's place along it (as a share of its width) */
export const SIGN_SHEET = {"pieces":{"left":[0,0,8,28],"mid":[10,0,7,28],"right":[19,0,8,28],"leftSeam":[29,0,8,28],"midSeam":[39,0,7,28],"rightSeam":[48,0,8,28],"post":[58,0,23,11]},"seam":13.63,"postAt":0.151} as const;
