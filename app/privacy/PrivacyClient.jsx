"use client";

import Link from "next/link";
import Title from "@/components/title/Title";
import { useLang } from "@/components/site/LangProvider";
import { CONTACT } from "@/lib/site/credits";
import { getTranslations } from "@/lib/i18n";
import { localizedPath } from "@/lib/site/localePath";

const EFFECTIVE_DATE = "2026-09-27";

export default function PrivacyClient() {
  const { lang } = useLang();
  const t = getTranslations(lang).privacy ?? {};
  const contactEmail = CONTACT.email;
  const sections = Array.isArray(t.sections) ? t.sections : [];

  return (
    <main style={{ maxWidth: "64rem", margin: "2.5rem auto", padding: "0 1.5rem" }}>
      <Title subtitle={t.subtitle}>{t.heading}</Title>

      <p style={{ color: "#94a3b8", marginTop: 12 }}>
        {(t.effective ?? "Effective date: {date}.").replace(
          "{date}",
          EFFECTIVE_DATE
        )}{" "}
        {t.intro}
      </p>

      {sections.map((section) => (
        <section key={section.title} style={{ marginTop: 18 }}>
          <h2>{section.title}</h2>
          <p>{String(section.body || "").replaceAll("{email}", contactEmail)}</p>
        </section>
      ))}

      <section style={{ marginTop: 18 }}>
        <p style={{ color: "#94a3b8" }}>
          <Link href={localizedPath("/contact", lang)}>{t.contactCredits}</Link>
        </p>
        <p style={{ color: "#94a3b8", marginTop: 12 }}>{t.note}</p>
        <p style={{ marginTop: 12 }}>
          <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
        </p>
      </section>
    </main>
  );
}
