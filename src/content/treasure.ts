/**
 * The treasure hunt: each day a bottle washes up on the lake's shore with a map inside, a few lines of directions
 * in English (behind, between, to the left of, where the path meets the road). The learner reads them, walks there
 * and digs; reading them without the Vietnamese pays a little more.
 */

/** what a treasure found pays: coins, more for reading the map in English only, and farm XP */
export const TREASURE = { coins: 15, english: 5, xp: 5 } as const;

export interface TreasureClue {
  id: string;
  /** where it is buried: a place of the map (lib/farm-treasure.ts) */
  place: string;
  en: string;
  vi: string;
  /** the words of place to keep */
  key: { en: string; vi: string };
}

export const CLUES: TreasureClue[] = [
  {
    id: "barn",
    place: "barn-behind",
    en: "Walk to the big red barn and go around it. The treasure is buried behind the barn, right in the middle.",
    vi: "Đi tới nhà kho lớn màu đỏ rồi vòng ra sau. Kho báu được chôn sau nhà kho, ngay chính giữa.",
    key: { en: "behind", vi: "phía sau" },
  },
  {
    id: "mailbox",
    place: "mailbox-left",
    en: "Go to the blue mailbox next to your farmhouse. The treasure is just to the left of the mailbox.",
    vi: "Đi tới hộp thư màu xanh cạnh nhà bạn. Kho báu ở ngay bên trái hộp thư.",
    key: { en: "to the left of", vi: "ở bên trái của" },
  },
  {
    id: "gap",
    place: "barn-market",
    en: "Find the barn and the market stall. Stand in the narrow gap between them and dig.",
    vi: "Tìm nhà kho và sạp chợ. Đứng vào khe hẹp giữa hai chỗ đó rồi đào.",
    key: { en: "between", vi: "ở giữa" },
  },
  {
    id: "lake",
    place: "lake-west",
    en: "Walk down to the lake. Stay on the grass on the west side of the water, to the left of the lake.",
    vi: "Đi xuống hồ. Đứng trên bãi cỏ ở phía tây mặt nước, tức là bên trái hồ.",
    key: { en: "on the west side", vi: "ở phía tây" },
  },
  {
    id: "home",
    place: "home-behind",
    en: "Find your farmhouse. The treasure is hidden behind the house, in the middle.",
    vi: "Tìm ngôi nhà của bạn. Kho báu được giấu phía sau nhà, ở chính giữa.",
    key: { en: "hidden behind", vi: "được giấu phía sau" },
  },
  {
    id: "lane",
    place: "lane-road",
    en: "Follow the road west to the orchard. Dig where the orchard path meets the road.",
    vi: "Đi theo con đường về phía tây tới vườn cây ăn quả. Đào ở chỗ lối đi vào vườn gặp con đường.",
    key: { en: "meets the road", vi: "gặp (nối vào) con đường" },
  },
  {
    id: "petshop",
    place: "petshop-behind",
    en: "Go east along the road to the pet shop. Walk around the shop: the treasure is behind it.",
    vi: "Đi về phía đông theo con đường tới cửa hàng thú cưng. Vòng quanh cửa hàng: kho báu ở phía sau nó.",
    key: { en: "around", vi: "vòng quanh" },
  },
  {
    id: "board",
    place: "home-board",
    en: "Look for the order board. The treasure is between your farmhouse and the board.",
    vi: "Tìm bảng đơn hàng. Kho báu ở giữa ngôi nhà của bạn và tấm bảng.",
    key: { en: "between … and …", vi: "ở giữa … và …" },
  },
  {
    id: "track",
    place: "petshop-track",
    en: "Keep walking east past the pet shop. Dig between the pet shop and the race track.",
    vi: "Cứ đi tiếp về phía đông qua cửa hàng thú cưng. Đào ở giữa cửa hàng thú cưng và trường đua.",
    key: { en: "past", vi: "đi qua" },
  },
  {
    id: "office",
    place: "office-left",
    en: "Find the dev office to the north of the farm. The treasure is buried on its left side.",
    vi: "Tìm văn phòng ở phía bắc nông trại. Kho báu được chôn ở bên trái văn phòng.",
    key: { en: "to the north of", vi: "ở phía bắc của" },
  },
  {
    id: "casino",
    place: "casino-right",
    en: "Walk past the race track to the casino. The treasure is on the right side of the casino.",
    vi: "Đi qua trường đua tới sòng bài. Kho báu ở bên phải sòng bài.",
    key: { en: "on the right side of", vi: "ở bên phải của" },
  },
  {
    id: "stump",
    place: "stump-right",
    en: "Look for the old tree stump south of the field. The treasure is next to it, on its right.",
    vi: "Tìm gốc cây cũ ở phía nam cánh đồng. Kho báu ở ngay cạnh, bên phải gốc cây.",
    key: { en: "next to", vi: "ngay cạnh" },
  },
];

export const clueById = (id: string) => CLUES.find((c) => c.id === id);
