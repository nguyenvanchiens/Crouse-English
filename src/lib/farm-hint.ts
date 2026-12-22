/**
 * The next thing worth doing on the farm, for the arrow over the map and the line under it: what pays now
 * first (a ripe crop, an order ready to hand over), then what keeps the farm going (feeding, watering with a
 * word, sowing), then what grows it (land to buy). A new player is never left wondering what to do.
 */
import { ANIMALS, CROPS, ITEMS } from "@/content/farm";
import { canDeliver, canFeed, canWater, levelOf, nextPenPrice, nextPlotPrice, nextPondPrice, orderText, penStage, plotStage, type FarmState } from "./farm";
import { giftSpots, type Target } from "./farm-world";
import { canCook, dishesReady } from "./farm-kitchen";
import { bottleWaiting } from "./farm-treasure";
import { dayOf } from "./farm-festival";
import { RECIPES } from "@/content/kitchen";

export interface Hint {
  target: Target;
  /** what to do, in a few words */
  say: string;
}

/** `mail`: a letter waits unopened in the mailbox today */
export function nextStep(f: FarmState, now: number, coins: number, mail = false): Hint | null {
  const ripe = f.plots.findIndex((p) => plotStage(p, now) === "ready");
  if (ripe >= 0) return { target: { kind: "plot", i: ripe }, say: "Crops ready: harvest · thu hoạch" };
  const product = f.pens.findIndex((p) => penStage(p, now) === "ready");
  if (product >= 0) return { target: { kind: "pen", i: product }, say: f.pens[product].water ? "Fish grown: pull the net · kéo lưới" : "Animal goods ready: collect · thu" };
  const ready = f.slots.findIndex((_, i) => canDeliver(f, i));
  if (ready >= 0) return { target: { kind: "npc", i: ready }, say: `Order ready: talk to ${orderText(f.slots[ready].order!).from} · giao hàng` };
  if (dishesReady(f, now) > 0) return { target: { kind: "home", i: 0 }, say: "🍳 Dish ready: take it off the stove · lấy món" };
  if (mail) return { target: { kind: "mail", i: 0 }, say: "📬 A letter came: open the mailbox · đọc thư" };
  const gift = giftSpots(f, now)[0];
  if (gift) return { target: { kind: "gift", i: gift.k }, say: "🎁 A festival gift: open it · mở quà" };
  const hungry = f.pens.findIndex((_, i) => canFeed(f, i, now));
  if (hungry >= 0) return { target: { kind: "pen", i: hungry }, say: f.pens[hungry].water ? "Fish hungry: feed them · cho ăn" : "Animals hungry: feed them · cho ăn" };
  const dry = f.plots.findIndex((_, i) => canWater(f, i, now));
  if (dry >= 0) return { target: { kind: "plot", i: dry }, say: "Water with a word: ripe sooner · tưới cây" };
  const level = levelOf(f.xp);
  const cheapest = Math.min(...CROPS.filter((c) => c.unlock <= level).map((c) => c.seedCost));
  const empty = f.plots.findIndex((p) => !p.crop);
  // no coins for seeds, and goods in the barn: the stall buys them
  if (empty >= 0 && coins < cheapest && Object.values(f.barn).some((n) => n > 0)) return { target: { kind: "shop", i: 0 }, say: "No coins for seeds: sell at the market · bán nông sản" };
  if (empty >= 0 && coins >= cheapest) return { target: { kind: "plot", i: empty }, say: "Empty plot: sow seeds · gieo hạt" };
  const pen = f.pens.findIndex((p) => !p.animal && !p.water);
  const animal = ANIMALS.filter((a) => !a.water && a.unlock <= level).sort((a, b) => a.cost - b.cost)[0];
  if (pen >= 0 && animal && coins >= animal.cost) return { target: { kind: "pen", i: pen }, say: `Empty pen: buy a ${animal.en} · ${animal.vi} (${animal.cost} xu)` };
  const pond = f.pens.findIndex((p) => !p.animal && p.water);
  const fish = ANIMALS.filter((a) => a.water && a.unlock <= level).sort((a, b) => a.cost - b.cost)[0];
  if (pond >= 0 && fish && coins >= fish.cost) return { target: { kind: "pen", i: pond }, say: `Empty pond: stock ${fish.en} · ${fish.vi} (${fish.cost} xu)` };
  // goods in the barn and a pot free: a dish is worth more than what goes into it
  const dish = [...RECIPES].reverse().find((r) => canCook(f, r.id, level));
  if (dish) return { target: { kind: "home", i: 0 }, say: `🍳 Cook in the kitchen: ${ITEMS[dish.dish].dish?.en ?? dish.id} · nấu ăn` };
  const land = nextPlotPrice(f);
  if (land !== null && coins >= land) return { target: { kind: "land", i: 0 }, say: `Buy more land · mở đất (${land} xu)` };
  const pens = nextPenPrice(f);
  if (pens !== null && coins >= pens && level >= 2) return { target: { kind: "pens", i: 0 }, say: `Build more pens · dựng chuồng (${pens} xu)` };
  const ponds = nextPondPrice(f);
  if (ponds !== null && coins >= ponds && level >= 3) return { target: { kind: "ponds", i: 0 }, say: `Dig fish ponds · đào ao (${ponds} xu)` };
  // nothing else to do: the day's bottle on the shore, with a treasure map in it
  if (bottleWaiting(f, dayOf(now))) return { target: { kind: "bottle", i: 0 }, say: "🍾 A bottle on the shore: open it · nhặt chai thư" };
  return null;
}
