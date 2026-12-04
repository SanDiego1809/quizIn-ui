import { createPageMetadata } from "@/lib/site/metadata";
import { getTranslations } from "@/lib/i18n";
import PrivacyClient from "./PrivacyClient";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const lang = params?.lang || "en";
  const t = getTranslations(lang).privacy ?? {};
  return createPageMetadata({
    title: t.pageTitle ?? "Privacy Policy — QuizIn",
    description:
      t.pageDescription ??
      "Privacy policy for QuizIn: what data we collect, how we use it, and how to contact us.",
    path: "/privacy",
  });
}

export default function PrivacyPage() {
  return <PrivacyClient />;
}
