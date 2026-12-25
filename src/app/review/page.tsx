"use client";

import { getProfile } from "@/lib/profile";
import RetentionNotice from "@/components/RetentionNotice";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getWordsForReview, type LearnedWord } from "@/lib/storage";
import { track } from "@/lib/analytics";
import { startSession, saveProgress, finishSession, cancelSession } from "@/lib/sessions";
import Flashcard from "@/components/Flashcard";
import SentenceReviewCard from "@/components/SentenceReviewCard";
import { getDueSentenceCards, type SentenceCard } from "@/lib/sentence-cards";
import { LANG_INFO, LEARN_LANGS, getLearningLanguages, langOf, type LearnLang } from "@/lib/languages";

interface ReviewSummary {
  total: number;
  again: number;
  hard: number;
  good: number;
  easy: number;
  durationSeconds: number;
}

export default function ReviewPage() {
  const router = useRouter();
  const [words, setWords] = useState<LearnedWord[]>([]);
  // Grammar example sentences from "+ Ôn tập"; not tied to a learning language.
  const [sentences, setSentences] = useState<SentenceCard[]>([]);
  // Languages with due words, and which of them are being reviewed (learning languages first).
  const [dueLangs, setDueLangs] = useState<LearnLang[]>([]);
  const [active, setActive] = useState<LearnLang[]>([]);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const startTimeRef = useRef(0);
  const countsRef = useRef({ again: 0, hard: 0, good: 0, easy: 0, total: 0 });
  const gradedWordsRef = useRef(0);
  const [shortcutsOn, setShortcutsOn] = useState(false);
  useEffect(() => setShortcutsOn(getProfile().shortcutsEnabled), []);

  useEffect(() => {
    const present = LEARN_LANGS.filter((lang) => getWordsForReview([lang]).length > 0);
    const learning = getLearningLanguages().filter((lang) => present.includes(lang));
    const chosen = learning.length > 0 ? learning : present;
    const due = getWordsForReview(chosen);
    const dueSentences = getDueSentenceCards();
    setDueLangs(present);
    setActive(chosen);
    setWords(due);
    setSentences(dueSentences);
    if (due.length + dueSentences.length > 0 && !sessionIdRef.current) {
      sessionIdRef.current = startSession("review");
      startTimeRef.current = Date.now();
      countsRef.current = { again: 0, hard: 0, good: 0, easy: 0, total: due.length + dueSentences.length };
    }
    return () => {
      sendVocabReview();
      if (sessionIdRef.current) {
        // Leaving with cards still due is still a review; only opening the page is not.
        const { again, hard, good, easy } = countsRef.current;
        if (again + hard + good + easy > 0) finishSession(sessionIdRef.current);
        else cancelSession(sessionIdRef.current);
        sessionIdRef.current = null;
      }
    };
  }, []);

  // Also sent when leaving half-way: those words were reviewed even with cards still due.
  function sendVocabReview() {
    if (gradedWordsRef.current > 0) track("vocab_review", { word_count: gradedWordsRef.current });
    gradedWordsRef.current = 0;
  }

  function handleWordReviewed(quality: 0 | 3 | 4 | 5) {
    gradedWordsRef.current++;
    handleReviewed(quality);
  }

  function handleReviewed(quality: 0 | 3 | 4 | 5) {
    if (quality === 0) countsRef.current.again++;
    else if (quality === 3) countsRef.current.hard++;
    else if (quality === 4) countsRef.current.good++;
    else countsRef.current.easy++;

    // Chips can change the queue mid-session, so the total is what was actually graded.
    const counts = countsRef.current;
    counts.total = counts.again + counts.hard + counts.good + counts.easy;
    if (sessionIdRef.current) saveProgress(sessionIdRef.current, { totalItems: counts.total, correctItems: counts.good + counts.easy });

    const remaining = getWordsForReview(active);
    const remainingSentences = getDueSentenceCards();
    setWords(remaining);
    setSentences(remainingSentences);
    if (remaining.length + remainingSentences.length === 0 && sessionIdRef.current) {
      sendVocabReview();
      finishSession(sessionIdRef.current);
      sessionIdRef.current = null;
      setSummary({ ...counts, durationSeconds: Math.round((Date.now() - startTimeRef.current) / 1000) });
    }
  }

  if (summary) {
    const accuracy = summary.total > 0
      ? Math.round(((summary.good + summary.easy) / summary.total) * 100)
      : 0;
    const minutes = Math.floor(summary.durationSeconds / 60);
    const seconds = String(summary.durationSeconds % 60).padStart(2, "0");
    return (
      <main className="page">
        <div className="mx-auto max-w-md text-center">
          <h1 className="page-title mb-6">Ôn tập xong!</h1>
          <div className="mb-6 space-y-3 panel p-6 text-left">
            {([
              ["Tổng số thẻ", summary.total],
              ["Quên", summary.again],
              ["Khó", summary.hard],
              ["Được", summary.good],
              ["Dễ", summary.easy],
              ["Độ chính xác", `${accuracy}%`],
              ["Thời gian", `${minutes}:${seconds}`],
              ["Cần ôn tiếp", getWordsForReview().length + getDueSentenceCards().length],
            ] as const).map(([label, value]) => (
              <div className="flex justify-between" key={label}>
                <span className="text-muted">{label}</span>
                <span className="font-semibold">{value}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => router.push("/today")}
            className="btn btn-primary w-full"
          >
            Xong
          </button>
        </div>
      </main>
    );
  }

  if (words.length === 0 && sentences.length === 0) {
    return (
      <main className="page">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="page-title mb-3">Hoàn thành rồi!</h1>
          <p className="text-muted text-lg">Không có từ nào cần ôn hôm nay.</p>
          <RetentionNotice className="mt-8 text-left" />
        </div>
      </main>
    );
  }

  return (
    <main className="page-wide">
      <div>
        <div className="mb-8">
          <h1 className="page-title">Tưới vườn</h1>
          <p className="page-lead">{words.length + sentences.length} cây cần tưới. Nhớ đúng thì cây lớn thêm một bậc và được hẹn ôn xa hơn.</p>
          {shortcutsOn && words.length > 0 && (
            <p className="mt-3 hidden text-sm text-muted sm:block">
              Phím tắt cho thẻ đang viền xanh: <kbd className="rounded-md border border-rule bg-card px-1.5">Space</kbd> lật thẻ, <kbd className="rounded-md border border-rule bg-card px-1.5">1</kbd> Quên, <kbd className="rounded-md border border-rule bg-card px-1.5">2</kbd> Khó, <kbd className="rounded-md border border-rule bg-card px-1.5">3</kbd> Được, <kbd className="rounded-md border border-rule bg-card px-1.5">4</kbd> Dễ.
            </p>
          )}
        </div>
        {dueLangs.length > 1 && (
          <div role="group" aria-label="Ngôn ngữ cần ôn" className="-mt-4 mb-6 flex flex-wrap gap-2">
            {dueLangs.map((lang) => {
              const on = active.includes(lang);
              return (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={on}
                  disabled={on && active.length === 1}
                  onClick={() => {
                    const next = on ? active.filter((item) => item !== lang) : LEARN_LANGS.filter((item) => item === lang || active.includes(item));
                    setActive(next);
                    setWords(getWordsForReview(next));
                  }}
                  className={`chip ${on ? "chip-on" : ""}`}
                >
                  <span lang={LANG_INFO[lang].htmlLang}>{LANG_INFO[lang].native}</span>
                  <span className="ml-1.5 tabular-nums opacity-80">{getWordsForReview([lang]).length}</span>
                </button>
              );
            })}
          </div>
        )}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {words.map((w, index) => (
            <Flashcard
              shortcuts={index === 0}
              key={`${langOf(w)}:${w.word}`}
              word={w.word}
              lang={langOf(w)}
              reading={w.reading}
              meaning={w.meaning}
              topic={w.topic}
              initialExample={w.example}
              initialSynonymData={{
                synonyms: w.synonyms ?? [],
                antonyms: w.antonyms ?? [],
              }}
              isReviewMode={true}
              learned={w}
              onReviewed={handleWordReviewed}
            />
          ))}
        </div>
        {sentences.length > 0 && (
          <section className={words.length > 0 ? "mt-10" : ""}>
            <h2 className="mb-4 text-lg font-semibold text-ink">Câu cần ôn ({sentences.length})</h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {sentences.map((card) => (
                <SentenceReviewCard key={card.id} card={card} onReviewed={handleReviewed} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
