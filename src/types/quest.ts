/**
 * New Year, New Quest: the side-quest generator's content types.
 * See src/data/quests/ for the 500 quests and src/features/quest/ for the engine.
 */
import type { ZodiacSign } from "./content";

export const QUEST_CATEGORIES = [
  "local",
  "travel",
  "writing",
  "journaling",
  "social",
  "art",
  "music",
  "tech",
  "career",
  "learning",
  "food",
  "nature",
  "culture",
  "friendship",
  "solo",
  "fitness",
  "hobbies",
  "money",
  "romance",
  "chaos",
] as const;
export type QuestCategory = (typeof QUEST_CATEGORIES)[number];

export const QUEST_CATEGORY_LABELS: Record<QuestCategory, string> = {
  local: "Local adventures & city exploration",
  travel: "Travel & international exploration",
  writing: "Writing & storytelling",
  journaling: "Journaling & self-discovery",
  social: "Social life & nightlife",
  art: "Art & creative experiments",
  music: "Music & performance",
  tech: "Technology & building things",
  career: "Career & professional experiments",
  learning: "Learning & intellectual curiosity",
  food: "Food & culinary adventures",
  nature: "Nature & outdoor adventures",
  culture: "Culture, museums & history",
  friendship: "Friendship & community",
  solo: "Solo adventures",
  fitness: "Fitness & movement",
  hobbies: "Hobbies & making things",
  money: "Money & everyday-life challenges",
  romance: "Romance & dating adventures",
  chaos: "Absurd, chaotic & unexpected quests",
};

/** Shorter labels for cards and chips. */
export const QUEST_CATEGORY_SHORT: Record<QuestCategory, string> = {
  local: "Local adventure",
  travel: "Travel",
  writing: "Writing & stories",
  journaling: "Self-discovery",
  social: "Social life",
  art: "Art & creativity",
  music: "Music & performance",
  tech: "Tech & building",
  career: "Career experiment",
  learning: "Learning",
  food: "Food adventure",
  nature: "Nature & outdoors",
  culture: "Culture & history",
  friendship: "Friendship & community",
  solo: "Solo adventure",
  fitness: "Movement",
  hobbies: "Making things",
  money: "Everyday life",
  romance: "Romance",
  chaos: "Pure chaos",
};

export const DIFFICULTIES = ["easy", "medium", "hard", "epic"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const DIFFICULTY_LABELS: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard", epic: "Epic" };

/** Rough spend. "high" is the only level that includes international travel. */
export const COSTS = ["free", "low", "medium", "high"] as const;
export type Cost = (typeof COSTS)[number];
export const COST_LABELS: Record<Cost, string> = { free: "Free", low: "Low cost", medium: "Some spending", high: "Big spend" };

export const ENERGIES = ["low", "medium", "high"] as const;
export type Energy = (typeof ENERGIES)[number];

export const SETTINGS = ["home", "local", "outdoors", "online", "away"] as const;
export type Setting = (typeof SETTINGS)[number];

/** How many other people the quest involves. */
export const SOCIAL_LEVELS = ["solo", "friends", "public"] as const;
export type SocialLevel = (typeof SOCIAL_LEVELS)[number];

export const QUEST_PREFERENCES = [
  "surprise",
  "adventure",
  "creative_chaos",
  "social_butterfly",
  "main_character",
  "low_budget",
] as const;
export type QuestPreference = (typeof QUEST_PREFERENCES)[number];
export const PREFERENCE_LABELS: Record<QuestPreference, string> = {
  surprise: "Surprise me",
  adventure: "Adventure",
  creative_chaos: "Creative chaos",
  social_butterfly: "Social butterfly",
  main_character: "Main character energy",
  low_budget: "Low-budget legend",
};

/** What the person is willing to spend. Each allows quests up to that cost. */
export const BUDGETS = ["free", "low", "medium", "high"] as const;
export type Budget = (typeof BUDGETS)[number];
export const BUDGET_LABELS: Record<Budget, { label: string; hint: string }> = {
  free: { label: "Free", hint: "Costs nothing" },
  low: { label: "Cheap", hint: "Pocket money" },
  medium: { label: "Treat myself", hint: "Some spending" },
  high: { label: "Sky's the limit", hint: "Trips abroad too" },
};

/**
 * Safety tags. Each one adds a short, practical note to the result.
 * night: evening venues (never requires alcohol); physical: exertion;
 * travel: planning a trip; outdoors: weather and terrain; public: talking to
 * people you don't know (always optional, never pressured); kitchen: heat and knives.
 */
export const SAFETY_TAGS = ["night", "physical", "travel", "outdoors", "public", "kitchen"] as const;
export type SafetyTag = (typeof SAFETY_TAGS)[number];

export type Quest = {
  /** Stable forever: share links point at it. */
  id: string;
  category: QuestCategory;
  /** The quest itself, e.g. "Photograph 20 interesting doors in your city and rank them." */
  title: string;
  /** When it counts as done, e.g. "Complete when the top three have a written citation each." */
  goal: string;
  /**
   * Sabrina's quest-specific reason. It follows a sign-specific opening, so it
   * must stand on its own as the second sentence. "{year}" becomes the target year.
   */
  why: string;
  difficulty: Difficulty;
  cost: Cost;
  energy: Energy;
  setting: Setting;
  social: SocialLevel;
  /** Signs this quest suits especially well (weighting only, never a restriction). */
  signs: ZodiacSign[];
  /** Quest styles this quest counts for ("surprise" always applies). */
  preferences: QuestPreference[];
  safety: SafetyTag[];
};
