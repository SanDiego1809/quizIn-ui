export const HOME_FAQ = [
  {
    question: "Is SandiParty free to play?",
    answer:
      "Yes. SandiParty is free — create a room, invite friends with a 6-letter code, and start playing. No account or download is required. Sign in optionally for profile, history, and Premium.",
  },
  {
    question: "How many players can join a quiz room?",
    answer:
      "Free rooms hold 4 players. Each Premium player in the lobby unlocks +1 seat, up to 8. Guests and free accounts can fill the free seats.",
  },
  {
    question: "What quiz modes are available?",
    answer:
      "Classic Quiz is multiple-choice trivia with a shared timer. Geography Quiz shows a country (or flag/capital) — click it on an interactive world map. Undercover is a social deduction mode with secret words, clues, and votes. Pick a mode on the home page when you create a room.",
  },
  {
    question: "Do I need to install anything?",
    answer:
      "No. SandiParty runs in your browser. For local development the game server must be running; in production the site connects automatically.",
  },
  {
    question: "How does scoring work?",
    answer:
      "In Classic, faster correct answers earn more points (or flat/sudden-death rules if the host enables them). Geography rewards the first correct map click. Undercover scores by eliminating the other side across rounds. After the match you see a leaderboard and review.",
  },
];

import { getTranslations } from "../i18n";

export function getHomeFaq(lang = "en") {
  const all = getTranslations(lang);
  return all.home?.faq?.length ? all.home.faq : HOME_FAQ;
}
