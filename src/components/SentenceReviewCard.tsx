"use client";

import { useState } from "react";
import type { Quality } from "@/lib/srs";
import { LANG_INFO } from "@/lib/languages";
import { isCorrection, reviewSentenceCard, type SentenceCard } from "@/lib/sentence-cards";

const GRADES = [
  { label: "Quên", quality: 0, cls: "bg-margin-soft text-ink hover:bg-margin/20" },
  { label: "Khó", quality: 3, cls: "bg-warn-soft text-ink hover:bg-warn/20" },
  { label: "Được", quality: 4, cls: "bg-primary-soft text-ink hover:bg-primary/20" },
  { label: "Dễ", quality: 5, cls: "bg-ok-soft text-ink hover:bg-ok/20" },
] as const;

/** Review card for a sentence: recall the rule (grammar example) or the fix (saved correction), flip to check, then grade. */
export default function SentenceReviewCard({ card, onReviewed }: { card: SentenceCard; onReviewed: (quality: Quality) => void }) {
  const [flipped, setFlipped] = useState(false);
  const correction = isCorrection(card);
  const lang = card.lang ?? "en";
  const face = lang === "en" ? "font-en" : "font-sans";
  return (
    <article className="panel flex flex-col gap-4 p-5">
      <p className="text-xs text-muted">{correction ? "Câu cần sửa" : "Câu ngữ pháp"} · {card.topicName}</p>
      <p lang={LANG_INFO[lang].htmlLang} className={`${face} text-lg leading-relaxed text-ink`}>{card.sentence}</p>
      {!flipped ? (
        <button type="button" onClick={() => setFlipped(true)} className="btn btn-secondary mt-auto">
          {correction ? "Câu này sửa thế nào?" : "Câu này dùng quy tắc gì?"}
        </button>
      ) : (
        <>
          <div className="rounded-2xl bg-primary-soft/60 p-3">
            <p lang={correction ? LANG_INFO[lang].htmlLang : undefined} className={`font-semibold text-ink ${correction ? face : ""}`}>{card.ruleName}</p>
            {card.formula && <code className="mt-1 block font-en text-sm text-ink">{card.formula}</code>}
            <p className="mt-1 text-sm text-muted">{card.explanation}</p>
          </div>
          <div className="mt-auto grid grid-cols-4 gap-1.5">
            {GRADES.map(({ label, quality, cls }) => (
              <button
                key={quality}
                type="button"
                onClick={() => {
                  reviewSentenceCard(card.id, quality);
                  onReviewed(quality);
                }}
                className={`min-h-12 rounded-2xl text-sm font-semibold ${cls}`}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </article>
  );
}
