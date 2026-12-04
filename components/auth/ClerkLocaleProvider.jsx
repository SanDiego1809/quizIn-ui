"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { enUS, esES, frFR } from "@clerk/localizations";
import { useLang } from "@/components/site/LangProvider";

const CLERK_LOCALES = {
  en: enUS,
  fr: frFR,
  es: esES,
};

/**
 * Applies Clerk UI localization from the site language.
 * Must render under LangProvider.
 */
export default function ClerkLocaleProvider({ children }) {
  const { lang } = useLang();
  const localization = CLERK_LOCALES[lang] ?? enUS;

  return <ClerkProvider localization={localization}>{children}</ClerkProvider>;
}
