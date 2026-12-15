"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { SharePanel } from "@/components/SharePanel";
import { renderCardBlob, siteLabel } from "@/features/share/card";
import { MONTH_NAMES } from "@/features/daily/zodiac";
import {
  BUDGETS,
  BUDGET_LABELS,
  DIFFICULTY_LABELS,
  PREFERENCE_LABELS,
  QUEST_CATEGORY_SHORT,
  QUEST_PREFERENCES,
  type Budget,
  type QuestPreference,
} from "@/types/quest";
import { questCard, questFileStem, questFullText, questShareText, SAFETY_NOTES } from "./content";
import {
  assignQuests,
  checkBirthday,
  NICKNAME_MAX,
  QUEST_YEAR,
  questResult,
  signName,
  type QuestResult,
} from "./engine";
import { questShareParams } from "./share";

const STYLE_HINTS: Record<QuestPreference, string> = {
  surprise: "Anything goes",
  adventure: "Get out there",
  creative_chaos: "Make a mess",
  social_butterfly: "Bring people",
  main_character: "Be seen",
  low_budget: "Costs next to nothing",
};


const LOADING_LINES = [
  "Consulting your questionable destiny…",
  "Checking your skill tree…",
  "Assigning your character development…",
];

const inputClass =
  "mt-1 block w-full rounded-xl bg-white/70 px-4 py-3 text-plum shadow-[inset_0_0_0_1.5px_var(--color-plum)] focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-burgundy aria-[invalid=true]:shadow-[inset_0_0_0_2.5px_var(--color-burgundy)]";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Choice chips as an accessible radio group. */
function ChoiceGroup<T extends string>({
  legend,
  hint,
  name,
  options,
  value,
  onChange,
  columns,
}: {
  legend: string;
  hint?: string;
  name: string;
  options: { value: T; label: string; hint: string }[];
  value: T;
  onChange: (v: T) => void;
  columns: string;
}) {
  const hintId = useId();
  return (
    <fieldset aria-describedby={hint ? hintId : undefined}>
      <legend className="text-[0.95rem] font-semibold text-plum">{legend}</legend>
      {hint && (
        <p id={hintId} className="mt-1 text-[0.95rem] text-plum/70">
          {hint}
        </p>
      )}
      <div className={`mt-3 grid gap-2 ${columns}`}>
        {options.map((o) => (
          <label
            key={o.value}
            className="relative flex cursor-pointer flex-col rounded-2xl px-3 py-3 text-plum shadow-[inset_0_0_0_1.5px_var(--color-plum)] transition-colors has-[:checked]:bg-plum has-[:checked]:text-cream has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-burgundy"
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            <span className="font-semibold leading-tight">{o.label}</span>
            <span className="mt-0.5 text-[0.82rem] leading-tight opacity-80">{o.hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A small wax-seal style emblem for the sealed quest. */
function QuestSeal({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <circle cx="60" cy="60" r="50" fill="var(--color-burgundy)" />
      <circle cx="60" cy="60" r="41" fill="none" stroke="var(--color-gold)" strokeWidth="2" strokeDasharray="3 5" />
      <path d="M60 33 C62 52 68 58 87 60 C68 62 62 68 60 87 C58 68 52 62 33 60 C52 58 58 52 60 33 Z" fill="var(--color-gold)" />
    </svg>
  );
}

type Phase = "form" | "revealing" | "result";

export function QuestExperience() {
  const ids = { day: useId(), month: useId(), nick: useId(), bdayHint: useId(), bdayError: useId() };
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [nickname, setNickname] = useState("");
  const [preference, setPreference] = useState<QuestPreference>("surprise");
  const [budget, setBudget] = useState<Budget>("low");
  const [error, setError] = useState<{ field: "day" | "month"; message: string } | null>(null);
  const [phase, setPhase] = useState<Phase>("form");
  const [loadingLine, setLoadingLine] = useState(0);
  // The assignment lives only in memory: reload and it's gone.
  const [assignment, setAssignment] = useState<{
    order: ReturnType<typeof assignQuests>["order"];
    sign: ReturnType<typeof assignQuests>["sign"];
    preference: QuestPreference;
    nickname: string;
  } | null>(null);
  const [index, setIndex] = useState(0);
  const [downloadState, setDownloadState] = useState<"idle" | "working" | "done" | "failed">("idle");
  const dayRef = useRef<HTMLInputElement>(null);
  const monthRef = useRef<HTMLSelectElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const result: QuestResult | null = useMemo(() => {
    if (!assignment) return null;
    const quest = assignment.order[index % assignment.order.length];
    return questResult(quest, assignment.sign, QUEST_YEAR, assignment.preference);
  }, [assignment, index]);

  function reveal(e: React.FormEvent) {
    e.preventDefault();
    const check = checkBirthday(day, month);
    if (!check.ok) {
      setError({ field: check.field, message: check.message });
      (check.field === "day" ? dayRef : monthRef).current?.focus();
      return;
    }
    setError(null);
    const { sign, order } = assignQuests({ day: check.day, month: check.month, year: QUEST_YEAR, nickname, preference, budget });
    setAssignment({ sign, order, preference, nickname: nickname.trim().slice(0, NICKNAME_MAX) });
    setIndex(0);
    setDownloadState("idle");
    const reduced = prefersReducedMotion();
    setPhase("revealing");
    setLoadingLine(0);
    const step = reduced ? 250 : 850;
    LOADING_LINES.forEach((_, i) => {
      if (i > 0) timers.current.push(window.setTimeout(() => setLoadingLine(i), step * i));
    });
    timers.current.push(
      window.setTimeout(() => {
        setPhase("result");
        window.requestAnimationFrame(() => resultHeadingRef.current?.focus());
      }, step * LOADING_LINES.length),
    );
  }

  function another() {
    setIndex((i) => i + 1);
    setDownloadState("idle");
    window.requestAnimationFrame(() => resultHeadingRef.current?.focus());
  }

  function backToAnnual() {
    setIndex(0);
    setDownloadState("idle");
    window.requestAnimationFrame(() => resultHeadingRef.current?.focus());
  }

  async function downloadCard() {
    if (!result) return;
    setDownloadState("working");
    try {
      const blob = await renderCardBlob("story", { ...questCard(result), site: siteLabel(window.location.origin) });
      downloadBlob(blob, `${questFileStem(result)}-story.png`);
      setDownloadState("done");
    } catch {
      setDownloadState("failed");
    }
  }

  const dobDescribedBy = `${ids.bdayHint}${error ? ` ${ids.bdayError}` : ""}`;

  return (
    <>
      <section className="on-dark relative overflow-hidden bg-plum text-cream">
        <div className="mx-auto max-w-5xl px-5 pb-12 pt-10 sm:px-8 md:pb-16 md:pt-16">
          <p className="text-[0.95rem] font-semibold text-gold">New Year, New Quest ✦</p>
          <h1 className="mt-2 max-w-[18ch] text-h1 text-cream sm:text-[3.75rem]">The universe has assigned you a side quest.</h1>
          <p className="mt-5 max-w-[52ch] text-lede leading-relaxed text-cream/80">
            Give Sabrina your birthday and she&rsquo;ll hand you one real thing to do in {QUEST_YEAR}, with her reasons.
            It probably won&rsquo;t be what you expected.
          </p>
        </div>
      </section>

      {phase === "form" && (
        <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8 md:py-14" aria-labelledby="quest-form-heading">
          <h2 id="quest-form-heading" className="sr-only">
            Your details
          </h2>
          <form onSubmit={reveal} noValidate className="grid max-w-3xl gap-9">
            <fieldset aria-describedby={dobDescribedBy}>
              <legend className="text-[0.95rem] font-semibold text-plum">Birthday</legend>
              <p id={ids.bdayHint} className="mt-1 text-[0.95rem] text-plum/70">
                Day and month only. Used to find your sign and shuffle your quests, then forgotten.
              </p>
              <p id={ids.bdayError} role="alert" className="mt-2 font-medium text-burgundy empty:hidden">
                {error?.message ?? ""}
              </p>
              <div className="mt-3 grid max-w-sm grid-cols-[5rem_minmax(0,1fr)] gap-3">
                <div>
                  <label htmlFor={ids.day} className="block text-sm text-plum/80">
                    Day
                  </label>
                  <input
                    ref={dayRef}
                    id={ids.day}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={2}
                    value={day}
                    onChange={(e) => {
                      setDay(e.target.value);
                      if (error) setError(null);
                    }}
                    aria-invalid={error?.field === "day"}
                    aria-describedby={dobDescribedBy}
                    autoComplete="off"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor={ids.month} className="block text-sm text-plum/80">
                    Month
                  </label>
                  <select
                    ref={monthRef}
                    id={ids.month}
                    value={month}
                    onChange={(e) => {
                      setMonth(e.target.value);
                      if (error) setError(null);
                    }}
                    aria-invalid={error?.field === "month"}
                    aria-describedby={dobDescribedBy}
                    autoComplete="off"
                    className={inputClass}
                  >
                    <option value="">Choose…</option>
                    {MONTH_NAMES.map((m, i) => (
                      <option key={m} value={String(i + 1)}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </fieldset>

            <div className="max-w-sm">
              <label htmlFor={ids.nick} className="block text-[0.95rem] font-semibold text-plum">
                Nickname <span className="font-normal text-plum/70">(optional)</span>
              </label>
              <p className="mt-1 text-[0.95rem] text-plum/70">Changes which quest you get. Never shared or saved.</p>
              <input
                id={ids.nick}
                value={nickname}
                maxLength={NICKNAME_MAX}
                onChange={(e) => setNickname(e.target.value)}
                autoComplete="off"
                className={inputClass}
              />
            </div>

            <ChoiceGroup
              legend="Quest style"
              hint="Optional. Sabrina leans this way, but keeps the right to surprise you."
              name="quest-style"
              value={preference}
              onChange={setPreference}
              columns="grid-cols-2 sm:grid-cols-3"
              options={QUEST_PREFERENCES.map((p) => ({ value: p, label: PREFERENCE_LABELS[p], hint: STYLE_HINTS[p] }))}
            />

            <ChoiceGroup
              legend="Budget"
              hint="Trips abroad only come up if you choose Sky's the limit."
              name="quest-budget"
              value={budget}
              onChange={setBudget}
              columns="grid-cols-2 sm:grid-cols-4"
              options={BUDGETS.map((b) => ({ value: b, label: BUDGET_LABELS[b].label, hint: BUDGET_LABELS[b].hint }))}
            />

            <div>
              <button type="submit" className="btn btn-primary">
                Reveal my {QUEST_YEAR} quest
              </button>
              <p className="mt-3 text-sm text-plum/70">For entertainment. Sabrina assigns quests, not destinies.</p>
            </div>
          </form>
        </section>
      )}

      {phase === "revealing" && (
        <section className="mx-auto flex max-w-5xl flex-col items-center px-5 py-16 text-center sm:px-8 md:py-24">
          <QuestSeal className="quest-seal h-28 w-28" />
          <p role="status" aria-live="polite" key={loadingLine} className="quest-loading-line mt-8 font-display text-[1.6rem] text-plum">
            {LOADING_LINES[loadingLine]}
          </p>
        </section>
      )}

      {phase === "result" && result && assignment && (
        <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8 md:py-14" aria-labelledby="quest-result-heading">
          <article key={`${result.quest.id}`} className="quest-reveal on-dark relative mx-auto max-w-3xl overflow-hidden rounded-[2rem] bg-plum-ink px-6 pb-8 pt-9 text-cream shadow-[0_24px_60px_rgb(36_24_38/0.28)] sm:px-10 sm:pb-10 sm:pt-12">
            <span className="pointer-events-none absolute inset-3 rounded-[1.6rem] border border-gold/70" aria-hidden="true" />
            <div className="relative">
              <div className="flex items-start justify-between gap-4">
                <p className="text-[0.95rem] font-semibold text-gold">
                  {assignment.nickname ? `${assignment.nickname}, for` : "For"} {result.year}, your side quest will be…
                </p>
                <QuestSeal className="-mt-2 h-12 w-12 shrink-0" />
              </div>
              <h2
                id="quest-result-heading"
                ref={resultHeadingRef}
                tabIndex={-1}
                className="mt-4 max-w-[24ch] font-display text-[2.1rem] leading-[1.12] text-cream focus:outline-none sm:text-[2.9rem]"
              >
                {result.title}
              </h2>
              <p className="mt-5 flex max-w-[56ch] gap-2 text-[1.02rem] text-cream/80">
                <span aria-hidden="true" className="text-gold">
                  ✓
                </span>
                <span>{result.goal}</span>
              </p>

              <div className="mt-8 border-t border-gold/40 pt-6">
                <h3 className="text-[0.95rem] font-semibold text-blush">Sabrina&rsquo;s reasoning</h3>
                <p className="mt-2 max-w-[60ch] text-[1.15rem] leading-relaxed text-cream">{result.explanation.full}</p>
              </div>

              <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Sign", signName(result.sign)],
                  ["Category", QUEST_CATEGORY_SHORT[result.quest.category]],
                  ["Difficulty", DIFFICULTY_LABELS[result.quest.difficulty]],
                  ["Year", String(result.year)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl px-4 py-3 shadow-[inset_0_0_0_1px_var(--color-gold)]">
                    <dt className="text-[0.8rem] text-gold">{k}</dt>
                    <dd className="mt-0.5 font-semibold leading-tight">{v}</dd>
                  </div>
                ))}
              </dl>

              {result.quest.safety.length > 0 && (
                <ul className="mt-6 grid gap-1.5 text-[0.92rem] text-cream/75" aria-label="Quest safety notes">
                  {result.quest.safety.map((t) => (
                    <li key={t} className="flex gap-2">
                      <span aria-hidden="true" className="text-gold">
                        ✦
                      </span>
                      <span>{SAFETY_NOTES[t]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>

          <div className="mx-auto max-w-3xl">
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" className="btn btn-ghost" onClick={another}>
                Get another quest
              </button>
              {index > 0 && (
                <button type="button" className="btn btn-ghost" onClick={backToAnnual}>
                  Back to my annual quest
                </button>
              )}
            </div>
            <p className="mt-3 text-sm text-plum/70" role="status" aria-live="polite">
              {index === 0
                ? `This is your annual quest. Same details, same quest, every time.`
                : `Quest ${(index % assignment.order.length) + 1} of ${assignment.order.length} for you. ${
                    index >= assignment.order.length ? "You've seen them all, so they're coming round again." : "No repeats until you've seen them all."
                  }`}
            </p>

            <SharePanel
              params={questShareParams(result.quest, result.sign, result.year, result.preference)}
              card={questCard(result)}
              fileStem={questFileStem(result)}
              shareTitle={`My ${result.year} side quest`}
              text={(url) => questShareText(result, url)}
              fullText={(url) => questFullText(result, url)}
              buttonLabel="Share my quest"
              intro="The link opens this exact quest. Your birthday and nickname stay out of it."
            >
              <button type="button" className="btn btn-ghost" onClick={downloadCard} disabled={downloadState === "working"}>
                {downloadState === "working" ? "Drawing your card…" : "Download quest card"}
              </button>
            </SharePanel>
            <p className="mt-2 text-sm text-plum/70" role="status" aria-live="polite">
              {downloadState === "done" ? "Saved: a 1080 × 1920 story card." : downloadState === "failed" ? "The card couldn't be drawn here. Try Share my quest instead." : ""}
            </p>

            <div className="mt-10 flex flex-wrap gap-3 border-t border-plum/15 pt-6">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setPhase("form");
                  setAssignment(null);
                }}
              >
                Change my answers
              </button>
              <Link href="/daily/" className="btn btn-ghost">
                Get today&rsquo;s roast
              </Link>
            </div>
            <p className="mt-6 max-w-[62ch] text-sm text-plum/70">
              Entertainment, not a prediction. Only take on quests that are safe, legal and affordable for you, and adapt
              them however you need.
            </p>
          </div>
        </section>
      )}
    </>
  );
}
