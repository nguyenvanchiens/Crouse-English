import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// prerendered to out/robots.txt by the static export
export const dynamic = "force-static";

/** Search engines may read everything; pages that are not for them say so themselves. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, ...(SITE_URL ? { sitemap: `${SITE_URL}/sitemap.xml` } : {}) };
}
