import { getCourses } from "@/lib/content";
import { reviewFiles } from "@/lib/review-source";

// written to out/du-lieu/on-tap/ by the static export: what a review needs of each course (see lib/review-source)
export const dynamic = "force-static";
export const dynamicParams = false;

const nameOf = (url: string) => url.slice(url.lastIndexOf("/") + 1);

export async function generateStaticParams() {
  return [...reviewFiles(await getCourses()).files.keys()].map((url) => ({ file: nameOf(url) }));
}

export async function GET(_request: Request, ctx: RouteContext<"/du-lieu/on-tap/[file]">) {
  const { file } = await ctx.params;
  const found = [...reviewFiles(await getCourses()).files].find(([url]) => nameOf(url) === file);
  return found ? new Response(found[1], { headers: { "content-type": "application/json; charset=utf-8" } }) : new Response(null, { status: 404 });
}
