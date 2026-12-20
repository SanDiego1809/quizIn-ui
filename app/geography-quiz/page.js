import MarketingLanding from "@/components/marketing/MarketingLanding";
import { buildLandingMetadata } from "@/lib/site/landingMetadata";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  return buildLandingMetadata("geography-quiz", params?.lang || "en");
}

export default async function GeographyQuizPage({ searchParams }) {
  const params = await searchParams;
  const lang = params?.lang || "en";
  return <MarketingLanding slug="geography-quiz" lang={lang} />;
}
