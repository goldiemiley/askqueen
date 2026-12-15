/** All 500 New Year, New Quest side quests, 25 per category. IDs are permanent. */
import type { Quest, QuestCategory } from "@/types/quest";
import { artQuests } from "./art";
import { careerQuests } from "./career";
import { chaosQuests } from "./chaos";
import { cultureQuests } from "./culture";
import { fitnessQuests } from "./fitness";
import { foodQuests } from "./food";
import { friendshipQuests } from "./friendship";
import { hobbyQuests } from "./hobbies";
import { journalingQuests } from "./journaling";
import { learningQuests } from "./learning";
import { localQuests } from "./local";
import { moneyQuests } from "./money";
import { musicQuests } from "./music";
import { natureQuests } from "./nature";
import { romanceQuests } from "./romance";
import { socialQuests } from "./social";
import { soloQuests } from "./solo";
import { techQuests } from "./tech";
import { travelQuests } from "./travel";
import { assertQuestCatalogue } from "./validate";
import { writingQuests } from "./writing";

export const QUESTS: Quest[] = [
  ...localQuests,
  ...travelQuests,
  ...writingQuests,
  ...journalingQuests,
  ...socialQuests,
  ...artQuests,
  ...musicQuests,
  ...techQuests,
  ...careerQuests,
  ...learningQuests,
  ...foodQuests,
  ...natureQuests,
  ...cultureQuests,
  ...friendshipQuests,
  ...soloQuests,
  ...fitnessQuests,
  ...hobbyQuests,
  ...moneyQuests,
  ...romanceQuests,
  ...chaosQuests,
];

// Fails the build on any content problem.
assertQuestCatalogue(QUESTS);

export const questById: Record<string, Quest> = Object.fromEntries(QUESTS.map((q) => [q.id, q]));

export const questsByCategory = QUESTS.reduce(
  (acc, q) => ((acc[q.category] ??= []).push(q), acc),
  {} as Record<QuestCategory, Quest[]>,
);
