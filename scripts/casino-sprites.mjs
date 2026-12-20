/**
 * The casino's drawn art, from art/farm-src into public/farm. Kept apart from the other sprite scripts so the
 * rest of the farm's sprites are not made again.
 *
 *   node scripts/casino-sprites.mjs
 *
 * casino.png: the casino on the map, at twice the map's resolution like the other buildings (its magenta ground
 * flooded away from the picture's edge, so the reds and pinks inside stay);
 * casino-room.webp: the room inside, wide and roomy, with its four tables drawn in, 320 × 213 map pixels at two pixels each (the
 * generator's mark painted out);
 * casino-blackjack.png: the half-moon blackjack table set in the middle of that room, at two pixels each too;
 * casino-cups.png: the round table of the three cups, beside it;
 * casino-cup.png, casino-ball.png: the cup and the ball played with at that table, at their own pixel size (drawn
 * bigger, their pixels kept square);
 * casino-sicbo.png: the round sic bo table, on the other side of the blackjack table;
 * casino-lid.png, casino-plate.png: the sic bo shaker's golden lid and the plate the dice lie on, at their own size;
 * casino-flight.png: the arcade cabinet of the flight game, against the back wall;
 * casino-plane.png: the yellow biplane flown in that game, at its own size;
 * casino-sky.webp: the sky it flies in, farmland along its foot (the generator's mark covered with the grass beside it);
 * casino-cloud-1..3.png: three clouds that drift past the plane, small to big.
 */
import sharp from "sharp";
import { blobs, outline, quantize, report, save, shrink } from "./sprite-kit.mjs";

const SRC = "art/farm-src";
const OUT = "public/farm";

/** the picture with its ground (the colour at its corner) cleared, flooding in from the edge */
async function keyed(file) {
  const { data, info } = await sharp(file).removeAlpha().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const bg = [data[0], data[1], data[2]];
  const near = (i) => Math.abs(data[i * 4] - bg[0]) + Math.abs(data[i * 4 + 1] - bg[1]) + Math.abs(data[i * 4 + 2] - bg[2]) < 90;
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const i = stack.pop();
    if (seen[i] || !near(i)) continue;
    seen[i] = 1;
    data[i * 4 + 3] = 0;
    const x = i % w;
    if (x > 0) stack.push(i - 1);
    if (x < w - 1) stack.push(i + 1);
    if (i >= w) stack.push(i - w);
    if (i < w * (h - 1)) stack.push(i + w);
  }
  return { data, w, h };
}

/** as keyed, and the ground's colour cleared inside the picture too (between wings, under a stool), with the
   generator's mark in the bottom right corner: only for pictures without pinks of their own */
async function keyedAll(file) {
  const img = await keyed(file);
  const { data, w, h } = img;
  for (let i = 0; i < w * h; i++) {
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    const x = i % w, y = Math.floor(i / w);
    if ((r > 140 && b > 140 && g < 120 && Math.abs(r - b) < 90) || (x > w * 0.74 && y > h * 0.935)) data[i * 4 + 3] = 0;
  }
  return img;
}

// the house: 68 map pixels across (its lot is 60), standing on the lot's foot
{
  const img = await keyed(`${SRC}/casino-raw-2.webp`);
  const b = blobs(img, 30, 5000).sort((p, q) => q.w * q.h - p.w * p.h)[0];
  report("casino", [[b]]);
  const W = 136;
  const s = outline(quantize(await shrink(img, b, W, (b.h * W) / b.w), 48));
  await save(s, `${OUT}/casino.png`);
  console.log("casino", s.w, s.h);
}

// the blackjack table: 42 map pixels across, its stools along the round side
{
  const img = await keyed(`${SRC}/casino-blackjack-raw-1.webp`);
  const b = blobs(img, 30, 5000).sort((p, q) => q.w * q.h - p.w * p.h)[0];
  report("casino-blackjack", [[b]]);
  const W = 84;
  const s = outline(quantize(await shrink(img, b, W, (b.h * W) / b.w), 40));
  await save(s, `${OUT}/casino-blackjack.png`);
  console.log("casino-blackjack", s.w, s.h);
}

// the cups table: 36 map pixels across, its two stools in front
{
  const img = await keyed(`${SRC}/casino-cups-raw-1.webp`);
  const b = blobs(img, 30, 5000).sort((p, q) => q.w * q.h - p.w * p.h)[0];
  report("casino-cups", [[b]]);
  const W = 72;
  const s = outline(quantize(await shrink(img, b, W, (b.h * W) / b.w), 40));
  await save(s, `${OUT}/casino-cups.png`);
  console.log("casino-cups", s.w, s.h);
}

// the cup and the ball: the two biggest things in the picture, the cup the wider (the generator's mark is smaller)
{
  const img = await keyed(`${SRC}/casino-cup-raw-1.webp`);
  const [a, b] = blobs(img, 30, 5000).sort((p, q) => q.w * q.h - p.w * p.h);
  const [cup, ball] = a.w >= b.w ? [a, b] : [b, a];
  report("casino-cup", [[cup, ball]]);
  const c = quantize(await shrink(img, cup, 44, (cup.h * 44) / cup.w), 24);
  await save(c, `${OUT}/casino-cup.png`);
  const r = quantize(await shrink(img, ball, 16, (ball.h * 16) / ball.w), 12);
  await save(r, `${OUT}/casino-ball.png`);
  console.log("casino-cup", c.w, c.h, "casino-ball", r.w, r.h);
}

// the sic bo table: 38 map pixels across, as the cups table
{
  const img = await keyed(`${SRC}/casino-sicbo-raw-1.webp`);
  const b = blobs(img, 30, 5000).sort((p, q) => q.w * q.h - p.w * p.h)[0];
  report("casino-sicbo", [[b]]);
  const W = 76;
  const s = outline(quantize(await shrink(img, b, W, (b.h * W) / b.w), 40));
  await save(s, `${OUT}/casino-sicbo.png`);
  console.log("casino-sicbo", s.w, s.h);
}

// the shaker: the lid (the taller of the two) and the plate
{
  const img = await keyed(`${SRC}/casino-shaker-raw-1.webp`);
  const [a, b] = blobs(img, 30, 5000).sort((p, q) => q.w * q.h - p.w * p.h);
  const [lid, plate] = a.h >= b.h ? [a, b] : [b, a];
  report("casino-shaker", [[lid, plate]]);
  const l = quantize(await shrink(img, lid, 48, (lid.h * 48) / lid.w), 24);
  await save(l, `${OUT}/casino-lid.png`);
  const p = quantize(await shrink(img, plate, 50, (plate.h * 50) / plate.w), 20);
  await save(p, `${OUT}/casino-plate.png`);
  console.log("casino-lid", l.w, l.h, "casino-plate", p.w, p.h);
}

// the flight cabinet: 22 map pixels across, its stool in front
{
  const img = await keyedAll(`${SRC}/casino-flight-raw-1.webp`);
  const b = blobs(img, 30, 5000).sort((p, q) => q.w * q.h - p.w * p.h)[0];
  report("casino-flight", [[b]]);
  const W = 44;
  const s = outline(quantize(await shrink(img, b, W, (b.h * W) / b.w), 40));
  await save(s, `${OUT}/casino-flight.png`);
  console.log("casino-flight", s.w, s.h);
}

// the plane: 64 pixels across, drawn bigger in the game with its pixels kept square
{
  const img = await keyedAll(`${SRC}/casino-plane-raw-1.webp`);
  const b = blobs(img, 30, 5000).sort((p, q) => q.w * q.h - p.w * p.h)[0];
  report("casino-plane", [[b]]);
  const s = outline(quantize(await shrink(img, b, 64, (b.h * 64) / b.w), 32));
  await save(s, `${OUT}/casino-plane.png`);
  console.log("casino-plane", s.w, s.h);
}

// the sky: the mark in the bottom right covered with the grass to its left, then made smaller
{
  const src = `${SRC}/casino-sky-raw-1.webp`;
  const { width: w, height: h } = await sharp(src).metadata();
  const box = { left: Math.round(w * 0.86), top: Math.round(h * 0.875), width: Math.round(w * 0.135), height: Math.round(h * 0.07) };
  const patch = await sharp(src).extract({ ...box, left: box.left - box.width - 20 }).toBuffer();
  // (sharp resizes before it composites: the patch goes on first, in a pass of its own)
  const covered = await sharp(src).composite([{ input: patch, left: box.left, top: box.top }]).png().toBuffer();
  await sharp(covered)
    .resize(960, 480, { kernel: "lanczos3" })
    .webp({ quality: 88 })
    .toFile(`${OUT}/casino-sky.webp`);
  console.log("casino-sky 960x480");
}

// the clouds: the three biggest things in the picture, from the left
{
  const img = await keyedAll(`${SRC}/casino-clouds-raw-1.webp`);
  const three = blobs(img, 30, 5000).sort((p, q) => q.w * q.h - p.w * p.h).slice(0, 3).sort((p, q) => p.x - q.x);
  report("casino-clouds", [three]);
  for (const [k, b] of three.entries()) {
    const W = [36, 48, 60][k];
    const s = quantize(await shrink(img, b, W, (b.h * W) / b.w), 12);
    await save(s, `${OUT}/casino-cloud-${k + 1}.png`);
    console.log(`casino-cloud-${k + 1}`, s.w, s.h);
  }
}

// the room: the mark in the bottom right (pale, grey pixels over the palm's pot) filled in from round it
{
  const src = `${SRC}/casino-room-raw-3.webp`;
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const box = { x0: 1590, y0: 1150, x1: 1865, y1: 1222 };
  const mark = new Uint8Array(w * info.height);
  for (let y = box.y0; y <= box.y1; y++)
    for (let x = box.x0; x <= box.x1; x++) {
      const i = (y * w + x) * 3;
      const mx = Math.max(data[i], data[i + 1], data[i + 2]);
      const mn = Math.min(data[i], data[i + 1], data[i + 2]);
      if (mx > 150 && (mx - mn) / mx < 0.35) mark[y * w + x] = 1;
    }
  const grown = mark.slice();
  for (let y = box.y0; y <= box.y1; y++)
    for (let x = box.x0; x <= box.x1; x++)
      if (mark[y * w + x]) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) grown[(y + dy) * w + x + dx] = 1;
  let left = grown.reduce((a, v) => a + v, 0);
  while (left) {
    const fill = [];
    for (let y = box.y0 - 4; y <= box.y1 + 4; y++)
      for (let x = box.x0 - 4; x <= box.x1 + 4; x++) {
        const q = y * w + x;
        if (!grown[q]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (const o of [q - 1, q + 1, q - w, q + w]) if (!grown[o]) { r += data[o * 3]; g += data[o * 3 + 1]; b += data[o * 3 + 2]; n++; }
        if (n) fill.push([q, r / n, g / n, b / n]);
      }
    for (const [q, r, g, b] of fill) { data[q * 3] = r; data[q * 3 + 1] = g; data[q * 3 + 2] = b; grown[q] = 0; }
    left -= fill.length;
    if (!fill.length) break;
  }
  await sharp(data, { raw: { width: w, height: info.height, channels: 3 } })
    .resize(640, 426, { kernel: "lanczos3" })
    .sharpen({ sigma: 0.6 })
    .webp({ quality: 90 })
    .toFile(`${OUT}/casino-room.webp`);
  console.log("casino-room 640x426");
}
