export const LANDING_SLUGS = [
  "multiplayer-quiz",
  "classic-quiz",
  "geography-quiz",
  "undercover-quiz",
];

/**
 * @type {Record<string, {
 *   slug: string;
 *   title: string;
 *   headline: string;
 *   description: string;
 *   keywords: string[];
 *   playHref: string;
 *   modeLabel?: string;
 *   bullets: string[];
 *   howItWorks: { title: string; body: string }[];
 * }>}
 */
export const LANDING_PAGES = {
  "multiplayer-quiz": {
    slug: "multiplayer-quiz",
    title: "Multiplayer Quiz Online with Friends",
    headline: "Real-time multiplayer quiz rooms",
    description:
      "Host a free online quiz for friends. Create a room, share your code, and play classic trivia or geography together in the browser.",
    keywords: [
      "multiplayer quiz online",
      "quiz with friends",
      "online trivia room",
      "real-time quiz game",
    ],
    playHref: "/play",
    bullets: [
      "6-letter room codes — easy to share in chat or on a call",
      "Live scores and leaderboards after each game",
      "Classic trivia, geography map, and Undercover modes",
      "Works on desktop and mobile browsers",
    ],
    howItWorks: [
      {
        title: "Create a room",
        body: "Enter your name and tap Create room. You become the host.",
      },
      {
        title: "Invite friends",
        body: "Share the room code. Friends join with the same code and their names.",
      },
      {
        title: "Pick a mode & start",
        body: "Choose Classic, Geography, or Undercover on the home page, adjust settings in the lobby, and start.",
      },
    ],
  },
  "classic-quiz": {
    slug: "classic-quiz",
    title: "Classic Trivia Quiz — Multiplayer",
    headline: "Multiple-choice trivia with friends",
    description:
      "Play a fast-paced classic quiz online. Everyone gets the same questions, races the timer, and competes for the top spot on the leaderboard.",
    keywords: [
      "classic trivia quiz",
      "multiple choice quiz online",
      "multiplayer trivia",
      "quiz night online",
    ],
    playHref: "/play?mode=classic",
    modeLabel: "Classic Quiz",
    bullets: [
      "Shared questions for every player in the room",
      "Configurable timer and number of questions",
      "Speed-based scoring for correct answers",
      "Answer review at the end of the game",
    ],
    howItWorks: [
      {
        title: "Join or host",
        body: "Open the quiz room, create a game, or join with a friend's code.",
      },
      {
        title: "Select Classic Quiz",
        body: "The host sets Classic mode and options like question count and time limit.",
      },
      {
        title: "Answer before time runs out",
        body: "Pick the right option quickly — faster correct answers score higher.",
      },
    ],
  },
  "geography-quiz": {
    slug: "geography-quiz",
    title: "Geography Quiz — World Map Game",
    headline: "Click countries on the world map",
    description:
      "Free online geography quiz: a country name appears — be the first to find it on the interactive world map. Perfect for map lovers and classroom fun.",
    keywords: [
      "geography quiz online",
      "world map quiz",
      "country quiz game",
      "map trivia multiplayer",
    ],
    playHref: "/play?mode=geography",
    modeLabel: "Geography Quiz",
    bullets: [
      "Interactive world map powered by d3-geo",
      "Country-name prompts — click the matching territory",
      "Multiplayer rooms with live competition",
      "Zoom and pan to explore the map while you play",
    ],
    howItWorks: [
      {
        title: "Start a geography room",
        body: "Create a room and choose Geography Quiz in the lobby (or use the button below).",
      },
      {
        title: "Read the country",
        body: "Each round shows a country name. Find it on the map before others do.",
      },
      {
        title: "Win the round",
        body: "First correct click scores the point. Play through all countries and check the final standings.",
      },
    ],
  },
  "undercover-quiz": {
    slug: "undercover-quiz",
    title: "Undercover Word Game Online with Friends",
    headline: "Find the undercover player",
    description:
      "Play Undercover online with friends. Most players share a secret word, undercovers get a close cousin, and the table gives clues and votes.",
    keywords: [
      "undercover word game online",
      "undercover game with friends",
      "secret word party game",
      "multiplayer undercover",
    ],
    playHref: "/play?mode=undercover",
    modeLabel: "Undercover",
    bullets: [
      "One shared room code for the whole table",
      "Clues, discussion, and votes in the browser",
      "English, French, and Spanish word pairs",
      "Works on desktop and mobile",
    ],
    howItWorks: [
      {
        title: "Host a room",
        body: "Create a room and choose Undercover, then share the code.",
      },
      {
        title: "Give a clue",
        body: "Each player describes their word without saying it.",
      },
      {
        title: "Vote",
        body: "The table votes out a player until civilians or undercovers win.",
      },
    ],
  },
};

export function getLandingPage(slug) {
  return LANDING_PAGES[slug] ?? null;
}

import { getTranslations } from "../i18n";

/** Return landing page data using locale entries when available (falls back to LANDING_PAGES). */
export function getLandingPageLocalized(slug, lang = "en") {
  const localized = getTranslations(lang).landing?.[slug];
  if (localized) {
    return {
      slug,
      title: localized.title,
      headline: localized.headline,
      description: localized.description,
      keywords: localized.keywords ?? (LANDING_PAGES[slug]?.keywords ?? []),
      playHref: localized.playHref ?? (LANDING_PAGES[slug]?.playHref ?? "/play"),
      modeLabel: localized.modeLabel ?? (LANDING_PAGES[slug]?.modeLabel ?? null),
      bullets: localized.bullets ?? (LANDING_PAGES[slug]?.bullets ?? []),
      howItWorks: localized.howItWorks ?? (LANDING_PAGES[slug]?.howItWorks ?? []),
    };
  }
  return LANDING_PAGES[slug] ?? null;
}
