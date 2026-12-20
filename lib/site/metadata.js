import { getTranslations } from "@/lib/i18n";
import { DEFAULT_DESCRIPTION, SITE_NAME, absoluteUrl } from "./site";
import { localizedPath } from "./localePath";

function openGraphImage() {
  return [
    {
      url: absoluteUrl("/opengraph-image"),
      width: 1200,
      height: 630,
      alt: SITE_NAME,
    },
  ];
}

function localizedHomeCopy(lang) {
  const home = getTranslations(lang).home ?? {};
  const title = home.title
    ? `${SITE_NAME} — ${home.title}`
    : `${SITE_NAME} — Free Multiplayer Quiz Online with Friends`;
  const description = home.subtitle
    ? `${SITE_NAME}: ${home.subtitle}`
    : DEFAULT_DESCRIPTION;
  return { title, description };
}

function languageAlternates(path, locales) {
  const languages = { "x-default": absoluteUrl(localizedPath(path, "en")) };
  for (const locale of locales) {
    languages[locale] = absoluteUrl(localizedPath(path, locale));
  }
  return languages;
}

/**
 * @param {{
 *   title: string;
 *   description?: string;
 *   path: string;
 *   keywords?: string[];
 *   noIndex?: boolean;
 *   lang?: string;
 * }} options
 */
export function createPageMetadata({
  title,
  description,
  path,
  keywords,
  noIndex = false,
  locales = ["en", "fr", "es"],
  lang = "en",
}) {
  const resolvedDescription = description || localizedHomeCopy(lang).description;
  const canonicalPath = localizedPath(path, lang);
  const url = absoluteUrl(canonicalPath);
  const preview = process.env.VERCEL_ENV === "preview";

  return {
    title,
    description: resolvedDescription,
    ...(keywords?.length ? { keywords } : {}),
    alternates: {
      canonical: canonicalPath,
      languages: languageAlternates(path, locales),
    },
    openGraph: {
      title,
      description: resolvedDescription,
      url,
      siteName: SITE_NAME,
      type: "website",
      locale: lang === "fr" ? "fr_FR" : lang === "es" ? "es_ES" : "en_US",
      images: openGraphImage(),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: resolvedDescription,
      images: openGraphImage(),
    },
    robots:
      noIndex || preview
        ? { index: false, follow: false }
        : { index: true, follow: true },
  };
}

export function rootMetadata(lang = "en") {
  const googleVerification = process.env.GOOGLE_SITE_VERIFICATION;
  const canonicalPath = localizedPath("/", lang);
  const preview = process.env.VERCEL_ENV === "preview";
  const homeCopy = localizedHomeCopy(lang);

  return {
    metadataBase: new URL(absoluteUrl("/")),
    title: {
      default: homeCopy.title,
      template: `%s | ${SITE_NAME}`,
    },
    description: homeCopy.description,
    applicationName: SITE_NAME,
    keywords: [
      "multiplayer quiz",
      "online quiz",
      "quiz with friends",
      "geography quiz game",
      "undercover word game",
      "trivia room",
    ],
    alternates: {
      canonical: canonicalPath,
      languages: languageAlternates("/", ["en", "fr", "es"]),
    },
    openGraph: {
      title: homeCopy.title,
      description: homeCopy.description,
      url: absoluteUrl(canonicalPath),
      siteName: SITE_NAME,
      type: "website",
      locale: lang === "fr" ? "fr_FR" : lang === "es" ? "es_ES" : "en_US",
      images: openGraphImage(),
    },
    twitter: {
      card: "summary_large_image",
      title: homeCopy.title,
      description: homeCopy.description,
      images: openGraphImage(),
    },
    robots: preview
      ? { index: false, follow: false }
      : { index: true, follow: true },
    ...(googleVerification
      ? {
          verification: {
            google: googleVerification,
          },
        }
      : {}),
  };
}
