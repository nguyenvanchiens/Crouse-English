import type { Metadata, Viewport } from "next";
import { Baloo_2, Be_Vietnam_Pro } from "next/font/google";
import { KeepSafe } from "@/components/keep-safe";
import { ServiceWorker } from "@/components/service-worker";
import { GoalToast } from "@/components/learner/goal-toast";
import { EARLY_OFFER } from "@/lib/early-offer";
import { IN_APP_FLAG } from "@/lib/in-app";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700", "800"],
});

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Crouse English — Học tiếng Anh miễn phí từ A1 đến C1",
  description:
    "Lộ trình tiếng Anh miễn phí từ A1 đến C1 cho người Việt: bài giảng tiếng Việt, bài tập chấm ngay, luyện phát âm và chứng chỉ từng cấp.",
  // installed to the home screen (see app/manifest.ts): the iPhone reads these instead of the manifest
  appleWebApp: { capable: true, title: "Crouse", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
  // the card shown when a link is shared on Facebook, Zalo…: each page's own title and description, and a picture
  // once the site's address is known (it needs a full one)
  ...(SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  openGraph: {
    type: "website",
    siteName: "Crouse English",
    locale: "vi_VN",
    ...(SITE_URL ? { images: [{ url: "/og.png", width: 1200, height: 630, alt: "Crouse English: mỗi ngày 5 phút, tiếng Anh tiến bộ thật" }] } : {}),
  },
  twitter: { card: SITE_URL ? "summary_large_image" : "summary" },
};

/**
 * Runs before the page paints: marks a learner who has started (as isReturning() in the dashboard reads it), so
 * the home page shows the outline of their dashboard at once instead of flashing the pitch until the progress
 * is read, and the header keeps the place of their streak.
 */
const LEARNER_FLAG = `try{var s=JSON.parse(localStorage.getItem("ce:progress:v1")||"null");if(s&&(Object.keys(s.lessons||{}).length||Object.keys(s.practiced||{}).length||(s.enrolled||[]).length||Object.keys(s.study||{}).length||s.placement||(s.points&&s.points.earned>0)))document.documentElement.setAttribute("data-learner","")}catch(e){}`;

// cover: the phone tab bar pads itself by the home-indicator inset (env(safe-area-inset-bottom))
export const viewport: Viewport = { themeColor: "#ff8a3d", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      data-scroll-behavior="smooth"
      className={`${baloo.variable} ${beVietnam.variable} h-full antialiased`}
      // the flags below set data-learner and data-in-app before React reads the page
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: LEARNER_FLAG }} />
        <script dangerouslySetInnerHTML={{ __html: IN_APP_FLAG }} />
        <script dangerouslySetInnerHTML={{ __html: EARLY_OFFER }} />
        {children}
        <GoalToast />
        <KeepSafe />
        <ServiceWorker />
      </body>
    </html>
  );
}
