import { createPageMetadata } from "./metadata";
import { getLandingPageLocalized } from "./landingPages";

export function buildLandingMetadata(slug, lang = "en") {
  const page = getLandingPageLocalized(slug, lang);
  if (!page) {
    return { title: "Not found" };
  }
  return createPageMetadata({
    title: page.title,
    description: page.description,
    path: `/${slug}`,
    keywords: page.keywords,
    locales: ["en", "fr", "es"],
    lang,
  });
}
