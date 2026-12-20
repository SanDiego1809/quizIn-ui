"use client";

import Link from "next/link";
import Title from "@/components/title/Title";
import { useLang } from "@/components/site/LangProvider";
import { CONTACT } from "@/lib/site/credits";
import { getTranslations } from "@/lib/i18n";
import { getLegalCopy } from "@/lib/site/legalCopy";
import { localizedPath } from "@/lib/site/localePath";

export default function LegalPage({ kind }) {
  const { lang } = useLang();
  const copy = getLegalCopy(kind, lang);
  const t = getTranslations(lang).site ?? {};

  return (
    <main style={{ maxWidth: "64rem", margin: "2.5rem auto", padding: "0 1.5rem" }}>
      <Title>{copy.heading}</Title>
      {copy.sections.map(([title, body]) => (
        <section key={title} style={{ marginTop: 18 }}>
          <h2>{title}</h2>
          <p style={{ color: "#cbd5e1" }}>{body.replaceAll("{email}", CONTACT.email)}</p>
        </section>
      ))}
      <p style={{ marginTop: 24 }}>
        <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
      </p>
      <p style={{ marginTop: 12 }}>
        <Link href={localizedPath("/privacy", lang)}>{t.privacy ?? "Privacy"}</Link>
        {" · "}
        <Link href={localizedPath("/terms", lang)}>{t.terms ?? "Terms"}</Link>
        {" · "}
        <Link href={localizedPath("/refund", lang)}>{t.refund ?? "Refunds"}</Link>
      </p>
    </main>
  );
}
