/**
 * New Year, New Quest: content, selection, explanations, sharing and privacy.
 * Numbers in the describe names follow the founder brief's QA list.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { QUESTS, questById } from "@/data/quests";
import { questCatalogueProblems } from "@/data/quests/validate";
import { LEADS, PREFERENCE_LINES, SIGN_QUEST_PROFILES } from "@/data/quests/zodiac";
import { questCard, questFullText, questShareText } from "@/features/quest/content";
import {
  CATEGORY_FLOOR,
  checkBirthday,
  eligibleQuests,
  explainQuest,
  questOrder,
  questResult,
  QUEST_YEAR,
  type QuestInput,
} from "@/features/quest/engine";
import { parseQuestShare, questShareParams } from "@/features/quest/share";
import { CARD_SIZES, drawCard, type CardFormat, type QuestCardContent } from "@/features/share/card";
import { features } from "@/lib/site";
import { ZODIAC_SIGNS, type ZodiacSign } from "@/types/content";
import {
  BUDGETS,
  COSTS,
  DIFFICULTIES,
  ENERGIES,
  QUEST_CATEGORIES,
  QUEST_PREFERENCES,
  SAFETY_TAGS,
  SETTINGS,
  SOCIAL_LEVELS,
  type Budget,
  type QuestPreference,
} from "@/types/quest";
import frozenIds from "./fixtures/quest-ids.json";

const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function* everyBirthday() {
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= MONTH_DAYS[m - 1]; d++) yield { month: m, day: d };
}
const input = (o: Partial<QuestInput> = {}): QuestInput => ({ day: 14, month: 3, year: QUEST_YEAR, preference: "surprise", budget: "low", ...o });
const allText = (q: (typeof QUESTS)[number]) => `${q.title} ${q.goal} ${q.why}`;

describe("1–5. the catalogue", () => {
  it("has exactly 500 distinct quests and passes the build-time checks", () => {
    expect(QUESTS).toHaveLength(500);
    expect(new Set(QUESTS.map((q) => q.title.toLowerCase())).size).toBe(500);
    expect(questCatalogueProblems(QUESTS)).toEqual([]);
  });

  it("has 25 quests in each of the 20 categories", () => {
    expect(QUEST_CATEGORIES).toHaveLength(20);
    for (const c of QUEST_CATEGORIES) expect(QUESTS.filter((q) => q.category === c), c).toHaveLength(25);
  });

  it("fills every required field", () => {
    for (const q of QUESTS) {
      expect(q.id.length).toBeGreaterThan(4);
      for (const k of ["title", "goal", "why"] as const) expect(q[k].trim().length, `${q.id}.${k}`).toBeGreaterThan(10);
      expect(q.preferences).toContain("surprise");
    }
  });

  it("keeps IDs unique and never drops an ID that share links may use", () => {
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(500);
    for (const id of frozenIds) expect(questById[id], `quest ${id} was removed or renamed`).toBeDefined();
  });

  it("uses only valid enums and tags", () => {
    for (const q of QUESTS) {
      expect(QUEST_CATEGORIES).toContain(q.category);
      expect(DIFFICULTIES).toContain(q.difficulty);
      expect(COSTS).toContain(q.cost);
      expect(ENERGIES).toContain(q.energy);
      expect(SETTINGS).toContain(q.setting);
      expect(SOCIAL_LEVELS).toContain(q.social);
      for (const s of q.signs) expect(ZODIAC_SIGNS).toContain(s);
      for (const t of q.safety) expect(SAFETY_TAGS).toContain(t);
      for (const p of q.preferences) expect(QUEST_PREFERENCES).toContain(p);
    }
  });

  it("varies cost, effort and social intensity, with plenty of free and at-home options", () => {
    const share = (f: (q: (typeof QUESTS)[number]) => boolean) => QUESTS.filter(f).length / 500;
    expect(share((q) => q.cost === "free")).toBeGreaterThan(0.4);
    expect(share((q) => q.setting === "home")).toBeGreaterThan(0.25);
    for (const d of DIFFICULTIES) expect(share((q) => q.difficulty === d), d).toBeGreaterThan(0.01);
    for (const s of SOCIAL_LEVELS) expect(share((q) => q.social === s), s).toBeGreaterThan(0.1);
  });
});

describe("11 (content). safety and inclusivity rules", () => {
  it("never requires alcohol", () => {
    for (const q of QUESTS) expect(allText(q), q.id).not.toMatch(/\b(beer|wine|cocktails?|vodka|whiske?y|tequila|drunk|booze|shots|pub crawl)\b|alcohol(?!-free)/i);
    // Evening quests are tagged, so the result shows the no-alcohol note.
    for (const q of QUESTS.filter((x) => /\b(bar|karaoke|club night|open mic)\b/i.test(x.title))) expect(q.safety, q.id).toContain("night");
  });

  it("never pressures anyone to contact an ex or a stranger, trespass or take dangerous risks", () => {
    for (const q of QUESTS) {
      expect(allText(q), q.id).not.toMatch(/\b(text|call|message|contact) (your|an) ex\b|ex-partner|trespass|break into|sneak into|urban exploring|cliff jump/i);
    }
    // Quests involving strangers say it's optional or are organised settings.
    for (const q of QUESTS.filter((x) => x.safety.includes("public"))) expect(q.social).toBe("public");
  });

  it("keeps international travel to the big-spend budget", () => {
    for (const q of QUESTS) {
      if (/\babroad\b|another country|country you've never|capital city/i.test(q.title) && !/at home or abroad/i.test(q.title)) {
        expect(q.cost, q.id).toBe("high");
      }
    }
    for (const b of ["free", "low", "medium"] as Budget[])
      for (const p of QUEST_PREFERENCES) for (const q of eligibleQuests(b, p)) expect(q.cost).not.toBe("high");
  });

  it("avoids gendered assumptions", () => {
    for (const q of QUESTS)
      expect(allText(q), q.id).not.toMatch(/\b(he|she|his|hers|him|boyfriend|girlfriend|husband|wife|mum|dad|ladies|guys)\b/i);
    for (const s of ZODIAC_SIGNS) for (const c of QUEST_CATEGORIES) expect(LEADS[s][c]).not.toMatch(/\b(he|she|his|her|boyfriend|girlfriend)\b/i);
  });

  it("offers enough choice for every style and budget", () => {
    for (const b of BUDGETS) for (const p of QUEST_PREFERENCES) expect(eligibleQuests(b, p).length, `${p}/${b}`).toBeGreaterThanOrEqual(28);
    expect(eligibleQuests("free", "surprise").every((q) => q.cost === "free")).toBe(true);
    expect(eligibleQuests("high", "low_budget").every((q) => q.cost === "free" || q.cost === "low")).toBe(true);
  });
});

describe("6. all twelve signs", () => {
  it("has a profile and 20 opening lines for every sign, none repeated", () => {
    const all = ZODIAC_SIGNS.flatMap((s) => QUEST_CATEGORIES.map((c) => LEADS[s][c]));
    expect(all).toHaveLength(240);
    expect(new Set(all).size).toBe(240);
    for (const s of ZODIAC_SIGNS) {
      expect(SIGN_QUEST_PROFILES[s].favours.length).toBeGreaterThan(0);
      for (const c of QUEST_CATEGORIES) expect(LEADS[s][c], `${s}/${c}`).toMatch(new RegExp(s === "sagittarius" ? "Sagittarius" : s, "i"));
    }
  });

  it("gives every sign every category over a year of birthdays (weights, not restrictions)", () => {
    const seen = new Map<ZodiacSign, Set<string>>();
    for (const b of everyBirthday())
      for (const nick of ["", "a", "bo", "cy", "dee"]) {
        const [first] = questOrder(input({ ...b, nickname: nick }));
        const sign = questResult(first, signOf(b), QUEST_YEAR, "surprise").sign;
        if (!seen.has(sign)) seen.set(sign, new Set());
        seen.get(sign)!.add(first.category);
      }
    for (const s of ZODIAC_SIGNS) expect(seen.get(s)?.size, s).toBeGreaterThanOrEqual(15);
  });
});

function signOf(b: { month: number; day: number }): ZodiacSign {
  const c = checkBirthday(String(b.day), String(b.month));
  if (!c.ok) throw new Error("bad date");
  return c.sign;
}

describe("7–9. selection", () => {
  it("is deterministic for identical inputs", () => {
    const a = questOrder(input({ nickname: "Sam" })).map((q) => q.id);
    const b = questOrder(input({ nickname: "  sam " })).map((q) => q.id);
    expect(a).toEqual(b);
  });

  it("changes with birthday, nickname, style, budget and year", () => {
    const base = questOrder(input()).slice(0, 5).map((q) => q.id);
    for (const changed of [
      input({ day: 15 }),
      input({ nickname: "Mia" }),
      input({ preference: "adventure" }),
      input({ budget: "free" }),
      input({ year: QUEST_YEAR + 1 }),
    ])
      expect(questOrder(changed).slice(0, 5).map((q) => q.id)).not.toEqual(base);
  });

  it("spreads annual quests widely instead of over-picking a few", () => {
    const counts = new Map<string, number>();
    const cats = new Map<string, number>();
    let n = 0;
    for (const b of everyBirthday())
      for (const nick of ["", "sam", "alex", "jo"]) {
        const q = questOrder(input({ ...b, nickname: nick }))[0];
        counts.set(q.id, (counts.get(q.id) ?? 0) + 1);
        cats.set(q.category, (cats.get(q.category) ?? 0) + 1);
        n++;
      }
    const pool = eligibleQuests("low", "surprise").length;
    const mean = n / pool;
    expect(counts.size / pool, "share of eligible quests that someone gets").toBeGreaterThan(0.75);
    expect(Math.max(...counts.values()), "most-picked quest").toBeLessThanOrEqual(Math.ceil(mean * 4));
    // Every category with enough eligible quests gets between a third and three
    // times its even share. (A cheap budget leaves only a couple of travel quests.)
    const eligibleCats = QUEST_CATEGORIES.filter((c) => eligibleQuests("low", "surprise").filter((q) => q.category === c).length >= CATEGORY_FLOOR);
    expect(eligibleCats.length).toBeGreaterThanOrEqual(18);
    for (const c of eligibleCats) {
      const share = (cats.get(c) ?? 0) / n;
      expect(share, c).toBeGreaterThan(1 / 20 / 3);
      expect(share, c).toBeLessThan((1 / 20) * 3);
    }
    expect(CATEGORY_FLOOR).toBeGreaterThan(1);
  });

  it("gives different people with the same sign different quests", () => {
    const leos = [...everyBirthday()].filter((b) => signOf(b) === "leo");
    const firsts = new Set(leos.map((b) => questOrder(input(b))[0].id));
    expect(firsts.size).toBeGreaterThan(leos.length * 0.7);
  });

  it("never repeats a quest on reroll until every eligible quest has been shown", () => {
    for (const p of QUEST_PREFERENCES)
      for (const b of BUDGETS) {
        const order = questOrder(input({ preference: p, budget: b }));
        expect(new Set(order.map((q) => q.id)).size).toBe(order.length);
        expect(order.length).toBe(eligibleQuests(b, p).length);
      }
  });

  it("rarely shows two quests from the same category in a row", () => {
    const order = questOrder(input());
    let same = 0;
    for (let i = 1; i < order.length; i++) if (order[i].category === order[i - 1].category) same++;
    expect(same).toBeLessThan(order.length * 0.05);
  });

  it("respects the style and budget", () => {
    for (const q of questOrder(input({ preference: "social_butterfly", budget: "free" }))) {
      expect(q.preferences).toContain("social_butterfly");
      expect(q.cost).toBe("free");
    }
  });
});

describe("10. explanations", () => {
  it("are built from the sign's line for that category and the quest's own reason", () => {
    for (const q of QUESTS)
      for (const s of ZODIAC_SIGNS) {
        const e = explainQuest(q, s, QUEST_YEAR, "surprise");
        expect(e.lead).toBe(LEADS[s][q.category].replaceAll("{year}", String(QUEST_YEAR)));
        expect(e.full.startsWith(e.lead)).toBe(true);
        expect(e.full).toContain(q.why.replaceAll("{year}", String(QUEST_YEAR)));
        expect(e.full).not.toContain("{");
      }
  });

  it("differ by sign for the same quest", () => {
    for (const q of QUESTS.slice(0, 60)) {
      const texts = ZODIAC_SIGNS.map((s) => explainQuest(q, s, QUEST_YEAR, "surprise").full);
      expect(new Set(texts).size).toBe(12);
    }
  });

  it("sometimes add a line for the chosen style, only when the quest fits that style", () => {
    let withLine = 0;
    let total = 0;
    for (const q of QUESTS)
      for (const p of QUEST_PREFERENCES.filter((x) => x !== "surprise")) {
        const e = explainQuest(q, "virgo", QUEST_YEAR, p);
        if (!q.preferences.includes(p)) expect(e.styleLine).toBeNull();
        else {
          total++;
          if (e.styleLine) {
            withLine++;
            expect(PREFERENCE_LINES[p as Exclude<QuestPreference, "surprise">]).toContain(e.styleLine);
          }
        }
      }
    expect(withLine / total).toBeGreaterThan(0.3);
    expect(withLine / total).toBeLessThan(0.7);
  });

  it("fill in the target year", () => {
    const q = questById["jo-one-line-a-day"];
    const r = questResult(q, "aries", 2027, "surprise");
    expect(r.title).toBe("Write one line every day for the whole of 2027.");
    expect(r.explanation.full).not.toMatch(/\{year\}/);
  });
});

describe("11. birthdays", () => {
  it.each([
    ["", "", "day"],
    ["", "3", "day"],
    ["12", "", "month"],
    ["abc", "3", "day"],
    ["0", "3", "day"],
    ["32", "1", "day"],
    ["31", "4", "day"],
    ["30", "2", "day"],
    ["12", "13", "month"],
    ["12", "x", "month"],
    ["1.5", "3", "day"],
  ])("rejects day %j, month %j", (d, m, field) => {
    const r = checkBirthday(d, m);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.field).toBe(field);
  });

  it("accepts 29 February and cusp dates", () => {
    expect(checkBirthday("29", "2")).toMatchObject({ ok: true, sign: "pisces" });
    expect(checkBirthday("21", "3")).toMatchObject({ ok: true, sign: "aries" });
    expect(checkBirthday(" 7 ", "12")).toMatchObject({ ok: true, day: 7, month: 12 });
  });
});

describe("12–13. share links", () => {
  it("is on in development and tests", () => {
    expect(features.quest).toBe(true);
  });

  it("reopen exactly the same quest and explanation", () => {
    for (const b of [...everyBirthday()].filter((_, i) => i % 7 === 0))
      for (const p of QUEST_PREFERENCES) {
        const q = questOrder(input({ ...b, preference: p, budget: "high" }))[0];
        const r = questResult(q, signOf(b), QUEST_YEAR, p);
        const parsed = parseQuestShare(questShareParams(q, r.sign, r.year, p).toString());
        expect(parsed).not.toBe("invalid");
        if (parsed && parsed !== "invalid") {
          expect(parsed.quest.id).toBe(q.id);
          expect(parsed.explanation.full).toBe(r.explanation.full);
          expect(parsed.title).toBe(r.title);
        }
      }
  });

  it("never carry the birthday, nickname or budget", () => {
    const q = questOrder(input({ nickname: "Secret Sam", day: 23, month: 7 }))[0];
    const params = questShareParams(q, "leo", QUEST_YEAR, "main_character");
    expect([...params.keys()].every((k) => ["t", "q", "s", "y", "p"].includes(k))).toBe(true);
    const s = params.toString();
    expect(s).not.toMatch(/sam|secret|23|budget|low/i);
  });

  it("ignore anything extra someone adds to the link", () => {
    const q = QUESTS[0];
    const base = questShareParams(q, "leo", QUEST_YEAR, "surprise").toString();
    const r = parseQuestShare(`${base}&name=Sam&d=23-07`);
    expect(r).not.toBe("invalid");
    if (r && r !== "invalid") expect(JSON.stringify(r)).not.toMatch(/Sam|23-07/);
  });

  it.each([
    "t=quest",
    "t=quest&q=nope&s=leo&y=2027",
    "t=quest&q=lo-door-ranking&s=dragon&y=2027",
    "t=quest&q=lo-door-ranking&s=leo&y=1999",
    "t=quest&q=lo-door-ranking&s=leo&y=2027.0",
    "t=quest&q=lo-door-ranking&s=leo&y=2027&p=sideways",
    "t=quest&q=lo-door-ranking&s=leo&y=2027&p=surprise",
    "t=quest&q=__proto__&s=leo&y=2027",
    "t=quest&q=constructor&s=leo&y=2027",
  ])("reject a broken or tampered link: %s", (search) => {
    expect(parseQuestShare(search)).toBe("invalid");
  });

  it("reject a style that doesn't add a line to that explanation", () => {
    const q = QUESTS.find((x) => !x.preferences.includes("adventure"))!;
    expect(parseQuestShare(`t=quest&q=${q.id}&s=leo&y=2027&p=adventure`)).toBe("invalid");
  });

  it("leave other kinds of link alone", () => {
    expect(parseQuestShare("t=daily&s=leo")).toBeNull();
  });

  it("share text and card never include a name or birthday", () => {
    const r = questResult(QUESTS[3], "cancer", QUEST_YEAR, "surprise");
    for (const t of [questShareText(r, "https://x.test/s"), questFullText(r, "https://x.test/s"), JSON.stringify(questCard(r))])
      expect(t).not.toMatch(/birthday|nickname|\b\d{1,2}\/\d{1,2}\b/i);
    expect(questShareText(r, "u", false)).toContain("this side quest");
  });
});

// --- 14. Readable on mobile and on the cards ---
type Drawn = { text: string; x: number; width: number; size: number; y: number; align: CanvasTextAlign };
function recorder() {
  const drawn: Drawn[] = [];
  const state = { font: "16px serif", textAlign: "start" as CanvasTextAlign };
  const size = () => Number(/(\d+(?:\.\d+)?)px/.exec(state.font)?.[1] ?? 16);
  const measure = (s: string) => Array.from(s).length * size() * 0.62;
  const ctx = new Proxy(
    {
      get font() {
        return state.font;
      },
      set font(v: string) {
        state.font = v;
      },
      get textAlign() {
        return state.textAlign;
      },
      set textAlign(v: CanvasTextAlign) {
        state.textAlign = v;
      },
      measureText: (s: string) => ({ width: measure(s) }),
      fillText: (text: string, x: number, y: number) => drawn.push({ text, x, y, width: measure(text), size: size(), align: state.textAlign }),
      createLinearGradient: () => ({ addColorStop: () => undefined }),
    } as Record<string, unknown>,
    { get: (t, k: string) => (k in t ? t[k] : () => undefined), set: (t, k: string, v) => ((t[k] = v), true) },
  );
  return { ctx: ctx as unknown as CanvasRenderingContext2D, drawn };
}

describe("14. readable on phones and share cards", () => {
  it("keeps quest text short enough for a 320px screen", () => {
    for (const q of QUESTS) {
      expect(q.title.length, q.id).toBeLessThanOrEqual(170);
      expect(q.goal.length, q.id).toBeLessThanOrEqual(130);
      expect(q.why.length, q.id).toBeLessThanOrEqual(140);
      // No word long enough to overflow a narrow screen at the display size.
      expect(Math.max(...q.title.split(/[\s-]+/).map((w) => w.length)), q.id).toBeLessThanOrEqual(16);
    }
  });

  it.each(["story", "square"] as CardFormat[])("fits every quest on the %s card, with the full quest text", (format) => {
    const { width, height } = CARD_SIZES[format];
    for (const q of QUESTS)
      for (const s of ["sagittarius", "leo"] as ZodiacSign[]) {
        const r = questResult(q, s, QUEST_YEAR, "surprise");
        const card: QuestCardContent = { ...questCard(r), site: "goldiemiley.github.io/askqueen" };
        const { ctx, drawn } = recorder();
        drawCard(ctx, format, card);
        const text = drawn.map((d) => d.text).join(" ");
        expect(text, `${q.id} quest text cut`).toContain(r.title.split(" ").slice(-2).join(" "));
        expect(text).toContain(`MY ${QUEST_YEAR} SIDE QUEST`);
        expect(text).toContain("New Year, New Quest");
        expect(text).toContain("askqueen.");
        expect(text).not.toContain("…");
        for (const d of drawn) {
          const left = d.align === "center" ? d.x - d.width / 2 : d.x;
          expect(left, `${q.id}: "${d.text}"`).toBeGreaterThanOrEqual(60);
          expect(left + d.width, `${q.id}: "${d.text}"`).toBeLessThanOrEqual(width - 60);
          expect(d.y).toBeLessThanOrEqual(height - 50);
        }
      }
  });
});

describe("15–16. no effect on other features, no tracking or storage", () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

  it("keeps the 500 quests out of the Ask, Daily and Music pages", () => {
    for (const f of [...walk("src/features/ask"), ...walk("src/features/daily"), "src/features/share/links.ts", "src/features/share/urls.ts", "src/components/SharePanel.tsx"])
      expect(readFileSync(f, "utf8"), f).not.toMatch(/data\/quests|features\/quest/);
  });

  it("adds no network calls, storage, analytics, accounts or paid APIs", () => {
    for (const f of [...walk("src/features/quest"), ...walk("src/data/quests"), "src/app/quest/page.tsx"]) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(/\bfetch\(|XMLHttpRequest|localStorage|sessionStorage|document\.cookie|indexedDB|sendBeacon|gtag|analytics|api[_-]?key|https?:\/\/(?!open\.spotify)/i);
    }
  });
});
