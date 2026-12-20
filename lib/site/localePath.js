export const LOCALE_PREFIXES = ["fr", "es"];

export function normalizeLocale(lang) {
  const value = String(lang || "en").toLowerCase();
  if (value === "fr" || value === "es") return value;
  return "en";
}

/** Prefix non-English paths. Query strings stay on the path. */
export function localizedPath(path, lang) {
  const locale = normalizeLocale(lang);
  const raw = String(path || "/");
  const hashIndex = raw.indexOf("#");
  const hash = hashIndex >= 0 ? raw.slice(hashIndex) : "";
  const withoutHash = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
  const [pathname, search = ""] = withoutHash.split("?");
  const cleanPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const stripped = stripLocalePrefix(cleanPath);
  const prefixed =
    locale === "en"
      ? stripped
      : stripped === "/"
        ? `/${locale}`
        : `/${locale}${stripped}`;
  return `${prefixed}${search ? `?${search}` : ""}${hash}`;
}

export function stripLocalePrefix(pathname) {
  const path = pathname || "/";
  const match = path.match(/^\/(fr|es)(?=\/|$)/);
  if (!match) return path || "/";
  const rest = path.slice(match[0].length);
  return rest || "/";
}

export function localeFromPathname(pathname) {
  const match = String(pathname || "").match(/^\/(fr|es)(?=\/|$)/);
  return match ? match[1] : null;
}
