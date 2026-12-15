/**
 * Checks the quest catalogue when the site is built. Any problem throws, so a
 * broken edit fails `npm run build` instead of reaching the public site.
 */
import { ZODIAC_SIGNS } from "@/types/content";
import { QUEST_CATEGORIES, type Quest } from "@/types/quest";
import { LEADS, PREFERENCE_LINES, SIGN_QUEST_PROFILES } from "./zodiac";

export const QUESTS_PER_CATEGORY = 25;

export function questCatalogueProblems(quests: Quest[]): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const titles = new Set<string>();
  const whys = new Set<string>();
  for (const q of quests) {
    if (!/^[a-z]{2}-[a-z0-9-]+$/.test(q.id)) problems.push(`${q.id}: badly formed ID`);
    if (ids.has(q.id)) problems.push(`${q.id}: duplicate ID`);
    ids.add(q.id);
    const key = q.title.toLowerCase();
    if (titles.has(key)) problems.push(`${q.id}: duplicate title`);
    titles.add(key);
    if (whys.has(q.why)) problems.push(`${q.id}: reason line used twice`);
    whys.add(q.why);
    for (const [field, text, min] of [["title", q.title, 20], ["goal", q.goal, 15], ["why", q.why, 20]] as const) {
      if (text.trim().length < min) problems.push(`${q.id}: ${field} is missing or too short`);
      if (/\{(?!year\})[^}]*\}/.test(text)) problems.push(`${q.id}: unknown placeholder in ${field}`);
      if (!/[.!?’'")]$/.test(text.trim())) problems.push(`${q.id}: ${field} should end with punctuation`);
    }
    if (!/^Complete (when|on) /.test(q.goal)) problems.push(`${q.id}: goal should start "Complete when…"`);
    if (/^Because\b/.test(q.why)) problems.push(`${q.id}: reason follows the sign's opening line, so it can't start with "Because"`);
    if (q.cost === "high" && q.category !== "travel") problems.push(`${q.id}: only travel quests may be big spends`);
  }
  for (const c of QUEST_CATEGORIES) {
    const n = quests.filter((q) => q.category === c).length;
    if (n !== QUESTS_PER_CATEGORY) problems.push(`${c}: has ${n} quests, needs ${QUESTS_PER_CATEGORY}`);
  }
  for (const s of ZODIAC_SIGNS) {
    if (!SIGN_QUEST_PROFILES[s]) problems.push(`${s}: missing sign profile`);
    for (const c of QUEST_CATEGORIES) if (!LEADS[s]?.[c]?.trim()) problems.push(`${s}/${c}: missing opening line`);
  }
  for (const [style, lines] of Object.entries(PREFERENCE_LINES)) if (lines.length < 3) problems.push(`${style}: needs at least 3 style lines`);
  return problems;
}

export function assertQuestCatalogue(quests: Quest[]): void {
  const problems = questCatalogueProblems(quests);
  if (problems.length) throw new Error(`Quest catalogue has ${problems.length} problem(s):\n${problems.join("\n")}`);
}
