import MarketingLanding from "@/components/marketing/MarketingLanding";
import { buildLandingMetadata } from "@/lib/site/landingMetadata";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  return buildLandingMetadata("classic-quiz", params?.lang || "en");
}

export default async function ClassicQuizPage({ searchParams }) {
  const params = await searchParams;
  const lang = params?.lang || "en";
  return <MarketingLanding slug="classic-quiz" lang={lang} />;
}
