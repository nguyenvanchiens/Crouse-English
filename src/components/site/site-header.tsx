import { HeaderCta } from "@/components/learner/header-cta";
import { AccountMenu } from "./account-menu";
import { Logo } from "./logo";
import { PointsPill } from "@/components/points";
import { NAV, NAV_INLINE } from "@/lib/site-nav";
import { NavLinks, SiteMenu } from "./site-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b-[2.5px] border-ink bg-sky/90 backdrop-blur">
      <nav aria-label="Menu chính" className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Logo />
        <NavLinks items={NAV_INLINE} />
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
