import LegalPage from "@/components/legal/LegalPage";
import { createPageMetadata } from "@/lib/site/metadata";
import { getLegalCopy } from "@/lib/site/legalCopy";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const lang = params?.lang || "en";
  const copy = getLegalCopy("refund", lang);
  return createPageMetadata({
    title: copy.title,
    description: copy.description,
    path: "/refund",
    lang,
  });
}

export default function RefundPage() {
  return <LegalPage kind="refund" />;
}
