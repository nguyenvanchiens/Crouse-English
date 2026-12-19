/**
 * The next thing worth doing on the farm, for the arrow over the map and the line under it: what pays now
 * first (a ripe crop, an order ready to hand over), then what keeps the farm going (feeding, watering with a
 * word, sowing), then what grows it (land to buy). A new player is never left wondering what to do.
 */
import { ANIMALS, CROPS } from "@/content/farm";
import { canDeliver, canFeed, canWater, levelOf, nextPenPrice, nextPlotPrice, nextPondPrice, orderText, penStage, plotStage, type FarmState } from "./farm";
import type { Target } from "./farm-world";

export interface Hint {
  target: Target;
  /** what to do, in a few words */
  say: string;
}

export function nextStep(f: FarmState, now: number, coins: number): Hint | null {
  const ripe = f.plots.findIndex((p) => plotStage(p, now) === "ready");
  if (ripe >= 0) return { target: { kind: "plot", i: ripe }, say: "Cây đã chín: tới thu hoạch" };
  const product = f.pens.findIndex((p) => penStage(p, now) === "ready");
  if (product >= 0) return { target: { kind: "pen", i: product }, say: f.pens[product].water ? "Ao cá đã có cá: tới kéo lưới" : "Vật nuôi có sản phẩm: tới thu" };
  const ready = f.slots.findIndex((_, i) => canDeliver(f, i));
  if (ready >= 0) return { target: { kind: "npc", i: ready }, say: `Đủ hàng rồi: nói chuyện với ${orderText(f.slots[ready].order!).from} để giao` };
  const hungry = f.pens.findIndex((_, i) => canFeed(f, i, now));
  if (hungry >= 0) return { target: { kind: "pen", i: hungry }, say: f.pens[hungry].water ? "Cá đang đói: tới cho ăn" : "Vật nuôi đang đói: tới cho ăn" };
  const dry = f.plots.findIndex((_, i) => canWater(f, i, now));
  if (dry >= 0) return { target: { kind: "plot", i: dry }, say: "Tưới cây: đúng một từ, cây chín sớm hơn" };
  const level = levelOf(f.xp);
  const cheapest = Math.min(...CROPS.filter((c) => c.unlock <= level).map((c) => c.seedCost));
  const empty = f.plots.findIndex((p) => !p.crop);
  // no coins for seeds, and goods in the barn: the stall buys them
  if (empty >= 0 && coins < cheapest && Object.values(f.barn).some((n) => n > 0)) return { target: { kind: "shop", i: 0 }, say: "Hết xu mua hạt: mang nông sản ra sạp chợ bán" };
  if (empty >= 0 && coins >= cheapest) return { target: { kind: "plot", i: empty }, say: "Ô đất đang trống: tới gieo hạt" };
  const pen = f.pens.findIndex((p) => !p.animal && !p.water);
  const animal = ANIMALS.filter((a) => !a.water && a.unlock <= level).sort((a, b) => a.cost - b.cost)[0];
  if (pen >= 0 && animal && coins >= animal.cost) return { target: { kind: "pen", i: pen }, say: `Chuồng trống: mua ${animal.vi} (${animal.cost} xu)` };
  const pond = f.pens.findIndex((p) => !p.animal && p.water);
  const fish = ANIMALS.filter((a) => a.water && a.unlock <= level).sort((a, b) => a.cost - b.cost)[0];
  if (pond >= 0 && fish && coins >= fish.cost) return { target: { kind: "pen", i: pond }, say: `Ao trống: thả ${fish.vi} (${fish.cost} xu)` };
  const land = nextPlotPrice(f);
  if (land !== null && coins >= land) return { target: { kind: "land", i: 0 }, say: `Đủ xu mở thêm đất (${land} xu)` };
  const pens = nextPenPrice(f);
  if (pens !== null && coins >= pens && level >= 2) return { target: { kind: "pens", i: 0 }, say: `Đủ xu dựng thêm chuồng (${pens} xu)` };
  const ponds = nextPondPrice(f);
  if (ponds !== null && coins >= ponds && level >= 3) return { target: { kind: "ponds", i: 0 }, say: `Đủ xu đào ao nuôi cá (${ponds} xu)` };
  return null;
}
