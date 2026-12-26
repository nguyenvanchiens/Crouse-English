import site from "@/site.json";

/**
 * The site's public address (src/site.json, e.g. "https://hoc.example.com"), or null until it is filled in. The
 * picture shown when a link is shared needs a full address, and so does the link in the daily reminder's calendar
 * files (scripts/reminder-links.mjs reads the same file).
 */
export const SITE_URL: string | null = site.url.trim().replace(/\/+$/, "") || null;

/** The name of the site for a search engine (on the home page only): without it a result may be headed "workers.dev". */
export const siteLd = (url: string) => ({ "@context": "https://schema.org", "@type": "WebSite", name: "Crouse English", alternateName: "Crouse", url: `${url}/` });
