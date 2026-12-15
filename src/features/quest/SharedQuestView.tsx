"use client";

import Link from "next/link";
import { SharePanel } from "@/components/SharePanel";
import { DIFFICULTY_LABELS, QUEST_CATEGORY_SHORT } from "@/types/quest";
import { questCard, questFileStem, questFullText, questShareText, SAFETY_NOTES } from "./content";
import { signName, type QuestResult } from "./engine";
import { questShareParams } from "./share";

/** A shared quest: exactly the quest and explanation the sender saw, nothing about them. */
export function SharedQuestView({ result }: { result: QuestResult }) {
  return (
    <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8 md:py-14">
      <p className="text-[0.95rem] text-burgundy">Someone shared their side quest from Sabrina</p>
      <article className="on-dark relative mx-auto mt-4 max-w-3xl overflow-hidden rounded-[2rem] bg-plum-ink px-6 pb-8 pt-9 text-cream sm:px-10 sm:pb-10 sm:pt-12">
        <span className="pointer-events-none absolute inset-3 rounded-[1.6rem] border border-gold/70" aria-hidden="true" />
        <div className="relative">
          <p className="text-[0.95rem] font-semibold text-gold">For {result.year}, their side quest will be…</p>
          <h1 className="mt-4 max-w-[24ch] font-display text-[2.1rem] leading-[1.12] text-cream sm:text-[2.9rem]">{result.title}</h1>
          <p className="mt-5 flex max-w-[56ch] gap-2 text-[1.02rem] text-cream/80">
            <span aria-hidden="true" className="text-gold">
              ✓
            </span>
            <span>{result.goal}</span>
          </p>
          <div className="mt-8 border-t border-gold/40 pt-6">
            <h2 className="text-[0.95rem] font-semibold text-blush">Sabrina&rsquo;s reasoning</h2>
            <p className="mt-2 max-w-[60ch] text-[1.15rem] leading-relaxed">{result.explanation.full}</p>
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
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/quest/" className="btn btn-primary">
            Get my own {result.year} quest
          </Link>
          <Link href="/daily/" className="btn btn-ghost">
            Get a daily roast
          </Link>
        </div>
        <SharePanel
          params={questShareParams(result.quest, result.sign, result.year, result.preference)}
          card={questCard(result)}
          fileStem={questFileStem(result)}
          shareTitle={`A ${result.year} side quest from Sabrina`}
          text={(url) => questShareText(result, url, false)}
          fullText={(url) => questFullText(result, url)}
          buttonLabel="Share this quest"
        />
        <p className="mt-6 max-w-[62ch] text-sm text-plum/70">Entertainment, not a prediction. The link doesn&rsquo;t include anyone&rsquo;s birthday or name.</p>
      </div>
    </section>
  );
}
