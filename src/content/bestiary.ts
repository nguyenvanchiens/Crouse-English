/**
 * The Monster Book: a page for every monster of the Monster Wood and the stages after it. Each page has one short
 * English sentence about the monster (said aloud on a tap) with its Vietnamese, so the book is also a reader of
 * plain descriptive English: adjectives, verbs of moving, and the present simple. A monster beaten often enough
 * earns stars on its page: coins once for each, and the farmer hits that kind a little harder.
 */
import type { MonsterId } from "./battle";

export interface Lore {
  en: string;
  vi: string;
}

export const LORE: Record<MonsterId, Lore> = {
  // the Monster Wood
  slime: { en: "A slime is soft and sticky, and it bounces toward you.", vi: "Quái nhầy mềm và dính, nó nảy về phía bạn." },
  bat: { en: "Bats are fast and hard to hit, because they never fly straight.", vi: "Dơi nhanh và khó đánh trúng, vì chúng không bao giờ bay thẳng." },
  mushroom: { en: "This mushroom is slow, but it is tougher than it looks.", vi: "Cây nấm này chậm, nhưng nó lì hơn vẻ ngoài." },
  skeleton: { en: "A skeleton keeps its distance and throws bones at you.", vi: "Bộ xương giữ khoảng cách và ném xương vào bạn." },
  wolf: { en: "The wolf crouches low, then suddenly charges.", vi: "Con sói cúi thấp người, rồi bất ngờ lao tới." },
  ghost: { en: "A ghost fades away, so you cannot hit it while it is invisible.", vi: "Con ma mờ dần đi, nên bạn không đánh được khi nó đang tàng hình." },
  golem: { en: "The golem is made of stone. When it slams the ground, step back.", vi: "Người đá làm bằng đá. Khi nó đập xuống đất, hãy lùi lại." },
  kingslime: { en: "The king slime splits into small slimes when it gets hurt.", vi: "Vua quái nhầy tách ra thành quái nhầy nhỏ khi bị thương." },
  // the Frozen Cave
  iceslime: { en: "An ice slime is cold to touch and harder than a normal slime.", vi: "Quái nhầy băng lạnh khi chạm vào và cứng hơn quái nhầy thường." },
  icebat: { en: "Frost bats live in dark caves and hunt in groups.", vi: "Dơi băng sống trong hang tối và đi săn theo đàn." },
  icegolem: { en: "A small ice golem walks slowly, but it never stops.", vi: "Người băng nhỏ đi chậm, nhưng không bao giờ dừng lại." },
  snowman: { en: "This snowman is not friendly: it throws snowballs at your head.", vi: "Người tuyết này không thân thiện: nó ném cầu tuyết vào đầu bạn." },
  frostwolf: { en: "A frost wolf's white fur hides it in the snow.", vi: "Bộ lông trắng giúp sói tuyết ẩn mình trong tuyết." },
  yeti: { en: "The yeti is huge and hairy, and it calls ice slimes to help it.", vi: "Người tuyết khổng lồ to lớn và đầy lông, nó gọi quái nhầy băng đến giúp." },
  frostgiant: { en: "The frost giant throws boulders at the place where you are standing.", vi: "Khổng lồ băng giá ném đá tảng vào chỗ bạn đang đứng." },
  // the Volcano
  lavaslime: { en: "A lava slime is so hot that the ground smokes under it.", vi: "Quái nhầy dung nham nóng đến mức mặt đất bốc khói dưới nó." },
  firebat: { en: "Fire bats leave a trail of sparks behind them.", vi: "Dơi lửa để lại một vệt tia lửa phía sau." },
  magmagolem: { en: "A magma golem is heavy and glows red inside.", vi: "Người dung nham nặng nề và phát sáng đỏ bên trong." },
  imp: { en: "The fire imp is small and naughty, and it throws fireballs.", vi: "Tiểu quỷ lửa nhỏ và tinh nghịch, nó ném cầu lửa." },
  hellhound: { en: "A hellhound has burning eyes and very sharp teeth.", vi: "Chó săn địa ngục có đôi mắt rực lửa và hàm răng rất sắc." },
  titan: { en: "The lava titan is as tall as a house and shakes the earth.", vi: "Khổng lồ dung nham cao như một ngôi nhà và làm rung chuyển mặt đất." },
  phoenix: { en: "The phoenix circles high above you and rains fire down.", vi: "Phượng hoàng lửa lượn vòng trên cao và trút lửa xuống." },
  // the Desert
  sandslime: { en: "A sand slime hides under the sand and jumps out without warning.", vi: "Quái nhầy cát nấp dưới cát và nhảy ra không báo trước." },
  vulture: { en: "Vultures wait patiently, then dive at anyone who looks weak.", vi: "Kền kền kiên nhẫn chờ đợi, rồi lao xuống bất kỳ ai trông yếu ớt." },
  sandgolem: { en: "A sand golem falls apart and builds itself again.", vi: "Người cát vỡ vụn ra rồi tự ghép lại." },
  cactus: { en: "This cactus can walk, and its spines are like needles.", vi: "Cây xương rồng này biết đi, và gai của nó như kim." },
  fennec: { en: "The desert fox has big ears and hears every step you take.", vi: "Cáo sa mạc có đôi tai to và nghe thấy từng bước chân của bạn." },
  sphinx: { en: "The sphinx is ancient and wise, but it is not kind to strangers.", vi: "Tượng nhân sư cổ xưa và thông thái, nhưng không tử tế với người lạ." },
  djinn: { en: "A djinn lives in a lamp and flies on the desert wind.", vi: "Thần đèn sống trong cây đèn và bay theo gió sa mạc." },
  // the Tomb
  scarab: { en: "Scarabs crawl out of the walls when the tomb is opened.", vi: "Bọ hung bò ra từ các bức tường khi lăng mộ được mở." },
  falcon: { en: "The falcon has excellent eyes and strikes from the sky.", vi: "Chim ưng có đôi mắt tuyệt vời và tấn công từ trên trời." },
  guardian: { en: "A tomb guardian has protected the king for three thousand years.", vi: "Tượng giữ mộ đã bảo vệ nhà vua suốt ba nghìn năm." },
  mummy: { en: "A mummy is wrapped in old cloth, and its curse drains your mana.", vi: "Xác ướp được quấn trong vải cũ, và lời nguyền của nó hút mana của bạn." },
  jackal: { en: "Jackals are clever hunters that attack from the side.", vi: "Chó rừng là thợ săn khôn ngoan, chúng tấn công từ bên hông." },
  pharaoh: { en: "The pharaoh was a powerful king, and he wants his gold back.", vi: "Pharaoh từng là một vị vua quyền lực, và ông ta muốn lấy lại vàng." },
  anubis: { en: "Anubis guards the way between life and death.", vi: "Thần Anubis canh giữ con đường giữa sự sống và cái chết." },
  // the Swamp
  bogslime: { en: "A bog slime is green and smells terrible.", vi: "Quái nhầy độc màu xanh và bốc mùi kinh khủng." },
  mosquito: { en: "This mosquito is the size of a cat, and just as annoying as a small one.", vi: "Con muỗi này to bằng con mèo, và cũng phiền như con muỗi nhỏ." },
  zombie: { en: "Zombies are slow and clumsy, but there are always more of them.", vi: "Thây ma chậm chạp và vụng về, nhưng chúng lúc nào cũng đông hơn." },
  shaman: { en: "The goblin shaman mixes poison in a pot and throws it at you.", vi: "Yêu tinh pháp sư pha thuốc độc trong nồi và ném vào bạn." },
  croc: { en: "A crocodile waits quietly in the water, then bites.", vi: "Cá sấu lặng lẽ chờ dưới nước, rồi đớp." },
  hydra: { en: "The hydra has many heads: cut one off and it is still angry.", vi: "Rắn chín đầu có nhiều đầu: chặt một cái thì nó vẫn còn giận dữ." },
  witch: { en: "The witch flies on her broom and laughs as she casts spells.", vi: "Phù thủy bay trên cây chổi và cười khi niệm phép." },
  // the Dark Castle
  shadowslime: { en: "A shadow slime is almost invisible in the dark.", vi: "Quái nhầy bóng tối gần như vô hình trong bóng tối." },
  vampire: { en: "A vampire bat drinks blood and never sleeps at night.", vi: "Dơi hút máu uống máu và không bao giờ ngủ vào ban đêm." },
  darkknight: { en: "The dark knight wears black armour and never says a word.", vi: "Hiệp sĩ bóng tối mặc giáp đen và không bao giờ nói một lời." },
  wraith: { en: "A wraith is a cold spirit that appears and disappears.", vi: "Bóng ma là một linh hồn lạnh lẽo, lúc hiện lúc biến." },
  archer: { en: "The skeleton archer never misses twice.", vi: "Xương cung thủ không bao giờ bắn trượt hai lần." },
  demonlord: { en: "The demon lord rules the castle and is the strongest of all monsters.", vi: "Chúa quỷ cai trị lâu đài và mạnh nhất trong tất cả quái vật." },
  blackdragon: { en: "The black dragon sleeps on a mountain of gold and breathes dark fire.", vi: "Rồng đen ngủ trên núi vàng và phun lửa đen." },
  // the beach's own
  crab: { en: "A crab walks sideways and pinches with its big claws.", vi: "Con cua bò ngang và kẹp bằng đôi càng to." },
  jellyfish: { en: "A jellyfish floats near the water and shoots tiny sparks.", vi: "Con sứa trôi gần mặt nước và bắn ra tia điện nhỏ." },
  seagull: { en: "A seagull dives from the sky to steal your lunch.", vi: "Chim hải âu lao từ trên trời xuống để giật bữa trưa của bạn." },
  seaturtle: { en: "The spiky turtle is slow, but its shell is very hard.", vi: "Rùa gai chậm chạp, nhưng mai của nó rất cứng." },
  pirate: { en: "A skeleton pirate still looks for gold on the beach.", vi: "Cướp biển xương vẫn đi tìm vàng trên bãi biển." },
  kingcrab: { en: "The king crab hides in its golden shell when it is hurt.", vi: "Cua hoàng đế thu mình vào chiếc mai vàng khi bị thương." },
  kraken: { en: "The kraken rises from the sea and smashes the sand with its arms.", vi: "Bạch tuộc khổng lồ trồi lên từ biển và đập xúc tu xuống cát." },
};

/**
 * Stars on a monster's page: beaten this many times (a common monster, or a boss), the coins each star pays once,
 * and how much harder the farmer hits that kind for each star.
 */
export const MASTERY = {
  common: [10, 50, 200],
  boss: [1, 5, 20],
  coins: { common: [5, 15, 40], boss: [15, 40, 100] },
  dmg: 0.05,
  /** a whole stage's page, every monster on it with a star at least: once */
  page: 30,
} as const;
