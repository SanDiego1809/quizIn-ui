import { createPageMetadata } from "@/lib/site/metadata";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const lang = params?.lang || "en";
  return createPageMetadata({
    title: "Quiz Room — Play Online",
    description:
      "Create or join a free SandiParty room. Share your code and play classic trivia, geography, or Undercover with friends in real time.",
    path: "/play",
    keywords: ["quiz room", "join quiz", "create quiz room", "multiplayer trivia"],
    lang,
  });
}

export default function PlayLayout({ children }) {
  return children;
}
