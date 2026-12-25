import type { MetadataRoute } from "next";
import { getCourses } from "@/lib/content";
import { SITE_URL } from "@/lib/site";
import { sitePaths } from "@/lib/site-map";

// prerendered to out/sitemap.xml by the static export
export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return SITE_URL ? sitePaths(await getCourses()).map((p) => ({ url: `${SITE_URL}${p}` })) : [];
}
