"use client";

import Link from "next/link";
import { getTranslations } from "@/lib/i18n";
import { localizedPath } from "@/lib/site/localePath";
import { useLang } from "./LangProvider";
import classes from "./SiteFooter.module.css";

export default function SiteFooter() {
  const { lang } = useLang();
  const t = getTranslations(lang).site;

  return (
    <footer className={classes.footer}>
      <Link href={localizedPath("/privacy", lang)} className={classes.link}>
        {t.privacy}
      </Link>
      <Link href={localizedPath("/faq", lang)} className={classes.link}>
        {t.faq}
      </Link>
      <Link href={localizedPath("/contact", lang)} className={classes.link}>
        {t.contact}
      </Link>
      <Link href={localizedPath("/terms", lang)} className={classes.link}>
        {t.terms ?? "Terms"}
      </Link>
      <Link href={localizedPath("/refund", lang)} className={classes.link}>
        {t.refund ?? "Refunds"}
      </Link>
      <Link href={localizedPath("/imprint", lang)} className={classes.link}>
        {t.imprint ?? "Imprint"}
      </Link>
      {process.env.NEXT_PUBLIC_GA_ID ? (
        <button
          type="button"
          className={classes.link}
          onClick={() => window.dispatchEvent(new Event("sandiparty:cookie-settings"))}
        >
          {t.cookieSettings ?? "Cookie settings"}
        </button>
      ) : null}
    </footer>
  );
}
