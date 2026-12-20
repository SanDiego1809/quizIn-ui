import { NextResponse } from "next/server";
import { localeFromPathname, localizedPath, stripLocalePrefix } from "./localePath";

const PASSTHROUGH = [
  /^\/api(?:\/|$)/,
  /^\/socket\.io(?:\/|$)/,
  /^\/_next(?:\/|$)/,
  /^\/__clerk(?:\/|$)/,
];

export function localeRequest(req) {
  const url = req.nextUrl;
  if (PASSTHROUGH.some((pattern) => pattern.test(url.pathname))) {
    return null;
  }

  const queryLang = url.searchParams.get("lang");
  if (queryLang === "fr" || queryLang === "es") {
    const dest = url.clone();
    dest.searchParams.delete("lang");
    dest.pathname = localizedPath(stripLocalePrefix(url.pathname), queryLang).split("?")[0];
    return NextResponse.redirect(dest, 308);
  }

  const pathLocale = localeFromPathname(url.pathname);
  if (!pathLocale) return null;

  const rewriteUrl = url.clone();
  rewriteUrl.pathname = stripLocalePrefix(url.pathname);
  rewriteUrl.searchParams.set("lang", pathLocale);
  const headers = new Headers(req.headers);
  headers.set("x-sandiparty-lang", pathLocale);
  return NextResponse.rewrite(rewriteUrl, { request: { headers } });
}

export function isLocalePrefixedProtectedPath(pathname) {
  const stripped = stripLocalePrefix(pathname);
  return stripped === "/profile" || stripped.startsWith("/profile/");
}
