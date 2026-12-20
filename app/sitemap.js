import { LANDING_SLUGS } from "@/lib/site/landingPages";
import { localizedPath } from "@/lib/site/localePath";
import { absoluteUrl } from "@/lib/site/site";

const LOCALES = ["en", "fr", "es"];

/** @returns {import('next').MetadataRoute.Sitemap} */
export default function sitemap() {
  const staticPaths = [
    "",
    "/play",
    "/faq",
    "/contact",
    "/privacy",
    "/terms",
    "/refund",
    "/imprint",
    ...LANDING_SLUGS.map((slug) => `/${slug}`),
  ];

  return staticPaths.flatMap((path) =>
    LOCALES.map((lang) => {
      const localized = localizedPath(path || "/", lang);
      return {
        url: absoluteUrl(localized),
        lastModified: new Date(),
        changeFrequency: path === "" ? "weekly" : "monthly",
        priority: path === "" ? 1 : path.startsWith("/play") ? 0.9 : 0.75,
      };
    })
  );
}
