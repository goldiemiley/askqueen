/**
 * Features that aren't finished stay off in the published site.
 * Compatibility: see src/features/compatibility/CompatibilityPage.tsx to turn it back on.
 *
 * New Year, New Quest shows in `npm run dev` and in tests, and stays hidden in
 * production builds (the public site) until the build sets FEATURE_QUEST=on.
 * To launch it, add `FEATURE_QUEST: "on"` to the build step's env in
 * .github/workflows/deploy.yml, or change this line to `quest: true`.
 */
const questFlag = process.env.NEXT_PUBLIC_FEATURE_QUEST;
/** The New Year, New Quest edition currently on the site. */
export const QUEST_YEAR = 2027;

export const features = {
  compatibility: false,
  quest: questFlag === "on" || (questFlag === undefined && process.env.NODE_ENV !== "production"),
} as const;

export const site = {
  name: "AskQueen",
  wordmark: "askqueen.",
  tagline: "The universe has spoken, babe.",
  description:
    features.compatibility
      ? "Ask Sabrina anything, get your daily zodiac roast with a song to match, and check your compatibility. For entertainment only."
      : "Ask Sabrina anything and get your daily zodiac roast with a song to match. For entertainment only.",
} as const;

export type NavItem = {
  href: string;
  label: string;
  short: string;
};

export const navItems: NavItem[] = [
  { href: "/", label: "Home", short: "Home" },
  { href: "/ask/", label: "Ask Queen", short: "Ask" },
  { href: "/daily/", label: "Daily roast", short: "Daily" },
  { href: "/quest/", label: `${QUEST_YEAR} Quest`, short: "Quest" },
  { href: "/compatibility/", label: "Compatibility", short: "Match" },
]
  .filter((item) => features.compatibility || item.href !== "/compatibility/")
  .filter((item) => features.quest || item.href !== "/quest/");

/** The readings, for footers and cross-links. */
export const readingItems = navItems.filter((item) => item.href !== "/");

export const infoItems: NavItem[] = [
  { href: "/about/", label: "About Sabrina", short: "About" },
  { href: "/privacy/", label: "Privacy", short: "Privacy" },
  { href: "/terms/", label: "Terms", short: "Terms" },
];

/** Normalises a pathname so "/ask" and "/ask/" compare equal. */
export function normalizePath(path: string): string {
  if (!path) return "/";
  return path.endsWith("/") ? path : `${path}/`;
}
