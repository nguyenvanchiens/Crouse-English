/** An entry of the site's menu; `also` are pages it leads to that stand beside it, not under its address. */
export interface NavItem {
  href: string;
  label: string;
  /** in the one line of a wide screen, which has no room for all of it */
  short?: string;
  also?: string[];
}

export const NAV: NavItem[] = [
  { href: "/bat-dau", label: "Bắt đầu" },
  { href: "/luyen", label: "Luyện nhanh" },
  { href: "/khoa-hoc", label: "Khóa học" },
  { href: "/nghe", label: "Luyện nghe", short: "Nghe" },
  { href: "/truyen", label: "Truyện" },
  { href: "/ngu-phap", label: "Ngữ pháp" },
  { href: "/bang-ipa", label: "Bảng IPA" },
  { href: "/tu-vung", label: "Từ vựng" },
  { href: "/tro-choi", label: "Trò chơi" },
  { href: "/thi", label: "Thi và kiểm tra", short: "Thi", also: ["/luyen-thi", "/kiem-tra-trinh-do", "/thi-thu-a1", "/thi-thu-a2", "/thi-thu-b1", "/thi-thu-b2", "/thi-thu-c1"] },
  { href: "/cua-toi", label: "Khóa học của tôi" },
  { href: "/doi-qua", label: "Đổi quà" },
];

const INLINE_SKIP = new Set(["/bat-dau", "/bang-ipa", "/cua-toi", "/doi-qua"]);

/** One line only from xl up, so the menu keeps the rest: "Bắt đầu" is the button on the right, "Khóa học của tôi" is in the account menu. */
export const NAV_INLINE: NavItem[] = NAV.filter((n) => !INLINE_SKIP.has(n.href));

export const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + "/");

/** Whether a page belongs to an entry of the menu. */
export const isOn = (pathname: string, { href, also = [] }: NavItem) => [href, ...also].some((h) => isActive(pathname, h));
