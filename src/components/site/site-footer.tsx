import Link from "next/link";
import { CARRY_PATH } from "@/lib/in-app";
import { Logo } from "./logo";

const GROUPS = [
  {
    title: "Học",
    links: [
      { href: "/bat-dau", label: "Cách học" },
      { href: "/khoa-hoc", label: "Khóa học" },
      { href: "/nghe", label: "Luyện nghe" },
      { href: "/ngu-phap", label: "Sổ tay ngữ pháp" },
      { href: "/tu-vung", label: "Kho từ vựng" },
      { href: "/bang-ipa", label: "Bảng IPA" },
    ],
  },
  {
    title: "Kiểm tra",
    links: [
      { href: "/kiem-tra-trinh-do", label: "Kiểm tra trình độ" },
      { href: "/thi", label: "Thi và kiểm tra" },
    ],
  },
  {
    title: "Của bạn",
    links: [
      { href: "/cua-toi", label: "Khóa học của tôi" },
      { href: CARRY_PATH, label: "Mang tiến độ sang máy khác" },
      { href: "/cai-app", label: "Cài app lên điện thoại" },
    ],
  },
];

/** Where the site leads, in three groups: side by side on a computer, the longest one beside the other two on a phone. */
export function SiteFooter() {
  return (
    <footer className="border-t-[2.5px] border-ink bg-card">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 lg:flex-row lg:justify-between">
          <div>
            <Logo full />
            <p className="mt-2 max-w-64 text-ink-soft">Học tiếng Anh miễn phí từ A1 đến C1, cho người Việt.</p>
          </div>
          <nav aria-label="Liên kết cuối trang" className="grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-3 sm:gap-x-10 lg:gap-x-16">
            {GROUPS.map((g, i) => (
              <div key={g.title} className={i === 0 ? "max-sm:row-span-2" : ""}>
                <p id={`footer-${i}`} className="font-display text-lg font-bold">{g.title}</p>
                <ul aria-labelledby={`footer-${i}`} className="mt-1">
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="inline-flex min-h-11 items-center py-1 leading-snug text-ink-soft hover:text-ink hover:underline hover:underline-offset-4">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="mt-8 border-t-2 border-ink/10 pt-6 text-sm text-ink-soft">© {new Date().getFullYear()} Crouse English</p>
      </div>
    </footer>
  );
}
