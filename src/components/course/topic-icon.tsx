import {
  Brain, Briefcase, Bus, ChefHat, Clapperboard, Clock, CloudSun, Coins, Flag, Gauge, Gavel, GraduationCap, Heart, HeartHandshake, HeartPulse, House, IdCard, Landmark, Leaf, Lightbulb, Luggage,
  MapPin, Megaphone, Microscope, Music, Newspaper, Palette, PenLine, PersonStanding, Plane, Ruler, Scale, School, ScrollText, Shirt, ShoppingBag, Signpost, Smartphone, Smile, Star, Stethoscope, Store,
  TrendingUp, UserRound, Users, Utensils, Wallet, Wifi, type LucideIcon,
} from "lucide-react";

/** The picture of each topic of the word banks, by the topic's id. */
export const TOPIC_ICONS: Record<string, LucideIcon> = {
  "tu-hay-gap": Star,
  // A1
  "thong-tin-ca-nhan": IdCard, "gia-dinh": Users, "quoc-gia-quoc-tich": Flag, "do-an-do-uong": Utensils, "thanh-pho-cua-hang": Store, "di-lai-dich-vu": Bus, "dong-tu-co-ban": PersonStanding,
  "quan-ao-mau-sac": Shirt, "so-dem-kich-thuoc": Ruler, "nha-cua-do-vat": House, "tinh-tu": Smile, "thoi-gian-thoi-quen": Clock, "thoi-tiet-thien-nhien": CloudSun, "co-the-suc-khoe": HeartPulse,
  // A2
  "gia-dinh-va-cac-moi-quan-he": Users, "so-thich-va-giai-tri": Music, "du-lich-va-ky-nghi": Luggage, "cong-viec-va-nghe-nghiep": Briefcase, "mua-sam-va-quan-ao": ShoppingBag, "truong-hoc-va-hoc-tap": School,
  "suc-khoe-va-co-the": HeartPulse, "nha-cua-va-do-dung": House, "do-an-va-nau-nuong": ChefHat, "thoi-tiet-va-thien-nhien": CloudSun, "giao-thong-va-chi-duong": Signpost, "cong-nghe-co-ban": Smartphone,
  "cam-xuc-va-tinh-cach": Smile,
  // B1
  "giao-duc": GraduationCap, "phim-anh-va-sach": Clapperboard, "tin-tuc-va-truyen-thong": Newspaper, "moi-truong": Leaf, "quan-he-va-cam-xuc": Heart, "tinh-cach": UserRound, "du-lich-va-cho-o": Luggage,
  "tien-bac-va-mua-sam": Wallet, "suc-khoe-va-loi-song": HeartPulse, "cong-nghe-va-internet": Wifi, "toi-pham-va-phap-luat": Gavel, "mo-ta-noi-chon": MapPin,
  // B2
  "nghe-thuat-van-hoa": Palette, "khoa-hoc-cong-nghe": Microscope, "kinh-doanh-kinh-te": Coins, "xa-hoi-chinh-tri": Landmark, "toi-pham-phap-luat": Gavel, "moi-truong-khi-hau": Leaf, "suc-khoe-y-hoc": Stethoscope,
  "truyen-thong-quang-cao": Megaphone, "cong-viec-su-nghiep": Briefcase, "tam-ly-hanh-vi": Brain, "giao-duc-nghien-cuu": GraduationCap, "du-lich-nganh-du-lich": Plane, "xu-huong-thay-doi": TrendingUp,
  "tinh-cach-moi-quan-he": HeartHandshake,
  // C1
  "phap-ly": Scale, "hoc-thuat-nghien-cuu": PenLine, "phe-binh-nghe-thuat": Palette, "chinh-tri-quan-tri": Landmark, "kinh-te-tai-chinh": Coins, "xa-hoi-bat-binh-dang": Users, "moi-truong-ben-vung": Leaf,
  "suc-khoe-dao-duc": Stethoscope, "truyen-thong-thuyet-phuc": Megaphone, "danh-tu-lap-luan": Lightbulb, "tinh-tu-trang-tu-danh-gia": Gauge, "goc-hy-lap-latin": ScrollText,
};

export function TopicIcon({ id }: { id: string }) {
  const Icon = TOPIC_ICONS[id] ?? Star;
  return <Icon className="size-5" aria-hidden />;
}
