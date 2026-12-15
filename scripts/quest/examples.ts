/** Prints example results for the founder review: `npx tsx scripts/quest/examples.ts`. */
import { assignQuests, questResult, signName, QUEST_YEAR } from "../../src/features/quest/engine";
import { BUDGET_LABELS, DIFFICULTY_LABELS, PREFERENCE_LABELS, QUEST_CATEGORY_LABELS, QUEST_PREFERENCES, type Budget } from "../../src/types/quest";

// Two birthdays per sign; styles rotate through all six; budgets vary.
const birthdays: [number, number, string][] = [
  [27, 3, ""], [8, 4, "Ivo"], [2, 5, ""], [14, 5, "Lena"], [30, 5, ""], [11, 6, "Tomás"], [4, 7, ""], [19, 7, "Ana"],
  [1, 8, ""], [15, 8, "Zara"], [3, 9, ""], [17, 9, "Kai"], [5, 10, ""], [20, 10, "Mo"], [29, 10, ""], [14, 11, "Ren"],
  [25, 11, ""], [10, 12, "Jules"], [3, 1, ""], [12, 1, "Ola"], [29, 1, ""], [9, 2, "Nia"], [29, 2, ""], [10, 3, "Eli"],
];
const budgets: Budget[] = ["low", "free", "medium", "high"];
const out: string[] = [];
birthdays.forEach(([day, month, nickname], i) => {
  const preference = QUEST_PREFERENCES[i % 6];
  const budget = budgets[i % 4];
  const { sign, order } = assignQuests({ day, month, year: QUEST_YEAR, nickname, preference, budget });
  const r = questResult(order[0], sign, QUEST_YEAR, preference);
  out.push(
    `${i + 1}. ${signName(sign)} (${day}/${month}${nickname ? `, nickname ${nickname}` : ""}) · ${PREFERENCE_LABELS[preference]} · ${BUDGET_LABELS[budget].label}`,
    `   Quest: ${r.title}`,
    `   ${r.goal}`,
    `   Why: ${r.explanation.full}`,
    `   ${QUEST_CATEGORY_LABELS[r.quest.category]} · ${DIFFICULTY_LABELS[r.quest.difficulty]} · ${r.quest.cost} cost`,
    "",
  );
});
console.log(out.join("\n"));
