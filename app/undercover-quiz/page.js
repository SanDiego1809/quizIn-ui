import MarketingLanding from "@/components/marketing/MarketingLanding";
import { buildLandingMetadata } from "@/lib/site/landingMetadata";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  return buildLandingMetadata("undercover-quiz", params?.lang || "en");
}

export default async function UndercoverQuizPage({ searchParams }) {
  const params = await searchParams;
  const lang = params?.lang || "en";
  return <MarketingLanding slug="undercover-quiz" lang={lang} />;
}
