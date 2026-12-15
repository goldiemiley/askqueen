import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuestExperience } from "@/features/quest/QuestExperience";
import { features, QUEST_YEAR } from "@/lib/site";

export const metadata: Metadata = features.quest
  ? {
      title: `New Year, New Quest: your ${QUEST_YEAR} side quest`,
      description: `Sabrina assigns you a side quest for ${QUEST_YEAR}, with her reasons. For entertainment only.`,
    }
  : { title: "Page not found", robots: { index: false } };

export default function QuestPage() {
  // Hidden on the public site until the founder turns the feature on (src/lib/site.ts).
  if (!features.quest) notFound();
  return <QuestExperience />;
}
