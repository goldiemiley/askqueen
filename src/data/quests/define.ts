/**
 * Compact way to write quests. Each quest is one call:
 *
 *   q("door-ranking", "Photograph 20 interesting doors…", "Complete when…", "Sabrina's reason…",
 *     "easy free steady local solo +virgo !outdoors")
 *
 * The last string lists the quest's attributes. Exactly one of each:
 *   difficulty  easy | medium | hard | epic
 *   cost        free | cheap | some | splurge     (free / low / medium / high)
 *   energy      calm | steady | lively            (low / medium / high)
 *   setting     home | local | outdoors | online | away
 *   social      solo | friends | public
 * Optional, any number:
 *   +sign       a sign this quest especially suits (weighting only)
 *   !tag        a safety note: night, physical, travel, outdoors, public, kitchen
 *   @style      an extra quest style it counts for: adventure, creative, social, main
 * Anything else throws, so a typo fails the build instead of slipping through.
 */
import { ZODIAC_SIGNS, type ZodiacSign } from "@/types/content";
import {
  SAFETY_TAGS,
  type Cost,
  type Difficulty,
  type Energy,
  type Quest,
  type QuestCategory,
  type QuestPreference,
  type SafetyTag,
  type Setting,
  type SocialLevel,
} from "@/types/quest";

const DIFF: Record<string, Difficulty> = { easy: "easy", medium: "medium", hard: "hard", epic: "epic" };
const COST: Record<string, Cost> = { free: "free", cheap: "low", some: "medium", splurge: "high" };
const ENERGY: Record<string, Energy> = { calm: "low", steady: "medium", lively: "high" };
const SETTING: Record<string, Setting> = { home: "home", local: "local", outdoors: "outdoors", online: "online", away: "away" };
const SOCIAL: Record<string, SocialLevel> = { solo: "solo", friends: "friends", public: "public" };
const STYLE: Record<string, QuestPreference> = {
  adventure: "adventure",
  creative: "creative_chaos",
  social: "social_butterfly",
  main: "main_character",
};

const ADVENTURE_CATEGORIES: QuestCategory[] = ["local", "travel", "nature", "solo", "fitness", "chaos", "culture", "food"];
const CREATIVE_CATEGORIES: QuestCategory[] = ["writing", "art", "music", "hobbies", "tech", "chaos", "journaling"];
const MAIN_CATEGORIES: QuestCategory[] = ["solo", "music", "culture", "romance", "career", "social", "local", "travel"];

/** Which quest styles a quest counts for, from its attributes plus any explicit @style. */
function stylesFor(category: QuestCategory, q: Omit<Quest, "preferences">, extra: QuestPreference[]): QuestPreference[] {
  const s = new Set<QuestPreference>(["surprise", ...extra]);
  if (q.cost === "free" || q.cost === "low") s.add("low_budget");
  if (q.setting === "outdoors" || q.setting === "away" || (q.setting === "local" && ADVENTURE_CATEGORIES.includes(category)))
    s.add("adventure");
  if (CREATIVE_CATEGORIES.includes(category)) s.add("creative_chaos");
  if (q.social !== "solo") s.add("social_butterfly");
  if (MAIN_CATEGORIES.includes(category) && (q.social === "public" || q.difficulty === "hard" || q.difficulty === "epic" || category === "solo"))
    s.add("main_character");
  return [...s];
}

export function defineCategory(category: QuestCategory, prefix: string) {
  return function q(slug: string, title: string, goal: string, why: string, meta: string): Quest {
    const id = `${prefix}-${slug}`;
    const picked: Partial<Record<"difficulty" | "cost" | "energy" | "setting" | "social", string>> = {};
    const signs: ZodiacSign[] = [];
    const safety: SafetyTag[] = [];
    const extra: QuestPreference[] = [];
    const once = (k: keyof typeof picked, v: string) => {
      if (picked[k]) throw new Error(`${id}: two ${k} values (${picked[k]}, ${v})`);
      picked[k] = v;
    };
    for (const t of meta.trim().split(/\s+/)) {
      if (t.startsWith("+")) {
        const sign = t.slice(1) as ZodiacSign;
        if (!ZODIAC_SIGNS.includes(sign)) throw new Error(`${id}: unknown sign ${t}`);
        signs.push(sign);
      } else if (t.startsWith("!")) {
        const tag = t.slice(1) as SafetyTag;
        if (!SAFETY_TAGS.includes(tag)) throw new Error(`${id}: unknown safety tag ${t}`);
        safety.push(tag);
      } else if (t.startsWith("@")) {
        const style = STYLE[t.slice(1)];
        if (!style) throw new Error(`${id}: unknown style ${t}`);
        extra.push(style);
      } else if (t in DIFF) once("difficulty", t);
      else if (t in COST) once("cost", t);
      else if (t in ENERGY) once("energy", t);
      else if (t in SETTING) once("setting", t);
      else if (t in SOCIAL) once("social", t);
      else throw new Error(`${id}: unknown attribute "${t}"`);
    }
    for (const k of ["difficulty", "cost", "energy", "setting", "social"] as const)
      if (!picked[k]) throw new Error(`${id}: missing ${k}`);
    const base = {
      id,
      category,
      title: title.trim(),
      goal: goal.trim(),
      why: why.trim(),
      difficulty: DIFF[picked.difficulty!],
      cost: COST[picked.cost!],
      energy: ENERGY[picked.energy!],
      setting: SETTING[picked.setting!],
      social: SOCIAL[picked.social!],
      signs,
      safety,
    };
    return { ...base, preferences: stylesFor(category, base, extra) };
  };
}
