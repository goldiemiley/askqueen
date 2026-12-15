/**
 * Content review for New Year, New Quest: near-duplicate quests and phrases
 * used too often. Run with `npx tsx scripts/quest/review.ts`.
 */
import { QUESTS } from "../../src/data/quests";
import { LEADS } from "../../src/data/quests/zodiac";

const STOP = new Set("a an the and or of to in on at for with your you it its is be as by from one every each that this into up out all than then them they their who what which when only least more most own new".split(" "));
const words = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));
const jaccard = (a: Set<string>, b: Set<string>) => {
  let i = 0;
  for (const w of a) if (b.has(w)) i++;
  return i / (a.size + b.size - i || 1);
};

const ws = QUESTS.map((q) => words(`${q.title} ${q.goal}`));
const pairs: [number, string, string][] = [];
for (let i = 0; i < QUESTS.length; i++)
  for (let j = i + 1; j < QUESTS.length; j++) {
    const s = jaccard(ws[i], ws[j]);
    if (s >= 0.25) pairs.push([s, QUESTS[i].id, QUESTS[j].id]);
  }
pairs.sort((a, b) => b[0] - a[0]);
console.log(`Most similar quest pairs (title + goal, Jaccard on content words):`);
for (const [s, a, b] of pairs.slice(0, 25)) console.log(`  ${s.toFixed(2)}  ${a}  ~  ${b}`);

const grams = new Map<string, number>();
const texts = [...QUESTS.map((q) => q.why), ...Object.values(LEADS).flatMap((l) => Object.values(l).map((t) => t.replace(/^Because you're an? \w+, and /, "")))];
for (const t of texts) {
  const w = t.toLowerCase().replace(/[^a-z'\s{}]/g, " ").split(/\s+/).filter(Boolean);
  for (let i = 0; i + 3 <= w.length; i++) {
    const g = w.slice(i, i + 3).join(" ");
    grams.set(g, (grams.get(g) ?? 0) + 1);
  }
}
console.log(`\nMost repeated three-word phrases in reasons and opening lines:`);
for (const [g, n] of [...grams].sort((a, b) => b[1] - a[1]).slice(0, 20)) console.log(`  ${n}×  ${g}`);
const openers = new Map<string, number>();
for (const q of QUESTS) {
  const o = q.title.split(" ")[0];
  openers.set(o, (openers.get(o) ?? 0) + 1);
}
console.log(`\nMost common first words of quests:`, [...openers].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([w, n]) => `${w} ${n}`).join(", "));
