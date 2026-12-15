/**
 * New Year, New Quest: picks a side quest and writes Sabrina's reasoning.
 *
 * Everything is deterministic and runs in the browser. Nothing is stored.
 *
 * Selection: the inputs (birthday, sign, nickname, style, budget, year) seed
 * a weighted shuffle of every eligible quest. The first quest in that order
 * is the person's annual quest; "Get another quest" walks down the same order,
 * so nothing repeats until every eligible quest has been shown.
 *
 * Weights: each category's share depends on the sign (favoured categories
 * 1.6, less likely ones 0.75, never zero) and is divided by how many eligible
 * quests that category has (at least 10), so categories are balanced without
 * over-picking the few quests a narrow filter leaves in one. A quest
 * that names the sign gets ×1.5. Neighbouring quests in the order are kept in
 * different categories where possible.
 *
 * There are 500 quests, so different people can share a quest; the sign's
 * opening line and the style line still make their explanations differ.
 */
import { signProfileById } from "@/data/signs";
import { QUESTS, questById } from "@/data/quests";
import { LEADS, PREFERENCE_LINES, SIGN_QUEST_PROFILES } from "@/data/quests/zodiac";
import { signForMonthDay } from "@/features/daily/zodiac";
import { fnv1a, mulberry32 } from "@/lib/hash";
import type { ZodiacSign } from "@/types/content";
import {
  BUDGETS,
  COSTS,
  QUEST_CATEGORIES,
  type Budget,
  type Quest,
  type QuestCategory,
  type QuestPreference,
} from "@/types/quest";

/** The edition shown on the site (set in src/lib/site.ts). */
export { QUEST_YEAR } from "@/lib/site";
/** Share links may name any of these years, for future editions. */
export const QUEST_YEARS = { min: 2026, max: 2035 } as const;

export const NICKNAME_MAX = 30;

export type QuestInput = {
  day: number;
  month: number;
  year: number;
  nickname?: string;
  preference: QuestPreference;
  budget: Budget;
};

export type BirthdayCheck =
  | { ok: true; day: number; month: number; sign: ZodiacSign }
  | { ok: false; field: "day" | "month"; message: string };

const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Day and month only (no year), so 29 February is always allowed. */
export function checkBirthday(dayRaw: string, monthRaw: string): BirthdayCheck {
  const d = dayRaw.trim();
  const m = monthRaw.trim();
  if (!d && !m) return { ok: false, field: "day", message: "Enter your birthday: a day and a month." };
  if (!d) return { ok: false, field: "day", message: "Enter the day you were born, for example 27." };
  if (!/^\d{1,2}$/.test(d)) return { ok: false, field: "day", message: "The day should be a number from 1 to 31." };
  if (!m) return { ok: false, field: "month", message: "Choose the month you were born." };
  if (!/^\d{1,2}$/.test(m) || Number(m) < 1 || Number(m) > 12) return { ok: false, field: "month", message: "Choose a month from the list." };
  const day = Number(d);
  const month = Number(m);
  if (day < 1 || day > 31) return { ok: false, field: "day", message: "The day should be a number from 1 to 31." };
  if (day > MONTH_DAYS[month - 1])
    return { ok: false, field: "day", message: `${MONTHS[month - 1]} only has ${MONTH_DAYS[month - 1]} days.` };
  return { ok: true, day, month, sign: signForMonthDay(month, day) };
}

/** Lowercased, trimmed, single-spaced, capped. Only ever used as part of the seed. */
export function normalizeNickname(raw: string | undefined): string {
  return (raw ?? "").normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ").slice(0, NICKNAME_MAX);
}

const COST_RANK = Object.fromEntries(COSTS.map((c, i) => [c, i])) as Record<Quest["cost"], number>;
const BUDGET_RANK = Object.fromEntries(BUDGETS.map((b, i) => [b, i])) as Record<Budget, number>;

/** Quests allowed by the budget and style. "Low-budget legend" also caps cost at low. */
export function eligibleQuests(budget: Budget, preference: QuestPreference): Quest[] {
  const cap = preference === "low_budget" ? Math.min(BUDGET_RANK[budget], BUDGET_RANK.low) : BUDGET_RANK[budget];
  return QUESTS.filter((q) => COST_RANK[q.cost] <= cap && (preference === "surprise" || q.preferences.includes(preference)));
}

export function categoryWeight(sign: ZodiacSign, category: QuestCategory): number {
  const p = SIGN_QUEST_PROFILES[sign];
  if (p.favours.includes(category)) return 1.6;
  if (p.lessOften.includes(category)) return 0.75;
  return 1;
}

/**
 * A category with only a few eligible quests (after the budget and style
 * filters) gets a smaller share, so its handful of quests aren't over-picked.
 */
export const CATEGORY_FLOOR = 10;

export function questWeight(q: Quest, sign: ZodiacSign, perCategory: Record<string, number>): number {
  return (categoryWeight(sign, q.category) / Math.max(perCategory[q.category], CATEGORY_FLOOR)) * (q.signs.includes(sign) ? 1.5 : 1);
}

function seedFor(input: QuestInput, sign: ZodiacSign): number {
  return fnv1a(
    ["quest", input.year, sign, input.month, input.day, normalizeNickname(input.nickname), input.preference, input.budget].join("|"),
  );
}

/**
 * The person's full quest order. Index 0 is their annual quest.
 * Weighted sampling without replacement (Efraimidis–Spirakis), then a pass
 * that avoids two quests from the same category in a row.
 */
export function questOrder(input: QuestInput): Quest[] {
  const sign = signForMonthDay(input.month, input.day);
  const pool = eligibleQuests(input.budget, input.preference);
  const perCategory: Record<string, number> = {};
  for (const q of pool) perCategory[q.category] = (perCategory[q.category] ?? 0) + 1;
  const rand = mulberry32(seedFor(input, sign));
  const keyed = pool.map((q) => {
    const u = Math.max(rand(), 1e-12);
    return { q, key: Math.log(u) / questWeight(q, sign, perCategory) };
  });
  keyed.sort((a, b) => b.key - a.key || a.q.id.localeCompare(b.q.id));
  const order = keyed.map((k) => k.q);
  // Keep neighbours in different categories where the remaining pool allows.
  for (let i = 1; i < order.length; i++) {
    if (order[i].category !== order[i - 1].category) continue;
    const j = order.findIndex((q, k) => k > i && q.category !== order[i - 1].category);
    if (j === -1) break;
    const [moved] = order.splice(j, 1);
    order.splice(i, 0, moved);
  }
  return order;
}

export function signName(sign: ZodiacSign): string {
  return signProfileById[sign].displayName;
}

export const fillYear = (text: string, year: number) => text.replaceAll("{year}", String(year));

export type Explanation = {
  /** Sign-specific opening line. */
  lead: string;
  /** The quest's own reason. */
  reason: string;
  /** Optional line for the chosen quest style. */
  styleLine: string | null;
  /** Everything together. */
  full: string;
};

/**
 * Whether this explanation gets a closing line for the chosen style, and which.
 * Deterministic from quest, sign and style, so share links reproduce it.
 */
export function styleLineIndex(quest: Quest, sign: ZodiacSign, preference: QuestPreference): number | null {
  if (preference === "surprise" || !quest.preferences.includes(preference)) return null;
  const h = fnv1a(`style|${quest.id}|${sign}|${preference}`);
  if (h % 2 === 0) return null;
  return (h >>> 1) % PREFERENCE_LINES[preference].length;
}

export function explainQuest(quest: Quest, sign: ZodiacSign, year: number, preference: QuestPreference): Explanation {
  const lead = fillYear(LEADS[sign][quest.category], year);
  const reason = fillYear(quest.why, year);
  const idx = styleLineIndex(quest, sign, preference);
  const styleLine = idx === null || preference === "surprise" ? null : PREFERENCE_LINES[preference][idx];
  return { lead, reason, styleLine, full: [lead, reason, styleLine].filter(Boolean).join(" ") };
}

export type QuestResult = {
  quest: Quest;
  sign: ZodiacSign;
  year: number;
  preference: QuestPreference;
  /** Quest text with the year filled in. */
  title: string;
  goal: string;
  explanation: Explanation;
};

export function questResult(quest: Quest, sign: ZodiacSign, year: number, preference: QuestPreference): QuestResult {
  return {
    quest,
    sign,
    year,
    preference,
    title: fillYear(quest.title, year),
    goal: fillYear(quest.goal, year),
    explanation: explainQuest(quest, sign, year, preference),
  };
}

/** The annual quest plus everything needed to reroll. */
export function assignQuests(input: QuestInput): { sign: ZodiacSign; order: Quest[] } {
  return { sign: signForMonthDay(input.month, input.day), order: questOrder(input) };
}

export function isQuestId(id: string): boolean {
  return id in questById;
}

export { QUEST_CATEGORIES };
