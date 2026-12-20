import { absoluteUrl } from "@/lib/site/site";

const privatePaths = [
  "/admin",
  "/profile",
  "/sign-in",
  "/sign-up",
  "/api",
  "/fr/admin",
  "/fr/profile",
  "/fr/sign-in",
  "/fr/sign-up",
  "/es/admin",
  "/es/profile",
  "/es/sign-in",
  "/es/sign-up",
];

/** @returns {import('next').MetadataRoute.Robots} */
export default function robots() {
  const preview = process.env.VERCEL_ENV === "preview";
  return {
    rules: {
      userAgent: "*",
      allow: preview ? undefined : "/",
      disallow: preview ? ["/"] : privatePaths,
    },
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
