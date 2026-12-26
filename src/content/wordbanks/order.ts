import type { Course, WordTopic } from "../types";

/*
 * In what order the topics of each word bank are learned, eight words at a time on the way through the lessons: those
 * whose words are met most often in English come first (the median rank of their words in the NGSL's list of 31,000, see
 * tools/word-bank/measure/order.py); A1 begins with what a beginner says of themselves. Apart from the banks' own order, which
 * the farm game reads.
 */
const ORDER: Record<string, readonly string[]> = {
  "tieng-anh-a1": [
    "thong-tin-ca-nhan", "dong-tu-co-ban", "gia-dinh", "tu-hay-gap", "do-an-do-uong", "thanh-pho-cua-hang", "noi-cho-ro", "nha-cua-do-vat",
    "so-dem-kich-thuoc", "tinh-tu", "thoi-gian-thoi-quen", "di-lai-dich-vu", "dong-tu-moi-ngay", "thoi-tiet-thien-nhien", "co-the-suc-khoe",
    "quan-ao-mau-sac", "con-nguoi-va-con-vat", "do-vat-quanh-ta", "quoc-gia-quoc-tich",
  ],
  "tieng-anh-a2": [
    "y-kien-va-ly-le", "dong-tu-can-dung", "noi-y-mach-lac", "tu-hay-gap", "cong-viec-va-nghe-nghiep", "so-thich-va-giai-tri", "nguoi-trong-xa-hoi",
    "giao-thong-va-chi-duong", "gia-dinh-va-cac-moi-quan-he", "noi-ro-nhu-the-nao", "suc-khoe-va-co-the", "cong-nghe-co-ban", "cam-xuc-va-tinh-cach",
    "truong-hoc-va-hoc-tap", "dong-tac-va-hanh-dong", "thoi-tiet-va-thien-nhien", "mua-sam-va-quan-ao", "hoc-va-viet", "truyen-ke-lich-su",
    "nha-cua-va-do-dung", "du-lich-va-ky-nghi", "thien-nhien-quanh-ta", "do-dung-trong-nha", "do-dem-so-sanh", "the-thao-giai-tri", "trong-thanh-pho",
    "do-an-va-nau-nuong", "do-an-thuc-uong",
  ],
  "tieng-anh-b1": [
    "tu-hay-gap", "tin-tuc-va-truyen-thong", "cong-viec-va-nghe-nghiep", "nghi-va-quyet-dinh", "tien-bac-va-mua-sam", "toi-pham-va-phap-luat",
    "tien-va-kinh-te", "viec-lam-to-chuc", "muc-do-lon-nho", "noi-y-tu-nhien", "phim-anh-va-sach", "quan-he-va-cam-xuc", "chien-tranh-toi-pham",
    "moi-truong", "con-so-hinh-dang", "danh-tu-truu-tuong", "giao-duc", "mo-ta-noi-chon", "quan-he-xu-su", "tay-chan-hoat-dong", "tinh-cach",
    "cong-nghe-va-internet", "tinh-tu-truu-tuong", "khoa-hoc-doi-song", "viec-xay-ra", "suc-khoe-va-loi-song", "du-lich-va-cho-o",
    "duc-tin-doi-nguoi", "di-lai-noi-chon", "cam-xuc-manh", "noi-viet-bao-tin", "vat-dung-dung-cu", "co-the-va-suc-khoe", "dat-troi-song-bien",
    "khen-che-mieu-ta", "nghe-thuat-giai-tri", "the-gioi-dong-vat", "bep-nuc-mon-an", "cuoc-song-hang-ngay",
  ],
  "tieng-anh-b2": [
    "tu-hay-gap", "xa-hoi-chinh-tri", "tinh-tu-chinh-xac", "doanh-nghiep-tien-to", "xu-huong-thay-doi", "hieu-va-danh-gia", "dong-tu-trang-trong",
    "giao-duc-nghien-cuu", "kinh-doanh-kinh-te", "doi-song-xa-hoi", "chinh-tri-nha-nuoc", "toi-pham-phap-luat", "y-tuong-truu-tuong",
    "quan-su-bao-luc", "dong-tu-tac-dong", "trang-tu-lien-ket", "truyen-thong-ky-thuat", "khoa-hoc-vat-chat", "truyen-thong-quang-cao",
    "do-vat-chat-lieu", "khoa-hoc-cong-nghe", "nghe-thuat-di-san", "phap-dinh", "tam-ly-hanh-vi", "thay-doi-dien-bien", "cu-dong-co-the",
    "dong-tu-ke-chuyen", "y-te-co-the", "suc-khoe-y-hoc", "cam-xuc-tinh-cach", "tinh-tu-phan-loai", "cong-viec-su-nghiep", "thien-nhien-mua-vu",
    "nghe-thuat-van-hoa", "danh-tu-dang-nho", "tinh-tu-manh", "tinh-cach-moi-quan-he", "moi-truong-khi-hau", "du-lich-nganh-du-lich",
  ],
  "tieng-anh-c1": [
    "tu-hay-gap", "du-lieu-do-luong", "noi-y-trang-trong", "giao-dich-tai-chinh", "chinh-the-quyen-luc", "van-hoa-ton-giao", "dong-tu-hoc-thuat",
    "tinh-tu-danh-gia", "ngon-ngu-truyen-thong", "dong-tu-xa-hoi", "xung-dot-an-ninh", "tinh-tu-chuyen-mon", "y-niem-truu-tuong", "su-song-y-hoc",
    "noi-chon-cong-trinh", "cu-dong-doi-thuong", "phap-ly", "chinh-tri-quan-tri", "khoa-hoc-cong-nghe", "hoc-thuat-nghien-cuu", "danh-tu-lap-luan",
    "kinh-te-tai-chinh", "suc-khoe-dao-duc", "phe-binh-nghe-thuat", "xa-hoi-bat-binh-dang", "tinh-tu-trang-tu-danh-gia", "moi-truong-ben-vung",
    "goc-hy-lap-latin", "truyen-thong-thuyet-phuc",
  ],
};

/** A course's topics in the order they are learned; one the list above does not name goes last. */
export function inOrder({ slug, wordBank = [] }: Course): WordTopic[] {
  const order = ORDER[slug] ?? [];
  const place = (t: WordTopic) => (order.includes(t.id) ? order.indexOf(t.id) : order.length);
  return [...wordBank].sort((a, b) => place(a) - place(b));
}
