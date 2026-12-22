/** made by scripts/mount-view-sprites.mjs: where each mount is on public/farm/mount-views.png ([x, y, w, h], twice
 * the map's resolution), seen from the front (riding down the map) and from behind (riding up it) */
export const MOUNT_VIEW_SHEET = {"pony":{"front":[0,0,17,36],"back":[19,0,17,36]},"horse":{"front":[0,38,20,42],"back":[22,38,20,42]},"reindeer":{"front":[0,82,29,48],"back":[31,82,29,48]},"camel":{"front":[0,132,21,44],"back":[23,132,21,44]},"unicorn":{"front":[0,178,20,44],"back":[22,178,20,44]}} as const;
