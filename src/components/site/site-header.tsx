import { HeaderCta } from "@/components/learner/header-cta";
import { AccountMenu } from "./account-menu";
import { Logo } from "./logo";
import { PointsPill } from "@/components/points";
import { NavLinks, SiteMenu, type NavItem } from "./site-menu";

export const NAV: NavItem[] = [
  { href: "/bat-dau", label: "Bắt đầu" },
  { href: "/luyen", label: "Luyện nhanh" },
  { href: "/khoa-hoc", label: "Khóa học" },
  { href: "/ngu-phap", label: "Ngữ pháp" },
  { href: "/bang-ipa", label: "Bảng IPA" },
  { href: "/tu-vung", label: "Từ vựng" },
  { href: "/tro-choi", label: "Trò chơi" },
  { href: "/kiem-tra-trinh-do", label: "Kiểm tra trình độ" },
  { href: "/cua-toi", label: "Khóa học của tôi" },
  { href: "/doi-qua", label: "Đổi quà" },
];

const INLINE_SKIP = new Set(["/bat-dau", "/bang-ipa", "/cua-toi", "/doi-qua"]);

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b-[2.5px] border-ink bg-sky/90 backdrop-blur">
      <nav aria-label="Menu chính" className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Logo />
        {/* one line only from xl up, so the menu keeps the rest: "Bắt đầu" is the button on the right, "Khóa học của tôi" is in the account menu */}
        <NavLinks items={NAV.filter((n) => !INLINE_SKIP.has(n.href))} />
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <PointsPill />
          <AccountMenu />
          <HeaderCta />
          <SiteMenu items={NAV} />
        </div>
      </nav>
    </header>
  );
}
