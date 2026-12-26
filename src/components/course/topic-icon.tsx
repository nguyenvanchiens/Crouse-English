import {
  Atom, Bookmark, Brain, Briefcase, Building2, Bus, Cat, ChartColumn, ChefHat, Church, Clapperboard, Clock, CloudSun, Coffee, Coins, Compass, Crown, CupSoda, Dna, Flag, Gauge, Gavel,
  GraduationCap, Hammer, Hand, Heart, HeartHandshake, HeartPulse, House, IdCard, Lamp, Landmark, Languages, Laugh, Leaf, Lightbulb, Link2, Luggage, MapPin, Megaphone, MessageCircle,
  Microscope, Mountain, Music, Newspaper, Palette, PawPrint, PenLine, PersonStanding, Plane, RefreshCw, Ruler, Scale, Scaling, School, ScrollText, Search, Shield, Shirt, ShoppingBag,
  Signpost, Smartphone, Smile, Star, Stethoscope, Store, Tags, Target, ThumbsUp, TrendingUp, Trophy, UserRound, Users, Utensils, Wallet, Wheat, Wifi, Zap, type LucideIcon,
} from "lucide-react";

/** The picture of each topic of the word banks, by the topic's id. */
export const TOPIC_ICONS: Record<string, LucideIcon> = {
  "tu-hay-gap": Star,
  // A1
  "thong-tin-ca-nhan": IdCard, "gia-dinh": Users, "quoc-gia-quoc-tich": Flag, "do-an-do-uong": Utensils, "thanh-pho-cua-hang": Store, "di-lai-dich-vu": Bus, "dong-tu-co-ban": PersonStanding,
  "quan-ao-mau-sac": Shirt, "so-dem-kich-thuoc": Ruler, "nha-cua-do-vat": House, "tinh-tu": Smile, "thoi-gian-thoi-quen": Clock, "thoi-tiet-thien-nhien": CloudSun, "co-the-suc-khoe": HeartPulse,
  "noi-cho-ro": MessageCircle, "dong-tu-moi-ngay": Hand, "con-nguoi-va-con-vat": Cat, "do-vat-quanh-ta": Lamp,
  // A2
  "gia-dinh-va-cac-moi-quan-he": Users, "so-thich-va-giai-tri": Music, "du-lich-va-ky-nghi": Luggage, "cong-viec-va-nghe-nghiep": Briefcase, "mua-sam-va-quan-ao": ShoppingBag, "truong-hoc-va-hoc-tap": School,
  "suc-khoe-va-co-the": HeartPulse, "nha-cua-va-do-dung": House, "do-an-va-nau-nuong": ChefHat, "thoi-tiet-va-thien-nhien": CloudSun, "giao-thong-va-chi-duong": Signpost, "cong-nghe-co-ban": Smartphone,
  "cam-xuc-va-tinh-cach": Smile,
  "noi-y-mach-lac": Link2, "noi-ro-nhu-the-nao": Gauge, "dong-tu-can-dung": Zap, "dong-tac-va-hanh-dong": Hand, "nguoi-trong-xa-hoi": UserRound, "truyen-ke-lich-su": Crown, "y-kien-va-ly-le": Scale,
  "hoc-va-viet": PenLine, "thien-nhien-quanh-ta": Compass, "do-dung-trong-nha": Lamp, "do-an-thuc-uong": CupSoda, "the-thao-giai-tri": Trophy, "trong-thanh-pho": Building2, "do-dem-so-sanh": Ruler,
  // B1
  "giao-duc": GraduationCap, "phim-anh-va-sach": Clapperboard, "tin-tuc-va-truyen-thong": Newspaper, "moi-truong": Leaf, "quan-he-va-cam-xuc": Heart, "tinh-cach": UserRound, "du-lich-va-cho-o": Luggage,
  "tien-bac-va-mua-sam": Wallet, "suc-khoe-va-loi-song": HeartPulse, "cong-nghe-va-internet": Wifi, "toi-pham-va-phap-luat": Gavel, "mo-ta-noi-chon": MapPin,
  "noi-y-tu-nhien": Link2, "muc-do-lon-nho": Scaling, "tien-va-kinh-te": Coins, "nghi-va-quyet-dinh": Brain, "tay-chan-hoat-dong": Hand, "viec-lam-to-chuc": Building2, "chien-tranh-toi-pham": Shield,
  "duc-tin-doi-nguoi": Church, "cam-xuc-manh": Laugh, "the-gioi-dong-vat": PawPrint, "dat-troi-song-bien": Mountain, "vat-dung-dung-cu": Hammer, "co-the-va-suc-khoe": PersonStanding,
  "bep-nuc-mon-an": ChefHat, "nghe-thuat-giai-tri": Palette, "di-lai-noi-chon": Compass, "con-so-hinh-dang": Ruler, "noi-viet-bao-tin": MessageCircle, "khen-che-mieu-ta": ThumbsUp,
  "quan-he-xu-su": HeartHandshake, "khoa-hoc-doi-song": Microscope, "viec-xay-ra": Zap, "tinh-tu-truu-tuong": Gauge, "danh-tu-truu-tuong": Lightbulb, "cuoc-song-hang-ngay": Coffee,
  // B2
  "nghe-thuat-van-hoa": Palette, "khoa-hoc-cong-nghe": Microscope, "kinh-doanh-kinh-te": Coins, "xa-hoi-chinh-tri": Landmark, "toi-pham-phap-luat": Gavel, "moi-truong-khi-hau": Leaf, "suc-khoe-y-hoc": Stethoscope,
  "truyen-thong-quang-cao": Megaphone, "cong-viec-su-nghiep": Briefcase, "tam-ly-hanh-vi": Brain, "giao-duc-nghien-cuu": GraduationCap, "du-lich-nganh-du-lich": Plane, "xu-huong-thay-doi": TrendingUp,
  "tinh-cach-moi-quan-he": HeartHandshake,
  "doanh-nghiep-tien-to": Building2, "chinh-tri-nha-nuoc": Flag, "quan-su-bao-luc": Shield, "phap-dinh": Scale, "khoa-hoc-vat-chat": Atom, "y-te-co-the": HeartPulse, "hieu-va-danh-gia": Search,
  "dong-tu-trang-trong": PenLine, "tinh-tu-chinh-xac": Target, "trang-tu-lien-ket": Link2, "cam-xuc-tinh-cach": Smile, "cu-dong-co-the": Hand, "do-vat-chat-lieu": Hammer, "nghe-thuat-di-san": Crown,
  "thien-nhien-mua-vu": Wheat, "doi-song-xa-hoi": Users, "thay-doi-dien-bien": RefreshCw, "truyen-thong-ky-thuat": Wifi, "dong-tu-tac-dong": Zap, "dong-tu-ke-chuyen": ScrollText,
  "y-tuong-truu-tuong": Lightbulb, "danh-tu-dang-nho": Bookmark, "tinh-tu-manh": ThumbsUp, "tinh-tu-phan-loai": Tags,
  // C1
  "phap-ly": Scale, "hoc-thuat-nghien-cuu": PenLine, "phe-binh-nghe-thuat": Palette, "chinh-tri-quan-tri": Landmark, "kinh-te-tai-chinh": Coins, "xa-hoi-bat-binh-dang": Users, "moi-truong-ben-vung": Leaf,
  "suc-khoe-dao-duc": Stethoscope, "truyen-thong-thuyet-phuc": Megaphone, "danh-tu-lap-luan": Lightbulb, "tinh-tu-trang-tu-danh-gia": Gauge, "goc-hy-lap-latin": ScrollText,
  "noi-y-trang-trong": Link2, "du-lieu-do-luong": ChartColumn, "dong-tu-hoc-thuat": GraduationCap, "dong-tu-xa-hoi": HeartHandshake, "giao-dich-tai-chinh": Wallet, "chinh-the-quyen-luc": Crown,
  "xung-dot-an-ninh": Shield, "su-song-y-hoc": Dna, "ngon-ngu-truyen-thong": Languages, "tinh-tu-danh-gia": ThumbsUp, "tinh-tu-chuyen-mon": Target, "cu-dong-doi-thuong": Hand,
  "noi-chon-cong-trinh": Building2, "y-niem-truu-tuong": Brain, "van-hoa-ton-giao": Church,
};

export function TopicIcon({ id }: { id: string }) {
  const Icon = TOPIC_ICONS[id] ?? Star;
  return <Icon className="size-5" aria-hidden />;
}
