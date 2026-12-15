/** Share card content and share text for a quest. No name or birthday ever goes in. */
import type { QuestCardContent } from "@/features/share/card";
import { DIFFICULTY_LABELS, QUEST_CATEGORY_SHORT, type SafetyTag } from "@/types/quest";
import { signName, type QuestResult } from "./engine";

/** One practical line per safety tag, shown under the quest. */
export const SAFETY_NOTES: Record<SafetyTag, string> = {
  night: "Evening plans: no alcohol needed. Go with people you trust and plan your way home.",
  physical: "Go at your own pace and adapt it to your body. Check with a professional if you're unsure.",
  travel: "Plan sensibly: check travel advice, costs and accessibility before you book anything.",
  outdoors: "Check the weather and conditions, tell someone where you're going and stick to safe, legal paths.",
  public: "Talking to new people is always optional. Never feel pressured, and leave anywhere that feels off.",
  kitchen: "Hot pans and sharp knives: take care, and ask about allergies if you cook for others.",
};

export function questCard(r: QuestResult): Omit<QuestCardContent, "site"> {
  return {
    kind: "quest",
    year: r.year,
    sign: signName(r.sign),
    quest: r.title,
    why: [r.explanation.lead, r.explanation.reason].join(" "),
    whyShort: r.explanation.reason,
    category: QUEST_CATEGORY_SHORT[r.quest.category],
    difficulty: `Difficulty: ${DIFFICULTY_LABELS[r.quest.difficulty]}`,
  };
}

/** Short message for the share menu and WhatsApp. */
export function questShareText(r: QuestResult, url: string, own = true): string {
  return [`Sabrina assigned ${own ? "me a" : "this"} side quest for ${r.year}:`, `"${r.title}"`, `Get yours: ${url}`].join("\n");
}

/** The whole result, for "Copy as text". */
export function questFullText(r: QuestResult, url: string): string {
  return [
    `For ${r.year}, the side quest is:`,
    r.title,
    r.goal,
    `Sabrina's reasoning: ${r.explanation.full}`,
    `${signName(r.sign)} · ${QUEST_CATEGORY_SHORT[r.quest.category]} · Difficulty: ${DIFFICULTY_LABELS[r.quest.difficulty]}`,
    `askqueen. New Year, New Quest: ${url}`,
  ].join("\n");
}

export function questFileStem(r: QuestResult): string {
  return `askqueen-${r.year}-quest-${r.sign}`;
}
