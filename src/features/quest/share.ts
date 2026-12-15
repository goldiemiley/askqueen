/**
 * Exact-result links for New Year, New Quest: /share/?t=quest&q=…&s=…&y=…[&p=…]
 *
 * The link carries the quest, the sign, the year and, only when the
 * explanation includes its closing line, the quest style. Never the birthday
 * or nickname. Every value is checked against AskQueen's own content, so the
 * link always reopens the same quest and explanation, and nothing else.
 * Lives apart from features/share/links so other pages don't load all 500 quests.
 */
import { questById } from "@/data/quests";
import { features } from "@/lib/site";
import { ZODIAC_SIGNS, type ZodiacSign } from "@/types/content";
import { QUEST_PREFERENCES, type Quest, type QuestPreference } from "@/types/quest";
import { QUEST_YEARS, questResult, styleLineIndex, type QuestResult } from "./engine";

export function questShareParams(quest: Quest, sign: ZodiacSign, year: number, preference: QuestPreference): URLSearchParams {
  const p = new URLSearchParams({ t: "quest", q: quest.id, s: sign, y: String(year) });
  if (styleLineIndex(quest, sign, preference) !== null) p.set("p", preference);
  return p;
}

/** null when the link isn't a quest link at all; "invalid" when it is one but doesn't check out. */
export function parseQuestShare(search: string): QuestResult | "invalid" | null {
  const p = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  if (p.get("t") !== "quest") return null;
  if (!features.quest) return "invalid";
  const quest = Object.hasOwn(questById, p.get("q") ?? "") ? questById[p.get("q")!] : undefined;
  const sign = p.get("s");
  const y = p.get("y");
  if (!quest || !sign || !(ZODIAC_SIGNS as readonly string[]).includes(sign)) return "invalid";
  if (!y || !/^\d{4}$/.test(y) || Number(y) < QUEST_YEARS.min || Number(y) > QUEST_YEARS.max) return "invalid";
  const pref = p.get("p");
  let preference: QuestPreference = "surprise";
  if (pref !== null) {
    if (pref === "surprise" || !(QUEST_PREFERENCES as readonly string[]).includes(pref)) return "invalid";
    // Only a style that actually adds a line to this quest's explanation.
    if (styleLineIndex(quest, sign as ZodiacSign, pref as QuestPreference) === null) return "invalid";
    preference = pref as QuestPreference;
  }
  // Anything else in the link (a name, a date) is ignored, never shown.
  return questResult(quest, sign as ZodiacSign, Number(y), preference);
}
